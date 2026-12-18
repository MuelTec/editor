import { Link } from 'react-router-dom';
import { Ticket, Hourglass } from 'lucide-react';
import { AppBar } from '../components/AppBar';
import { useAuth } from '../lib/auth';

export default function MeusHorarios() {
  const { user, demo, signInGoogle, logout } = useAuth();

  return (
    <>
      <AppBar />
      <main className="container">
        <h1 style={{ fontSize: 22, margin: '24px 0 4px' }}>Meus horários</h1>

        {user ? (
          <>
            <div className="card mb">
              <div className="info-row">
                <span className="info-row__k">Conta</span>
                <span className="info-row__v">{user.email}</span>
              </div>
              <button className="btn btn--ghost mt" onClick={logout}>
                Sair
              </button>
            </div>
            <div className="card center muted">
              <Hourglass size={14} style={{ verticalAlign: '-2px' }} /> Seus
              próximos agendamentos e histórico aparecem aqui (Fase 1)
            </div>
          </>
        ) : (
          <>
            <p className="muted mb">
              Entre com Google para ver seu histórico, ou use o link enviado na
              confirmação do seu agendamento.
            </p>
            <button
              className="btn mb"
              disabled={demo}
              onClick={signInGoogle}
              style={{ background: '#fff' }}
            >
              G · Entrar com Google
            </button>
            {demo && (
              <p className="muted center" style={{ fontSize: 12 }}>
                Login disponível depois do setup do Firebase
              </p>
            )}
            <div className="card center muted mt">
              <Ticket size={14} style={{ verticalAlign: '-2px' }} /> Tem um
              link de agendamento? Cole aqui (Fase 1 — token por WhatsApp)
            </div>
            <Link to="/agendar" className="btn btn--ghost mt">
              Agendar sem conta
            </Link>
          </>
        )}
      </main>
    </>
  );
}
