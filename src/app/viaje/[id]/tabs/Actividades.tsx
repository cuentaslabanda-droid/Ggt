import Link from 'next/link';
import { addActivity } from '../actions';
import { AddPanel, PanelHead, RemoveButton, type Ctx } from './ui';
import { NIGHTS, STEP } from '@/lib/design';
import { when } from '@/lib/trips/organizer';

/** Mismo reparto por días que el organizador del mapa, para que coincidan. */
const SPREAD = [2, 3, 4, 1, 5];

export function Actividades({ trip, s, activities }: Ctx) {
  const span = trip.start_date && trip.end_date
    ? Math.round((+new Date(trip.end_date) - +new Date(trip.start_date)) / 86400000) + 1
    : NIGHTS + 1;
  const total = Math.min(30, Math.max(1, span, ...activities.map((a) => a.day)));
  const dateOf = (d: number) => {
    if (!trip.start_date) return null;
    const x = new Date(trip.start_date + 'T12:00:00');
    x.setDate(x.getDate() + d - 1);
    return when(x.toISOString().slice(0, 10), false);
  };
  const fromMap = s.places.filter((p) => p.category !== 'hotel').map((p, i) => {
    const item = trip.trip_items.find((t) => t.place_id === p.id);
    return { p, day: Math.min(total, item?.day ?? SPREAD[i % SPREAD.length]) };
  });
  const days = Array.from({ length: total }, (_, i) => i + 1);

  return (
    <>
      <PanelHead n={4} title="Actividades">
        {total} días{trip.start_date ? '' : ' (pon las fechas del viaje para ver el calendario)'}. Los lugares del mapa aparecen con su color.
      </PanelHead>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 12 }}>
        {days.map((d) => {
          const mine = activities.filter((a) => a.day === d).sort((a, b) => (a.at_time ?? '99').localeCompare(b.at_time ?? '99'));
          const map = fromMap.filter((m) => m.day === d);
          return (
            <section key={d} style={{ display: 'flex', flexDirection: 'column', gap: 8, padding: 14, borderRadius: 16, background: 'var(--panel-2)', border: '1px solid var(--line)', minHeight: 140 }}>
              <h3 style={{ fontSize: 14, display: 'flex', alignItems: 'baseline', gap: 8 }}>
                <span className="display" style={{ color: 'var(--c)', fontSize: 18 }}>Día {d}</span>
                {dateOf(d) && <span className="faint" style={{ fontWeight: 500, fontSize: 13 }}>{dateOf(d)}</span>}
              </h3>
              {mine.map((a) => (
                <div key={a.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 8, padding: '8px 10px', borderRadius: 12, background: 'color-mix(in srgb, var(--c) 9%, transparent)', borderLeft: '3px solid var(--c)' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontWeight: 600 }}>{a.at_time && <span style={{ color: 'var(--c)', marginRight: 6, fontVariantNumeric: 'tabular-nums' }}>{a.at_time.slice(0, 5)}</span>}{a.title}</div>
                    {a.notes && <div className="faint" style={{ fontSize: 12, marginTop: 2 }}>{a.notes}</div>}
                  </div>
                  <RemoveButton trip={trip.id} tab="actividades" id={a.id} label={a.title} />
                </div>
              ))}
              {map.map(({ p }) => (
                <Link key={p.id} href={`/lugar/${p.id}`} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 12, textDecoration: 'none', color: 'var(--text)', background: 'var(--panel)', borderLeft: `3px solid ${STEP[p.category].c}` }}>
                  <span style={{ flex: 1, minWidth: 0 }}>{p.name}</span>
                  <span style={{ fontSize: 11, fontWeight: 600, color: STEP[p.category].c }}>{STEP[p.category].n}</span>
                </Link>
              ))}
              {!mine.length && !map.length && <span className="faint" style={{ fontSize: 13, padding: '4px 2px' }}>Día libre</span>}
            </section>
          );
        })}
      </div>

      <AddPanel label="Añadir actividad" action={addActivity} trip={trip.id}>
        <label className="field">Día
          <select name="day" defaultValue="1">{days.map((d) => <option key={d} value={d}>Día {d}{dateOf(d) ? ` · ${dateOf(d)}` : ''}</option>)}</select>
        </label>
        <label className="field">Hora<input type="time" name="at_time" /></label>
        <label className="field" style={{ gridColumn: '1 / -1' }}>Qué vas a hacer<input name="title" required maxLength={120} placeholder="Tranvía 28 al castillo" /></label>
        <label className="field" style={{ gridColumn: '1 / -1' }}>Notas<textarea name="notes" maxLength={500} rows={2} /></label>
        <button type="submit" className="org-btn">Añadir actividad</button>
      </AddPanel>
    </>
  );
}
