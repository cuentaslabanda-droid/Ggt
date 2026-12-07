import { Brand } from '../Brand';

const RAIL = [
  ['Identidad', 'Google, Apple o tu correo', '#2DD4BF'],
  ['Verificación en dos pasos', 'Un código de tu app autenticadora', '#60A5FA'],
  ['Listo', 'Tu viaje aparece en Mis viajes', '#4ADE80'],
];

/** Panel izquierdo de las pantallas de acceso, con el paso actual resaltado. */
export function AuthAside({ phase }: { phase: number }) {
  return (
    <section style={{ flex: '1 1 460px', minWidth: 0, padding: '48px 56px', display: 'flex', flexDirection: 'column', gap: 40, background: '#0C1628', borderRight: '1px solid var(--line)' }}>
      <Brand />
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 20, maxWidth: 460 }}>
        <h2 className="display" style={{ fontSize: 44, lineHeight: 1.05, letterSpacing: '-0.03em' }}>Tu viaje, guardado y protegido.</h2>
        <p className="muted" style={{ margin: 0, fontSize: 16, lineHeight: 1.55 }}>Con tu cuenta tienes Mis viajes: tus destinos, precios e itinerario, también en el teléfono. Cada acceso se confirma en dos pasos para que nadie más pueda reservar a tu nombre.</p>
        <ol aria-label="Pasos de acceso" style={{ listStyle: 'none', margin: '12px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
          {RAIL.map(([n, d, c], i) => {
            const on = i === phase, past = i < phase;
            return (
              <li key={n} aria-current={on ? 'step' : undefined} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '12px 14px', borderRadius: 14, background: on ? c + '1A' : 'transparent', border: `1px solid ${on ? c + '80' : 'var(--line)'}`, opacity: on || past ? 1 : 0.6 }}>
                <span style={{ flex: 'none', width: 32, height: 32, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700, background: on || past ? c : 'transparent', color: on || past ? '#0A0F1C' : c, border: `1.5px solid ${c}` }}>{past ? '✓' : i + 1}</span>
                <span><strong style={{ display: 'block' }}>{n}</strong><span className="muted" style={{ fontSize: 12 }}>{d}</span></span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
