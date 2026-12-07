import { useEffect, useId, useRef, useState, type PointerEvent } from "react";

export type TontinePoint = {
  label: string;
  full: string;
  amount: number;
  paid: boolean;
  current: boolean;
};

type Props = {
  data: TontinePoint[];
  target: number;
  from: string;
  to: string;
  formatValue: (value: number) => string;
  symbol?: string;
  title: string;
};

const PAD = { top: 22, right: 10, bottom: 30, left: 44 };

function hexToRgb(hex: string): [number, number, number] {
  const raw = hex.replace("#", "");
  const full = raw.length === 3 ? raw.split("").map((char) => char + char).join("") : raw;
  return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
}

function mixHex(a: string, b: string, ratio: number): string {
  const [r1, g1, b1] = hexToRgb(a);
  const [r2, g2, b2] = hexToRgb(b);
  const t = Math.max(0, Math.min(1, ratio));
  const channel = (from: number, to: number) => Math.round(from + (to - from) * t).toString(16).padStart(2, "0");
  return `#${channel(r1, r2)}${channel(g1, g2)}${channel(b1, b2)}`;
}

/** amount > 0 éclaircit vers le blanc, amount < 0 assombrit vers le noir. */
function shade(hex: string, amount: number): string {
  return mixHex(hex, amount >= 0 ? "#ffffff" : "#000000", Math.abs(amount));
}

function niceScale(highest: number) {
  const target = highest > 0 ? highest / 4 : 25000;
  const magnitude = 10 ** Math.floor(Math.log10(target));
  const normalized = target / magnitude;
  const base = normalized <= 1 ? 1 : normalized <= 2 ? 2 : normalized <= 2.5 ? 2.5 : normalized <= 5 ? 5 : 10;
  const step = base * magnitude;
  const max = Math.max(step, Math.ceil(highest / step) * step);
  const ticks: number[] = [];
  for (let value = 0; value <= max + step / 2; value += step) ticks.push(Math.round(value * 100) / 100);
  return { max, ticks };
}

const compact = (value: number) => {
  const trim = (n: number) => String(Math.round(n * 10) / 10).replace(".", ",");
  if (value >= 1000000) return `${trim(value / 1000000)} M`;
  if (value >= 1000) return `${trim(value / 1000)} k`;
  return String(Math.round(value));
};

export function TontineChart({ data, target, from, to, formatValue, symbol = "FCFA", title }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 0 });
  const [active, setActive] = useState<number | null>(null);
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const count = data.length;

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
  const baseY = PAD.top + plotHeight;
  const highest = Math.max(target, ...data.map((point) => point.amount), 1);
  const scale = niceScale(highest);
  const yAt = (value: number) => baseY - (scale.max > 0 ? Math.min(1, Math.max(0, value / scale.max)) * plotHeight : 0);

  if (width < 60 || height < 60) {
    return <div ref={wrapRef} style={{ width: "100%", height: "100%" }} />;
  }

  const slot = plotWidth / Math.max(1, count);
  const barWidth = Math.max(3, Math.min(42, slot * 0.56));
  const labelStep = Math.max(1, Math.ceil(count / Math.max(1, Math.floor(plotWidth / 26))));
  const activePoint = active !== null && active >= 0 && active < count ? data[active] : null;
  const tooltipWidth = 154;
  const tooltipHeight = 62;

  function selectByPointer(event: PointerEvent<HTMLDivElement>) {
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientX - rect.left - PAD.left) / Math.max(1, plotWidth);
    const index = Math.floor(Math.max(0, ratio) * count);
    setActive(Math.max(0, Math.min(count - 1, index)));
  }

  const tooltipX = activePoint
    ? Math.max(4, Math.min(width - tooltipWidth - 4, PAD.left + slot * (active as number) + slot / 2 - tooltipWidth / 2))
    : 0;
  const tooltipY = activePoint
    ? Math.max(4, Math.min(height - tooltipHeight - 4, yAt(activePoint.amount || target) - tooltipHeight - 8))
    : 0;

  return (
    <div
      ref={wrapRef}
      style={{ width: "100%", height: "100%", touchAction: "pan-y" }}
      onPointerDown={selectByPointer}
      onPointerMove={selectByPointer}
      onPointerLeave={() => setActive(null)}
      onPointerCancel={() => setActive(null)}
    >
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} role="img" aria-label={title} style={{ display: "block" }}>
        <defs>
          {data.map((point, index) => {
            const color = mixHex(from, to, count <= 1 ? 0 : index / (count - 1));
            return (
              <linearGradient key={`grad-${index}`} id={`bar-${uid}-${index}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={shade(color, 0.3)} />
                <stop offset="55%" stopColor={color} />
                <stop offset="100%" stopColor={shade(color, -0.16)} />
              </linearGradient>
            );
          })}
          <pattern id={`hatch-${uid}`} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
            <line x1="0" y1="0" x2="0" y2="7" stroke={to} strokeWidth="1" opacity="0.28" />
          </pattern>
          <filter id={`glow-${uid}`} x="-40%" y="-40%" width="180%" height="180%">
            <feGaussianBlur stdDeviation="4" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>
        </defs>

        {scale.ticks.map((tick) => (
          <g key={`tick-${tick}`}>
            <line
              x1={PAD.left}
              x2={PAD.left + plotWidth}
              y1={yAt(tick)}
              y2={yAt(tick)}
              stroke="var(--border)"
              strokeDasharray={tick === 0 ? undefined : "3 5"}
            />
            <text x={PAD.left - 8} y={yAt(tick)} textAnchor="end" dominantBaseline="middle" fontSize={9} fill="var(--muted-foreground)">
              {compact(tick)}
            </text>
          </g>
        ))}

        {scale.max > target ? (
          <g>
            <line
              x1={PAD.left}
              x2={PAD.left + plotWidth}
              y1={yAt(target)}
              y2={yAt(target)}
              stroke="var(--accent)"
              strokeDasharray="5 4"
              opacity="0.8"
            />
            <text x={PAD.left + plotWidth} y={yAt(target) - 5} textAnchor="end" fontSize={8} fill="var(--accent)">
              objectif {formatValue(target)} {symbol}
            </text>
          </g>
        ) : null}

        {data.map((point, index) => {
          const color = mixHex(from, to, count <= 1 ? 0 : index / (count - 1));
          const x = PAD.left + slot * index + (slot - barWidth) / 2;
          const valueHeight = Math.max(0, baseY - yAt(point.amount));
          const ghostHeight = Math.max(0, baseY - yAt(target));
          const isActive = active === index;
          return (
            <g key={`bar-group-${index}`}>
              {point.amount <= 0 ? (
                <g>
                  <rect
                    x={x}
                    y={baseY - ghostHeight}
                    width={barWidth}
                    height={ghostHeight}
                    rx={Math.min(8, barWidth / 2)}
                    fill={`url(#hatch-${uid})`}
                    stroke={color}
                    strokeOpacity={point.current ? 0.75 : 0.35}
                    strokeWidth={point.current ? 1.8 : 1}
                    strokeDasharray={point.current ? undefined : "4 4"}
                    opacity={point.current ? 0.95 : 0.75}
                  />
                  {point.current ? (
                    <rect
                      x={x - 2}
                      y={baseY - ghostHeight - 2}
                      width={barWidth + 4}
                      height={ghostHeight + 4}
                      rx={Math.min(10, barWidth / 2 + 2)}
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth={1.4}
                      opacity={0.9}
                      filter={`url(#glow-${uid})`}
                    />
                  ) : null}
                </g>
              ) : (
                <g>
                  <rect
                    x={x}
                    y={baseY - valueHeight}
                    width={barWidth}
                    height={Math.max(3, valueHeight)}
                    rx={Math.min(8, barWidth / 2)}
                    fill={`url(#bar-${uid}-${index})`}
                  />
                  <rect
                    x={x}
                    y={baseY - valueHeight}
                    width={barWidth}
                    height={Math.min(7, valueHeight)}
                    rx={Math.min(8, barWidth / 2)}
                    fill={shade(color, 0.42)}
                    opacity={0.55}
                  />
                  {point.current ? (
                    <rect
                      x={x - 2}
                      y={baseY - valueHeight - 2}
                      width={barWidth + 4}
                      height={valueHeight + 4}
                      rx={Math.min(10, barWidth / 2 + 2)}
                      fill="none"
                      stroke="var(--accent)"
                      strokeWidth={1.8}
                      filter={`url(#glow-${uid})`}
                    />
                  ) : null}
                </g>
              )}
              {isActive ? (
                <rect
                  x={x - 4}
                  y={PAD.top}
                  width={barWidth + 8}
                  height={plotHeight}
                  rx={Math.min(10, barWidth / 2 + 4)}
                  fill={color}
                  opacity={0.07}
                />
              ) : null}
              <rect
                x={PAD.left + slot * index}
                y={PAD.top}
                width={slot}
                height={plotHeight + 18}
                fill="transparent"
              >
                <title>{`${point.full} — ${formatValue(point.amount)} ${symbol}`}</title>
              </rect>
              {index % labelStep === 0 || point.current || index === count - 1 ? (
                <text
                  x={PAD.left + slot * index + slot / 2}
                  y={baseY + 16}
                  textAnchor="middle"
                  fontSize={Math.max(8, Math.min(9.5, slot * 0.5))}
                  fontWeight={point.current ? 700 : 500}
                  fill={point.current ? "var(--foreground)" : "var(--muted-foreground)"}
                >
                  {point.label}
                </text>
              ) : null}
            </g>
          );
        })}

        {activePoint ? (
          <g transform={`translate(${tooltipX},${tooltipY})`}>
            <rect width={tooltipWidth} height={tooltipHeight} rx={11} fill="var(--card)" stroke="var(--border)" />
            <rect width={4} height={tooltipHeight} rx={2} fill={mixHex(from, to, count <= 1 ? 0 : (active as number) / (count - 1))} />
            <text x={13} y={16} fontSize={9} fill="var(--muted-foreground)">
              {activePoint.full}
            </text>
            <text x={13} y={35} fontSize={13} fontWeight={700} fill="var(--foreground)">
              {formatValue(activePoint.amount)} {symbol}
            </text>
            <text x={13} y={50} fontSize={8} fill={activePoint.paid ? "var(--success-foreground)" : "var(--muted-foreground)"}>
              {activePoint.paid ? (activePoint.current ? "Versé · mois en cours" : "Versé") : activePoint.current ? "Mois en cours · à verser" : "À venir"}
            </text>
          </g>
        ) : null}
      </svg>
    </div>
  );
}
