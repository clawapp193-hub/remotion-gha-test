// CounterReveal -- angka besar count-up + label. Generik: nol teks/angka
// hardcoded, semua lewat `params`. Dipakai utk adegan "Hook" job-3 (penghitung
// "~Rp30 juta"), tapi reusable utk adegan lain yg butuh reveal-angka (CPM,
// studi kasus, dll) -- itu tujuannya, bukan 1 komponen per adegan.
//
// REVISI 2026-12 (pacing): TIMING count-up TIDAK diubah (tetap mulai di frame 0
// scene, selesai ~1,6 dtk) karena SFX tick+ding diturunkan otomatis dari awal
// scene oleh pipeline lain. Yang ditambah hanya gerak SESUDAH angka mendarat:
// dua ring denyut bergantian di sekeliling angka (tiap ~2 dtk) + label/catatan
// ikut melayang halus -- supaya angka tidak membeku selama narator masih bicara.
//
// params: { label, target, prefix="", suffix="", note="", decimals=0, decimalSeparator=".", footnote?, pulse? }
//   pulse = true (default) | false -> matikan ring denyut
//   decimalSeparator -- (2026-12-19) format lokal id-ID pakai koma bukan titik
//   utk pecahan (mis. "52,8%"), toFixed() JS selalu titik -- opsional, default
//   "." (perilaku lama persis, backward-compatible). `decimalSep` diterima
//   sbg alias (2 agen Claude lain beda nama independen utk fitur yg sama).
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { sansFont } from "../../ReproVideo.jsx";
import { Stage } from "../Stage.jsx";
import { idleY, idleScale } from "../motion.js";
import { Footnote } from "./Text.jsx";

const PULSE_PERIOD = 66; // frame, ~2,2 dtk per ring
const RING_COUNT = 2;

export const CounterReveal = ({ durationInFrames, width, height, params = {}, palette = {} }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const {
    label = "",
    target = 0,
    prefix = "",
    suffix = "",
    note = "",
    decimals = 0,
    decimalSeparator,
    decimalSep,
    pulse = true,
  } = params;
  const sep = decimalSeparator ?? decimalSep ?? ".";
  const text = palette.text || "#FFFFFF";
  const highlight = palette.highlight || "#FACC15";

  const countFrames = Math.min(durationInFrames, Math.round(fps * 1.6));
  const progress = interpolate(frame, [0, countFrames], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const value = target * progress;
  const scale = spring({ frame, fps, config: { damping: 12 } });
  const labelFade = interpolate(frame, [0, Math.min(10, durationInFrames)], [0, 1], {
    extrapolateRight: "clamp",
  });

  // Muat di lebar kanvas (portrait): perkiraan lebar angka+prefix+suffix, huruf ~0,62 em.
  const shown = `${prefix}${decimals > 0 ? target.toFixed(decimals).replace(".", sep) : Math.round(target).toLocaleString("id-ID")}${suffix}`;
  const fontSize = Math.min(height * 0.14, (width * 0.8) / (Math.max(1, shown.length) * 0.62));
  const landed = frame - countFrames; // >0 setelah angka mendarat

  return (
    <Stage width={width} height={height}>
      {label && (
        <div
          style={{
            opacity: labelFade,
            transform: `translateY(${idleY(frame, height, 2, 0.004)}px)`,
            color: text,
            fontFamily: sansFont,
            fontSize: height * 0.045,
            fontWeight: 600,
            letterSpacing: "0.02em",
            textAlign: "center",
          }}
        >
          {label}
        </div>
      )}
      <div style={{ position: "relative", display: "inline-block" }}>
        {pulse &&
          landed > 0 &&
          Array.from({ length: RING_COUNT }).map((_, r) => {
            const t = ((landed + r * (PULSE_PERIOD / RING_COUNT)) % PULSE_PERIOD) / PULSE_PERIOD; // 0..1
            const grow = fontSize * (0.1 + 0.36 * t);
            return (
              <div
                key={r}
                style={{
                  position: "absolute",
                  left: -grow,
                  right: -grow,
                  top: -grow * 0.35,
                  bottom: -grow * 0.35,
                  borderRadius: fontSize,
                  border: `${Math.max(2, height * 0.004)}px solid ${highlight}`,
                  boxSizing: "border-box",
                  opacity: 0.5 * (1 - t) * Math.min(1, landed / 8),
                  pointerEvents: "none",
                }}
              />
            );
          })}
        <div
          style={{
            transform: `translateY(${idleY(frame, height)}px) scale(${scale * idleScale(frame)})`,
            color: highlight,
            fontFamily: sansFont,
            fontWeight: 800,
            fontSize,
            lineHeight: 1,
            textAlign: "center",
          }}
        >
          {prefix}
          {decimals > 0 ? value.toFixed(decimals).replace(".", sep) : Math.round(value).toLocaleString("id-ID")}
          {suffix}
        </div>
      </div>
      {note && (
        <div
          style={{
            opacity: labelFade,
            transform: `translateY(${idleY(frame, height, 4, 0.004)}px)`,
            color: text,
            fontFamily: sansFont,
            fontSize: height * 0.032,
            fontWeight: 400,
            textAlign: "center",
            maxWidth: width * 0.7,
          }}
        >
          {note}
        </div>
      )}
      <Footnote height={height} color={text}>{params.footnote}</Footnote>
    </Stage>
  );
};
