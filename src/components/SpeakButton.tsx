import * as Speech from 'expo-speech';
import { useEffect, useRef } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { pickVoice, SPEECH_LANGUAGE, SPEECH_RATE } from '@/core/speech';

import { C, R, SHADOW } from './theme';

// Ses listesi bir kez sorulur; bulunamazsa cihaz varsayılanı (undefined).
let voicePromise: Promise<string | undefined> | null = null;
function fixedVoice(): Promise<string | undefined> {
  voicePromise ??= Speech.getAvailableVoicesAsync()
    .then((v) => pickVoice(v) ?? undefined)
    .catch(() => undefined);
  return voicePromise;
}

function speak(text: string, voice: string | undefined) {
  Speech.speak(text, {
    language: SPEECH_LANGUAGE,
    rate: SPEECH_RATE,
    voice,
    // Seçilen ses bir nedenle çalışmazsa varsayılan sesle bir kez daha dene; soru sessiz kalmasın.
    onError: voice ? () => speak(text, undefined) : undefined,
  });
}

async function safeStop(): Promise<void> {
  try {
    await Speech.stop();
  } catch {
    // Web veya desteklenmeyen ortamda sessizce yoksay.
  }
}

/**
 * Ses aç/kapa düğmesi; yalnızca iki görünümü var: açık (dalgalı hoparlör) ve kapalı (çarpılı hoparlör).
 * Açıkken soru otomatik okunur; dokununca susar ve ses kapanır.
 * Kapalıyken dokununca ses açılır ve `soundOn` true olunca aşağıdaki effect soruyu hemen yeniden okur.
 */
export function SpeakButton({
  text,
  speechKey,
  soundOn,
  onToggle,
}: {
  text: string;
  speechKey?: string;
  soundOn: boolean;
  onToggle: (on: boolean) => void;
}) {
  const trimmed = text.trim();
  const activeKey = speechKey ?? trimmed;
  const tokenRef = useRef(0);

  useEffect(() => {
    let active = true;
    if (soundOn && trimmed) {
      const token = ++tokenRef.current;
      const stale = () => !active || tokenRef.current !== token;
      void (async () => {
        try {
          // Ekran okuyucu açıksa metni o okur; üst üste iki ses olmasın.
          if (await AccessibilityInfo.isScreenReaderEnabled()) return;
        } catch {
          // Bilinemezse okumaya devam et.
        }
        if (stale()) return;
        const voice = await fixedVoice();
        if (stale()) return;
        await safeStop();
        if (stale()) return;
        try {
          speak(trimmed, voice);
        } catch {
          // Web/tarayıcı TTS hatasında uygulama çökmesin.
        }
      })();
    }
    return () => {
      active = false;
      tokenRef.current += 1;
      void safeStop();
    };
  }, [trimmed, activeKey, soundOn]);

  const onPress = () => {
    if (soundOn) {
      tokenRef.current += 1;
      void safeStop();
    }
    onToggle(!soundOn);
  };

  const iconColor = soundOn ? C.primary : C.muted;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={soundOn ? 'Sesi kapat' : 'Sesi aç'}
      accessibilityHint={
        soundOn ? 'Sorular artık sesli okunmaz' : 'Bu soru ve sonraki sorular Türkçe sesli okunur'
      }
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => [styles.btn, !soundOn && styles.btnOff, pressed && styles.btnPressed]}
    >
      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
        <Path
          d="M11 5L6 9H3v6h3l5 4V5z"
          fill={iconColor}
          stroke={iconColor}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
        {soundOn ? (
          <Path
            d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"
            stroke={iconColor}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
        ) : (
          <Path
            d="M15.5 9.5l5 5M20.5 9.5l-5 5"
            stroke={iconColor}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
        )}
      </Svg>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  btn: {
    width: 50,
    height: 50,
    borderRadius: R.pill,
    backgroundColor: C.primarySoft,
    borderWidth: 2,
    borderColor: C.primary,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    ...SHADOW.card,
  },
  btnOff: {
    backgroundColor: C.card,
    borderColor: C.borderStrong,
  },
  btnPressed: {
    transform: [{ scale: 0.95 }],
  },
});
