'use client';

/** Pantalla para errores del servidor (p. ej. la base de datos no responde). */
export default function Error({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main style={{ maxWidth: 640, margin: '12vh auto', padding: 24, lineHeight: 1.6 }}>
      <h1 className="display" style={{ fontSize: 32, marginBottom: 12 }}>Algo no cargó</h1>
      <p className="muted">
        No pudimos hablar con la base de datos. Revisa tu conexión y vuelve a intentarlo. Si eres quien administra el sitio,
        comprueba la URL y la clave de Supabase y que la migración esté aplicada.
      </p>
      {error.digest && <p className="faint" style={{ fontSize: 12 }}>Código: {error.digest}</p>}
      <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
        <button type="button" className="btn btn-primary" onClick={reset}>Reintentar</button>
        <a className="btn" href="/">Ir al inicio</a>
      </div>
    </main>
  );
}
