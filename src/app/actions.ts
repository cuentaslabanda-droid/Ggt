'use server';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { supabaseServer } from '@/lib/supabase/server';

export async function deleteTrip(formData: FormData) {
  const id = String(formData.get('id') ?? '');
  const supabase = await supabaseServer();
  const { error } = await supabase.from('trips').delete().eq('id', id);
  if (error) throw new Error(error.message);
  revalidatePath('/mis-viajes');
}

export async function updateTrip(formData: FormData) {
  const id = String(formData.get('id') ?? '');
  const tab = /^[a-z]+$/.test(String(formData.get('tab'))) ? `&tab=${formData.get('tab')}` : '';
  const start = String(formData.get('start_date') ?? '') || null;
  const end = String(formData.get('end_date') ?? '') || null;
  const travelers = Math.min(9, Math.max(1, Number(formData.get('travelers') ?? 2)));
  const currency = ['USD', 'MXN', 'EUR'].includes(String(formData.get('currency'))) ? String(formData.get('currency')) : 'USD';
  if (start && end && end < start) redirect(`/viaje/${id}?error=${encodeURIComponent('La fecha de regreso es anterior a la de llegada.')}${tab}`);
  const supabase = await supabaseServer();
  const { error } = await supabase.from('trips').update({ start_date: start, end_date: end, travelers, currency }).eq('id', id);
  if (error) redirect(`/viaje/${id}?error=${encodeURIComponent(error.message)}${tab}`);
  revalidatePath(`/viaje/${id}`);
  redirect(`/viaje/${id}?guardado=1${tab}`);
}

export async function updateProfile(formData: FormData) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  const { error } = await supabase.from('profiles').update({
    full_name: String(formData.get('full_name') ?? '').trim() || null,
    home_airport: String(formData.get('home_airport') ?? 'MEX'),
    currency: String(formData.get('currency') ?? 'USD'),
  }).eq('id', user.id);
  redirect(error ? `/cuenta?error=${encodeURIComponent(error.message)}` : '/cuenta?guardado=1');
}
