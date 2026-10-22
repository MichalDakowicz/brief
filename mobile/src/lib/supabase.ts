import { AppState, Platform } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY;
if (!url || !key) throw new Error('Missing Brief public Supabase environment');
if (new URL(url).hostname !== 'brcwbinkffupgsebwbpl.supabase.co') throw new Error('This build must use the dedicated Brief database');

const secureStorage = {
  getItem: (name: string) => SecureStore.getItemAsync(name),
  setItem: (name: string, value: string) => SecureStore.setItemAsync(name, value),
  removeItem: (name: string) => SecureStore.deleteItemAsync(name),
};
export const supabase = createClient(url, key, { auth: {
  storage: Platform.OS === 'web' ? AsyncStorage : secureStorage,
  storageKey: 'brief-auth', autoRefreshToken: true, persistSession: true,
  detectSessionInUrl: false, flowType: 'pkce',
} });

if (Platform.OS !== 'web') AppState.addEventListener('change', state => {
  if (state === 'active') supabase.auth.startAutoRefresh(); else supabase.auth.stopAutoRefresh();
});

export function assertResult<T>(result: { data: T; error: { message: string } | null }): T {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}
