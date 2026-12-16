import { homeGateDecision, retryPendingMessage } from '../homeGate';
import type { PendingChild } from '../pendingChild';
import type { PostAuthChild } from '../postAuth';

const CHILD: PostAuthChild = { id: 'c-1', name: 'Ela', grade: 2 };
const PENDING: PendingChild = { name: 'Ela', grade: 2 };

describe('homeGateDecision (ana sayfa oturum sonrası kapı kararı)', () => {
  it('seçili çocuk varsa bootstrap durumundan bağımsız ana sayfayı açar', () => {
    expect(homeGateDecision(true, { status: 'idle' })).toEqual({ kind: 'home' });
    expect(homeGateDecision(true, { status: 'loading' })).toEqual({ kind: 'home' });
    expect(homeGateDecision(true, { status: 'done', result: { action: 'ready', child: CHILD } })).toEqual({
      kind: 'home',
    });
    expect(homeGateDecision(true, { status: 'done', result: { action: 'retry_load' } })).toEqual({
      kind: 'home',
    });
  });

  it('çocuk yokken bootstrap loading veya idle ise yükleme gösterir', () => {
    expect(homeGateDecision(false, { status: 'loading' })).toEqual({ kind: 'loading' });
    expect(homeGateDecision(false, { status: 'idle' })).toEqual({ kind: 'loading' });
  });

  it('çocuk henüz state’e yansımadan ready dönerse yanlış yönlendirme yerine yükleme gösterir', () => {
    expect(homeGateDecision(false, { status: 'done', result: { action: 'ready', child: CHILD } })).toEqual({
      kind: 'loading',
    });
  });

  it('child_setup sonucunda /child-setup yönlendirmesi döner', () => {
    expect(homeGateDecision(false, { status: 'done', result: { action: 'child_setup' } })).toEqual({
      kind: 'redirect',
      href: '/child-setup',
    });
  });

  it('choose_child sonucunda /children yönlendirmesi döner', () => {
    expect(homeGateDecision(false, { status: 'done', result: { action: 'choose_child' } })).toEqual({
      kind: 'redirect',
      href: '/children',
    });
  });

  it('retry_load sonucunda bağlantı hata kartını açar', () => {
    expect(homeGateDecision(false, { status: 'done', result: { action: 'retry_load' } })).toEqual({
      kind: 'retry_load',
    });
  });

  it('retry_pending sonucunda bekletilen çocukla kaydetme hata kartını açar', () => {
    expect(
      homeGateDecision(false, { status: 'done', result: { action: 'retry_pending', pending: PENDING } }),
    ).toEqual({
      kind: 'retry_pending',
      pending: PENDING,
    });
  });
});

describe('retryPendingMessage', () => {
  it('çocuğun adıyla bekletilen profil kaydetme hata mesajını üretir', () => {
    expect(retryPendingMessage('Ela')).toBe(
      'Hesabınız oluşturuldu! Ela profilini kaydetmek için internet bağlantınızı kontrol edip tekrar deneyin.',
    );
    expect(retryPendingMessage('İğde')).toBe(
      'Hesabınız oluşturuldu! İğde profilini kaydetmek için internet bağlantınızı kontrol edip tekrar deneyin.',
    );
  });
});
