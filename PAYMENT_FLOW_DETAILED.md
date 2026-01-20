# 🔍 Ödeme Akışı - Detaylı Kod Açıklaması

## 1️⃣ ECR Cihazını Çağrı (paygoService.js)

### Fonksiyon İmzası
```javascript
export const sendPaymentToPaygo = async (amount, type = 'KART', timeout = 8000)
```

### Çalışma Mantığı

```
┌─────────────────────────────────────────────┐
│ 1. REQUEST HAZIRLA                          │
│                                             │
│ total_amount = amount * 100  (₺ → Kuruş)   │
│ payment_type = 1 (KART) veya 2 (NAKİT)     │
│ department_id = 1  ← VARSAYILAN             │
│ currency_code = 'TRY'                       │
│ description = 'POS_Satis'                   │
└────────────────┬────────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────────────────┐
│ 2. FETCH İLE GÖNDER (TIMEOUT İLE)           │
│                                             │
│ URL: /paygo  (vite proxy → 192.168.1.100)   │
│ Method: POST                                │
│ Timeout: 8000ms (AbortController)           │
│                                             │
│ Timeout'da:                                 │
│ ├─ controller.abort() çağrılır              │
│ └─ AbortError throw edilir                  │
└────────────┬────────────────────────────────┘
             │
      ┌──────┴──────┐
      │             │
      ▼             ▼
  SUCCESS         ERROR
    │              │
    │    ┌─────────┴────────┐
    │    │                  │
    │    ▼                  ▼
    │  AbortError      TypeError
    │   (Timeout)    (Network)
    │    │                │
    │    └────────┬───────┘
    │             │
    ▼             ▼
┌──────────────────────────────────┐
│ 3. RESPONSE İŞLE                 │
│                                  │
│ response.text() ile oku          │
│                                  │
│ ├─ Text boşsa:                   │
│ │  └─ HTTP 200 ise → SUCCESS     │
│ │  └─ Diğer ise → MANUAL CONFIRM │
│ │                                │
│ ├─ Text varsa:                   │
│ │  ├─ JSON.parse() dene          │
│ │  │  └─ Başarılı ise → SUCCESS  │
│ │  │  └─ Hatali ise → CONFIRM    │
│ │  └─ HTTP 200 değilse → CONFIRM │
│ │                                │
│ └─ Tüm hatalar return (throw X)  │
└────────────┬─────────────────────┘
             │
             ▼
┌──────────────────────────────────┐
│ 4. DÖNÜŞ DEĞERİ                  │
│                                  │
│ {status: 'success', ...}         │
│                                  │
│ ✅ Başarılı:                     │
│    isDeviceSuccess: true         │
│                                  │
│ ⏱️ Timeout:                      │
│    isTimeout: true               │
│    requiresManualConfirm: true   │
│                                  │
│ 📡 Network:                      │
│    isNetworkError: true          │
│    requiresManualConfirm: true   │
│                                  │
│ ⚠️ Format:                       │
│    isJsonParseError: true        │
│    requiresManualConfirm: true   │
└──────────────────────────────────┘
```

### Önemli: ASLA throw ETMEZ!

```javascript
// ❌ ESKI (throw ediyordu):
if (error.name === 'AbortError') {
  throw error;  // ← Kod kilitlendi
}

// ✅ YENİ (return edecek):
if (error.name === 'AbortError') {
  return {
    status: 'success',
    isTimeout: true,
    requiresManualConfirm: true
  };  // ← Kod devam eder
}
```

---

## 2️⃣ handlePayment() - Temel Akış (App.jsx)

### A. Başlangıç Kontrolleri
```javascript
if (paymentAmount <= 0) {
  showNotification("Geçersiz tutar!", "error");
  return;
}

if (paymentAmount > selectedTable.total) {
  showNotification("Masa bakiyesinden fazla ödeme!", "error");
  return;
}
```

### B. Supabase'ten Veri Oku
```javascript
// En güncel masa verilerini oku (race condition'dan kaçın)
const { data: latestTable } = await supabase
  .from('tables')
  .select('*')
  .eq('id', selectedTable.id)
  .single();

// Masanın siparişlerini oku
const { data: tableOrders } = await supabase
  .from('orders')
  .select('*')
  .eq('table_id', selectedTable.id)
  .gte('created_at', latestTable.opened_at);

// Kalan bakiye hesapla
const remainingTotal = latestTable.total - paymentAmount;
```

### C. ECR Cihazını Çağır (Try-Catch)
```javascript
let ecrResult;
let requiresManualConfirm = false;
let confirmationMessage = '';

try {
  // ⏱️ Cihazı çağır (timeout dahil)
  ecrResult = await sendPaymentToPaygo(paymentAmount, paymentType);
  console.log('📲 ECR Cihazı Yanıtı:', ecrResult);

  // ✅ Başarılı yanıt mı kontrol et
  if (ecrResult?.requiresManualConfirm) {
    // ⚠️ Cihaz hata verdi
    requiresManualConfirm = true;
    
    // Hata türüne göre mesaj oluştur
    if (ecrResult.isTimeout) {
      confirmationMessage = `⏱️ ECR Cihazı Timeout!\n...`;
    } else if (ecrResult.isNetworkError) {
      confirmationMessage = `📡 ECR Network Hatası!\n...`;
    }
    // ... (diğer hata türleri)
  }
} catch (ecrError) {
  // ECR servisinde kritik hata
  console.error('❌ ECR Servisi Hatası:', ecrError.message);
  requiresManualConfirm = true;
  confirmationMessage = `❌ ECR Cihaz Hatası!\n...`;
  ecrResult = { status: 'error', message: ecrError.message };
}
```

### D. Manuel Onay Diyaloğu (Sadece Hata Durumunda)
```javascript
if (requiresManualConfirm) {
  // Loading'i kapat (dialog'u göster)
  setIsLoading(false);
  
  // Kullanıcıya sor
  const userConfirms = window.confirm(confirmationMessage);
  
  // Loading'i aç (devamı işlemek için)
  setIsLoading(true);

  // Kullanıcı reddetti
  if (!userConfirms) {
    console.log('❌ Kullanıcı manual onayı reddetti');
    showNotification("Ödeme işlemi iptal edildi.", "info");
    setIsLoading(false);
    return;  // ← ÇIKIŞ! Hiç bir şey kaydedilmez
  }
  
  // Kullanıcı onayladı - devam et
  console.log('✅ Kullanıcı manual onayı kabul etti');
  playSound('success');
  vibrate([100, 50, 100]);
} else {
  // ECR normal başarı verdi
  playSound('success');
  vibrate([100, 50, 100]);
}
```

### E. Payments Tablosuna Kayıt
```javascript
// ✅ DÜZELTILMELER:
// - ecr_transaction_id yazılacak (varsa)
// - ecr_receipt_number YAZILMAYACAK
// - Boş alan = schema error

const paymentInsertData = {
  table_id: selectedTable.id,
  amount: paymentAmount,
  payment_type: type,  // 'Nakit' veya 'Kredi Kartı'
  user_id: currentUser?.id,
  created_at: new Date().toISOString()
  // ❌ KALDIRILDΙ: ecr_receipt_number
};

// ECR yanıtı varsa ekle
if (ecrResult?.transaction_id) {
  paymentInsertData.ecr_transaction_id = ecrResult.transaction_id;
} else if (ecrResult?.transactionId) {
  paymentInsertData.ecr_transaction_id = ecrResult.transactionId;
}

const { error: paymentError } = await supabase
  .from('payments')
  .insert([paymentInsertData]);

if (paymentError) {
  console.error('❌ Payment Insert Hatası:', paymentError.message);
  throw paymentError;  // ← Supabase hatası throw edilir
}
```

### F. Masa Kapatma
```javascript
// ✅ HER ZAMAN ÇALIŞIR (ECR başarısından bağımsız)

const tableUpdateData = {
  total: remainingTotal  // Bakiye güncelle
};

// Masa tamamen ödendi mi?
if (remainingTotal <= 0) {
  tableUpdateData.opened_at = null;      // Açılış saati temizle
  tableUpdateData.status = 'Boş';        // Status boş yap
  tableUpdateData.active_order_count = 0; // Siparış sayısı sıfırla
}

const { error: updateError } = await supabase
  .from('tables')
  .update(tableUpdateData)
  .eq('id', selectedTable.id);

if (updateError) {
  console.error('❌ Table Update Hatası:', updateError.message);
  throw updateError;
}
```

### G. Siparişleri Güncelle
```javascript
// 🔄 Masa kapanıyorsa siparişleri 'Ödendi' olarak işaretle
if (remainingTotal <= 0 && tableOrders?.length > 0) {
  const orderIds = tableOrders.map(o => o.id);
  
  const { error: orderError } = await supabase
    .from('orders')
    .update({ status: 'Ödendi' })  // ← Değiştirildi: 'Tamamlandı' değil
    .in('id', orderIds);
  
  if (orderError) {
    console.warn('⚠️ Sipariş güncelleme uyarısı:', orderError.message);
    // ⚠️ UYARІ: Sipariş güncellemesi başarısız olsa bile devam et!
  } else {
    console.log('✅ Siparişler Ödendi olarak işaretlendi');
  }
}
```

### H. Yazıcıya Fiş Gönder
```javascript
// 🖨️ Masa tamamen ödendiyse fiş yazdır
if (remainingTotal <= 0) {
  // Mutfak fiş ve Müşteri fiş eş zamanlı
  Promise.all([
    printReceipt({
      tableId: selectedTable.id,
      tableName: selectedTable.name,
      items: tableOrders?.map(o => ({
        name: o.item_name,
        qty: o.qty,
        price: o.price
      })) || [],
      totalAmount: paymentAmount,
      paymentType: paymentType,
      type: 'kitchen'  // ← Mutfak fiş
    }),
    printReceipt({
      // ... aynı veri ...
      type: 'customer'  // ← Müşteri fiş
    })
  ]).catch(err => {
    console.warn('⚠️ Yazıcı hatası (fiş yazdırılamadı):', err.message);
    // ⚠️ UYARІ: Yazıcı hatası ödemeyi etkilemesin
  });
}
```

### I. Başarı Mesajı Göster
```javascript
let statusMsg = '✅ Ödeme başarılı';

// ⚠️ Manuel onay verdiyse
if (requiresManualConfirm) {
  if (ecrResult?.isTimeout) {
    statusMsg = '⏱️ Timeout - Ödeme manuel onaylandı';
  } else if (ecrResult?.isNetworkError) {
    statusMsg = '📡 Network Hatası - Ödeme manuel onaylandı';
  } else if (ecrResult?.isJsonParseError) {
    statusMsg = '⚠️ Cihaz Format Hatası - Ödeme manuel onaylandı';
  } else if (ecrResult?.isEmptyResponse) {
    statusMsg = '🔴 Boş Yanıt - Ödeme manuel onaylandı';
  } else {
    statusMsg = '⚠️ Cihaz Hatası - Ödeme manuel onaylandı';
  }
} else if (ecrResult?.isDeviceSuccess) {
  // ✅ Cihaz normal başarı verdi
  statusMsg = '✅ Cihazdan Başarılı Yanıt';
}

const successMsg = `${type} ödemesi alındı: ${paymentAmount} ₺ 💰\n${statusMsg}`;
showNotification(successMsg, "success");
```

### J. Modal'ı Kapat
```javascript
if (remainingTotal <= 0) {
  // Masa tamamen ödendi - modal'ı kapat
  setIsPaymentModalOpen(false);
  setSelectedTable(null);
} else {
  // Kısmi ödeme - kalan tutarı göster
  setSelectedTable(prev => ({
    ...prev,
    total: remainingTotal
  }));
  setPaymentAmount(remainingTotal);
}

await fetchData();  // Verileri yenile
```

### K. Hata Handling (Supabase Hataları)
```javascript
} catch (error) {
  // ❌ Kritik Hata (Supabase vb.)
  console.error('❌ Ödeme Kritik Hatası:', error.message);
  playSound('error');
  vibrate([100, 50, 100, 50, 100]);

  let userMessage = `❌ Ödeme İşlemi Başarısız:\n${error.message}`;
  
  if (error.message.includes('Supabase') || 
      error.message.includes('database')) {
    userMessage = '❌ Veritabanı Hatası:\nSupabase bağlantısını kontrol edin.';
  } else if (error.message.includes('iptal')) {
    userMessage = '❌ İşlem İptal Edildi.\nLütfen tekrar deneyin.';
  }

  showNotification(userMessage, "error");
  
  console.error('Ödeme Hatası Detayları:', {
    errorMessage: error.message,
    paymentAmount,
    paymentType: type
  });
}
```

---

## 📊 Karar Ağacı

```
┌─────────────────┐
│ ÖDEME BUTONUNA  │
│ TIKLANDI        │
└────────┬────────┘
         │
         ▼
    ┌─────────────┐
    │ ECR ÇAĞRI   │
    └─────┬───────┘
          │
    ┌─────┴─────┐
    │           │
    ▼           ▼
  SUCCESS      ERROR
  (isDevice=T)  (requiresManual=T)
    │           │
    │           ▼
    │      ┌──────────────┐
    │      │ USER CONFIRM?│
    │      └────┬─────┬───┘
    │           │     │
    │        EVET   HAYIR
    │           │     │
    │           │     ▼
    │           │   ┌─────────┐
    │           │   │ IPTAL & │
    │           │   │ EXIT    │
    │           │   └─────────┘
    │           │
    │           ▼
    └─────────┬─────┘
              │
              ▼
         ┌─────────────┐
         │ SUPABASE    │
         │ KAYIT       │
         └─────┬───────┘
               │
          ┌────┴────┐
          │ BAŞARILI?
          ├────┬────┘
        EVET  HAYIR
          │     │
          │     ▼
          │  ┌──────────┐
          │  │ ERROR &  │
          │  │ CATCH    │
          │  └──────────┘
          │
          ▼
     ┌─────────────┐
     │ MASA KAPAT  │
     │ (şartsız)   │
     └─────┬───────┘
           │
           ▼
     ┌─────────────┐
     │ SIPARIŞLER  │
     │ ÖDEN İ YAPA │
     └─────┬───────┘
           │
           ▼
     ┌─────────────┐
     │ YAZICI      │
     │ TETIKLE     │
     └─────┬───────┘
           │
           ▼
     ┌─────────────┐
     │ MESAJ & OK  │
     │ MODAL KAPAT │
     └─────────────┘
```

---

## 🎯 Ana Farklar

| Özellik | Eski Kod | Yeni Kod |
|---------|----------|----------|
| **Timeout Handling** | Bekle (kilitlen) | 8 saniye → Manual Onay |
| **Network Hatası** | Kod Dur | Try-Catch → Manual Onay |
| **JSON Hata** | Ödeme İptal | Try-Catch → Manual Onay |
| **Şema Hatası** | Schema Error | Opsiyonel Yazma |
| **Masa Kapatma** | ECR'a bağlı | Şartsız (Her Zaman) |
| **Siparişler** | Hata ise Skip | Güvenilir Update |
| **Yazıcı Hata** | Tüm Sistem Dur | Log Yapıp Devam |
| **Kullanıcı Kontrolü** | Dialog Yok | Manuel Onay Dialogi |

---

✅ **Tamamlandı!** Sistem artık cihazdan bağımsız ve güvenilirdir.
