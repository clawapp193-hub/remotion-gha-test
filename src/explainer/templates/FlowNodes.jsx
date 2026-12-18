// FlowNodes -- simpul berlabel yang dihubungkan panah beranimasi (titik mengalir di sepanjang
// panah). Tiga pola, semua vertikal (portrait-native):
//   links:"chain"    -> A -> B -> C (rantai sebab-akibat / alur)
//   links:"converge" -> beberapa sumber (baris atas) mengalir ke SATU tujuan (simpul TERAKHIR)
//   links:"diverge"  -> satu sumber (simpul PERTAMA) bercabang ke beberapa tujuan
// Generik: teks lewat `params`, warna lewat `palette`.
//
// Gerak: simpul pop masuk bergantian (selisih sesuai `at`), panah menggambar diri ke arah
// simpul berikutnya, titik-titik highlight mengalir terus di panah (idle), simpul terbaru
// berdenyut; semua simpul melayang pelan.
//
// params: { title?, nodes:[{ label, sub?, at?, tone?: "text"|"hi"|"ok"|"bad" }], links?: "chain"|"converge"|"diverge",
//           edgeLabel?, footnote? }
//   at = frame lokal kemunculan simpul (default 10 + i*16)
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { sansFont } from "../../ReproVideo.jsx";
import { Stage } from "../Stage.jsx";
import { CLAMP, ZONE, idleY, idleScale, popAt, enterStyle } from "../motion.js";
import { Title, Footnote } from "./Text.jsx";

const DOT_PERIOD = 54; // frame per lintasan titik

const Arrow = ({ frame, from, height, color, label, textColor, k = 1, labelW }) => {
  const p = interpolate(frame, [from, from + 14], [0, 1], CLAMP);
  const H = height * 0.085 * k;
  if (p <= 0) return null;
  const t = frame - from - 10;
  return (
    <div style={{ position: "relative", width: height * 0.05, height: H, opacity: Math.min(1, p * 1.5) }}>
      <svg width="100%" height={H} viewBox="0 0 20 100" preserveAspectRatio="none" style={{ overflow: "visible" }}>
        <line x1="10" y1="0" x2="10" y2={100 * p} stroke={color} strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinecap="round" />
        {p > 0.85 && <path d="M2 82 L10 100 L18 82" fill="none" stroke={color} strokeWidth="3" vectorEffect="non-scaling-stroke" strokeLinecap="round" strokeLinejoin="round" />}
      </svg>
      {t > 0 &&
        [0, 1].map((d) => {
          const k = ((t + (d * DOT_PERIOD) / 2) % DOT_PERIOD) / DOT_PERIOD;
          return (
            <div
              key={d}
              style={{
                position: "absolute",
                left: "50%",
                top: `${k * 90}%`,
                width: height * 0.011,
                height: height * 0.011,
                marginLeft: -height * 0.0055,
                borderRadius: "50%",
                background: color,
                opacity: Math.sin(Math.PI * k),
              }}
            />
          );
        })}
      {label && (
        <div
          style={{
            position: "absolute",
            left: height * 0.06,
            top: "50%",
            transform: "translateY(-50%)",
            width: labelW,
            lineHeight: 1.15,
            color: textColor,
            opacity: 0.85,
            fontFamily: sansFont,
            fontWeight: 600,
            fontSize: height * 0.026 * Math.max(k, 0.8),
          }}
        >
          {label}
        </div>
      )}
    </div>
  );
};

export const FlowNodes = ({ width, height, params = {}, palette = {} }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { title, nodes = [], links = "chain", edgeLabel, footnote } = params;
  const text = palette.text || "#FFFFFF";
  const hi = palette.highlight || "#FACC15";
  const toneColor = { text, hi, ok: palette.ok || "#22C55E", bad: palette.bad || "#F97316" };
  const starts = nodes.map((n, i) => n.at ?? 10 + i * 16);

  let active = -1;
  starts.forEach((s, i) => {
    if (frame >= s && (active < 0 || s >= starts[active])) active = i;
  });

  // Autofit: skala k mengecilkan chip + panah sampai estimasi tinggi muat di Stage.
  const stageH = height * (ZONE.stageBottom - ZONE.stageTop);
  const budget = stageH - (title ? height * 0.075 : 0) - (footnote ? height * 0.05 : 0);
  const chipH = (i, k0) => {
    const fs0 = height * 0.034 * k0;
    const fs = Math.min(fs0, (width * 0.8 * 1.9) / (Math.max(1, nodes[i].label.length) * 0.6));
    const lines = Math.max(1, Math.ceil((nodes[i].label.length * 0.6 * fs) / (width * 0.8 - width * 0.08)));
    return lines * fs * 1.15 + 2 * height * 0.014 * k0 + 2 * height * 0.005 + (nodes[i].sub ? fs * 0.9 : 0);
  };
  const estimate = (k0) => {
    const m = nodes.length;
    if (links === "chain") return nodes.reduce((sum, _, i) => sum + chipH(i, k0), 0) + (m - 1) * (height * 0.085 * k0 + height * 0.012);
    const per = Math.max(...nodes.map((_, i) => chipH(i, k0)));
    const rows = Math.ceil((m - 1) / 2);
    return rows * per + (rows - 1) * height * 0.014 + height * 0.085 * k0 + per * 1.3;
  };
  let k = 1;
  while (k > 0.5 && estimate(k) > budget) k -= 0.04;

  const Chip = ({ i, big }) => {
    const n = nodes[i];
    const start = starts[i];
    const color = toneColor[n.tone] || hi;
    const isActive = i === active;
    const scale = popAt(frame, start, fps, 12);
    const fs = height * (big ? 0.044 : 0.034) * k;
    const fit = Math.min(fs, (width * 0.8 * 1.9) / (Math.max(1, n.label.length) * 0.6));
    const ping = isActive && frame - start > 6 ? ((frame - start - 6) % 66) / 66 : -1;
    return (
      <div
        style={{
          position: "relative",
          opacity: interpolate(frame, [start, start + 6], [0, 1], CLAMP),
          transform: `translateY(${idleY(frame, height, i, 0.005)}px) scale(${(0.8 + 0.2 * Math.min(scale, 1.1)) * idleScale(frame, i, isActive ? 0.025 : 0.01)})`,
        }}
      >
        {ping >= 0 && (
          <div
            style={{
              position: "absolute",
              inset: 0,
              borderRadius: height * 0.018,
              border: `${Math.max(2, height * 0.004)}px solid ${color}`,
              opacity: 0.55 * (1 - ping),
              transform: `scale(${1 + 0.16 * ping})`,
            }}
          />
        )}
        <div
          style={{
            padding: `${height * 0.014 * k}px ${width * 0.04}px`,
            borderRadius: height * 0.018,
            border: `${Math.max(3, height * 0.005)}px solid ${color}`,
            background: `rgba(255,255,255,${isActive ? 0.12 : 0.06})`,
            color: text,
            fontFamily: sansFont,
            fontWeight: 800,
            fontSize: fit,
            lineHeight: 1.15,
            textAlign: "center",
            maxWidth: width * 0.8,
          }}
        >
          {n.label}
          {n.sub && <div style={{ fontWeight: 500, fontSize: fit * 0.62, opacity: 0.85, marginTop: height * 0.004 }}>{n.sub}</div>}
        </div>
      </div>
    );
  };

  const n = nodes.length;
  let body = null;
  if (links === "chain") {
    body = nodes.map((_, i) => (
      <div key={i} style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: height * 0.006 }}>
        {i > 0 && <Arrow frame={frame} from={starts[i]} height={height} color={toneColor[nodes[i].tone] || hi} label={i === 1 ? edgeLabel : undefined} textColor={text} k={k} labelW={width * 0.3} />}
        <Chip i={i} />
      </div>
    ));
  } else if (links === "converge" && n >= 2) {
    const srcIdx = Array.from({ length: n - 1 }, (_, i) => i);
    body = (
      <>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: `${height * 0.014}px ${width * 0.03}px` }}>
          {srcIdx.map((i) => (
            <Chip key={i} i={i} />
          ))}
        </div>
        <Arrow frame={frame} from={starts[n - 1]} height={height} color={toneColor[nodes[n - 1].tone] || hi} label={edgeLabel} textColor={text} k={k} labelW={width * 0.3} />
        <Chip i={n - 1} big />
      </>
    );
  } else if (links === "diverge" && n >= 2) {
    const tgtIdx = Array.from({ length: n - 1 }, (_, i) => i + 1);
    body = (
      <>
        <Chip i={0} big />
        <Arrow frame={frame} from={starts[1]} height={height} color={hi} label={edgeLabel} textColor={text} k={k} labelW={width * 0.3} />
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", gap: `${height * 0.014}px ${width * 0.03}px` }}>
          {tgtIdx.map((i) => (
            <Chip key={i} i={i} />
          ))}
        </div>
      </>
    );
  }

  return (
    <Stage width={width} height={height} gap={0.012}>
      <Title height={height} color={text} size={0.04}>{title}</Title>
      {body}
      <Footnote height={height} color={text}>{footnote}</Footnote>
    </Stage>
  );
};
