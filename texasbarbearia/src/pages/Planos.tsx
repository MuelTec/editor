import { useState } from 'react';
import { CircleCheckBig } from 'lucide-react';
import { AppBar } from '../components/AppBar';
import { PixCobranca } from '../components/PixCobranca';
import {
  useStore,
  diasNome,
  fmtFichas,
  fmtBRL,
  uid,
  type Assinatura,
} from '../lib/store';
import { novoTxid } from '../lib/pix';

/**
 * Clube Texas — fluxo de contratação:
 *   plano → dados (nome + WhatsApp) → pagamento Pix (QR com valor) → pedido enviado
 * O painel confirma o recebimento e soma o assinante no plano.
 * "N ativos" (assinantes) NUNCA aparece aqui pro cliente.
 */
export default function Planos() {
  const [{ planos, servicos }, update] = useStore();
  const [passo, setPasso] = useState<'lista' | 'dados' | 'pix' | 'ok'>('lista');
  const [planoId, setPlanoId] = useState<string | null>(null);
  const [nome, setNome] = useState('');
  const [whats, setWhats] = useState('');
  const [erro, setErro] = useState('');

  const planosAtivos = planos.filter((p) => p.ativo);
  const plano = planosAtivos.find((p) => p.id === planoId) ?? null;

  const nomeServico = (id: string) =>
    servicos.find((s) => s.id === id)?.nome ?? 'Serviço removido';

  const abrir = (id: string) => {
    setPlanoId(id);
    setPasso('dados');
    setErro('');
    window.scrollTo({ top: 0 });
  };

  const irPix = () => {
    if (nome.trim().length < 2 || whats.replace(/\D/g, '').length < 10) {
      setErro('Preencha nome e WhatsApp com DDD (campos obrigatórios).');
      return;
    }
    setErro('');
    setPasso('pix');
    window.scrollTo({ top: 0 });
  };

  const confirmarPagamento = () => {
    if (!plano) return;
    const pedido: Assinatura = {
      id: uid(),
      planoId: plano.id,
      planoNome: plano.nome,
      valor: plano.precoMensal,
      nome: nome.trim(),
      whatsapp: whats.trim(),
      txid: novoTxid('PLANO'),
      status: 'pendente',
      criadoEm: new Date().toISOString(),
    };
    update((d) => ({ ...d, assinaturas: [...d.assinaturas, pedido] }));
    setPasso('ok');
    window.scrollTo({ top: 0 });
  };

  const voltarLista = () => {
    setPasso('lista');
    setPlanoId(null);
    setErro('');
  };

  // ---------- Tela de sucesso ----------
  if (passo === 'ok' && plano) {
    return (
      <>
        <AppBar />
        <main className="container" style={{ paddingTop: 40 }}>
          <div className="card center">
            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <CircleCheckBig size={48} color="#22c55e" />
            </div>
            <h1 style={{ fontSize: 22, margin: '8px 0 4px' }}>
              Pedido enviado!
            </h1>
            <p className="muted" style={{ fontSize: 14 }}>
              {plano.nome} · {fmtBRL(plano.precoMensal)}/mês
            </p>
            <p style={{ fontSize: 13, margin: '12px 0 0' }}>
              Assim que o salão <b>confirmar o Pix</b>, sua assinatura fica ativa
              e as <b>{fmtFichas(plano.fichas)} fichas</b> aparecem na agenda.
              Qualquer dúvida chame no WhatsApp.
            </p>
            <button className="btn mt" onClick={voltarLista}>
              Voltar aos planos
            </button>
          </div>
        </main>
      </>
    );
  }

  // ---------- Pagamento Pix ----------
  if (passo === 'pix' && plano) {
    return (
      <>
        <AppBar />
        <main className="container">
          <h1 style={{ fontSize: 22, margin: '24px 0 4px' }}>Pagamento</h1>
          <p className="muted mb" style={{ fontSize: 13 }}>
            {plano.nome} — assinatura mensal
          </p>

          <PixCobranca
            valor={plano.precoMensal}
            descricao={`${plano.nome} · ${fmtFichas(plano.fichas)} fichas/mês`}
            txid={novoTxid('PLANO')}
            onPago={confirmarPagamento}
          />

          <button
            className="btn btn--ghost mt"
            onClick={() => setPasso('dados')}
          >
            ← Voltar
          </button>
        </main>
      </>
    );
  }

  // ---------- Dados do cliente ----------
  if (passo === 'dados' && plano) {
    return (
      <>
        <AppBar />
        <main className="container">
          <h1 style={{ fontSize: 22, margin: '24px 0 4px' }}>Seus dados</h1>
          <p className="muted mb" style={{ fontSize: 13 }}>
            Para ativar a assinatura de <b>{plano.nome}</b>.
          </p>

          <div className="field">
            <label>Nome *</label>
            <input
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Seu nome"
              autoComplete="name"
            />
          </div>
          <div className="field">
            <label>WhatsApp *</label>
            <input
              value={whats}
              onChange={(e) => setWhats(e.target.value)}
              placeholder="(99) 99999-9999"
              inputMode="tel"
              autoComplete="tel"
            />
          </div>

          <div
            className="card mb"
            style={{ padding: 14, fontSize: 13, background: 'var(--surface-2)' }}
          >
            <b>{plano.nome}</b>
            <div className="muted" style={{ marginTop: 4 }}>
              {plano.servicoIds.length} serviço(s) • {fmtFichas(plano.fichas)}{' '}
              ficha(s) • {plano.dias.length ? diasNome(plano.dias) : 'dias a combinar'}
            </div>
            <div style={{ marginTop: 6, fontWeight: 800, fontSize: 16 }}>
              {fmtBRL(plano.precoMensal)}/mês
            </div>
          </div>

          {erro && (
            <p style={{ color: 'var(--danger)', fontSize: 13 }}>{erro}</p>
          )}

          <button className="btn" onClick={irPix}>
            Ir para o pagamento →
          </button>
          <button className="btn btn--ghost mt" onClick={voltarLista}>
            ← Voltar
          </button>
        </main>
      </>
    );
  }

  // ---------- Lista de planos ----------
  return (
    <>
      <AppBar />
      <main className="container">
        <h1 style={{ fontSize: 22, margin: '24px 0 4px' }}>Clube Texas</h1>
        <p className="muted mb">Assinaturas e pacotes de cortes com benefícios.</p>

        {planosAtivos.length === 0 && (
          <div className="card center muted">
            Nenhum plano disponível no momento. Volte em breve!
          </div>
        )}

        {planosAtivos.map((p) => (
          <div className="card" key={p.id} style={{ marginBottom: 12, padding: 16 }}>
            <div
              style={{
                display: 'flex',
                justifyContent: 'space-between',
                gap: 10,
                alignItems: 'baseline',
              }}
            >
              <b style={{ fontSize: 16 }}>{p.nome}</b>
              <b style={{ whiteSpace: 'nowrap', fontSize: 16 }}>
                {fmtBRL(p.precoMensal)}
                <span className="muted" style={{ fontSize: 12, fontWeight: 400 }}>
                  /mês
                </span>
              </b>
            </div>

            <div className="muted" style={{ fontSize: 13, marginTop: 6 }}>
              {p.servicoIds.length} serviço(s) • {fmtFichas(p.fichas)} ficha(s) •{' '}
              {p.dias.length ? diasNome(p.dias) : 'dias a combinar'}
            </div>

            {p.servicoIds.length > 0 && (
              <ul
                className="muted"
                style={{ fontSize: 12, margin: '8px 0 0', paddingLeft: 18 }}
              >
                {p.servicoIds.map((id) => (
                  <li key={id}>{nomeServico(id)}</li>
                ))}
              </ul>
            )}

            <button className="btn mt" onClick={() => abrir(p.id)}>
              Contratar
            </button>
          </div>
        ))}

        <h2 className="section-title">Como funciona</h2>
        <div className="card">
          <div className="info-row">
            <span className="info-row__k">1</span>
            <span className="info-row__v">Escolha o plano</span>
          </div>
          <div className="info-row">
            <span className="info-row__k">2</span>
            <span className="info-row__v">Pague via Pix pelo app</span>
          </div>
          <div className="info-row">
            <span className="info-row__k">3</span>
            <span className="info-row__v">Agende com prioridade na agenda</span>
          </div>
        </div>
      </main>
    </>
  );
}
