import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';
import { SUPABASE_KEY, SUPABASE_URL } from './env';

/** Cliente de Supabase para componentes de servidor, rutas y acciones. */
export async function supabaseServer() {
  const store = await cookies();
  return createServerClient(SUPABASE_URL, SUPABASE_KEY, {
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Llamado desde un componente de servidor: el proxy ya renueva la sesión.
        }
      },
    },
  });
}

/** Usuario con sesión y si ya pasó la verificación en dos pasos. */
export async function getSession() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return { supabase, user: null, aal2: false };
  const { data } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
  return { supabase, user, aal2: data?.currentLevel === 'aal2' };
}
