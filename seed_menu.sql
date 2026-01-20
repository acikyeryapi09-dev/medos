-- Beach Cafe Premium Menü
-- Bu SQL'i Supabase Dashboard > SQL Editor'de çalıştırın

-- Önce mevcut inventory'yi temizleyelim (isteğe bağlı)
-- DELETE FROM inventory;

-- ==================== BAR MENÜSÜ ====================

-- Sıcak İçecekler
INSERT INTO inventory (name, price, stock, category) VALUES
('Türk Kahvesi', 45, 100, 'bar'),
('Espresso', 50, 100, 'bar'),
('Americano', 55, 100, 'bar'),
('Latte', 70, 100, 'bar'),
('Cappuccino', 70, 100, 'bar'),
('Flat White', 75, 100, 'bar'),
('Mocha', 80, 100, 'bar'),
('Caramel Macchiato', 85, 100, 'bar'),
('Hot Chocolate', 65, 100, 'bar'),
('Chai Latte', 70, 100, 'bar'),
('Matcha Latte', 85, 100, 'bar'),
('Filtre Kahve', 55, 100, 'bar'),
('Türk Çayı', 25, 200, 'bar'),
('Bitki Çayı', 40, 100, 'bar'),
('Ihlamur', 35, 100, 'bar'),
('Nane Limon', 35, 100, 'bar'),

-- Soğuk Kahveler
('Ice Latte', 80, 100, 'bar'),
('Ice Americano', 65, 100, 'bar'),
('Frappuccino', 90, 100, 'bar'),
('Cold Brew', 75, 100, 'bar'),
('Affogato', 85, 100, 'bar'),
('Iced Mocha', 90, 100, 'bar'),
('Iced Caramel Latte', 90, 100, 'bar'),

-- Frappe & Smoothie
('Mango Smoothie', 85, 80, 'bar'),
('Strawberry Smoothie', 85, 80, 'bar'),
('Banana Smoothie', 80, 80, 'bar'),
('Mixed Berry Smoothie', 90, 80, 'bar'),
('Green Detox Smoothie', 95, 80, 'bar'),
('Tropical Smoothie', 90, 80, 'bar'),

-- Taze Sıkılmış Meyve Suları
('Portakal Suyu (Taze)', 60, 100, 'bar'),
('Limonata (Ev Yapımı)', 55, 100, 'bar'),
('Havuç Suyu', 55, 100, 'bar'),
('Elma Suyu (Taze)', 60, 100, 'bar'),
('Karışık Meyve Suyu', 70, 100, 'bar'),
('Nar Suyu', 75, 100, 'bar'),

-- Soğuk İçecekler
('Coca Cola', 40, 150, 'bar'),
('Coca Cola Zero', 40, 100, 'bar'),
('Fanta', 40, 100, 'bar'),
('Sprite', 40, 100, 'bar'),
('Ice Tea Şeftali', 45, 100, 'bar'),
('Ice Tea Limon', 45, 100, 'bar'),
('Soda', 30, 150, 'bar'),
('Maden Suyu', 25, 200, 'bar'),
('Su (0.5L)', 15, 300, 'bar'),
('Su (1L)', 25, 200, 'bar'),
('Ayran', 30, 100, 'bar'),
('Red Bull', 75, 50, 'bar'),

-- Alkollü İçecekler (Opsiyonel)
('Efes Pilsen', 80, 100, 'bar'),
('Tuborg Gold', 80, 100, 'bar'),
('Corona', 120, 50, 'bar'),
('Gin Tonic', 150, 50, 'bar'),
('Mojito', 160, 50, 'bar'),
('Aperol Spritz', 180, 50, 'bar'),
('Beyaz Şarap (Kadeh)', 120, 100, 'bar'),
('Kırmızı Şarap (Kadeh)', 120, 100, 'bar'),
('Rakı (Tek)', 100, 100, 'bar'),
('Votka (Tek)', 100, 50, 'bar'),

-- ==================== MUTFAK MENÜSÜ ====================

-- Kahvaltı
('Serpme Kahvaltı (2 Kişilik)', 450, 30, 'cafe'),
('Sahanda Yumurta', 70, 50, 'cafe'),
('Menemen', 85, 50, 'cafe'),
('Sucuklu Yumurta', 95, 50, 'cafe'),
('Omlet (Peynirli)', 80, 50, 'cafe'),
('Omlet (Karışık)', 95, 50, 'cafe'),
('French Toast', 90, 40, 'cafe'),
('Pancake (3 Adet)', 85, 40, 'cafe'),
('Waffle', 95, 40, 'cafe'),
('Açma', 25, 100, 'cafe'),
('Poğaça', 30, 100, 'cafe'),
('Simit', 20, 150, 'cafe'),
('Kruvasan', 45, 80, 'cafe'),
('Çikolatalı Kruvasan', 55, 80, 'cafe'),

-- Tostlar & Sandviçler
('Kaşarlı Tost', 65, 100, 'cafe'),
('Karışık Tost', 80, 100, 'cafe'),
('Sucuklu Tost', 90, 80, 'cafe'),
('Kasaplı Tost', 100, 80, 'cafe'),
('Club Sandwich', 130, 50, 'cafe'),
('Tavuk Wrap', 110, 50, 'cafe'),
('Ton Balıklı Sandviç', 120, 50, 'cafe'),
('Vejeteryan Sandviç', 100, 50, 'cafe'),
('Izgara Peynirli Sandviç', 95, 50, 'cafe'),
('Avokadolu Tost', 120, 40, 'cafe'),

-- Salatalar
('Sezar Salata', 130, 40, 'cafe'),
('Akdeniz Salata', 100, 40, 'cafe'),
('Ton Balıklı Salata', 140, 40, 'cafe'),
('Tavuklu Salata', 130, 40, 'cafe'),
('Quinoa Salata', 140, 30, 'cafe'),
('Avokadolu Salata', 145, 30, 'cafe'),
('Hellim Salata', 135, 40, 'cafe'),
('Mevsim Salata', 75, 50, 'cafe'),
('Çoban Salata', 65, 50, 'cafe'),

-- Ana Yemekler
('Izgara Tavuk', 160, 40, 'cafe'),
('Izgara Köfte', 150, 40, 'cafe'),
('Mantı', 130, 30, 'cafe'),
('Makarna Bolonez', 120, 40, 'cafe'),
('Makarna Alfredo', 125, 40, 'cafe'),
('Penne Arrabbiata', 115, 40, 'cafe'),
('Fettuccine Carbonara', 140, 30, 'cafe'),
('Risotto', 145, 30, 'cafe'),
('Fish & Chips', 170, 30, 'cafe'),
('Izgara Somon', 220, 25, 'cafe'),
('Biftek', 280, 20, 'cafe'),
('Tavuk Şinitzel', 145, 40, 'cafe'),

-- Burgerler
('Klasik Burger', 140, 50, 'cafe'),
('Cheese Burger', 155, 50, 'cafe'),
('Double Burger', 195, 40, 'cafe'),
('Tavuk Burger', 135, 50, 'cafe'),
('Crispy Burger', 150, 40, 'cafe'),
('BBQ Burger', 165, 40, 'cafe'),
('Mushroom Burger', 160, 40, 'cafe'),
('Veggie Burger', 130, 30, 'cafe'),

-- Pizzalar
('Margarita Pizza', 130, 30, 'cafe'),
('Karışık Pizza', 165, 30, 'cafe'),
('Sucuklu Pizza', 155, 30, 'cafe'),
('Tavuklu Pizza', 160, 30, 'cafe'),
('Vejeteryan Pizza', 145, 30, 'cafe'),
('Dört Peynirli Pizza', 170, 30, 'cafe'),
('Ton Balıklı Pizza', 175, 25, 'cafe'),

-- Yan Ürünler
('Patates Kızartması', 60, 100, 'cafe'),
('Soğan Halkası', 70, 80, 'cafe'),
('Patates Wedges', 70, 80, 'cafe'),
('Nugget (8 Adet)', 85, 60, 'cafe'),
('Mozzarella Sticks', 95, 50, 'cafe'),
('Nachos', 110, 50, 'cafe'),
('Bruschetta', 85, 40, 'cafe'),
('Hummus Tabağı', 80, 40, 'cafe'),
('Karidesli Makarna', 180, 30, 'cafe'),

-- Tatlılar
('Cheesecake', 95, 40, 'cafe'),
('Tiramisu', 100, 40, 'cafe'),
('Brownie', 85, 50, 'cafe'),
('Brownie (Dondurmalı)', 110, 40, 'cafe'),
('Sufle', 110, 40, 'cafe'),
('San Sebastian', 105, 40, 'cafe'),
('Magnolia', 90, 40, 'cafe'),
('Profiterol', 95, 40, 'cafe'),
('Trileçe', 85, 40, 'cafe'),
('Künefe', 130, 30, 'cafe'),
('Baklava (2 Dilim)', 90, 40, 'cafe'),
('Dondurma (2 Top)', 70, 60, 'cafe'),
('Meyveli Waffle', 120, 40, 'cafe'),
('Çikolatalı Mousse', 95, 40, 'cafe');

-- Tamamlandı! 🎉
SELECT 'Menü başarıyla yüklendi! Toplam ürün sayısı:', COUNT(*) FROM inventory;
