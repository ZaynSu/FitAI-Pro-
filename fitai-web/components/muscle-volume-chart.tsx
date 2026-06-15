// 按部位分色的容量折线图 — 同部位跨次对比才有意义
// 每个肌群一条线,X 轴为训练日期,Y 轴为该肌群当次容量(kg·rep)
import { MUSCLE_COLORS, type Muscle } from "@/lib/intensity";

export interface MuscleSeriesPoint { date: string; volume: number }
export interface MuscleSeries { muscle: Muscle; points: MuscleSeriesPoint[] }

export function MuscleVolumeChart({ series, dates }: { series: MuscleSeries[]; dates: string[] }) {
  if (!series.length || dates.length < 1) {
    return <p className="text-slate-500 text-sm">还没有足够数据。完成几次训练后这里按部位显示容量趋势。</p>;
  }

  const W = 640, H = 280, padL = 44, padR = 12, padT = 12, padB = 28;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const allVols = series.flatMap((s) => s.points.map((p) => p.volume));
  const maxV = Math.max(...allVols, 1);

  // X: 按 dates 索引均匀分布
  const xOf = (date: string) => {
    const i = dates.indexOf(date);
    if (dates.length === 1) return padL + innerW / 2;
    return padL + (i / (dates.length - 1)) * innerW;
  };
  const yOf = (v: number) => padT + innerH - (v / maxV) * innerH;

  // Y 轴刻度(4 档)
  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((t) => ({ v: Math.round(maxV * t), y: padT + innerH - t * innerH }));

  return (
    <div>
      <div className="overflow-x-auto">
        <svg viewBox={`0 0 ${W} ${H}`} className="w-full" style={{ minWidth: 520 }}>
          {/* 网格 + Y 轴刻度 */}
          {yTicks.map((t, i) => (
            <g key={i}>
              <line x1={padL} y1={t.y} x2={W - padR} y2={t.y} stroke="#1e2d42" strokeWidth={1} />
              <text x={padL - 6} y={t.y + 3} textAnchor="end" fontSize={9} fill="#8ca0b8">{t.v}</text>
            </g>
          ))}
          {/* X 轴日期 */}
          {dates.map((d, i) => {
            if (dates.length > 8 && i % Math.ceil(dates.length / 8) !== 0) return null;
            return <text key={d} x={xOf(d)} y={H - 8} textAnchor="middle" fontSize={9} fill="#8ca0b8">{d.slice(5)}</text>;
          })}
          {/* 每个肌群一条折线 */}
          {series.map((s) => {
            const color = MUSCLE_COLORS[s.muscle];
            const pts = s.points.map((p) => `${xOf(p.date)},${yOf(p.volume)}`).join(" ");
            return (
              <g key={s.muscle}>
                <polyline points={pts} fill="none" stroke={color} strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
                {s.points.map((p, i) => (
                  <circle key={i} cx={xOf(p.date)} cy={yOf(p.volume)} r={3} fill={color}>
                    <title>{`${s.muscle} · ${p.date} · ${p.volume} kg·rep`}</title>
                  </circle>
                ))}
              </g>
            );
          })}
        </svg>
      </div>
      {/* 图例 */}
      <div className="flex flex-wrap gap-x-4 gap-y-1 mt-2">
        {series.map((s) => (
          <span key={s.muscle} className="inline-flex items-center gap-1 text-xs text-slate-300">
            <span className="inline-block w-3 h-0.5 rounded" style={{ background: MUSCLE_COLORS[s.muscle] }} />
            {s.muscle}
          </span>
        ))}
      </div>
      <p className="text-xs text-slate-500 mt-2">💡 同一部位跨次对比才有意义 · 峰值 {maxV} kg·rep</p>
    </div>
  );
}
