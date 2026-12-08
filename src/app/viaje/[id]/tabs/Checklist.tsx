import { addCheckItem, addChecklistTemplate, toggleCheckItem } from '../actions';
import { AddPanel, PanelHead, RemoveButton, TICK, TripField, type Ctx } from './ui';
import { Icon } from '@/components/Brand';
import { CHECK_GROUPS, CHECKLIST_TEMPLATE } from '@/lib/trips/organizer';

export function Checklist({ trip, checklist }: Ctx) {
  const done = checklist.filter((c) => c.done).length;
  const pct = checklist.length ? Math.round((done / checklist.length) * 100) : 0;
  const groups = [...new Set([...CHECK_GROUPS, ...checklist.map((c) => c.group_name)])]
    .map((g) => ({ g, items: checklist.filter((c) => c.group_name === g) }))
    .filter((x) => x.items.length);
  return (
    <>
      <PanelHead n={3} title="Checklist">
        {checklist.length ? `${done} de ${checklist.length} listos.` : 'Todo lo que tienes que hacer o llevar antes de salir.'}
      </PanelHead>

      {checklist.length > 0 && (
        <div role="progressbar" aria-label="Avance del checklist" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100} style={{ height: 10, borderRadius: 99, background: 'var(--panel-2)', border: '1px solid var(--line)', overflow: 'hidden' }}>
          <div style={{ width: `${pct}%`, height: '100%', borderRadius: 99, background: 'linear-gradient(90deg, color-mix(in srgb, var(--c) 55%, transparent), var(--c))', boxShadow: '0 0 14px var(--c)', transition: 'width .4s' }} />
        </div>
      )}

      {checklist.length === 0 && (
        <form action={addChecklistTemplate} className="org-empty" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
          <TripField id={trip.id} />
          <span>Empieza con una lista sugerida de {CHECKLIST_TEMPLATE.length} cosas: documentos, dinero, salud y maleta.</span>
          <button type="submit" className="org-btn" style={{ height: 42 }}>Usar lista sugerida</button>
        </form>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
        {groups.map(({ g, items }) => (
          <section key={g} style={{ display: 'flex', flexDirection: 'column', gap: 6, padding: 14, borderRadius: 16, background: 'var(--panel-2)', border: '1px solid var(--line)' }}>
            <h3 style={{ fontSize: 13, display: 'flex', justifyContent: 'space-between', padding: '0 4px 6px' }}>
              {g}<span className="faint" style={{ fontWeight: 500 }}>{items.filter((i) => i.done).length}/{items.length}</span>
            </h3>
            {items.map((c) => (
              <div key={c.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 4px' }}>
                <form action={toggleCheckItem}>
                  <TripField id={trip.id} />
                  <input type="hidden" name="id" value={c.id} />
                  <input type="hidden" name="done" value={String(!c.done)} />
                  <button type="submit" className="org-check" aria-pressed={c.done} aria-label={`${c.done ? 'Desmarcar' : 'Marcar'} ${c.label}`}>
                    {c.done && <Icon d={TICK} size={15} width={3} />}
                  </button>
                </form>
                <span style={{ flex: 1, minWidth: 0, color: c.done ? 'var(--faint)' : 'var(--text)', textDecoration: c.done ? 'line-through' : undefined }}>{c.label}</span>
                <RemoveButton trip={trip.id} tab="checklist" id={c.id} label={c.label} />
              </div>
            ))}
          </section>
        ))}
      </div>

      <AddPanel label="Añadir a la lista" action={addCheckItem} trip={trip.id}>
        <label className="field" style={{ gridColumn: '1 / -1' }}>Qué falta<input name="label" required maxLength={120} placeholder="Comprar adaptador de enchufe" /></label>
        <label className="field">Grupo
          <select name="group_name" defaultValue="General">{CHECK_GROUPS.map((g) => <option key={g}>{g}</option>)}</select>
        </label>
        <button type="submit" className="org-btn">Añadir</button>
      </AddPanel>
    </>
  );
}
