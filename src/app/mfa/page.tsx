import { Suspense } from 'react';
import { AuthAside } from '@/components/auth/AuthAside';
import MfaFlow from './MfaFlow';

export const metadata = { title: 'Verificación en dos pasos · Travesía' };

export default function MfaPage() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexWrap: 'wrap' }}>
      <AuthAside phase={1} />
      <main style={{ flex: '1 1 520px', minWidth: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '48px 24px' }}>
        <Suspense><MfaFlow /></Suspense>
      </main>
    </div>
  );
}
