import { useMemo, useState, type ReactNode } from 'react';
import {
  Sun,
  CloudSun,
  Moon,
  Users,
  Sparkles,
  TrendingUp,
  CalendarDays,
  Coins,
  Star,
  Cake,
  Trophy,
  UserX,
  PartyPopper,
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  BarChart,
  Bar,
  AreaChart,
  Area,
} from 'recharts';
import { AdminShell } from './AdminShell';
import {
  useStore,
  fmtBRL,
  metaStatus,
  type Agendamento,
  type Assinatura,
} from '../../lib/store';

/* ============================================================
   Dashboard completo do painel (visual CRM — preto/branco Texas)
   1. Saudação (bom dia/boa tarde/boa noite)
   2. KPIs: faturamento/agendamentos do mês + base de clientes (CSV real)
   3. Gráficos: novos×retornos por mês · recência · dia da semana · 14 dias
   4. Hoje: agendamentos do dia + faturamento do dia
   5. Receita: este mês / mês passado / todo o período / personalizado
   6. Clientes no período (CSV): novos × recorrentes
   7. Planos: novos / vencendo / renovados
   8. Aniversariantes · Top 5 · ausentes 30+ (CSV)
   ============================================================ */

type PeriodoId = 'mes' | 'passado' | 'todos' | 'custom';

const OPCOES: { id: PeriodoId; label: string }[] = [
  { id: 'mes', label: 'Este mês' },
  { id: 'passado', label: 'Mês passado' },
  { id: 'todos', label: 'Todo o período' },
  { id: 'custom', label: 'Personalizado…' },
];

/* ---------- datas ---------- */
const dia0 = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());
const fimDia = (d: Date) =>
  new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999);

/** 'YYYY-MM-DD' → Date local (evita o deslocamento do parse UTC) */
const dataISO = (iso: string) => new Date(`${iso}T00:00:00`);

/** 'YYYY-MM-DD' → 'dd/mm/aaaa' */
const fmtData = (iso: string) => {
  if (!iso) return '—';
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
};

/** Date → 'YYYY-MM-DD' local */
const isoLocal = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(
    d.getDate()
  ).padStart(2, '0')}`;

function periodoRange(p: PeriodoId, de: string, ate: string) {
  const hoje = new Date();
  if (p === 'passado') {
    return {
      ini: new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1),
      fim: new Date(hoje.getFullYear(), hoje.getMonth(), 0, 23, 59, 59, 999),
    };
  }
  if (p === 'custom') {
    return {
      ini: de ? dataISO(de) : dia0(hoje),
      fim: ate ? fimDia(dataISO(ate)) : fimDia(hoje),
    };
  }
  if (p === 'mes') {
    return { ini: new Date(hoje.getFullYear(), hoje.getMonth(), 1), fim: fimDia(hoje) };
  }
  return { ini: new Date(2000, 0, 1), fim: fimDia(hoje) };
}

/** Identidade do cliente nos AGENDAMENTOS: WhatsApp ou nome */
const chaveCliente = (a: { whatsapp?: string; nome: string }) =>
  (a.whatsapp ?? '').replace(/\D/g, '') || a.nome.trim().toLowerCase();

const emPeriodo = (iso: string, ini: Date, fim: Date) => {
  const t = new Date(iso).getTime();
  return t >= ini.getTime() && t <= fim.getTime();
};

const ehReceita = (s: Agendamento['status']) =>
  s === 'confirmado' || s === 'finalizada';

const hhmm = (iso: string) =>
  new Date(iso).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

const ddmmyyyy = (t: number) => new Date(t).toLocaleDateString('pt-BR');

const diasAte = (t: number) =>
  Math.max(0, Math.ceil((t - Date.now()) / 86_400_000));

/* ---------- estilo dos tooltips ---------- */
const TT = {
  contentStyle: {
    background: '#141414',
    border: '1px solid #2a2a2a',
    borderRadius: 10,
    fontSize: 12,
    color: '#f5f5f5',
    boxShadow: '0 8px 24px rgba(0,0,0,.5)',
  },
  labelStyle: { color: '#a3a3a3', fontSize: 11 },
  itemStyle: { color: '#f5f5f5' },
};
const TT_CURSOR = { ...TT, cursor: { stroke: '#525252', strokeDasharray: '3 3' } };

const EIXO = {
  stroke: '#525252',
  fontSize: 11,
  tickLine: false as const,
  axisLine: false as const,
};

/* ---------------- blocos pequenos ---------------- */

function Stat({ k, v, h }: { k: string; v: ReactNode; h?: ReactNode }) {
  return (
    <div className="card" style={{ padding: 14 }}>
      <div className="dash-stat__k">{k}</div>
      <div className="dash-stat__v">{v}</div>
      {h && <div className="dash-stat__h">{h}</div>}
    </div>
  );
}

function SeletorPeriodo({
  valor,
  onChange,
  de,
  ate,
  setDe,
  setAte,
}: {
  valor: PeriodoId;
  onChange: (p: PeriodoId) => void;
  de: string;
  ate: string;
  setDe: (v: string) => void;
  setAte: (v: string) => void;
}) {
  return (
    <>
      <div className="field" style={{ marginBottom: valor === 'custom' ? 8 : 14 }}>
        <label>Período</label>
        <select value={valor} onChange={(e) => onChange(e.target.value as PeriodoId)}>
          {OPCOES.map((o) => (
            <option key={o.id} value={o.id}>
              {o.label}
            </option>
          ))}
        </select>
      </div>
      {valor === 'custom' && (
        <div className="dash-periodo">
          <div className="field">
            <label>De</label>
            <input
              type="date"
              value={de}
              max={ate || undefined}
              onChange={(e) => setDe(e.target.value)}
            />
          </div>
          <div className="field">
            <label>Até</label>
            <input
              type="date"
              value={ate}
              min={de || undefined}
              onChange={(e) => setAte(e.target.value)}
            />
          </div>
        </div>
      )}
    </>
  );
}

function Legenda({ itens }: { itens: { cor: string; texto: string }[] }) {
  return (
    <div className="dash-legend">
      {itens.map((i) => (
        <span key={i.texto}>
          <i style={{ background: i.cor }} />
          {i.texto}
        </span>
      ))}
    </div>
  );
}

/* ---------------- página ---------------- */

export default function AdminDashboard() {
  const [{ agendamentos, assinaturas, clientes }] = useStore();

  // períodos independentes: receita e clientes
  const [perRec, setPerRec] = useState<PeriodoId>('mes');
  const [deRec, setDeRec] = useState('');
  const [ateRec, setAteRec] = useState('');
  const [perCli, setPerCli] = useState<PeriodoId>('mes');
  const [deCli, setDeCli] = useState('');
  const [ateCli, setAteCli] = useState('');

  const agora = Date.now();
  const hoje = new Date();

  /* ---------- 1. Saudação ---------- */
  const h = hoje.getHours();
  const saudacao =
    h >= 5 && h < 12 ? 'Bom dia' : h >= 12 && h < 18 ? 'Boa tarde' : 'Boa noite';
  const icone =
    h >= 5 && h < 12 ? Sun : h >= 12 && h < 18 ? CloudSun : Moon;
  const IcoSaudacao = icone;
  const dataExtenso = hoje.toLocaleDateString('pt-BR', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
    year: 'numeric',
  });

  /* ---------- 2a. KPIs do mês corrente ---------- */
  const mesInfo = useMemo(() => {
    const ini = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const fim = fimDia(hoje);
    const noMes = agendamentos.filter(
      (a) => emPeriodo(a.inicio, ini, fim) && a.status !== 'cancelado'
    );
    const fatAg = noMes
      .filter((a) => ehReceita(a.status))
      .reduce((s, a) => s + a.preco, 0);
    const ass = assinaturas.filter(
      (a) => a.status === 'confirmado' && emPeriodo(a.criadoEm, ini, fim)
    );
    return {
      receita: fatAg + ass.reduce((s, a) => s + a.valor, 0),
      qtdAg: noMes.length,
      qtdAss: ass.length,
      pendentes: noMes.filter((a) => a.status === 'pendente').length,
      faltas: noMes.filter((a) => a.status === 'faltou').length,
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agendamentos, assinaturas]);

  /* ---------- 2b. Novos no mês (base CSV) ---------- */
  const novosMes = useMemo(() => {
    const ini = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    const fim = fimDia(hoje);
    const iniAnt = new Date(hoje.getFullYear(), hoje.getMonth() - 1, 1);
    const fimAnt = new Date(hoje.getFullYear(), hoje.getMonth(), 0, 23, 59, 59, 999);
    const cnt = (i: Date, f: Date) =>
      clientes.filter((c) => {
        const t = dataISO(c.cadastro).getTime();
        return t >= i.getTime() && t <= f.getTime();
      }).length;
    const atual = cnt(ini, fim);
    const anterior = cnt(iniAnt, fimAnt);
    const pct =
      anterior > 0
        ? Math.round(((atual - anterior) / anterior) * 100)
        : atual > 0
          ? 100
          : 0;
    return {
      atual,
      pct,
      rotuloMes: ini.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
      rotuloAnt: iniAnt.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientes]);

  /* ---------- 3a. Série mensal: novos × retornos (CSV) ---------- */
  const serieMensal = useMemo(() => {
    if (!clientes.length) return [];
    const primeiro = clientes
      .map((c) => dataISO(c.cadastro))
      .sort((a, b) => a.getTime() - b.getTime())[0];
    const out: { mes: string; novos: number; retornos: number }[] = [];
    const cur = new Date(primeiro.getFullYear(), primeiro.getMonth(), 1);
    const fim = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
    while (cur <= fim) {
      const mesIni = new Date(cur);
      const mesFim = new Date(cur.getFullYear(), cur.getMonth() + 1, 0, 23, 59, 59, 999);
      const novos = clientes.filter((c) => {
        const t = dataISO(c.cadastro).getTime();
        return t >= mesIni.getTime() && t <= mesFim.getTime();
      }).length;
      const retornos = clientes.filter((c) => {
        const cad = dataISO(c.cadastro).getTime();
        const ult = dataISO(c.ultimaAtiv).getTime();
        return cad < mesIni.getTime() && ult >= mesIni.getTime() && ult <= mesFim.getTime();
      }).length;
      out.push({
        mes: cur.toLocaleDateString('pt-BR', { month: 'short' }).replace('.', ''),
        novos,
        retornos,
      });
      cur.setMonth(cur.getMonth() + 1);
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientes]);

  /* ---------- 3b. Recência (CSV) ---------- */
  const recencia = useMemo(() => {
    const faixas = [
      { nome: 'Até 30 dias', cor: '#f5f5f5', valor: 0 },
      { nome: '31–90 dias', cor: '#a3a3a3', valor: 0 },
      { nome: '90+ dias', cor: '#525252', valor: 0 },
    ];
    const hojeT = dia0(hoje).getTime();
    for (const c of clientes) {
      const dias = Math.floor((hojeT - dataISO(c.ultimaAtiv).getTime()) / 86_400_000);
      if (dias <= 30) faixas[0].valor++;
      else if (dias <= 90) faixas[1].valor++;
      else faixas[2].valor++;
    }
    return faixas;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientes]);

  /* ---------- 3c. Agendamentos por dia da semana ---------- */
  const porDia = useMemo(() => {
    const nomes = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];
    const cont = [0, 0, 0, 0, 0, 0, 0];
    for (const a of agendamentos) {
      if (a.status === 'cancelado') continue;
      cont[new Date(a.inicio).getDay()]++;
    }
    // fecha domingo (salão fechado) e mostra Seg..Sáb
    return [1, 2, 3, 4, 5, 6].map((i) => ({ dia: nomes[i], qtd: cont[i] }));
  }, [agendamentos]);

  /* ---------- 3d. Atividade — últimos 14 dias (CSV) ---------- */
  const ativ14 = useMemo(() => {
    const out: { dia: string; qtd: number }[] = [];
    for (let i = 13; i >= 0; i--) {
      const d = new Date(hoje);
      d.setDate(d.getDate() - i);
      const iso = isoLocal(d);
      out.push({
        dia: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`,
        qtd: clientes.filter((c) => c.ultimaAtiv === iso).length,
      });
    }
    return out;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [clientes]);

  /* ---------- 4. Hoje ---------- */
  const hojeInfo = useMemo(() => {
    const ini = dia0(new Date());
    const fim = fimDia(new Date());
    const doDia = agendamentos
      .filter((a) => emPeriodo(a.inicio, ini, fim) && a.status !== 'cancelado')
      .sort((a, b) => a.inicio.localeCompare(b.inicio));
    const fatAg = doDia
      .filter((a) => ehReceita(a.status))
      .reduce((s, a) => s + a.preco, 0);
    const fatPlanos = assinaturas
      .filter((a) => a.status === 'confirmado' && emPeriodo(a.criadoEm, ini, fim))
      .reduce((s, a) => s + a.valor, 0);
    return {
      doDia,
      fatAg,
      fatPlanos,
      total: fatAg + fatPlanos,
      pendentes: doDia.filter((a) => a.status === 'pendente').length,
    };
  }, [agendamentos, assinaturas]);

  /* ---------- 5. Receita no período ---------- */
  const receita = useMemo(() => {
    const { ini, fim } = periodoRange(perRec, deRec, ateRec);
    const noPeriodo = agendamentos.filter(
      (a) => emPeriodo(a.inicio, ini, fim) && a.status !== 'cancelado'
    );
    const fatAg = noPeriodo
      .filter((a) => ehReceita(a.status))
      .reduce((s, a) => s + a.preco, 0);
    const ass = assinaturas.filter(
      (a) => a.status === 'confirmado' && emPeriodo(a.criadoEm, ini, fim)
    );
    const fatAss = ass.reduce((s, a) => s + a.valor, 0);
    return {
      total: fatAg + fatAss,
      fatAg,
      fatAss,
      qtdAg: noPeriodo.length,
      qtdAss: ass.length,
      pendentes: noPeriodo.filter((a) => a.status === 'pendente').length,
      faltas: noPeriodo.filter((a) => a.status === 'faltou').length,
    };
  }, [agendamentos, assinaturas, perRec, deRec, ateRec]);

  /* ---------- 6. Clientes no período (CSV real) ----------
     novos       = cadastro cai dentro do período
     recorrentes = já vinha antes e teve atividade dentro do período
     "todo período": novos = só cadastro (nunca voltou) × recorrentes = voltou
  */
  const clientesPeriodo = useMemo(() => {
    const { ini, fim } = periodoRange(perCli, deCli, ateCli);
    const todo = perCli === 'todos';
    const iniT = ini.getTime();
    const fimT = fim.getTime();

    const novos = clientes
      .filter((c) => {
        const cad = dataISO(c.cadastro).getTime();
        if (todo) return dataISO(c.ultimaAtiv).getTime() <= cad; // nunca voltou
        return cad >= iniT && cad <= fimT;
      })
      .sort((a, b) => b.cadastro.localeCompare(a.cadastro));

    const recorrentes = clientes
      .filter((c) => {
        const cad = dataISO(c.cadastro).getTime();
        const ult = dataISO(c.ultimaAtiv).getTime();
        if (todo) return ult > cad; // voltou alguma vez
        return cad < iniT && ult >= iniT && ult <= fimT;
      })
      .sort((a, b) => b.ultimaAtiv.localeCompare(a.ultimaAtiv));

    return { novos, recorrentes, todo };
  }, [clientes, perCli, deCli, ateCli]);

  const donutClientes = [
    { nome: 'Novos', valor: clientesPeriodo.novos.length, cor: '#f5f5f5' },
    { nome: 'Recorrentes', valor: clientesPeriodo.recorrentes.length, cor: '#a3a3a3' },
  ];

  /* ---------- 7. Planos: novos / vencendo / renovados ---------- */
  const planosInfo = useMemo(() => {
    const conf = assinaturas.filter((a) => a.status === 'confirmado');
    const chaveDe = (a: Assinatura) => chaveCliente(a);
    const tDe = (a: Assinatura) => new Date(a.criadoEm).getTime();

    const venceEm = (a: Assinatura) => {
      const d = new Date(a.criadoEm);
      d.setMonth(d.getMonth() + 1);
      return d.getTime();
    };

    const primeiraAss = new Map<string, number>();
    for (const a of conf) {
      const k = chaveDe(a);
      const t = tDe(a);
      const cur = primeiraAss.get(k);
      if (cur === undefined || t < cur) primeiraAss.set(k, t);
    }

    const novos = conf.filter((a) => primeiraAss.get(chaveDe(a)) === tDe(a));
    const renovados = conf.filter((a) => primeiraAss.get(chaveDe(a)) !== tDe(a));
    const vencendo = conf
      .map((a) => ({ a, vence: venceEm(a) }))
      .filter((x) => x.vence >= agora && x.vence <= agora + 7 * 86_400_000)
      .sort((x, y) => x.vence - y.vence);

    const ordenar = (xs: Assinatura[]) => [...xs].sort((a, b) => tDe(b) - tDe(a));

    return {
      novos: ordenar(novos),
      renovados: ordenar(renovados),
      vencendo,
      ativos: conf.length,
    };
  }, [assinaturas, agora]);

  /* ---------- 8a. Aniversariantes do dia (da agenda) ---------- */
  const aniversariantes = useMemo(() => {
    const m = new Map<string, { nome: string; ano: number }>();
    for (const a of agendamentos) {
      if (!a.aniversario) continue;
      const [ano, mes, dia] = a.aniversario.split('-').map(Number);
      if (mes !== hoje.getMonth() + 1 || dia !== hoje.getDate()) continue;
      const k = chaveCliente(a);
      if (!m.has(k)) m.set(k, { nome: a.nome, ano });
    }
    return [...m.values()].sort((a, b) => a.nome.localeCompare(b.nome));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [agendamentos]);

  /* ---------- 8b. Top 5 clientes (por visitas na agenda) ---------- */
  const top5 = useMemo(() => {
    const m = new Map<string, { nome: string; visitas: number; gasto: number }>();
    for (const a of agendamentos) {
      if (a.status === 'cancelado') continue;
      const k = chaveCliente(a);
      let c = m.get(k);
      if (!c) {
        c = { nome: a.nome, visitas: 0, gasto: 0 };
        m.set(k, c);
      }
      c.visitas++;
      c.gasto += a.preco;
    }
    return [...m.values()]
      .sort((a, b) => b.visitas - a.visitas || b.gasto - a.gasto)
      .slice(0, 5);
  }, [agendamentos]);

  /* ---------- 8c. Ausentes 30+ (CSV real, esconde quem tem futuro) ---------- */
  const ausentes = useMemo(() => {
    const futuros = new Set(
      agendamentos
        .filter((a) => a.status !== 'cancelado' && new Date(a.inicio).getTime() > agora)
        .map((a) => a.whatsapp.replace(/\D/g, ''))
    );
    return clientes
      .map((c) => ({
        ...c,
        dias: Math.floor(
          (agora - dataISO(c.ultimaAtiv).getTime()) / 86_400_000
        ),
      }))
      .filter((c) => c.dias >= 30 && !futuros.has(c.telefone.replace(/\D/g, '')))
      .sort((a, b) => b.dias - a.dias);
  }, [clientes, agendamentos, agora]);

  /* ---------------- render ---------------- */

  return (
    <AdminShell title="Dashboard">
      {/* ---- 1. Saudação ---- */}
      <div className="card dash-greet">
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <IcoSaudacao size={32} strokeWidth={1.6} />
        </div>
        <h2>{saudacao}!</h2>
        <p className="muted" style={{ margin: '6px 0 0', fontSize: 13 }}>
          {dataExtenso}
        </p>
        <p className="muted" style={{ margin: '4px 0 0', fontSize: 12 }}>
          Este é o resumo da Texas Barbearia.
        </p>
      </div>

      {/* ---- 2. KPIs ---- */}
      <div className="kpi-row" style={{ marginTop: 14 }}>
        <div className="kpi kpi--light">
          <div className="kpi__k">Faturamento do mês</div>
          <div className="kpi__v">{fmtBRL(mesInfo.receita)}</div>
          <div className="kpi__h">
            {mesInfo.qtdAg} agendamento(s) · {mesInfo.qtdAss} plano(s) no mês
          </div>
        </div>
        <div className="kpi kpi--dark">
          <div className="kpi__k">Agendamentos do mês</div>
          <div className="kpi__v">{mesInfo.qtdAg}</div>
          <div className="kpi__h">
            {mesInfo.pendentes} pendente(s) · {mesInfo.faltas} falta(s)
          </div>
        </div>
        <div className="kpi-side">
          <div className="kpi-mini">
            <div className="kpi-mini__ico">
              <Users size={18} />
            </div>
            <div className="kpi-mini__body">
              <div className="kpi-mini__t">Clientes ativos</div>
              <div className="kpi-mini__v">{clientes.length}</div>
            </div>
            <span
              className={`kpi-mini__b ${novosMes.atual > 0 ? 'up' : ''}`}
            >
              +{novosMes.atual} em {novosMes.rotuloMes}
            </span>
          </div>
          <div className="kpi-mini">
            <div className="kpi-mini__ico">
              <Sparkles size={18} />
            </div>
            <div className="kpi-mini__body">
              <div className="kpi-mini__t">Novos no mês</div>
              <div className="kpi-mini__v">{novosMes.atual}</div>
            </div>
            <span
              className={`kpi-mini__b ${novosMes.pct >= 0 ? 'up' : 'down'}`}
            >
              {novosMes.pct >= 0 ? '+' : ''}
              {novosMes.pct}% vs {novosMes.rotuloAnt}
            </span>
          </div>
        </div>
      </div>

      {/* ---- 3. Gráficos ---- */}
      <h2 className="section-title">
        <TrendingUp size={15} /> Visão geral
      </h2>
      <div className="dash-charts">
        <div className="card dash-chart-card">
          <h3>Novos clientes × retornos por mês</h3>
          <div className="sub">
            Base real: {clientes.length} clientes · cadastro e última atividade
          </div>
          <ResponsiveContainer width="100%" height={240}>
            <LineChart data={serieMensal} margin={{ top: 8, right: 8, left: -18, bottom: 0 }}>
              <CartesianGrid stroke="#2a2a2a" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="mes" {...EIXO} />
              <YAxis {...EIXO} width={44} allowDecimals={false} />
              <Tooltip {...TT_CURSOR} />
              <Line
                type="monotone"
                dataKey="novos"
                name="Novos"
                stroke="#f5f5f5"
                strokeWidth={2.5}
                dot={{ r: 3, fill: '#f5f5f5', strokeWidth: 0 }}
              />
              <Line
                type="monotone"
                dataKey="retornos"
                name="Retornos"
                stroke="#a3a3a3"
                strokeWidth={2}
                strokeDasharray="5 4"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
          <Legenda
            itens={[
              { cor: '#f5f5f5', texto: 'Novos (cadastro)' },
              { cor: '#a3a3a3', texto: 'Retornos (atividade)' },
            ]}
          />
        </div>

        <div className="card dash-chart-card">
          <h3>Clientes por recência</h3>
          <div className="sub">Tempo desde a última atividade</div>
          <div className="donut-wrap">
            <ResponsiveContainer width="100%" height={210}>
              <PieChart>
                <Pie
                  data={recencia}
                  dataKey="valor"
                  nameKey="nome"
                  innerRadius={58}
                  outerRadius={88}
                  paddingAngle={3}
                  stroke="none"
                >
                  {recencia.map((e) => (
                    <Cell key={e.nome} fill={e.cor} />
                  ))}
                </Pie>
                <Tooltip {...TT} />
              </PieChart>
            </ResponsiveContainer>
            <div className="donut-center">
              <div>
                <b>{clientes.length}</b>
                <small>clientes</small>
              </div>
            </div>
          </div>
          <Legenda
            itens={recencia.map((r) => ({
              cor: r.cor,
              texto: `${r.nome} · ${r.valor}`,
            }))}
          />
        </div>
      </div>

      <div className="dash-charts" style={{ marginTop: 12 }}>
        <div className="card dash-chart-card">
          <h3>Agendamentos por dia da semana</h3>
          <div className="sub">Histórico da agenda (sem cancelados)</div>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={porDia} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
              <CartesianGrid stroke="#2a2a2a" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="dia" {...EIXO} />
              <YAxis {...EIXO} width={44} allowDecimals={false} />
              <Tooltip {...TT_CURSOR} />
              <Bar dataKey="qtd" name="Agendamentos" fill="#e5e5e5" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="card dash-chart-card">
          <h3>Atividade — 14 dias</h3>
          <div className="sub">Clientes com movimento por dia</div>
          <ResponsiveContainer width="100%" height={210}>
            <AreaChart data={ativ14} margin={{ top: 8, right: 8, left: -22, bottom: 0 }}>
              <defs>
                <linearGradient id="gAtiv" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#f5f5f5" stopOpacity={0.32} />
                  <stop offset="100%" stopColor="#f5f5f5" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke="#2a2a2a" strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="dia" {...EIXO} interval={3} />
              <YAxis {...EIXO} width={44} allowDecimals={false} />
              <Tooltip {...TT_CURSOR} />
              <Area
                type="monotone"
                dataKey="qtd"
                name="Clientes"
                stroke="#f5f5f5"
                strokeWidth={2}
                fill="url(#gAtiv)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* ---- 4. Hoje ---- */}
      <h2 className="section-title">
        <CalendarDays size={15} /> Hoje
      </h2>
      <div className="dash-grid">
        <Stat
          k="Agendamentos do dia"
          v={hojeInfo.doDia.length}
          h={
            hojeInfo.pendentes > 0
              ? `${hojeInfo.pendentes} pendente(s) de confirmação`
              : 'tudo confirmado'
          }
        />
        <Stat
          k="Faturamento do dia"
          v={fmtBRL(hojeInfo.total)}
          h={
            hojeInfo.fatPlanos > 0
              ? `serviços ${fmtBRL(hojeInfo.fatAg)} · planos ${fmtBRL(hojeInfo.fatPlanos)}`
              : 'serviços do dia'
          }
        />
      </div>

      <div className="card mt" style={{ paddingTop: 6, paddingBottom: 6 }}>
        {hojeInfo.doDia.length === 0 ? (
          <div className="dash-empty">
            Nenhum agendamento para hoje.
          </div>
        ) : (
          hojeInfo.doDia.slice(0, 8).map((a) => (
            <div className="dash-row" key={a.id}>
              <span className="dash-row__t">{hhmm(a.inicio)}</span>
              <span className="dash-row__main">
                <b>{a.nome}</b>
                <span className="muted" style={{ fontSize: 12 }}>
                  {a.servicoNome} · {fmtBRL(a.preco)}
                </span>
              </span>
              <span className={metaStatus(a.status).cls}>
                {metaStatus(a.status).label}
              </span>
            </div>
          ))
        )}
        {hojeInfo.doDia.length > 8 && (
          <a className="info-row__v" href="/admin/agenda" style={{ fontSize: 13 }}>
            Ver todos na agenda →
          </a>
        )}
      </div>

      {/* ---- 5. Receita ---- */}
      <h2 className="section-title">
        <Coins size={15} /> Receita
      </h2>
      <SeletorPeriodo
        valor={perRec}
        onChange={setPerRec}
        de={deRec}
        ate={ateRec}
        setDe={setDeRec}
        setAte={setAteRec}
      />
      <div className="card" style={{ padding: 18 }}>
        <div className="dash-stat__k">Receita no período</div>
        <div className="dash-stat__v" style={{ fontSize: 34 }}>
          {fmtBRL(receita.total)}
        </div>
        <div className="dash-stat__h">
          {receita.qtdAg} agendamento(s) · {receita.qtdAss} assinatura(s) confirmada(s)
        </div>
        <div className="dash-stat__h" style={{ marginTop: 6 }}>
          serviços {fmtBRL(receita.fatAg)} + planos {fmtBRL(receita.fatAss)}
          {receita.pendentes > 0 && ` · ${receita.pendentes} pendente(s)`}
          {receita.faltas > 0 && ` · ${receita.faltas} falta(s)`}
        </div>
      </div>

      {/* ---- 6. Clientes no período (CSV) ---- */}
      <h2 className="section-title">
        <Users size={15} /> Clientes no período
      </h2>
      <SeletorPeriodo
        valor={perCli}
        onChange={setPerCli}
        de={deCli}
        ate={ateCli}
        setDe={setDeCli}
        setAte={setAteCli}
      />
      <div className="dash-charts">
        <div>
          <div className="dash-grid">
            <Stat
              k="Novos"
              v={clientesPeriodo.novos.length}
              h={
                clientesPeriodo.todo
                  ? 'nunca voltaram'
                  : 'cadastro no período'
              }
            />
            <Stat
              k="Recorrentes"
              v={clientesPeriodo.recorrentes.length}
              h={
                clientesPeriodo.todo
                  ? 'voltaram alguma vez'
                  : 'atividade no período'
              }
            />
          </div>
          <div className="card mt" style={{ paddingTop: 6, paddingBottom: 6 }}>
            {clientesPeriodo.novos.length + clientesPeriodo.recorrentes.length === 0 ? (
              <div className="dash-empty">Nenhum cliente no período selecionado.</div>
            ) : (
              <>
                {clientesPeriodo.novos.slice(0, 5).map((c) => (
                  <div className="dash-row" key={`n-${c.id}`}>
                    <span className="dash-row__main">
                      <b>{c.nome}</b>
                      <span className="muted" style={{ fontSize: 12 }}>
                        cadastro {fmtData(c.cadastro)} · {c.telefone}
                      </span>
                    </span>
                    <span className="badge badge--ok">novo</span>
                  </div>
                ))}
                {clientesPeriodo.recorrentes.slice(0, 5).map((c) => (
                  <div className="dash-row" key={`r-${c.id}`}>
                    <span className="dash-row__main">
                      <b>{c.nome}</b>
                      <span className="muted" style={{ fontSize: 12 }}>
                        atividade {fmtData(c.ultimaAtiv)} · {c.telefone}
                      </span>
                    </span>
                    <span className="badge">recorrente</span>
                  </div>
                ))}
                {clientesPeriodo.novos.length + clientesPeriodo.recorrentes.length > 10 && (
                  <div className="dash-empty">
                    … e mais{' '}
                    {clientesPeriodo.novos.length + clientesPeriodo.recorrentes.length - 10}{' '}
                    cliente(s)
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <div className="card dash-chart-card">
          <h3>Novos × Recorrentes</h3>
          <div className="sub">no período selecionado</div>
          {clientesPeriodo.novos.length + clientesPeriodo.recorrentes.length === 0 ? (
            <div className="dash-empty">Sem dados no período.</div>
          ) : (
            <div className="donut-wrap">
              <ResponsiveContainer width="100%" height={200}>
                <PieChart>
                  <Pie
                    data={donutClientes}
                    dataKey="valor"
                    nameKey="nome"
                    innerRadius={54}
                    outerRadius={84}
                    paddingAngle={4}
                    stroke="none"
                  >
                    {donutClientes.map((e) => (
                      <Cell key={e.nome} fill={e.cor} />
                    ))}
                  </Pie>
                  <Tooltip {...TT} />
                </PieChart>
              </ResponsiveContainer>
              <div className="donut-center">
                <div>
                  <b>
                    {clientesPeriodo.novos.length + clientesPeriodo.recorrentes.length}
                  </b>
                  <small>clientes</small>
                </div>
              </div>
            </div>
          )}
          <Legenda
            itens={donutClientes.map((d) => ({
              cor: d.cor,
              texto: `${d.nome} · ${d.valor}`,
            }))}
          />
        </div>
      </div>

      {/* ---- 7. Planos ---- */}
      <h2 className="section-title">
        <Star size={15} /> Planos
      </h2>
      <div className="dash-grid dash-grid--3">
        <Stat k="Novos" v={planosInfo.novos.length} h="1ª assinatura" />
        <Stat k="Renovados" v={planosInfo.renovados.length} h="renovações" />
        <Stat k="Vencendo" v={planosInfo.vencendo.length} h="em até 7 dias" />
      </div>

      <div className="card mt" style={{ paddingTop: 6, paddingBottom: 6 }}>
        {planosInfo.vencendo.length === 0 &&
        planosInfo.novos.length === 0 &&
        planosInfo.renovados.length === 0 ? (
          <div className="dash-empty">Nenhuma assinatura registrada ainda.</div>
        ) : (
          <>
            {planosInfo.vencendo.map(({ a, vence }) => (
              <div className="dash-row" key={`v-${a.id}`}>
                <span className="dash-row__main">
                  <b>{a.nome}</b>
                  <span className="muted" style={{ fontSize: 12 }}>
                    {a.planoNome} · vence {ddmmyyyy(vence)}
                  </span>
                </span>
                <span className="badge badge--warn">
                  {diasAte(vence) === 0 ? 'hoje' : `${diasAte(vence)}d`}
                </span>
              </div>
            ))}
            {[...planosInfo.novos.slice(0, 4), ...planosInfo.renovados.slice(0, 4)]
              .filter((a) => !planosInfo.vencendo.some((v) => v.a.id === a.id))
              .sort((a, b) => b.criadoEm.localeCompare(a.criadoEm))
              .map((a) => (
                <div className="dash-row" key={`a-${a.id}`}>
                  <span className="dash-row__main">
                    <b>{a.nome}</b>
                    <span className="muted" style={{ fontSize: 12 }}>
                      {a.planoNome} · {fmtBRL(a.valor)}/mês ·{' '}
                      {new Date(a.criadoEm).toLocaleDateString('pt-BR')}
                    </span>
                  </span>
                  <span className="badge badge--ok">
                    {planosInfo.novos.some((n) => n.id === a.id) ? 'novo' : 'renovou'}
                  </span>
                </div>
              ))}
          </>
        )}
        <div className="dash-empty" style={{ paddingTop: 8 }}>
          {planosInfo.ativos} assinatura(s) confirmada(s) no total · vencimento =
          contratação + 1 mês
        </div>
      </div>

      {/* ---- 8. Relacionamento ---- */}
      <h2 className="section-title">
        <Cake size={15} /> Relacionamento
      </h2>
      <div className="rel-grid">
        <div className="card" style={{ paddingTop: 12, paddingBottom: 12 }}>
          <b style={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Cake size={15} /> Aniversariantes do dia
          </b>
          <div style={{ marginTop: 6 }}>
            {aniversariantes.length === 0 ? (
              <div className="dash-empty">Ninguém faz aniversário hoje.</div>
            ) : (
              aniversariantes.map((p) => (
                <div className="dash-row" key={p.nome}>
                  <span className="dash-row__main">
                    <b>{p.nome}</b>
                    <span className="muted" style={{ fontSize: 12 }}>
                      {hoje.getFullYear() - p.ano} anos
                    </span>
                  </span>
                  <span className="badge badge--ok">
                    <PartyPopper size={13} />
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card" style={{ paddingTop: 12, paddingBottom: 12 }}>
          <b style={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
            <Trophy size={15} /> Top 5 clientes
          </b>
          <div style={{ marginTop: 6 }}>
            {top5.length === 0 ? (
              <div className="dash-empty">Ainda sem histórico de clientes.</div>
            ) : (
              top5.map((c, i) => (
                <div className="dash-row" key={c.nome}>
                  <span className="dash-row__t" style={{ width: 22 }}>
                    {i + 1}º
                  </span>
                  <span className="dash-row__main">
                    <b>{c.nome}</b>
                    <span className="muted" style={{ fontSize: 12 }}>
                      {c.visitas} visita(s) · {fmtBRL(c.gasto)}
                    </span>
                  </span>
                  <span className="badge">{i === 0 ? <Star size={13} /> : null}</span>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="card" style={{ paddingTop: 12, paddingBottom: 12 }}>
          <b style={{ fontSize: 14, display: 'flex', alignItems: 'center', gap: 6 }}>
            <UserX size={15} /> Ausentes 30 dias ou mais
            <span className="badge badge--off">{ausentes.length}</span>
          </b>
          <div style={{ marginTop: 6 }}>
            {ausentes.length === 0 ? (
              <div className="dash-empty">
                Ninguém está sumido há 30+ dias.
              </div>
            ) : (
              <>
                {ausentes.slice(0, 8).map((c) => (
                  <div className="dash-row" key={c.id}>
                    <span className="dash-row__main">
                      <b>{c.nome}</b>
                      <span className="muted" style={{ fontSize: 12 }}>
                        última atividade {fmtData(c.ultimaAtiv)}
                      </span>
                    </span>
                    <span className="badge badge--off">{c.dias} dias</span>
                  </div>
                ))}
                {ausentes.length > 8 && (
                  <div className="dash-empty">… e mais {ausentes.length - 8} cliente(s)</div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* ---- Atalhos ---- */}
      <h2 className="section-title">Atalhos</h2>
      <div className="card">
        <div className="info-row">
          <span className="info-row__k">Agenda do dia</span>
          <a className="info-row__v" href="/admin/agenda">
            Abrir →
          </a>
        </div>
        <div className="info-row">
          <span className="info-row__k">Cadastrar serviços e valores</span>
          <a className="info-row__v" href="/admin/servicos">
            Abrir →
          </a>
        </div>
        <div className="info-row">
          <span className="info-row__k">Criar/editar planos</span>
          <a className="info-row__v" href="/admin/planos">
            Abrir →
          </a>
        </div>
        <div className="info-row">
          <span className="info-row__k">Formas de pagamento + Pix</span>
          <a className="info-row__v" href="/admin/pagamentos">
            Abrir →
          </a>
        </div>
      </div>
    </AdminShell>
  );
}
