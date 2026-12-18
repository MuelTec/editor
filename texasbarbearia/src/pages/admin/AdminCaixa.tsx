import { useMemo, useState } from 'react';
import {
  Wallet,
  Lock,
  Unlock,
  Plus,
  X,
  TrendingUp,
  TrendingDown,
  Banknote,
  Zap,
  CreditCard,
  Ticket,
  CalendarClock,
  CalendarDays,
  Receipt,
  Check,
  ArrowDownToLine,
  ArrowUpFromLine,
  Package,
  HandCoins,
  FileText,
  PiggyBank,
} from 'lucide-react';
import { AdminShell } from './AdminShell';
import {
  useStore,
  fmtBRL,
  uid,
  metodosDe,
  ENTRA_NO_CAIXA,
  type CaixaFechamento,
  type CaixaMov,
} from '../../lib/store';

/* ============================================================
   Guia de Caixa do painel — no formato do relatório do GestãoBLZ
   · abertura (com saldo inicial) e fechamento (com resumo)
   · entradas puxadas AUTOMÁTICO da agenda e dos planos
   · SUPLEMENTOS (entrada manual de dinheiro) e SANGRIAS (retirada)
   · SAÍDAS (despesas)
   · relatório por forma: Pix · Crédito · Débito · Dinheiro + as demais
     (Pago no Agendamento, Fiado, Fiado Recebido, Pacote, Crédito Cliente)
   · totais: entradas · saídas · suplementos · sangrias · valor de caixa
   · histórico de fechamentos
   ============================================================ */

const ICO_METODO: Record<string, typeof Zap> = {
  pix: Zap,
  credito: CreditCard,
  debito: Wallet,
  dinheiro: Banknote,
  cartao: CreditCard,
  vale: Ticket,
  pago_agendamento: CalendarDays,
  fiado: FileText,
  fiado_recebido: HandCoins,
  pacote: Package,
  credito_cliente: PiggyBank,
};

const NOME_METODO: Record<string, string> = {
  pix: 'Pix',
  credito: 'Crédito',
  debito: 'Débito',
  dinheiro: 'Dinheiro',
  cartao: 'Cartão (legado)',
  vale: 'Vale',
  pago_agendamento: 'Pago no Agendamento',
  fiado: 'Fiado',
  fiado_recebido: 'Fiado Recebido',
  pacote: 'Pacote',
  credito_cliente: 'Crédito Cliente',
};

/** sempre aparecem no relatório, mesmo com zero */
const CORE_METODO = ['pix', 'credito', 'debito', 'dinheiro'];

const brlHora = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });

/* ============================================================
   Formulário de lançamento manual (saída / suplemento / sangria)
   ============================================================ */
function FormMov({
  rotulo,
  placeholder,
  onAdd,
}: {
  rotulo: string;
  placeholder: string;
  onAdd: (descricao: string, valor: number) => void;
}) {
  const [desc, setDesc] = useState('');
  const [valor, setValor] = useState('');
  const [erro, setErro] = useState('');

  const lancar = () => {
    const v = parseFloat(valor.replace(',', '.'));
    if (!desc.trim()) return setErro('Descreva o lançamento.');
    if (!(v > 0)) return setErro('Valor deve ser maior que 0.');
    onAdd(desc.trim(), v);
    setDesc('');
    setValor('');
    setErro('');
  };

  return (
    <div>
      <div className="caixa-form">
        <div className="field" style={{ marginBottom: 0, flex: 2 }}>
          <label>Descrição</label>
          <input
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder={placeholder}
          />
        </div>
        <div className="field" style={{ marginBottom: 0, flex: 1 }}>
          <label>Valor</label>
          <input
            inputMode="decimal"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            placeholder="0,00"
          />
        </div>
        <button
          className="btn"
          onClick={lancar}
          style={{ alignSelf: 'flex-end' }}
        >
          <Plus size={16} /> {rotulo}
        </button>
      </div>
      {erro && (
        <p style={{ color: 'var(--danger)', fontSize: 12, margin: '8px 0 0' }}>
          {erro}
        </p>
      )}
    </div>
  );
}

/* ============================================================
   Lista de lançamentos manuais (com remover)
   ============================================================ */
function ListaMov({
  itens,
  cor,
  vazio,
  onRemover,
}: {
  itens: CaixaMov[];
  cor?: string;
  vazio: string;
  onRemover: (id: string) => void;
}) {
  if (itens.length === 0)
    return <div className="dash-empty">{vazio}</div>;
  return (
    <div className="cli-list">
      {itens.map((s) => (
        <div className="card cli-row" key={s.id}>
          <div className="cli-av" aria-hidden>
            <TrendingDown size={17} />
          </div>
          <div className="cli-body">
            <b>{s.descricao}</b>
            <div className="cli-meta">
              <span>{brlHora(s.criadoEm)}</span>
            </div>
          </div>
          <b style={{ color: cor ?? 'var(--danger)' }}>
            {cor ? '+' : '−'} {fmtBRL(s.valor)}
          </b>
          <button
            className="cli-remove"
            onClick={() => onRemover(s.id)}
            title="Remover lançamento"
            aria-label="Remover lançamento"
          >
            <X size={15} />
          </button>
        </div>
      ))}
    </div>
  );
}

/* ============================================================
   Página
   ============================================================ */
export default function AdminCaixa() {
  const [{ agendamentos, assinaturas, caixa, formasPagamento }, update] =
    useStore();

  const [saldoIni, setSaldoIni] = useState('');
  const [confirmando, setConfirmando] = useState(false);
  const [lancAbertos, setLancAbertos] = useState(false);

  /* ---------- nome da forma (catálogo do painel) ---------- */
  const nomeDe = (id: string) =>
    NOME_METODO[id] ??
    formasPagamento.find((f) => f.id === id)?.nome ??
    id;

  /* ---------- entradas automáticas (desde a abertura) ---------- */
  const sessaoIni = caixa.abertoEm ? new Date(caixa.abertoEm).getTime() : null;
  const emSessao = (iso: string) =>
    sessaoIni !== null && new Date(iso).getTime() >= sessaoIni;

  const entradasAg = useMemo(
    () =>
      agendamentos.filter(
        (a) =>
          (a.status === 'confirmado' ||
            a.status === 'finalizada' ||
            a.status === 'editada') &&
          emSessao(a.inicio)
      ),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [agendamentos, sessaoIni]
  );
  const entradasAss = useMemo(
    () =>
      assinaturas.filter((a) => a.status === 'confirmado' && emSessao(a.criadoEm)),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [assinaturas, sessaoIni]
  );

  /** total recebido por forma de pagamento */
  const porMetodo = useMemo(() => {
    const m: Record<string, number> = {};
    for (const a of entradasAg)
      m[a.pagamento] = (m[a.pagamento] ?? 0) + a.preco;
    for (const a of entradasAss) m.pix = (m.pix ?? 0) + a.valor; // planos são Pix
    return m;
  }, [entradasAg, entradasAss]);

  const totalEntradas = Object.entries(porMetodo)
    .filter(([id]) => ENTRA_NO_CAIXA(id))
    .reduce((s, [, v]) => s + v, 0);

  const totalFiado = porMetodo.fiado ?? 0;

  /* ---------- movimentação manual ---------- */
  const totalSaidas = caixa.saidas.reduce((s, x) => s + x.valor, 0);
  const totalSuplementos = caixa.suplementos.reduce((s, x) => s + x.valor, 0);
  const totalSangrias = caixa.sangrias.reduce((s, x) => s + x.valor, 0);

  /* saldo = inicial + entradas − saídas + suplementos − sangrias */
  const saldoCaixa =
    caixa.saldoInicial +
    totalEntradas -
    totalSaidas +
    totalSuplementos -
    totalSangrias;

  /* ---------- formas no relatório ---------- */
  const visiveis = useMemo(() => {
    const extras = Object.keys(porMetodo).filter(
      (id) => !CORE_METODO.includes(id) && (porMetodo[id] ?? 0) > 0
    );
    return [...CORE_METODO, ...extras];
  }, [porMetodo]);

  /* ---------- pagamentos agendados (a receber) ---------- */
  const agora = Date.now();
  const aReceber = useMemo(
    () =>
      agendamentos
        .filter(
          (a) =>
            (a.status === 'pendente' || a.status === 'confirmado') &&
            new Date(a.fim).getTime() >= agora
        )
        .sort((a, b) => a.inicio.localeCompare(b.inicio)),
    [agendamentos, agora]
  );
  const totalReceber = aReceber.reduce((s, a) => s + a.preco, 0);

  /* ---------- lançamentos do período ---------- */
  const lancamentos = useMemo(() => {
    const its = [
      ...entradasAg.map((a) => ({
        id: a.id,
        nome: a.nome,
        desc: a.servicoNome,
        metodo: a.pagamento,
        valor: a.preco,
        when: a.inicio,
        entra: ENTRA_NO_CAIXA(a.pagamento),
      })),
      ...entradasAss.map((a) => ({
        id: `as-${a.id}`,
        nome: a.nome,
        desc: `Plano ${a.planoNome}`,
        metodo: 'pix',
        valor: a.valor,
        when: a.criadoEm,
        entra: true,
      })),
    ];
    return its.sort((a, b) => b.when.localeCompare(a.when));
  }, [entradasAg, entradasAss]);

  /* ---------- ações ---------- */
  const abrir = () => {
    const v = parseFloat(saldoIni.replace(',', '.')) || 0;
    if (v < 0) return;
    update((d) => ({
      ...d,
      caixa: {
        ...d.caixa,
        aberto: true,
        abertoEm: new Date().toISOString(),
        saldoInicial: v,
        saidas: [],
        suplementos: [],
        sangrias: [],
      },
    }));
    setSaldoIni('');
  };

  const lancar = (campo: 'saidas' | 'suplementos' | 'sangrias') =>
    (descricao: string, valor: number) =>
      update((d) => ({
        ...d,
        caixa: {
          ...d.caixa,
          [campo]: [
            { id: uid(), descricao, valor, criadoEm: new Date().toISOString() },
            ...d.caixa[campo],
          ],
        },
      }));

  const remover = (campo: 'saidas' | 'suplementos' | 'sangrias') =>
    (id: string) =>
      update((d) => ({
        ...d,
        caixa: {
          ...d.caixa,
          [campo]: d.caixa[campo].filter((s) => s.id !== id),
        },
      }));

  const fechar = () => {
    const f: CaixaFechamento = {
      id: uid(),
      abertoEm: caixa.abertoEm,
      fechadoEm: new Date().toISOString(),
      saldoInicial: caixa.saldoInicial,
      entradas: totalEntradas,
      saidas: totalSaidas,
      suplementos: totalSuplementos,
      sangrias: totalSangrias,
      saldoFinal: saldoCaixa,
      metodos: { ...porMetodo },
    };
    update((d) => ({
      ...d,
      caixa: {
        ...d.caixa,
        aberto: false,
        abertoEm: '',
        saldoInicial: 0,
        saidas: [],
        suplementos: [],
        sangrias: [],
        historico: [f, ...d.caixa.historico],
      },
    }));
    setConfirmando(false);
  };

  /* ---------- card de uma forma de pagamento ---------- */
  const Metodo = ({ id }: { id: string }) => {
    const Ico = ICO_METODO[id] ?? Banknote;
    const total = porMetodo[id] ?? 0;
    const qtd =
      id === 'pix'
        ? entradasAg.filter((a) => a.pagamento === 'pix').length +
          entradasAss.length
        : entradasAg.filter((a) => a.pagamento === id).length;
    const semCaixa = !ENTRA_NO_CAIXA(id);
    return (
      <div className="card caixa-metodo">
        <div className="cli-stat__k">
          <Ico size={14} /> {nomeDe(id)}
        </div>
        <div
          className="dash-stat__v"
          style={{ fontSize: 21, opacity: semCaixa ? 0.7 : 1 }}
        >
          {fmtBRL(total)}
        </div>
        <div className="dash-stat__h">
          {qtd} lançamento(s)
          {semCaixa ? ' · a receber' : ''}
        </div>
      </div>
    );
  };

  return (
    <AdminShell title="Caixa">
      {/* ============ CAIXA FECHADO ============ */}
      {!caixa.aberto && (
        <div className="card caixa-head" style={{ marginTop: 6 }}>
          <div>
            <b style={{ fontSize: 15, display: 'flex', alignItems: 'center', gap: 8 }}>
              <Lock size={17} /> Caixa fechado
            </b>
            <p className="muted" style={{ fontSize: 12, margin: '6px 0 0' }}>
              Abra o caixa para lançar saídas, suplementos e sangrias e
              acompanhar as entradas do dia.
            </p>
          </div>
          <div className="caixa-abrir">
            <div className="field" style={{ marginBottom: 0 }}>
              <label>Saldo inicial (troco)</label>
              <input
                inputMode="decimal"
                placeholder="0,00"
                value={saldoIni}
                onChange={(e) => setSaldoIni(e.target.value)}
                style={{ width: 130 }}
              />
            </div>
            <button className="btn" onClick={abrir}>
              <Unlock size={16} /> Abrir caixa
            </button>
          </div>
        </div>
      )}

      {/* ============ CAIXA ABERTO ============ */}
      {caixa.aberto && (
        <>
          <div className="card caixa-head" style={{ marginTop: 6 }}>
            <div>
              <b style={{ fontSize: 15, display: 'flex', alignItems: 'center', gap: 8 }}>
                <Unlock size={17} /> Caixa aberto
              </b>
              <p className="muted" style={{ fontSize: 12, margin: '6px 0 0' }}>
                desde {brlHora(caixa.abertoEm)} · saldo inicial{' '}
                {fmtBRL(caixa.saldoInicial)}
              </p>
            </div>
            {!confirmando ? (
              <button
                className="btn btn--ghost btn--danger"
                onClick={() => setConfirmando(true)}
              >
                <Lock size={16} /> Fechar caixa
              </button>
            ) : (
              <div className="caixa-confirma">
                <span className="muted" style={{ fontSize: 12 }}>
                  Fechar com <b>{fmtBRL(saldoCaixa)}</b> em caixa?
                </span>
                <button className="btn btn--sm" onClick={fechar}>
                  <Check size={15} /> Confirmar
                </button>
                <button
                  className="btn btn--ghost btn--sm"
                  onClick={() => setConfirmando(false)}
                >
                  Cancelar
                </button>
              </div>
            )}
          </div>

          {/* ---- TOTAIS ---- */}
          <div className="caixa-totais">
            <div className="card" style={{ padding: 14 }}>
              <div className="cli-stat__k">
                <TrendingUp size={14} /> Total de entradas
              </div>
              <div className="dash-stat__v" style={{ color: '#22c55e' }}>
                {fmtBRL(totalEntradas)}
              </div>
              <div className="dash-stat__h">
                {entradasAg.length} serviço(s) · {entradasAss.length} plano(s) —
                automático
              </div>
            </div>
            <div className="card" style={{ padding: 14 }}>
              <div className="cli-stat__k">
                <TrendingDown size={14} /> Total de saídas
              </div>
              <div className="dash-stat__v" style={{ color: '#f87171' }}>
                {fmtBRL(totalSaidas)}
              </div>
              <div className="dash-stat__h">
                {caixa.saidas.length} despesa(s)
              </div>
            </div>
            <div className="card" style={{ padding: 14 }}>
              <div className="cli-stat__k">
                <ArrowDownToLine size={14} /> Suplementos
              </div>
              <div className="dash-stat__v" style={{ color: '#22c55e' }}>
                {fmtBRL(totalSuplementos)}
              </div>
              <div className="dash-stat__h">
                {caixa.suplementos.length} entrada(s) manual(is)
              </div>
            </div>
            <div className="card" style={{ padding: 14 }}>
              <div className="cli-stat__k">
                <ArrowUpFromLine size={14} /> Sangrias
              </div>
              <div className="dash-stat__v" style={{ color: '#f87171' }}>
                {fmtBRL(totalSangrias)}
              </div>
              <div className="dash-stat__h">
                {caixa.sangrias.length} retirada(s)
              </div>
            </div>
          </div>

          {/* ---- VALOR TOTAL DE CAIXA ---- */}
          <div className="caixa-saldo">
            <div>
              <div className="cli-stat__k">
                <Banknote size={14} /> Valor total de caixa
              </div>
              <div className="dash-stat__h" style={{ opacity: 0.75, marginTop: 4 }}>
                inicial {fmtBRL(caixa.saldoInicial)} + entradas{' '}
                {fmtBRL(totalEntradas)} − saídas {fmtBRL(totalSaidas)} +
                suplementos {fmtBRL(totalSuplementos)} − sangrias{' '}
                {fmtBRL(totalSangrias)}
              </div>
            </div>
            <div className="caixa-saldo__v">{fmtBRL(saldoCaixa)}</div>
          </div>

          {/* ---- RELATÓRIO POR FORMA DE PAGAMENTO ---- */}
          <h2 className="section-title">
            <Receipt size={15} /> Relatório por pagamento
          </h2>
          <div className="caixa-metodos">
            {visiveis.map((id) => (
              <Metodo key={id} id={id} />
            ))}
          </div>
          {totalFiado > 0 && (
            <p className="muted" style={{ fontSize: 12, margin: '8px 0 0' }}>
              <FileText size={13} style={{ verticalAlign: '-2px' }} /> Fiado de{' '}
              <b>{fmtBRL(totalFiado)}</b> fica <b>fora</b> do caixa — é dinheiro
              a receber.
            </p>
          )}

          {/* ---- LANÇAMENTOS AUTOMÁTICOS ---- */}
          <div className="card cli-sec" style={{ marginTop: 12, padding: 14 }}>
            <div className="cli-sec__head">
              <b className="cli-sec__title">
                <TrendingUp size={15} /> Entradas automáticas{' '}
                <span className="badge badge--ok">{lancamentos.length}</span>
              </b>
              <button
                className="btn btn--ghost btn--sm cli-toggle"
                onClick={() => setLancAbertos((v) => !v)}
              >
                {lancAbertos ? 'Ocultar' : 'Mostrar'} lançamentos
              </button>
            </div>
            {lancAbertos && (
              <div className="cli-list" style={{ marginTop: 10 }}>
                {lancamentos.length === 0 ? (
                  <div className="dash-empty">
                    Nenhuma entrada desde a abertura do caixa.
                  </div>
                ) : (
                  lancamentos.map((l) => {
                    const Ico = ICO_METODO[l.metodo] ?? Banknote;
                    return (
                      <div className="card cli-row" key={l.id}>
                        <div className="cli-av" aria-hidden>
                          <Ico size={17} />
                        </div>
                        <div className="cli-body">
                          <b>{l.nome}</b>
                          <div className="cli-meta">
                            <span>{l.desc}</span>
                            <span>{brlHora(l.when)}</span>
                          </div>
                        </div>
                        <div className="cli-side">
                          <span className="badge">
                            {nomeDe(l.metodo)}
                            {!l.entra ? ' · a receber' : ''}
                          </span>
                          <b style={{ fontSize: 14 }}>{fmtBRL(l.valor)}</b>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>

          {/* ---- PAGAMENTOS AGENDADOS ---- */}
          <h2 className="section-title">
            <CalendarClock size={15} /> Pagamentos agendados (a receber)
          </h2>
          <div className="card" style={{ paddingTop: 6, paddingBottom: 6 }}>
            <div className="info-row">
              <span className="info-row__k">
                {aReceber.length} agendamento(s) · {fmtBRL(totalReceber)}
              </span>
              <span className="info-row__v muted" style={{ fontSize: 12 }}>
                futuro + confirmado
              </span>
            </div>
            {aReceber.length === 0 ? (
              <div className="dash-empty">Nada agendado para receber.</div>
            ) : (
              aReceber.slice(0, 10).map((a) => {
                const Ico = ICO_METODO[a.pagamento] ?? Banknote;
                return (
                  <div className="dash-row" key={a.id}>
                    <span className="dash-row__t">{brlHora(a.inicio)}</span>
                    <span className="dash-row__main">
                      <b>{a.nome}</b>
                      <span className="muted" style={{ fontSize: 12 }}>
                        {a.servicoNome} · {nomeDe(a.pagamento)}
                      </span>
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                      <Ico size={14} />
                      <b style={{ fontSize: 13 }}>{fmtBRL(a.preco)}</b>
                    </span>
                  </div>
                );
              })
            )}
            {aReceber.length > 10 && (
              <div className="dash-empty">
                … e mais {aReceber.length - 10} agendamento(s)
              </div>
            )}
          </div>

          {/* ---- SUPLEMENTOS ---- */}
          <h2 className="section-title">
            <ArrowDownToLine size={15} /> Suplementos (entrada de dinheiro)
          </h2>
          <div className="card" style={{ padding: 14 }}>
            <FormMov
              rotulo="Lançar suplemento"
              placeholder="Ex.: troco recebido do banco…"
              onAdd={lancar('suplementos')}
            />
            <div style={{ marginTop: 12 }}>
              <ListaMov
                itens={caixa.suplementos}
                cor="#22c55e"
                vazio="Nenhum suplemento lançado."
                onRemover={remover('suplementos')}
              />
            </div>
            <div className="info-row" style={{ marginTop: 8 }}>
              <span className="info-row__k">
                <b>Total de suplementos</b>
              </span>
              <span className="info-row__v" style={{ color: '#22c55e' }}>
                <b>+ {fmtBRL(totalSuplementos)}</b>
              </span>
            </div>
          </div>

          {/* ---- SANGRIAS ---- */}
          <h2 className="section-title">
            <ArrowUpFromLine size={15} /> Sangrias (retirada de dinheiro)
          </h2>
          <div className="card" style={{ padding: 14 }}>
            <FormMov
              rotulo="Lançar sangria"
              placeholder="Ex.: depósito no banco, cofre…"
              onAdd={lancar('sangrias')}
            />
            <div style={{ marginTop: 12 }}>
              <ListaMov
                itens={caixa.sangrias}
                vazio="Nenhuma sangria lançada."
                onRemover={remover('sangrias')}
              />
            </div>
            <div className="info-row" style={{ marginTop: 8 }}>
              <span className="info-row__k">
                <b>Total de sangrias</b>
              </span>
              <span className="info-row__v" style={{ color: 'var(--danger)' }}>
                <b>− {fmtBRL(totalSangrias)}</b>
              </span>
            </div>
          </div>

          {/* ---- SAÍDAS ---- */}
          <h2 className="section-title">
            <TrendingDown size={15} /> Saídas (despesas)
          </h2>
          <div className="card" style={{ padding: 14 }}>
            <FormMov
              rotulo="Lançar saída"
              placeholder="Ex.: compra de material, aluguel da máquina…"
              onAdd={lancar('saidas')}
            />
            <div style={{ marginTop: 12 }}>
              <ListaMov
                itens={caixa.saidas}
                vazio="Nenhuma saída lançada."
                onRemover={remover('saidas')}
              />
            </div>
            <div className="info-row" style={{ marginTop: 8 }}>
              <span className="info-row__k">
                <b>Total de saídas</b>
              </span>
              <span className="info-row__v" style={{ color: 'var(--danger)' }}>
                <b>− {fmtBRL(totalSaidas)}</b>
              </span>
            </div>
          </div>
        </>
      )}

      {/* ============ HISTÓRICO DE FECHAMENTOS ============ */}
      <h2 className="section-title">
        <Receipt size={15} /> Histórico de fechamentos
      </h2>
      <div className="card" style={{ paddingTop: 6, paddingBottom: 6 }}>
        {caixa.historico.length === 0 ? (
          <div className="dash-empty">Nenhum fechamento registrado ainda.</div>
        ) : (
          caixa.historico.slice(0, 10).map((f) => {
            const m = metodosDe(f);
            const linhas = Object.entries(m).filter(([, v]) => v > 0);
            return (
              <div className="dash-row" key={f.id}>
                <span className="dash-row__t">{brlHora(f.fechadoEm)}</span>
                <span className="dash-row__main">
                  <b>{fmtBRL(f.saldoFinal)}</b>
                  <span className="muted" style={{ fontSize: 12 }}>
                    entradas {fmtBRL(f.entradas)} · saídas{' '}
                    {fmtBRL(f.saidas)} · suplementos{' '}
                    {fmtBRL(f.suplementos ?? 0)} · sangrias{' '}
                    {fmtBRL(f.sangrias ?? 0)} · inicial{' '}
                    {fmtBRL(f.saldoInicial)}
                  </span>
                  <span className="muted" style={{ fontSize: 11 }}>
                    {linhas.length
                      ? linhas
                          .map(([id, v]) => `${nomeDe(id)} ${fmtBRL(v)}`)
                          .join(' · ')
                      : 'sem recebimento por forma'}
                  </span>
                </span>
                <span className="badge badge--ok">fechado</span>
              </div>
            );
          })
        )}
      </div>
    </AdminShell>
  );
}
