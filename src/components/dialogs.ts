import { Alert, Platform } from 'react-native';

/*
 * react-native-web'de Alert.alert boş bir fonksiyon: web'de hiçbir şey görünmez, düğme "çalışmıyor" gibi olur.
 * Web'de tarayıcının kendi pencerelerine düş.
 */

/** Geri alınamaz işlem için onay; onaylanırsa action çalışır. */
export function confirmDestructive(title: string, message: string, actionLabel: string, action: () => Promise<void>) {
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n\n${message}`)) void action();
    return;
  }
  Alert.alert(title, message, [
    { text: 'Vazgeç', style: 'cancel' },
    { text: actionLabel, style: 'destructive', onPress: () => void action() },
  ]);
}

/** Bilgi penceresi (ekran kapansa da görünür). */
export function notify(title: string, message: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n\n${message}`);
  else Alert.alert(title, message);
}
