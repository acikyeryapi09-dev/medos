/**
 * useOptimizedData Hook
 * Supabase realtime verilerini optimize ederek yönetir
 * - Debounced updates
 * - Selective subscriptions
 * - Memory-efficient state management
 */

import { useCallback, useRef, useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';

export function useOptimizedData(initialFetchFn, tables = [], debounceMs = 1000) {
  const [data, setData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  
  const debounceTimerRef = useRef(null);
  const isInitializedRef = useRef(false);
  const subscriptionsRef = useRef([]);

  // Debounced fetch - Gereksiz fetch çağrılarını engellemek
  const debouncedFetch = useCallback(async () => {
    if (debounceTimerRef.current) {
      clearTimeout(debounceTimerRef.current);
    }

    debounceTimerRef.current = setTimeout(async () => {
      try {
        setIsLoading(true);
        await initialFetchFn();
        setError(null);
      } catch (err) {
        console.error('Data fetch error:', err);
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    }, debounceMs);
  }, [initialFetchFn, debounceMs]);

  // Initial load
  useEffect(() => {
    if (isInitializedRef.current) return;
    isInitializedRef.current = true;

    // İlk veriler
    (async () => {
      try {
        setIsLoading(true);
        await initialFetchFn();
        setError(null);
      } catch (err) {
        console.error('Initial fetch error:', err);
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    })();
  }, []);

  // Realtime subscriptions - Seçici abonelikler
  useEffect(() => {
    const subscriptions = [];

    tables.forEach(tableName => {
      const subscription = supabase
        .channel(`public:${tableName}`)
        .on(
          'postgres_changes',
          { event: '*', schema: 'public', table: tableName },
          (payload) => {
            // Debounced update
            debouncedFetch();
          }
        )
        .subscribe();

      subscriptions.push(subscription);
    });

    subscriptionsRef.current = subscriptions;

    return () => {
      subscriptions.forEach(sub => {
        supabase.removeChannel(sub);
      });
    };
  }, [tables, debouncedFetch]);

  return { data, isLoading, error, refetch: debouncedFetch };
}

/**
 * useMemoizedList Hook
 * Büyük listeleri optimize ederek render performansını artırır
 */
export function useMemoizedList(items, dependencies = []) {
  return useCallback(() => items, dependencies);
}

/**
 * useAbortController Hook
 * Network request timeouts ve cancellations için
 */
export function useAbortController(timeout = 10000) {
  const abortControllerRef = useRef(null);

  const fetchWithTimeout = useCallback(async (url, options = {}) => {
    abortControllerRef.current = new AbortController();

    const timeoutId = setTimeout(() => {
      abortControllerRef.current?.abort();
    }, timeout);

    try {
      const response = await fetch(url, {
        ...options,
        signal: abortControllerRef.current.signal,
      });

      clearTimeout(timeoutId);
      return response;
    } catch (error) {
      clearTimeout(timeoutId);

      if (error.name === 'AbortError') {
        throw new Error(`Request timeout after ${timeout}ms`);
      }
      throw error;
    }
  }, [timeout]);

  const abort = useCallback(() => {
    abortControllerRef.current?.abort();
  }, []);

  return { fetchWithTimeout, abort };
}

/**
 * useRequestQueue Hook
 * Cihaz isteklerini sıralı şekilde işlemek için kuyruk sistemi
 */
export function useRequestQueue(concurrency = 1) {
  const queueRef = useRef([]);
  const activeRef = useRef(0);

  const enqueue = useCallback(async (fn) => {
    return new Promise((resolve, reject) => {
      queueRef.current.push({ fn, resolve, reject });
      processQueue();
    });
  }, []);

  const processQueue = useCallback(() => {
    if (activeRef.current >= concurrency || queueRef.current.length === 0) {
      return;
    }

    activeRef.current++;
    const { fn, resolve, reject } = queueRef.current.shift();

    Promise.resolve()
      .then(() => fn())
      .then(resolve)
      .catch(reject)
      .finally(() => {
        activeRef.current--;
        processQueue();
      });
  }, [concurrency]);

  return { enqueue, queue: queueRef.current };
}

/**
 * useOptimisticUpdate Hook
 * UI'ı hemen güncellerken backend'i asenkron olarak günceller
 */
export function useOptimisticUpdate(updateFn) {
  const [isPending, setIsPending] = useState(false);

  const optimisticUpdate = useCallback(async (optimisticValue, actualUpdateFn) => {
    setIsPending(true);

    try {
      // Hemen UI'ı güncelle (optimistic)
      optimisticValue();

      // Backend'i asenkron güncelle
      await actualUpdateFn();
    } catch (error) {
      console.error('Optimistic update failed:', error);
      // Hata durumunda UI'ı geri al
      throw error;
    } finally {
      setIsPending(false);
    }
  }, []);

  return { optimisticUpdate, isPending };
}
