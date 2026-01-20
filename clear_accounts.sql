-- 1. tables tablosuna active_order_count sütununu ekle
ALTER TABLE tables 
ADD COLUMN IF NOT EXISTS active_order_count int DEFAULT 0;

-- 2. Eğer hata veren UPDATE sorgusunu şimdi çalıştırmak isterseniz:
UPDATE tables SET active_order_count = 0 WHERE active_order_count > 0 OR active_order_count IS NULL;

-- 3. Değişiklikleri şemaya yansıt
NOTIFY pgrst, 'reload schema';