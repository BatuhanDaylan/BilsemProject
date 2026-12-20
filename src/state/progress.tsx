import * as Crypto from 'expo-crypto';
import { createContext, useContext, useEffect, useRef, useState } from 'react';

import { newProfile, update, type Profile } from '@/core/adaptive';
import { completeStop, initialAdventure, type AdventureState } from '@/core/adventure';
import { addAnswer, istanbulDayKey, mergeDaily, type DailyCount } from '@/core/dailyGoal';
import { recordGoalDay, type DayStreak } from '@/core/dayStreak';
import { applyExamResult, type ExamBest, type ExamOutcome } from '@/core/exam';
import { addMissionEvent, isMissionDone, type MissionCounts, type MissionEvent } from '@/core/missions';
import { syncProfile } from '@/core/profileSync';
import {
  loadAdventure,
  loadDaily,
  loadExamBest,
  loadMissions,
  loadProfile,
  loadStreak,
  loadTestResults,
  loadTopicStars,
  loadVariants,
  saveAdventure,
  saveDaily,
  saveExamBest,
  saveMissions,
  saveProfile,
  saveStreak,
  saveTestResults,
  saveTopicStars,
  saveVariants,
} from '@/core/storage';
import { applyResult, type Stars, type TopicOutcome, type TopicStars } from '@/core/topicTest';
import { mergeResult, mergeResults, type TestResults } from '@/core/topicTests';
import type { Skill } from '@/core/types';
import { mergeVariantStats, recordVariant, type VariantStats } from '@/core/variantStats';
import { outboxFor } from '@/data/outbox';
import { fetchProfile, fetchTestResults, fetchVariantStats } from '@/data/remote';

export type Answer = { skill: Skill; difficulty: number; correct: boolean; variant?: string; test_id?: string };
export type Mode = 'study' | 'exam';
export type Session = {
  mode: Mode;
  answers: Answer[];
  timedOut?: boolean;
  topic?: TopicOutcome;
  exam?: ExamOutcome;
  stop?: { n: number; stars: Stars };
};

const EMPTY_TOPIC_STARS: TopicStars = {};
const EMPTY_EXAM_BEST: ExamBest = {};
const EMPTY_TEST_RESULTS: TestResults = {};

function mergeTopicStars(loaded: TopicStars, live: TopicStars): TopicStars {
  const liveEntries = Object.entries(live) as [Skill, TopicStars[Skill]][];
  if (liveEntries.length === 0) return loaded;
  const out: TopicStars = { ...loaded };
  let changed = false;
  for (const [skill, stars] of liveEntries) {
    if (stars !== undefined && stars > (out[skill] ?? 0)) {
      out[skill] = stars;
      changed = true;
    }
  }
  return changed ? out : loaded;
}

function mergeAdventure(loaded: AdventureState, live: AdventureState): AdventureState {
  const reached = Math.max(loaded.reached, live.reached);
  const liveEntries = Object.entries(live.stars);
  if (reached === loaded.reached && liveEntries.length === 0) return loaded;
  const stars: Record<number, Stars> = { ...loaded.stars };
  let starsChanged = false;
  for (const [k, v] of liveEntries) {
    const n = Number(k);
    const prev = stars[n];
    if (prev === undefined || v > prev) {
      stars[n] = v;
      starsChanged = true;
    }
  }
  if (reached === loaded.reached && !starsChanged) return loaded;
  return { reached, stars: starsChanged ? stars : loaded.stars };
}

function mergeMissionCounts(loaded: MissionCounts | null, live: MissionCounts | null): MissionCounts | null {
  if (!loaded) return live;
  if (!live) return loaded;
  if (loaded.day === live.day) {
    return {
      day: loaded.day,
      questions: loaded.questions + live.questions,
      stops: loaded.stops + live.stops,
      topicTests: loaded.topicTests + live.topicTests,
      exams: loaded.exams + live.exams,
      perfectStops: loaded.perfectStops + live.perfectStops,
    };
  }
  return loaded.day > live.day ? loaded : live;
}

type Ctx = {
  profile: Profile;
  /** Soru tipi başarısı (pekiştirme için next.ts'e verilir). */
  variants: VariantStats;
  /** Seçili çocuğun bugünkü soru sayacı (cihaz önbelleği). */
  daily: DailyCount | null;
  /** Günlük sayacın önbelleği yüklendi mi (yoksa ilk karede 0 görünüp atlar). */
  dailyReady: boolean;
  /** Seçili çocuğun konu testlerindeki en iyi yıldızları (cihazda saklanır). */
  topicStars: TopicStars;
  /** Günlük hedef serisi (cihazda saklanır). */
  streak: DayStreak | null;
  ready: boolean;
  /** Cevabı işler, kaydeder ve güncel profili döner (sıradaki soru seçimi için). */
  record: (a: Answer, mode: Mode) => Profile;
  /** Tamamlanan konu testi sonucunu rekor ise kaydeder. */
  saveTopicOutcome: (o: TopicOutcome) => void;
  /** Numaralı testlerin en iyi sonuçları (cihaz + sunucu birleşimi; DECISIONS #8). */
  testResults: TestResults;
  /** Biten numaralı testi kaydeder (en iyi sonuç geri gitmez) ve sunucuya kuyruklar. */
  saveTestResult: (testId: string, correct: number) => void;
  /** Seçili çocuğun numaralı denemelerdeki en iyi doğru sayıları (cihazda saklanır). */
  examBest: ExamBest;
  /** Biten deneme sonucunu rekor ise kaydeder. */
  saveExamOutcome: (o: ExamOutcome) => void;
  /** Seçili çocuğun macera yolu ilerlemesi (cihazda saklanır). */
  adventure: AdventureState;
  /** Biten durağı işler, kaydeder ve görev olaylarını günceller. */
  completeAdventureStop: (stop: number, stars: Stars) => void;
  /** Seçili çocuğun günlük görev sayaçları (cihazda saklanır). */
  missionCounts: MissionCounts | null;
  lastSession: Session | null;
  setLastSession: (s: Session) => void;
};

const ProgressContext = createContext<Ctx | null>(null);

/** Seçili çocuğun ilerlemesi: önce cihaz önbelleği, sonra sunucuyla birleştirme. */
export function ProgressProvider({
  userId,
  childId,
  children,
}: {
  userId: string | null; // kuyruk veli başına (outbox.ts)
  childId: string | null;
  children: React.ReactNode;
}) {
  const [profile, setProfile] = useState<Profile>(newProfile);
  const [loadedFor, setLoadedFor] = useState<string | null>(null); // önbelleği yüklenen çocuk
  const ready = childId !== null && loadedFor === childId;
  // Son sonuç çocuğa bağlı: çocuk/veli değişince öncekinin deneme cevapları (/results, /exam-review) görünmesin.
  const [lastSessionState, setLastSessionState] = useState<{ childId: string; value: Session } | null>(null);
  const lastSession =
    childId !== null && lastSessionState?.childId === childId ? lastSessionState.value : null;
  const setLastSession = (s: Session) => {
    if (childId !== null) setLastSessionState({ childId, value: s });
  };
  // Aynı karede art arda gelen cevaplarda eski state'i okumamak için ref.
  const ref = useRef(profile);
  const [variants, setVariants] = useState<VariantStats>({});
  const variantsRef = useRef(variants);
  // Günlük sayaç ait olduğu çocukla saklanır: çocuk değişince önceki çocuğun sayısı taşınmaz.
  const [dailyState, setDailyState] = useState<{ childId: string; value: DailyCount | null } | null>(null);
  const daily = childId !== null && dailyState?.childId === childId ? dailyState.value : null;
  const dailyRef = useRef<DailyCount | null>(null);
  const [dailyLoadedFor, setDailyLoadedFor] = useState<string | null>(null);
  const [streakState, setStreakState] = useState<{ childId: string; value: DayStreak | null } | null>(null);
  const streak = childId !== null && streakState?.childId === childId ? streakState.value : null;
  const streakRef = useRef<DayStreak | null>(null);
  const dailyReady =
    childId === null || !userId || (dailyLoadedFor === childId && streakState?.childId === childId);
  // Konu yıldızları ait olduğu çocukla saklanır: çocuk değişince önceki çocuğun yıldızı taşınmaz.
  const [topicStarsState, setTopicStarsState] = useState<{ childId: string; value: TopicStars } | null>(null);
  const topicStars =
    childId !== null && topicStarsState?.childId === childId ? topicStarsState.value : EMPTY_TOPIC_STARS;
  const topicStarsRef = useRef<TopicStars>({});
  const [testResultsState, setTestResultsState] = useState<{ childId: string; value: TestResults } | null>(null);
  const testResults =
    childId !== null && testResultsState?.childId === childId ? testResultsState.value : EMPTY_TEST_RESULTS;
  const testResultsRef = useRef<TestResults>({});
  const [examBestState, setExamBestState] = useState<{ childId: string; value: ExamBest } | null>(null);
  const examBest = childId !== null && examBestState?.childId === childId ? examBestState.value : EMPTY_EXAM_BEST;
  const examBestRef = useRef<ExamBest>({});
  const [adventureState, setAdventureState] = useState<{ childId: string; value: AdventureState } | null>(null);
  const adventure =
    childId !== null && adventureState?.childId === childId ? adventureState.value : initialAdventure;
  const adventureRef = useRef<AdventureState>(initialAdventure);
  const [missionCountsState, setMissionCountsState] = useState<{
    childId: string;
    value: MissionCounts | null;
  } | null>(null);
  const missionCounts =
    childId !== null && missionCountsState?.childId === childId ? missionCountsState.value : null;
  const missionCountsRef = useRef<MissionCounts | null>(null);

  useEffect(() => {
    if (!childId || !userId) {
      dailyRef.current = null;
      topicStarsRef.current = {};
      testResultsRef.current = {};
      examBestRef.current = {};
      streakRef.current = null;
      adventureRef.current = initialAdventure;
      missionCountsRef.current = null;
      return;
    }
    const outbox = outboxFor(userId);
    let cancelled = false;
    const apply = (p: Profile) => {
      if (cancelled) return;
      ref.current = p;
      setProfile(p);
    };
    // Sıra ve iptal kuralları: src/core/profileSync.ts (birim testli).
    syncProfile(
      childId,
      { loadLocal: loadProfile, saveLocal: saveProfile, flush: () => outbox.flush(), fetchRemote: fetchProfile },
      { current: () => ref.current, apply, onLocalLoaded: () => setLoadedFor(childId), cancelled: () => cancelled },
    ).catch(() => {}); // önbellek okuma/yazma hatası: eldeki profille devam
    // Tip istatistiği: önce önbellek, sonra sunucu günlüğüyle birleştir (anahtar başına çok denenen kazanır).
    const applyVariants = (v: VariantStats) => {
      if (cancelled) return;
      variantsRef.current = v;
      setVariants(v);
      saveVariants(childId, v);
    };
    variantsRef.current = {};
    loadVariants(childId)
      .then((local) => applyVariants(mergeVariantStats(variantsRef.current, local)))
      .then(() => outbox.flush())
      .then(() => fetchVariantStats(childId))
      .then((remote) => applyVariants(mergeVariantStats(variantsRef.current, remote)))
      .catch(() => {}); // çevrimdışı: önbellekle devam
    // Günlük soru sayacı: çocuk değişince sıfırla, önbellek gelince canlı cevaplarla birleştir.
    dailyRef.current = null;
    loadDaily(childId)
      .then((loaded) => {
        if (cancelled) return;
        const merged = mergeDaily(loaded, dailyRef.current);
        dailyRef.current = merged;
        setDailyState({ childId, value: merged });
        setDailyLoadedFor(childId);
        if (merged) saveDaily(childId, merged);
      })
      .catch(() => {
        if (!cancelled) setDailyLoadedFor(childId); // okunamadı: 0'dan devam, ekran takılmasın
      });
    // Konu yıldızları: çocuk değişince sıfırla, önbellek gelince canlı kayıtlarla birleştir (yüksek yıldız kazanır).
    topicStarsRef.current = {};
    loadTopicStars(childId)
      .then((loaded) => {
        if (cancelled) return;
        const merged = mergeTopicStars(loaded, topicStarsRef.current);
        topicStarsRef.current = merged;
        setTopicStarsState({ childId, value: merged });
        if (merged !== loaded) saveTopicStars(childId, merged);
      })
      .catch(() => {});
    // Test sonuçları: önbellek → kuyruğu gönder → sunucu; her adımda canlı kayıtlarla birleştir (en iyi kazanır).
    testResultsRef.current = {};
    const applyResults = (incoming: TestResults) => {
      if (cancelled) return;
      const merged = mergeResults(incoming, testResultsRef.current);
      testResultsRef.current = merged;
      setTestResultsState({ childId, value: merged });
      saveTestResults(childId, merged);
    };
    loadTestResults(childId)
      .then(applyResults)
      .then(() => outbox.flush())
      .then(() => fetchTestResults(childId))
      .then(applyResults)
      .catch(() => {}); // çevrimdışı: önbellekle devam
    // Deneme rekorları: önbellek gelince canlı kayıtlarla birleştir (yüksek olan kazanır).
    examBestRef.current = {};
    loadExamBest(childId)
      .then((loaded) => {
        if (cancelled) return;
        const merged: ExamBest = { ...loaded };
        for (const [k, v] of Object.entries(examBestRef.current)) merged[+k] = Math.max(v, merged[+k] ?? 0);
        examBestRef.current = merged;
        setExamBestState({ childId, value: merged });
        saveExamBest(childId, merged);
      })
      .catch(() => {});
    // Seri: yükleme bitmeden hedef tamamlandıysa (canlı kayıt) o gün yüklenen seriye işlenir.
    streakRef.current = null;
    loadStreak(childId)
      .then((loaded) => {
        if (cancelled) return;
        const live = streakRef.current;
        const merged = live ? recordGoalDay(loaded, live.lastDay) : loaded;
        streakRef.current = merged;
        setStreakState({ childId, value: merged });
        if (merged && merged !== loaded) saveStreak(childId, merged);
      })
      .catch(() => {
        if (!cancelled) setStreakState({ childId, value: streakRef.current });
      });
    // Macera yolu: çocuk değişince sıfırla, önbellek gelince canlı kayıtlarla birleştir (yüksek olan kazanır).
    adventureRef.current = initialAdventure;
    loadAdventure(childId)
      .then((loaded) => {
        if (cancelled) return;
        const merged = mergeAdventure(loaded, adventureRef.current);
        adventureRef.current = merged;
        setAdventureState({ childId, value: merged });
        if (merged !== loaded) saveAdventure(childId, merged);
      })
      .catch(() => {});
    // Günlük görev sayaçları: çocuk değişince sıfırla, önbellek gelince canlı olaylarla birleştir.
    missionCountsRef.current = null;
    loadMissions(childId)
      .then((loaded) => {
        if (cancelled) return;
        const merged = mergeMissionCounts(loaded, missionCountsRef.current);
        missionCountsRef.current = merged;
        setMissionCountsState({ childId, value: merged });
        if (merged && merged !== loaded) {
          saveMissions(childId, merged);
          if (isMissionDone(merged, merged.day)) {
            const s = recordGoalDay(streakRef.current, merged.day);
            if (s !== streakRef.current) {
              streakRef.current = s;
              setStreakState({ childId, value: s });
              saveStreak(childId, s);
            }
          }
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [userId, childId]);

  const recordMissions = (events: readonly MissionEvent[], day = istanbulDayKey(new Date())) => {
    if (!childId || events.length === 0) return;
    let next = missionCountsRef.current;
    for (const event of events) next = addMissionEvent(next, day, event);
    if (!next) return;
    missionCountsRef.current = next;
    setMissionCountsState({ childId, value: next });
    saveMissions(childId, next);
    if (isMissionDone(next, day)) {
      const s = recordGoalDay(streakRef.current, day);
      if (s !== streakRef.current) {
        streakRef.current = s;
        setStreakState({ childId, value: s });
        saveStreak(childId, s);
      }
    }
  };

  const record = (a: Answer, mode: Mode) => {
    const p = update(ref.current, a.skill, a.difficulty, a.correct);
    ref.current = p;
    setProfile(p);
    const v = recordVariant(variantsRef.current, a.skill, a.variant, a.correct);
    variantsRef.current = v;
    setVariants(v);
    if (childId) {
      const now = new Date();
      const d = addAnswer(dailyRef.current, now);
      dailyRef.current = d;
      setDailyState({ childId, value: d });
      saveDaily(childId, d);
      recordMissions(['questions'], istanbulDayKey(now));
    }
    if (childId && userId) {
      const outbox = outboxFor(userId);
      saveProfile(childId, p);
      saveVariants(childId, v);
      const row = { id: Crypto.randomUUID(), child_id: childId, mode, answered_at: new Date().toISOString(), ...a };
      outbox.enqueue(row, p).then(outbox.flush);
    }
    return p;
  };

  const saveTopicOutcome = (outcome: TopicOutcome) => {
    if (!childId) return;
    if (outcome.complete) recordMissions(['topicTests']);
    const next = applyResult(topicStarsRef.current, outcome);
    if (next === topicStarsRef.current) return;
    topicStarsRef.current = next;
    setTopicStarsState({ childId, value: next });
    saveTopicStars(childId, next);
  };

  const saveTestResult = (testId: string, correct: number) => {
    if (!childId) return;
    recordMissions(['topicTests']);
    const r = mergeResult(testResultsRef.current[testId], testId, correct);
    const next = { ...testResultsRef.current, [testId]: r };
    testResultsRef.current = next;
    setTestResultsState({ childId, value: next });
    saveTestResults(childId, next);
    if (userId) {
      const outbox = outboxFor(userId);
      outbox
        .enqueueResult({
          child_id: childId,
          test_id: testId,
          best_correct: r.bestCorrect,
          best_stars: r.bestStars,
          attempts: r.attempts,
        })
        .then(outbox.flush);
    }
  };

  const saveExamOutcome = (outcome: ExamOutcome) => {
    if (!childId) return;
    recordMissions(['exams']);
    const next = applyExamResult(examBestRef.current, outcome);
    if (next === examBestRef.current) return;
    examBestRef.current = next;
    setExamBestState({ childId, value: next });
    saveExamBest(childId, next);
  };

  const completeAdventureStop = (stop: number, stars: Stars) => {
    if (!childId) return;
    const next = completeStop(adventureRef.current, stop, stars);
    if (next !== adventureRef.current) {
      adventureRef.current = next;
      setAdventureState({ childId, value: next });
      saveAdventure(childId, next);
    }
    recordMissions(stars === 3 ? ['stops', 'perfectStops'] : ['stops']);
  };

  const value: Ctx = {
    profile,
    variants,
    daily,
    dailyReady,
    topicStars,
    streak,
    ready,
    record,
    saveTopicOutcome,
    testResults,
    saveTestResult,
    examBest,
    saveExamOutcome,
    adventure,
    completeAdventureStop,
    missionCounts,
    lastSession,
    setLastSession,
  };
  return <ProgressContext.Provider value={value}>{children}</ProgressContext.Provider>;
}

export function useProgress() {
  const ctx = useContext(ProgressContext);
  if (!ctx) throw new Error('useProgress, ProgressProvider içinde kullanılmalı');
  return ctx;
}
