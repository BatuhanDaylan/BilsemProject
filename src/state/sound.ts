import { useEffect, useState } from 'react';

import { parseSoundSetting } from '@/core/speech';
import { loadSound, saveSound } from '@/core/storage';

/**
 * Çocuğun ses aç/kapa ayarı (cihazda saklanır, testler arasında kalır).
 * `loaded` false iken otomatik okuma yapılmamalı: kayıtlı "kapalı" gelmeden bir an okuyup susmasın.
 */
export function useSoundSetting(
  childId: string | undefined,
  grade: number | null | undefined,
): { on: boolean; loaded: boolean; setOn: (on: boolean) => void } {
  const [stored, setStored] = useState<{ childId: string; raw: string | null } | null>(null);
  const [chosen, setChosen] = useState<boolean | null>(null);

  useEffect(() => {
    if (!childId) return;
    let active = true;
    void loadSound(childId).then((raw) => {
      if (active) setStored({ childId, raw });
    });
    return () => {
      active = false;
    };
  }, [childId]);

  const current = childId && stored?.childId === childId ? stored : null;
  const loaded = current !== null || chosen !== null;
  const on = chosen ?? (current ? parseSoundSetting(current.raw, grade) : false);

  const setOn = (value: boolean) => {
    setChosen(value);
    if (childId) void saveSound(childId, value);
  };

  return { on, loaded, setOn };
}
