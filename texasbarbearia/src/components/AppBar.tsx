import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

/**
 * Cabeçalho com logo + nome.
 * Efeito Reveal: a barra some quando você rola pra baixo e
 * volta (revela) assim que você rola pra cima — perto do topo
 * ela sempre fica visível.
 */
export function AppBar() {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    // acessibilidade: quem prefere menos animação fica sem o efeito
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let last = window.scrollY;
    let escondida = false;

    const aplicar = (esconder: boolean) => {
      if (esconder === escondida) return;
      escondida = esconder;
      el.classList.toggle('appbar--hidden', esconder);
    };

    const onScroll = () => {
      const y = window.scrollY;
      if (y <= 48) aplicar(false); // perto do topo: sempre revelada
      else if (y > last + 6) aplicar(true); // rolando pra baixo: esconde
      else if (y < last - 6) aplicar(false); // rolando pra cima: revela
      last = y;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className="appbar" ref={ref}>
      <div className="appbar__inner">
        <Link to="/" className="brand">
          <img src="/logo.jpg" alt="Texas Barbearia" />
          <span className="brand__name">
            Texas
            <small>Barbearia</small>
          </span>
        </Link>
        <Link to="/admin" className="btn btn--ghost btn--sm">
          Painel
        </Link>
      </div>
    </header>
  );
}
