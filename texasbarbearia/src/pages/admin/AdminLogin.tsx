/** Tela de login do painel (aparece quando não há sessão admin) */
export default function AdminLogin({ onSignIn }: { onSignIn: () => void }) {
  return (
    <main
      className="container"
      style={{ display: 'grid', placeItems: 'center', minHeight: '100vh' }}
    >
      <div className="card center" style={{ width: '100%', maxWidth: 380 }}>
        <img
          src="/logo.jpg"
          alt=""
          width={64}
          height={64}
          style={{ borderRadius: '50%', marginBottom: 12 }}
        />
        <h1 style={{ fontSize: 19, margin: '0 0 4px' }}>Painel da Texas</h1>
        <p className="muted mb" style={{ fontSize: 14 }}>
          Área restrita ao dono do salão.
        </p>
        <button className="btn" onClick={onSignIn}>
          G · Entrar com Google
        </button>
        <p className="muted" style={{ fontSize: 11, marginTop: 14 }}>
          O acesso admin é liberado para o e-mail/cargo configurado no Firebase.
        </p>
      </div>
    </main>
  );
}
