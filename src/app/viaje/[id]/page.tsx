import Link from 'next/link';
import { notFound } from 'next/navigation';
import { updateTrip } from '../../actions';
import { Icon } from '@/components/Brand';
import { TopBar } from '@/components/TopBar';
import { TRIP_SELECT, getCatalog } from '@/lib/catalog';
import { ICON, NIGHTS, STEP, money } from '@/lib/design';
import { supabaseServer } from '@/lib/supabase/server';
import { STATUS, summarize } from '@/lib/trips/summary';
import type { Trip } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function TripPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ guardado?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const supabase = await supabaseServer();
  const { data } = await supabase.from('trips').select(TRIP_SELECT).eq('id', id).maybeSingle();
  if (!data) notFound();
  const trip = data as Trip;
  const catalog = await getCatalog();
  const s = summarize(trip, catalog);
  const rows = [
    ...(s.flightName ? [{ cat: 'vuelo' as const, n: `Vuelo MEX ⇄ ${s.city.iata} · ${s.flightName}`, d: 'Ida y vuelta, por persona', v: s.flight }] : []),
    ...s.places.map((p) => ({ cat: p.category, n: p.name, d: p.category === 'hotel' ? `${NIGHTS} noches · ${p.price_label}` : p.price_label ?? '', v: p.category === 'hotel' ? (p.price * NIGHTS) / 2 : p.price })),
  ];
  return (
    <>
      <TopBar current="mis-viajes" />
      <main style={{ maxWidth: 1100, margin: '0 auto', padding: 28, display: 'flex', flexWrap: 'wrap', gap: 24, alignItems: 'flex-start' }}>
        <div style={{ flex: '999 1 560px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 18 }}>
          <Link href="/mis-viajes" style={{ fontSize: 13 }}>← Mis viajes</Link>
          <div>
            <span style={{ fontSize: 12, fontWeight: 600, color: STATUS[trip.status].c }}>{STATUS[trip.status].n}</span>
            <h1 className="display" style={{ fontSize: 36, margin: '4px 0' }}>Tu viaje a {s.city.name}</h1>
            <p className="muted" style={{ margin: 0 }}>{s.city.country} · {s.steps} de 7 pasos listos</p>
          </div>
          <section className="card" style={{ overflow: 'hidden' }}>
            <h2 style={{ fontSize: 15, padding: '16px 20px', borderBottom: '1px solid var(--line)' }}>Lo que llevas</h2>
            {rows.length === 0 && <p className="muted" style={{ margin: 0, padding: 20 }}>Todavía no añades nada. <Link href="/">Elige vuelo, hotel y lugares en el mapa</Link>.</p>}
            {rows.map((r, i) => {
              const c = STEP[r.cat].c;
              return (
                <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 20px', borderBottom: '1px solid var(--line)' }}>
                  <span style={{ flex: 'none', width: 40, height: 40, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', background: c + '26', color: c }}><Icon d={ICON[r.cat]} /></span>
                  <span style={{ flex: 1, minWidth: 0 }}><strong style={{ display: 'block' }}>{r.n}</strong><span className="muted" style={{ fontSize: 13 }}>{r.d}</span></span>
                  <strong>{r.v ? money(r.v) : 'Gratis'}</strong>
                </div>
              );
            })}
          </section>
          <form action={updateTrip} className="card" style={{ padding: 20, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12, alignItems: 'end' }}>
            <input type="hidden" name="id" value={trip.id} />
            <label className="field">Llegada<input type="date" name="start_date" defaultValue={trip.start_date ?? ''} /></label>
            <label className="field">Salida<input type="date" name="end_date" defaultValue={trip.end_date ?? ''} /></label>
            <label className="field">Viajeros<input type="number" name="travelers" min={1} max={9} defaultValue={trip.travelers} /></label>
            <button type="submit" className="btn">Guardar</button>
            {sp.guardado && <p role="status" style={{ gridColumn: '1 / -1', margin: 0, color: '#99F6E4' }}>Guardado.</p>}
            {sp.error && <p role="alert" className="error" style={{ gridColumn: '1 / -1' }}>{sp.error}</p>}
          </form>
        </div>
        <aside className="card" style={{ flex: '1 1 300px', minWidth: 0, padding: 22, display: 'flex', flexDirection: 'column', gap: 14, position: 'sticky', top: 20 }}>
          <p style={{ margin: 0, fontSize: 12, textTransform: 'uppercase', letterSpacing: '.08em', color: 'var(--dest)' }}>Resumen</p>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}><span className="muted">Estimado por persona</span><strong className="display" style={{ fontSize: 26 }}>{money(s.total)}</strong></div>
          <div style={{ display: 'flex', justifyContent: 'space-between' }}><span className="muted">Total ({trip.travelers} viajeros)</span><strong>{money(s.total * trip.travelers)}</strong></div>
          <Link href="/" className="btn">Seguir planeando en el mapa</Link>
          <button type="button" disabled className="btn btn-primary">Pagar y reservar · próximamente</button>
          <p className="faint" style={{ margin: 0, fontSize: 12, lineHeight: 1.5 }}>El pago en línea se conecta en la siguiente fase. Precios de ejemplo en USD.</p>
        </aside>
      </main>
    </>
  );
}
