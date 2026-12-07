'use client';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { AppleMark, GoogleMark } from '@/components/auth/ProviderButtons';
import { supabaseBrowser } from '@/lib/supabase/client';
import { safeNext } from '@/lib/safe-next';

type Mode = 'login' | 'signup' | 'reset';
const RULES: [string, (p: string) => boolean][] = [
  ['8 caracteres o más', (p) => p.length >= 8],
  ['Una mayúscula', (p) => /[A-Z]/.test(p)],
  ['Un número', (p) => /\d/.test(p)],
  ['Un símbolo', (p) => /[^A-Za-z0-9]/.test(p)],
];
const ERRORS: Record<string, string> = {
  invalid_credentials: 'Correo o contraseña incorrectos.',
  email_not_confirmed: 'Primero confirma tu correo: te enviamos un enlace.',
  user_already_exists: 'Ya existe una cuenta con ese correo. Inicia sesión.',
  over_email_send_rate_limit: 'Enviamos demasiados correos. Espera un momento y vuelve a intentar.',
  weak_password: 'La contraseña es muy débil.',
};

export default function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const next = safeNext(params.get('next'));
  const [mode, setMode] = useState<Mode>('login');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [name, setName] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(params.get('error') === 'enlace' ? 'El enlace venció o ya se usó. Intenta de nuevo.' : '');
  const [info, setInfo] = useState('');
  const sb = supabaseBrowser();
  const callback = (to: string) => `${window.location.origin}/auth/callback?next=${encodeURIComponent(to)}`;
  const fail = (e: { code?: string; message: string }) => setErr((e.code && ERRORS[e.code]) || e.message);
  const score = RULES.filter(([, ok]) => ok(pw)).length;

  async function oauth(provider: 'google' | 'apple') {
    setErr(''); setBusy(true);
    const { error } = await sb.auth.signInWithOAuth({ provider, options: { redirectTo: callback(next) } });
    if (error) { fail(error); setBusy(false); }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setErr(''); setInfo('');
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return setErr('Revisa tu correo: parece incompleto.');
    setBusy(true);
    try {
      if (mode === 'reset') {
        const { error } = await sb.auth.resetPasswordForEmail(email, { redirectTo: callback('/cuenta?nueva-contrasena=1') });
        if (error) return fail(error);
        return setInfo('Si hay una cuenta con ese correo, te llegará un enlace para cambiar la contraseña.');
      }
      if (mode === 'login') {
        const { error } = await sb.auth.signInWithPassword({ email, password: pw });
        if (error) return fail(error);
        router.replace('/mfa?next=' + encodeURIComponent(next));
        return;
      }
      if (!name.trim()) return setErr('Escribe tu nombre.');
      if (score < RULES.length) return setErr('Tu contraseña aún no cumple todos los requisitos.');
      const { data, error } = await sb.auth.signUp({ email, password: pw, options: { data: { full_name: name.trim() }, emailRedirectTo: callback(next) } });
      if (error) return fail(error);
      if (!data.session) return setInfo('Te enviamos un correo para confirmar tu cuenta. Ábrelo desde este dispositivo para continuar.');
      router.replace('/mfa?next=' + encodeURIComponent(next));
    } finally {
      setBusy(false);
    }
  }

  const tab = (on: boolean): React.CSSProperties => ({ flex: 1, height: 40, borderRadius: 10, border: 0, fontWeight: 600, background: on ? 'var(--dest)' : 'transparent', color: on ? '#04211D' : '#CBD5E1' });

  return (
    <form onSubmit={submit} noValidate style={{ width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 18 }}>
      {mode !== 'reset' && (
        <div role="tablist" style={{ display: 'flex', padding: 4, borderRadius: 14, background: 'var(--panel)', border: '1px solid #222D44' }}>
          <button type="button" role="tab" aria-selected={mode === 'login'} onClick={() => { setMode('login'); setErr(''); }} style={tab(mode === 'login')}>Iniciar sesión</button>
          <button type="button" role="tab" aria-selected={mode === 'signup'} onClick={() => { setMode('signup'); setErr(''); }} style={tab(mode === 'signup')}>Crear cuenta</button>
        </div>
      )}
      <div>
        <h1 className="display" style={{ fontSize: 30, marginBottom: 6 }}>{mode === 'login' ? 'Bienvenido de vuelta' : mode === 'signup' ? 'Empieza a planear tu viaje' : 'Cambia tu contraseña'}</h1>
        <p className="muted" style={{ margin: 0 }}>{mode === 'reset' ? 'Te enviaremos un enlace a tu correo.' : 'Elige cómo quieres entrar.'}</p>
      </div>
      {mode !== 'reset' && (
        <>
          <button type="button" disabled={busy} onClick={() => oauth('google')} style={{ height: 52, borderRadius: 14, border: '1px solid #8E918F', background: '#131314', color: '#E3E3E3', fontSize: 15, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 12 }}><GoogleMark />Continuar con Google</button>
          <button type="button" disabled={busy} onClick={() => oauth('apple')} style={{ height: 52, borderRadius: 14, border: 0, background: '#fff', color: '#000', fontSize: 15, fontWeight: 600, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 10 }}><AppleMark />Continuar con Apple</button>
          <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: 'var(--faint)', fontSize: 12 }}><span style={{ flex: 1, height: 1, background: '#222D44' }} />o con tu correo<span style={{ flex: 1, height: 1, background: '#222D44' }} /></div>
        </>
      )}
      {mode === 'signup' && (
        <label className="field">Nombre<input type="text" autoComplete="name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Como aparece en tu pasaporte" /></label>
      )}
      <label className="field">Correo electrónico<input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tu@correo.com" /></label>
      {mode !== 'reset' && (
        <label className="field">Contraseña
          <span style={{ display: 'flex', gap: 8 }}>
            <input type={showPw ? 'text' : 'password'} autoComplete={mode === 'login' ? 'current-password' : 'new-password'} value={pw} onChange={(e) => setPw(e.target.value)} style={{ flex: 1, minWidth: 0 }} />
            <button type="button" onClick={() => setShowPw(!showPw)} className="btn btn-sm" style={{ height: 48 }}>{showPw ? 'Ocultar' : 'Mostrar'}</button>
          </span>
        </label>
      )}
      {mode === 'signup' && (
        <>
          <div style={{ display: 'flex', gap: 4 }} aria-hidden="true">
            {RULES.map((_, i) => <span key={i} style={{ flex: 1, height: 6, borderRadius: 3, background: i < score ? ['#F87171', '#FB923C', '#FACC15', '#4ADE80'][score - 1] : '#222D44' }} />)}
          </div>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 6 }}>
            {RULES.map(([n, ok]) => <li key={n} style={{ fontSize: 12, color: ok(pw) ? '#4ADE80' : 'var(--faint)' }}>{ok(pw) ? '✓' : '○'} {n}</li>)}
          </ul>
        </>
      )}
      {err && <p role="alert" className="error">{err}</p>}
      {info && <p role="status" style={{ margin: 0, color: '#99F6E4' }}>{info}</p>}
      <button type="submit" disabled={busy} className="btn btn-primary" style={{ height: 52 }}>
        {busy ? 'Un momento…' : mode === 'login' ? 'Iniciar sesión' : mode === 'signup' ? 'Crear cuenta y proteger con 2 pasos' : 'Enviar enlace'}
      </button>
      {mode === 'login' && <button type="button" onClick={() => { setMode('reset'); setErr(''); }} style={{ alignSelf: 'flex-start', background: 'none', border: 0, padding: 0, color: '#7DD3FC', fontSize: 13 }}>¿Olvidaste tu contraseña?</button>}
      {mode === 'reset' && <button type="button" onClick={() => setMode('login')} style={{ alignSelf: 'flex-start', background: 'none', border: 0, padding: 0, color: '#7DD3FC', fontSize: 13 }}>← Volver</button>}
      <p className="faint" style={{ margin: 0, fontSize: 12, lineHeight: 1.5 }}>Al continuar aceptas los Términos y el Aviso de privacidad.</p>
    </form>
  );
}
