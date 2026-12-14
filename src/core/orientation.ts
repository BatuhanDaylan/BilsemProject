/**
 * Cihaz türüne göre ekran yönü politikası.
 * - Telefon (iOS/Android): yalnızca dikey (`portrait`) — küçük ekranda yatayda form sıkışmasın.
 * - Tablet (iPad / Android tablet): serbest (`free`) — gerçek BİLSEM sınavı tablette yatay uygulanır.
 * - Web: serbest (`free`).
 */
export type DeviceKind = 'phone' | 'tablet' | 'other';
export type OrientationPolicy = 'portrait' | 'free';

export function orientationPolicy(platform: string, device: DeviceKind): OrientationPolicy {
  if (platform === 'web') return 'free';
  return device === 'phone' ? 'portrait' : 'free';
}
