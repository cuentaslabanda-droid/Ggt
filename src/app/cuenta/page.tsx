import { updateProfile } from '../actions';
import { TopBar } from '@/components/TopBar';
import { getSession } from '@/lib/supabase/server';
import SecurityPanel from './SecurityPanel';

export const metadata = { title: 'Mi cuenta · Travesía' };
export const dynamic = 'force-dynamic';

export default async function Cuenta({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const { supabase, user } = await getSession();
  const { data: profile } = await supabase.from('profiles').select('*').eq('id', user!.id).maybeSingle();
  return (
    <>
      <TopBar current="cuenta" />
      <main style={{ maxWidth: 900, margin: '0 auto', padding: 28, display: 'flex', flexDirection: 'column', gap: 22 }}>
        <h1 className="display" style={{ fontSize: 36 }}>Mi cuenta</h1>
        {sp.guardado && <p role="status" style={{ margin: 0, color: '#99F6E4' }}>Cambios guardados.</p>}
        {sp.cerradas && <p role="status" style={{ margin: 0, color: '#99F6E4' }}>Cerramos tu sesión en los demás dispositivos.</p>}
        {sp.error && <p role="alert" className="error">{sp.error}</p>}

        <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <h2 style={{ fontSize: 20 }}>Perfil</h2>
          <form action={updateProfile} className="card" style={{ padding: 22, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16 }}>
            <label className="field">Nombre completo<input name="full_name" defaultValue={profile?.full_name ?? ''} autoComplete="name" /></label>
            <label className="field">Correo<input value={user!.email ?? ''} readOnly aria-readonly /></label>
            <label className="field">Aeropuerto de origen
              <select name="home_airport" defaultValue={profile?.home_airport ?? 'MEX'}><option value="MEX">Ciudad de México · MEX</option><option value="GDL">Guadalajara · GDL</option><option value="MTY">Monterrey · MTY</option></select>
            </label>
            <label className="field">Moneda
              <select name="currency" defaultValue={profile?.currency ?? 'USD'}><option value="USD">USD · Dólar</option><option value="MXN">MXN · Peso mexicano</option><option value="EUR">EUR · Euro</option></select>
            </label>
            <div style={{ gridColumn: '1 / -1' }}><button type="submit" className="btn btn-primary">Guardar cambios</button></div>
          </form>
        </section>

        <SecurityPanel askNewPassword={!!sp['nueva-contrasena']} />

        <form action="/auth/signout" method="post"><button type="submit" className="btn">Cerrar sesión</button></form>
      </main>
    </>
  );
}
