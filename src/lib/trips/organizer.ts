import { ICON } from '../design';

/** Pestañas del organizador, en orden. Cada una con su color, igual que los pasos del mapa. */
export const TABS = [
  { key: 'vuelos', n: 'Vuelos', c: '#60A5FA', icon: ICON.vuelo },
  { key: 'reservaciones', n: 'Reservaciones', c: '#A78BFA', icon: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4M9 15l2 2 4-4' },
  { key: 'checklist', n: 'Checklist', c: '#2DD4BF', icon: 'M10 6h10M10 12h10M10 18h10M4 6l1.2 1.2L7.5 5M4 12l1.2 1.2 2.3-2.2M4 18l1.2 1.2 2.3-2.2' },
  { key: 'actividades', n: 'Actividades', c: '#FB923C', icon: 'M5 21V4M5 4h12l-2.5 4L17 12H5' },
  { key: 'costos', n: 'Costos', c: '#FACC15', icon: 'M12 3v18M16.5 7.5C16 6 14.3 5 12 5c-2.8 0-4.5 1.4-4.5 3.3 0 4.4 9 2.6 9 7 0 2-1.9 3.7-4.5 3.7-2.4 0-4.2-1.1-4.8-2.8' },
  { key: 'compras', n: 'Compras', c: '#F472B6', icon: 'M5 8h14l-1.2 12H6.2zM9 8V6.5a3 3 0 0 1 6 0V8' },
] as const;
export type TabKey = (typeof TABS)[number]['key'];
export const isTab = (v: unknown): v is TabKey => TABS.some((t) => t.key === v);

export type Leg = 'ida' | 'vuelta' | 'interno';
export type ResKind = 'hotel' | 'restaurante' | 'transporte' | 'tour' | 'evento' | 'otro';
export type CostCat = 'vuelo' | 'hospedaje' | 'comida' | 'transporte' | 'actividades' | 'compras' | 'otro';
export type Currency = 'USD' | 'MXN' | 'EUR';

export interface Flight { id: string; leg: Leg; airline: string | null; flight_number: string | null; from_iata: string; to_iata: string; depart_at: string | null; arrive_at: string | null; confirmation: string | null; seat: string | null; price: number | null }
export interface Reservation { id: string; kind: ResKind; name: string; place_id: string | null; starts_at: string | null; ends_at: string | null; address: string | null; confirmation: string | null; price: number | null; notes: string | null }
export interface CheckItem { id: string; label: string; group_name: string; done: boolean }
export interface Activity { id: string; day: number; at_time: string | null; title: string; notes: string | null }
export interface Expense { id: string; category: CostCat; concept: string; amount: number; spent_on: string | null }
export interface Purchase { id: string; item: string; store: string | null; for_whom: string | null; price: number | null; bought: boolean }

export const LEGS: Record<Leg, string> = { ida: 'Ida', vuelta: 'Regreso', interno: 'Vuelo interno' };

export const RES_KINDS: Record<ResKind, { n: string; cost: CostCat }> = {
  hotel: { n: 'Hospedaje', cost: 'hospedaje' },
  restaurante: { n: 'Restaurante', cost: 'comida' },
  transporte: { n: 'Transporte', cost: 'transporte' },
  tour: { n: 'Tour', cost: 'actividades' },
  evento: { n: 'Evento', cost: 'actividades' },
  otro: { n: 'Otro', cost: 'otro' },
};

/** Colores de categoría de gasto: los mismos tonos de la app, para que el desglose se lea de un vistazo. */
export const COST_CATS: Record<CostCat, { n: string; c: string }> = {
  vuelo: { n: 'Vuelos', c: '#60A5FA' },
  hospedaje: { n: 'Hospedaje', c: '#A78BFA' },
  comida: { n: 'Comida', c: '#FB923C' },
  transporte: { n: 'Transporte', c: '#2DD4BF' },
  actividades: { n: 'Actividades', c: '#4ADE80' },
  compras: { n: 'Compras', c: '#F472B6' },
  otro: { n: 'Otros', c: '#94A3B8' },
};

export const CHECK_GROUPS = ['Documentos', 'Dinero', 'Salud', 'Maleta', 'Antes de salir', 'General'];

/** Lista sugerida para empezar; la persona la edita a su gusto. */
export const CHECKLIST_TEMPLATE: [string, string][] = [
  ['Documentos', 'Pasaporte vigente (al menos 6 meses)'],
  ['Documentos', 'Revisar requisitos de entrada del país'],
  ['Documentos', 'Seguro de viaje'],
  ['Documentos', 'Copias digitales de documentos'],
  ['Dinero', 'Avisar al banco del viaje'],
  ['Dinero', 'Tarjeta sin comisión en el extranjero'],
  ['Dinero', 'Algo de efectivo local'],
  ['Salud', 'Medicamentos y recetas'],
  ['Maleta', 'Adaptador de enchufe'],
  ['Maleta', 'Cargadores y batería portátil'],
  ['Antes de salir', 'Check-in en línea y pases de abordar'],
  ['Antes de salir', 'eSIM o plan de datos'],
  ['Antes de salir', 'Descargar mapas sin conexión'],
  ['Antes de salir', 'Dejar la casa lista (gas, llaves, plantas)'],
];

export const money = (v: number, cur: Currency) =>
  new Intl.NumberFormat('es-MX', { style: 'currency', currency: cur, currencyDisplay: cur === 'MXN' ? 'narrowSymbol' : 'code', maximumFractionDigits: 0 }).format(v);

/** Fecha y hora local tal como se guardó ("2027-03-10T08:30:00" → "mié 10 mar · 08:30"). */
export function when(ts: string | null, withTime = true) {
  if (!ts) return null;
  const d = new Date(ts.length <= 10 ? ts + 'T12:00:00' : ts.replace(' ', 'T'));
  if (isNaN(+d)) return null;
  const day = d.toLocaleDateString('es-MX', { weekday: 'short', day: 'numeric', month: 'short' }).replace(/\./g, '');
  return withTime && ts.length > 10 ? `${day} · ${d.toLocaleTimeString('es-MX', { hour: '2-digit', minute: '2-digit', hour12: false })}` : day;
}

