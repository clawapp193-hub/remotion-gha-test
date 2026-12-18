// BigStatement -- pernyataan besar bertahap: 1 kicker kecil + beberapa baris teks tebal yang
// muncul satu per satu mengikuti narasi. Untuk klaim utama, pertanyaan retoris, kesimpulan, CTA.
// Generik: semua teks lewat `params`, semua warna lewat `palette`. Layout portrait-native
// (font tiap baris menyusut otomatis supaya maks 2 baris, tanpa ukur DOM).
//
// Gerak: baris masuk = geser + skala + opacity (bukan fade polos); baris TERBARU disorot
// (garis aksen kiri tergambar, napas skala, kilau menyapu); baris lama meredup halus; semua
// baris tetap melayang pelan (idle). `strike` = garis coret tergambar di atas baris.
//
// params: { kicker?, lines:[{ text, at?, tone?: "text"|"hi"|"ok"|"bad", size?: "xl"|"l"|"m", strike? }], footnote? }
//   at = frame lokal (default 10 + i*14)
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { sansFont } from "../../ReproVideo.jsx";
import { Stage } from "../Stage.jsx";
import { CLAMP, idleY, idleScale, enterStyle } from "../motion.js";
import { Footnote } from "./Text.jsx";

const SIZES = { xl: 0.072, l: 0.054, m: 0.04 };
const SWEEP_PERIOD = 96; // frame, ~3,2 dtk

export const BigStatement = ({ width, height, params = {}, palette = {} }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { kicker, lines = [], footnote } = params;
  const text = palette.text || "#FFFFFF";
  const hi = palette.highlight || "#FACC15";
  const ok = palette.ok || "#22C55E";
  const bad = palette.bad || "#F97316";
  const toneColor = { text, hi, ok, bad };

  const starts = lines.map((l, i) => l.at ?? 10 + i * 14);
  let active = -1;
  starts.forEach((s, i) => {
    if (frame >= s && (active < 0 || s >= starts[active])) active = i;
  });
  const sinceActive = active >= 0 ? frame - starts[active] : 0;
  const dimAmount = active >= 0 ? interpolate(sinceActive, [0, 12], [0, 1], CLAMP) : 0;
  const boxW = width * 0.84;

  return (
    <Stage width={width} height={height} gap={0.024}>
      {kicker && (
        <div
          style={{
            ...enterStyle(frame, 0, fps, 14),
            transform: `translateY(${idleY(frame, height, 9, 0.004)}px)`,
            color: hi,
            fontFamily: sansFont,
            fontWeight: 800,
            fontSize: height * 0.026,
            letterSpacing: "0.14em",
            textTransform: "uppercase",
            textAlign: "center",
            opacity: interpolate(frame, [0, 10], [0, 1], CLAMP),
          }}
        >
          {kicker}
        </div>
      )}
      {lines.map((l, i) => {
        const start = starts[i];
        const isActive = i === active;
        const base = height * (SIZES[l.size] || SIZES.l);
        // Muat di maks 2 baris: perkiraan lebar huruf rata-rata 0,6 em.
        const fit = ((boxW - width * 0.07) * 2 * 0.9) / (Math.max(1, l.text.length) * 0.62);
        const fontSize = Math.max(height * 0.032, Math.min(base, fit));
        const color = toneColor[l.tone] || text;
        const dim = !isActive && frame >= start ? 1 - 0.4 * dimAmount : 1;
        const on = isActive ? interpolate(frame - start, [0, 10], [0, 1], CLAMP) : 0;
        const sweepP = isActive && frame - start > 16 ? ((frame - start - 16) % SWEEP_PERIOD) / SWEEP_PERIOD : -1;
        const strikeP = l.strike ? interpolate(frame, [start + 12, start + 28], [0, 1], CLAMP) : 0;
        const enter = enterStyle(frame, start, fps, 30);
        return (
          <div
            key={i}
            style={{
              position: "relative",
              maxWidth: boxW,
              opacity: enter.opacity * dim,
              transform: `${enter.transform} translateY(${idleY(frame, height, i + 1, 0.004)}px) scale(${1 + 0.03 * on * idleScale(frame, i, 0.5) - 0.015 * on})`,
              paddingLeft: width * 0.03,
              paddingRight: width * 0.03,
              paddingTop: height * 0.006,
              paddingBottom: height * 0.006,
              borderLeft: `${Math.max(3, height * 0.006)}px solid ${isActive ? color : "transparent"}`,
              color,
              fontFamily: sansFont,
              fontWeight: 800,
              fontSize,
              lineHeight: 1.14,
              textAlign: "center",
              textWrap: "balance",
            }}
          >
            {l.text}
            {l.strike && (
              <div
                style={{
                  position: "absolute",
                  left: "4%",
                  right: "4%",
                  top: "50%",
                  height: Math.max(4, height * 0.006),
                  background: bad,
                  transform: `scaleX(${strikeP})`,
                  transformOrigin: "left center",
                }}
              />
            )}
            {sweepP >= 0 && (
              <div style={{ position: "absolute", inset: 0, overflow: "hidden", pointerEvents: "none" }}>
                <div
                  style={{
                    position: "absolute",
                    top: 0,
                    bottom: 0,
                    left: `${-35 + 150 * sweepP}%`,
                    width: "28%",
                    background: "linear-gradient(100deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.14) 50%, rgba(255,255,255,0) 100%)",
                  }}
                />
              </div>
            )}
          </div>
        );
      })}
      <Footnote height={height} color={text}>{footnote}</Footnote>
    </Stage>
  );
};
