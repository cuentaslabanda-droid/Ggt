'use client';
import type { Factor } from '@supabase/supabase-js';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState } from 'react';
import { supabaseBrowser } from '@/lib/supabase/client';
import { safeNext } from '@/lib/safe-next';

type Stage = 'loading' | 'verify' | 'backup' | 'enroll' | 'codes';
interface Enroll { id: string; qr: string; secret: string }

/**
 * Verificación en dos pasos (obligatoria):
 * - Si la persona ya tiene app autenticadora: pide el código (o un código de respaldo).
 * - Si no: la activa (QR + clave), verifica y genera códigos de respaldo.
 */
export default function MfaFlow() {
  const router = useRouter();
  const next = safeNext(useSearchParams().get('next'));
  const sb = supabaseBrowser();
  const [stage, setStage] = useState<Stage>('loading');
  const [factorId, setFactorId] = useState('');
  const [enroll, setEnroll] = useState<Enroll | null>(null);
  const [code, setCode] = useState('');
  const [codes, setCodes] = useState<string[]>([]);
  const [saved, setSaved] = useState(false);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const done = () => { router.replace(next); router.refresh(); };

  useEffect(() => {
    (async () => {
      const { data: { user } } = await sb.auth.getUser();
      if (!user) return router.replace('/login?next=' + encodeURIComponent(next));
      const { data: aal } = await sb.auth.mfa.getAuthenticatorAssuranceLevel();
      if (aal?.currentLevel === 'aal2') return done();
      const { data: factors, error } = await sb.auth.mfa.listFactors();
      if (error) return setErr(error.message);
      const verified = factors.totp.find((f: Factor) => f.status === 'verified');
      if (verified) { setFactorId(verified.id); setStage('verify'); return; }
      // Limpia intentos de activación que quedaron a medias.
      for (const f of factors.all.filter((f: Factor) => f.status === 'unverified')) await sb.auth.mfa.unenroll({ factorId: f.id });
      const { data, error: e2 } = await sb.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'App autenticadora' });
      if (e2) return setErr(e2.message);
      setEnroll({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
      setFactorId(data.id);
      setStage('enroll');
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function verify(e: React.FormEvent) {
    e.preventDefault();
    setErr('');
    if (stage !== 'backup' && !/^\d{6}$/.test(code)) return setErr('Escribe los 6 dígitos del código.');
    setBusy(true);
    try {
      if (stage === 'backup') {
        const { error } = await sb.auth.mfa.recoveryCodes.verify({ code });
        if (error) return setErr('Ese código de respaldo no es válido o ya se usó.');
        return done();
      }
      const { error } = await sb.auth.mfa.challengeAndVerify({ factorId, code });
      if (error) return setErr(error.code === 'mfa_verification_failed' ? 'El código no coincide. Revisa la hora de tu teléfono y vuelve a intentar.' : error.message);
      if (stage === 'enroll') {
        // Códigos de respaldo (si el proyecto de Supabase los tiene activados).
        const { data, error: rcErr } = await sb.auth.mfa.recoveryCodes.generate({ friendlyName: 'Códigos de respaldo' });
        if (!rcErr && data?.codes?.length) { setCodes(data.codes); setCode(''); setStage('codes'); return; }
      }
      done();
    } finally {
      setBusy(false);
    }
  }

  const box: React.CSSProperties = { width: '100%', maxWidth: 420, display: 'flex', flexDirection: 'column', gap: 18 };
  const pill = (t: string) => <span style={{ alignSelf: 'flex-start', height: 30, padding: '0 12px', borderRadius: 999, background: '#60A5FA1F', color: '#93C5FD', fontSize: 12, fontWeight: 600, display: 'flex', alignItems: 'center' }}>{t}</span>;
  const codeInput = (label: string, numeric = true) => (
    <label className="field">{label}
      <input type="text" inputMode={numeric ? 'numeric' : 'text'} autoComplete="one-time-code" autoFocus maxLength={numeric ? 6 : 32} placeholder={numeric ? '••••••' : 'xxxx-xxxx'} value={code}
        onChange={(e) => { setCode(numeric ? e.target.value.replace(/\D/g, '').slice(0, 6) : e.target.value); setErr(''); }}
        style={{ height: 64, borderRadius: 14, border: '1px solid #60A5FA', textAlign: 'center', fontFamily: 'var(--font-display)', fontSize: numeric ? 30 : 20, letterSpacing: numeric ? '.5em' : '.1em', paddingLeft: numeric ? '.5em' : 14 }} />
    </label>
  );

  if (stage === 'loading') return <div style={box}>{err ? <p role="alert" className="error">{err}</p> : <p className="muted">Un momento…</p>}</div>;

  if (stage === 'codes') {
    return (
      <div style={box}>
        {pill('Activa tu segundo paso · 2 de 2')}
        <div>
          <h1 className="display" style={{ fontSize: 30, marginBottom: 6 }}>Guarda tus códigos de respaldo</h1>
          <p className="muted" style={{ margin: 0, lineHeight: 1.5 }}>Si pierdes tu teléfono, cada código te deja entrar una vez. No los volveremos a mostrar.</p>
        </div>
        <ul style={{ listStyle: 'none', margin: 0, padding: 16, borderRadius: 14, background: 'var(--panel)', border: '1px solid #222D44', display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: 10, fontFamily: 'var(--font-display)', fontSize: 15, letterSpacing: '.06em' }}>
          {codes.map((c) => <li key={c}>{c}</li>)}
        </ul>
        <div style={{ display: 'flex', gap: 8 }}>
          <button type="button" className="btn" style={{ flex: 1 }} onClick={() => navigator.clipboard?.writeText(codes.join('\n'))}>Copiar</button>
          <a className="btn" style={{ flex: 1 }} download="travesia-codigos-de-respaldo.txt" href={'data:text/plain;charset=utf-8,' + encodeURIComponent('Códigos de respaldo de Travesía\n\n' + codes.join('\n'))}>Descargar</a>
        </div>
        <label style={{ display: 'flex', alignItems: 'center', gap: 10, fontSize: 13, color: '#CBD5E1', minHeight: 44 }}>
          <input type="checkbox" checked={saved} onChange={(e) => setSaved(e.target.checked)} style={{ width: 20, height: 20, accentColor: '#60A5FA' }} />Ya los guardé
        </label>
        <button type="button" disabled={!saved} onClick={done} className="btn" style={{ height: 52, background: saved ? '#60A5FA' : '#1E293B', color: saved ? '#04152E' : '#64748B', border: 0, fontWeight: 700 }}>Terminar</button>
      </div>
    );
  }

  return (
    <div style={box}>
    <form onSubmit={verify} noValidate style={{ ...box, maxWidth: 'none' }}>
      {stage === 'enroll' && enroll ? (
        <>
          {pill('Activa tu segundo paso · 1 de 2')}
          <div>
            <h1 className="display" style={{ fontSize: 30, marginBottom: 6 }}>Activa la verificación en dos pasos</h1>
            <p className="muted" style={{ margin: 0, lineHeight: 1.5 }}>Escanea el código con una app autenticadora (Google Authenticator, Microsoft Authenticator, 1Password, la app Contraseñas de iPhone…) y escribe el código que te muestre.</p>
          </div>
          <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={enroll.qr} alt="Código QR para tu app autenticadora" width={168} height={168} style={{ background: '#fff', borderRadius: 14, padding: 8 }} />
            <div style={{ flex: '1 1 180px', display: 'flex', flexDirection: 'column', gap: 6 }}>
              <span className="faint" style={{ fontSize: 12 }}>¿No puedes escanear? Escribe esta clave:</span>
              <code style={{ fontFamily: 'var(--font-display)', fontSize: 14, letterSpacing: '.06em', background: 'var(--panel)', border: '1px solid #222D44', borderRadius: 10, padding: '10px 12px', wordBreak: 'break-all' }}>{enroll.secret}</code>
            </div>
          </div>
          {codeInput('Código de la app')}
        </>
      ) : stage === 'backup' ? (
        <>
          {pill('Paso 2 de 2 · Verificación')}
          <h1 className="display" style={{ fontSize: 30 }}>Usa un código de respaldo</h1>
          {codeInput('Código de respaldo', false)}
        </>
      ) : (
        <>
          {pill('Paso 2 de 2 · Verificación')}
          <div>
            <h1 className="display" style={{ fontSize: 30, marginBottom: 6 }}>Confirma que eres tú</h1>
            <p className="muted" style={{ margin: 0, lineHeight: 1.5 }}>Abre tu app autenticadora y escribe el código de 6 dígitos de Travesía.</p>
          </div>
          {codeInput('Código de 6 dígitos')}
        </>
      )}
      {err && <p role="alert" className="error">{err}</p>}
      <button type="submit" disabled={busy} className="btn" style={{ height: 52, background: '#60A5FA', color: '#04152E', border: 0, fontWeight: 700 }}>{busy ? 'Verificando…' : stage === 'enroll' ? 'Activar' : 'Verificar'}</button>
      {stage === 'verify' && <button type="button" onClick={() => { setStage('backup'); setCode(''); setErr(''); }} style={{ alignSelf: 'flex-start', background: 'none', border: 0, padding: 0, color: '#7DD3FC', fontSize: 13 }}>Usar un código de respaldo</button>}
      {stage === 'backup' && <button type="button" onClick={() => { setStage('verify'); setCode(''); setErr(''); }} style={{ alignSelf: 'flex-start', background: 'none', border: 0, padding: 0, color: '#7DD3FC', fontSize: 13 }}>← Usar la app autenticadora</button>}
    </form>
      <form action="/auth/signout" method="post" style={{ margin: 0 }}><button type="submit" style={{ background: 'none', border: 0, padding: 0, color: 'var(--faint)', fontSize: 13, textDecoration: 'underline' }}>Salir y entrar con otra cuenta</button></form>
    </div>
  );
}
