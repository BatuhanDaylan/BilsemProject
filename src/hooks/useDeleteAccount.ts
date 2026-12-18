import { useRef, useState } from 'react';

import { confirmDestructive, notify } from '@/components/dialogs';
import { clearParentVerification } from '@/core/parentGate';
import { clearAllProfiles } from '@/core/storage';
import { forgetOutbox } from '@/data/outbox';
import { deleteMyAccount, endLocalSession } from '@/data/remote';
import { useSession } from '@/state/session';

/**
 * Veli hesabını ve tüm çocuk profillerini kalıcı olarak silme kancası.
 * Onay penceresi, sunucudan silme, yerel temizlik ve oturum kapatma sırasını tek yerde yürütür.
 */
export function useDeleteAccount(): { deleting: boolean; removeAccount: () => void } {
  const { selectChild, clearPendingChild, session } = useSession();
  const userId = session?.user.id ?? null;
  const [deleting, setDeleting] = useState(false);
  const deletingRef = useRef(false);

  const removeAccount = () => {
    if (deleting || deletingRef.current) return;
    confirmDestructive(
      'Hesabınız silinsin mi?',
      'Veli hesabınız, tüm çocuk profilleri ve çalışma verileri kalıcı olarak silinir. Bu işlem geri alınamaz.',
      'Hesabı sil',
      async () => {
        if (deletingRef.current) return;
        deletingRef.current = true;
        setDeleting(true);
        try {
          await deleteMyAccount();
        } catch {
          deletingRef.current = false;
          setDeleting(false);
          return notify('Hesap silinemedi', 'İnternet bağlantınızı kontrol edip tekrar deneyin.');
        }
        // Sunucuda her şey silindi; cihazda kalan önbellek, bekletilen çocuk ve kuyruk da gitsin.
        // Önce bekletilen çocuğu ve seçimi bırak ki ilerleme senkronu/bootstrap eski veriyi geri yazmasın.
        await clearPendingChild().catch(() => {});
        clearParentVerification();
        selectChild(null);
        await clearAllProfiles();
        if (userId) await forgetOutbox(userId);
        await endLocalSession(); // oturum kapanınca kök düzen giriş ekranına götürür
        notify('Hesabınız silindi', 'Tüm verileriniz kalıcı olarak silindi.');
      },
    );
  };

  return { deleting, removeAccount };
}
