import { FLIGHTS, NIGHTS, STEP_ORDER, flightPrice, type StepKey } from '../design';
import type { Catalog, Trip } from '../types';

/** Calcula avance (7 pasos con color) y costo estimado por persona de un viaje. */
export function summarize(trip: Trip, catalog: Catalog) {
  const city = catalog.cities.find((c) => c.id === trip.city_id)!;
  const places = trip.trip_items.map((i) => catalog.places.find((p) => p.id === i.place_id)).filter((p): p is NonNullable<typeof p> => !!p);
  const flight = trip.flight_option ? flightPrice(city.flight_from, trip.flight_option) : 0;
  const total = flight + places.reduce((a, p) => a + (p.category === 'hotel' ? (p.price * NIGHTS) / 2 : p.price), 0);
  const done = new Set<StepKey>(['dest']);
  if (trip.flight_option) done.add('vuelo');
  places.forEach((p) => done.add(p.category));
  return {
    city, places, flight, total, done, steps: STEP_ORDER.filter((k) => done.has(k)).length,
    flightName: FLIGHTS.find((f) => f.id === trip.flight_option)?.n ?? null,
  };
}

export const STATUS: Record<Trip['status'], { n: string; c: string }> = {
  plan: { n: 'En planeación', c: '#FACC15' },
  booked: { n: 'Próximo · confirmado', c: '#4ADE80' },
  idea: { n: 'Idea', c: '#94A3B8' },
  past: { n: 'Viaje pasado', c: '#A3B0C4' },
};

export function dateRange(t: Trip) {
  if (!t.start_date) return 'Fechas por definir';
  const f = (d: string) => new Date(d + 'T12:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
  return t.end_date ? `${f(t.start_date)} – ${f(t.end_date)}` : f(t.start_date);
}
