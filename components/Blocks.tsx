// An original drawing of HDB blocks: common corridors, laundry poles, void decks and a painted block number.
const WASH = ["#f7c948", "#2f9c95", "#ffffff", "#f28ab2", "#4b7fd1", "#d81e2c"];
const rand = (n: number) => { const x = Math.sin(n * 91.7) * 43758.5; return x - Math.floor(x); };

function Block({ x, w, floors, wall, trim, seed, number }: {
  x: number; w: number; floors: number; wall: string; trim: string; seed: number; number?: string;
}) {
  const fh = 30, base = 400 - 34, top = base - floors * fh, units = Math.floor(w / 34);
  return (
    <g>
      <rect x={x} y={top - 10} width={w} height={floors * fh + 10} fill={wall} />
      <rect x={x + w * 0.3} y={top - 34} width={56} height={26} fill={wall} />
      <rect x={x} y={top - 12} width={w} height={6} fill={number ? wall : trim} />
      {Array.from({ length: floors }, (_, f) => {
        const y = top + f * fh;
        return (
          <g key={f}>
            <rect x={x} y={y + 2} width={w} height={17} fill="#4a1a26" />
            {Array.from({ length: units }, (_, u) => {
              const s = seed + f * 31 + u, ux = x + 6 + u * 34;
              return (
                <g key={u}>
                  <rect x={ux} y={y + 5} width={8} height={14} fill={rand(s) > 0.5 ? "#c98b5e" : "#8fb7b0"} />
                  <rect x={ux + 12} y={y + 6} width={14} height={8} fill={rand(s + 7) > 0.45 ? "#ffd86b" : "#7d3a46"} />
                </g>
              );
            })}
            <rect x={x} y={y + 19} width={w} height={13} fill={wall} />
            <rect x={x} y={y + 19} width={w} height={3} fill={trim} />
            {Array.from({ length: units }, (_, u) => {
              const s = seed * 3 + f * 17 + u * 5;
              if (rand(s) < 0.8) return null;
              const px = x + 8 + u * 34;
              return (
                <g key={u}>
                  <path d={`M${px} ${y + 21}h30`} stroke="#6b3b22" strokeWidth={1.5} />
                  {[0, 10, 20].map((d, i) => (
                    <rect key={d} x={px + d} y={y + 21} width={8} height={9 + rand(s + i) * 6} fill={WASH[Math.floor(rand(s + i * 3) * WASH.length)]} />
                  ))}
                </g>
              );
            })}
          </g>
        );
      })}
      <rect x={x} y={base} width={w} height={34} fill="#3b111c" />
      {Array.from({ length: Math.floor(w / 48) + 1 }, (_, i) => <rect key={i} x={x + i * 48} y={base} width={10} height={34} fill={wall} />)}
      {number && (
        <g>
          <rect x={x + w} y={top - 10} width={104} height={floors * fh + 44} fill="#fff" />
          <rect x={x + w} y={top - 10} width={14} height={floors * fh + 44} fill={trim} />
          <text x={x + w + 59} y={top + 74} textAnchor="middle" className="blk" fontSize={56} fill="#d81e2c">{number.slice(0, 2)}</text>
          <text x={x + w + 59} y={top + 122} textAnchor="middle" className="blk" fontSize={56} fill="#d81e2c">{number.slice(2)}</text>
        </g>
      )}
    </g>
  );
}

const Tree = ({ x, s = 1 }: { x: number; s?: number }) => (
  <g transform={`translate(${x} 400) scale(${s})`}>
    <path d="M-3 0 L-2 -40 L-26 -62 M-1 -36 L24 -64 M0 -30 V-66" stroke="#4a2417" strokeWidth={5} fill="none" />
    <ellipse cx={-26} cy={-70} rx={38} ry={17} fill="#1f6b4a" /><ellipse cx={26} cy={-73} rx={42} ry={19} fill="#1f6b4a" />
    <ellipse cx={0} cy={-84} rx={44} ry={18} fill="#2b8560" />
  </g>
);

export const Blocks = ({ year }: { year: number }) => (
  <svg className="blocks" viewBox="-400 0 2000 400" preserveAspectRatio="xMaxYMax slice" aria-hidden="true">
    <Block x={-420} w={330} floors={5} wall="#d9e6b8" trim="#6f9a3a" seed={57} />
    <Block x={-20} w={360} floors={4} wall="#f3c9b4" trim="#c65a3c" seed={3} />
    <Block x={420} w={330} floors={6} wall="#bfe0dc" trim="#2f9c95" seed={11} />
    <Block x={1440} w={220} floors={7} wall="#f6dfa0" trim="#dd9a1f" seed={23} />
    <Block x={840} w={476} floors={10} wall="#fdf4ee" trim="#d81e2c" seed={41} number={String(year)} />
    <Tree x={-50} s={1.2} /><Tree x={385} s={1.1} /><Tree x={790} s={1.25} /><Tree x={1450} s={1.15} /><Tree x={90} s={0.9} />
    <rect x={-400} y={394} width={2000} height={6} fill="#1f6b4a" />
  </svg>
);
