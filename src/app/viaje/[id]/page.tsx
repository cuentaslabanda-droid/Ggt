import Link from 'next/link';
import { notFound } from 'next/navigation';
import type { CSSProperties } from 'react';
import { updateTrip } from '../../actions';
import { Actividades } from './tabs/Actividades';
import { Checklist } from './tabs/Checklist';
import { Compras } from './tabs/Compras';
import { Costos } from './tabs/Costos';
import { Reservaciones } from './tabs/Reservaciones';
import { TabRail } from './tabs/TabRail';
import type { Ctx } from './tabs/ui';
import { Vuelos } from './tabs/Vuelos';
import { Icon } from '@/components/Brand';
import { TopBar } from '@/components/TopBar';
import { TRIP_SELECT, getCatalog } from '@/lib/catalog';
import { supabaseServer } from '@/lib/supabase/server';
import { TABS, isTab, money, type TabKey } from '@/lib/trips/organizer';
import { STATUS, dateRange, summarize } from '@/lib/trips/summary';
import type { Trip } from '@/lib/types';

export const dynamic = 'force-dynamic';

const PANELS: Record<TabKey, (c: Ctx) => React.ReactNode> = {
  vuelos: Vuelos, reservaciones: Reservaciones, checklist: Checklist, actividades: Actividades, costos: Costos, compras: Compras,
};

export default async function TripPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string; guardado?: string; error?: string }> }) {
  const { id } = await params;
  const sp = await searchParams;
  const tab: TabKey = isTab(sp.tab) ? sp.tab : 'vuelos';
  const supabase = await supabaseServer();
  const { data } = await supabase.from('trips').select(TRIP_SELECT).eq('id', id).maybeSingle();
  if (!data) notFound();
  const trip = data as Trip;

  const byTrip = (table: string, order: string) => supabase.from(table).select('*').eq('trip_id', id).order(order);
  const [catalog, { data: { user } }, fl, rs, ck, ac, ex, pu] = await Promise.all([
    getCatalog(),
    supabase.auth.getUser(),
    byTrip('trip_flights', 'depart_at'),
    byTrip('trip_reservations', 'starts_at'),
    byTrip('trip_checklist', 'created_at'),
    byTrip('trip_activities', 'at_time'),
    byTrip('trip_expenses', 'created_at'),
    byTrip('trip_purchases', 'created_at'),
  ]);
  const { data: profile } = await supabase.from('profiles').select('home_airport').eq('id', user?.id ?? '').maybeSingle();
  const num = <T,>(rows: T[] | null, keys: string[]) =>
    (rows ?? []).map((r) => ({ ...r, ...Object.fromEntries(keys.map((k) => [k, (r as Record<string, unknown>)[k] == null ? null : Number((r as Record<string, unknown>)[k])])) })) as T[];

  const s = summarize(trip, catalog);
  const ctx: Ctx = {
    trip, s, catalog, cur: trip.currency ?? 'USD', home: profile?.home_airport ?? 'MEX',
    flights: num(fl.data, ['price']), reservations: num(rs.data, ['price']), checklist: ck.data ?? [],
    activities: ac.data ?? [], expenses: num(ex.data, ['amount']), purchases: num(pu.data, ['price']),
  };
  const costTotal = [...ctx.flights.map((f) => f.price), ...ctx.reservations.map((r) => r.price), ...ctx.purchases.filter((p) => p.bought).map((p) => p.price), ...ctx.expenses.map((e) => e.amount)]
    .reduce<number>((a, v) => a + (v ?? 0), 0);
  const badge: Record<TabKey, string> = {
    vuelos: String(ctx.flights.length || ''),
    reservaciones: String(ctx.reservations.length || ''),
    checklist: ctx.checklist.length ? `${ctx.checklist.filter((c) => c.done).length}/${ctx.checklist.length}` : '',
    actividades: String(ctx.activities.length || ''),
    costos: costTotal ? money(costTotal, ctx.cur) : '',
    compras: String(ctx.purchases.filter((p) => !p.bought).length || ''),
  };
  const active = TABS.find((t) => t.key === tab)!;

  return (
    <>
      <TopBar current="mis-viajes" />
      <main style={{ maxWidth: 1180, margin: '0 auto', padding: '24px 20px 60px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        <Link href="/mis-viajes" style={{ fontSize: 13, alignSelf: 'flex-start' }}>← Mis viajes</Link>

        <header style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 16 }}>
          <div>
            <span style={{ fontSize: 12, fontWeight: 700, letterSpacing: '.06em', textTransform: 'uppercase', color: STATUS[trip.status].c }}>{STATUS[trip.status].n}</span>
            <h1 className="display" style={{ fontSize: 'clamp(30px, 5vw, 42px)', margin: '4px 0 6px' }}>{s.city.name}</h1>
            <p className="muted" style={{ margin: 0 }}>{s.city.country} · {dateRange(trip)} · {trip.travelers} {trip.travelers === 1 ? 'viajero' : 'viajeros'}</p>
          </div>
          <Link href="/" className="btn btn-sm">Seguir planeando en el mapa</Link>
        </header>

        <details className="card" open={!trip.start_date || !!sp.error}>
          <summary style={{ cursor: 'pointer', padding: '14px 18px', fontWeight: 600 }}>Fechas, viajeros y moneda</summary>
          <form action={updateTrip} style={{ padding: '0 18px 18px', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, alignItems: 'end' }}>
            <input type="hidden" name="id" value={trip.id} />
            <input type="hidden" name="tab" value={tab} />
            <label className="field">Llegada<input type="date" name="start_date" defaultValue={trip.start_date ?? ''} /></label>
            <label className="field">Regreso<input type="date" name="end_date" defaultValue={trip.end_date ?? ''} /></label>
            <label className="field">Viajeros<input type="number" name="travelers" min={1} max={9} defaultValue={trip.travelers} /></label>
            <label className="field">Moneda
              <select name="currency" defaultValue={ctx.cur}><option value="MXN">MXN · Peso</option><option value="USD">USD · Dólar</option><option value="EUR">EUR · Euro</option></select>
            </label>
            <button type="submit" className="btn">Guardar</button>
          </form>
        </details>
        {sp.guardado && <p role="status" style={{ margin: 0, color: '#99F6E4' }}>Guardado.</p>}
        {sp.error && <p role="alert" className="error" style={{ fontSize: 14 }}>{sp.error}</p>}

        <TabRail>
          {TABS.map((t) => (
            <Link key={t.key} href={`/viaje/${trip.id}?tab=${t.key}#organizador`} scroll={false} className="org-tab" aria-current={t.key === tab ? 'page' : undefined} style={{ '--c': t.c } as CSSProperties}>
              <span className="ico"><Icon d={t.icon} size={18} /></span>
              {t.n}
              {badge[t.key] && <span className="badge">{badge[t.key]}</span>}
            </Link>
          ))}
        </TabRail>

        <section aria-label={active.n} className="org-panel" style={{ '--c': active.c } as CSSProperties}>
          {PANELS[tab](ctx)}
        </section>
      </main>
    </>
  );
}
