import type { PendingChild } from '../pendingChild';
import { resolvePostAuth, type PostAuthChild, type PostAuthDeps } from '../postAuth';

type SetupOpts = {
  children?: PostAuthChild[];
  listError?: Error;
  addError?: Error;
  clearError?: Error;
};

function setup(opts: SetupOpts = {}) {
  const calls: string[] = [];
  const added: { name: string; grade: number }[] = [];
  const selected: PostAuthChild[] = [];
  let clearCount = 0;

  const deps: PostAuthDeps = {
    listChildren: async () => {
      calls.push('listChildren');
      if (opts.listError) throw opts.listError;
      return opts.children ?? [];
    },
    addChild: async (name, grade) => {
      calls.push('addChild');
      added.push({ name, grade });
      if (opts.addError) throw opts.addError;
      return { id: 'c-new', name, grade };
    },
    selectChild: (child) => {
      calls.push(`selectChild:${child.id}`);
      selected.push(child);
    },
    store: {
      clear: async () => {
        calls.push('store.clear');
        clearCount += 1;
        if (opts.clearError) throw opts.clearError;
      },
    },
  };

  return { deps, calls, added, selected, getClearCount: () => clearCount };
}

const ELA: PendingChild = { name: 'Ela', grade: 2 };
const CHILD_1: PostAuthChild = { id: 'c-1', name: 'Mert', grade: 1 };
const CHILD_2: PostAuthChild = { id: 'c-2', name: 'Zeynep', grade: 3 };

describe('resolvePostAuth (oturum sonrası çocuk çözümleme)', () => {
  it('0 çocuk + bekletilen çocuk: kaydeder, seçer ve depodan temizler', async () => {
    const t = setup({ children: [] });
    const result = await resolvePostAuth(t.deps, ELA);

    expect(result).toEqual({ action: 'ready', child: { id: 'c-new', name: 'Ela', grade: 2 } });
    expect(t.added).toEqual([{ name: 'Ela', grade: 2 }]);
    expect(t.selected).toEqual([{ id: 'c-new', name: 'Ela', grade: 2 }]);
    expect(t.getClearCount()).toBe(1);
    expect(t.calls).toEqual(['listChildren', 'addChild', 'selectChild:c-new', 'store.clear']);
  });

  it('0 çocuk + bekletilen çocuk + addChild hatası: pending korunur, retry_pending döner', async () => {
    const t = setup({ children: [], addError: new Error('ağ kesildi') });
    const result = await resolvePostAuth(t.deps, ELA);

    expect(result).toEqual({ action: 'retry_pending', pending: ELA });
    expect(t.added).toEqual([{ name: 'Ela', grade: 2 }]);
    expect(t.selected).toEqual([]);
    expect(t.getClearCount()).toBe(0);
  });

  it('0 çocuk + bekletilen çocuk yok: child_setup döner, yazma/temizleme yapılmaz', async () => {
    const t = setup({ children: [] });
    const result = await resolvePostAuth(t.deps, null);

    expect(result).toEqual({ action: 'child_setup' });
    expect(t.calls).toEqual(['listChildren']);
  });

  it('1 çocuk + bekletilen çocuk yok: otomatik seçer, ekleme/temizleme yapmaz', async () => {
    const t = setup({ children: [CHILD_1] });
    const result = await resolvePostAuth(t.deps, null);

    expect(result).toEqual({ action: 'ready', child: CHILD_1 });
    expect(t.added).toEqual([]);
    expect(t.selected).toEqual([CHILD_1]);
    expect(t.getClearCount()).toBe(0);
  });

  it('1 çocuk + bayat bekletilen çocuk: çift kayıt yapmaz, pending temizler ve mevcut çocuğu seçer', async () => {
    const t = setup({ children: [CHILD_1] });
    const result = await resolvePostAuth(t.deps, ELA);

    expect(result).toEqual({ action: 'ready', child: CHILD_1 });
    expect(t.added).toEqual([]);
    expect(t.selected).toEqual([CHILD_1]);
    expect(t.getClearCount()).toBe(1);
  });

  it('2+ çocuk + bekletilen çocuk yok: choose_child döner, seçim yapılmaz', async () => {
    const t = setup({ children: [CHILD_1, CHILD_2] });
    const result = await resolvePostAuth(t.deps, null);

    expect(result).toEqual({ action: 'choose_child' });
    expect(t.added).toEqual([]);
    expect(t.selected).toEqual([]);
    expect(t.getClearCount()).toBe(0);
  });

  it('2+ çocuk + bayat bekletilen çocuk: çift kayıt yapmaz, pending temizler ve choose_child döner', async () => {
    const t = setup({ children: [CHILD_1, CHILD_2] });
    const result = await resolvePostAuth(t.deps, ELA);

    expect(result).toEqual({ action: 'choose_child' });
    expect(t.added).toEqual([]);
    expect(t.selected).toEqual([]);
    expect(t.getClearCount()).toBe(1);
  });

  it('listChildren hatası: pending korunur, addChild/selectChild çağrılmaz, retry_load döner', async () => {
    const t = setup({ listError: new Error('çevrimdışı') });
    const result = await resolvePostAuth(t.deps, ELA);

    expect(result).toEqual({ action: 'retry_load' });
    expect(t.added).toEqual([]);
    expect(t.selected).toEqual([]);
    expect(t.getClearCount()).toBe(0);
  });

  it('store.clear hata fırlatsa bile oluşturulan veya seçilen çocuk bozulmaz', async () => {
    const t1 = setup({ children: [], clearError: new Error('depolama dolu') });
    expect(await resolvePostAuth(t1.deps, ELA)).toEqual({
      action: 'ready',
      child: { id: 'c-new', name: 'Ela', grade: 2 },
    });

    const t2 = setup({ children: [CHILD_1], clearError: new Error('depolama dolu') });
    expect(await resolvePostAuth(t2.deps, ELA)).toEqual({ action: 'ready', child: CHILD_1 });
  });
});

describe('resolvePostAuth — girişte (kayıt değil) bekletilen çocuk sessizce kaydedilmez', () => {
  it('çocuksuz hesap: kaydetmez, veliye onaylatmak için child_setup döner, bilgiyi korur', async () => {
    const t = setup({ children: [] });
    const result = await resolvePostAuth(t.deps, ELA, { autoSavePending: false });
    expect(result).toEqual({ action: 'child_setup' });
    expect(t.added).toEqual([]);
    expect(t.getClearCount()).toBe(0);
  });

  it('çocuklu hesap: bekletilen bilgiyi yine siler ve tek çocuğu seçer', async () => {
    const t = setup({ children: [CHILD_1] });
    const result = await resolvePostAuth(t.deps, ELA, { autoSavePending: false });
    expect(result).toEqual({ action: 'ready', child: CHILD_1 });
    expect(t.added).toEqual([]);
    expect(t.getClearCount()).toBe(1);
  });
});
