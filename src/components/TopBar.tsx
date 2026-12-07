import Link from 'next/link';
import { Brand } from './Brand';
import { getSession } from '@/lib/supabase/server';

export async function TopBar({ current }: { current?: 'explorar' | 'mis-viajes' | 'cuenta' }) {
  const { user } = await getSession();
  const name = (user?.user_metadata?.full_name as string | undefined) || user?.email || '';
  const initials = name.split(/[\s@.]+/).filter(Boolean).slice(0, 2).map((s) => s[0]?.toUpperCase()).join('');
  return (
    <header className="topbar">
      <Brand />
      <nav aria-label="Principal" style={{ display: 'flex', gap: 4, flex: 1 }}>
        <Link href="/" className="navlink" aria-current={current === 'explorar' ? 'page' : undefined}>Explorar</Link>
        <Link href="/mis-viajes" className="navlink" aria-current={current === 'mis-viajes' ? 'page' : undefined}>Mis viajes</Link>
      </nav>
      {user ? (
        <Link href="/cuenta" aria-label="Mi cuenta" style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--text)', textDecoration: 'none' }}>
          <span style={{ width: 40, height: 40, borderRadius: '50%', background: 'var(--dest)', color: '#04211D', display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 700 }}>{initials || '·'}</span>
        </Link>
      ) : (
        <Link href="/login" className="btn btn-primary btn-sm">Iniciar sesión</Link>
      )}
    </header>
  );
}
