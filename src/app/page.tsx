import Explorer from '@/components/explorer/Explorer';
import { SetupNotice } from '@/components/SetupNotice';
import { getCatalog, TRIP_SELECT } from '@/lib/catalog';
import { isConfigured } from '@/lib/supabase/env';
import { getSession } from '@/lib/supabase/server';
import type { Trip } from '@/lib/types';

export const dynamic = 'force-dynamic';

export default async function Home() {
  if (!isConfigured) return <SetupNotice />;
  const [catalog, { supabase, user, aal2 }] = await Promise.all([getCatalog(), getSession()]);
  let initialTrip: Trip | null = null;
  if (aal2) {
    const { data } = await supabase.from('trips').select(TRIP_SELECT).eq('status', 'plan').order('updated_at', { ascending: false }).limit(1).maybeSingle();
    initialTrip = (data as Trip | null) ?? null;
  }
  return <Explorer catalog={catalog} canSave={aal2} signedIn={!!user} initialTrip={initialTrip} />;
}
