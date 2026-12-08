'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';
import { CHECKLIST_TEMPLATE, COST_CATS, LEGS, RES_KINDS, type TabKey } from '@/lib/trips/organizer';

type Row = Record<string, string | number | boolean | null>;

const TABLE: Record<TabKey, string> = {
  vuelos: 'trip_flights', reservaciones: 'trip_reservations', checklist: 'trip_checklist',
  actividades: 'trip_activities', costos: 'trip_expenses', compras: 'trip_purchases',
};

const UUID = /^[0-9a-f-]{36}$/i;
const text = (fd: FormData, k: string, max: number) => String(fd.get(k) ?? '').trim().slice(0, max) || null;
const amount = (fd: FormData, k: string) => {
  const raw = String(fd.get(k) ?? '').replace(/[,\s$]/g, '');
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n >= 0 && n < 1e8 ? Math.round(n * 100) / 100 : NaN;
};
const stamp = (fd: FormData, k: string) => {
  const v = String(fd.get(k) ?? '');
  return /^\d{4}-\d{2}-\d{2}(T\d{2}:\d{2})?$/.test(v) ? v : null;
};
const oneOf = <T extends string>(v: FormDataEntryValue | null, allowed: readonly T[], fallback: T) =>
  (allowed as readonly string[]).includes(String(v)) ? (v as T) : fallback;

function tripId(fd: FormData) {
  const id = String(fd.get('trip_id') ?? '');
  if (!UUID.test(id)) redirect('/mis-viajes');
  return id;
}

function back(id: string, tab: TabKey, error?: string): never {
  revalidatePath(`/viaje/${id}`);
  redirect(`/viaje/${id}?tab=${tab}${error ? `&error=${encodeURIComponent(error)}` : ''}#organizador`);
}

function friendly(e: { code?: string; message: string }) {
  if (e.code === '42501' || /row-level security/i.test(e.message)) return 'Para cambiar este viaje necesitas haber entrado con la verificación en dos pasos.';
  if (e.code === '23514') return 'Revisa los datos: algún campo tiene un valor que no es válido.';
  return 'No se pudo guardar. Intenta de nuevo.';
}

async function insert(fd: FormData, tab: TabKey, row: Row | Row[]) {
  const id = tripId(fd);
  const rows = (Array.isArray(row) ? row : [row]).map((r) => ({ ...r, trip_id: id }));
  if (rows.some((r) => Object.values(r).some((v) => typeof v === 'number' && Number.isNaN(v)))) back(id, tab, 'Escribe el precio solo con números, por ejemplo 1250.50.');
  const supabase = await supabaseServer();
  const { error } = await supabase.from(TABLE[tab]).insert(rows);
  back(id, tab, error ? friendly(error) : undefined);
}

async function patch(fd: FormData, tab: TabKey, values: Row) {
  const id = tripId(fd);
  const rowId = String(fd.get('id') ?? '');
  if (!UUID.test(rowId)) back(id, tab);
  const supabase = await supabaseServer();
  const { error } = await supabase.from(TABLE[tab]).update(values).eq('id', rowId).eq('trip_id', id);
  back(id, tab, error ? friendly(error) : undefined);
}

export async function addFlight(fd: FormData) {
  const code = (k: string) => String(fd.get(k) ?? '').trim().toUpperCase();
  const from = code('from_iata'), to = code('to_iata');
  if (!/^[A-Z]{3}$/.test(from) || !/^[A-Z]{3}$/.test(to)) back(tripId(fd), 'vuelos', 'Usa el código de 3 letras de cada aeropuerto, por ejemplo MEX o LIS.');
  await insert(fd, 'vuelos', {
    leg: oneOf(fd.get('leg'), Object.keys(LEGS) as (keyof typeof LEGS)[], 'ida'),
    airline: text(fd, 'airline', 60), flight_number: text(fd, 'flight_number', 12)?.toUpperCase() ?? null,
    from_iata: from, to_iata: to, depart_at: stamp(fd, 'depart_at'), arrive_at: stamp(fd, 'arrive_at'),
    confirmation: text(fd, 'confirmation', 20)?.toUpperCase() ?? null, seat: text(fd, 'seat', 10)?.toUpperCase() ?? null,
    price: amount(fd, 'price'),
  });
}

export async function addReservation(fd: FormData) {
  const name = text(fd, 'name', 120);
  if (!name) back(tripId(fd), 'reservaciones', 'Escribe el nombre de la reservación.');
  await insert(fd, 'reservaciones', {
    kind: oneOf(fd.get('kind'), Object.keys(RES_KINDS) as (keyof typeof RES_KINDS)[], 'otro'),
    name, place_id: text(fd, 'place_id', 40), starts_at: stamp(fd, 'starts_at'), ends_at: stamp(fd, 'ends_at'),
    address: text(fd, 'address', 200), confirmation: text(fd, 'confirmation', 40), price: amount(fd, 'price'), notes: text(fd, 'notes', 500),
  });
}

export async function addCheckItem(fd: FormData) {
  const label = text(fd, 'label', 120);
  if (!label) back(tripId(fd), 'checklist', 'Escribe qué tienes que hacer o llevar.');
  await insert(fd, 'checklist', { label, group_name: text(fd, 'group_name', 40) ?? 'General' });
}

export async function addChecklistTemplate(fd: FormData) {
  await insert(fd, 'checklist', CHECKLIST_TEMPLATE.map(([group_name, label]) => ({ group_name, label })));
}

export async function toggleCheckItem(fd: FormData) {
  await patch(fd, 'checklist', { done: fd.get('done') === 'true' });
}

export async function addActivity(fd: FormData) {
  const title = text(fd, 'title', 120);
  if (!title) back(tripId(fd), 'actividades', 'Escribe qué vas a hacer.');
  const day = Math.min(60, Math.max(1, Math.round(Number(fd.get('day')) || 1)));
  const t = String(fd.get('at_time') ?? '');
  await insert(fd, 'actividades', { day, title, at_time: /^\d{2}:\d{2}$/.test(t) ? t : null, notes: text(fd, 'notes', 500) });
}

export async function addExpense(fd: FormData) {
  const concept = text(fd, 'concept', 120);
  const value = amount(fd, 'amount');
  if (!concept || value == null) back(tripId(fd), 'costos', 'Escribe el concepto y el monto.');
  await insert(fd, 'costos', {
    category: oneOf(fd.get('category'), Object.keys(COST_CATS) as (keyof typeof COST_CATS)[], 'otro'),
    concept, amount: value, spent_on: stamp(fd, 'spent_on'),
  });
}

export async function addPurchase(fd: FormData) {
  const item = text(fd, 'item', 120);
  if (!item) back(tripId(fd), 'compras', 'Escribe qué quieres comprar.');
  await insert(fd, 'compras', { item, store: text(fd, 'store', 80), for_whom: text(fd, 'for_whom', 60), price: amount(fd, 'price') });
}

export async function togglePurchase(fd: FormData) {
  await patch(fd, 'compras', { bought: fd.get('bought') === 'true' });
}

export async function removeRow(fd: FormData) {
  const id = tripId(fd);
  const tab = String(fd.get('tab')) as TabKey;
  const rowId = String(fd.get('id') ?? '');
  if (!(tab in TABLE) || !UUID.test(rowId)) back(id, 'vuelos');
  const supabase = await supabaseServer();
  const { error } = await supabase.from(TABLE[tab]).delete().eq('id', rowId).eq('trip_id', id);
  back(id, tab, error ? friendly(error) : undefined);
}
