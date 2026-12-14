import {
  ALREADY_REGISTERED_MESSAGE,
  classifySignUpResult,
  isAlreadyRegisteredError,
  resolveInitialAuthMode,
  resolveSignUpSwitchTarget,
} from '../signUpOutcome';

describe('isAlreadyRegisteredError (aynı e-postayla kayıt hatası tespiti)', () => {
  it('Supabase user_already_exists ve email_exists hata kodlarını tanır', () => {
    expect(isAlreadyRegisteredError({ code: 'user_already_exists', message: 'already exists' })).toBe(true);
    expect(isAlreadyRegisteredError({ code: 'email_exists', message: 'exists' })).toBe(true);
  });

  it('kod eksik olsa da "User already registered" mesajını (büyük/küçük harf duyarsız) tanır', () => {
    expect(isAlreadyRegisteredError({ message: 'User already registered' })).toBe(true);
    expect(isAlreadyRegisteredError({ code: undefined, message: 'user already registered' })).toBe(true);
  });

  it('diğer auth hatalarını yanlış sınıflandırmaz', () => {
    expect(isAlreadyRegisteredError({ code: 'weak_password', message: 'Password is too weak' })).toBe(false);
    expect(isAlreadyRegisteredError({ code: 'invalid_credentials', message: 'Invalid login credentials' })).toBe(false);
    expect(isAlreadyRegisteredError({ message: 'Network request failed' })).toBe(false);
  });
});

describe('classifySignUpResult (kayıt sonucu karar mantığı)', () => {
  it('e-posta doğrulaması kapalıyken "User already registered" hatasında already_registered döner', () => {
    expect(
      classifySignUpResult({
        data: { user: null, session: null },
        error: { message: 'User already registered' },
      }),
    ).toEqual({ kind: 'already_registered', message: ALREADY_REGISTERED_MESSAGE });

    expect(
      classifySignUpResult({
        data: { user: null, session: null },
        error: { code: 'user_already_exists', message: 'User already registered' },
      }),
    ).toEqual({ kind: 'already_registered', message: ALREADY_REGISTERED_MESSAGE });
  });

  it('e-posta doğrulaması açıkken hata yoksa ve user.identities boş diziyse already_registered döner', () => {
    expect(
      classifySignUpResult({
        data: { user: { identities: [] }, session: null },
        error: null,
      }),
    ).toEqual({ kind: 'already_registered', message: ALREADY_REGISTERED_MESSAGE });
  });

  it('oturum doğrudan açıldıysa signed_in döner', () => {
    expect(
      classifySignUpResult({
        data: { user: { identities: [{ id: 'id-1' }] }, session: { access_token: 'tok' } },
        error: null,
      }),
    ).toEqual({ kind: 'signed_in' });
  });

  it('yeni kayıt olup e-posta onayı gerekiyorsa (identities dolu ve session null) confirm_email döner', () => {
    expect(
      classifySignUpResult({
        data: { user: { identities: [{ id: 'id-1' }] }, session: null },
        error: null,
      }),
    ).toEqual({ kind: 'confirm_email' });
  });

  it('hata yoksa ve user/identities eksikse (boş dizi değilse) confirm_email döner', () => {
    expect(classifySignUpResult({ data: { user: null, session: null }, error: null })).toEqual({
      kind: 'confirm_email',
    });
    expect(classifySignUpResult({ data: { user: {}, session: null }, error: null })).toEqual({
      kind: 'confirm_email',
    });
    expect(classifySignUpResult({ data: { user: { identities: null }, session: null }, error: null })).toEqual({
      kind: 'confirm_email',
    });
  });

  it('başka bir hata döndüyse Türkçe hata mesajıyla error döner', () => {
    expect(
      classifySignUpResult({
        data: { user: null, session: null },
        error: { code: 'weak_password', message: 'Password too short' },
      }),
    ).toEqual({ kind: 'error', message: 'Şifre çok zayıf; en az 8 karakter kullanın.' });

    expect(
      classifySignUpResult({
        data: { user: null, session: null },
        error: { message: 'Beklenmedik sunucu hatası' },
      }),
    ).toEqual({ kind: 'error', message: 'Beklenmedik sunucu hatası' });
  });
});

describe('resolveInitialAuthMode (giriş ekranı başlangıç modu)', () => {
  it('açık mode parametresi her zaman korunur', () => {
    expect(resolveInitialAuthMode('in', false)).toBe('in');
    expect(resolveInitialAuthMode('in', true)).toBe('in');
    expect(resolveInitialAuthMode('up', false)).toBe('up');
    expect(resolveInitialAuthMode('up', true)).toBe('up');
  });

  it('parametre yokken bekletilen çocuk varsa kayıt (up), yoksa giriş (in) açılır', () => {
    expect(resolveInitialAuthMode(null, true)).toBe('up');
    expect(resolveInitialAuthMode(null, false)).toBe('in');
  });
});

describe('resolveSignUpSwitchTarget (girişten "Kayıt olun" bağlantısı hedefi)', () => {
  it('bekletilen çocuk yoksa çocuk tanıma ekranına, varsa kayıt moduna gider', () => {
    expect(resolveSignUpSwitchTarget(false)).toBe('child-setup');
    expect(resolveSignUpSwitchTarget(true)).toBe('up');
  });
});
