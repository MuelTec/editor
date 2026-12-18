import { useEffect, useRef, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  CalendarDays,
  Users,
  Wallet,
  Scissors,
  Star,
  CreditCard,
  Settings,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../../lib/auth';

const TABS: { to: string; label: string; end?: boolean; ico: LucideIcon }[] = [
  { to: '/admin', label: 'Dashboard', end: true, ico: LayoutDashboard },
  { to: '/admin/agenda', label: 'Agenda', ico: CalendarDays },
  { to: '/admin/clientes', label: 'Clientes', ico: Users },
  { to: '/admin/caixa', label: 'Caixa', ico: Wallet },
  { to: '/admin/servicos', label: 'Serviços', ico: Scissors },
  { to: '/admin/planos', label: 'Planos', ico: Star },
  { to: '/admin/pagamentos', label: 'Pagamentos', ico: CreditCard },
  { to: '/admin/config', label: 'Config', ico: Settings },
];

/**
 * Shell do painel: menu lateral fixo em todas as telas.
 * - Colapsado (68px, só ícones); expande no hover mostrando os nomes.
 * - Efeito Reveal: some ao rolar pra baixo, volta ao subir.
 * - No toque (sem mouse), toque na logo expande/recolhe.
 */
export function AdminShell({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const sideRef = useRef<HTMLElement>(null);
  const [aberto, setAberto] = useState(false);

  /* ---------- efeito Reveal ---------- */
  useEffect(() => {
    const el = sideRef.current;
    if (!el) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    let last = window.scrollY;
    let escondida = false;
    const aplicar = (esconder: boolean) => {
      if (esconder === escondida) return;
      escondida = esconder;
      el.classList.toggle('admin-side--hidden', esconder);
    };

    const onScroll = () => {
      const y = window.scrollY;
      if (y <= 48) aplicar(false);
      else if (y > last + 6) aplicar(true); // rolando pra baixo: esconde
      else if (y < last - 6) aplicar(false); // rolando pra cima: revela
      last = y;
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  /* ---------- fecha a expansão ao tocar fora (mobile) ---------- */
  useEffect(() => {
    if (!aberto) return;
    const fora = (e: TouchEvent | MouseEvent) => {
      if (sideRef.current && !sideRef.current.contains(e.target as Node)) {
        setAberto(false);
      }
    };
    document.addEventListener('mousedown', fora);
    document.addEventListener('touchstart', fora);
    return () => {
      document.removeEventListener('mousedown', fora);
      document.removeEventListener('touchstart', fora);
    };
  }, [aberto]);

  const sair = async () => {
    await logout();
    nav('/');
  };

  const item = (t: (typeof TABS)[number]) => (
    <NavLink
      key={t.to}
      to={t.to}
      end={t.end}
      title={t.label}
      onClick={() => setAberto(false)}
      className={({ isActive }) => (isActive ? 'is-active' : undefined)}
    >
      <span className="admin-ico">
        <t.ico size={20} strokeWidth={2} />
      </span>
      <span className="admin-side__label">{t.label}</span>
    </NavLink>
  );

  return (
    <div className="admin-layout">
      {/* ---- Menu lateral (sempre) ---- */}
      <aside
        ref={sideRef}
        className={aberto ? 'admin-side is-open' : 'admin-side'}
        aria-label="Menu do painel"
      >
        <button
          type="button"
          className="admin-side__brand"
          aria-expanded={aberto}
          aria-label={aberto ? 'Recolher menu' : 'Expandir menu'}
          onClick={() => setAberto((v) => !v)}
        >
          <img src="/logo.jpg" alt="" />
          <span>
            Painel
            <small>Texas Barbearia</small>
          </span>
        </button>

        <nav className="admin-side__nav">{TABS.map(item)}</nav>

        <div className="admin-side__foot">
          {user && <div className="admin-side__mail">{user.email}</div>}
          <button className="btn btn--ghost btn--sm" onClick={sair}>
            Sair
          </button>
        </div>
      </aside>

      <div className="container container--wide">
        <h1 style={{ fontSize: 22, margin: '14px 0 4px' }}>{title}</h1>
        {user && (
          <p className="muted admin-mail" style={{ fontSize: 12, marginTop: 0 }}>
            {user.email}
          </p>
        )}

        {children}
      </div>
    </div>
  );
}
