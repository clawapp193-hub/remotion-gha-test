// EventTimeline -- garis waktu VERTIKAL: rel di kiri, tiap peristiwa = titik + tanggal/penanda
// kecil + teks. Peristiwa muncul bergantian mengikuti narasi; rel menyambung ke bawah.
// Generik: teks lewat `params`, warna lewat `palette`. Portrait-native; ukuran font menyusut
// otomatis kalau total teks tidak muat di Stage (perkiraan lebar huruf, bukan ukur DOM).
//
// Gerak: titik pop + teks geser masuk; peristiwa TERBARU disorot (cincin ping di titik,
// kilau menyapu teks); sebelumnya meredup halus; rel dialiri cahaya terus (idle).
//
// params: { title?, events:[{ date, text, at?, tone?: "text"|"hi"|"ok"|"bad" }], footnote? }
//   at = frame lokal (default 8 + i*18)
import { interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { sansFont } from "../../ReproVideo.jsx";
import { Stage } from "../Stage.jsx";
import { CLAMP, ZONE, idleY, popAt, enterStyle } from "../motion.js";
import { Title, Footnote } from "./Text.jsx";

const PING_PERIOD = 66;
const FLOW_PERIOD = 100;

export const EventTimeline = ({ width, height, params = {}, palette = {} }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { title, events = [], footnote } = params;
  const text = palette.text || "#FFFFFF";
  const hi = palette.highlight || "#FACC15";
  const toneColor = { text, hi, ok: palette.ok || "#22C55E", bad: palette.bad || "#F97316" };
  const starts = events.map((e, i) => e.at ?? 8 + i * 18);

  let active = -1;
  starts.forEach((s, i) => {
    if (frame >= s && (active < 0 || s >= starts[active])) active = i;
  });
  const sinceActive = active >= 0 ? frame - starts[active] : 0;
  const dimAmount = active >= 0 ? interpolate(sinceActive, [0, 12], [0, 1], CLAMP) : 0;

  // Anggaran tinggi: Stage - judul. Skala font turun bila estimasi baris melebihi anggaran.
  const stageH = height * (ZONE.stageBottom - ZONE.stageTop);
  const railW = width * 0.12;
  const textW = width * (1 - 2 * ZONE.side) - railW - width * 0.02;
  const budget = stageH - (title ? height * 0.085 : 0) - (footnote ? height * 0.04 : 0);
  const estimate = (k) =>
    events.reduce((sum, e) => {
      const tf = height * 0.034 * k;
      const lines = Math.max(1, Math.ceil((e.text.length * 0.56 * tf) / textW));
      return sum + height * 0.028 * k * 1.3 + lines * tf * 1.22 + height * 0.022;
    }, 0);
  let k = 1;
  while (k > 0.55 && estimate(k) > budget) k -= 0.04;
  const dateFs = height * 0.026 * k;
  const textFs = height * 0.034 * k;
  const dot = height * 0.022;

  return (
    <Stage width={width} height={height} gap={0.014}>
      <Title height={height} color={text} size={0.04}>{title}</Title>
      <div style={{ display: "flex", flexDirection: "column", width: "100%", position: "relative" }}>
        {events.map((e, i) => {
          const start = starts[i];
          const color = toneColor[e.tone] || hi;
          const isActive = i === active;
          const dim = !isActive && frame >= start ? 1 - 0.42 * dimAmount : 1;
          const enter = enterStyle(frame, start, fps, 22);
          const pop = Math.min(1.15, popAt(frame, start, fps, 11));
          const ping = isActive && frame - start > 6 ? ((frame - start - 6) % PING_PERIOD) / PING_PERIOD : -1;
          const next = i < events.length - 1;
          const railP = next ? interpolate(frame, [starts[i + 1] - 8, starts[i + 1] + 8], [0, 1], CLAMP) : 0;
          const flowT = (((frame + i * 23) % FLOW_PERIOD) / FLOW_PERIOD) * 1.4 - 0.2;
          return (
            <div key={i} style={{ display: "flex", alignItems: "stretch", opacity: enter.opacity * dim, paddingBottom: height * 0.022 * k }}>
              <div style={{ width: railW, position: "relative", flexShrink: 0, display: "flex", justifyContent: "center" }}>
                {next && (
                  <div style={{ position: "absolute", top: dot, bottom: -height * 0.022 * k, width: Math.max(3, height * 0.004), background: "rgba(255,255,255,0.14)", overflow: "hidden" }}>
                    <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: `${railP * 100}%`, background: color, opacity: 0.55 }} />
                    {railP >= 1 && (
                      <div
                        style={{
                          position: "absolute",
                          left: 0,
                          right: 0,
                          height: "30%",
                          top: `${flowT * 100}%`,
                          background: `linear-gradient(180deg, rgba(255,255,255,0), ${hi}, rgba(255,255,255,0))`,
                          opacity: 0.8,
                        }}
                      />
                    )}
                  </div>
                )}
                <div style={{ position: "relative", width: dot, height: dot, marginTop: dotTopPad(textFs) }}>
                  {ping >= 0 && (
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        borderRadius: "50%",
                        border: `${Math.max(2, height * 0.004)}px solid ${color}`,
                        opacity: 0.6 * (1 - ping),
                        transform: `scale(${1 + 1.1 * ping})`,
                      }}
                    />
                  )}
                  <div style={{ width: dot, height: dot, borderRadius: "50%", background: color, transform: `scale(${pop})` }} />
                </div>
              </div>
              <div style={{ width: textW, transform: `${enter.transform} translateY(${idleY(frame, height, i, 0.003)}px)`, textAlign: "left" }}>
                <div style={{ color, fontFamily: sansFont, fontWeight: 800, fontSize: dateFs, letterSpacing: "0.06em", textTransform: "uppercase" }}>{e.date}</div>
                <div style={{ color: text, fontFamily: sansFont, fontWeight: 700, fontSize: textFs, lineHeight: 1.22 }}>{e.text}</div>
              </div>
            </div>
          );
        })}
      </div>
      <Footnote height={height} color={text}>{footnote}</Footnote>
    </Stage>
  );
};

// Titik sejajar dengan baris tanggal (setengah tinggi font tanggal), supaya tidak melayang.
const dotTopPad = (textFs) => textFs * 0.1;
