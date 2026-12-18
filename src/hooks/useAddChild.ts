import { router } from 'expo-router';
import { useRef, useState } from 'react';

import { validateChildInput, type ChildGrade } from '@/core/childForm';
import { addChild } from '@/data/remote';
import { useSession } from '@/state/session';

const ADD_ERROR = 'Profil eklenemedi. Ad 1-30 karakter olmalı; bağlantınızı kontrol edin.';

/**
 * Çocuk profili ekleme kancası: doğrulama, çift dokunma koruması, sunucuya kayıt,
 * aktif çocuk seçimi, bekletilen çocuğun temizlenmesi ve ana sayfaya geçiş tek yerde.
 */
/**
 * `goHome`: eklendikten sonra ana sayfaya dönüş. Varsayılan `replace`; /children ekranı (Ayarlar/Profil'den açılabilir)
 * `dismissTo` verir ki yığında eski ana sayfa + Ayarlar kalmasın.
 */
export function useAddChild(goHome: () => void = () => router.replace('/')) {
  const { selectChild, clearPendingChild } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busyRef = useRef(false);

  const submit = async (name: string, grade: ChildGrade | null): Promise<boolean> => {
    if (busyRef.current) return false;
    const checked = validateChildInput(name, grade);
    if (!checked.ok) {
      setError(checked.error);
      return false;
    }
    busyRef.current = true;
    setBusy(true);
    setError(null);
    try {
      const created = await addChild(checked.value.name, checked.value.grade);
      selectChild(created);
      await clearPendingChild().catch(() => {});
      goHome();
      return true;
    } catch {
      busyRef.current = false;
      setBusy(false);
      setError(ADD_ERROR);
      return false;
    }
  };

  return { busy, error, setError, submit };
}
