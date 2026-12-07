'use client';
import type { Factor, UserIdentity } from '@supabase/supabase-js';
import { useEffect, useState } from 'react';
import { AppleMark, GoogleMark } from '@/components/auth/ProviderButtons';
import { supabaseBrowser } from '@/lib/supabase/client';

export default function SecurityPanel({ askNewPassword }: { askNewPassword: boolean }) {
  const sb = supabaseBrowser();
  const [factors, setFactors] = useState<Factor[]>([]);
  const [recovery, setRecovery] = useState<{ total: number; remaining: number } | null | 'off'>(null);
  const [identities, setIdentities] = useState<UserIdentity[]>([]);
  const [codes, setCodes] = useState<string[]>([]);
  const [pw, setPw] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  async function load() {
    const [{ data: f }, rc, { data: ids }] = await Promise.all([sb.auth.mfa.listFactors(), sb.auth.mfa.recoveryCodes.getStatus(), sb.auth.getUserIdentities()]);
    setFactors(f?.totp ?? []);
    setRecovery(rc.error ? (rc.error.code === 'mfa_factor_not_found' ? null : 'off') : { total: rc.data.total, remaining: rc.data.remaining });
    setIdentities(ids?.identities ?? []);
  }
  useEffect(() => { load(); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, []);

  async function regenerate() {
    setErr('');
    const res = recovery && recovery !== 'off' ? await sb.auth.mfa.recoveryCodes.regenerate() : await sb.auth.mfa.recoveryCodes.generate({ friendlyName: 'Códigos de respaldo' });
    if (res.error) return setErr(res.error.message);
    setCodes(res.data.codes);
    load();
  }
  async function link(provider: 'google' | 'apple') {
    setErr('');
    const { error } = await sb.auth.linkIdentity({ provider, options: { redirectTo: `${location.origin}/auth/callback?next=/cuenta` } });
    if (error) setErr(error.code === 'manual_linking_disabled' ? 'Para conectar cuentas, activa “Manual linking” en Supabase › Authentication.' : error.message);
  }
  async function unlink(identity: UserIdentity) {
    setErr('');
    const { error } = await sb.auth.unlinkIdentity(identity);
    if (error) return setErr(error.message);
    load();
  }
  async function changePassword(e: React.FormEvent) {
    e.preventDefault();
    setErr(''); setMsg('');
    if (pw.length < 8 || !/[A-Z]/.test(pw) || !/\d/.test(pw) || !/[^A-Za-z0-9]/.test(pw)) return setErr('Usa 8 caracteres o más, con mayúscula, número y símbolo.');
    const { error } = await sb.auth.updateUser({ password: pw });
    if (error) return setErr(error.message);
    setPw(''); setMsg('Contraseña actualizada.');
  }

  const row: React.CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 14, padding: '16px 20px', borderBottom: '1px solid var(--line)' };
  const has = (p: string) => identities.find((i) => i.provider === p);

  return (
    <section style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <h2 style={{ fontSize: 20 }}>Seguridad</h2>
      {err && <p role="alert" className="error">{err}</p>}
      {msg && <p role="status" style={{ margin: 0, color: '#99F6E4' }}>{msg}</p>}

      <div className="card" style={{ overflow: 'hidden' }}>
        <div style={row}>
          <span style={{ flex: '1 1 240px' }}><strong style={{ display: 'block' }}>Verificación en dos pasos</strong><span className="muted" style={{ fontSize: 13 }}>{factors.some((f) => f.status === 'verified') ? 'Activada con app autenticadora. Se pide en cada inicio de sesión.' : 'Se activa la próxima vez que entres.'}</span></span>
          <span style={{ height: 26, padding: '0 10px', borderRadius: 999, background: '#4ADE8026', color: '#4ADE80', fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center' }}>Obligatoria</span>
        </div>
        <div style={{ ...row, borderBottom: 0 }}>
          <span style={{ flex: '1 1 240px' }}><strong style={{ display: 'block' }}>Códigos de respaldo</strong>
            <span className="muted" style={{ fontSize: 13 }}>{recovery === 'off' ? 'No están activados en el servidor.' : recovery ? `Te quedan ${recovery.remaining} de ${recovery.total}.` : 'Aún no tienes códigos.'}</span>
          </span>
          {recovery !== 'off' && <button type="button" className="btn btn-sm" onClick={regenerate}>{recovery ? 'Generar nuevos' : 'Generar'}</button>}
        </div>
        {codes.length > 0 && (
          <div style={{ padding: '0 20px 16px' }}>
            <p className="muted" style={{ fontSize: 13 }}>Guárdalos ahora: no los volveremos a mostrar. Los anteriores ya no sirven.</p>
            <ul style={{ listStyle: 'none', margin: 0, padding: 14, borderRadius: 12, background: 'var(--field)', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 8, fontFamily: 'var(--font-display)' }}>{codes.map((c) => <li key={c}>{c}</li>)}</ul>
          </div>
        )}
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        {([['google', 'Google', <GoogleMark key="g" />], ['apple', 'Apple', <AppleMark key="a" color="#fff" />]] as const).map(([p, n, mark]) => {
          const id = has(p);
          return (
            <div key={p} style={row}>
              {mark}
              <span style={{ flex: '1 1 200px' }}><strong style={{ display: 'block' }}>{n}</strong><span className="muted" style={{ fontSize: 13 }}>{id ? `Conectada${id.identity_data?.email ? ' como ' + id.identity_data.email : ''}` : 'No conectada'}</span></span>
              {id ? <button type="button" className="btn btn-sm" disabled={identities.length < 2} onClick={() => unlink(id)}>Desconectar</button> : <button type="button" className="btn btn-sm" onClick={() => link(p)}>Conectar</button>}
            </div>
          );
        })}
      </div>

      <form onSubmit={changePassword} className="card" style={{ padding: 20, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'flex-end', borderColor: askNewPassword ? '#2DD4BF' : undefined }}>
        <label className="field" style={{ flex: '1 1 260px' }}>{askNewPassword ? 'Escribe tu nueva contraseña' : 'Cambiar contraseña'}<input type="password" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} autoFocus={askNewPassword} /></label>
        <button type="submit" className="btn">Guardar contraseña</button>
      </form>

      <form action="/auth/signout" method="post" className="card" style={{ padding: 20, display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center' }}>
        <input type="hidden" name="scope" value="others" />
        <span style={{ flex: '1 1 260px' }}><strong style={{ display: 'block' }}>Sesiones en otros dispositivos</strong><span className="muted" style={{ fontSize: 13 }}>Si perdiste un teléfono o usaste una computadora prestada.</span></span>
        <button type="submit" className="btn btn-sm" style={{ borderColor: '#F87171', color: '#FCA5A5' }}>Cerrar sesión en todos los demás</button>
      </form>
    </section>
  );
}
