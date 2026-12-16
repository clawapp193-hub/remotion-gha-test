// Outro.jsx -- CTA penutup "Clipper gogobud", gaya visual SAMA dgn ExplainerFromSpec
// (palet navy+amber, font Montserrat, mascot CharacterFigure, ambient particle) supaya
// konsisten dgn video utama pipeline. Width/height dikirim via props (lihat Root.jsx) biar
// satu komponen ini dipakai utk kedua Composition (portrait & landscape).
import { AbsoluteFill, Audio, Sequence, interpolate, spring, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { loadFont as loadSans } from "@remotion/google-fonts/Montserrat";
import { CharacterFigure } from "../explainer/templates/CharacterFigure.jsx";

export const { fontFamily: sansFont } = loadSans();

export const PALETTE = { bg: "#0D1424", text: "#FFFFFF", highlight: "#FFC857", ok: "#34D399" };

const CLAMP = { extrapolateLeft: "clamp", extrapolateRight: "clamp" };

export const NARR_FRAMES = 394; // 13.104dtk narasi @30fps, dibulatkan ke atas
export const SIGNOFF_FRAMES = 56; // ~1.87dtk kartu brand penutup sesudah narasi usai
export const TOTAL_FRAMES = NARR_FRAMES + SIGNOFF_FRAMES;

// Timing baris SAMA PERSIS dgn job-cta-outro-clipper-gogobud.srt (7 baris, proporsional
// per jumlah kata thd durasi narasi nyata 13.104dtk) -- lihat project_redmi_vn_node.md.
const LINES = [
  { from: 0, dur: 51, text: "Terima kasih sudah berkunjung" },
  { from: 52, dur: 49, text: "dan menonton sampai akhir" },
  { from: 103, dur: 37, text: "di Clipper gogobud." },
  { from: 141, dur: 100, text: "Kalau kamu suka dengan gaya video seperti ini," },
  { from: 242, dur: 50, text: "jangan ragu bagikan pendapatmu —" },
  { from: 293, dur: 49, text: "tulis masukan dan komentar" },
  { from: 344, dur: 49, text: "di kolom komentar ya." },
];

const fract = (x) => x - Math.floor(x);
const Ambient = ({ width, height, color, count = 16, opacity = 0.07 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {Array.from({ length: count }).map((_, i) => {
        const size = height * (0.004 + 0.006 * fract(i * 0.7548776662));
        const speed = height * (0.00018 + 0.00032 * fract(i * 0.5698402909));
        const x0 = fract(i * 0.6180339887) * width;
        const y0 = fract(i * 0.3247179572 + 0.17) * height;
        const y = (((y0 - frame * speed) % height) + height) % height;
        const x = x0 + Math.sin(frame / 90 + i * 1.3) * width * 0.012;
        return (
          <div key={i} style={{ position: "absolute", left: x, top: y, width: size, height: size,
            borderRadius: "50%", background: color, opacity: opacity * (0.55 + 0.45 * Math.sin(frame / 50 + i)) }} />
        );
      })}
    </AbsoluteFill>
  );
};

// Ikon komentar sederhana (SVG murni, bukan emoji/gambar AI) -- menegaskan CTA "komentar".
const CommentIcon = ({ size, color }) => (
  <svg width={size} height={size} viewBox="0 0 64 64" fill="none">
    <path d="M8 12h48a4 4 0 0 1 4 4v24a4 4 0 0 1-4 4H24l-12 12V44H8a4 4 0 0 1-4-4V16a4 4 0 0 1 4-4Z" fill={color} />
    <circle cx="20" cy="28" r="3.2" fill="#0D1424" />
    <circle cx="32" cy="28" r="3.2" fill="#0D1424" />
    <circle cx="44" cy="28" r="3.2" fill="#0D1424" />
  </svg>
);

const popAt = (frame, at, fps, damping = 13) => (frame < at ? 0 : spring({ frame: frame - at, fps, config: { damping } }));
const fadeAt = (frame, at, dur = 8) => interpolate(frame, [at, at + dur], [0, 1], CLAMP);
const enter = (frame, at, fps, dy = 26) => {
  const p = popAt(frame, at, fps);
  return { opacity: fadeAt(frame, at), transform: `translateY(${(1 - p) * dy}px) scale(${0.92 + 0.08 * p})` };
};

const Line = ({ text, dur, width, height }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const exitStart = dur - 7;
  const exitOpacity = frame > exitStart ? interpolate(frame, [exitStart, dur], [1, 0], CLAMP) : 1;
  const base = enter(frame, 0, fps);
  return (
    <div
      style={{
        ...base,
        opacity: base.opacity * exitOpacity,
        color: PALETTE.text,
        fontFamily: sansFont,
        fontWeight: 800,
        fontSize: height * 0.042,
        lineHeight: 1.3,
        textAlign: "center",
        textShadow: "0 2px 10px rgba(0,0,0,0.45)",
        maxWidth: width * 0.82,
        padding: `0 ${width * 0.04}px`,
      }}
    >
      {text}
    </div>
  );
};

const GoldRule = ({ width, atFrame }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const p = popAt(frame, atFrame, fps, 16);
  return (
    <div style={{ width: width * 0.14 * Math.min(p, 1), height: 4, borderRadius: 4, background: PALETTE.highlight,
      opacity: fadeAt(frame, atFrame), boxShadow: `0 0 ${width * 0.01}px ${PALETTE.highlight}` }} />
  );
};

const SignoffCard = ({ width, height, localFrame, fps }) => {
  const p = popAt(localFrame, 4, fps, 14);
  const op = fadeAt(localFrame, 4, 10);
  return (
    <div style={{ opacity: op, transform: `scale(${0.9 + 0.1 * Math.min(p, 1)})`,
      display: "flex", flexDirection: "column", alignItems: "center", gap: height * 0.018 }}>
      <CharacterFigure color={PALETTE.highlight} height={height * 1.3} />
      <div style={{ fontFamily: sansFont, fontWeight: 800, color: PALETTE.text, fontSize: height * 0.05, letterSpacing: 0.5 }}>
        Clipper <span style={{ color: PALETTE.highlight }}>gogobud</span>
      </div>
      <div style={{ width: width * 0.1, height: 3, borderRadius: 3, background: PALETTE.highlight }} />
    </div>
  );
};

export const Outro = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const inNarration = frame < NARR_FRAMES;
  const active = inNarration ? LINES.filter((l) => frame >= l.from && frame < l.from + l.dur) : [];

  return (
    <AbsoluteFill style={{ background: PALETTE.bg }}>
      <Ambient width={width} height={height} color={PALETTE.text} />
      <Audio src={staticFile("outro-narration.mp3")} />

      {/* mascot kecil idle di pojok bawah selama narasi, menegaskan brand tanpa ganggu baca teks */}
      {inNarration && (
        <div style={{ position: "absolute", left: width * 0.07, bottom: height * 0.08 }}>
          <CharacterFigure color={PALETTE.highlight} height={height * 0.417} accessory="clipboard" />
        </div>
      )}

      {inNarration && (
        <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
          <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: height * 0.022 }}>
            {active.map((l, i) => (
              <Sequence key={i} from={l.from} durationInFrames={l.dur} layout="none">
                <Line text={l.text} dur={l.dur} width={width} height={height} />
              </Sequence>
            ))}
            <GoldRule width={width} atFrame={0} />
          </div>
        </AbsoluteFill>
      )}

      {/* ikon komentar menyertai 2 baris terakhir (penekanan CTA "komentar di kolom komentar") */}
      {frame >= 293 && frame < NARR_FRAMES && (
        <div style={{ position: "absolute", right: width * 0.08, bottom: height * 0.1,
          opacity: fadeAt(frame, 293) }}>
          <CommentIcon size={height * 0.09} color={PALETTE.highlight} />
        </div>
      )}

      {!inNarration && (
        <Sequence from={NARR_FRAMES} durationInFrames={SIGNOFF_FRAMES} layout="none">
          <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
            <SignoffCard width={width} height={height} localFrame={frame - NARR_FRAMES} fps={fps} />
          </AbsoluteFill>
        </Sequence>
      )}
    </AbsoluteFill>
  );
};
