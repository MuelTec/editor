import { AdminShell } from './AdminShell';
import { useStore } from '../../lib/store';

/** Opções da §5.5 — janela e ação de cancelamento (inclui estorno) */
const JANELAS = [
  ['livre', 'Livre (até qualquer momento)'],
  ['24', 'Até 24 horas antes'],
  ['12', 'Até 12 horas antes'],
  ['6', 'Até 6 horas antes'],
  ['4', 'Até 4 horas antes'],
  ['2', 'Até 2 horas antes'],
  ['nenhuma', 'Sem cancelamento pelo app (só ligando)'],
];

const ACOES = [
  ['estorno', 'Estorno — devolver o valor pago'],
  ['manter', 'Manter valor pago (o salão fica com o valor)'],
  ['creditar', 'Crédito no salão (saldo pro próximo)'],
  ['so-avisar', 'Aviso + sem cobrança (só registra a falta)'],
];

export default function AdminConfig() {
  const [data, update] = useStore();
  const cfg = data.config;
  const set = (patch: Partial<typeof cfg>) =>
    update((d) => ({ ...d, config: { ...d.config, ...patch } }));

  return (
    <AdminShell title="Configurações">
      <h2 className="section-title">Política de cancelamento</h2>
      <div className="card">
        <div className="field">
          <label>① Cliente pode cancelar…</label>
          <select
            value={cfg.janelaCancelamento}
            onChange={(e) => set({ janelaCancelamento: e.target.value })}
          >
            {JANELAS.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </div>
        <div className="field" style={{ marginBottom: 0 }}>
          <label>② Cancelou fora da janela / faltou →</label>
          <select
            value={cfg.acaoCancelamento}
            onChange={(e) => set({ acaoCancelamento: e.target.value })}
          >
            {ACOES.map(([v, l]) => (
              <option key={v} value={v}>
                {l}
              </option>
            ))}
          </select>
        </div>
      </div>
      <p className="muted" style={{ fontSize: 12 }}>
        A política aparece pro cliente antes de confirmar o agendamento. Tudo é
        registrado em log.
      </p>

      <h2 className="section-title">Agenda</h2>
      <div className="card">
        <div className="field">
          <label>Folga entre cortes (min) — 0 = abre pela duração</label>
          <input
            type="number"
            min={0}
            max={60}
            step={5}
            value={cfg.bufferMin}
            onChange={(e) => set({ bufferMin: Number(e.target.value) })}
          />
        </div>
        <label style={{ fontSize: 13, display: 'block' }}>
          <input
            type="checkbox"
            checked={cfg.exigirPixPrevio}
            onChange={(e) => set({ exigirPixPrevio: e.target.checked })}
          />{' '}
          Exigir Pix antes de confirmar (sinal)
        </label>
      </div>

      <h2 className="section-title">Identidade</h2>
      <div className="card">
        <div className="info-row">
          <span className="info-row__k">Nome</span>
          <span className="info-row__v">Texas Barbearia</span>
        </div>
        <div className="info-row">
          <span className="info-row__k">Local</span>
          <span className="info-row__v">Bacuri • Imperatriz–MA</span>
        </div>
        <div className="info-row">
          <span className="info-row__k">Horário</span>
          <span className="info-row__v">Ter–Sáb 9h–12h / 14h–20h</span>
        </div>
        <div className="info-row">
          <span className="info-row__k">Instagram</span>
          <span className="info-row__v">@texasbarbeariia</span>
        </div>
        <div className="info-row">
          <span className="info-row__k">Domínio</span>
          <span className="info-row__v">texasbarbearia.com</span>
        </div>
      </div>
      <div className="mt" />
    </AdminShell>
  );
}
