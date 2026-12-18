// FactStack -- daftar fakta VERTIKAL untuk layar sempit: tiap baris = label kecil DI ATAS nilai
// besar (beda dari FactSheet yang label-nilainya berdampingan dan hanya muat di landscape).
// Baris muncul satu per satu mengikuti narasi. Generik: teks lewat `params`, warna lewat `palette`.
//
// Gerak: baris geser masuk dari kiri + skala; batang aksen kiri baris TERBARU tergambar dan
// berdenyut, kilau menyapu nilainya; baris lama meredup halus; semua baris melayang pelan.
// Nilai menyusut otomatis supaya maks 2 baris.
//
// params: { title?, rows:[{ label, value, at?, emphasis?, tone?: "text"|"hi"|"ok"|"bad" }], footnote? }
//   at = frame lokal (default 8 + i*16); emphasis:true = nilai berwarna `ok`
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { sansFont } from "../../ReproVideo.jsx";
import { Stage } from "../Stage.jsx";
import { CLAMP, ZONE, idleY, enterStyle } from "../motion.js";
import { Title, Footnote } from "./Text.jsx";

const SWEEP_PERIOD = 90;

export const FactStack = ({ width, height, params = {}, palette = {} }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { title, rows = [], footnote } = params;
  const text = palette.text || "#FFFFFF";
  const hi = palette.highlight || "#FACC15";
  const toneColor = { text, hi, ok: palette.ok || "#22C55E", bad: palette.bad || "#F97316" };
  const starts = rows.map((r, i) => r.at ?? 8 + i * 16);

  let active = -1;
  starts.forEach((s, i) => {
    if (frame >= s && (active < 0 || s >= starts[active])) active = i;
  });
  const sinceActive = active >= 0 ? frame - starts[active] : 0;
  const dimAmount = active >= 0 ? interpolate(sinceActive, [0, 12], [0, 1], CLAMP) : 0;
  const boxW = width * 0.84;

  // Autofit: skala k menurunkan font/jarak sampai estimasi tinggi muat di Stage (portrait sempit).
  const stageH = height * (ZONE.stageBottom - ZONE.stageTop);
  const budget = stageH - (title ? height * 0.075 : 0) - (footnote ? height * 0.05 : 0);
  const valueFs = (r, k) => Math.min(height * 0.043 * k, (boxW * 0.92 * 2 * 0.9) / (Math.max(1, r.value.length) * 0.6));
  const estimate = (k) =>
    rows.reduce((sum, r) => {
      const fs = valueFs(r, k);
      const lines = Math.max(1, Math.ceil((r.value.length * 0.6 * fs) / (boxW - width * 0.05)));
      return sum + height * 0.026 * k * 1.3 + lines * fs * 1.15 + height * 0.02 * k;
    }, 0);
  let k = 1;
  while (k > 0.5 && estimate(k) > budget) k -= 0.04;

  return (
    <Stage width={width} height={height} gap={0.018}>
      <Title height={height} color={text} size={0.04}>{title}</Title>
      <div style={{ display: "flex", flexDirection: "column", gap: height * 0.02 * k, width: boxW }}>
        {rows.map((r, i) => {
          const start = starts[i];
          const isActive = i === active;
          const accent = r.emphasis ? toneColor.ok : toneColor[r.tone] || hi;
          const valueColor = r.emphasis ? toneColor.ok : toneColor[r.tone] || text;
          const dim = !isActive && frame >= start ? 1 - 0.4 * dimAmount : 1;
          const enter = enterStyle(frame, start, fps, 22);
          const barP = interpolate(frame, [start, start + 12], [0, 1], CLAMP);
          const pulse = isActive ? 0.65 + 0.35 * Math.sin(frame / 6) : 0.5;
          const sweepP = isActive && frame - start > 16 ? ((frame - start - 16) % SWEEP_PERIOD) / SWEEP_PERIOD : -1;
          const fs = valueFs(r, k);
          return (
            <div
              key={i}
              style={{
                position: "relative",
                opacity: enter.opacity * dim,
                transform: `${enter.transform} translateY(${idleY(frame, height, i, 0.003)}px)`,
                paddingLeft: width * 0.04,
              }}
            >
              <div style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: Math.max(4, height * 0.006), background: accent, opacity: pulse, transform: `scaleY(${barP})`, transformOrigin: "top" }} />
              <div style={{ color: text, opacity: 0.7, fontFamily: sansFont, fontWeight: 600, fontSize: height * 0.026 * k, letterSpacing: "0.04em", textTransform: "uppercase" }}>{r.label}</div>
              <div style={{ color: valueColor, fontFamily: sansFont, fontWeight: 800, fontSize: fs, lineHeight: 1.15 }}>{r.value}</div>
              {sweepP >= 0 && (
                <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
                  <div
                    style={{
                      position: "absolute",
                      top: 0,
                      bottom: 0,
                      left: `${-35 + 150 * sweepP}%`,
                      width: "26%",
                      background: "linear-gradient(100deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.14) 50%, rgba(255,255,255,0) 100%)",
                    }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <Footnote height={height} color={text}>{footnote}</Footnote>
    </Stage>
  );
};
