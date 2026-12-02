import * as Speech from 'expo-speech';
import { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Pressable, StyleSheet } from 'react-native';
import Svg, { Path } from 'react-native-svg';

import { SPEECH_LANGUAGE, SPEECH_RATE } from '@/core/speech';

import { C, R, SHADOW } from './theme';

async function safeStop(): Promise<void> {
  try {
    await Speech.stop();
  } catch {
    // Web veya desteklenmeyen ortamda sessizce yoksay.
  }
}

export function SpeakButton({
  text,
  speechKey,
  autoSpeak = false,
}: {
  text: string;
  speechKey?: string;
  autoSpeak?: boolean;
}) {
  const trimmed = text.trim();
  const activeKey = speechKey ?? trimmed;
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);
  const speaking = speakingKey === activeKey && trimmed.length > 0;
  const tokenRef = useRef(0);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    if (autoSpeak && trimmed) {
      const token = ++tokenRef.current;
      void (async () => {
        try {
          const screenReaderEnabled = await AccessibilityInfo.isScreenReaderEnabled();
          if (!active || !mountedRef.current || tokenRef.current !== token || screenReaderEnabled) {
            return;
          }
        } catch {
          if (!active || !mountedRef.current || tokenRef.current !== token) {
            return;
          }
        }

        await safeStop();
        if (!active || !mountedRef.current || tokenRef.current !== token) {
          return;
        }

        const done = () => {
          if (active && mountedRef.current && tokenRef.current === token) {
            setSpeakingKey(null);
          }
        };
        try {
          Speech.speak(trimmed, {
            language: SPEECH_LANGUAGE,
            rate: SPEECH_RATE,
            onStart: () => {
              if (active && mountedRef.current && tokenRef.current === token) {
                setSpeakingKey(activeKey);
              }
            },
            onDone: done,
            onStopped: done,
            onError: done,
          });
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
  }, [trimmed, activeKey, autoSpeak]);

  const onPress = () => {
    if (!trimmed) return;
    if (speaking) {
      tokenRef.current += 1;
      setSpeakingKey(null);
      void safeStop();
      return;
    }
    const token = ++tokenRef.current;
    setSpeakingKey(activeKey);
    void (async () => {
      await safeStop();
      if (!mountedRef.current || tokenRef.current !== token) {
        return;
      }
      const done = () => {
        if (mountedRef.current && tokenRef.current === token) {
          setSpeakingKey(null);
        }
      };
      try {
        Speech.speak(trimmed, {
          language: SPEECH_LANGUAGE,
          rate: SPEECH_RATE,
          onStart: () => {
            if (mountedRef.current && tokenRef.current === token) {
              setSpeakingKey(activeKey);
            }
          },
          onDone: done,
          onStopped: done,
          onError: done,
        });
      } catch {
        if (mountedRef.current && tokenRef.current === token) {
          setSpeakingKey(null);
        }
      }
    })();
  };

  const iconColor = speaking ? C.primaryText : C.primary;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={speaking ? 'Okumayı durdur' : 'Yönergeyi sesli oku'}
      accessibilityHint={speaking ? 'Okumayı durdurmak için dokun' : 'Yönergeyi Türkçe sesli dinlemek için dokun'}
      accessibilityState={{ selected: speaking }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.btn,
        speaking && styles.btnActive,
        pressed && styles.btnPressed,
      ]}
    >
      <Svg width={24} height={24} viewBox="0 0 24 24" fill="none">
        <Path
          d="M11 5L6 9H3v6h3l5 4V5z"
          fill={iconColor}
          stroke={iconColor}
          strokeWidth={1.8}
          strokeLinejoin="round"
        />
        <Path
          d="M15.5 8.5a5 5 0 0 1 0 7"
          stroke={iconColor}
          strokeWidth={2.2}
          strokeLinecap="round"
        />
        {speaking ? (
          <Path
            d="M18.5 5.5a9 9 0 0 1 0 13"
            stroke={iconColor}
            strokeWidth={2.2}
            strokeLinecap="round"
          />
        ) : null}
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
  btnActive: {
    backgroundColor: C.primary,
    borderColor: C.primaryDark,
  },
  btnPressed: {
    transform: [{ scale: 0.95 }],
  },
});
