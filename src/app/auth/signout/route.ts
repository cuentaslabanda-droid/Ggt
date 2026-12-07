import { NextResponse, type NextRequest } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';

export async function POST(request: NextRequest) {
  const supabase = await supabaseServer();
  const scope = (await request.formData()).get('scope') === 'others' ? 'others' : 'local';
  await supabase.auth.signOut({ scope });
  return NextResponse.redirect(new URL(scope === 'others' ? '/cuenta?cerradas=1' : '/', request.url), { status: 303 });
}
