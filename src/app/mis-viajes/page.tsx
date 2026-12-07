import Link from 'next/link';
import { deleteTrip } from '../actions';
import { TopBar } from '@/components/TopBar';
import { getCatalog, getMyTrips } from '@/lib/catalog';
import { STEP, STEP_ORDER, money } from '@/lib/design';
import { STATUS, dateRange, summarize } from '@/lib/trips/summary';
import type { Trip } from '@/lib/types';

export const metadata = { title: 'Mis viajes · Travesía' };
export const dynamic = 'force-dynamic';

const FILTERS: [string, string][] = [['todos', 'Todos'], ['booked', 'Próximos'], ['plan', 'En planeación'], ['idea', 'Ideas'], ['past', 'Pasados']];
const TONES = ['#1E2D4A', '#2A2240', '#2A1E2E', '#1C2A2A'];

export default async function MisViajes({ searchParams }: { searchParams: Promise<{ filtro?: string }> }) {
  const { filtro = 'todos' } = await searchParams;
  const [catalog, trips] = await Promise.all([getCatalog(), getMyTrips()]);
  const shown = trips.filter((t) => filtro === 'todos' || t.status === filtro);
  return (
    <>
      <TopBar current="mis-viajes" />
      <main style={{ maxWidth: 1200, margin: '0 auto', padding: 28, display: 'flex', flexDirection: 'column', gap: 20 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 16 }}>
          <div style={{ flex: '1 1 300px' }}>
            <h1 className="display" style={{ fontSize: 36, marginBottom: 6 }}>Mis viajes</h1>
            <p className="muted" style={{ margin: 0 }}>Todo lo que planeas, reservas y ya viviste, en un solo lugar.</p>
          </div>
          <Link href="/" className="btn btn-primary">+ Nuevo viaje</Link>
        </div>
        <nav aria-label="Filtrar viajes" style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
          {FILTERS.map(([k, n]) => {
            const on = filtro === k;
            const count = k === 'todos' ? trips.length : trips.filter((t) => t.status === k).length;
            return <Link key={k} href={k === 'todos' ? '/mis-viajes' : `/mis-viajes?filtro=${k}`} aria-current={on ? 'page' : undefined} style={{ height: 38, padding: '0 14px', borderRadius: 999, fontSize: 13, fontWeight: 600, display: 'flex', alignItems: 'center', gap: 6, textDecoration: 'none', border: `1px solid ${on ? '#2DD4BF' : 'var(--line-2)'}`, background: on ? '#2DD4BF' : 'transparent', color: on ? '#04211D' : '#CBD5E1' }}>{n}<span style={{ opacity: 0.7 }}>{count}</span></Link>;
          })}
        </nav>
        {shown.length === 0 ? (
          <div className="card" style={{ padding: 28, textAlign: 'center', borderStyle: 'dashed' }}>
            <p className="muted" style={{ margin: '0 0 14px' }}>{trips.length ? 'No hay viajes en este filtro.' : 'Aún no tienes viajes. Elige un destino en el globo y añade vuelos, hoteles y lugares.'}</p>
            <Link href="/" className="btn btn-primary">Explorar el mundo</Link>
          </div>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 14 }}>
            {shown.map((t, i) => <TripCard key={t.id} trip={t} tone={TONES[i % TONES.length]} s={summarize(t, catalog)} />)}
          </div>
        )}
      </main>
    </>
  );
}

function TripCard({ trip, s, tone }: { trip: Trip; s: ReturnType<typeof summarize>; tone: string }) {
  const st = STATUS[trip.status];
  return (
    <article className="card" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>
      <div style={{ height: 120, padding: 16, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 2, position: 'relative', background: tone }}>
        <span style={{ position: 'absolute', top: 14, left: 14, height: 26, padding: '0 10px', borderRadius: 999, fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center', background: '#0A0F1CCC', color: st.c }}>{st.n}</span>
        <span className="display" style={{ fontSize: 28, fontWeight: 700 }}>{s.city.name}</span>
        <span style={{ fontSize: 13, color: '#CBD5E1' }}>{s.city.country}</span>
      </div>
      <div style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 12, flex: 1 }}>
        <div className="muted" style={{ display: 'flex', justifyContent: 'space-between', gap: 12, fontSize: 13 }}><span>{dateRange(trip)}</span><span>{trip.travelers} {trip.travelers === 1 ? 'viajero' : 'viajeros'}</span></div>
        <div>
          <div style={{ display: 'flex', gap: 3 }} aria-hidden="true">
            {STEP_ORDER.map((k) => <span key={k} style={{ flex: 1, height: 6, borderRadius: 3, background: s.done.has(k) ? STEP[k].c : '#222D44' }} />)}
          </div>
          <span className="faint" style={{ display: 'block', marginTop: 6, fontSize: 12 }}>{s.steps === 7 ? 'Los 7 pasos listos' : `${s.steps} de 7 pasos listos`}</span>
        </div>
        <div style={{ marginTop: 'auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12, paddingTop: 12, borderTop: '1px solid var(--line)' }}>
          <span><span className="faint" style={{ display: 'block', fontSize: 11 }}>Estimado por persona</span><strong className="display" style={{ fontSize: 20 }}>{s.total ? money(s.total) : '—'}</strong></span>
          <span style={{ display: 'flex', gap: 6 }}>
            <form action={deleteTrip}><input type="hidden" name="id" value={trip.id} /><button type="submit" className="btn btn-sm" aria-label={`Borrar viaje a ${s.city.name}`}>Borrar</button></form>
            <Link href={`/viaje/${trip.id}`} className="btn btn-sm">Abrir</Link>
          </span>
        </div>
      </div>
    </article>
  );
}
