/** Fondo dibujado del mapa de Lisboa (parques, avenidas, río y puente). */
export function LisbonBackdrop({ river = false }: { river?: boolean }) {
  if (river) {
    return (
      <g pointerEvents="none">
        <path d="M-400 440 L0 420 C200 402 380 410 520 396 S800 362 1000 330 L1400 310 L1400 900 L-400 900Z" fill="#0B2440" stroke="#1E4A73" strokeWidth={1.5} />
        <text x={560} y={470} fill="#3B82F6" opacity={0.8} fontSize={18} fontStyle="italic" letterSpacing=".3em">RÍO TAJO</text>
        <path d="M392 404 L362 520" stroke="#F87171" strokeWidth={4} opacity={0.7} />
        <text x={300} y={470} fill="#94A3B8" fontSize={10}>Ponte 25 de Abril</text>
      </g>
    );
  }
  return (
    <g pointerEvents="none">
      <rect x={-400} y={-400} width={1800} height={1300} fill="#141E31" />
      <path d="M120 120 C200 70 330 95 345 170 C300 235 175 232 128 200Z" fill="#15302A" />
      <text x={232} y={160} fill="#4ADE80" opacity={0.7} fontSize={12} textAnchor="middle">Monsanto</text>
      <path d="M640 30 L668 200 M520 210 L380 150 L230 270 M668 200 L860 120 M300 280 L520 300 L655 330" fill="none" stroke="#22304A" strokeWidth={3} strokeLinecap="round" />
      <text x={634} y={110} transform="rotate(80 634 110)" fill="#64748B" fontSize={10}>Av. da Liberdade</text>
    </g>
  );
}
