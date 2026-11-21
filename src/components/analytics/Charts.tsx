// Small, dependency-free SVG charts. They render on the server and each has a hidden data table for screen readers.

function niceMax(v: number) {
  if (v <= 4) return 4;
  const pow = 10 ** Math.floor(Math.log10(v));
  const n = v / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
}
const fmt = (n: number) => n.toLocaleString("en-LK");
const W = 640, H = 240, PL = 44, PR = 12, PT = 12, PB = 28;

type Axes = { max: number; y: (v: number) => number };
function Grid({ max, y }: Axes) {
  return (
    <>
      {[0, 0.25, 0.5, 0.75, 1].map((t) => (
        <g key={t}>
          <line x1={PL} x2={W - PR} y1={y(max * t)} y2={y(max * t)} stroke="var(--line)" strokeWidth={1} />
          <text x={PL - 8} y={y(max * t) + 4} textAnchor="end" fontSize={11} fill="#64748b">{fmt(Math.round(max * t))}</text>
        </g>
      ))}
    </>
  );
}

export function LineChart({ data, title, valueLabel }: { data: { label: string; value: number }[]; title: string; valueLabel: string }) {
  const max = niceMax(Math.max(0, ...data.map((d) => d.value)));
  const x = (i: number) => PL + (data.length <= 1 ? (W - PL - PR) / 2 : (i * (W - PL - PR)) / (data.length - 1));
  const y = (v: number) => PT + (H - PT - PB) * (1 - v / max);
  const pts = data.map((d, i) => `${x(i)},${y(d.value)}`).join(" ");
  const step = Math.max(1, Math.ceil(data.length / 6));
  const total = data.reduce((s, d) => s + d.value, 0);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`${title}. ${fmt(total)} ${valueLabel.toLowerCase()} in total.`} className="h-auto w-full">
        <title>{title}</title>
        <Grid max={max} y={y} />
        {data.length > 1 && <polygon points={`${x(0)},${y(0)} ${pts} ${x(data.length - 1)},${y(0)}`} fill="var(--tea)" fillOpacity={0.12} />}
        <polyline points={pts} fill="none" stroke="var(--tea)" strokeWidth={2.5} strokeLinejoin="round" strokeLinecap="round" />
        {data.map((d, i) => (i % step === 0 || i === data.length - 1) && (
          <text key={i} x={x(i)} y={H - 8} textAnchor={i === 0 ? "start" : i === data.length - 1 ? "end" : "middle"} fontSize={11} fill="#64748b">{d.label}</text>
        ))}
        {data.length > 0 && <circle cx={x(data.length - 1)} cy={y(data[data.length - 1].value)} r={4} fill="var(--tea)" />}
      </svg>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead><tr><th>Day</th><th>{valueLabel}</th></tr></thead>
        <tbody>{data.map((d) => <tr key={d.label}><td>{d.label}</td><td>{d.value}</td></tr>)}</tbody>
      </table>
    </figure>
  );
}

export function BarChart({ data, series, title }: { data: { label: string; values: number[] }[]; series: { name: string; color: string }[]; title: string }) {
  const max = niceMax(Math.max(0, ...data.flatMap((d) => d.values)));
  const y = (v: number) => PT + (H - PT - PB) * (1 - v / max);
  const groupW = (W - PL - PR) / Math.max(1, data.length);
  const barW = Math.min(26, (groupW * 0.7) / series.length);
  return (
    <figure>
      <ul className="mb-2 flex flex-wrap gap-4 text-xs text-slate-600">
        {series.map((s) => <li key={s.name} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: s.color }} aria-hidden />{s.name}</li>)}
      </ul>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={title} className="h-auto w-full">
        <title>{title}</title>
        <Grid max={max} y={y} />
        {data.map((d, gi) => {
          const gx = PL + gi * groupW + (groupW - barW * series.length) / 2;
          return (
            <g key={d.label}>
              {d.values.map((v, si) => (
                <rect key={si} x={gx + si * barW} y={y(v)} width={barW - 2} height={Math.max(0, y(0) - y(v))} rx={3} fill={series[si].color}>
                  <title>{`${d.label}: ${series[si].name} ${v}`}</title>
                </rect>
              ))}
              <text x={PL + gi * groupW + groupW / 2} y={H - 8} textAnchor="middle" fontSize={11} fill="#64748b">{d.label}</text>
            </g>
          );
        })}
      </svg>
      <table className="sr-only">
        <caption>{title}</caption>
        <thead><tr><th>Month</th>{series.map((s) => <th key={s.name}>{s.name}</th>)}</tr></thead>
        <tbody>{data.map((d) => <tr key={d.label}><td>{d.label}</td>{d.values.map((v, i) => <td key={i}>{v}</td>)}</tr>)}</tbody>
      </table>
    </figure>
  );
}
