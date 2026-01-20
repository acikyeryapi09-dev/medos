/**
 * DeviceQueue System
 * SP630PRO, AFANDA gibi cihazlara yapılan istekleri kuyruk yönetimiyle düzenler
 * - Tek seferlik işlem garantisi
 * - Timeout yönetimi
 * - Error handling
 */

export class DeviceQueue {
  constructor(maxConcurrent = 1, timeout = 10000) {
    this.queue = [];
    this.active = 0;
    this.maxConcurrent = maxConcurrent;
    this.timeout = timeout;
    this.stats = {
      processed: 0,
      failed: 0,
      timeouts: 0,
    };
  }

  /**
   * İsteği kuyruğa ekle
   */
  async enqueue(deviceName, fn, options = {}) {
    return new Promise((resolve, reject) => {
      const task = {
        deviceName,
        fn,
        options: { timeout: this.timeout, ...options },
        resolve,
        reject,
        retries: 0,
        maxRetries: options.maxRetries || 2,
      };

      this.queue.push(task);
      this.processQueue();
    });
  }

  /**
   * Kuyruğu işle
   */
  async processQueue() {
    if (this.active >= this.maxConcurrent || this.queue.length === 0) {
      return;
    }

    this.active++;
    const task = this.queue.shift();

    try {
      // Timeout ile işlemi çalıştır
      const result = await this.executeWithTimeout(
        task.fn,
        task.options.timeout
      );

      task.resolve(result);
      this.stats.processed++;
    } catch (error) {
      // Retry mekanizması
      if (task.retries < task.maxRetries) {
        task.retries++;
        console.warn(
          `[${task.deviceName}] Retry ${task.retries}/${task.maxRetries}:`,
          error.message
        );
        this.queue.unshift(task); // Başa koy
      } else {
        task.reject(error);
        this.stats.failed++;

        if (error.message.includes('timeout')) {
          this.stats.timeouts++;
        }
      }
    } finally {
      this.active--;
      this.processQueue();
    }
  }

  /**
   * Timeout ile işlem çalıştır
   */
  executeWithTimeout(fn, timeout) {
    return Promise.race([
      fn(),
      new Promise((_, reject) =>
        setTimeout(
          () => reject(new Error(`Device timeout after ${timeout}ms`)),
          timeout
        )
      ),
    ]);
  }

  /**
   * İstatistikleri al
   */
  getStats() {
    return {
      ...this.stats,
      queueLength: this.queue.length,
      activeRequests: this.active,
    };
  }

  /**
   * Tümünü temizle
   */
  clear() {
    this.queue = [];
    this.active = 0;
  }
}

/**
 * Global Device Queue Instances
 */
export const deviceQueues = {
  sp630pro: new DeviceQueue(1, 10000), // SP630PRO POS
  afanda: new DeviceQueue(1, 10000),   // AFANDA Yazıcı
  generic: new DeviceQueue(2, 5000),   // Generic cihazlar
};

/**
 * Device Helper Functions
 */
export async function sendPaymentWithQueue(ecrIP, amount, reference) {
  return deviceQueues.sp630pro.enqueue('SP630PRO', async () => {
    const response = await fetch(`${ecrIP}/api/payment`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        amount: amount * 100,
        reference,
        operationType: 'SALE',
      }),
    });

    if (!response.ok) {
      throw new Error(`Payment failed: ${response.statusText}`);
    }

    return response.json();
  });
}

export async function getPrinterStatusWithQueue(printerIP) {
  return deviceQueues.afanda.enqueue('AFANDA', async () => {
    const response = await fetch(`${printerIP}/api/status`, {
      method: 'GET',
    });

    if (!response.ok) {
      throw new Error(`Printer unreachable: ${response.statusText}`);
    }

    return response.json();
  });
}

export async function printWithQueue(printerIP, data) {
  return deviceQueues.afanda.enqueue('AFANDA', async () => {
    const response = await fetch(`${printerIP}/api/print`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });

    if (!response.ok) {
      throw new Error(`Print job failed: ${response.statusText}`);
    }

    return response.json();
  });
}
