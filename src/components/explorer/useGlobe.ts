'use client';
import { geoDistance, geoOrthographic } from 'd3-geo';
import { useCallback, useEffect, useRef, useState } from 'react';

/** Tamaño lógico del mapa (unidades del viewBox de los SVG). */
export const VW = 1000;
export const VH = 620;

export interface View {
  /** true: mapa de barrios de la ciudad; false: globo */
  city: boolean;
  rot: [number, number];
  k: number;
  cx: number;
  cy: number;
  cz: number;
}

interface Options {
  initial: View;
  /** Se llama tras cada cambio de vista por gesto (para entrar/salir del mapa de la ciudad, etc.). */
  onGesture?: (v: View) => void;
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wrap = (d: number) => ((d + 540) % 360) - 180;
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

export const projection = (v: View) =>
  geoOrthographic().scale(250 * v.k).translate([VW / 2, VH / 2]).rotate([v.rot[0], v.rot[1]]);

/**
 * Estado de cámara del globo y del mapa de ciudad, con gestos:
 * arrastrar para girar/mover, pellizcar con dos dedos (o trackpad / rueda) para acercar y alejar.
 */
export function useGlobe({ initial, onGesture }: Options) {
  const v = useRef<View>(initial);
  const [, setTick] = useState(0);
  const el = useRef<HTMLElement | null>(null);
  const ptrs = useRef(new Map<number, [number, number]>());
  const moved = useRef(false);
  const travel = useRef(0);
  const raf = useRef(0);
  const anim = useRef(0);
  const gestureCb = useRef(onGesture);
  gestureCb.current = onGesture;

  const render = useCallback(() => setTick((t) => t + 1), []);
  const schedule = useCallback(() => {
    if (!raf.current) raf.current = requestAnimationFrame(() => { raf.current = 0; render(); });
  }, [render]);

  const toVB = (e: { clientX: number; clientY: number }): [number, number] => {
    const r = el.current!.getBoundingClientRect();
    const s = Math.min(r.width / VW, r.height / VH);
    return [(e.clientX - r.left - (r.width - VW * s) / 2) / s, (e.clientY - r.top - (r.height - VH * s) / 2) / s];
  };

  const pan = (dx: number, dy: number) => {
    const c = v.current;
    if (c.city) { c.cx -= dx / c.cz; c.cy -= dy / c.cz; return; }
    const deg = 180 / Math.PI / (250 * c.k);
    c.rot = [c.rot[0] + dx * deg, clamp(c.rot[1] - dy * deg, -85, 85)];
  };

  const zoomAt = (f: number, m: [number, number]) => {
    const c = v.current;
    if (c.city) {
      const wx = c.cx + (m[0] - VW / 2) / c.cz, wy = c.cy + (m[1] - VH / 2) / c.cz;
      c.cz = clamp(c.cz * f, 0.5, 6);
      c.cx = wx - (m[0] - VW / 2) / c.cz;
      c.cy = wy - (m[1] - VH / 2) / c.cz;
    } else {
      const p0 = projection(c).invert!(m);
      c.k = clamp(c.k * f, 0.8, 45);
      const p1 = projection(c).invert!(m);
      if (p0 && p1 && isFinite(p0[0]) && isFinite(p1[0])) {
        c.rot = [c.rot[0] + wrap(p1[0] - p0[0]), clamp(c.rot[1] + (p1[1] - p0[1]), -85, 85)];
      }
    }
    gestureCb.current?.(c);
  };

  const stopAnim = () => { cancelAnimationFrame(anim.current); anim.current = 0; };

  /** Viaje animado de la cámara. */
  const animTo = useCallback((t: Partial<View>, then?: () => void) => {
    stopAnim();
    const c = v.current;
    const from = { rot: [...c.rot] as [number, number], k: c.k, cx: c.cx, cy: c.cy, cz: c.cz };
    const t0 = performance.now();
    const step = (now: number) => {
      const e = ease(Math.min(1, (now - t0) / 900));
      if (t.rot) c.rot = [from.rot[0] + wrap(t.rot[0] - from.rot[0]) * e, from.rot[1] + (t.rot[1] - from.rot[1]) * e];
      if (t.k) c.k = from.k * Math.pow(t.k / from.k, e);
      if (t.cz && t.cx != null && t.cy != null) {
        c.cz = from.cz * Math.pow(t.cz / from.cz, e);
        c.cx = from.cx + (t.cx - from.cx) * e;
        c.cy = from.cy + (t.cy - from.cy) * e;
      }
      render();
      if (e < 1) anim.current = requestAnimationFrame(step);
      else { anim.current = 0; then?.(); }
    };
    anim.current = requestAnimationFrame(step);
  }, [render]);

  const set = useCallback((patch: Partial<View>) => { Object.assign(v.current, patch); render(); }, [render]);

  useEffect(() => {
    const node = el.current;
    if (!node) return;
    const blocked = (t: EventTarget | null) => t instanceof Element && !!t.closest('[data-nogesture]');
    const down = (e: PointerEvent) => {
      if (blocked(e.target)) return;
      stopAnim();
      ptrs.current.set(e.pointerId, toVB(e));
      moved.current = false;
      travel.current = 0;
      node.style.cursor = 'grabbing';
    };
    const move = (e: PointerEvent) => {
      if (!ptrs.current.has(e.pointerId)) return;
      const before = [...ptrs.current.values()];
      ptrs.current.set(e.pointerId, toVB(e));
      const now = [...ptrs.current.values()];
      if (now.length === 1) {
        const dx = now[0][0] - before[0][0], dy = now[0][1] - before[0][1];
        travel.current += Math.abs(dx) + Math.abs(dy);
        if (travel.current > 6) moved.current = true;
        if (moved.current) pan(dx, dy);
      } else {
        // Dos dedos: la distancia controla el zoom y el punto medio mueve el mapa.
        const [a, b] = now, [a0, b0] = before;
        const d = Math.hypot(a[0] - b[0], a[1] - b[1]), d0 = Math.hypot(a0[0] - b0[0], a0[1] - b0[1]);
        const m: [number, number] = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        const m0: [number, number] = [(a0[0] + b0[0]) / 2, (a0[1] + b0[1]) / 2];
        moved.current = true;
        pan(m[0] - m0[0], m[1] - m0[1]);
        if (d0 > 0) zoomAt(d / d0, m);
      }
      schedule();
    };
    const up = (e: PointerEvent) => { ptrs.current.delete(e.pointerId); node.style.cursor = 'grab'; };
    const wheel = (e: WheelEvent) => {
      if (blocked(e.target)) return;
      e.preventDefault();
      stopAnim();
      const dy = e.deltaY * (e.deltaMode === 1 ? 16 : 1);
      zoomAt(Math.exp(-dy * (e.ctrlKey ? 0.012 : 0.002)), toVB(e));
      schedule();
    };
    // Safari en Mac: pellizco del trackpad
    let gs = 1;
    const gStart = (e: Event) => { e.preventDefault(); gs = 1; };
    const gChange = (e: Event) => {
      e.preventDefault();
      const ge = e as Event & { scale: number; clientX: number; clientY: number };
      zoomAt(ge.scale / gs, toVB(ge));
      gs = ge.scale;
      schedule();
    };
    node.addEventListener('pointerdown', down);
    window.addEventListener('pointermove', move);
    window.addEventListener('pointerup', up);
    window.addEventListener('pointercancel', up);
    node.addEventListener('wheel', wheel, { passive: false });
    node.addEventListener('gesturestart', gStart, { passive: false });
    node.addEventListener('gesturechange', gChange, { passive: false });
    return () => {
      node.removeEventListener('pointerdown', down);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', up);
      window.removeEventListener('pointercancel', up);
      node.removeEventListener('wheel', wheel);
      node.removeEventListener('gesturestart', gStart);
      node.removeEventListener('gesturechange', gChange);
      cancelAnimationFrame(raf.current);
      stopAnim();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schedule]);

  return {
    ref: el,
    view: v.current,
    animTo,
    set,
    /** true si el último puntero se arrastró (para no tratarlo como toque). */
    wasDrag: () => moved.current,
    pointersDown: () => ptrs.current.size,
    zoomBy: (f: number, then?: () => void) => {
      const c = v.current;
      if (c.city) animTo({ cx: c.cx, cy: c.cy, cz: c.cz * f }, () => { gestureCb.current?.(c); then?.(); });
      else animTo({ k: clamp(c.k * f, 0.8, 45) }, () => { gestureCb.current?.(c); then?.(); });
    },
  };
}

export { geoDistance };
