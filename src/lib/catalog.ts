import 'server-only';
import { supabaseServer } from './supabase/server';
import type { Catalog, Trip } from './types';

export async function getCatalog(): Promise<Catalog> {
  const supabase = await supabaseServer();
  const [continents, cities, barrios, places] = await Promise.all([
    supabase.from('continents').select('*').order('code'),
    supabase.from('cities').select('*').order('name'),
    supabase.from('barrios').select('*'),
    supabase.from('places').select('*'),
  ]);
  const err = continents.error || cities.error || barrios.error || places.error;
  if (err) throw new Error('No se pudo leer el catálogo: ' + err.message);
  const num = <T extends Record<string, unknown>>(rows: T[], keys: string[]) =>
    rows.map((r) => ({ ...r, ...Object.fromEntries(keys.map((k) => [k, r[k] == null ? r[k] : Number(r[k])])) }));
  return {
    continents: continents.data,
    cities: num(cities.data, ['flight_from', 'hotel_min', 'hotel_max']) as Catalog['cities'],
    barrios: num(barrios.data, ['hotel_from']) as Catalog['barrios'],
    places: num(places.data, ['price']) as Catalog['places'],
  };
}

export const TRIP_SELECT = 'id, city_id, status, start_date, end_date, travelers, currency, flight_option, updated_at, trip_items(id, place_id, day)';

export async function getMyTrips(): Promise<Trip[]> {
  const supabase = await supabaseServer();
  const { data, error } = await supabase.from('trips').select(TRIP_SELECT).order('updated_at', { ascending: false });
  if (error) throw new Error('No se pudieron leer tus viajes: ' + error.message);
  return data as Trip[];
}
