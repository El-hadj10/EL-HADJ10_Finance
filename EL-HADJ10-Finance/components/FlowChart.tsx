import { useEffect, useRef, useState, type PointerEvent } from "react";

export type ChartPoint = { label: string; income: number; expenses: number };

type Props = {
  data: ChartPoint[];
  max: number;
  ticks: number[];
  formatValue: (value: number) => string;
  symbol?: string;
};

const PAD = { top: 12, right: 8, bottom: 20, left: 34 };

/** Courbe lissée sans dépassement (même rendu que la courbe monotone de recharts). */
function smoothPath(points: [number, number][]): string {
  const count = points.length;
  if (count === 0) return "";
  if (count === 1) return `M${points[0][0]},${points[0][1]}`;

  const dx: number[] = [];
  const slope: number[] = [];
  for (let i = 0; i < count - 1; i += 1) {
    dx[i] = points[i + 1][0] - points[i][0];
    slope[i] = dx[i] === 0 ? 0 : (points[i + 1][1] - points[i][1]) / dx[i];
  }

  const tangent: number[] = new Array(count).fill(0);
  tangent[0] = slope[0];
  tangent[count - 1] = slope[count - 2];
  for (let i = 1; i < count - 1; i += 1) {
    if (slope[i - 1] * slope[i] <= 0) {
      tangent[i] = 0;
    } else {
      const previous = 2 * dx[i] + dx[i - 1];
      const next = dx[i] + 2 * dx[i - 1];
      tangent[i] = (previous + next) / (previous / slope[i - 1] + next / slope[i]);
    }
  }

  let path = `M${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < count - 1; i += 1) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const handle = dx[i] / 3;
    path += `C${x0 + handle},${y0 + tangent[i] * handle},${x1 - handle},${y1 - tangent[i + 1] * handle},${x1},${y1}`;
  }
  return path;
}

export function FlowChart({ data, max, ticks, formatValue, symbol = "€" }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [active, setActive] = useState<number | null>(null);

  useEffect(() => {
    const node = wrapRef.current;
    if (!node) return;
    const update = () => setSize({ width: node.clientWidth, height: node.clientHeight });
    update();
    if (typeof ResizeObserver === "undefined") {
      window.addEventListener("resize", update);
      return () => window.removeEventListener("resize", update);
    }
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  const { width, height } = size;
  const plotWidth = Math.max(0, width - PAD.left - PAD.right);
  const plotHeight = Math.max(0, height - PAD.top - PAD.bottom);
  const count = data.length;
  const baseY = PAD.top + plotHeight;

  const xAt = (index: number) => PAD.left + (count <= 1 ? plotWidth / 2 : (plotWidth * index) / (count - 1));
  const yAt = (value: number) => baseY - (max > 0 ? Math.min(1, Math.max(0, value / max)) * plotHeight : 0);

  if (width < 60 || height < 60) {
    return <div ref={wrapRef} style={{ width: "100%", height: "100%" }} />;
  }

  const points: [number, number][] = data.map((point, index) => [xAt(index), yAt(point.income)]);
  const line = smoothPath(points);
  const area = count > 0 ? `${line}L${xAt(count - 1)},${baseY}L${xAt(0)},${baseY}Z` : "";

  const labelStep = Math.max(1, Math.ceil(count / Math.max(1, Math.floor(plotWidth / 46))));
  const labelIndices = new Set<number>();
  for (let index = count - 1; index >= 0; index -= labelStep) labelIndices.add(index);
  const activePoint = active !== null && active >= 0 && active < count ? data[active] : null;

  function selectByPointer(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = count <= 1 ? 0 : (event.clientX - rect.left - PAD.left) / Math.max(1, plotWidth);
    const index = Math.round(ratio * (count - 1));
    setActive(Math.max(0, Math.min(count - 1, index)));
  }

  const tooltipIndex = active;
  const tooltipWidth = 92;
  const tooltipHeight = 38;

  return (
    <div
      ref={wrapRef}
      style={{ width: "100%", height: "100%", touchAction: "pan-y" }}
      onPointerDown={selectByPointer}
      onPointerMove={selectByPointer}
      onPointerLeave={() => setActive(null)}
      onPointerCancel={() => setActive(null)}
    >
      <svg
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={`Revenus mensuels sur ${count} mois`}
        style={{ display: "block" }}
      >
        <defs>
          <linearGradient id="flowGoldFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#b99a54" stopOpacity={0.24} />
            <stop offset="100%" stopColor="#b99a54" stopOpacity={0} />
          </linearGradient>
        </defs>

        {ticks.map((tick) => (
          <line
            key={`grid-${tick}`}
            x1={PAD.left}
            x2={PAD.left + plotWidth}
            y1={yAt(tick)}
            y2={yAt(tick)}
            stroke="var(--border)"
            strokeDasharray="3 5"
          />
        ))}

        {ticks.map((tick) => (
          <text
            key={`tick-${tick}`}
            x={PAD.left - 8}
            y={yAt(tick)}
            textAnchor="end"
            dominantBaseline="middle"
            fontSize={10}
            fill="var(--muted-foreground)"
          >
            {tick >= 1000 ? `${String(tick / 1000).replace(".", ",")}k` : `${tick}`}
          </text>
        ))}

        {data.map((point, index) =>
          labelIndices.has(index) ? (
            <text
              key={`label-${index}`}
              x={xAt(index)}
              y={baseY + 14}
              textAnchor={index === count - 1 ? "end" : index === 0 ? "start" : "middle"}
              fontSize={10}
              fill="var(--muted-foreground)"
            >
              {point.label}
            </text>
          ) : null,
        )}

        {area ? <path d={area} fill="url(#flowGoldFill)" /> : null}
        {line ? <path d={line} fill="none" stroke="#b99a54" strokeWidth={2.5} strokeLinecap="round" /> : null}

        {activePoint && tooltipIndex !== null ? (
          <>
            <line
              x1={xAt(tooltipIndex)}
              x2={xAt(tooltipIndex)}
              y1={PAD.top}
              y2={baseY}
              stroke="var(--border)"
              strokeDasharray="3 4"
            />
            <circle cx={xAt(tooltipIndex)} cy={yAt(activePoint.income)} r={5} fill="#b99a54" />
            <g
              transform={`translate(${Math.max(
                0,
                Math.min(width - tooltipWidth, xAt(tooltipIndex) - tooltipWidth / 2),
              )},${Math.max(0, yAt(activePoint.income) - tooltipHeight - 10)})`}
            >
              <rect
                width={tooltipWidth}
                height={tooltipHeight}
                rx={9}
                fill="var(--card)"
                stroke="var(--border)"
              />
              <text x={10} y={15} fontSize={9} fill="var(--muted-foreground)">
                {activePoint.label}
              </text>
              <text x={10} y={29} fontSize={11} fontWeight={600} fill="var(--foreground)">
                {formatValue(activePoint.income)} {symbol}
              </text>
            </g>
          </>
        ) : null}
      </svg>
    </div>
  );
}
