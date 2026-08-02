import { BINS, type SexDistribution } from "@/lib/wage";

const WIDTH = 720;
const HEIGHT = 190;
const PAD_BOTTOM = 26;

/*
  階級の幅が20・50・100・200千円と一定でないので、棒の高さは人数そのままでは
  意味を持たない。幅の広い階級ほど人数が積み上がって見えてしまう。
  高さは「人数 ÷ 階級幅」（＝密度）で取り、横幅は実際の階級幅に比例させる。
  これでどの棒も面積が人数を表し、形が正しく読める。
*/
const X_MIN = 80;
const X_MAX = 700; // これ以上は該当者がごく少なく、潰れて読めなくなる。

const TICKS = [100, 200, 300, 400, 500, 600, 700];

export function DistributionChart({
  dist,
  you,
  median,
}: {
  dist: SexDistribution;
  /** 自分の所定内給与額（千円/月）。未入力なら線を出さない。 */
  you?: number;
  median?: number;
}) {
  const total = dist.counts.reduce((sum, n) => sum + n, 0);

  const bars = BINS.map((bin, i) => {
    const lower = bin.lower ?? X_MIN;
    const upper = bin.upper ?? X_MAX;
    const width = upper - lower;
    return {
      lower,
      upper,
      density: width > 0 ? (dist.counts[i] ?? 0) / width : 0,
    };
  }).filter((b) => b.upper > X_MIN && b.lower < X_MAX);

  const maxDensity = Math.max(...bars.map((b) => b.density), 1);
  const scaleX = (v: number) =>
    ((Math.min(Math.max(v, X_MIN), X_MAX) - X_MIN) / (X_MAX - X_MIN)) * WIDTH;
  const barHeight = (d: number) => (d / maxDensity) * (HEIGHT - PAD_BOTTOM);

  const youX = you === undefined ? undefined : scaleX(you);
  const clipped = you !== undefined && you > X_MAX;

  return (
    <figure className="mt-6">
      <svg
        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
        className="w-full"
        role="img"
        aria-label={
          you === undefined
            ? "所定内給与額の分布"
            : `所定内給与額の分布。あなたの位置は月額${(you / 10).toFixed(1)}万円。`
        }
      >
        {bars.map((b) => {
          const x = scaleX(b.lower);
          const w = Math.max(scaleX(b.upper) - x, 0.5);
          const h = barHeight(b.density);
          const contains = you !== undefined && you >= b.lower && you < b.upper;
          return (
            <rect
              key={b.lower}
              x={x}
              y={HEIGHT - PAD_BOTTOM - h}
              width={Math.max(w - 1, 0.5)}
              height={h}
              fill={contains ? "var(--accent)" : "var(--accent-soft)"}
            />
          );
        })}

        <line
          x1={0}
          y1={HEIGHT - PAD_BOTTOM}
          x2={WIDTH}
          y2={HEIGHT - PAD_BOTTOM}
          stroke="var(--line)"
        />

        {median !== undefined && (
          <line
            x1={scaleX(median)}
            y1={4}
            x2={scaleX(median)}
            y2={HEIGHT - PAD_BOTTOM}
            stroke="var(--ink-faint)"
            strokeWidth={1}
            strokeDasharray="3 3"
          />
        )}

        {youX !== undefined && !clipped && (
          <>
            <line
              x1={youX}
              y1={0}
              x2={youX}
              y2={HEIGHT - PAD_BOTTOM}
              stroke="var(--you)"
              strokeWidth={2}
            />
            <circle cx={youX} cy={0} r={4} fill="var(--you)" />
          </>
        )}

        {TICKS.map((t) => (
          <text
            key={t}
            x={scaleX(t)}
            y={HEIGHT - 8}
            /* 両端の目盛りは中央揃えだと軸の外にはみ出して切れる。 */
            textAnchor={t === X_MAX ? "end" : t === TICKS[0] ? "start" : "middle"}
            fontSize={11}
            fill="var(--ink-faint)"
          >
            {t / 10}万
          </text>
        ))}
      </svg>

      <figcaption className="mt-2 text-xs leading-6 text-ink-faint">
        横軸は所定内給与額（月額）、縦軸はその金額帯にいる人の多さ。
        階級の幅が一定でないため、高さは人数を階級幅で割った密度で描いています。
        {median !== undefined && "点線が中位数（ちょうど真ん中の人）。"}
        {clipped && (
          <span className="text-you">
            {" "}
            入力額が70万円を超えているため、線はグラフの外にあります。
          </span>
        )}{" "}
        母数 {total.toLocaleString("ja-JP")} 人。
      </figcaption>
    </figure>
  );
}
