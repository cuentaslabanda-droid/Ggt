'use client';
import { geoGraticule10, geoPath } from 'd3-geo';
import Link from 'next/link';
import { useCallback, useMemo, useRef, useState } from 'react';
import continentsGeo from '@/lib/geo/continents.json';
import { CATEGORIES, FLIGHTS, ICON, NIGHTS, STEP, STEP_ORDER, flightPrice, money, type StepKey } from '@/lib/design';
import { supabaseBrowser } from '@/lib/supabase/client';
import type { Catalog, Category, City, FlightOption, Trip } from '@/lib/types';
import { Globe, Icon } from '../Brand';
import { LisbonBackdrop } from './LisbonBackdrop';
import { VH, VW, geoDistance, projection, useGlobe, type View } from './useGlobe';

const GEO = continentsGeo as unknown as Record<string, number[][][][]>;
const ENTER_CITY_K = 26;
const EXIT_CITY_Z = 0.62;
const MEX: [number, number] = [-99.13, 19.43];
const STARS = Array.from({ length: 70 }, (_, i) => ({ x: (i * 397) % 1000, y: (i * 233 + 41) % 620, r: i % 7 === 0 ? 1.3 : 0.7, o: 0.15 + (i % 5) * 0.08 }));
const norm = (x: string) => x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const fitBox = (b: number[]) => ({ cx: b[0] + b[2] / 2, cy: b[1] + b[3] / 2, cz: Math.min(VW / b[2], VH / b[3]) * 0.72 });

interface LocalTrip { id: string | null; city_id: string; flight_option: FlightOption | null; items: string[] }

interface Props {
  catalog: Catalog;
  /** Sesión con verificación en dos pasos: los cambios se guardan en la base. */
  canSave: boolean;
  signedIn: boolean;
  initialTrip: Trip | null;
}

export default function Explorer({ catalog, canSave, signedIn, initialTrip }: Props) {
  const { continents, cities, barrios, places } = catalog;
  const cityById = useMemo(() => Object.fromEntries(cities.map((c) => [c.id, c])), [cities]);
  const contByCode = useMemo(() => Object.fromEntries(continents.map((c) => [c.code, c])), [continents]);
  const barrioById = useMemo(() => Object.fromEntries(barrios.map((b) => [b.id, b])), [barrios]);
  const placeById = useMemo(() => Object.fromEntries(places.map((p) => [p.id, p])), [places]);
  const detailCity = cities.find((c) => c.has_detail) ?? null;

  const [intro, setIntro] = useState(true);
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Category | 'all'>('all');
  const [hover, setHover] = useState<string | null>(null);
  const [hoverCity, setHoverCity] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [trip, setTrip] = useState<LocalTrip | null>(
    initialTrip ? { id: initialTrip.id, city_id: initialTrip.city_id, flight_option: initialTrip.flight_option, items: initialTrip.trip_items.map((i) => i.place_id) } : null,
  );
  const revealT = useRef<ReturnType<typeof setTimeout> | null>(null);

  // ───── cámara
  const derive = (v: View) => {
    if (v.city && detailCity) {
      let barrio: string | null = null;
      if (v.cz >= 1.6) {
        for (const b of barrios.filter((x) => x.city_id === detailCity.id)) {
          const [x, y, w, h] = b.bbox;
          if (v.cx > x - 25 && v.cx < x + w + 25 && v.cy > y - 25 && v.cy < y + h + 25) barrio = b.id;
        }
      }
      return { cont: detailCity.continent_code, cityId: detailCity.id, barrio };
    }
    const ctr: [number, number] = [-v.rot[0], -v.rot[1]];
    let cont: string | null = null, cityId: string | null = null;
    if (v.k >= 1.35) {
      let best = 9;
      for (const c of continents) { const d = geoDistance([c.center_lon, c.center_lat], ctr); if (d < best) { best = d; cont = c.code; } }
    }
    if (v.k >= 7) {
      let best = 0.12;
      for (const c of cities) { const d = geoDistance([c.lon, c.lat], ctr); if (d < best) { best = d; cityId = c.id; } }
      if (cityId) cont = cityById[cityId].continent_code;
    }
    return { cont, cityId, barrio: null as string | null };
  };

  const globe = useGlobe({
    initial: { city: false, rot: [45, -18], k: 1, cx: 480, cy: 300, cz: 1 },
    onGesture: (v) => {
      if (!v.city && detailCity && v.k >= ENTER_CITY_K && derive(v).cityId === detailCity.id) {
        Object.assign(v, { city: true, cx: 480, cy: 300, cz: 0.9 });
      } else if (v.city && v.cz < EXIT_CITY_Z && detailCity) {
        Object.assign(v, { city: false, k: 16, rot: [-detailCity.lon, -detailCity.lat] });
      }
      if (v.k >= 1.35) askReveal();
    },
  });
  const v = globe.view;

  const reveal = useCallback(() => { if (revealT.current) clearTimeout(revealT.current); setIntro(false); setQ(''); }, []);
  function askReveal() {
    if (revealT.current) clearTimeout(revealT.current);
    revealT.current = setTimeout(() => (globe.pointersDown() ? askReveal() : reveal()), 350);
  }

  const goWorld = () => { globe.set({ city: false }); globe.animTo({ rot: [v.rot[0], -18], k: 1 }); };
  const goCont = (code: string) => { reveal(); const c = contByCode[code]; globe.set({ city: false }); globe.animTo({ rot: [-c.center_lon, -c.center_lat], k: c.zoom }); };
  const goCity = (id: string) => { reveal(); const c = cityById[id]; globe.set({ city: false }); globe.animTo({ rot: [-c.lon, -c.lat], k: 12 }); };
  const goBarrio = (id: string) => {
    if (!v.city && detailCity) globe.set({ city: true, rot: [-detailCity.lon, -detailCity.lat], k: 16, cx: 480, cy: 300, cz: 1 });
    globe.animTo(fitBox(barrioById[id].bbox));
  };
  const onMap = (fn: () => void) => () => { if (!globe.wasDrag()) fn(); };

  const { cont, cityId, barrio } = derive(v);
  const level = barrio ? 'barrio' : cityId ? 'city' : cont ? 'cont' : 'world';
  const city: City | null = cityId ? cityById[cityId] : null;
  const isDetail = !!city?.has_detail;
  const cityList = (code: string) => cities.filter((c) => c.continent_code === code);
  const minFlight = (code: string) => Math.min(...cityList(code).map((c) => c.flight_from));

  // ───── guardar en la base (o solo en pantalla si no hay sesión)
  const flash = (m: string) => { setToast(m); setTimeout(() => setToast(null), 3200); };

  async function ensureTrip(cityIdFor: string): Promise<LocalTrip> {
    if (trip && trip.city_id === cityIdFor) return trip;
    const fresh: LocalTrip = { id: null, city_id: cityIdFor, flight_option: null, items: [] };
    if (canSave) {
      const { data, error } = await supabaseBrowser().from('trips').insert({ city_id: cityIdFor, start_date: null }).select('id').single();
      if (error) { flash('No se pudo crear el viaje: ' + error.message); throw error; }
      fresh.id = data.id;
    }
    if (trip && trip.city_id !== cityIdFor) flash('Empezamos un viaje nuevo a ' + cityById[cityIdFor].name + '. El anterior sigue en Mis viajes.');
    return fresh;
  }

  async function togglePlace(placeId: string) {
    const p = placeById[placeId];
    const cid = barrioById[p.barrio_id].city_id;
    try {
      const t = await ensureTrip(cid);
      const has = t.items.includes(placeId);
      if (canSave && t.id) {
        const sb = supabaseBrowser();
        const { error } = has
          ? await sb.from('trip_items').delete().eq('trip_id', t.id).eq('place_id', placeId)
          : await sb.from('trip_items').insert({ trip_id: t.id, place_id: placeId });
        if (error) return flash('No se pudo guardar: ' + error.message);
      }
      setTrip({ ...t, items: has ? t.items.filter((x) => x !== placeId) : [...t.items, placeId] });
    } catch { /* ya avisamos */ }
  }

  async function chooseFlight(cid: string, opt: FlightOption) {
    try {
      const t = await ensureTrip(cid);
      const next = t.flight_option === opt ? null : opt;
      if (canSave && t.id) {
        const { error } = await supabaseBrowser().from('trips').update({ flight_option: next }).eq('id', t.id);
        if (error) return flash('No se pudo guardar el vuelo: ' + error.message);
      }
      setTrip({ ...t, flight_option: next });
    } catch { /* ya avisamos */ }
  }

  // ───── globo
  const R = 250 * v.k;
  const proj = projection(v), path = geoPath(proj), ctr: [number, number] = [-v.rot[0], -v.rot[1]];
  const vis = (ll: [number, number]) => geoDistance(ll, ctr) < Math.PI / 2 - 0.03;
  const sphere = path({ type: 'Sphere' }) ?? '';
  const grat = path(geoGraticule10()) ?? '';
  const tgt = hoverCity || cityId;
  const arc = tgt && cont ? path({ type: 'LineString', coordinates: [MEX, [cityById[tgt].lon, cityById[tgt].lat]] }) ?? '' : '';

  // ───── ciudad
  const cz = v.cz;
  const cityBarrios = detailCity ? barrios.filter((b) => b.city_id === detailCity.id) : [];
  const cityPlaces = places.filter((p) => cityBarrios.some((b) => b.id === p.barrio_id) && (cat === 'all' || p.category === cat));

  // ───── organizador
  const tripCity = trip ? cityById[trip.city_id] : null;
  const tripPlaces = (trip?.items ?? []).map((id) => placeById[id]).filter(Boolean);
  const hotel = tripPlaces.find((p) => p.category === 'hotel');
  const flPrice = trip?.flight_option && tripCity ? flightPrice(tripCity.flight_from, trip.flight_option) : 0;
  const days = Array.from({ length: NIGHTS }, (_, i) => ({ n: 'Día ' + (i + 1), items: [] as { cat: StepKey; n: string; price: string }[] }));
  if (trip?.flight_option && tripCity) {
    const fl = FLIGHTS.find((f) => f.id === trip.flight_option)!;
    days[0].items.push({ cat: 'vuelo', n: `MEX → ${tripCity.iata ?? ''} · ${fl.n}`, price: money(flPrice) });
    days[NIGHTS - 1].items.push({ cat: 'vuelo', n: `Regreso ${tripCity.iata ?? ''} → MEX`, price: 'incl.' });
  }
  if (hotel) {
    days[0].items.push({ cat: 'hotel', n: 'Check-in · ' + hotel.name, price: money(hotel.price * NIGHTS) });
    days[NIGHTS - 1].items.unshift({ cat: 'hotel', n: 'Check-out', price: '' });
  }
  tripPlaces.filter((p) => p.category !== 'hotel').forEach((p, i) => days[[1, 2, 3, 0, 4][i % 5]].items.push({ cat: p.category, n: p.name, price: p.price ? money(p.price) : 'Gratis' }));
  const total = flPrice + tripPlaces.reduce((a, p) => a + (p.category === 'hotel' ? (p.price * NIGHTS) / 2 : p.price), 0);
  const done: Partial<Record<StepKey, boolean>> = { dest: !!(tripCity || city), vuelo: !!trip?.flight_option };
  tripPlaces.forEach((p) => { done[p.category] = true; });

  // ───── búsqueda
  const qq = norm(q.trim());
  const sugg = !qq ? [] : [
    ...continents.filter((c) => norm(c.name).includes(qq)).map((c) => ({ key: 'c' + c.code, n: c.name, d: `Continente · ${cityList(c.code).length} destinos`, price: 'desde ' + money(minFlight(c.code)), color: STEP.dest.c, pick: () => goCont(c.code) })),
    ...cities.filter((c) => norm(c.name).includes(qq) || norm(c.country).includes(qq)).map((c) => ({ key: c.id, n: c.name, d: `${c.country} · ${contByCode[c.continent_code]?.name}`, price: money(c.flight_from), color: STEP.vuelo.c, pick: () => goCity(c.id) })),
  ].slice(0, 6);

  const panel = {
    world: ['Paso 1 · Destino', '¿A dónde vamos?', 'Gira el globo arrastrando y pellizca con dos dedos para acercarte. También puedes tocar un continente.', STEP.dest.c],
    cont: ['Paso 1 · Destino', cont ? contByCode[cont].name : '', 'Sigue pellizcando para acercarte a una ciudad, o tócala. Al pasar por una verás la ruta desde MEX.', STEP.dest.c],
    city: ['Pasos 2 y 3 · Vuelo y hotel', city ? `${city.name}, ${city.country}` : '', isDetail ? (v.city ? 'Toca un barrio o pellízcalo para ver hoteles, restaurantes, bares y museos.' : 'Sigue pellizcando para entrar al mapa de barrios.') : 'Elige vuelo y revisa rangos de hotel. Pellizca hacia afuera para volver.', STEP.vuelo.c],
    barrio: ['Pasos 3 a 7 · Hotel, comer, bares, cultura', barrio ? barrioById[barrio].name : '', 'Añade lo que te guste: se ordena solo en el organizador por día.', STEP.hotel.c],
  }[level] as [string, string, string, string];
  const hint = { world: 'Pellizca con dos dedos para acercar · arrastra para girar', cont: 'Pellizca sobre una ciudad para acercarte', city: isDetail ? (v.city ? 'Pellizca sobre un barrio · hacia afuera para volver al globo' : 'Sigue pellizcando para entrar a la ciudad') : 'Pellizca hacia afuera para alejarte', barrio: '' }[level];

  const crumbs: { n: string; go: () => void }[] = [{ n: 'Mundo', go: goWorld }];
  if (cont) crumbs.push({ n: contByCode[cont].name, go: () => goCont(cont) });
  if (city) crumbs.push({ n: city.name, go: () => (v.city ? globe.animTo({ cx: 480, cy: 300, cz: 1 }) : goCity(city.id)) });
  if (barrio) crumbs.push({ n: barrioById[barrio].name, go: () => goBarrio(barrio) });

  const mapStyle: React.CSSProperties = intro
    ? { flex: '1 1 100%', height: '100vh', minHeight: 600, borderRadius: 0, border: 0 }
    : { flex: '999 1 620px', height: 620, borderRadius: 20, border: '1px solid var(--line)' };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {!intro && (
        <>
          <header className="topbar">
            <Link href="/" className="brand" onClick={(e) => { e.preventDefault(); setIntro(true); goWorld(); }}><Globe />Travesía</Link>
            <label style={{ flex: '1 1 280px', display: 'flex', alignItems: 'center', gap: 10, background: 'var(--panel)', border: '1px solid #222D44', borderRadius: 12, padding: '0 14px', height: 44, position: 'relative' }}>
              <Icon d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" stroke="#94A3B8" />
              <span className="sr-only">Buscar destino</span>
              <input type="search" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && sugg[0]) sugg[0].pick(); }} placeholder="Busca un país, ciudad o continente" style={{ flex: 1, background: 'transparent', border: 0, outline: 'none', color: 'var(--text)' }} />
              {sugg.length > 0 && <Suggestions items={sugg} style={{ top: 50 }} />}
            </label>
            <Link href="/mis-viajes" className="btn btn-sm">Mis viajes</Link>
            {signedIn ? <Link href="/cuenta" className="btn btn-sm">Mi cuenta</Link> : <Link href="/login" className="btn btn-primary btn-sm">Iniciar sesión</Link>}
          </header>
          <nav aria-label="Pasos del viaje" style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, padding: '12px 28px', borderBottom: '1px solid var(--line)' }}>
            <span className="faint" style={{ fontSize: 12, marginRight: 6, textTransform: 'uppercase', letterSpacing: '.08em' }}>Tu ruta</span>
            {STEP_ORDER.map((k, i) => {
              const c = STEP[k].c, d = done[k];
              return (
                <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 7, height: 34, padding: '0 12px 0 5px', borderRadius: 999, fontSize: 13, fontWeight: 600, background: d ? c : c + '14', color: d ? '#0A0F1C' : c, border: `1px solid ${c}${d ? '' : '55'}` }}>
                  <span style={{ width: 24, height: 24, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11, background: d ? '#0A0F1C33' : c + '26' }}>{i + 1}</span>
                  <Icon d={ICON[k]} size={15} />{STEP[k].n}
                </div>
              );
            })}
            <span className="faint" style={{ marginLeft: 'auto', fontSize: 12 }}>Precios de ejemplo en USD, por persona</span>
          </nav>
        </>
      )}

      <main style={intro ? { display: 'flex' } : { display: 'flex', flexWrap: 'wrap', gap: 20, padding: '20px 28px' }}>
        <section
          ref={globe.ref as React.RefObject<HTMLElement>}
          aria-label="Mapa: arrastra para girar, pellizca con dos dedos para acercar o alejar"
          style={{ ...mapStyle, minWidth: 0, position: 'relative', overflow: 'hidden', background: '#070C18', touchAction: 'none', userSelect: 'none', WebkitUserSelect: 'none', cursor: 'grab' }}
        >
          <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label="Globo terráqueo por continentes"
            style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', transition: 'opacity .5s', opacity: v.city ? 0 : 1, pointerEvents: v.city ? 'none' : undefined }}>
            <defs>
              <radialGradient id="ocean" cx="38%" cy="32%" r="75%"><stop offset="0" stopColor="#17335E" /><stop offset="1" stopColor="#081428" /></radialGradient>
              <radialGradient id="shade" cx="38%" cy="32%" r="72%"><stop offset="0.55" stopColor="#000" stopOpacity="0" /><stop offset="1" stopColor="#000" stopOpacity=".5" /></radialGradient>
            </defs>
            {v.k < 1.6 && STARS.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r={s.r} fill="#CBD5E1" opacity={s.o} />)}
            <circle cx={VW / 2} cy={VH / 2} r={R + 8} fill="none" stroke="#60A5FA" strokeOpacity={0.14} strokeWidth={14} />
            <path d={sphere} fill="url(#ocean)" />
            <path d={grat} fill="none" stroke="#fff" strokeOpacity={0.07} strokeWidth={0.7} />
            {continents.map((c) => {
              const sel = cont === c.code, hov = hover === c.code;
              return (
                <path key={c.code} className="land" d={path({ type: 'MultiPolygon', coordinates: GEO[c.code] } as never) ?? ''}
                  fill={hov ? '#3A6B78' : sel ? '#2F5966' : cont ? '#1E3A4A' : '#2B4F5E'} stroke={hov || sel ? '#2DD4BF' : '#0D1B2E'} strokeWidth={hov || sel ? 1.4 : 0.8}
                  onClick={onMap(() => goCont(c.code))} onMouseEnter={() => setHover(c.code)} onMouseLeave={() => setHover(null)} />
              );
            })}
            <path d={sphere} fill="url(#shade)" pointerEvents="none" />
            {arc && <path d={arc} fill="none" stroke="#60A5FA" strokeWidth={2.2} strokeDasharray="7 5" pointerEvents="none" />}
            {vis(MEX) && (() => { const [x, y] = proj(MEX)!; return (
              <g pointerEvents="none"><circle cx={x} cy={y} r={5} fill="#60A5FA" stroke="#0A0F1C" strokeWidth={1.5} />
                <text x={x} y={y + 17} fill="#93C5FD" fontSize={10} fontWeight={700} textAnchor="middle" paintOrder="stroke" stroke="#070C18" strokeWidth={3}>MEX · tu origen</text></g>
            ); })()}
            {cities.filter((c) => vis([c.lon, c.lat])).map((c) => {
              const [x, y] = proj([c.lon, c.lat])!;
              const inCont = cont === c.continent_code, on = hoverCity === c.id || cityId === c.id;
              const show = (inCont && level !== 'world') || v.k >= 3.5;
              return (
                <g key={c.id} className="pin" onClick={onMap(() => goCity(c.id))} onMouseEnter={() => setHoverCity(c.id)} onMouseLeave={() => setHoverCity(null)}>
                  <circle cx={x} cy={y} r={on ? 8 : inCont ? 6 : 3.5} fill={on ? '#2DD4BF' : '#5EEAD4'} opacity={inCont || !cont ? 1 : 0.45} stroke={on ? '#fff' : '#0A0F1C'} strokeWidth={on ? 2.5 : 1.5} />
                  {show && <>
                    <text x={x} y={y - 12} fill="#F1F5F9" fontSize={12.5} fontWeight={600} textAnchor="middle" paintOrder="stroke" stroke="#0A1426" strokeWidth={3.5}>{c.name}</text>
                    <text x={x} y={y + 19} fill="#93C5FD" fontSize={11} fontWeight={600} textAnchor="middle" paintOrder="stroke" stroke="#0A1426" strokeWidth={3.5}>{money(c.flight_from)}</text>
                  </>}
                </g>
              );
            })}
            {level === 'world' && !intro && continents.filter((c) => vis([c.center_lon, c.center_lat])).map((c) => {
              const [x, y] = proj([c.center_lon, c.center_lat])!;
              return (
                <g key={c.code} pointerEvents="none">
                  <text x={x} y={y} fill="#F1F5F9" fontSize={16} fontWeight={600} textAnchor="middle" paintOrder="stroke" stroke="#0A1426" strokeWidth={4} style={{ fontFamily: 'var(--font-display)' }}>{c.name}</text>
                  <text x={x} y={y + 16} fill="#93C5FD" fontSize={11.5} fontWeight={600} textAnchor="middle" paintOrder="stroke" stroke="#0A1426" strokeWidth={3.5}>vuelos desde {money(minFlight(c.code))}</text>
                </g>
              );
            })}
          </svg>

          {v.city && detailCity && (
            <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="xMidYMid meet" role="img" aria-label={`Mapa de ${detailCity.name} por barrios`} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', background: '#141E31' }}>
              <g style={{ transformOrigin: '0 0', transform: `translate(${VW / 2 - v.cx * cz}px, ${VH / 2 - v.cy * cz}px) scale(${cz})` }}>
                {detailCity.id === 'lis' ? <LisbonBackdrop /> : <rect x={-400} y={-400} width={1800} height={1300} fill="#141E31" />}
                {cityBarrios.map((b) => (
                  <g key={b.id} className="pin" onClick={onMap(() => goBarrio(b.id))}>
                    <path d={b.shape} fill={barrio === b.id ? '#2A2550' : '#1D2942'} stroke={barrio === b.id ? '#A78BFA' : '#2F3D5A'} strokeWidth={2 / cz} strokeLinejoin="round" />
                    <text x={b.label_x} y={b.label_y} fill={barrio === b.id ? '#DDD6FE' : '#CBD5E1'} fontSize={15 / cz} fontWeight={600} textAnchor="middle" pointerEvents="none" opacity={barrio && barrio !== b.id ? 0.5 : 1} style={{ fontFamily: 'var(--font-display)' }}>{b.name}</text>
                  </g>
                ))}
                {detailCity.id === 'lis' && <LisbonBackdrop river />}
                {cityPlaces.map((p) => {
                  const mine = barrio === p.barrio_id, added = !!trip?.items.includes(p.id);
                  return (
                    <g key={p.id} className="pin" onClick={onMap(() => goBarrio(p.barrio_id))}>
                      <circle cx={p.map_x} cy={p.map_y} r={(mine ? (added ? 9 : 7) : 4.5) / cz} fill={STEP[p.category].c} opacity={!barrio || mine ? 1 : 0.35} stroke={added ? '#fff' : '#0A0F1C'} strokeWidth={(added ? 2.5 : 1.5) / cz} />
                      {mine && <text x={p.map_x + 11 / cz} y={p.map_y + 4 / cz} fill="#F8FAFC" fontSize={12 / cz} fontWeight={600} paintOrder="stroke" stroke="#141E31" strokeWidth={3.5 / cz} pointerEvents="none">{p.name}</text>}
                    </g>
                  );
                })}
              </g>
            </svg>
          )}

          {intro ? (
            <>
              <div style={{ position: 'absolute', top: 0, left: 0, right: 0, padding: '22px 28px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, pointerEvents: 'none' }}>
                <span className="brand"><Globe />Travesía</span>
                <span data-nogesture style={{ display: 'flex', gap: 8, pointerEvents: 'auto' }}>
                  <Link href="/mis-viajes" className="btn btn-sm" style={{ height: 44 }}>Mis viajes</Link>
                  {signedIn ? <Link href="/cuenta" className="btn btn-sm" style={{ height: 44 }}>Mi cuenta</Link> : <Link href="/login" className="btn btn-primary btn-sm" style={{ height: 44 }}>Iniciar sesión</Link>}
                </span>
              </div>
              <div data-nogesture style={{ position: 'absolute', top: '11vh', left: '50%', transform: 'translateX(-50%)', width: 'min(640px, calc(100% - 32px))', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
                <h1 className="display" style={{ textAlign: 'center', fontSize: 'clamp(32px, 5vw, 52px)', lineHeight: 1.05, letterSpacing: '-0.03em', textShadow: '0 2px 24px #070C18' }}>¿A dónde quieres ir ahora?</h1>
                <div style={{ width: '100%', position: 'relative' }}>
                  <label style={{ display: 'flex', alignItems: 'center', gap: 12, height: 62, padding: '0 20px', borderRadius: 20, background: '#121A2BF2', border: '1px solid #2DD4BF88', boxShadow: '0 12px 40px #00000066' }}>
                    <Icon d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" stroke="#2DD4BF" size={22} />
                    <span className="sr-only">Buscar destino</span>
                    <input type="search" autoFocus value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && sugg[0]) sugg[0].pick(); if (e.key === 'Escape') setQ(''); }}
                      placeholder="Ciudad, país o continente" autoComplete="off" style={{ flex: 1, minWidth: 0, background: 'transparent', border: 0, outline: 'none', color: 'var(--text)', fontSize: 18, fontWeight: 500 }} />
                  </label>
                  {qq && (sugg.length ? <Suggestions items={sugg} style={{ top: 70 }} /> : (
                    <p style={{ position: 'absolute', top: 70, left: 0, right: 0, margin: 0, padding: 14, borderRadius: 18, background: '#121A2BF7', border: '1px solid var(--line-2)' }} className="muted">Aún no tenemos ese destino. Prueba con una ciudad, país o continente.</p>
                  ))}
                </div>
                {!qq && (
                  <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', alignItems: 'center', gap: 8 }}>
                    <span className="muted" style={{ fontSize: 13 }}>Populares:</span>
                    {['lis', 'tyo', 'cun', 'cus', 'par'].filter((id) => cityById[id]).map((id) => (
                      <button key={id} type="button" onClick={() => goCity(id)} style={{ height: 38, padding: '0 14px', borderRadius: 999, border: '1px solid var(--line-2)', background: '#121A2BE6', color: 'var(--text)', fontSize: 13, fontWeight: 600 }}>
                        {cityById[id].name} <span style={{ color: '#93C5FD' }}>{money(cityById[id].flight_from)}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <div data-nogesture style={{ position: 'absolute', left: '50%', bottom: 28, transform: 'translateX(-50%)', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10, width: 'calc(100% - 32px)' }}>
                <p style={{ margin: 0, textAlign: 'center', fontSize: 13, color: '#CBD5E1', textShadow: '0 1px 8px #070C18' }}>Arrastra para girar el globo · pellizca con dos dedos para acercarte · o toca un continente</p>
                <button type="button" className="btn btn-sm" style={{ borderRadius: 999, height: 44 }} onClick={reveal}>Explorar sin destino</button>
              </div>
            </>
          ) : (
            <>
              <nav aria-label="Ruta de zoom" data-nogesture style={{ position: 'absolute', top: 16, left: 16, right: 80, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                {crumbs.map((b, i) => {
                  const last = i === crumbs.length - 1;
                  return <button key={b.n} type="button" onClick={b.go} style={{ height: 36, padding: '0 14px', borderRadius: 999, fontSize: 13, fontWeight: 600, border: `1px solid ${last ? '#2DD4BF' : 'var(--line-2)'}`, background: last ? '#2DD4BF' : '#121A2BE6', color: last ? '#04211D' : 'var(--text)' }}>{b.n}</button>;
                })}
              </nav>
              {v.city && (
                <div data-nogesture style={{ position: 'absolute', left: 16, bottom: 16, display: 'flex', flexWrap: 'wrap', gap: 6, maxWidth: '70%' }}>
                  {(['all', ...CATEGORIES] as const).map((k) => {
                    const c = k === 'all' ? '#E2E8F0' : STEP[k].c, on = cat === k;
                    return (
                      <button key={k} type="button" onClick={() => setCat(k)} aria-pressed={on} style={{ display: 'flex', alignItems: 'center', gap: 6, height: 34, padding: '0 12px', borderRadius: 999, fontSize: 12, fontWeight: 600, border: `1px solid ${c}66`, background: on ? c : '#121A2BE6', color: on ? '#0A0F1C' : c }}>
                        <span style={{ width: 8, height: 8, borderRadius: '50%', background: on && k !== 'all' ? '#0A0F1C' : c }} />{k === 'all' ? 'Todo' : STEP[k].n}
                      </button>
                    );
                  })}
                </div>
              )}
              {hint && <p style={{ position: 'absolute', left: '50%', bottom: 70, transform: 'translateX(-50%)', margin: 0, padding: '8px 16px', borderRadius: 999, background: '#121A2BE6', border: '1px solid var(--line-2)', fontSize: 13, color: '#CBD5E1', whiteSpace: 'nowrap', pointerEvents: 'none' }}>{hint}</p>}
            </>
          )}
          <div data-nogesture style={{ position: 'absolute', right: 16, bottom: 16, display: 'flex', flexDirection: 'column', gap: 6 }}>
            {[['Acercar', '+', () => globe.zoomBy(1.7)], ['Alejar', '−', () => globe.zoomBy(1 / 1.7)]].map(([l, s, fn]) => (
              <button key={l as string} type="button" aria-label={l as string} onClick={fn as () => void} style={{ width: 44, height: 44, borderRadius: 12, border: '1px solid var(--line-2)', background: '#121A2BE6', color: 'var(--text)', fontSize: 22 }}>{s as string}</button>
            ))}
            <button type="button" aria-label="Volver al mundo" onClick={goWorld} style={{ width: 44, height: 44, borderRadius: 12, border: '1px solid var(--line-2)', background: '#121A2BE6', color: 'var(--text)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}><Globe size={20} /></button>
          </div>
        </section>

        {!intro && (
          <aside className="panel card" style={{ flex: '1 1 360px', minWidth: 0, height: 620, overflowY: 'auto', borderRadius: 20, padding: 22 }}>
            <p style={{ margin: '0 0 4px', fontSize: 12, textTransform: 'uppercase', letterSpacing: '.08em', color: panel[3] }}>{panel[0]}</p>
            <h1 className="display" style={{ fontSize: 30, lineHeight: 1.1, marginBottom: 6 }}>{panel[1]}</h1>
            <p className="muted" style={{ margin: '0 0 18px', lineHeight: 1.5 }}>{panel[2]}</p>

            {level === 'world' && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                {continents.map((c) => (
                  <button key={c.code} type="button" className="pick" onClick={() => goCont(c.code)} onMouseEnter={() => setHover(c.code)} onMouseLeave={() => setHover(null)} style={rowBtn}>
                    <span style={{ width: 10, height: 10, borderRadius: '50%', background: STEP.dest.c }} />
                    <span style={{ flex: 1 }}><strong style={{ display: 'block', fontSize: 15 }}>{c.name}</strong><span className="faint" style={{ fontSize: 12 }}>{cityList(c.code).length} destinos</span></span>
                    <span style={{ textAlign: 'right' }}><span className="faint" style={{ display: 'block', fontSize: 11 }}>vuelos desde</span><strong style={{ color: '#93C5FD' }}>{money(minFlight(c.code))}</strong></span>
                  </button>
                ))}
              </div>
            )}

            {level === 'cont' && cont && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {cityList(cont).map((c) => (
                  <button key={c.id} type="button" className="pick" onClick={() => goCity(c.id)} onMouseEnter={() => setHoverCity(c.id)} onMouseLeave={() => setHoverCity(null)} style={{ ...rowBtn, display: 'grid', gridTemplateColumns: 'minmax(0,1fr) auto', gap: '6px 12px' }}>
                    <span><strong className="display" style={{ fontSize: 16 }}>{c.name}</strong><span className="faint" style={{ display: 'block', fontSize: 12 }}>{c.country}</span></span>
                    <span style={{ fontSize: 12, color: STEP.dest.c }}>{c.tag}</span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#93C5FD', fontSize: 13 }}><Icon d={ICON.vuelo} size={14} />Vuelo ida y vuelta {money(c.flight_from)}</span><span />
                    <span style={{ display: 'flex', alignItems: 'center', gap: 6, color: '#C4B5FD', fontSize: 13 }}><Icon d={ICON.hotel} size={14} />Hoteles {money(c.hotel_min)}–{money(c.hotel_max)} / noche</span>
                  </button>
                ))}
              </div>
            )}

            {level === 'city' && city && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div>
                  <h2 style={{ marginBottom: 10, fontSize: 13, color: STEP.vuelo.c, textTransform: 'uppercase', letterSpacing: '.08em' }}>2 · Vuelos MEX → {city.iata}</h2>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                    {FLIGHTS.map((f) => {
                      const sel = trip?.city_id === city.id && trip.flight_option === f.id;
                      return (
                        <div key={f.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 14, background: sel ? '#60A5FA1F' : 'var(--panel-2)', border: `1px solid ${sel ? '#60A5FA' : '#222D44'}` }}>
                          <span style={{ flex: 1 }}><strong style={{ display: 'block' }}>{f.n}</strong><span className="faint" style={{ fontSize: 12 }}>{f.note}</span></span>
                          <strong style={{ fontSize: 16, color: '#93C5FD' }}>{money(flightPrice(city.flight_from, f.id))}</strong>
                          <button type="button" onClick={() => chooseFlight(city.id, f.id)} aria-pressed={sel} style={{ height: 36, padding: '0 12px', borderRadius: 10, fontSize: 12, fontWeight: 600, border: '1px solid #60A5FA', background: sel ? '#60A5FA' : 'transparent', color: sel ? '#0A0F1C' : '#93C5FD' }}>{sel ? '✓ Elegido' : 'Elegir'}</button>
                        </div>
                      );
                    })}
                  </div>
                </div>
                <div>
                  <h2 style={{ marginBottom: 10, fontSize: 13, color: STEP.hotel.c, textTransform: 'uppercase', letterSpacing: '.08em' }}>Barrios · dónde quedarte</h2>
                  {isDetail ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      {cityBarrios.map((b) => (
                        <button key={b.id} type="button" className="pick" onClick={() => goBarrio(b.id)} style={rowBtn}>
                          <span style={{ flex: 1 }}><strong style={{ display: 'block', fontSize: 15 }}>{b.name}</strong><span className="muted" style={{ fontSize: 12 }}>{b.vibe}</span></span>
                          <span style={{ textAlign: 'right', fontSize: 12, color: '#C4B5FD' }}>hoteles desde<strong style={{ display: 'block', fontSize: 15 }}>{money(b.hotel_from)}</strong></span>
                        </button>
                      ))}
                    </div>
                  ) : (
                    <p className="muted" style={{ margin: 0, padding: 14, borderRadius: 14, background: 'var(--panel-2)', border: '1px dashed #334155', lineHeight: 1.5 }}>
                      Hoteles de {money(city.hotel_min)} a {money(city.hotel_max)} por noche. El mapa de barrios de esta ciudad llegará pronto{detailCity ? <> · <button type="button" onClick={() => goCity(detailCity.id)} style={{ background: 'none', border: 0, padding: 0, color: '#7DD3FC', textDecoration: 'underline' }}>Ver {detailCity.name}</button></> : null}.
                    </p>
                  )}
                </div>
              </div>
            )}

            {level === 'barrio' && barrio && (
              <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                {places.filter((p) => p.barrio_id === barrio && (cat === 'all' || p.category === cat)).map((p) => {
                  const c = STEP[p.category].c, added = !!trip?.items.includes(p.id);
                  return (
                    <div key={p.id} style={{ display: 'flex', gap: 10, alignItems: 'center', padding: 12, borderRadius: 14, background: added ? c + '14' : 'var(--panel-2)', border: `1px solid ${added ? c + '66' : '#222D44'}` }}>
                      <span style={{ flex: 'none', width: 40, height: 40, borderRadius: 12, display: 'flex', alignItems: 'center', justifyContent: 'center', background: c + '26', color: c }}><Icon d={ICON[p.category]} /></span>
                      <span style={{ flex: 1, minWidth: 0 }}>
                        <strong style={{ display: 'block' }}>{p.name}</strong>
                        <span className="muted" style={{ fontSize: 12 }}>{STEP[p.category].n} · {p.kind}</span>
                        <span style={{ display: 'block', fontSize: 12, marginTop: 2, color: c }}>{p.stars ? '★'.repeat(p.stars) + '☆'.repeat(5 - p.stars) + '  ' : ''}{p.price_label}</span>
                        <Link href={`/lugar/${p.id}`} style={{ fontSize: 12, fontWeight: 600, color: '#C4B5FD' }}>Ver detalle →</Link>
                      </span>
                      <button type="button" onClick={() => togglePlace(p.id)} aria-label={(added ? 'Quitar ' : 'Añadir ') + p.name + ' del viaje'} style={{ flex: 'none', height: 36, padding: '0 12px', borderRadius: 10, fontSize: 12, fontWeight: 600, border: `1px solid ${c}`, background: added ? c : 'transparent', color: added ? '#0A0F1C' : c }}>{added ? '✓ En tu viaje' : '+ Añadir'}</button>
                    </div>
                  );
                })}
              </div>
            )}
          </aside>
        )}
      </main>

      {!intro && (
        <section aria-label="Organizador del viaje" className="card" style={{ margin: '0 28px 28px', padding: 22, borderRadius: 20 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 16, marginBottom: 16 }}>
            <div style={{ flex: '1 1 300px' }}>
              <p style={{ margin: '0 0 4px', fontSize: 12, textTransform: 'uppercase', letterSpacing: '.08em', color: STEP.lugar.c }}>Organizador</p>
              <h2 className="display" style={{ fontSize: 24 }}>{tripCity ? `Tu viaje a ${tripCity.name} · ${NIGHTS} noches · 2 viajeros` : city ? `Tu viaje a ${city.name}` : 'Tu viaje · elige un destino para empezar'}</h2>
              <p className="faint" style={{ margin: '4px 0 0', fontSize: 12 }}>
                {canSave ? (trip?.id ? 'Guardado en Mis viajes' : 'Se guarda en Mis viajes en cuanto añadas algo') : signedIn ? <>Termina la <Link href="/mfa?next=/">verificación en dos pasos</Link> para guardar</> : <><Link href="/login?next=/">Inicia sesión</Link> para guardarlo en Mis viajes</>}
              </p>
            </div>
            <div style={{ textAlign: 'right' }}>
              <span className="faint" style={{ display: 'block', fontSize: 12 }}>Estimado por persona</span>
              <strong className="display" style={{ fontSize: 26 }}>{money(total)}</strong>
            </div>
            {trip?.id ? <Link href={`/viaje/${trip.id}`} className="btn btn-primary">Revisar y reservar</Link> : <Link href={signedIn ? '/mis-viajes' : '/login?next=/'} className="btn btn-primary">Reservar todo</Link>}
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 10 }}>
            {days.map((d) => (
              <div key={d.n} style={{ background: 'var(--field)', border: '1px solid var(--line)', borderRadius: 14, padding: 12, minHeight: 150, display: 'flex', flexDirection: 'column', gap: 8 }}>
                <strong style={{ fontSize: 13 }}>{d.n}</strong>
                {d.items.map((it, i) => {
                  const c = STEP[it.cat].c;
                  return (
                    <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 10px', borderRadius: 10, fontSize: 12, background: c + '1F', color: c, boxShadow: `inset 0 0 0 1px ${c}55` }}>
                      <Icon d={ICON[it.cat]} size={14} /><span style={{ flex: 1, minWidth: 0, color: 'var(--text)' }}>{it.n}</span><span>{it.price}</span>
                    </div>
                  );
                })}
                {!d.items.length && <span style={{ fontSize: 12, color: '#64748B', border: '1px dashed var(--line-2)', borderRadius: 10, padding: 10 }}>Día libre — añade lugares desde el mapa</span>}
              </div>
            ))}
          </div>
        </section>
      )}

      {toast && <div role="status" style={{ position: 'fixed', left: '50%', bottom: 24, transform: 'translateX(-50%)', padding: '12px 18px', borderRadius: 14, background: '#1A2438', border: '1px solid var(--line-2)', zIndex: 10 }}>{toast}</div>}
    </div>
  );
}

const rowBtn: React.CSSProperties = { display: 'flex', alignItems: 'center', gap: 12, padding: 14, borderRadius: 14, border: '1px solid #222D44', background: 'var(--panel-2)', color: 'inherit', textAlign: 'left' };

function Suggestions({ items, style }: { items: { key: string; n: string; d: string; price: string; color: string; pick: () => void }[]; style: React.CSSProperties }) {
  return (
    <div data-nogesture style={{ position: 'absolute', left: 0, right: 0, padding: 6, borderRadius: 18, background: '#121A2BF7', border: '1px solid var(--line-2)', boxShadow: '0 16px 40px #00000080', display: 'flex', flexDirection: 'column', zIndex: 5, ...style }}>
      {items.map((s) => (
        <button key={s.key} type="button" className="pick" onClick={s.pick} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderRadius: 12, border: 0, background: 'transparent', color: 'inherit', textAlign: 'left' }}>
          <span style={{ flex: 'none', width: 10, height: 10, borderRadius: '50%', background: s.color }} />
          <span style={{ flex: 1 }}><strong style={{ display: 'block', fontSize: 15 }}>{s.n}</strong><span className="muted" style={{ fontSize: 12 }}>{s.d}</span></span>
          <span style={{ fontSize: 13, color: '#93C5FD', fontWeight: 600 }}>{s.price}</span>
        </button>
      ))}
    </div>
  );
}
