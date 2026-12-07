'use client';
import { createBrowserClient } from '@supabase/ssr';
import { SUPABASE_KEY, SUPABASE_URL } from './env';

let client: ReturnType<typeof createBrowserClient> | null = null;

/** Cliente de Supabase para el navegador (una sola instancia). */
export function supabaseBrowser() {
  if (!client) {
    client = createBrowserClient(SUPABASE_URL, SUPABASE_KEY, {
      // Códigos de respaldo de la verificación en dos pasos (función experimental de Supabase).
      auth: { experimental: { recoveryCodes: true } } as never,
    });
  }
  return client;
}
