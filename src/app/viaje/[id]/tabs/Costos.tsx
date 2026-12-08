import { addExpense } from '../actions';
import { AddPanel, Empty, PanelHead, RemoveButton, type Ctx } from './ui';
import { money as usd } from '@/lib/design';
import { COST_CATS, LEGS, RES_KINDS, money, when, type CostCat } from '@/lib/trips/organizer';

interface Line { key: string; cat: CostCat; concept: string; amount: number; from: string; expenseId?: string; date?: string | null }

export function Costos({ trip, s, cur, flights, reservations, purchases, expenses }: Ctx) {
  const lines: Line[] = [
    ...flights.filter((f) => f.price != null).map((f) => ({ key: f.id, cat: 'vuelo' as const, concept: `${LEGS[f.leg]} ${f.from_iata}–${f.to_iata}`, amount: f.price!, from: 'Vuelos', date: f.depart_at })),
    ...reservations.filter((r) => r.price != null).map((r) => ({ key: r.id, cat: RES_KINDS[r.kind].cost, concept: r.name, amount: r.price!, from: 'Reservaciones', date: r.starts_at })),
    ...purchases.filter((p) => p.bought && p.price != null).map((p) => ({ key: p.id, cat: 'compras' as const, concept: p.item, amount: p.price!, from: 'Compras' })),
    ...expenses.map((e) => ({ key: e.id, cat: e.category, concept: e.concept, amount: Number(e.amount), from: 'Gasto', expenseId: e.id, date: e.spent_on })),
  ];
  const total = lines.reduce((a, l) => a + l.amount, 0);
  const byCat = (Object.keys(COST_CATS) as CostCat[])
    .map((c) => ({ c, v: lines.filter((l) => l.cat === c).reduce((a, l) => a + l.amount, 0) }))
    .filter((x) => x.v > 0)
    .sort((a, b) => b.v - a.v);
  const per = total / Math.max(1, trip.travelers);

  return (
    <>
      <PanelHead n={5} title="Costos">
        Suma lo que tiene precio en Vuelos, Reservaciones y Compras, más los gastos que anotes aquí. Montos en {cur}.
      </PanelHead>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 12 }}>
        <Stat label="Total del viaje" value={money(total, cur)} big />
        <Stat label={`Por persona (${trip.travelers})`} value={money(per, cur)} />
        <Stat label="Estimado del mapa" value={`${usd(s.total)} USD`} note="Por persona, precios de ejemplo" />
      </div>

      {total > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div role="img" aria-label={'Desglose: ' + byCat.map((x) => `${COST_CATS[x.c].n} ${Math.round((x.v / total) * 100)}%`).join(', ')} style={{ display: 'flex', height: 14, borderRadius: 99, overflow: 'hidden', gap: 2, background: 'var(--panel-2)' }}>
            {byCat.map((x) => <span key={x.c} style={{ width: `${(x.v / total) * 100}%`, background: COST_CATS[x.c].c }} />)}
          </div>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: '8px 18px' }}>
            {byCat.map((x) => (
              <li key={x.c} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
                <span style={{ width: 10, height: 10, borderRadius: 3, background: COST_CATS[x.c].c }} />
                <span className="muted">{COST_CATS[x.c].n}</span>
                <strong>{money(x.v, cur)}</strong>
                <span className="faint">{Math.round((x.v / total) * 100)}%</span>
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <Empty>Todavía no hay costos. Pon precio a tus vuelos y reservaciones, o anota un gasto abajo.</Empty>
      )}

      {lines.length > 0 && (
        <div style={{ borderRadius: 16, border: '1px solid var(--line)', overflow: 'hidden' }}>
          {[...lines].sort((a, b) => b.amount - a.amount).map((l) => (
            <div key={l.key} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', borderBottom: '1px solid var(--line)', background: 'var(--panel-2)' }}>
              <span style={{ width: 4, alignSelf: 'stretch', borderRadius: 4, background: COST_CATS[l.cat].c, flex: 'none' }} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <strong style={{ display: 'block', fontWeight: 600 }}>{l.concept}</strong>
                <span className="faint" style={{ fontSize: 12 }}>{COST_CATS[l.cat].n}{l.from !== COST_CATS[l.cat].n ? ` · ${l.from}` : ''}{l.date ? ` · ${when(l.date, false)}` : ''}</span>
              </span>
              <strong style={{ flex: 'none', fontVariantNumeric: 'tabular-nums' }}>{money(l.amount, cur)}</strong>
              {l.expenseId ? <RemoveButton trip={trip.id} tab="costos" id={l.expenseId} label={l.concept} /> : <span style={{ width: 36, flex: 'none' }} />}
            </div>
          ))}
        </div>
      )}

      <AddPanel label="Anotar gasto" action={addExpense} trip={trip.id}>
        <label className="field">Categoría
          <select name="category" defaultValue="comida">{Object.entries(COST_CATS).map(([k, v]) => <option key={k} value={k}>{v.n}</option>)}</select>
        </label>
        <label className="field" style={{ gridColumn: '1 / -1' }}>Concepto<input name="concept" required maxLength={120} placeholder="Cena en Alfama" /></label>
        <label className="field">Monto ({cur})<input name="amount" required inputMode="decimal" placeholder="0" /></label>
        <label className="field">Fecha<input type="date" name="spent_on" /></label>
        <button type="submit" className="org-btn">Anotar</button>
      </AddPanel>

      <button type="button" disabled className="btn" style={{ alignSelf: 'flex-start' }}>Pagar y reservar en línea · próximamente</button>
    </>
  );
}

function Stat({ label, value, note, big }: { label: string; value: string; note?: string; big?: boolean }) {
  return (
    <div style={{ padding: 16, borderRadius: 16, background: big ? 'color-mix(in srgb, var(--c) 10%, var(--panel-2))' : 'var(--panel-2)', border: `1px solid ${big ? 'color-mix(in srgb, var(--c) 40%, transparent)' : 'var(--line)'}` }}>
      <div className="faint" style={{ fontSize: 12 }}>{label}</div>
      <div className="display" style={{ fontSize: big ? 30 : 24, fontWeight: 700, marginTop: 4, color: big ? 'color-mix(in srgb, var(--c) 80%, white)' : 'var(--text)' }}>{value}</div>
      {note && <div className="faint" style={{ fontSize: 12, marginTop: 2 }}>{note}</div>}
    </div>
  );
}
