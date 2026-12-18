import { useEffect, useRef } from 'react';
import { useStore, precoAtual, temPromo, fmtBRL } from '../lib/store';

/**
 * Mini carrossel dos cortes — mostra só os serviços que têm foto.
 * A foto é cadastrada no painel (Serviços → editar → foto).
 *
 * `onPick` (opcional): ao tocar num corte, escolhe ele no passo 1 do agendamento.
 */
export function Carrossel({ onPick }: { onPick?: (servicoId: string) => void }) {
  const [{ servicos }] = useStore();
  const trackRef = useRef<HTMLDivElement>(null);
  const idxRef = useRef(0);

  const itens = servicos.filter((s) => s.ativo && s.foto);

  // avanço automático (para no toque/clique do usuário)
  useEffect(() => {
    const track = trackRef.current;
    if (!track || itens.length < 2) return;

    let timer: ReturnType<typeof setInterval> | null = null;
    const start = () => {
      timer = setInterval(() => {
        const cards = track.querySelectorAll<HTMLElement>('.carrossel__item');
        if (!cards.length) return;
        idxRef.current = (idxRef.current + 1) % cards.length;
        // mesma base de offsetPra todos os cards → posição correta no track
        track.scrollTo({
          left: cards[idxRef.current].offsetLeft - cards[0].offsetLeft,
          behavior: 'smooth',
        });
      }, 3200);
    };
    const stop = () => {
      if (timer) clearInterval(timer);
      timer = null;
    };

    start();
    track.addEventListener('pointerdown', stop);
    return () => {
      stop();
      track.removeEventListener('pointerdown', stop);
    };
  }, [itens.length]);

  if (itens.length === 0) return null;

  return (
    <div className="carrossel" ref={trackRef}>
      {itens.map((s) => {
        const hoje = precoAtual(s);
        const promo = temPromo(s) && hoje !== s.preco;
        return (
          <button
            key={s.id}
            type="button"
            className="carrossel__item"
            onClick={() => onPick?.(s.id)}
            disabled={!onPick}
            title={s.nome}
          >
            <img className="carrossel__img" src={s.foto} alt={s.nome} loading="lazy" />
            <span className="carrossel__nome">{s.nome}</span>
            <span className="carrossel__preco" style={promo ? { color: '#22c55e' } : undefined}>
              {fmtBRL(hoje)}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export default Carrossel;
