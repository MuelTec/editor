import { useState } from 'react';
import { Tag, Camera } from 'lucide-react';
import { AdminShell } from './AdminShell';
import {
  useStore,
  uid,
  DIAS,
  precoAtual,
  temPromo,
  fmtBRL,
  type Servico,
} from '../../lib/store';
import { miniFoto } from '../../lib/foto';

/**
 * Serviços e VALORES — cadastro completo:
 * nome, preço, promoção (preço + dia da semana), duração, ativo.
 * Adicionar / editar / remover — o pedido #1 do cliente.
 */
export default function AdminServicos() {
  const [data, update] = useStore();
  const [edit, setEdit] = useState<Servico | null>(null);
  const [fotoErro, setFotoErro] = useState('');

  const novo = (): Servico => ({
    id: uid(),
    nome: '',
    duracaoMin: 30,
    preco: 0,
    precoPromo: 0,
    promoDia: null,
    ativo: true,
  });

  const save = () => {
    if (!edit || !edit.nome.trim()) return;
    update((d) => {
      const exists = d.servicos.some((x) => x.id === edit.id);
      return {
        ...d,
        servicos: exists
          ? d.servicos.map((x) => (x.id === edit.id ? edit : x))
          : [...d.servicos, edit],
      };
    });
    setEdit(null);
  };

  const remove = (id: string) => {
    if (!confirm('Remover este serviço?')) return;
    update((d) => ({ ...d, servicos: d.servicos.filter((x) => x.id !== id) }));
  };

  const dup = (id: string) => {
    update((d) => {
      const orig = d.servicos.find((x) => x.id === id);
      if (!orig) return d;
      return {
        ...d,
        servicos: [
          ...d.servicos,
          { ...orig, id: uid(), nome: `${orig.nome} (cópia)` },
        ],
      };
    });
  };

  const toggleAtivo = (id: string) =>
    update((d) => ({
      ...d,
      servicos: d.servicos.map((x) => (x.id === id ? { ...x, ativo: !x.ativo } : x)),
    }));

  return (
    <AdminShell title="Serviços e valores">
      <p className="muted" style={{ fontSize: 13 }}>
        {data.servicos.length} serviço(s) · o cliente vê o preço vigente hoje
      </p>

      <button className="btn" onClick={() => setEdit(novo())}>
        + Novo serviço
      </button>

      {edit && (
        <div className="card mt">
          <div className="field">
            <label>Nome</label>
            <input
              value={edit.nome}
              autoFocus
              placeholder="Corte, Barba, Corte + Barba…"
              onChange={(e) => setEdit({ ...edit, nome: e.target.value })}
            />
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <div className="field" style={{ flex: 1 }}>
              <label>Preço (R$)</label>
              <input
                type="number"
                min={0}
                step={0.5}
                value={edit.preco}
                onChange={(e) => setEdit({ ...edit, preco: Number(e.target.value) })}
              />
            </div>
            <div className="field" style={{ flex: 1 }}>
              <label>Duração (min)</label>
              <input
                type="number"
                min={5}
                step={5}
                value={edit.duracaoMin}
                onChange={(e) =>
                  setEdit({ ...edit, duracaoMin: Number(e.target.value) })
                }
              />
            </div>
          </div>

          <div
            className="field"
            style={{
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              padding: 12,
            }}
          >
            <label style={{ marginBottom: 8 }}>
              <Tag size={14} style={{ verticalAlign: '-2px' }} /> Promoção
              (opcional)
            </label>
            <div style={{ display: 'flex', gap: 10 }}>
              <input
                type="number"
                min={0}
                step={0.5}
                placeholder="Preço promo (0 = sem)"
                value={edit.precoPromo ?? 0}
                onChange={(e) =>
                  setEdit({ ...edit, precoPromo: Number(e.target.value) })
                }
                style={{
                  flex: 1,
                  padding: '10px 12px',
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  color: 'var(--ink)',
                }}
              />
              <select
                value={edit.promoDia ?? ''}
                onChange={(e) =>
                  setEdit({ ...edit, promoDia: e.target.value || null })
                }
                style={{
                  flex: 1,
                  padding: '10px 12px',
                  background: 'var(--bg)',
                  border: '1px solid var(--border)',
                  borderRadius: 8,
                  color: 'var(--ink)',
                }}
              >
                <option value="">Sem dia</option>
                {DIAS.map(([c, l]) => (
                  <option key={c} value={c}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
            <p className="muted" style={{ fontSize: 11, margin: '8px 0 0' }}>
              Preencha os 2 campos pra ativar. Ex.: R$ 60 às quartas.
            </p>
          </div>

          <div
            className="field"
            style={{
              background: 'var(--surface-2)',
              border: '1px solid var(--border)',
              borderRadius: 10,
              padding: 12,
            }}
          >
            <label style={{ marginBottom: 8 }}>
              <Camera size={14} style={{ verticalAlign: '-2px' }} /> Foto de
              demonstração (opcional)
            </label>
            <div className="foto-pick">
              {edit.foto ? (
                <img className="thumb thumb--lg" src={edit.foto} alt="" />
              ) : (
                <div
                  className="thumb thumb--lg center muted"
                  style={{ display: 'grid', placeItems: 'center', fontSize: 20 }}
                >
                  <Camera size={22} />
                </div>
              )}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>
                <label className="btn btn--ghost btn--sm" style={{ cursor: 'pointer' }}>
                  {edit.foto ? 'Trocar foto' : 'Escolher foto'}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={async (e) => {
                      const f = e.target.files?.[0];
                      if (!f) return;
                      try {
                        setFotoErro('');
                        setEdit({ ...edit, foto: await miniFoto(f) });
                      } catch (err) {
                        setFotoErro(
                          err instanceof Error ? err.message : 'Falha ao ler a imagem.'
                        );
                      }
                      e.target.value = '';
                    }}
                  />
                </label>
                {edit.foto && (
                  <button
                    className="btn btn--danger btn--sm"
                    onClick={() => setEdit({ ...edit, foto: undefined })}
                  >
                    Remover foto
                  </button>
                )}
              </div>
            </div>
            {fotoErro && (
              <p style={{ color: 'var(--danger)', fontSize: 12, margin: '8px 0 0' }}>
                {fotoErro}
              </p>
            )}
            <p className="muted" style={{ fontSize: 11, margin: '8px 0 0' }}>
              Aparece mini no app e no carrossel da home.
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
        {data.servicos.map((x) => {
          const hoje = precoAtual(x);
          const promo = temPromo(x);
          const ativaHoje = promo && hoje !== x.preco;
          const diaNome = DIAS.find(([c]) => c === x.promoDia)?.[1];
          return (
            <div className="card" key={x.id} style={{ marginBottom: 10, padding: 14 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
                <div style={{ minWidth: 0, display: 'flex', gap: 10 }}>
                  {x.foto ? (
                    <img className="thumb" src={x.foto} alt="" />
                  ) : (
                    <div
                      className="thumb center muted"
                      style={{ display: 'grid', placeItems: 'center', fontSize: 16 }}
                    >
                      <Camera size={16} />
                    </div>
                  )}
                  <div>
                    <b>{x.nome}</b>
                    <div className="muted" style={{ fontSize: 12 }}>
                      {x.duracaoMin} min
                      {!x.ativo && (
                        <span className="badge badge--off" style={{ marginLeft: 8 }}>
                          inativo
                        </span>
                      )}
                    </div>
                  </div>
                </div>
                <div style={{ textAlign: 'right', whiteSpace: 'nowrap' }}>
                  {ativaHoje ? (
                    <>
                      <span
                        className="muted"
                        style={{ textDecoration: 'line-through', fontSize: 12 }}
                      >
                        {fmtBRL(x.preco)}
                      </span>{' '}
                      <b style={{ color: '#22c55e' }}>{fmtBRL(hoje)}</b>
                      <div style={{ fontSize: 11 }} className="muted">
                        promo {diaNome} (ativa)
                      </div>
                    </>
                  ) : (
                    <>
                      <b>{fmtBRL(x.preco)}</b>
                      {promo && (
                        <div style={{ fontSize: 11 }} className="muted">
                          promo {diaNome}: {fmtBRL(x.precoPromo!)}
                        </div>
                      )}
                    </>
                  )}
                </div>
              </div>

              <div style={{ display: 'flex', gap: 8, marginTop: 10, flexWrap: 'wrap' }}>
                <button className="btn btn--ghost btn--sm" onClick={() => setEdit(x)}>
                  Editar
                </button>
                <button className="btn btn--ghost btn--sm" onClick={() => dup(x.id)}>
                  Duplicar
                </button>
                <button
                  className="btn btn--ghost btn--sm"
                  onClick={() => toggleAtivo(x.id)}
                >
                  {x.ativo ? 'Desativar' : 'Ativar'}
                </button>
                <button
                  className="btn btn--danger btn--sm"
                  onClick={() => remove(x.id)}
                  style={{ marginLeft: 'auto' }}
                >
                  Remover
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </AdminShell>
  );
}
