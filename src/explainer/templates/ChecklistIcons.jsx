// ChecklistIcons -- list vertikal item + ikon centang/silang, staggered
// reveal. Generik: dipakai utk "Rangkuman 1" job-3, tapi cocok utk rangkuman/
// syarat/checklist apa pun di job lain.
//
// REVISI 2026-12 (pacing): selain idle bob lama, sekarang ada "fokus mengikuti
// narasi" -- item yang BARU muncul disorot (aksen kiri, latar tipis, kilau
// menyapu tiap ~3 dtk, ring ping di ikon), item sebelumnya meredup halus. Jadi
// saat narator sedang membahas item terakhir, selalu ada gerak berkelanjutan
// yang menunjuk ke mana mata harus melihat -- bukan cuma bob 6px.
//
// params: { title?, items: [{ text, ok: true|false, at? }], footnote?, focus? }
//   at    = frame lokal (default 12 + i*10)
//   focus = true (default) | false -> matikan sorotan baru, perilaku lama saja
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { sansFont } from "../../ReproVideo.jsx";
import { Stage } from "../Stage.jsx";
import { idleY, idleScale, CLAMP } from "../motion.js";
import { Footnote } from "./Text.jsx";

const Icon = ({ ok, color, size }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" style={{ flexShrink: 0 }}>
    <circle cx="12" cy="12" r="11" fill={color} />
    {ok ? (
      <path d="M7 12.5l3 3 7-7" stroke="#0F172A" strokeWidth="2.4" fill="none" strokeLinecap="round" strokeLinejoin="round" />
    ) : (
      <path d="M8 8l8 8M16 8l-8 8" stroke="#0F172A" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    )}
  </svg>
);

const SWEEP_PERIOD = 90; // frame, ~3 dtk
const PING_PERIOD = 60; // frame, ~2 dtk

export const ChecklistIcons = ({ width, height, params = {}, palette = {} }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const { title = "", items = [], focus = true } = params;
  const text = palette.text || "#FFFFFF";
  const ok = palette.ok || "#22C55E";
  const bad = palette.bad || "#F97316";
  const titleFade = interpolate(frame, [0, 10], [0, 1], { extrapolateRight: "clamp" });
  // Portrait (mis. 720x1280): teks & ikon dikecilkan, kolom teks dilebarkan supaya item muat 2 baris.
  const portrait = width < height;

  const starts = items.map((it, i) => it.at ?? 12 + i * 10);
  // Item aktif = yang `at`-nya terbaru sudah lewat (seri -> yang indeksnya lebih besar).
  let active = -1;
  starts.forEach((s, i) => {
    if (frame >= s && (active < 0 || s >= starts[active])) active = i;
  });
  const sinceActive = active >= 0 ? frame - starts[active] : 0;
  const dimAmount = focus && active >= 0 ? interpolate(sinceActive, [0, 12], [0, 1], CLAMP) : 0;

  return (
    <Stage width={width} height={height}>
      {title && (
        <div style={{ opacity: titleFade, color: text, fontFamily: sansFont, fontWeight: 800, fontSize: height * 0.05, marginBottom: height * 0.015 }}>
          {title}
        </div>
      )}
      <div style={{ display: "flex", flexDirection: "column", gap: height * 0.018 }}>
        {items.map((it, i) => {
          const start = starts[i];
          const itemOk = it.ok !== false;
          const accent = itemOk ? ok : bad;
          const scale = spring({ frame: Math.max(0, frame - start), fps, config: { damping: 14 } });
          const op = interpolate(frame, [start, start + 6], [0, 1], CLAMP);
          const isActive = focus && i === active;
          const age = frame - start;
          // Sorotan: masuk halus 10 frame, lalu bertahan selama item ini yang terakhir.
          const on = isActive ? interpolate(age, [0, 10], [0, 1], CLAMP) : 0;
          const dim = focus && !isActive && frame >= start ? 1 - 0.38 * dimAmount : 1;
          const sweepP = isActive && age > 18 ? ((age - 18) % SWEEP_PERIOD) / SWEEP_PERIOD : -1;
          const pingP = isActive && age > 6 ? ((age - 6) % PING_PERIOD) / PING_PERIOD : -1;
          const iconSize = height * (portrait ? 0.044 : 0.055);
          return (
            <div
              key={i}
              style={{
                opacity: op * dim,
                transform: `translateY(${idleY(frame, height, i, 0.004)}px) scale(${scale * (1 + 0.045 * on)})`,
                position: "relative",
                display: "flex",
                alignItems: "center",
                gap: width * 0.018,
                padding: `${height * 0.008}px ${width * 0.014}px`,
                borderLeft: `${height * 0.007}px solid ${isActive ? accent : "transparent"}`,
                background: `rgba(255,255,255,${0.07 * on})`,
                borderRadius: height * 0.008,
              }}
            >
              <div style={{ position: "relative", display: "flex", transform: `scale(${idleScale(frame, i, 0.07)})` }}>
                {pingP >= 0 && (
                  <div
                    style={{
                      position: "absolute",
                      left: 0,
                      top: 0,
                      width: iconSize,
                      height: iconSize,
                      borderRadius: "50%",
                      border: `${Math.max(2, height * 0.004)}px solid ${accent}`,
                      boxSizing: "border-box",
                      opacity: 0.55 * (1 - pingP),
                      transform: `scale(${1 + 0.7 * pingP})`,
                    }}
                  />
                )}
                <Icon ok={itemOk} color={accent} size={iconSize} />
              </div>
              <div style={{ color: text, fontFamily: sansFont, fontSize: height * (portrait ? 0.031 : 0.04), fontWeight: 700, maxWidth: width * (portrait ? 0.68 : 0.6), lineHeight: 1.18 }}>{it.text}</div>
              {sweepP >= 0 && (
                // Kilau dipotong di wadah sendiri supaya ring ping ikon tidak ikut terpotong.
                <div style={{ position: "absolute", inset: 0, overflow: "hidden", borderRadius: height * 0.008, pointerEvents: "none" }}>
                  <div
                    style={{
                      position: "absolute",
                      top: 0,
                      bottom: 0,
                      left: `${-35 + 150 * sweepP}%`,
                      width: "30%",
                      background: "linear-gradient(100deg, rgba(255,255,255,0) 0%, rgba(255,255,255,0.16) 50%, rgba(255,255,255,0) 100%)",
                    }}
                  />
                </div>
              )}
            </div>
          );
        })}
      </div>
      <Footnote height={height} color={text}>{params.footnote}</Footnote>
    </Stage>
  );
};
