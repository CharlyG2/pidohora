import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="container page">
      <div className="empty card">
        <h1 className="h2">No encontramos esta página</h1>
        <p className="muted">Puede que el link esté mal escrito o que el negocio ya no esté en PidoHora.</p>
        <Link className="btn" href="/">
          Volver al inicio
        </Link>
      </div>
    </div>
  );
}
