import { Link } from 'react-router-dom';
import { MapPin, CalendarDays, Star } from 'lucide-react';
import { AppBar } from '../components/AppBar';
import { Carrossel } from '../components/Carrossel';

const HORARIOS = [
  ['Domingo', 'Fechado'],
  ['Segunda', 'Fechado'],
  ['Terça – Sábado', '09:00 – 12:00'],
  ['', '14:00 – 20:00'],
];

export default function Vitrine() {
  return (
    <>
      <AppBar />
      <main className="container">
        <section className="hero">
          <img className="hero__logo" src="/logo.jpg" alt="Logo Texas Barbearia" />
          <h1>Texas</h1>
          <p className="hero__tag">Excelência em estilo masculino</p>
          <div className="hero__meta">
            <span>
              <MapPin size={14} style={{ verticalAlign: '-2px' }} /> Bacuri •
              Imperatriz–MA
            </span>
            <span>EST. 2019</span>
          </div>
        </section>

        <Link to="/agendar" className="btn" style={{ marginBottom: 12 }}>
          <CalendarDays size={17} /> Agendar meu horário
        </Link>
        <Link to="/planos" className="btn btn--ghost" style={{ marginBottom: 8 }}>
          <Star size={17} /> Clube Texas (planos)
        </Link>

        <h2 className="section-title">Cortes em destaque</h2>
        <Carrossel />

        <h2 className="section-title">Horário de funcionamento</h2>
        <div className="card" style={{ paddingBlock: 6 }}>
          {HORARIOS.map(([dia, hora], i) => (
            <div className="info-row" key={i}>
              <span className="info-row__k">{dia || 'Almoço'}</span>
              <span className="info-row__v">{hora}</span>
            </div>
          ))}
        </div>

        <h2 className="section-title">Onde estamos</h2>
        <div className="card">
          <div className="info-row">
            <span className="info-row__k">Bairro</span>
            <span className="info-row__v">Bacuri, Imperatriz–MA</span>
          </div>
          <div className="info-row">
            <span className="info-row__k">Instagram</span>
            <a
              className="info-row__v"
              href="https://www.instagram.com/texasbarbeariia"
              target="_blank"
              rel="noreferrer"
            >
              @texasbarbeariia ↗
            </a>
          </div>
          <a
            className="btn btn--ghost mt"
            href="https://www.google.com/maps/search/texas+barbearia+bacuri+imperatriz"
            target="_blank"
            rel="noreferrer"
          >
            <MapPin size={17} /> Abrir no Google Maps
          </a>
        </div>

        <p className="center muted" style={{ fontSize: 12, margin: '28px 0 16px' }}>
          Instale o app: toque em <b>Compartilhar → Adicionar à Tela de Início</b>
        </p>
      </main>
    </>
  );
}
