// Store simples dos dados do painel (localStorage) — Fase 0/1.
// Na Fase 1 troca pra Firestore mantendo a mesma API (get/set/subscribe).
import { useSyncExternalStore } from 'react';
import { CLIENTES_SEED } from './clientes-seed';

const KEY = 'texas-admin-v2';

export interface Servico {
  id: string;
  nome: string;
  duracaoMin: number;
  preco: number;
  /** Promoção: preço promocional (0/ausente = sem promoção) */
  precoPromo?: number;
  /** Dia da promoção: 'dom'|'seg'|'ter'|'qua'|'qui'|'sex'|'sab' | null */
  promoDia?: string | null;
  /** Mini foto de demonstração (dataURL redimensionada — só no painel) */
  foto?: string;
  ativo: boolean;
}

export interface Plano {
  id: string;
  nome: string;
  /** Serviços que o plano cobre (ids de Servico) */
  servicoIds: string[];
  /** Fichas/atendimentos por mês (aceita meio: 5.5) */
  fichas: number;
  /** Dias da semana em que o plano vale: códigos de DIAS */
  dias: string[];
  precoMensal: number;
  /** Nº de assinantes ativos — só aparece no painel */
  assinantes: number;
  ativo: boolean;
}

export interface FormaPagamento {
  id: string;
  nome: string;
  ativo: boolean;
  obs: string;
}

export interface Config {
  janelaCancelamento: string; // opção da §5.5
  acaoCancelamento: string;   // opção da §5.5 (inclui estorno)
  bufferMin: number;          // 0 = horário abre pela duração pura
  exigirPixPrevio: boolean;
}

/** Chave Pix estática do salão (BR Code sai com o valor já preenchido) */
export interface PixConfig {
  chave: string;   // chave Pix (telefone, e-mail, CPF/CNPJ ou EVP)
  nome: string;    // nome do recebedor (máx. 25 no BR Code)
  cidade: string;  // cidade (máx. 15 no BR Code)
}

/** Cliente da base real (importada do CSV da lista de clientes) */
export interface Cliente {
  id: string;
  nome: string;
  telefone: string;
  email: string;
  /** data do cadastro YYYY-MM-DD */
  cadastro: string;
  /** última atividade registrada YYYY-MM-DD */
  ultimaAtiv: string;
  /** 'ativo' (todos na base atual) */
  status: string;
}

/** Status possíveis de um AGENDAMENTO (escolhidos ao agendar/editar) */
export type StatusAgendamento =
  | 'pendente'
  | 'confirmado'
  | 'finalizada'
  | 'faltou'
  | 'cancelado'
  | 'estornada'
  | 'editada';

export interface Agendamento {
  id: string;
  servicoId: string;
  servicoNome: string;
  preco: number;
  inicio: string; // ISO
  fim: string;    // ISO
  nome: string;
  whatsapp: string;
  email?: string;
  aniversario?: string; // YYYY-MM-DD (opcional)
  pagamento:
    | 'pix'
    | 'cartao'
    | 'credito'
    | 'debito'
    | 'dinheiro'
    | 'vale'
    | 'pago_agendamento'
    | 'fiado'
    | 'fiado_recebido'
    | 'pacote'
    | 'credito_cliente';
  status: StatusAgendamento;
  criadoEm: string;
}

/** Assinatura de plano contratada pelo cliente (Pix manual) */
export interface Assinatura {
  id: string;
  planoId: string;
  planoNome: string;
  valor: number;
  nome: string;
  whatsapp: string;
  txid: string;
  status: 'pendente' | 'confirmado' | 'cancelado';
  criadoEm: string;
}

/* ============================================================
   Rótulos de status — usados na Agenda (hoje e mês) e ao agendar
   ============================================================ */

export interface StatusMeta {
  id: StatusAgendamento;
  label: string;
  curto: string;
  /** classe CSS do badge */
  cls: string;
  /** cor do chip no calendário */
  cor: string;
}

/** Os 7 status do agendamento, na ordem em que aparecem no seletor */
export const STATUS_AGENDAMENTO: StatusMeta[] = [
  { id: 'pendente', label: 'Aguardando', curto: 'Aguardando', cls: 'badge badge--warn', cor: '#f59e0b' },
  { id: 'confirmado', label: 'Confirmada', curto: 'Confirmada', cls: 'badge badge--ok', cor: '#22c55e' },
  { id: 'finalizada', label: 'Finalizada', curto: 'Finalizada', cls: 'badge badge--final', cor: '#4ade80' },
  { id: 'editada', label: 'Editada após Finalizada', curto: 'Editada', cls: 'badge badge--edit', cor: '#60a5fa' },
  { id: 'faltou', label: 'Faltou', curto: 'Faltou', cls: 'badge badge--falta', cor: '#fb923c' },
  { id: 'cancelado', label: 'Cancelada', curto: 'Cancelada', cls: 'badge badge--mute', cor: '#8b8b8b' },
  { id: 'estornada', label: 'Estornada', curto: 'Estornada', cls: 'badge badge--off', cor: '#f87171' },
];

export const metaStatus = (s: StatusAgendamento): StatusMeta =>
  STATUS_AGENDAMENTO.find((m) => m.id === s) ?? STATUS_AGENDAMENTO[0];

/** Set de ids válidos (migração e validação) */
const STATUS_MAP: Record<string, true> = Object.fromEntries(
  STATUS_AGENDAMENTO.map((m) => [m.id, true])
);

/** Status do CLIENTE — derivado automático das assinaturas (não se escolhe) */
export type StatusCliente = 'plano' | 'inadimplente' | 'normal';

export const STATUS_CLIENTE: Record<
  StatusCliente,
  { label: string; cls: string; cor: string }
> = {
  plano: { label: 'Plano Ativo', cls: 'cli-st--plano', cor: '#22c55e' },
  inadimplente: { label: 'Inadimplente', cls: 'cli-st--inad', cor: '#f87171' },
  normal: { label: 'Normal', cls: 'cli-st--normal', cor: '#9ca3af' },
};

/** Vencimento da assinatura = contratação + 1 mês (regra do painel) */
export const venceAssinatura = (criadoEm: string) => {
  const d = new Date(criadoEm);
  d.setMonth(d.getMonth() + 1);
  return d.getTime();
};

/** Identidade do cliente: WhatsApp (só dígitos) ou nome em minúsculas */
export const chaveCliente = (x: { whatsapp?: string; nome: string }) =>
  (x.whatsapp ?? '').replace(/\D/g, '') || x.nome.trim().toLowerCase();

/**
 * Status automático do cliente:
 *  · tem assinatura confirmada e ainda vigente → 'plano' (Plano Ativo)
 *  · tem assinatura, mas nenhuma vigente (pendente ou vencida) → 'inadimplente'
 *  · nunca teve assinatura → 'normal'
 * Casa por TELEFONE ou por NOME (a assinatura pode ter sido feita por qualquer
 * um dos dois) — por isso recebe o objeto `{ whatsapp, nome }`.
 */
export function statusCliente(
  x: { whatsapp?: string; nome?: string },
  assinaturas: Assinatura[]
): StatusCliente {
  const tel = (x.whatsapp ?? '').replace(/\D/g, '');
  const nome = (x.nome ?? '').trim().toLowerCase();
  if (tel.length < 10 && nome.length < 3) return 'normal';

  const minhas = assinaturas.filter((a) => {
    if (a.status === 'cancelado') return false;
    const at = (a.whatsapp ?? '').replace(/\D/g, '');
    const an = (a.nome ?? '').trim().toLowerCase();
    const porTel = tel.length >= 10 && at.length >= 10 && tel === at;
    const porNome = nome.length >= 3 && an.length >= 3 && nome === an;
    return porTel || porNome;
  });
  if (!minhas.length) return 'normal';

  const agora = Date.now();
  const ativa = minhas.some(
    (a) => a.status === 'confirmado' && venceAssinatura(a.criadoEm) >= agora
  );
  return ativa ? 'plano' : 'inadimplente';
}

/** Lançamento manual do caixa: saída, suplemento ou sangria */
export interface CaixaMov {
  id: string;
  descricao: string;
  valor: number;
  criadoEm: string; // ISO
}
/** nome antigo mantido (mesma forma) */
export type CaixaSaida = CaixaMov;

/** Registro de um fechamento de caixa */
export interface CaixaFechamento {
  id: string;
  abertoEm: string;  // ISO
  fechadoEm: string; // ISO
  saldoInicial: number;
  entradas: number;
  saidas: number;
  suplementos: number;
  sangrias: number;
  saldoFinal: number;
  /** total recebido por forma de pagamento */
  metodos: Record<string, number>;
  /** campos legados (registros antigos) */
  pix?: number;
  credito?: number;
  debito?: number;
  dinheiro?: number;
  cartao?: number;
}

/**
 * Totais por forma de pagamento de um fechamento.
 * Registros antigos não têm `metodos` — sai dos campos legados.
 */
export const metodosDe = (f: CaixaFechamento): Record<string, number> => {
  if (f.metodos) return f.metodos;
  return {
    pix: f.pix ?? 0,
    credito: f.credito ?? 0,
    debito: f.debito ?? 0,
    dinheiro: f.dinheiro ?? 0,
    cartao: f.cartao ?? 0,
  };
};

/** Guia de caixa do painel */
export interface Caixa {
  aberto: boolean;
  abertoEm: string; // ISO ('' quando fechado)
  saldoInicial: number;
  /** despesas pagas do caixa */
  saidas: CaixaMov[];
  /** entradas manuais de dinheiro (troco, suplemento) */
  suplementos: CaixaMov[];
  /** retiradas de dinheiro (banco / cofre) */
  sangrias: CaixaMov[];
  historico: CaixaFechamento[];
}

/**
 * Fiado não é dinheiro em caixa — fica fora do total de entradas
 * (aparece como "a receber").
 */
export const ENTRA_NO_CAIXA = (m: string) => m !== 'fiado';

interface Data {
  servicos: Servico[];
  planos: Plano[];
  formasPagamento: FormaPagamento[];
  config: Config;
  pix: PixConfig;
  agendamentos: Agendamento[];
  assinaturas: Assinatura[];
  /** base real de clientes (CSV importado) */
  clientes: Cliente[];
  /** guia de caixa: abertura, saídas e histórico */
  caixa: Caixa;
  /** marca que as migrações já rodaram (planos novo formato) */
  v3?: boolean;
  /** migração do caixa (suplementos/sangrias + formas do relatório) */
  v5?: boolean;
}

// ---------- Dias da semana (promoção) ----------
export const DIAS = [
  ['dom', 'Domingo'],
  ['seg', 'Segunda'],
  ['ter', 'Terça'],
  ['qua', 'Quarta'],
  ['qui', 'Quinta'],
  ['sex', 'Sexta'],
  ['sab', 'Sábado'],
] as const;

export const diaCodigo = (d = new Date()) =>
  ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sab'][d.getDay()];

/** Nomes por extenso (ex.: "Terça-feira") — usados nos planos */
export const DIAS_LONGOS: Record<string, string> = {
  dom: 'Domingo',
  seg: 'Segunda-feira',
  ter: 'Terça-feira',
  qua: 'Quarta-feira',
  qui: 'Quinta-feira',
  sex: 'Sexta-feira',
  sab: 'Sábado',
};

/** ['ter','qua'] => 'Terça-feira, Quarta-feira' */
export const diasNome = (dias: string[]) =>
  dias.map((d) => DIAS_LONGOS[d] ?? d).join(', ');

/** Formata fichas aceitando meio (5.5 => '5,5') */
export const fmtFichas = (v: number) => String(v).replace('.', ',');

/** Preço vigente hoje (aplica promo se hoje é o dia) */
export function precoAtual(s: Servico, hoje = diaCodigo()): number {
  if (s.precoPromo && s.precoPromo > 0 && s.promoDia && s.promoDia === hoje) {
    return s.precoPromo;
  }
  return s.preco;
}

export const temPromo = (s: Servico) =>
  Boolean(s.precoPromo && s.precoPromo > 0 && s.promoDia);

export const fmtBRL = (v: number) =>
  v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// ---------- Lista de preços da Texas (enviada pelo cliente 17/12/2026) ----------
const s = (
  n: number,
  nome: string,
  preco: number,
  duracaoMin: number,
  promo?: { preco: number; dia: string }
): Servico => ({
  id: `s${String(n).padStart(2, '0')}`,
  nome,
  preco,
  duracaoMin,
  precoPromo: promo?.preco ?? 0,
  promoDia: promo?.dia ?? null,
  ativo: true,
});

const SERVICOS_SEED: Servico[] = [
  s(1, 'Corte', 40, 40),
  s(2, 'Corte + Barba + Sobrancelha + Escova', 85, 50, { preco: 60, dia: 'qua' }),
  s(3, 'Corte + Barba', 70, 50),
  s(4, 'Barba', 40, 30),
  s(5, 'Corte + Sobrancelha', 55, 40),
  s(6, 'Hidratação Capilar', 25, 10),
  s(7, 'Sobrancelha', 15, 10),
  s(8, 'Corte + Selagem', 140, 110),
  s(9, 'Limpeza Pele', 25, 20),
  s(10, 'Pigmentação Cabelo', 35, 25),
  s(11, 'Pigmentação Barba', 30, 25),
  s(12, 'Selagem', 100, 100),
  s(13, 'Botox', 100, 60),
  s(14, 'Corte + Hidratação', 65, 50),
  s(15, 'Penteado', 20, 10),
  s(16, 'Depilação Nariz', 15, 10),
  s(17, 'Depilação Ouvido', 15, 15),
  s(18, 'Corte + Limpeza de Pele', 65, 50),
  s(19, 'Pezinho acabamento', 15, 10),
  s(20, 'Corte Só tesoura', 50, 40),
];

// ---------- Planos (enviados pelo cliente 17/12/2026) ----------
const TER_SAB = ['ter', 'qua', 'qui', 'sex', 'sab'];
const TER_QUI = ['ter', 'qua', 'qui'];

const PLANOS_SEED: Plano[] = [
  {
    id: 'p01',
    nome: 'Corte + Barba (Terça a Sábado)',
    servicoIds: ['s03'], // Corte + Barba
    fichas: 5.5,
    dias: TER_SAB,
    precoMensal: 169.99,
    assinantes: 3,
    ativo: true,
  },
  {
    id: 'p02',
    nome: 'Cabelo (Terça a Sábado)',
    servicoIds: ['s01'], // Corte
    fichas: 3,
    dias: TER_SAB,
    precoMensal: 99.99,
    assinantes: 3,
    ativo: true,
  },
  {
    id: 'p03',
    nome: 'Cabelo (Terça a Quinta)',
    servicoIds: ['s01', 's05'], // Corte + Corte e Sobrancelha
    fichas: 4.5,
    dias: TER_QUI,
    precoMensal: 89.99,
    assinantes: 0,
    ativo: true,
  },
];

const DEFAULT: Data = {
  servicos: SERVICOS_SEED,
  planos: PLANOS_SEED,
  formasPagamento: [
    { id: 'pix', nome: 'Pix (valor calculado)', ativo: true, obs: 'QR gerado com o valor dos cortes' },
    { id: 'credito', nome: 'Cartão de crédito', ativo: true, obs: 'Maquininha no local' },
    { id: 'debito', nome: 'Cartão de débito', ativo: true, obs: 'Maquininha no local' },
    { id: 'dinheiro', nome: 'Dinheiro', ativo: true, obs: '' },
    { id: 'vale', nome: 'Vale / crédito do cliente', ativo: false, obs: 'Saldo em conta' },
    // ——— mesmos nomes do relatório do GestãoBLZ ———
    { id: 'pago_agendamento', nome: 'Pago no Agendamento', ativo: true, obs: 'Recebido no local, na hora do atendimento' },
    { id: 'fiado', nome: 'Fiado', ativo: true, obs: 'Anotado — dinheiro a receber (não entra no caixa)' },
    { id: 'fiado_recebido', nome: 'Fiado Recebido', ativo: true, obs: 'Pagamento de um fiado anterior' },
    { id: 'pacote', nome: 'Pacote', ativo: true, obs: 'Pacote / plano fechado' },
    { id: 'credito_cliente', nome: 'Crédito Cliente', ativo: true, obs: 'Usa o saldo em conta do cliente' },
  ],
  config: {
    janelaCancelamento: '24',       // horas
    acaoCancelamento: 'estorno',     // estorno | manter | creditar | so-avisar
    bufferMin: 0,                    // regra do cliente: abre pela duração
    exigirPixPrevio: false,
  },
  pix: {
    chave: '',                       // admin cola a chave em Pagamentos
    nome: 'TEXAS BARBEARIA',
    cidade: 'IMPERATRIZ',
  },
  agendamentos: [],
  assinaturas: [],
  clientes: CLIENTES_SEED,
  caixa: {
    aberto: false,
    abertoEm: '',
    saldoInicial: 0,
    saidas: [],
    suplementos: [],
    sangrias: [],
    historico: [],
  },
};

let data: Data = load();

function load(): Data {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<Data> & {
        planos?: (Partial<Plano> & { cortesInclusos?: number })[];
      };
      const out: Data = { ...DEFAULT, ...parsed } as Data;

      // Migração v2 → v3: planos no formato novo (serviços, fichas, dias, assinantes)
      if (!out.v3) {
        const antigos = (parsed.planos ?? []) as (Partial<Plano> & {
          cortesInclusos?: number;
        })[];
        const migrados: Plano[] = antigos.map((p, i) => ({
          id: p.id ?? `p${i + 1}`,
          nome: p.nome ?? 'Plano',
          servicoIds: p.servicoIds ?? [],
          fichas: p.fichas ?? p.cortesInclusos ?? 4,
          dias: p.dias ?? [...TER_SAB],
          precoMensal: p.precoMensal ?? 0,
          assinantes: p.assinantes ?? 0,
          ativo: p.ativo ?? true,
        }));
        out.planos = migrados.length ? migrados : PLANOS_SEED;
        out.v3 = true;
        localStorage.setItem(KEY, JSON.stringify(out));
      }

      // Migração v3 → v4: status 'atendido' vira 'finalizada' (idempotente)
      let mudou = false;
      out.agendamentos = out.agendamentos.map((a) => {
        if ((a.status as string) === 'atendido') {
          mudou = true;
          return { ...a, status: 'finalizada' as StatusAgendamento };
        }
        if (!(a.status in STATUS_MAP)) {
          mudou = true;
          return { ...a, status: 'pendente' as StatusAgendamento };
        }
        return a;
      });
      if (mudou) localStorage.setItem(KEY, JSON.stringify(out));

      // Migração v4 → v5: caixa ganhou suplementos/sangrias e o catálogo
      // ganhou as formas do relatório (Pago no Agendamento, Fiado, …)
      let v5 = false;
      if (!Array.isArray(out.caixa.suplementos)) {
        out.caixa.suplementos = [];
        v5 = true;
      }
      if (!Array.isArray(out.caixa.sangrias)) {
        out.caixa.sangrias = [];
        v5 = true;
      }
      if (!out.v5) {
        const faltantes = DEFAULT.formasPagamento.filter(
          (f) => !out.formasPagamento.some((x) => x.id === f.id)
        );
        if (faltantes.length)
          out.formasPagamento = [...out.formasPagamento, ...faltantes];
        out.v5 = true;
        v5 = true;
      }
      if (v5) localStorage.setItem(KEY, JSON.stringify(out));
      return out;
    }
  } catch {}
  return DEFAULT;
}

const listeners = new Set<() => void>();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {}
  listeners.forEach((l) => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => listeners.delete(l);
}

export function useStore(): [Data, (fn: (d: Data) => Data) => void] {
  const snapshot = useSyncExternalStore(subscribe, () => data);
  const update = (fn: (d: Data) => Data) => {
    data = fn(snapshot);
    persist();
  };
  return [snapshot, update];
}

export const uid = () => Math.random().toString(36).slice(2, 10);
