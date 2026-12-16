import type { PendingChild, PendingChildStore } from './pendingChild';

/**
 * Oturum açıldığında cihazda seçili çocuk yoksa sunucudaki profiller ve bekletilen çocukla ne yapılacağını
 * belirler. Önce sunucudaki listeyi okur: ağ kesintisi sonrası tekrar denemede ya da hesabı olan velinin
 * yanlışlıkla kayıt akışından gelmesinde çift çocuk profili oluşmaz.
 */
export type PostAuthChild = { id: string; name: string; grade: number };

export type PostAuthDeps<C extends PostAuthChild = PostAuthChild> = {
  listChildren: () => Promise<C[]>;
  addChild: (name: string, grade: number) => Promise<C>;
  selectChild: (child: C) => void | Promise<void>;
  store: Pick<PendingChildStore, 'clear'>;
};

export type PostAuthResult<C extends PostAuthChild = PostAuthChild> =
  | { action: 'ready'; child: C }
  | { action: 'child_setup' }
  | { action: 'choose_child' }
  | { action: 'retry_load' }
  | { action: 'retry_pending'; pending: PendingChild };

async function clearPendingSafely(store: Pick<PendingChildStore, 'clear'>): Promise<void> {
  try {
    await store.clear();
  } catch {
    // Temizlenemezse sonraki açılışta sunucuda çocuk görülünce zaten yok sayılır.
  }
}

export async function resolvePostAuth<C extends PostAuthChild = PostAuthChild>(
  deps: PostAuthDeps<C>,
  pendingChild: PendingChild | null,
  /** false = girişle açılan oturum: çocuksuz hesaba bekletilen çocuk sessizce yazılmaz (ortak telefonda başka
   *  velinin bilgisi olabilir); child_setup döner, ekran bilgiyle dolu açılır ve veli onaylar. Kayıtta true. */
  opts: { autoSavePending: boolean } = { autoSavePending: true },
): Promise<PostAuthResult<C>> {
  let existing: C[];
  try {
    existing = await deps.listChildren();
  } catch {
    return { action: 'retry_load' };
  }

  if (existing.length === 0) {
    if (!pendingChild || !opts.autoSavePending) return { action: 'child_setup' };
    let created: C;
    try {
      created = await deps.addChild(pendingChild.name, pendingChild.grade);
    } catch {
      return { action: 'retry_pending', pending: pendingChild };
    }
    await deps.selectChild(created);
    await clearPendingSafely(deps.store);
    return { action: 'ready', child: created };
  }

  if (pendingChild) {
    await clearPendingSafely(deps.store);
  }

  if (existing.length === 1) {
    await deps.selectChild(existing[0]);
    return { action: 'ready', child: existing[0] };
  }

  return { action: 'choose_child' };
}
