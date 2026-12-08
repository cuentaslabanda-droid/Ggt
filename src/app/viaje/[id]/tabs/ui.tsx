import type { ReactNode } from 'react';
import { removeRow } from '../actions';
import { Icon } from '@/components/Brand';
import type { Catalog, Trip } from '@/lib/types';
import type { summarize } from '@/lib/trips/summary';
import type { Activity, CheckItem, Currency, Expense, Flight, Purchase, Reservation, TabKey } from '@/lib/trips/organizer';

export interface Ctx {
  trip: Trip;
  s: ReturnType<typeof summarize>;
  catalog: Catalog;
  cur: Currency;
  home: string;
  flights: Flight[];
  reservations: Reservation[];
  checklist: CheckItem[];
  activities: Activity[];
  expenses: Expense[];
  purchases: Purchase[];
}

export const PLUS = 'M12 5v14M5 12h14';
export const TRASH = 'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3';
export const TICK = 'M5 12.5l4.5 4.5L19 7.5';

/** Campo oculto que identifica el viaje en cada formulario. */
export const TripField = ({ id }: { id: string }) => <input type="hidden" name="trip_id" value={id} />;

export function RemoveButton({ trip, tab, id, label }: { trip: string; tab: TabKey; id: string; label: string }) {
  return (
    <form action={removeRow}>
      <TripField id={trip} />
      <input type="hidden" name="tab" value={tab} />
      <input type="hidden" name="id" value={id} />
      <button type="submit" className="org-icon-btn" aria-label={`Quitar ${label}`} title="Quitar"><Icon d={TRASH} size={16} /></button>
    </form>
  );
}

/** Formulario plegable para añadir; se abre solo cuando la lista está vacía. */
export function AddPanel({ label, action, trip, open, children }: { label: string; action: (fd: FormData) => Promise<void>; trip: string; open?: boolean; children: ReactNode }) {
  return (
    <details className="org-add" open={open}>
      <summary><Icon d={PLUS} size={18} />{label}</summary>
      <form action={action} className="org-form">
        <TripField id={trip} />
        {children}
      </form>
    </details>
  );
}

export const Empty = ({ children }: { children: ReactNode }) => <p className="org-empty">{children}</p>;

export function PanelHead({ n, title, children }: { n: number; title: string; children?: ReactNode }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', justifyContent: 'space-between', gap: 12 }}>
      <div>
        <p className="org-eyebrow">{n} · {title}</p>
        {children && <div className="muted" style={{ marginTop: 6, fontSize: 14 }}>{children}</div>}
      </div>
    </div>
  );
}
