import { newProfile, update, type Profile } from '../adaptive';
import { syncProfile, type SyncDeps, type SyncHooks } from '../profileSync';

/** Dışarıdan çözülebilen Promise: sunucu cevabının ne zaman geleceğini test belirler. */
function deferred<T>() {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const tick = () => new Promise((r) => setTimeout(r, 0));

/** Sahte G/Ç + progress.tsx'teki ref/state davranışının aynısı (current = son uygulanan ya da cevaplanan profil). */
function setup(overrides: Partial<SyncDeps> = {}) {
  let current = newProfile();
  let cancelled = false;
  const applied: Profile[] = [];
  const saved: [string, Profile][] = [];
  const loaded: string[] = [];
  const deps: SyncDeps = {
    loadLocal: async () => newProfile(),
    saveLocal: (id, p) => {
      saved.push([id, p]);
    },
    flush: async () => {},
    fetchRemote: async () => newProfile(),
    ...overrides,
  };
  const hooks: SyncHooks = {
    current: () => current,
    apply: (p) => {
      current = p;
      applied.push(p);
    },
    onLocalLoaded: () => loaded.push('c1'),
    cancelled: () => cancelled,
  };
  return {
    deps,
    hooks,
    applied,
    saved,
    loaded,
    answer: () => {
      current = update(current, 'number', 3, true); // progress.tsx record() ref'i böyle ilerletir
    },
    cancel: () => {
      cancelled = true;
    },
  };
}

describe('syncProfile', () => {
  test('preserves answers given while fetch is pending', async () => {
    const remote = deferred<Profile>();
    const t = setup({ fetchRemote: () => remote.promise });
    const run = syncProfile('c1', t.deps, t.hooks);
    await tick();
    t.answer();
    t.answer();
    remote.resolve(newProfile());
    await run;
    const last = t.applied[t.applied.length - 1];
    expect(last.number.attempts).toBe(2);
    expect(t.saved).toEqual([['c1', last]]);
  });

  test('takes server data when server is ahead', async () => {
    const server = newProfile();
    server.memory = { ability: 3.2, attempts: 5, correct: 4 };
    const t = setup({ fetchRemote: async () => server });
    await syncProfile('c1', t.deps, t.hooks);
    const last = t.applied[t.applied.length - 1];
    expect(last.memory.attempts).toBe(5);
    expect(t.saved).toEqual([['c1', last]]);
  });

  test('cancelled during fetch: no apply, no save', async () => {
    const remote = deferred<Profile>();
    const t = setup({ fetchRemote: () => remote.promise });
    const run = syncProfile('c1', t.deps, t.hooks);
    await tick();
    t.cancel(); // çocuk değişti (effect cleanup)
    remote.resolve(newProfile());
    await run;
    expect(t.applied).toHaveLength(1); // yalnızca önbellek
    expect(t.saved).toEqual([]);
  });

  test('cancelled during local load: nothing applied, nothing fetched', async () => {
    const local = deferred<Profile>();
    const fetchRemote = jest.fn(async () => newProfile());
    const t = setup({ loadLocal: () => local.promise, fetchRemote });
    const run = syncProfile('c1', t.deps, t.hooks);
    t.cancel();
    local.resolve(newProfile());
    await run;
    expect(t.applied).toEqual([]);
    expect(t.loaded).toEqual([]);
    expect(fetchRemote).not.toHaveBeenCalled();
  });

  test('cancelled during flush: remote never fetched', async () => {
    const flush = deferred<void>();
    const fetchRemote = jest.fn(async () => newProfile());
    const t = setup({ flush: () => flush.promise, fetchRemote });
    const run = syncProfile('c1', t.deps, t.hooks);
    await tick();
    t.cancel(); // kuyruk gönderilirken çocuk değişti
    flush.resolve();
    await run;
    expect(fetchRemote).not.toHaveBeenCalled();
    expect(t.saved).toEqual([]);
  });

  test('fetch failure keeps local and does not throw', async () => {
    const t = setup({ fetchRemote: async () => Promise.reject(new Error('ağ yok')) });
    await expect(syncProfile('c1', t.deps, t.hooks)).resolves.toBeUndefined();
    expect(t.applied).toHaveLength(1);
    expect(t.loaded).toEqual(['c1']);
    expect(t.saved).toEqual([]);
  });

  test('flush failure does not stop the merge', async () => {
    const server = newProfile();
    server.memory = { ability: 3.2, attempts: 5, correct: 4 };
    const t = setup({ flush: async () => Promise.reject(new Error('ağ yok')), fetchRemote: async () => server });
    await syncProfile('c1', t.deps, t.hooks);
    expect(t.applied[t.applied.length - 1].memory.attempts).toBe(5);
  });
});
