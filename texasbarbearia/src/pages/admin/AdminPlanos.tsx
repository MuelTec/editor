import { useState } from 'react';
import { Pencil } from 'lucide-react';
import { AdminShell } from './AdminShell';
import {
  useStore,
  uid,
  DIAS,
  diasNome,
  fmtFichas,
  fmtBRL,
  type Plano,
} from '../../lib/store';

/**
 * Planos — formato igual o cliente pediu (17/12):
 *   Nome
 *   1 serviço(s) • 5,5 ficha(s) • Terça-feira, … • R$ 169,99/mês
 *   3 ativos
 * Tudo editável: serviços vinculados, fichas, dias, preço e nº de assinantes.
 * O nº de "ativos" (assinantes) só aparece AQUI no painel — nunca no app do cliente.
 */
export default function AdminPlanos() {
  const [data, update] = useStore();
  const [edit, setEdit] = useState<Plano | null>(null);

  const novo = (): Plano => ({
    id: uid(),
    nome: '',
    servicoIds: [],
    fichas: 4,
    dias: ['ter', 'qua', 'qui', 'sex', 'sab'],
    precoMensal: 0,
    assinantes: 0,
    ativo: true,
  });

  const save = () => {
    if (!edit || !edit.nome.trim()) return;
    update((d) => {
      const exists = d.planos.some((p) => p.id === edit.id);
      return {
        ...d,
        planos: exists
          ? d.planos.map((p) => (p.id === edit.id ? edit : p))
          : [...d.planos, edit],
      };
    });
    setEdit(null);
  };

  const remove = (id: string) => {
    if (!confirm('Remover este plano? (quem já assinou não é afetado)')) return;
    update((d) => ({ ...d, planos: d.planos.filter((p) => p.id !== id) }));
  };

  const toggleDia = (cod: string) => {
    if (!edit) return;
    const dias = edit.dias.includes(cod)
      ? edit.dias.filter((x) => x !== cod)
      : [...edit.dias, cod].sort(
          (a, b) =>
            DIAS.findIndex(([c]) => c === a) - DIAS.findIndex(([c]) => c === b)
        );
    setEdit({ ...edit, dias });
  };

  const toggleServico = (id: string) => {
    if (!edit) return;
    setEdit({
      ...edit,
      servicoIds: edit.servicoIds.includes(id)
        ? edit.servicoIds.filter((x) => x !== id)
        : [...edit.servicoIds, id],
    });
  };

  const setAssinantes = (id: string, n: number) =>
    update((d) => ({
      ...d,
      planos: d.planos.map((p) =>
        p.id === id ? { ...p, assinantes: Math.max(0, n) } : p
      ),
    }));

  return (
    <AdminShell title="Planos">
      <p className="muted" style={{ fontSize: 13 }}>
        {data.planos.length} plano(s) · cobrança Pix manual no v1
      </p>

      <button className="btn" onClick={() => setEdit(novo())}>
        + Novo plano
      </button>

      {edit && (
        <div className="card mt">
          <div className="field">
            <label>Nome do plano</label>
            <input
              value={edit.nome}
              autoFocus
              placeholder="Corte + Barba (Terça a Sábado)…"
              onChange={(e) => setEdit({ ...edit, nome: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <div className="field" style={{ flex: 1 }}>
              <label>Preço mensal (R$)</label>
              <input
                type="number"
                min={0}
                step={0.01}
                value={edit.precoMensal}
                onChange={(e) =>
                  setEdit({ ...edit, precoMensal: Number(e.target.value) })
                }
              />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label>Fichas/mês</label>
              <input
                type="number"
                min={0}
                step={0.5}
                value={edit.fichas}
                onChange={(e) => setEdit({ ...edit, fichas: Number(e.target.value) })}
              />
            </div>
          </div>

          <div className="field">
            <label>Serviços inclusos ({edit.servicoIds.length})</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {data.servicos
                .filter((s) => s.ativo)
                .map((s) => {
                  const on = edit.servicoIds.includes(s.id);
                  return (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => toggleServico(s.id)}
                      style={{
                        padding: '6px 10px',
                        borderRadius: 99,
                        fontSize: 12,
                        cursor: 'pointer',
                        border: `1px solid ${on ? 'var(--accent)' : 'var(--border)'}`,
                        background: on ? 'var(--accent)' : 'var(--surface-2)',
                        color: on ? 'var(--accent-ink)' : 'var(--ink-muted)',
                        fontWeight: on ? 700 : 400,
                      }}
                    >
                      {s.nome}
                    </button>
                  );
                })}
            </div>
          </div>

          <div className="field">
            <label>Dias que o plano vale</label>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {DIAS.map(([cod, label]) => {
                const on = edit.dias.includes(cod);
                return (
                  <button
                    key={cod}
                    type="button"
                    onClick={() => toggleDia(cod)}
                    style={{
                      padding: '6px 10px',
                      borderRadius: 99,
                      fontSize: 12,
                      cursor: 'pointer',
                      border: `1px solid ${on ? 'var(--accent)' : 'var(--border)'}`,
                      background: on ? 'var(--accent)' : 'var(--surface-2)',
                      color: on ? 'var(--accent-ink)' : 'var(--ink-muted)',
                      fontWeight: on ? 700 : 400,
                    }}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="field">
            <label>Assinantes ativos</label>
            <input
              type="number"
              min={0}
              step={1}
              value={edit.assinantes}
              onChange={(e) =>
                setEdit({ ...edit, assinantes: Math.max(0, Number(e.target.value)) })
              }
            />
            <p className="muted" style={{ fontSize: 11, margin: '6px 0 0' }}>
              Só aparece aqui no painel — o cliente não vê.
            </p>
          </div>

          <label style={{ fontSize: 13, display: 'block', margin: '14px 0 12px' }}>
            <input
              type="checkbox"
              checked={edit.ativo}
              onChange={(e) => setEdit({ ...edit, ativo: e.target.checked })}
            />{' '}
            Ativo (aparece no app)
          </label>

          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn" onClick={save}>
              Salvar
            </button>
            <button className="btn btn--ghost" onClick={() => setEdit(null)}>
              Cancelar
            </button>
          </div>
        </div>
      )}

      <div className="mt">
        {data.planos.length === 0 && !edit && (
          <div className="card center muted">Nenhum plano cadastrado ainda.</div>
        )}
        {data.planos.map((p) => (
          <div className="card" key={p.id} style={{ marginBottom: 10, padding: 14 }}>
            <b>{p.nome}</b>
            <div className="muted" style={{ fontSize: 12, marginTop: 4 }}>
              {p.servicoIds.length} serviço(s) • {fmtFichas(p.fichas)} ficha(s) •{' '}
              {p.dias.length ? diasNome(p.dias) : 'sem dias'} • {fmtBRL(p.precoMensal)}
              /mês
            </div>

            <div style={{ display: 'flex', gap: 8, marginTop: 10, alignItems: 'center' }}>
              <span className="badge badge--ok">{p.assinantes} ativos</span>
              {!p.ativo && <span className="badge badge--off">inativo</span>}

              <div style={{ marginLeft: 'auto', display: 'flex', gap: 6 }}>
                <button
                  className="btn btn--ghost btn--sm"
                  title="Ajustar nº de assinantes ativos"
                  onClick={() => {
                    const n = prompt(
                      `Assinantes ativos de “${p.nome}”:`,
                      String(p.assinantes)
                    );
                    if (n !== null && !Number.isNaN(Number(n))) {
                      setAssinantes(p.id, Math.max(0, Number(n)));
                    }
                  }}
                >
                  <Pencil size={13} style={{ verticalAlign: '-2px' }} />{' '}
                  assinantes
                </button>
                <button className="btn btn--ghost btn--sm" onClick={() => setEdit(p)}>
                  Editar
                </button>
                <button
                  className="btn btn--danger btn--sm"
                  onClick={() => remove(p.id)}
                >
                  Remover
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </AdminShell>
  );
}
