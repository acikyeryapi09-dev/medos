-- Vardiya ve Stok Takip Tablosu
-- Bu SQL'i Supabase Dashboard > SQL Editor'de çalıştırın

CREATE TABLE IF NOT EXISTS shifts (
  id BIGSERIAL PRIMARY KEY,
  user_id UUID REFERENCES users(id),
  staff_name TEXT, -- Kullanıcı silinse bile raporlarda ismi kalsın diye
  start_time TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  end_time TIMESTAMP WITH TIME ZONE,
  start_inventory JSONB, -- { name, stock, price } listesi
  end_inventory JSONB,   -- { name, stock, price } listesi
  total_revenue DECIMAL(10, 2) DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- RLS Politikaları (Herkes okuyabilir, adminler yazabilir/silebilir basitleştirilmiş hali)
ALTER TABLE shifts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Shifts are viewable by everyone" ON shifts FOR SELECT USING (true);
CREATE POLICY "Shifts are insertable by authenticated users" ON shifts FOR INSERT WITH CHECK (true);
CREATE POLICY "Shifts are updatable by authenticated users" ON shifts FOR UPDATE USING (true);
