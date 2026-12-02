import { weakestSkill, type Profile } from './adaptive';
import { BANK_SKILLS, SKILL_LABELS, SKILLS, type Skill } from './types';

/** child_report() SQL fonksiyonunun döndürdüğü ham veri. */
export type RawReport = {
  skills: {
    skill: string;
    attempts: number;
    correct: number;
    recent_attempts: number;
    recent_correct: number;
    avg_difficulty: number;
  }[];
  daily: { day: string; attempts: number; correct: number }[]; // 'YYYY-MM-DD', eskiden yeniye
};

export type Trend = 'up' | 'down' | 'flat' | null;
export type SkillRow = {
  skill: Skill;
  label: string;
  attempts: number;
  accuracy: number | null; // 0-100, hiç cevap yoksa null
  trend: Trend;
};
export type Report = {
  week: { attempts: number; correct: number; accuracy: number | null; activeDays: number };
  daily: { day: string; label: string; attempts: number; correct: number }[];
  skills: SkillRow[];
  focus: Skill | null;
};

const MIN_FOR_TREND = 3; // karşılaştırılan iki dönemde de en az bu kadar cevap
const TREND_POINTS = 10; // doğru oranında bu kadar puan fark → yükseliş/düşüş
const WEEKDAYS = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

const pct = (correct: number, attempts: number) => (attempts ? Math.round((100 * correct) / attempts) : null);

/** 'YYYY-MM-DD' → kısa Türkçe gün adı (UTC ile: cihaz saat dilimi sonucu değiştirmez). */
export function weekdayLabel(day: string): string {
  const [y, m, d] = day.split('-').map(Number);
  return WEEKDAYS[new Date(Date.UTC(y, m - 1, d)).getUTCDay()];
}

/** Son dönemi önceki dönemle karşılaştır. */
function trendOf(s: RawReport['skills'][number]): Trend {
  const olderAttempts = s.attempts - s.recent_attempts;
  if (s.recent_attempts < MIN_FOR_TREND || olderAttempts < MIN_FOR_TREND) return null;
  const diff = pct(s.recent_correct, s.recent_attempts)! - pct(s.correct - s.recent_correct, olderAttempts)!;
  return diff >= TREND_POINTS ? 'up' : diff <= -TREND_POINTS ? 'down' : 'flat';
}

/**
 * `profile`: sunucudaki beceri puanları (skill_stats). Odak, ana ekranla aynı kuralla (weakestSkill) seçilir:
 * doğru oranı uyarlama yüzünden ~%70'te eşitlendiği için zayıflığı göstermez. Banka boşsa sözel önerilmez.
 */
export function buildReport(raw: RawReport, profile: Profile, bankSize: number): Report {
  const bySkill = new Map(raw.skills.map((s) => [s.skill, s]));
  // Tüm beceriler sabit sırada (sunucunun bilmediği eski/yeni beceriler sessizce atlanır).
  const skills: SkillRow[] = SKILLS.map((skill) => {
    const s = bySkill.get(skill);
    return {
      skill,
      label: SKILL_LABELS[skill],
      attempts: s?.attempts ?? 0,
      accuracy: s ? pct(s.correct, s.attempts) : null,
      trend: s ? trendOf(s) : null,
    };
  });

  const focus = weakestSkill(profile, bankSize > 0 ? [] : BANK_SKILLS);

  const attempts = raw.daily.reduce((n, d) => n + d.attempts, 0);
  const correct = raw.daily.reduce((n, d) => n + d.correct, 0);
  return {
    week: { attempts, correct, accuracy: pct(correct, attempts), activeDays: raw.daily.filter((d) => d.attempts > 0).length },
    daily: raw.daily.map((d) => ({ ...d, label: weekdayLabel(d.day) })),
    skills,
    focus,
  };
}
