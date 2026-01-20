-- Vardiya tablosundaki kısıtlamaları esnetelim ve RLS sorunlarını çözelim
-- Bu SQL'i Supabase Dashboard > SQL Editor'de çalıştırın

-- 1. Foreign Key kısıtlamasını kaldıralım (ID tipi uyuşmazlığına sebep olur)
ALTER TABLE IF EXISTS shifts DROP CONSTRAINT IF EXISTS shifts_user_id_fkey;

-- 2. user_id kolonunu her tür ID'yi kabul edecek şekilde TEXT yapalım
ALTER TABLE IF EXISTS shifts ALTER COLUMN user_id TYPE TEXT;

-- 3. RLS politikalarını en geniş erişime (anon dahil) açalım
DROP POLICY IF EXISTS "Shifts are viewable by everyone" ON shifts;
DROP POLICY IF EXISTS "Shifts are insertable by authenticated users" ON shifts;
DROP POLICY IF EXISTS "Shifts are updatable by authenticated users" ON shifts;
DROP POLICY IF EXISTS "Shifts are viewable by anyone" ON shifts;
DROP POLICY IF EXISTS "Shifts are insertable by anyone" ON shifts;
DROP POLICY IF EXISTS "Shifts are updatable by anyone" ON shifts;

CREATE POLICY "Shifts are viewable by anyone" ON shifts FOR SELECT USING (true);
CREATE POLICY "Shifts are insertable by anyone" ON shifts FOR INSERT WITH CHECK (true);
CREATE POLICY "Shifts are updatable by anyone" ON shifts FOR UPDATE USING (true);

-- 4. RLS aktif olduğundan emin olalım
ALTER TABLE shifts ENABLE ROW LEVEL SECURITY;
