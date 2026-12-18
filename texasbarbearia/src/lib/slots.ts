// Motor de slots — Texas Barbearia
// Regras do salão (§4.1 do estudo):
//  • Ter–Sáb: 09:00–12:00 e 14:00–20:00 (almoço 12–14 fixo, dom/seg fechado)
//  • Horário abre pela DURAÇÃO do serviço (buffer = 0)
//  • O próximo horário livre abre exatamente quando o anterior termina
//  • Serviço precisa terminar até 20:00 · antecedência mínima de 1h

import type { Agendamento } from './store';

export const JANELAS: [number, number][] = [
  [9 * 60, 12 * 60], // manhã
  [14 * 60, 20 * 60], // tarde
];

export const DIAS_ABERTO = [2, 3, 4, 5, 6]; // ter..sáb (0 = domingo)
const PASSO_GRADE = 30; // minutos — grade base de horários
const ANTHERENCIA_MIN = 60; // 1 hora de antecedência

export const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

export const SEMANA = ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'];

export const fmtHora = (min: number) =>
  `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

export const mesmoDia = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() &&
  a.getMonth() === b.getMonth() &&
  a.getDate() === b.getDate();

const minDoDia = (d: Date) => d.getHours() * 60 + d.getMinutes();

export const diaAberto = (d: Date) => DIAS_ABERTO.includes(d.getDay());

export interface Slot {
  min: number;
  hora: string;
  disponivel: boolean;
}

/**
 * Horários de um dia para um serviço de `duracaoMin`.
 * Inclui a grade de 30min + os horários em que um atendimento TERMINA
 * (regra do salão: próximo corte abre quando o anterior acaba).
 */
export function horariosDoDia(
  data: Date,
  duracaoMin: number,
  ags: Agendamento[],
  agora = new Date()
): Slot[] {
  if (!diaAberto(data)) return [];

  // Atendimentos do dia (cancelados não bloqueiam)
  const ocup = ags
    .filter((a) => a.status !== 'cancelado' && mesmoDia(new Date(a.inicio), data))
    .map((a) => [minDoDia(new Date(a.inicio)), minDoDia(new Date(a.fim))] as [number, number])
    .sort((x, y) => x[0] - y[0]);

  // Candidatos: início de cada janela + grade de 30min + fim de cada atendimento
  const cands = new Set<number>();
  for (const [ini, fim] of JANELAS) {
    for (let t = ini; t < fim; t += PASSO_GRADE) cands.add(t);
    for (const [, af] of ocup) if (af > ini && af < fim) cands.add(af);
  }

  const isHoje = mesmoDia(data, agora);
  const limite = minDoDia(agora) + ANTHERENCIA_MIN;

  return [...cands]
    .sort((a, b) => a - b)
    .map((t) => {
      const fimT = t + duracaoMin;
      // cabe inteiro dentro de alguma janela (respeta almoço e fim às 20h)
      const cabe = JANELAS.some(([ini, f]) => t >= ini && fimT <= f);
      // não colide com nenhum atendimento existente
      const livre = !ocup.some(([ai, af]) => t < af && fimT > ai);
      // não é passado (hoje: respeita antecedência de 1h)
      const futuro = !isHoje || t >= limite;
      return { min: t, hora: fmtHora(t), disponivel: cabe && livre && futuro };
    });
}

export const diaTemHorario = (
  data: Date,
  duracaoMin: number,
  ags: Agendamento[],
  agora = new Date()
) => horariosDoDia(data, duracaoMin, ags, agora).some((s) => s.disponivel);

export interface DiaMes {
  dia: number;
  disponivel: boolean;
  hoje: boolean;
}

/** Dias de um mês com disponibilidade (para o calendário) */
export function mesDisponibilidades(
  ano: number,
  mes: number,
  duracaoMin: number,
  ags: Agendamento[],
  agora = new Date()
): DiaMes[] {
  const ultimo = new Date(ano, mes + 1, 0).getDate();
  const inicioHoje = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate());
  const out: DiaMes[] = [];
  for (let d = 1; d <= ultimo; d++) {
    const data = new Date(ano, mes, d);
    const futuro = data >= inicioHoje;
    out.push({
      dia: d,
      disponivel: futuro && diaTemHorario(data, duracaoMin, ags, agora),
      hoje: mesmoDia(data, agora),
    });
  }
  return out;
}

/** Primeiro dia disponível a partir de hoje (auto-seleção) */
export function primeiroDiaDisponivel(
  duracaoMin: number,
  ags: Agendamento[],
  agora = new Date()
): Date | null {
  for (let i = 0; i < 60; i++) {
    const d = new Date(agora.getFullYear(), agora.getMonth(), agora.getDate() + i);
    if (diaTemHorario(d, duracaoMin, ags, agora)) return d;
  }
  return null;
}

/** 0..5 = índice do primeiro dia da semana (0 = domingo) */
export const primeiroDaSemana = (ano: number, mes: number) =>
  new Date(ano, mes, 1).getDay();

export const dataCurta = (d: Date) =>
  `${SEMANA[d.getDay()]}, ${String(d.getDate()).padStart(2, '0')}/${String(
    d.getMonth() + 1
  ).padStart(2, '0')}`;
