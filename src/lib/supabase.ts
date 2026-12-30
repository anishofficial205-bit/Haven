import 'react-native-url-polyfill/auto';

import { createClient } from '@supabase/supabase-js';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { createDemoFetch } from '@/lib/demo/backend';

/**
 * The prototype runs on its own, with no server: requests go to the built-in
 * backend in src/lib/demo. Set EXPO_PUBLIC_USE_SUPABASE=true in .env to use the
 * real database instead.
 */
export const isPrototype = process.env.EXPO_PUBLIC_USE_SUPABASE !== 'true';

const url = process.env.EXPO_PUBLIC_SUPABASE_URL;
const key = process.env.EXPO_PUBLIC_SUPABASE_KEY;

/** False only when the real database is switched on but its keys are missing from .env (see README). */
export const isSupabaseConfigured = isPrototype || Boolean(url && key);

/**
 * Keeps the session in the phone's encrypted keystore. A session is larger
 * than the keystore's per-item limit, so it is stored in pieces.
 */
const CHUNK_SIZE = 1800;
const secureStorage = {
  async getItem(name: string) {
    const count = Number(await SecureStore.getItemAsync(`${name}.count`));
    if (!count) return null;
    const parts = await Promise.all(
      Array.from({ length: count }, (_, i) => SecureStore.getItemAsync(`${name}.${i}`)),
    );
    return parts.some((part) => part == null) ? null : parts.join('');
  },
  async setItem(name: string, value: string) {
    await this.removeItem(name);
    const count = Math.ceil(value.length / CHUNK_SIZE);
    for (let i = 0; i < count; i++) {
      await SecureStore.setItemAsync(`${name}.${i}`, value.slice(i * CHUNK_SIZE, (i + 1) * CHUNK_SIZE));
    }
    await SecureStore.setItemAsync(`${name}.count`, String(count));
  },
  async removeItem(name: string) {
    const count = Number(await SecureStore.getItemAsync(`${name}.count`));
    for (let i = 0; i < count; i++) {
      await SecureStore.deleteItemAsync(`${name}.${i}`);
    }
    await SecureStore.deleteItemAsync(`${name}.count`);
  },
};

// The keystore only exists on phones. The browser preview uses its own storage.
const storage = Platform.OS === 'web' ? undefined : secureStorage;

const webStorage = {
  getItem: (name: string) => globalThis.localStorage?.getItem(name) ?? null,
  setItem: (name: string, value: string) => globalThis.localStorage?.setItem(name, value),
};

export const supabase = createClient(isPrototype ? 'http://prototype.local' : (url ?? 'http://localhost'), isPrototype ? 'prototype' : (key ?? 'not-configured'), {
  global: isPrototype ? { fetch: createDemoFetch(storage ?? webStorage) } : undefined,
  auth: {
    storage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
});
