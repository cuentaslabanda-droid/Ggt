export type Category = 'hotel' | 'comer' | 'bar' | 'museo' | 'lugar';
export type FlightOption = 'directo' | 'una_escala' | 'dos_escalas';

export interface Continent { code: string; name: string; center_lon: number; center_lat: number; zoom: number }
export interface City {
  id: string; continent_code: string; name: string; country: string; lon: number; lat: number; iata: string | null;
  flight_from: number; hotel_min: number; hotel_max: number; tag: string | null; has_detail: boolean;
}
export interface Barrio { id: string; city_id: string; name: string; vibe: string | null; hotel_from: number; shape: string; bbox: number[]; label_x: number; label_y: number }
export interface Place {
  id: string; barrio_id: string; category: Category; name: string; kind: string | null; stars: number | null;
  price_label: string | null; price: number; map_x: number; map_y: number; description: string | null;
}
export interface Catalog { continents: Continent[]; cities: City[]; barrios: Barrio[]; places: Place[] }

export interface TripItem { id: string; place_id: string; day: number | null }
export interface Trip {
  id: string; city_id: string; status: 'idea' | 'plan' | 'booked' | 'past'; start_date: string | null; end_date: string | null;
  travelers: number; currency: 'USD' | 'MXN' | 'EUR'; flight_option: FlightOption | null; updated_at: string; trip_items: TripItem[];
}
