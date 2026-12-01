import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { C, inter, noto } from "./theme";

// 반원 게이지: 옅은 트랙 위로 굵은 호가 차오르고, 호 끝의 빛나는 점이 함께 움직이며 가운데 숫자가 센다.
// 게이지 여러 개를 가로로 놓고 왼쪽부터 차례로 채운다 (한 번 재생 후 멈춤).
export type Gauge = { label: string; sub?: string; value: number; display: string; color: string };
export type GaugeChartProps = { gauges: Gauge[]; dark?: boolean; title?: string };

const expo = Easing.bezier(0.16, 1, 0.3, 1);
const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

const countText = (display: string, p: number) =>
  display.replace(/[\d,]+(\.\d+)?/, (m) => {
    const n = parseFloat(m.replace(/,/g, ""));
    const dec = (m.split(".")[1] || "").length;
    const v = n * p;
    return dec ? v.toFixed(dec) : Math.round(v).toLocaleString("en-US");
  });

export const GaugeChart: React.FC<GaugeChartProps> = ({ gauges, dark, title }) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const ink = dark ? C.white : "#102640";
  const muted = dark ? C.muted : "#6B7889";
  const track = dark ? "rgba(255,255,255,0.08)" : "rgba(16,38,64,0.08)";
  const top = title ? 70 : 10;
  const slot = width / gauges.length;
  const r = Math.min(slot * 0.36, (height - top - 150) * 0.95);
  const stroke = r * 0.2;

  return (
    <AbsoluteFill style={{ backgroundColor: dark ? C.navy : C.white }}>
      {title && <div style={{ position: "absolute", left: 0, top: 6, fontFamily: noto, fontWeight: 700, fontSize: 30, color: ink }}>{title}</div>}
      {gauges.map((g, i) => {
        const start = 0.3 * fps + i * 0.35 * fps;
        const p = interpolate(frame, [start, start + 1.6 * fps], [0, 1], { ...clamp, easing: expo });
        const show = interpolate(frame, [start - 0.3 * fps, start], [0, 1], clamp);
        const cx = slot * i + slot / 2, cy = top + (height - top - (r + stroke + 100)) / 2 + r + stroke / 2;
        const L = Math.PI * r;
        const a = Math.PI * (1 - g.value * p);       // 왼쪽(π)에서 시계 방향으로 차오름
        const kx = cx + r * Math.cos(a), ky = cy - r * Math.sin(a);
        const d = `M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`;
        const pulse = 0.6 + 0.4 * Math.sin(frame / 6 + i);
        return (
          <React.Fragment key={i}>
            <svg width={width} height={height} style={{ position: "absolute", opacity: show }}>
              <defs>
                <linearGradient id={`g${i}`} x1="0" x2="1"><stop offset="0" stopColor={g.color} stopOpacity="0.55" /><stop offset="1" stopColor={g.color} /></linearGradient>
              </defs>
              <path d={d} fill="none" stroke={track} strokeWidth={stroke} strokeLinecap="round" />
              <path d={d} fill="none" stroke={`url(#g${i})`} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={L} strokeDashoffset={L * (1 - g.value * p)} />
              <circle cx={kx} cy={ky} r={stroke * 0.62} fill="#fff" style={{ filter: `drop-shadow(0 0 ${10 + 8 * pulse}px ${g.color})` }} />
              <circle cx={kx} cy={ky} r={stroke * 0.32} fill={g.color} />
            </svg>
            <div style={{ position: "absolute", left: cx - r, width: r * 2, top: cy - r * 0.5, textAlign: "center", opacity: show,
              fontFamily: inter, fontWeight: 800, fontSize: r * 0.3, letterSpacing: -1.5, color: ink, fontVariantNumeric: "tabular-nums" }}>
              {countText(g.display, p)}
            </div>
            <div style={{ position: "absolute", left: cx - slot / 2, width: slot, top: cy + stroke * 0.9, textAlign: "center", opacity: show, fontFamily: noto }}>
              <div style={{ fontWeight: 700, fontSize: 28, color: ink }}>{g.label}</div>
              {g.sub && <div style={{ fontWeight: 500, fontSize: 21, color: muted, marginTop: 4 }}>{g.sub}</div>}
            </div>
          </React.Fragment>
        );
      })}
    </AbsoluteFill>
  );
};
