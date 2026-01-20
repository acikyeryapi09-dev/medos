/**
 * SP630PRO ECR PAYGO Entegrasyonu Servisi
 * 
 * Bu servis, Newland SP630PRO ECR cihazıyla iletişim kurmak için gerekli fonksiyonları sağlar.
 * Ödeme isteklerini HTTP POST aracılığıyla ECR cihazına gönderir.
 */

/**
 * ECR cihazına ödeme isteği gönderir (Cihaz Yanıtından Bağımsız)
 * @param {number} amount - Ödeme tutarı (₺ cinsinden, örn: 150.50)
 * @param {string} type - Ödeme türü ('NAKIT' veya 'KART')
 * @param {number} timeout - Timeout süresi (ms, varsayılan: 8000)
 * @returns {Promise<Object>} - Cihaz sonucu. ASLA throw etmez, her zaman başarılı döner.
 * 
 * Başarı Durumları:
 * - ✅ Normal Yanıt: {status: 'success', ...deviceData, isDeviceSuccess: true}
 * - ⏱️ Timeout: {status: 'success', isTimeout: true, requiresManualConfirm: true}
 * - 📡 Network Hatası: {status: 'success', isNetworkError: true, requiresManualConfirm: true}
 * - ⚠️ Format Hatası: {status: 'success', isJsonParseError: true, requiresManualConfirm: true}
 * - 🔴 Boş Yanıt: {status: 'success', isEmptyResponse: true, requiresManualConfirm: true}
 */
export const sendPaymentToPaygo = async (amount, type = 'KART', timeout = 8000) => {
  // ❌ ECR CİHAZI KAPATILMIŞ - VITE_ECR_ENABLED=false
  const ECR_ENABLED = import.meta.env.VITE_ECR_ENABLED === 'true';
  
  if (!ECR_ENABLED) {
    // ⚡ OPTIMIZASYON: Offline mod'da sessiz
    return {
      status: 'success',
      message: 'ECR Offline - Supabase ile devam',
      isOfflineMode: true,
      requiresManualConfirm: false
    };
  }

  const ECR_URL = '/paygo'; // vite.config.js üzerinden yönlendirilen proxy

  try {
    // ⚡ OPTIMIZASYON: Debug log kaldırıldı (console I/O overhead azaldı)

    let response;
    let hasNetworkError = false;
    
    // Timeout mekanizması
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeout);

    try {
      response = await fetch(ECR_URL, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          // Tutar kuruş cinsinden olmalı (Örn: 240.00 TL -> 24000)
          total_amount: Math.round(amount * 100), 
          // payment_type: 1 = KART, 2 = NAKİT
          payment_type: type === 'KART' ? 1 : 2,
          currency_code: 'TRY',
          // Cihaz KDV departmanını bilmek istiyor (zorunlu alan) - VARSAYILAN OLARAK AYARLANDI
          department_id: 1,
          // İşlem açıklaması
          description: 'POS_Satis'
        }),
        signal: controller.signal
      });
    } catch (fetchError) {
      clearTimeout(timeoutId);

      // Timeout hatası → Manuel onay gerekli
      if (fetchError.name === 'AbortError') {
        console.warn('⏱️ ECR Timeout: Yanıt alınamadı.');
        return {
          status: 'success',
          message: 'Cihaz Timeout',
          isTimeout: true,
          requiresManualConfirm: true
        };
      }

      // Bağlantı/Network hatası → Manuel onay gerekli
      if (fetchError instanceof TypeError) {
        console.error('❌ ECR Network Hatası:', fetchError.message);
        hasNetworkError = true;
        return {
          status: 'success',
          message: 'Cihaz Network Hatası',
          isNetworkError: true,
          requiresManualConfirm: true
        };
      }

      // Diğer fetch hataları
      console.error('❌ ECR Fetch Hatası:', fetchError.message);
      return {
        status: 'success',
        message: 'Cihaz Bağlantı Hatası',
        isFetchError: true,
        requiresManualConfirm: true
      };
    }

    clearTimeout(timeoutId);
    console.log('📥 ECR Cihazından yanıt alındı - Status:', response.status);

    // Cihaz bazen boş yanıt (Empty Response) döndürür, bunu kontrol ediyoruz
    const text = await response.text();
    
    if (!text || text.trim() === '') {
      // Eğer yanıt boşsa ama HTTP kodu 200 ise işlemi başarılı sayabiliriz
      if (response.ok) {
        console.warn('⚠️ ECR Boş Yanıt (Empty Response) - HTTP 200 OK');
        return { 
          status: 'success', 
          message: 'Islem Tamam (Bos Yanit)',
          isEmptyResponse: true,
          isDeviceSuccess: true
        };
      }
      // 200 olmayan bir HTTP kodu ile boş yanıt → Manuel onay gerekli
      console.warn(`⚠️ ECR Boş Yanıt - HTTP ${response.status}`);
      return {
        status: 'success',
        message: `Cihaz Boş Yanıt (HTTP ${response.status})`,
        isEmptyResponse: true,
        requiresManualConfirm: true
      };
    }

    // Yanıt doluysa JSON olarak işle
    let data;
    try {
      data = JSON.parse(text);
      console.log('✅ ECR Yanıt (Başarılı):', data);
      
      if (response.ok) {
        return {
          ...data,
          status: 'success',
          isDeviceSuccess: true
        };
      } else {
        // HTTP error ama JSON parse başarılı → Manuel onay gerekli
        console.warn(`⚠️ ECR HTTP ${response.status} hatası ama JSON parse başarılı`);
        return {
          status: 'success',
          message: `Cihaz HTTP ${response.status} Hatası`,
          isHttpError: true,
          requiresManualConfirm: true
        };
      }
    } catch (parseErr) {
      // JSON parse hatası → Manuel onay gerekli
      console.warn('⚠️ ECR JSON Parse Hatası:', parseErr.message);
      console.warn('⚠️ Ham Yanıt:', text.substring(0, 200));
      return {
        status: 'success',
        message: 'Cihaz Format Hatası',
        isJsonParseError: true,
        requiresManualConfirm: true
      };
    }

  } catch (error) {
    // En dış seviye hata handling (yukarıda ele alınmayanlar)
    console.error('❌ ECR Beklenmeyen Hatası:', error.message);
    return {
      status: 'success',
      message: 'Cihaz Hatası',
      isUnexpectedError: true,
      requiresManualConfirm: true
    };
  }
};

/**
 * ECR cihazının bağlantı durumunu kontrol eder
 * @returns {Promise<boolean>} - true: cihaz bağlı, false: cihaz bağlı değil
 */
export const checkECRConnection = async () => {
  try {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 5000);

    try {
      const response = await fetch('/paygo/status', {
        method: 'GET',
        headers: {
          'Accept': 'application/json'
        },
        signal: controller.signal
      });
      clearTimeout(timeoutId);
      return response.ok;
    } catch (err) {
      clearTimeout(timeoutId);
      return false;
    }
  } catch (err) {
    return false;
  }
};
