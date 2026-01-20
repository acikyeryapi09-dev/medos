-- Newland SP630PRO ECR Entegrasyonu için payments tablosuna sütunlar ekle
-- Bu SQL'i Supabase Dashboard > SQL Editor'de çalıştırın

-- payments tablosuna ECR işlem ID'leri ve makbuz numarası ekle
ALTER TABLE payments ADD COLUMN IF NOT EXISTS ecr_transaction_id TEXT;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS ecr_receipt_number TEXT;

-- shifts tablosuna Z-Raporu bilgileri ekle
ALTER TABLE shifts ADD COLUMN IF NOT EXISTS ecr_z_report JSONB;
ALTER TABLE shifts ADD COLUMN IF NOT EXISTS ecr_z_report_date TIMESTAMP WITH TIME ZONE;

-- Tüm yeni sütunları NULL olmayan default değerlerle ayarla (varolan kayıtlar için)
UPDATE payments SET ecr_transaction_id = NULL WHERE ecr_transaction_id IS NULL;
UPDATE payments SET ecr_receipt_number = NULL WHERE ecr_receipt_number IS NULL;
