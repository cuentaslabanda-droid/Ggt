import { addPurchase, togglePurchase } from '../actions';
import { AddPanel, Empty, PanelHead, RemoveButton, TICK, TripField, type Ctx } from './ui';
import { Icon } from '@/components/Brand';
import { money } from '@/lib/trips/organizer';

export function Compras({ trip, cur, purchases }: Ctx) {
  const pending = purchases.filter((p) => !p.bought);
  const bought = purchases.filter((p) => p.bought);
  const sum = (xs: typeof purchases) => xs.reduce((a, p) => a + (p.price ?? 0), 0);
  return (
    <>
      <PanelHead n={6} title="Compras">
        {purchases.length ? `${pending.length} por comprar · ${bought.length} ${bought.length === 1 ? 'comprada' : 'compradas'}. Lo comprado con precio se suma a Costos.` : 'Lo que quieres comprar para el viaje o durante él: recuerdos, regalos, lo que falta en la maleta.'}
      </PanelHead>

      {purchases.length > 0 && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <span className="org-chip" style={{ height: 32, padding: '0 14px' }}>Presupuesto pendiente · {money(sum(pending), cur)}</span>
          <span className="org-chip" style={{ height: 32, padding: '0 14px' }}>Ya gastado · {money(sum(bought), cur)}</span>
        </div>
      )}

      {purchases.length === 0 && <Empty>Tu lista de compras está vacía.</Empty>}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
        {[...pending, ...bought].map((p) => (
          <div key={p.id} className="org-row" style={{ opacity: p.bought ? 0.7 : 1 }}>
            <form action={togglePurchase}>
              <TripField id={trip.id} />
              <input type="hidden" name="id" value={p.id} />
              <input type="hidden" name="bought" value={String(!p.bought)} />
              <button type="submit" className="org-check" aria-pressed={p.bought} aria-label={`${p.bought ? 'Marcar como pendiente' : 'Marcar como comprado'}: ${p.item}`}>
                {p.bought && <Icon d={TICK} size={15} width={3} />}
              </button>
            </form>
            <span style={{ flex: '1 1 180px', minWidth: 0 }}>
              <strong style={{ display: 'block', fontWeight: 600, textDecoration: p.bought ? 'line-through' : undefined }}>{p.item}</strong>
              {(p.store || p.for_whom) && <span className="faint" style={{ fontSize: 12 }}>{[p.store, p.for_whom && `para ${p.for_whom}`].filter(Boolean).join(' · ')}</span>}
            </span>
            {p.price != null && <strong style={{ fontVariantNumeric: 'tabular-nums' }}>{money(p.price, cur)}</strong>}
            <RemoveButton trip={trip.id} tab="compras" id={p.id} label={p.item} />
          </div>
        ))}
      </div>

      <AddPanel label="Añadir a compras" action={addPurchase} trip={trip.id} open={purchases.length === 0}>
        <label className="field" style={{ gridColumn: '1 / -1' }}>Qué<input name="item" required maxLength={120} placeholder="Azulejos pintados a mano" /></label>
        <label className="field">Dónde<input name="store" maxLength={80} placeholder="Tienda o barrio" /></label>
        <label className="field">Para quién<input name="for_whom" maxLength={60} placeholder="Mamá" /></label>
        <label className="field">Precio aprox. ({cur})<input name="price" inputMode="decimal" placeholder="0" /></label>
        <button type="submit" className="org-btn">Añadir</button>
      </AddPanel>
    </>
  );
}
