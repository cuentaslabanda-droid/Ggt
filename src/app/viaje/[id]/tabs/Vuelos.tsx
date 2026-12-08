import { addFlight } from '../actions';
import { AddPanel, Empty, PanelHead, RemoveButton, type Ctx } from './ui';
import { Icon } from '@/components/Brand';
import { ICON, money as usd } from '@/lib/design';
import { LEGS, money, when } from '@/lib/trips/organizer';

export function Vuelos({ trip, s, cur, home, flights }: Ctx) {
  const dest = s.city.iata ?? '';
  const hasIda = flights.some((f) => f.leg === 'ida');
  const next = hasIda ? { leg: 'vuelta', from: dest, to: home } : { leg: 'ida', from: home, to: dest };
  return (
    <>
      <PanelHead n={1} title="Vuelos">
        {flights.length ? `${flights.length} ${flights.length === 1 ? 'vuelo' : 'vuelos'} en tu itinerario. Las horas son locales de cada aeropuerto.` : 'Guarda aquí tus vuelos con su código de reservación para tenerlos a la mano.'}
      </PanelHead>

      {flights.length === 0 && (
        <Empty>
          Aún no hay vuelos.{s.flightName && <> En el mapa elegiste <strong style={{ color: 'var(--text)' }}>{s.flightName}</strong>, desde {usd(s.flight)} por persona (precio de ejemplo).</>}
        </Empty>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        {flights.map((f) => (
          <article key={f.id} style={{ display: 'flex', flexWrap: 'wrap', borderRadius: 16, overflow: 'hidden', border: '1px solid var(--line)', background: 'var(--panel-2)' }}>
            <div style={{ flex: '999 1 300px', padding: '18px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span className="org-chip">{LEGS[f.leg]}</span>
                <span className="muted" style={{ fontSize: 13 }}>{[f.airline, f.flight_number].filter(Boolean).join(' · ') || 'Aerolínea por definir'}</span>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr auto 1fr', alignItems: 'center', gap: 14 }}>
                <div>
                  <div className="display" style={{ fontSize: 34, fontWeight: 700, lineHeight: 1 }}>{f.from_iata}</div>
                  <div className="muted" style={{ fontSize: 13, marginTop: 6 }}>{when(f.depart_at) ?? 'Salida por definir'}</div>
                </div>
                <div aria-hidden="true" style={{ display: 'flex', alignItems: 'center', gap: 6, color: 'var(--c)' }}>
                  <span style={{ width: 34, borderTop: '2px dashed currentColor', opacity: 0.5 }} />
                  <Icon d={ICON.vuelo} size={20} />
                  <span style={{ width: 34, borderTop: '2px dashed currentColor', opacity: 0.5 }} />
                </div>
                <div style={{ textAlign: 'right' }}>
                  <div className="display" style={{ fontSize: 34, fontWeight: 700, lineHeight: 1 }}>{f.to_iata}</div>
                  <div className="muted" style={{ fontSize: 13, marginTop: 6 }}>{when(f.arrive_at) ?? 'Llegada por definir'}</div>
                </div>
              </div>
            </div>
            {/* Talón del pase, separado por una línea perforada */}
            <div style={{ flex: '1 1 180px', padding: '18px 20px', borderLeft: '2px dashed var(--line-2)', display: 'flex', flexDirection: 'column', gap: 8, justifyContent: 'center', background: 'color-mix(in srgb, var(--c) 5%, transparent)' }}>
              <Stub label="Reservación" value={f.confirmation} mono />
              <Stub label="Asiento" value={f.seat} />
              <Stub label="Precio" value={f.price != null ? money(f.price, cur) : null} />
              <div style={{ alignSelf: 'flex-end' }}><RemoveButton trip={trip.id} tab="vuelos" id={f.id} label={`vuelo ${f.from_iata}–${f.to_iata}`} /></div>
            </div>
          </article>
        ))}
      </div>

      <AddPanel label="Añadir vuelo" action={addFlight} trip={trip.id} open={flights.length === 0}>
        <label className="field">Tramo
          <select name="leg" defaultValue={next.leg}>{Object.entries(LEGS).map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
        </label>
        <label className="field">Desde<input name="from_iata" defaultValue={next.from} required maxLength={3} placeholder="MEX" autoCapitalize="characters" style={{ textTransform: 'uppercase' }} /></label>
        <label className="field">Hacia<input name="to_iata" defaultValue={next.to} required maxLength={3} placeholder="LIS" autoCapitalize="characters" style={{ textTransform: 'uppercase' }} /></label>
        <label className="field">Aerolínea<input name="airline" maxLength={60} placeholder="Aeroméxico" /></label>
        <label className="field">Número de vuelo<input name="flight_number" maxLength={12} placeholder="AM 1" /></label>
        <label className="field">Sale<input type="datetime-local" name="depart_at" /></label>
        <label className="field">Llega<input type="datetime-local" name="arrive_at" /></label>
        <label className="field">Código de reservación<input name="confirmation" maxLength={20} placeholder="ABC123" /></label>
        <label className="field">Asiento<input name="seat" maxLength={10} placeholder="24A" /></label>
        <label className="field">Precio total ({cur})<input name="price" inputMode="decimal" placeholder="0" /></label>
        <button type="submit" className="org-btn">Guardar vuelo</button>
      </AddPanel>
    </>
  );
}

function Stub({ label, value, mono }: { label: string; value: string | null; mono?: boolean }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, fontSize: 13 }}>
      <span className="faint">{label}</span>
      <strong style={{ fontFamily: mono ? 'ui-monospace, SFMono-Regular, Menlo, monospace' : undefined, letterSpacing: mono ? '.08em' : undefined, color: value ? 'var(--text)' : 'var(--faint)' }}>{value ?? '—'}</strong>
    </div>
  );
}
