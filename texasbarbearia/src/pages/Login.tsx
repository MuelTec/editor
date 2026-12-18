import { AppBar } from '../components/AppBar';
import { useAuth } from '../lib/auth';

export default function Login() {
  const { signInGoogle, demo, user, logout } = useAuth();

  return (
    <>
      <AppBar />
      <main className="container" style={{ paddingTop: 48 }}>
        <div className="card center">
          <img
            src="/logo.jpg"
            alt=""
            width={72}
            height={72}
            style={{ borderRadius: '50%', marginBottom: 14 }}
          />
          <h1 style={{ fontSize: 20, margin: '0 0 6px' }}>Entrar na Texas</h1>
          <p className="muted mb" style={{ fontSize: 14 }}>
            Uma vez logado, você vê seus agendamentos e histórico.
          </p>

          {user ? (
            <>
              <p className="mb" style={{ fontSize: 14 }}>
                Conectado como <b>{user.email}</b>
              </p>
              <button className="btn btn--ghost" onClick={logout}>
                Sair
              </button>
            </>
          ) : (
            <>
              <button className="btn" disabled={demo} onClick={signInGoogle}>
                G · Continuar com Google
              </button>
              {demo && (
                <p className="muted" style={{ fontSize: 12, marginTop: 12 }}>
                  Disponível após configurar o Firebase (.env)
                </p>
              )}
            </>
          )}
        </div>
      </main>
    </>
  );
}
