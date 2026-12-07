import Link from 'next/link';
import { notFound } from 'next/navigation';
import { Icon } from '@/components/Brand';
import { TopBar } from '@/components/TopBar';
import { getCatalog } from '@/lib/catalog';
import { ICON, STEP } from '@/lib/design';

export const dynamic = 'force-dynamic';

export default async function PlacePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const catalog = await getCatalog();
  const place = catalog.places.find((p) => p.id === id);
  if (!place) notFound();
  const barrio = catalog.barrios.find((b) => b.id === place.barrio_id)!;
  const city = catalog.cities.find((c) => c.id === barrio.city_id)!;
  const near = catalog.places.filter((p) => p.barrio_id === barrio.id && p.id !== place.id);
  const c = STEP[place.category].c;
  const [bx, by, bw, bh] = barrio.bbox;
  return (
    <>
      <TopBar current="explorar" />
      <main style={{ maxWidth: 1100, margin: '0 auto', padding: 28, display: 'flex', flexDirection: 'column', gap: 22 }}>
        <nav aria-label="Ubicación" className="faint" style={{ display: 'flex', flexWrap: 'wrap', gap: 8, fontSize: 13 }}>
          <Link href="/">Mundo</Link><span>›</span><span>{city.name}</span><span>›</span><span>{barrio.name}</span><span>›</span><span style={{ color: 'var(--text)' }}>{place.name}</span>
        </nav>
        <div>
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6, height: 28, padding: '0 12px', borderRadius: 999, background: c + '26', color: c, fontSize: 12, fontWeight: 600 }}><Icon d={ICON[place.category]} size={14} />{STEP[place.category].n}</span>
          <h1 className="display" style={{ fontSize: 42, margin: '10px 0 6px', lineHeight: 1.05 }}>{place.name}</h1>
          <p className="muted" style={{ margin: 0, fontSize: 15 }}>
            {place.stars ? <span style={{ color: '#FACC15', letterSpacing: 2 }} aria-label={`${place.stars} de 5 estrellas`}>{'★'.repeat(place.stars)}{'☆'.repeat(5 - place.stars)} · </span> : null}
            {place.kind} · {barrio.name}, {city.name} · <span style={{ color: c }}>{place.price_label}</span>
          </p>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 22, alignItems: 'flex-start' }}>
          <section className="card" style={{ flex: '2 1 420px', padding: 20, lineHeight: 1.65 }}>
            <h2 style={{ fontSize: 18, marginBottom: 8 }}>Sobre este lugar</h2>
            <p className="muted" style={{ margin: 0 }}>{place.description ?? 'Pronto: descripción, fotos y reseñas de este lugar.'}</p>
          </section>
          <section className="card" style={{ flex: '1 1 300px', padding: 16 }}>
            <h2 style={{ fontSize: 16, marginBottom: 10 }}>Qué hay cerca en {barrio.name}</h2>
            <svg viewBox={`${bx - 20} ${by - 20} ${bw + 40} ${bh + 40}`} role="img" aria-label={`Mapa de ${barrio.name}`} style={{ width: '100%', aspectRatio: '1', borderRadius: 12, background: '#141E31' }}>
              <path d={barrio.shape} fill="#2A2550" stroke="#A78BFA" strokeWidth={1.5} />
              {near.map((p) => <circle key={p.id} cx={p.map_x} cy={p.map_y} r={5} fill={STEP[p.category].c} stroke="#0A0F1C" strokeWidth={1.5} />)}
              <circle cx={place.map_x} cy={place.map_y} r={9} fill={c} stroke="#fff" strokeWidth={2.5} />
            </svg>
            <ul style={{ listStyle: 'none', margin: '12px 0 0', padding: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
              {near.map((p) => (
                <li key={p.id}><Link href={`/lugar/${p.id}`} style={{ display: 'flex', alignItems: 'center', gap: 8, color: 'var(--text)', textDecoration: 'none' }}><span style={{ width: 10, height: 10, borderRadius: '50%', background: STEP[p.category].c }} />{p.name}<span className="faint" style={{ marginLeft: 'auto', fontSize: 12 }}>{STEP[p.category].n}</span></Link></li>
              ))}
            </ul>
          </section>
        </div>
        <Link href="/" className="btn" style={{ alignSelf: 'flex-start' }}>← Volver al mapa para añadirlo a tu viaje</Link>
      </main>
    </>
  );
}
