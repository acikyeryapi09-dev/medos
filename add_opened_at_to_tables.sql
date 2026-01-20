-- Masaların ne zaman açıldığını takip etmek için opened_at sütunu ekliyoruz
-- Bu SQL'i Supabase Dashboard > SQL Editor'de çalıştırın

ALTER TABLE tables 
ADD COLUMN IF NOT EXISTS opened_at TIMESTAMP WITH TIME ZONE;

-- Mevcut aktif masalar (toplamı > 0 olanlar) için yaklaşık bir açılış saati atayalım (isteğe bağlı)
-- UPDATE tables SET opened_at = NOW() WHERE total > 0 AND opened_at IS NULL;
