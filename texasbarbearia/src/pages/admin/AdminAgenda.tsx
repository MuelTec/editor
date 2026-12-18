import { useMemo, useState } from 'react';
import {
  CalendarDays,
  CalendarRange,
  ChevronLeft,
  ChevronRight,
  CircleCheckBig,
  Clock,
  Pencil,
  Plus,
  Wallet,
  X,
  Check,
} from 'lucide-react';
import { AdminShell } from './AdminShell';
import {
  useStore,
  fmtBRL,
  uid,
  metaStatus,
  statusCliente,
  STATUS_AGENDAMENTO,
  STATUS_CLIENTE,
  type Agendamento,
  type Assinatura,
  type FormaPagamento,
  type Servico,
  type StatusAgendamento,
} from '../../lib/store';
import {
  JANELAS,
  MESES,
  SEMANA,
  diaAberto,
  fmtHora,
  mesmoDia,
  primeiroDaSemana,
} from '../../lib/slots';

/* ============================================================
   Agenda do painel
   · Aba HOJE: lista do dia com hora de início/fim, badges e status
   · Aba MÊS: calendário com data + horários de cada dia
   · Status do agendamento escolhido ao agendar (seletor)
   · Status do CLIENTE derivado automático (Plano Ativo / Inadimplente / Normal)
   · Encaixe manual e edição (editar uma Finalizada → "Editada após Finalizada")
   ============================================================ */

const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  });

const isoDia = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;

const dataLonga = (d: Date) =>
  d.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  });

const whatsLink = (tel: string) => {
  const d = (tel ?? '').replace(/\D/g, '');
  return d.length >= 10 ? `https://wa.me/55${d.slice(-11)}` : '';
};

const NOME_PAG: Record<string, string> = {
  pix: 'Pix',
  credito: 'Crédito',
  debito: 'Débito',
  dinheiro: 'Dinheiro',
  vale: 'Vale',
  cartao: 'Cartão',
  pago_agendamento: 'Pago no Agendamento',
  fiado: 'Fiado',
  fiado_recebido: 'Fiado Recebido',
  pacote: 'Pacote',
  credito_cliente: 'Crédito Cliente',
};
const PAG_IDS = [
  'pix', 'credito', 'debito', 'dinheiro', 'vale', 'cartao',
  'pago_agendamento', 'fiado', 'fiado_recebido', 'pacote', 'credito_cliente',
];

/** grade de horários das janelas do salão (passo de 30 min) */
const GRADE: string[] = (() => {
  const out: string[] = [];
  for (const [a, b] of JANELAS)
    for (let t = a; t < b; t += 30) out.push(fmtHora(t));
  return out;
})();

/** próximo horário "redondo" a partir de agora */
const horaPadrao = () => {
  const n = new Date();
  let m = Math.ceil((n.getHours() * 60 + n.getMinutes()) / 30) * 30;
  if (m < JANELAS[0][0]) m = JANELAS[0][0];
  else if (m >= JANELAS[0][1] && m < JANELAS[1][0]) m = JANELAS[1][0];
  else if (m >= JANELAS[1][1]) m = JANELAS[0][0];
  return fmtHora(m);
};

const NAO_CONTA = new Set<string>(['cancelado', 'faltou', 'estornada']);

/* ============================================================
   Linha de agendamento (usada em Hoje e no detalhe do Mês)
   ============================================================ */
function LinhaAgendamento({
  a,
  assinaturas,
  formas,
  onStatus,
  onEditar,
}: {
  a: Agendamento;
  assinaturas: Assinatura[];
  formas: FormaPagamento[];
  onStatus: (a: Agendamento, s: StatusAgendamento) => void;
  onEditar: (a: Agendamento) => void;
}) {
  const meta = metaStatus(a.status);
  const cli = STATUS_CLIENTE[statusCliente(a, assinaturas)];
  const zap = whatsLink(a.whatsapp);
  const nomePag =
    NOME_PAG[a.pagamento] ??
    formas.find((f) => f.id === a.pagamento)?.nome ??
    a.pagamento;

  return (
    <div className="ag-linha">
      <div className="ag-linha__hora">
        <b>{hhmm(a.inicio)}</b>
        <small>{hhmm(a.fim)}</small>
      </div>

      <div className="ag-linha__corpo">
        <div className="ag-linha__topo">
          <b>{a.nome}</b>
          <span className={meta.cls} title={meta.label}>
            {meta.curto}
          </span>
          <span className={`cli-st ${cli.cls}`}>{cli.label}</span>
        </div>
        <div className="ag-linha__meta">
          <span>{a.servicoNome}</span>
          <span>{fmtBRL(a.preco)}</span>
          <span>{nomePag}</span>
          {zap && (
            <a href={zap} target="_blank" rel="noreferrer">
              WhatsApp
            </a>
          )}
        </div>
      </div>

      <div className="ag-linha__acoes">
        {a.status === 'pendente' && (
          <button
            className="btn btn--sm"
            onClick={() => onStatus(a, 'confirmado')}
            title="Confirmar agendamento"
          >
            <Check size={14} /> Confirmar
          </button>
        )}
        {a.status === 'confirmado' && (
          <button
            className="btn btn--sm"
            onClick={() => onStatus(a, 'finalizada')}
            title="Finalizar atendimento"
          >
            <CircleCheckBig size={14} /> Finalizar
          </button>
        )}

        <select
          className="ag-sel"
          value={a.status}
          onChange={(e) =>
            onStatus(a, e.target.value as StatusAgendamento)
          }
          aria-label={`Status de ${a.nome}`}
        >
          {STATUS_AGENDAMENTO.map((s) => (
            <option key={s.id} value={s.id}>
              {s.label}
            </option>
          ))}
        </select>

        <button
          className="cli-remove"
          onClick={() => onEditar(a)}
          title="Editar agendamento"
          aria-label={`Editar ${a.nome}`}
        >
          <Pencil size={14} />
        </button>
      </div>
    </div>
  );
}

/* ============================================================
   Formulário de agendamento (novo encaixe ou edição)
   ============================================================ */
type Payload = {
  nome: string;
  whatsapp: string;
  servicoId: string;
  servicoNome: string;
  preco: number;
  inicio: string;
  fim: string;
  pagamento: Agendamento['pagamento'];
  status: StatusAgendamento;
};

function FormAgendamento({
  servicos,
  ags,
  formas,
  assinaturas,
  inicial,
  onSalvar,
  onCancelar,
}: {
  servicos: Servico[];
  ags: Agendamento[];
  formas: FormaPagamento[];
  assinaturas: Assinatura[];
  inicial?: Agendamento;
  onSalvar: (p: Payload) => void;
  onCancelar: () => void;
}) {
  const ativos = servicos.filter((s) => s.ativo);
  const [nome, setNome] = useState(inicial?.nome ?? '');
  const [whats, setWhats] = useState(inicial?.whatsapp ?? '');
  const [servicoId, setServicoId] = useState(
    inicial?.servicoId ?? ativos[0]?.id ?? servicos[0]?.id ?? ''
  );
  const [data, setData] = useState(
    isoDia(inicial ? new Date(inicial.inicio) : new Date())
  );
  const [hora, setHora] = useState(
    inicial ? hhmm(inicial.inicio) : horaPadrao()
  );
  const [pag, setPag] = useState<string>(inicial?.pagamento ?? 'pix');
  const [status, setStatus] = useState<StatusAgendamento>(
    inicial?.status ?? 'pendente'
  );
  const [erro, setErro] = useState('');

  const servico = servicos.find((s) => s.id === servicoId);
  const dur = servico?.duracaoMin ?? 40;

  /* horários ocupados do dia selecionado */
  const ocupadas = useMemo(() => {
    const p = data.split('-').map(Number);
    if (p.length !== 3 || !p[0]) return [] as [number, number][];
    const ini = new Date(p[0], p[1] - 1, p[2]);
    const fim = new Date(p[0], p[1] - 1, p[2] + 1);
    return ags
      .filter(
        (a) =>
          a.status !== 'cancelado' &&
          a.id !== inicial?.id &&
          new Date(a.inicio) >= ini &&
          new Date(a.inicio) < fim
      )
      .map(
        (a) =>
          [new Date(a.inicio).getTime(), new Date(a.fim).getTime()] as [
            number,
            number
          ]
      );
  }, [data, ags, inicial]);

  const ocupadoEm = (h: string) => {
    const p = data.split('-').map(Number);
    if (p.length !== 3 || !p[0]) return false;
    const [hh, mm] = h.split(':').map(Number);
    const ini = new Date(p[0], p[1] - 1, p[2], hh, mm).getTime();
    const fim = ini + dur * 60000;
    return ocupadas.some(([ai, af]) => ini < af && fim > ai);
  };

  /* opções de horário: grade do salão + o horário atual (se fora da grade) */
  const opcoesHora = useMemo(() => {
    const set = new Set(GRADE);
    if (inicial) set.add(hhmm(inicial.inicio));
    return [...set].sort();
  }, [inicial]);

  const opcoesPag = useMemo(() => {
    const base = formas
      .filter((f) => f.ativo && PAG_IDS.includes(f.id))
      .map((f) => ({ id: f.id, nome: f.nome }));
    if (inicial && !base.some((b) => b.id === inicial.pagamento))
      base.unshift({
        id: inicial.pagamento,
        nome: NOME_PAG[inicial.pagamento] ?? inicial.pagamento,
      });
    if (!base.length) base.push({ id: 'pix', nome: 'Pix' });
    return base;
  }, [formas, inicial]);

  /* status do cliente (derivado) — aparece enquanto se preenche */
  const temDado =
    nome.trim().length > 2 || whats.replace(/\D/g, '').length >= 10;
  const stCli = STATUS_CLIENTE[
    statusCliente({ whatsapp: whats, nome }, assinaturas)
  ];

  const salvar = () => {
    if (!nome.trim()) return setErro('Informe o nome do cliente.');
    if (whats.replace(/\D/g, '').length < 10)
      return setErro('WhatsApp incompleto (DDD + número).');
    if (!servico) return setErro('Escolha o serviço.');
    const ini = new Date(`${data}T${hora}:00`);
    if (isNaN(ini.getTime())) return setErro('Data/hora inválidas.');
    const fim = new Date(ini.getTime() + dur * 60000);
    setErro('');
    onSalvar({
      nome: nome.trim(),
      whatsapp: whats.trim(),
      servicoId: servico.id,
      servicoNome: servico.nome,
      preco: servico.preco,
      inicio: ini.toISOString(),
      fim: fim.toISOString(),
      pagamento: pag as Agendamento['pagamento'],
      status,
    });
  };

  return (
    <div className="ag-form">
      <div className="ag-form__head">
        <b>
          <Clock size={16} />{' '}
          {inicial ? 'Editar agendamento' : 'Novo agendamento'}
        </b>
        <button
          className="cli-remove"
          onClick={onCancelar}
          aria-label="Fechar"
        >
          <X size={15} />
        </button>
      </div>

      <div className="field">
        <label>Nome do cliente *</label>
        <input
          value={nome}
          onChange={(e) => setNome(e.target.value)}
          placeholder="Nome completo"
        />
      </div>

      <div className="field">
        <label>WhatsApp *</label>
        <input
          value={whats}
          onChange={(e) => setWhats(e.target.value)}
          placeholder="(99) 99999-9999"
          inputMode="tel"
        />
        {temDado && (
          <div className="ag-st-cli">
            <span className="muted" style={{ fontSize: 12 }}>
              Status do cliente:
            </span>
            <span className={`cli-st ${stCli.cls}`}>{stCli.label}</span>
            <span className="muted" style={{ fontSize: 11 }}>
              automático
            </span>
          </div>
        )}
      </div>

      <div className="field">
        <label>Serviço *</label>
        <select
          value={servicoId}
          onChange={(e) => setServicoId(e.target.value)}
        >
          {servicos.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nome} — {s.duracaoMin}min — {fmtBRL(s.preco)}
              {s.ativo ? '' : ' (inativo)'}
            </option>
          ))}
        </select>
      </div>

      <div className="ag-grid2">
        <div className="field">
          <label>Data *</label>
          <input
            type="date"
            value={data}
            onChange={(e) => setData(e.target.value)}
          />
        </div>
        <div className="field">
          <label>Horário *</label>
          <select value={hora} onChange={(e) => setHora(e.target.value)}>
            {opcoesHora.map((h) => (
              <option key={h} value={h}>
                {h}
                {ocupadoEm(h) ? ' (ocupado)' : ''}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="ag-grid2">
        <div className="field">
          <label>Pagamento</label>
          <select value={pag} onChange={(e) => setPag(e.target.value)}>
            {opcoesPag.map((f) => (
              <option key={f.id} value={f.id}>
                {f.nome}
              </option>
            ))}
          </select>
        </div>
        <div className="field">
          <label>Status do agendamento</label>
          <select
            value={status}
            onChange={(e) =>
              setStatus(e.target.value as StatusAgendamento)
            }
          >
            {STATUS_AGENDAMENTO.map((s) => (
              <option key={s.id} value={s.id}>
                {s.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {erro && <p className="ag-erro">{erro}</p>}

      <div className="ag-form__acoes">
        <button className="btn btn--ghost" onClick={onCancelar}>
          Cancelar
        </button>
        <button className="btn" onClick={salvar}>
          <Check size={16} /> {inicial ? 'Salvar' : 'Agendar'}
        </button>
      </div>
    </div>
  );
}

/* ============================================================
   Página
   ============================================================ */
export default function AdminAgenda() {
  const [{ agendamentos, servicos, assinaturas, formasPagamento }, update] =
    useStore();

  const agora = useMemo(() => new Date(), []);
  const [aba, setAba] = useState<'hoje' | 'mes'>('hoje');
  const [mesSel, setMesSel] = useState({
    y: agora.getFullYear(),
    m: agora.getMonth(),
  });
  const [diaSel, setDiaSel] = useState(agora);
  const [form, setForm] = useState<{
    modo: 'novo' | 'editar';
    inicial?: Agendamento;
  } | null>(null);

  /* ---------- listas ---------- */
  const doDia = (d: Date) =>
    agendamentos
      .filter((a) => mesmoDia(new Date(a.inicio), d))
      .sort((x, y) => x.inicio.localeCompare(y.inicio));

  const resumo = (lista: Agendamento[]) => ({
    total: lista.length,
    receita: lista
      .filter((a) => !NAO_CONTA.has(a.status))
      .reduce((s, a) => s + a.preco, 0),
    confirmados: lista.filter((a) => a.status === 'confirmado').length,
    pendentes: lista.filter((a) => a.status === 'pendente').length,
    finalizados: lista.filter(
      (a) => a.status === 'finalizada' || a.status === 'editada'
    ).length,
  });

  const listaHoje = doDia(agora);
  const resHoje = resumo(listaHoje);

  /* ---------- mês ---------- */
  const porDiaMes = useMemo(() => {
    const map = new Map<number, Agendamento[]>();
    const ini = new Date(mesSel.y, mesSel.m, 1);
    const fim = new Date(mesSel.y, mesSel.m + 1, 1);
    for (const a of agendamentos) {
      const d = new Date(a.inicio);
      if (d >= ini && d < fim) {
        const k = d.getDate();
        const arr = map.get(k) ?? [];
        arr.push(a);
        map.set(k, arr);
      }
    }
    for (const arr of map.values())
      arr.sort((x, y) => x.inicio.localeCompare(y.inicio));
    return map;
  }, [agendamentos, mesSel]);

  const cells = useMemo(() => {
    const primeiro = primeiroDaSemana(mesSel.y, mesSel.m);
    const ultimo = new Date(mesSel.y, mesSel.m + 1, 0).getDate();
    const out: number[] = [];
    for (let i = 0; i < primeiro; i++) out.push(0);
    for (let d = 1; d <= ultimo; d++) out.push(d);
    while (out.length % 7 !== 0) out.push(0);
    return out;
  }, [mesSel]);

  const listaSel = doDia(diaSel);
  const resSel = resumo(listaSel);

  /* ---------- ações ---------- */
  const mudarMes = (delta: number) => {
    const d = new Date(mesSel.y, mesSel.m + delta, 1);
    setMesSel({ y: d.getFullYear(), m: d.getMonth() });
    setDiaSel(d);
  };

  const irParaHoje = () => {
    setMesSel({ y: agora.getFullYear(), m: agora.getMonth() });
    setDiaSel(agora);
    setAba('hoje');
  };

  const mudarStatus = (a: Agendamento, novo: StatusAgendamento) =>
    update((d) => ({
      ...d,
      agendamentos: d.agendamentos.map((x) =>
        x.id === a.id ? { ...x, status: novo } : x
      ),
    }));

  const salvarForm = (p: Payload) => {
    update((d) => {
      const orig = form?.inicial;
      if (!orig) {
        const novo: Agendamento = {
          id: uid(),
          criadoEm: new Date().toISOString(),
          ...p,
        };
        return { ...d, agendamentos: [...d.agendamentos, novo] };
      }
      // editar algo de uma Finalizada → "Editada após Finalizada"
      const statusFinal =
        orig.status === 'finalizada'
          ? p.status === 'finalizada'
            ? 'editada'
            : p.status
          : p.status;
      return {
        ...d,
        agendamentos: d.agendamentos.map((x) =>
          x.id === orig.id ? { ...x, ...p, status: statusFinal } : x
        ),
      };
    });
    if (p.status !== undefined) {
      const nova = new Date(p.inicio);
      setDiaSel(nova);
      setMesSel({ y: nova.getFullYear(), m: nova.getMonth() });
    }
    setForm(null);
  };

  /* ---------- legenda ---------- */
  const legenda = (
    <div className="ag-legenda">
      {STATUS_AGENDAMENTO.map((s) => (
        <span key={s.id} className="ag-legenda__i">
          <i style={{ background: s.cor }} /> {s.label}
        </span>
      ))}
      <span className="ag-legenda__sep" />
      <span className="ag-legenda__i">
        <i style={{ background: STATUS_CLIENTE.plano.cor }} /> Plano Ativo
      </span>
      <span className="ag-legenda__i">
        <i style={{ background: STATUS_CLIENTE.inadimplente.cor }} />{' '}
        Inadimplente
      </span>
      <span className="ag-legenda__i">
        <i style={{ background: STATUS_CLIENTE.normal.cor }} /> Normal
      </span>
    </div>
  );

  return (
    <AdminShell title="Agenda">
      {/* ---------- abas ---------- */}
      <div className="ag-tabs">
        <button
          className={aba === 'hoje' ? 'ag-tab is-on' : 'ag-tab'}
          onClick={() => setAba('hoje')}
        >
          <CalendarDays size={15} /> Hoje
        </button>
        <button
          className={aba === 'mes' ? 'ag-tab is-on' : 'ag-tab'}
          onClick={() => setAba('mes')}
        >
          <CalendarRange size={15} /> Mês
        </button>
        <button
          className="btn btn--sm ag-novo"
          onClick={() => setForm({ modo: 'novo' })}
        >
          <Plus size={15} /> Encaixe
        </button>
      </div>

      {/* ================= HOJE ================= */}
      {aba === 'hoje' && (
        <>
          <div className="ag-cab">
            <div>
              <b className="ag-cab__data">{dataLonga(agora)}</b>
              <div className="muted" style={{ fontSize: 12 }}>
                {resHoje.total} agendamento(s) ·{' '}
                {resHoje.confirmados} confirmado(s) ·{' '}
                {resHoje.pendentes} aguardando · {resHoje.finalizados}{' '}
                finalizado(s)
              </div>
            </div>
            <div className="ag-resumo">
              <span className="ag-pill">
                <Clock size={13} /> {resHoje.total} no dia
              </span>
              <span className="ag-pill ag-pill--dinheiro">
                <Wallet size={13} /> {fmtBRL(resHoje.receita)}
              </span>
            </div>
          </div>

          {listaHoje.length === 0 ? (
            <div className="card dash-empty">
              Nenhum agendamento hoje.{' '}
              <button
                className="btn btn--sm"
                style={{ marginLeft: 8 }}
                onClick={() => setForm({ modo: 'novo' })}
              >
                <Plus size={14} /> Fazer encaixe
              </button>
            </div>
          ) : (
            <div className="ag-lista">
              {listaHoje.map((a) => (
                <LinhaAgendamento
                  key={a.id}
                  a={a}
                  assinaturas={assinaturas}
                  formas={formasPagamento}
                  onStatus={mudarStatus}
                  onEditar={(x) => setForm({ modo: 'editar', inicial: x })}
                />
              ))}
            </div>
          )}

          {legenda}
        </>
      )}

      {/* ================= MÊS ================= */}
      {aba === 'mes' && (
        <>
          <div className="ag-cab">
            <div className="ag-mes-nav">
              <button
                className="cli-remove"
                onClick={() => mudarMes(-1)}
                aria-label="Mês anterior"
              >
                <ChevronLeft size={16} />
              </button>
              <b>
                {MESES[mesSel.m]} {mesSel.y}
              </b>
              <button
                className="cli-remove"
                onClick={() => mudarMes(1)}
                aria-label="Próximo mês"
              >
                <ChevronRight size={16} />
              </button>
            </div>
            <button className="btn btn--ghost btn--sm" onClick={irParaHoje}>
              <CalendarDays size={14} /> Hoje
            </button>
          </div>

          <div className="ag-cal">
            {SEMANA.map((s, i) => (
              <div key={`h${i}`} className="ag-cal__head">
                {s}
              </div>
            ))}
            {cells.map((d, i) => {
              if (d === 0)
                return <div key={`v${i}`} className="ag-cal__vazio" />;
              const data = new Date(mesSel.y, mesSel.m, d);
              const lista = porDiaMes.get(d) ?? [];
              const fechado = !diaAberto(data);
              const ehHoje = mesmoDia(data, agora);
              const sel = mesmoDia(data, diaSel);
              return (
                <button
                  key={d}
                  type="button"
                  className={
                    'ag-dia' +
                    (fechado ? ' ag-dia--fechado' : '') +
                    (ehHoje ? ' ag-dia--hoje' : '') +
                    (sel ? ' ag-dia--sel' : '')
                  }
                  onClick={() => setDiaSel(data)}
                  aria-label={`${d} — ${lista.length} agendamento(s)`}
                >
                  <span className="ag-dia__topo">
                    <span className="ag-dia__n">{d}</span>
                    {lista.length > 0 && (
                      <span className="ag-dia__qtd">{lista.length}</span>
                    )}
                  </span>
                  <span className="ag-dia__hs">
                    {lista.slice(0, 4).map((a) => (
                      <span
                        key={a.id}
                        className="ag-chip"
                        style={{
                          color: metaStatus(a.status).cor,
                          borderColor: metaStatus(a.status).cor,
                        }}
                      >
                        {hhmm(a.inicio)}
                      </span>
                    ))}
                    {lista.length > 4 && (
                      <span className="ag-chip ag-chip--mais">
                        +{lista.length - 4}
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          {legenda}

          {/* ---- detalhe do dia selecionado ---- */}
          <h2 className="section-title">
            <CalendarDays size={15} /> {dataLonga(diaSel)}
            <span className="badge">{listaSel.length}</span>
            <span className="muted" style={{ fontSize: 12, fontWeight: 400 }}>
              {resSel.total > 0
                ? `${fmtBRL(resSel.receita)} previsto`
                : ''}
            </span>
          </h2>

          {listaSel.length === 0 ? (
            <div className="card dash-empty">
              Sem agendamentos neste dia.{' '}
              <button
                className="btn btn--sm"
                style={{ marginLeft: 8 }}
                onClick={() => setForm({ modo: 'novo' })}
              >
                <Plus size={14} /> Fazer encaixe
              </button>
            </div>
          ) : (
            <div className="ag-lista">
              {listaSel.map((a) => (
                <LinhaAgendamento
                  key={a.id}
                  a={a}
                  assinaturas={assinaturas}
                  formas={formasPagamento}
                  onStatus={mudarStatus}
                  onEditar={(x) => setForm({ modo: 'editar', inicial: x })}
                />
              ))}
            </div>
          )}
        </>
      )}

      {/* ================= FORMULÁRIO ================= */}
      {form && (
        <div
          className="ag-overlay"
          role="dialog"
          aria-modal="true"
          onClick={(e) => {
            if (e.target === e.currentTarget) setForm(null);
          }}
        >
          <FormAgendamento
            servicos={servicos}
            ags={agendamentos}
            formas={formasPagamento}
            assinaturas={assinaturas}
            inicial={form.inicial}
            onSalvar={salvarForm}
            onCancelar={() => setForm(null)}
          />
        </div>
      )}
    </AdminShell>
  );
}
