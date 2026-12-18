// BarShift -- batang horizontal berlabel yang BERGESER dari nilai awal ke nilai akhir pada
// frame `changeAt` (mis. tarif sebelum -> sesudah, waktu tempuh dulu -> kini). Generik:
// teks/angka lewat `params`, warna lewat `palette`. `from`/`to` hanya proporsi gambar;
// angka yang ditampilkan adalah `fromLabel`/`toLabel` (teks bebas, mis. "Rp2-3 juta").
//
// Gerak: batang masuk bergantian (tumbuh dari kiri) ke nilai awal; di `changeAt` batang
// bergeser dengan pantulan ke nilai akhir, label nilai bertukar + warna berubah; setelah
// itu ujung batang berdenyut dan label melayang pelan (idle).
//
// params: { title?, bars:[{ label, from, to, fromLabel, toLabel, tone?: "bad"|"ok"|"hi" }],
//           changeAt, beforeLabel?, afterLabel?, footnote? }
//   from/to = 0..1 (fraksi panjang jalur); changeAt = frame lokal; tone = warna SESUDAH (default bad)
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { sansFont } from "../../ReproVideo.jsx";
import { Stage } from "../Stage.jsx";
import { CLAMP, idleY, popAt, enterStyle } from "../motion.js";
import { Title, Footnote } from "./Text.jsx";

export const BarShift = ({ width, height, params = {}, palette = {} }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { title, bars = [], changeAt = 60, beforeLabel, afterLabel, footnote } = params;
  const text = palette.text || "#FFFFFF";
  const hi = palette.highlight || "#FACC15";
  const toneColor = { hi, ok: palette.ok || "#22C55E", bad: palette.bad || "#F97316" };
  const trackW = width * 0.84;
  const barH = height * 0.05;
  const m = Math.min(1.12, popAt(frame, changeAt, fps, 12));
  const done = frame >= changeAt;
  const swapP = interpolate(frame, [changeAt, changeAt + 8], [0, 1], CLAMP);

  return (
    <Stage width={width} height={height} gap={0.03}>
      <Title height={height} color={text} size={0.04}>{title}</Title>
      <div style={{ display: "flex", flexDirection: "column", gap: height * 0.04, width: trackW }}>
        {bars.map((b, i) => {
          const start = 8 + i * 12;
          const grow = interpolate(frame, [start, start + 22], [0, 1], CLAMP);
          const ease = 1 - Math.pow(1 - grow, 3);
          const frac = (b.from + (b.to - b.from) * m) * ease;
          const after = toneColor[b.tone] || toneColor.bad;
          const color = done ? after : hi;
          const pulse = done ? 0.5 + 0.5 * Math.sin(frame / 7 + i) : 0;
          const enter = enterStyle(frame, start, fps, 20);
          return (
            <div key={i} style={{ opacity: enter.opacity, transform: `translateY(${idleY(frame, height, i, 0.004)}px)` }}>
              <div style={{ color: text, fontFamily: sansFont, fontWeight: 700, fontSize: height * 0.032, marginBottom: height * 0.008 }}>{b.label}</div>
              <div style={{ position: "relative", height: barH, background: "rgba(255,255,255,0.09)", borderRadius: barH * 0.3, overflow: "visible" }}>
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    bottom: 0,
                    width: `${Math.max(0, frac) * 100}%`,
                    background: color,
                    borderRadius: barH * 0.3,
                    boxShadow: done ? `0 0 ${barH * (0.3 + 0.5 * pulse)}px ${color}` : "none",
                  }}
                />
              </div>
              <div style={{ position: "relative", height: height * 0.05, marginTop: height * 0.008 }}>
                <div style={{ position: "absolute", left: 0, top: 0, opacity: 1 - swapP, color: hi, fontFamily: sansFont, fontWeight: 800, fontSize: height * 0.04 }}>{b.fromLabel}</div>
                <div
                  style={{
                    position: "absolute",
                    left: 0,
                    top: 0,
                    opacity: swapP,
                    transform: `translateY(${(1 - swapP) * 10}px)`,
                    color: after,
                    fontFamily: sansFont,
                    fontWeight: 800,
                    fontSize: height * 0.04,
                  }}
                >
                  {b.toLabel}
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <Title key={done ? "a" : "b"} height={height} color={done ? toneColor.bad : hi} at={done ? changeAt + 6 : 20} size={0.032}>
        {done ? afterLabel : beforeLabel}
      </Title>
      <Footnote height={height} color={text}>{footnote}</Footnote>
    </Stage>
  );
};
