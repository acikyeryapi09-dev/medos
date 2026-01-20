# Newland SP630PRO PAYGO ECR Entegrasyonu Kurulum Kılavuzu

## 🔧 Sistem Gereksinimleri
- **Cihaz**: Newland SP630PRO ECR (Model: JCG-TB7L135100)
- **Haberleşme**: HTTP/JSON API via Local IP
- **Ağ**: Cihazın ve POS sisteminin aynı ağda olması gerekir

## 📋 Kurulum Adımları

### 1. Veritabanı Şemasını Güncelle
Supabase Dashboard'a gidin ve `ecr_integration_schema.sql` dosyasındaki SQL'leri çalıştırın:
- `payments` tablosuna `ecr_transaction_id` ve `ecr_receipt_number` sütunları eklenir
- `shifts` tablosuna `ecr_z_report` ve `ecr_z_report_date` sütunları eklenir

### 2. .env.local Dosyasını Yapılandır
```dotenv
# Newland SP630PRO ECR Cihazı Entegrasyonu
# Cihazın IP adresi ve portu
VITE_ECR_IP=http://192.168.1.100:8080
VITE_ECR_ENABLED=true
```

**Cihaz IP'sini Bulmak İçin:**
- Cihazın ekranında `Settings` → `Network` → `TCP/IP` bölümüne gidin
- Cihaza atanan IP adresini not edin
- Varsayılan port: **8080**

### 3. Cihaz Ağ Ayarlarını Doğrula
1. POS sisteminin bulunduğu cihazdan cihaza ping atın:
   ```powershell
   ping 192.168.1.100
   ```
2. Cihazın yanıt verip vermediğini kontrol edin
3. Gerekirse firewall kurallarını güncelleyin

### 4. API Endpoints Kontrolü
Cihazın aşağıdaki endpoints'leri desteklediğini doğrulayın:
- **GET** `http://[cihaz-ip]:8080/api/status` - Cihaz durumu
- **POST** `http://[cihaz-ip]:8080/api/payment` - Ödeme gönder
- **POST** `http://[cihaz-ip]:8080/api/zreport` - Z-Raporu al

## 🎯 Fonksiyonalite

### Ödeme Akışı
1. Kullanıcı masa seçer ve sipariş ekler
2. Ödeme düğmesine tıklar (Nakit/Kart)
3. Sistem sipariş detaylarını ECR'ye gönderir:
   - Tutarı cent cinsine dönüştürür
   - Ödeme yöntemini belirler
   - Kalem başına departman ve KDV kodları gönderir
4. ECR cihazı ödemeyi işler
5. Başarılı ödemeyi Supabase'e kaydeder

### Z-Raporu
- Vardiya kapatılırken otomatik olarak Z-Raporu alınır
- Raporlar `shifts` tablosunda saklanır
- İşlem tarihi kaydedilir

### Donanım Durumu
- Her 30 saniyede bir cihaz bağlantısı kontrol edilir
- Sidebar'da bağlantı durumu gösterilir
- Bağlı = Yeşil, Bağlantısız = Kırmızı

## 📊 Ödeme Payload Format

```json
{
  "transactionType": "SALE",
  "amount": 5000,  // 50.00 TRY (cent cinsinde)
  "amountCurrency": "TRY",
  "paymentMethod": "CARD|CASH",
  "orderId": "ORDER_1705432345678",
  "terminalId": "POS001",
  "merchantId": "MEDOS",
  "orderDescription": "Masa Hesabı",
  "timeout": 60,
  "lineItems": [
    {
      "description": "Espresso",
      "quantity": 2,
      "unitPrice": 5000,  // 50 TRY
      "totalPrice": 10000,
      "departmentCode": "01",
      "taxCode": "01"
    }
  ]
}
```

## 🔄 Departman ve KDV Kodları

| Kategori | Departman Kodu | KDV Kodu | KDV Oranı |
|----------|----------------|----------|-----------|
| Bar      | 01             | 01       | 8%        |
| Mutfak   | 02             | 02       | 8%        |

## ⚠️ Hata Yönetimi

### Hata Kodları
- **ECR cihazı yapılandırılmadı**: Ödemeler yerel olarak işlenir
- **Bağlantı Hatası**: Cihazın kapalı veya ağdan kopuk
- **İşlem İptal**: Kullanıcı cihazda işlemi reddetti
- **Yetersiz Bakiye**: Kart yetersiz bakiye durumunda

### Sorun Giderme
1. **Cihazla iletişim kuramıyor**
   - IP adresini ve portu kontrol edin
   - Cihazın açık olduğunu doğrulayın
   - Ağ bağlantısını test edin: `ping [ip]`

2. **Ödeme gönderiliyor ama yanıt yok**
   - Cihaz timeout ayarını kontrol edin
   - API'nin sorunsuz çalışıp çalışmadığını test edin
   - Cihaz loglarını kontrol edin

3. **Z-Raporu alınamıyor**
   - Vardiya kapanırken cihaz online olduğundan emin olun
   - Cihazın Z-Raporu API'sini desteklediğini doğrulayın

## 🧪 Test Etme

### Manuel Test
1. **Bağlantı Testi**:
   - Browser console'da çalıştırın:
   ```javascript
   fetch('http://192.168.1.100:8080/api/status').then(r => r.json()).then(console.log)
   ```

2. **Ödeme Testi**:
   - Masa açın ve sipariş ekleyin
   - Ödeme yöntemi seçin
   - İşlem tamamlanıp tamamlanmadığını kontrol edin

## 📝 Loglar
- Tüm ECR işlemleri `console.log`'a kaydedilir
- Browser developer tools'dan (F12) kontrol edebilirsiniz
- Supabase `payments` tablosunda ECR işlem ID'leri saklanır

## 🔐 Güvenlik Notları
- .env.local dosyası Git'e commit edilmemelidir
- ECR cihazı güvenli ağda tutulmalıdır
- API requests timeout'lu yapılır (30 saniye)

## 📞 Destek
Teknik sorunlar için:
1. Newland resmi dokümentasyonunu kontrol edin
2. ECR cihazının güncel firmware'ı olduğunu doğrulayın
3. Supabase logs'unda API hatalarını kontrol edin

---

**Entegrasyon Tarihi**: 17 Ocak 2026
**Modül Versiyon**: 1.0
