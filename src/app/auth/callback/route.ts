import { NextResponse, type NextRequest } from 'next/server';
import { supabaseServer } from '@/lib/supabase/server';
import { safeNext } from '@/lib/safe-next';

/** Regreso de Google, Apple y de los enlaces de correo (confirmación, cambio de contraseña). */
export async function GET(request: NextRequest) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const next = safeNext(url.searchParams.get('next'));
  if (code) {
    const supabase = await supabaseServer();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Todo acceso pasa por la verificación en dos pasos.
      return NextResponse.redirect(new URL('/mfa?next=' + encodeURIComponent(next), url.origin));
    }
  }
  return NextResponse.redirect(new URL('/login?error=enlace', url.origin));
}
