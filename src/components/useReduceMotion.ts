import { useEffect, useState } from 'react';
import { AccessibilityInfo } from 'react-native';

/** Sistemin "Hareketi Azalt" (Reduce Motion) erişilebilirlik ayarını canlı izler. */
export function useReduceMotion(): boolean {
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let alive = true;
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', (enabled) => {
      if (alive) setReduceMotion(enabled);
    });
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (alive) setReduceMotion(enabled);
      })
      .catch(() => {});
    return () => {
      alive = false;
      sub.remove();
    };
  }, []);

  return reduceMotion;
}
