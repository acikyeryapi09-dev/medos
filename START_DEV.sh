#!/bin/bash
# 🚀 SP630PRO PAYGO + AFANDA 892E Entegrasyonu BAŞLANGICI

echo "=================================="
echo "POS Sistemi - Entegrasyon Başlangıç"
echo "=================================="
echo ""

# 1. Bağımlılıkları yükle
echo "📦 Bağımlılıklar yükleniyor..."
npm install

# 2. Dev server'ı başlat
echo ""
echo "🚀 Dev server başlatılıyor..."
echo "👉 http://localhost:5173"
echo ""

npm run dev

# 3. Eğer hata alırsan
echo ""
echo "⚠️ SORUN GİDERME:"
echo "1. vite.config.js proxy ayarlarını kontrol et"
echo "2. .env.local dosyasını kontrol et"
echo "3. F12 → Console → Network tab'ında istekleri kontrol et"
echo ""
echo "📖 Detaylı rehber için: PAYGO_PRINTER_INTEGRATION_GUIDE.md"
