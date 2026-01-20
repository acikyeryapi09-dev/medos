/**
 * ErrorBoundary Component
 * Uygulama çökmelerini engeller ve kullanıcı dostu hata mesajları gösterir
 */

import React from 'react';
import { AlertTriangle, RefreshCw } from 'lucide-react';

export class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      error: null,
      errorInfo: null,
      errorCount: 0,
      lastErrorTime: null,
    };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    const now = Date.now();
    const timeSinceLastError = this.state.lastErrorTime
      ? now - this.state.lastErrorTime
      : Infinity;

    // Çok sık hata alırsa uyarı ver
    if (timeSinceLastError < 5000) {
      this.setState(prev => ({
        errorCount: prev.errorCount + 1,
      }));
    } else {
      this.setState({ errorCount: 1 });
    }

    this.setState({
      error,
      errorInfo,
      lastErrorTime: now,
    });

    // Error tracking service'e gönder (opsiyonel)
    console.error('Error caught by boundary:', error, errorInfo);
    
    // Analytics veya error reporting service
    if (window.errorReporter) {
      window.errorReporter.captureException(error, { errorInfo });
    }
  }

  handleReset = () => {
    this.setState({
      hasError: false,
      error: null,
      errorInfo: null,
    });
  };

  render() {
    if (this.state.hasError) {
      // Çok hızlı çok sık hatalar
      if (this.state.errorCount > 3) {
        return (
          <div className="min-h-screen bg-gradient-to-br from-red-50 to-red-100 flex items-center justify-center p-8">
            <div className="bg-white rounded-[3rem] shadow-2xl p-12 max-w-2xl text-center">
              <div className="flex justify-center mb-6">
                <div className="p-6 bg-red-100 rounded-full">
                  <AlertTriangle size={48} className="text-red-600" />
                </div>
              </div>

              <h1 className="text-4xl font-black italic text-red-700 mb-4">
                Ciddi Sorun
              </h1>

              <p className="text-slate-600 mb-4 text-lg">
                Sistem başlatırken tekrar eden hatalar oluşuyor. Lütfen sayfayı yenile ve eğer sorun devam ederse tarayıcı cache'ini temizle.
              </p>

              <p className="text-sm text-slate-500 mb-8 font-mono bg-slate-100 p-4 rounded-xl overflow-auto max-h-32">
                {this.state.error?.toString()}
              </p>

              <div className="flex gap-4 justify-center">
                <button
                  onClick={() => window.location.reload()}
                  className="flex items-center gap-2 bg-red-600 text-white px-8 py-4 rounded-2xl font-black hover:bg-red-700 transition-colors"
                >
                  <RefreshCw size={24} />
                  Sayfayı Yenile
                </button>

                <button
                  onClick={() => (window.location.href = '/')}
                  className="flex items-center gap-2 bg-slate-600 text-white px-8 py-4 rounded-2xl font-black hover:bg-slate-700 transition-colors"
                >
                  Ana Sayfa
                </button>
              </div>

              <p className="text-xs text-slate-400 mt-8">
                Error ID: {new Date().getTime()}
              </p>
            </div>
          </div>
        );
      }

      // Normal hata (ilk 3 hata)
      return (
        <div className="min-h-screen bg-gradient-to-br from-yellow-50 to-orange-50 flex items-center justify-center p-8">
          <div className="bg-white rounded-[3rem] shadow-2xl p-12 max-w-2xl">
            <div className="flex justify-center mb-6">
              <div className="p-6 bg-orange-100 rounded-full">
                <AlertTriangle size={48} className="text-orange-600" />
              </div>
            </div>

            <h1 className="text-3xl font-black italic text-orange-700 mb-4 text-center">
              Bir Sorun Oluştu
            </h1>

            <p className="text-slate-600 mb-6 text-center">
              Beklenmeyen bir hata oluştu. Lütfen aşağıdaki bilgileri not edip tarayıcıyı yenile.
            </p>

            {/* Error Details (Development Only) */}
            {process.env.NODE_ENV === 'development' && (
              <div className="mb-6 bg-slate-100 rounded-2xl p-6">
                <h2 className="font-black text-slate-900 mb-2 text-sm uppercase">
                  Teknik Detaylar:
                </h2>
                <p className="text-xs text-slate-700 font-mono mb-3">
                  {this.state.error?.toString()}
                </p>

                {this.state.errorInfo && (
                  <details className="text-xs text-slate-600">
                    <summary className="cursor-pointer font-bold mb-2">
                      Stack Trace Göster
                    </summary>
                    <pre className="whitespace-pre-wrap overflow-auto max-h-40 text-[10px]">
                      {this.state.errorInfo.componentStack}
                    </pre>
                  </details>
                )}
              </div>
            )}

            <div className="flex gap-4">
              <button
                onClick={this.handleReset}
                className="flex-1 flex items-center justify-center gap-2 bg-orange-600 text-white px-6 py-3 rounded-2xl font-black hover:bg-orange-700 transition-colors"
              >
                <RefreshCw size={20} />
                Tekrar Dene
              </button>

              <button
                onClick={() => window.location.reload()}
                className="flex-1 bg-slate-600 text-white px-6 py-3 rounded-2xl font-black hover:bg-slate-700 transition-colors"
              >
                Sayfayı Yenile
              </button>
            </div>

            <p className="text-center text-xs text-slate-400 mt-6">
              Sorun devam ederse, lütfen sistem yöneticinizle iletişime geçiniz.
            </p>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
