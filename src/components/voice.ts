import { createAudioPlayer, setAudioModeAsync } from 'expo-audio';
import * as Speech from 'expo-speech';

import { pickVoice, SPEECH_LANGUAGE, SPEECH_RATE, speechClipCandidates, speechClipKey } from '@/core/speech';

import { SPEECH_CLIPS } from './speechClips';

// Cihaz sesi bir kez seçilir; hazır ses dosyası olmayan parçalarda (ör. şıktaki rastgele kelime) kullanılır.
let voicePromise: Promise<string | undefined> | null = null;
function deviceVoice(): Promise<string | undefined> {
  voicePromise ??= Speech.getAvailableVoicesAsync()
    .then((v) => pickVoice(v) ?? undefined)
    .catch(() => undefined);
  return voicePromise;
}

let modeSet = false;
let stopCurrent: (() => void) | null = null;

/** Çalan hazır sesi ve cihaz okumasını durdurur. */
export async function stopVoice(): Promise<void> {
  stopCurrent?.();
  stopCurrent = null;
  try {
    await Speech.stop();
  } catch {
    // Web veya desteklenmeyen ortamda sessizce yoksay.
  }
}

function playClip(source: number): Promise<void> {
  return new Promise((resolve) => {
    const player = createAudioPlayer(source);
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      clearTimeout(guard);
      sub.remove();
      player.remove();
      // Yalnızca kendi durdurucumuzu temizle; bu arada başlamış yeni sesinkini silme.
      if (stopCurrent === finish) stopCurrent = null;
      resolve();
    };
    // Bitiş olayı hiç gelmezse kuyruk takılmasın.
    const guard = setTimeout(finish, 30000);
    const sub = player.addListener('playbackStatusUpdate', (s) => {
      if (s.didJustFinish) finish();
    });
    stopCurrent = finish;
    player.play();
  });
}

async function speakDevice(text: string): Promise<void> {
  const voice = await deviceVoice();
  await new Promise<void>((resolve) => {
    // Seçilen ses bir nedenle çalışmazsa varsayılan sesle bir kez daha dene; soru sessiz kalmasın.
    const speak = (v: string | undefined): void =>
      Speech.speak(text, {
        language: SPEECH_LANGUAGE,
        rate: SPEECH_RATE,
        voice: v,
        onDone: () => resolve(),
        onStopped: () => resolve(),
        onError: () => (v ? speak(undefined) : resolve()),
      });
    speak(voice);
  });
}

/** Parçaları sırayla okur: hazır sıcak ses varsa onu çalar, yoksa cihaz sesiyle okur. `stale` true olunca bırakır. */
export async function sayParts(parts: readonly string[], stale: () => boolean): Promise<void> {
  if (!modeSet) {
    modeSet = true;
    // Telefon sessizdeyken de (iOS) okunsun; cihaz okuyucusu gibi davransın.
    await setAudioModeAsync({ playsInSilentMode: true }).catch(() => undefined);
  }
  for (const part of parts) {
    if (stale()) return;
    // Tüm parçaları hazır olan ilk aday: parçanın tamamı ya da şıkta "Birinci seçenek:" + değer.
    const clips = speechClipCandidates(part)
      .map((keys) => keys.map((k) => SPEECH_CLIPS[speechClipKey(k)]))
      .find((c) => c.every((x) => x !== undefined));
    try {
      if (clips) {
        for (const c of clips) {
          if (stale()) return;
          await playClip(c as number);
        }
      } else await speakDevice(part);
    } catch {
      // Bir parça çalınamazsa sıradakine geç; uygulama çökmesin.
    }
  }
}
