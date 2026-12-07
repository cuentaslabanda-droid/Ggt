import type { Category, FlightOption } from './types';

/** Un color por paso del viaje. Se usa en el mapa, las tarjetas, el organizador y Mis viajes. */
export const STEP = {
  dest: { n: 'Destino', c: '#2DD4BF' },
  vuelo: { n: 'Vuelo', c: '#60A5FA' },
  hotel: { n: 'Hotel', c: '#A78BFA' },
  comer: { n: 'Comer', c: '#FB923C' },
  bar: { n: 'Bares', c: '#F472B6' },
  museo: { n: 'Museos', c: '#FACC15' },
  lugar: { n: 'Lugares', c: '#4ADE80' },
} as const;
export type StepKey = keyof typeof STEP;
export const STEP_ORDER: StepKey[] = ['dest', 'vuelo', 'hotel', 'comer', 'bar', 'museo', 'lugar'];
export const CATEGORIES: Category[] = ['hotel', 'comer', 'bar', 'museo', 'lugar'];

export const ICON: Record<StepKey, string> = {
  dest: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  vuelo: 'M2.5 15.5l19-7-19-6 4 6.5zM6.5 9l4 9 2-6',
  hotel: 'M3 19V6M3 14h18v5M21 14v-2a3 3 0 0 0-3-3h-7v5M7 12.5a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
  comer: 'M7 3v7a2 2 0 0 0 2 2v9M11 3v7a2 2 0 0 1-2 2M17 21V3c-2.5 1.5-3 5-3 8h3',
  bar: 'M5 4h14l-7 8zM12 12v8M8 20h8',
  museo: 'M3 21h18M5 18V10M9.5 18V10M14.5 18V10M19 18V10M2 9l10-6 10 6z',
  lugar: 'M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21zM12 12a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z',
};

export const FLIGHTS: { id: FlightOption; n: string; factor: number; note: string }[] = [
  { id: 'directo', n: 'Directo', factor: 1 / 0.82, note: 'Vuelo sin escalas' },
  { id: 'una_escala', n: '1 escala', factor: 1, note: '1 escala · ~2 h de conexión' },
  { id: 'dos_escalas', n: '2 escalas', factor: 0.7 / 0.82, note: '2 escalas · el más económico' },
];

export const NIGHTS = 5;
export const money = (v: number) => '$' + Math.round(v).toLocaleString('en-US');
export const flightPrice = (base: number, opt: FlightOption) => base * (FLIGHTS.find((f) => f.id === opt)?.factor ?? 1);
