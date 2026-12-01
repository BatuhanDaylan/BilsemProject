import 'react-native-url-polyfill/auto';

import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';
import { AppState, Platform } from 'react-native';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;

/** .env eksikse uygulama çökmesin; giriş ekranı bu mesajı gösterir. */
export const supabaseConfigError =
  url && key ? null : '.env dosyasında EXPO_PUBLIC_SUPABASE_URL ve EXPO_PUBLIC_SUPABASE_KEY tanımlı değil.';

export const supabase = createClient(url || 'http://localhost', key || 'missing', {
  auth: {
    storage: AsyncStorage, // RN tarayıcı değil: oturumu elle kalıcılaştır
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});

// Uygulama ön plandayken token yenile, arka plandayken dur (pil ve gereksiz istek).
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => {
    if (state === 'active') supabase.auth.startAutoRefresh();
    else supabase.auth.stopAutoRefresh();
  });
}
