import { useEffect, useState } from 'react';
import { Download, Share } from 'lucide-react';

/**
 * Botão flutuante "Instalar app":
 * - Android/Chrome: usa beforeinstallprompt (guardado no index.html)
 * - iOS (Safari): mostra instruções Compartilhar → Adicionar à Tela de Início
 */
export function InstallButton() {
  const [available, setAvailable] = useState(false);
  const [installed, setInstalled] = useState(false);
  const [showIOS, setShowIOS] = useState(false);

  useEffect(() => {
    // Já instalado?
    const standalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as any).standalone === true;
    if (standalone) {
      setInstalled(true);
      return;
    }

    const onAvailable = () => setAvailable(true);
    window.addEventListener('texas-install-available', onAvailable);

    // Chrome às vezes já emitiu o evento antes da página montar
    if ((window as any).__texasInstall?.deferredPrompt) setAvailable(true);

    return () => window.removeEventListener('texas-install-available', onAvailable);
  }, []);

  if (installed || !available && showIOS) {
    if (installed) return null;
  }
  if (installed) return null;

  const isIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);

  const handle = async () => {
    if (isIOS) {
      setShowIOS(true);
      return;
    }
    const prompt = (window as any).__texasInstall?.deferredPrompt;
    if (prompt) {
      prompt.prompt();
      await prompt.userChoice;
      (window as any).__texasInstall.deferredPrompt = null;
      setAvailable(false);
    }
  };

  if (!available && !isIOS) return null;

  return (
    <>
      <button
        onClick={handle}
        style={{
          position: 'fixed',
          right: 14,
          bottom: 78,
          zIndex: 60,
          background: '#fff',
          color: '#0a0a0a',
          border: 'none',
          borderRadius: 99,
          padding: '11px 18px',
          fontWeight: 800,
          fontSize: 13,
          boxShadow: '0 12px 32px rgba(0,0,0,.55)',
          cursor: 'pointer',
        }}
      >
        <Download size={16} style={{ verticalAlign: '-3px' }} /> Instalar app
      </button>

      {showIOS && (
        <div
          onClick={() => setShowIOS(false)}
          style={{
            position: 'fixed',
            inset: 0,
            background: 'rgba(0,0,0,.75)',
            zIndex: 200,
            display: 'grid',
            placeItems: 'center',
            padding: 24,
          }}
        >
          <div className="card center" onClick={(e) => e.stopPropagation()}>
            <h3>Instalar no iPhone</h3>
            <p className="muted">
              Toque no botão <b>Compartilhar</b>{' '}
              <Share size={14} style={{ verticalAlign: '-2px' }} /> do Safari e
              escolha
              <br />
              <b>“Adicionar à Tela de Início”</b>
            </p>
            <button className="btn" onClick={() => setShowIOS(false)}>
              Entendi
            </button>
          </div>
        </div>
      )}
    </>
  );
}
