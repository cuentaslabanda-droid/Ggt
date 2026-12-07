/** Se muestra si faltan las variables de Supabase, en lugar de fallar. */
export function SetupNotice() {
  return (
    <main style={{ maxWidth: 640, margin: '10vh auto', padding: 24, lineHeight: 1.6 }}>
      <h1 className="display" style={{ fontSize: 32, marginBottom: 12 }}>Falta conectar la base de datos</h1>
      <p className="muted">
        Copia <code>.env.example</code> como <code>.env.local</code> y pon la URL y la clave pública de tu proyecto de Supabase.
        Los pasos completos están en el README.
      </p>
    </main>
  );
}
