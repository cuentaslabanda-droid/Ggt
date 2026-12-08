'use client';
import { useEffect, useRef, type ReactNode } from 'react';

/** Barra de pestañas: en pantallas angostas se desliza de lado y lleva a la vista la pestaña abierta. */
export function TabRail({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLElement>(null);
  useEffect(() => {
    const nav = ref.current;
    const active = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (!nav || !active || nav.scrollWidth <= nav.clientWidth) return;
    nav.scrollTo({ left: active.offsetLeft - (nav.clientWidth - active.offsetWidth) / 2, behavior: 'smooth' });
  });
  return <nav ref={ref} id="organizador" aria-label="Organizador del viaje" className="org-tabs">{children}</nav>;
}
