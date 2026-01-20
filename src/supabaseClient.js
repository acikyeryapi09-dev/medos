// src/supabaseClient.js
import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase environment variables. Please check your .env.local file.');
}

// Optimized Supabase Client Configuration
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseKey || 'placeholder',
  {
    // Realtime configuration
    realtime: {
      // Bağlantı yapısını optimize et
      heartbeatInterval: 45000, // 45 saniyede bir kalp atışı
      maxReconnectGracePeriodMs: 10000,
      maxReconnectDelayMs: 5000,
    },
    // Global fetch options
    global: {
      headers: {
        'User-Agent': 'OtelPanel/1.0',
      },
    },
    // Auth settings
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
    // DB settings
    db: {
      schema: 'public',
    },
  }
);

/**
 * Optimized Query Helper - Seçici alan çekme
 * Tüm alanı çekmek yerine sadece gerekli alanları çek
 */
export async function fetchWithSelect(table, columns, filter = null) {
  let query = supabase.from(table).select(columns.join(','));

  if (filter) {
    Object.entries(filter).forEach(([key, value]) => {
      query = query.eq(key, value);
    });
  }

  const { data, error } = await query;
  if (error) throw error;
  return data;
}

/**
 * Batch Operations - Toplu işlemler
 * Birden fazla satırı tek seferinde güncelle
 */
export async function batchUpdate(table, updates) {
  const { data, error } = await supabase.from(table).upsert(updates);
  if (error) throw error;
  return data;
}

/**
 * Smart Subscription - Akıllı abonelik
 * Yalnızca değişen veriler için tetikleyici
 */
export function createSmartSubscription(table, callback, filter = null) {
  return supabase
    .channel(`public:${table}`)
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: table,
        ...(filter && { filter }),
      },
      (payload) => {
        // Callback'i asenkron çalıştır
        Promise.resolve(callback(payload)).catch(console.error);
      }
    )
    .subscribe();
}

/**
 * Realtime Connection Checker
 * Bağlantı durumunu kontrol et
 */
export function checkRealtimeConnection() {
  return supabase.getChannels().length > 0;
}

/**
 * Cleanup Subscriptions
 * Uygulamayı kapatırken tüm abonelikleri temizle
 */
export async function cleanupSubscriptions() {
  const channels = supabase.getChannels();
  for (const channel of channels) {
    await supabase.removeChannel(channel);
  }
}

