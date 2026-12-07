import { Suspense } from 'react';
import { AuthAside } from '@/components/auth/AuthAside';
import LoginForm from './LoginForm';

export const metadata = { title: 'Iniciar sesión · Travesía' };

export default function LoginPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexWrap: 'wrap' }}>
      <AuthAside phase={0} />
      <main style={{ flex: '1 1 520px', minWidth: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 24px' }}>
        <Suspense><LoginForm /></Suspense>
      </main>
    </div>
  );
}
