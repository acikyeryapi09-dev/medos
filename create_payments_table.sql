-- Payments tablosu varsa yapısını kontrol et ve gerekli sütunları ekle
-- Aksi takdirde tabloyu oluştur

CREATE TABLE IF NOT EXISTS payments (
  id BIGSERIAL PRIMARY KEY,
  table_id BIGINT NOT NULL REFERENCES tables(id) ON DELETE CASCADE,
  amount DECIMAL(10, 2) NOT NULL,
  payment_type TEXT NOT NULL, -- 'nakit' or 'kart'
  user_id UUID REFERENCES users(id),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  -- ECR Entegrasyonu Alanları
  ecr_transaction_id TEXT,
  ecr_receipt_number TEXT
);

-- Mevcut tabloyu güncelle (varsa)
ALTER TABLE payments ADD COLUMN IF NOT EXISTS ecr_transaction_id TEXT;
ALTER TABLE payments ADD COLUMN IF NOT EXISTS ecr_receipt_number TEXT;

-- Index'leri ekle
CREATE INDEX IF NOT EXISTS idx_payments_table_id ON payments(table_id);
CREATE INDEX IF NOT EXISTS idx_payments_created_at ON payments(created_at);
CREATE INDEX IF NOT EXISTS idx_payments_user_id ON payments(user_id);

-- RLS Policy
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Payments are viewable by everyone" ON payments FOR SELECT USING (true);
CREATE POLICY "Payments are insertable by authenticated users" ON payments FOR INSERT WITH CHECK (true);
CREATE POLICY "Payments are updatable by authenticated users" ON payments FOR UPDATE USING (true);
