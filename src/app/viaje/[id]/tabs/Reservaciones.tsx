import Link from 'next/link';
import { addReservation } from '../actions';
import { AddPanel, Empty, PanelHead, PLUS, RemoveButton, TripField, type Ctx } from './ui';
import { Icon } from '@/components/Brand';
import { ICON, STEP } from '@/lib/design';
import { RES_KINDS, money, when, type ResKind } from '@/lib/trips/organizer';

const KIND_ICON: Record<ResKind, string> = {
  hotel: ICON.hotel,
  restaurante: ICON.comer,
  transporte: 'M6 4h12a1 1 0 0 1 1 1v12H5V5a1 1 0 0 1 1-1zM5 11h14M8 20v-3M16 20v-3',
  tour: ICON.lugar,
  evento: 'M4 8a2 2 0 0 0 0 4v4h16v-4a2 2 0 0 0 0-4V4H4zM12 4v12',
  otro: ICON.dest,
};

export function Reservaciones({ trip, s, cur, reservations }: Ctx) {
  const taken = new Set(reservations.map((r) => r.place_id));
  const pending = s.places.filter((p) => (p.category === 'hotel' || p.category === 'comer') && !taken.has(p.id));
  const sorted = [...reservations].sort((a, b) => (a.starts_at ?? '9').localeCompare(b.starts_at ?? '9'));
  return (
    <>
      <PanelHead n={2} title="Reservaciones">
        Hospedaje, restaurantes, traslados y tours con su confirmación, en orden de fecha.
      </PanelHead>

      {pending.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          <p className="faint" style={{ margin: 0, fontSize: 13 }}>Del mapa, por reservar</p>
          {pending.map((p) => (
            <form key={p.id} action={addReservation} className="org-row" style={{ borderStyle: 'dashed' }}>
              <TripField id={trip.id} />
              <input type="hidden" name="kind" value={p.category === 'hotel' ? 'hotel' : 'restaurante'} />
              <input type="hidden" name="name" value={p.name} />
              <input type="hidden" name="place_id" value={p.id} />
              <span style={{ width: 10, height: 10, borderRadius: 99, background: STEP[p.category].c, flex: 'none' }} />
              <span style={{ flex: '1 1 200px' }}><Link href={`/lugar/${p.id}`} style={{ color: 'var(--text)', fontWeight: 600, textDecoration: 'none' }}>{p.name}</Link> <span className="muted" style={{ fontSize: 13 }}>· {p.kind} · {p.price_label}</span></span>
              <button type="submit" className="btn btn-sm" aria-label={`Ya reservé ${p.name}`}><Icon d={PLUS} size={16} />Ya reservé</button>
            </form>
          ))}
        </div>
      )}

      {sorted.length === 0 && pending.length === 0 && <Empty>Aún no hay reservaciones. Añade la primera abajo.</Empty>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {sorted.map((r) => (
          <article key={r.id} className="org-row" style={{ alignItems: 'flex-start' }}>
            <span style={{ flex: 'none', width: 44, height: 44, borderRadius: 13, display: 'grid', placeItems: 'center', color: 'var(--c)', background: 'color-mix(in srgb, var(--c) 14%, transparent)' }}><Icon d={KIND_ICON[r.kind]} size={20} /></span>
            <div style={{ flex: '1 1 240px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
              <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8 }}>
                <strong style={{ fontSize: 15 }}>{r.name}</strong>
                <span className="org-chip">{RES_KINDS[r.kind].n}</span>
              </div>
              <span className="muted" style={{ fontSize: 13 }}>
                {[when(r.starts_at), when(r.ends_at)].filter(Boolean).join(' → ') || 'Fecha por definir'}{r.address && <> · {r.address}</>}
              </span>
              {r.notes && <span className="faint" style={{ fontSize: 13 }}>{r.notes}</span>}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginLeft: 'auto' }}>
              <div style={{ textAlign: 'right' }}>
                {r.confirmation && <div style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace', letterSpacing: '.06em', fontWeight: 700 }}>{r.confirmation}</div>}
                {r.price != null && <div className="muted" style={{ fontSize: 13 }}>{money(r.price, cur)}</div>}
              </div>
              <RemoveButton trip={trip.id} tab="reservaciones" id={r.id} label={r.name} />
            </div>
          </article>
        ))}
      </div>

      <AddPanel label="Añadir reservación" action={addReservation} trip={trip.id} open={sorted.length === 0 && pending.length === 0}>
        <label className="field">Tipo
          <select name="kind" defaultValue="hotel">{Object.entries(RES_KINDS).map(([k, v]) => <option key={k} value={k}>{v.n}</option>)}</select>
        </label>
        <label className="field" style={{ gridColumn: '1 / -1' }}>Nombre<input name="name" required maxLength={120} placeholder="Hotel, restaurante, traslado…" /></label>
        <label className="field">Desde<input type="datetime-local" name="starts_at" /></label>
        <label className="field">Hasta<input type="datetime-local" name="ends_at" /></label>
        <label className="field">Confirmación<input name="confirmation" maxLength={40} /></label>
        <label className="field" style={{ gridColumn: '1 / -1' }}>Dirección<input name="address" maxLength={200} /></label>
        <label className="field">Precio total ({cur})<input name="price" inputMode="decimal" placeholder="0" /></label>
        <label className="field" style={{ gridColumn: '1 / -1' }}>Notas<textarea name="notes" maxLength={500} rows={2} /></label>
        <button type="submit" className="org-btn">Guardar reservación</button>
      </AddPanel>
    </>
  );
}
