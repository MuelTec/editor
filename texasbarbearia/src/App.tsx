import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { Scissors, CalendarDays, Ticket, Star, type LucideIcon } from 'lucide-react';
import { useAuth } from './lib/auth';
import { InstallButton } from './components/InstallButton';

import Vitrine from './pages/Vitrine';
import Agendar from './pages/Agendar';
import MeusHorarios from './pages/MeusHorarios';
import Planos from './pages/Planos';
import Login from './pages/Login';

import AdminLogin from './pages/admin/AdminLogin';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminClientes from './pages/admin/AdminClientes';
import AdminCaixa from './pages/admin/AdminCaixa';
import AdminServicos from './pages/admin/AdminServicos';
import AdminPlanos from './pages/admin/AdminPlanos';
import AdminPagamentos from './pages/admin/AdminPagamentos';
import AdminAgenda from './pages/admin/AdminAgenda';
import AdminConfig from './pages/admin/AdminConfig';

/** Guarda de rota /admin/* — só role admin (com Firebase) */
function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { user, role, loading, demo, signInGoogle } = useAuth();
  if (loading) return <div className="container center" style={{ padding: 60 }}>Carregando…</div>;

  // Modo demo (sem .env): libera o painel pra poder cadastrar dados
  // (localStorage). A proteção real de admin só existe com Firebase configurado.
  if (demo) {
    return (
      <>
        <div className="demo-banner">
          Modo demo — dados só neste navegador. Configure o Firebase pra valer.
        </div>
        {children}
      </>
    );
  }

  if (!user) return <AdminLogin onSignIn={signInGoogle} />;
  if (role !== 'admin') {
    return (
      <div className="container center" style={{ padding: 40 }}>
        <div className="card">
          <h2>Sem permissão</h2>
          <p className="muted">Esta conta não é admin da Texas Barbearia.</p>
        </div>
      </div>
    );
  }
  return <>{children}</>;
}

function TabBar() {
  const { pathname } = useLocation();
  const tabs: { to: string; ico: LucideIcon; label: string }[] = [
    { to: '/', ico: Scissors, label: 'Início' },
    { to: '/agendar', ico: CalendarDays, label: 'Agendar' },
    { to: '/meus-horarios', ico: Ticket, label: 'Horários' },
    { to: '/planos', ico: Star, label: 'Planos' },
  ];
  return (
    <nav className="tabbar">
      {tabs.map((t) => (
        <a key={t.to} href={t.to} className={pathname === t.to ? 'is-active' : ''}>
          <span className="ico">
            <t.ico size={20} strokeWidth={2} />
          </span>
          {t.label}
        </a>
      ))}
    </nav>
  );
}

export default function App() {
  const { demo } = useAuth();
  const { pathname } = useLocation();
  const isAdmin = pathname.startsWith('/admin');

  return (
    <>
      {demo && <div className="demo-banner">Modo demo — Firebase ainda não configurado (.env)</div>}
      <Routes>
        <Route path="/" element={<Vitrine />} />
        <Route path="/agendar" element={<Agendar />} />
        <Route path="/meus-horarios" element={<MeusHorarios />} />
        <Route path="/planos" element={<Planos />} />
        <Route path="/login" element={<Login />} />

        <Route path="/admin" element={<RequireAdmin><AdminDashboard /></RequireAdmin>} />
        <Route path="/admin/clientes" element={<RequireAdmin><AdminClientes /></RequireAdmin>} />
        <Route path="/admin/caixa" element={<RequireAdmin><AdminCaixa /></RequireAdmin>} />
        <Route path="/admin/agenda" element={<RequireAdmin><AdminAgenda /></RequireAdmin>} />
        <Route path="/admin/servicos" element={<RequireAdmin><AdminServicos /></RequireAdmin>} />
        <Route path="/admin/planos" element={<RequireAdmin><AdminPlanos /></RequireAdmin>} />
        <Route path="/admin/pagamentos" element={<RequireAdmin><AdminPagamentos /></RequireAdmin>} />
        <Route path="/admin/config" element={<RequireAdmin><AdminConfig /></RequireAdmin>} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      {!isAdmin && <TabBar />}
      {!isAdmin && <InstallButton />}
    </>
  );
}
