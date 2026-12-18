import { useEffect, useState } from 'react';
import { TriangleAlert, Check, Copy } from 'lucide-react';
import QRCode from 'qrcode';
import { useStore, fmtBRL } from '../lib/store';
import { gerarPix } from '../lib/pix';

/**
 * Cobrança Pix com valor já preenchido — BR Code gerado no cliente.
 * Mostra QR + copia-e-cola. O salão confirma o pagamento no painel.
 *
 * onPago (opcional): mostra o botão "Já paguei" e chama ao clicar.
 */
export function PixCobranca({
  valor,
  descricao,
  txid,
  onPago,
}: {
  valor: number;
  descricao: string;
  txid: string;
  onPago?: () => void;
}) {
  const [{ pix }] = useStore();
  const [qr, setQr] = useState<string>('');
  const [erro, setErro] = useState('');
  const [copiado, setCopiado] = useState(false);

  const payload =
    pix.chave.trim() !== ''
      ? (() => {
          try {
            return gerarPix({
              chave: pix.chave,
              valor,
              nome: pix.nome,
              cidade: pix.cidade,
              txid,
            });
          } catch (e) {
            return '';
          }
        })()
      : '';

  useEffect(() => {
    let vivo = true;
    setErro('');
    setQr('');
    if (!payload) {
      if (pix.chave.trim() === '') {
        setErro('Chave Pix ainda não configurada no painel (Pagamentos).');
      }
      return;
    }
    QRCode.toDataURL(payload, {
      width: 260,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#0a0a0a', light: '#ffffff' },
    })
      .then((url) => {
        if (vivo) setQr(url);
      })
      .catch(() => {
        if (vivo) setErro('Não foi possível gerar o QR Code.');
      });
    return () => {
      vivo = false;
    };
  }, [payload, pix.chave]);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(payload);
    } catch {
      // fallback (HTTP ou navegador antigo)
      const el = document.createElement('textarea');
      el.value = payload;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      el.remove();
    }
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2200);
  };

  return (
    <div
      className="card"
      style={{ padding: 16, borderColor: 'var(--accent)' }}
    >
      <div style={{ textAlign: 'center' }}>
        <div className="muted" style={{ fontSize: 12 }}>
          {descricao}
        </div>
        <div style={{ fontSize: 30, fontWeight: 800, margin: '4px 0 2px' }}>
          {fmtBRL(valor)}
        </div>
        <div className="muted" style={{ fontSize: 11 }}>
          Pix com valor já preenchido
        </div>
      </div>

      {erro && (
        <div
          style={{
            background: 'var(--surface-2)',
            border: '1px solid var(--border)',
            borderRadius: 10,
            padding: 14,
            margin: '12px 0',
            fontSize: 13,
            textAlign: 'center',
          }}
        >
          <TriangleAlert size={15} style={{ verticalAlign: '-3px' }} /> {erro}
        </div>
      )}

      {qr && (
        <>
          <div style={{ textAlign: 'center', margin: '14px 0 12px' }}>
            <img
              src={qr}
              alt="QR Code Pix"
              style={{
                width: 200,
                height: 200,
                borderRadius: 12,
                border: '6px solid #ffffff',
                background: '#ffffff',
              }}
            />
          </div>

          <div className="field" style={{ marginBottom: 10 }}>
            <label>Ou copie o Pix</label>
            <input
              readOnly
              value={payload}
              onFocus={(e) => e.currentTarget.select()}
              style={{ fontSize: 12, fontFamily: 'monospace' }}
            />
          </div>
          <button className="btn btn--ghost" onClick={copiar}>
            {copiado ? (
              <>
                <Check size={16} /> Copiado!
              </>
            ) : (
              <>
                <Copy size={16} /> Copiar código Pix
              </>
            )}
          </button>

          <p className="muted" style={{ fontSize: 12, margin: '12px 0 0' }}>
            Abra o app do seu banco → <b>Pix → Pagar com QR Code</b> ou{' '}
            <b>Copia e Cola</b>. Depois é só confirmar abaixo — o salão valida o
            recebimento no painel.
          </p>

          {onPago && (
            <button className="btn mt" onClick={onPago}>
              Já paguei / Enviar pedido
            </button>
          )}
        </>
      )}
    </div>
  );
}

export default PixCobranca;
