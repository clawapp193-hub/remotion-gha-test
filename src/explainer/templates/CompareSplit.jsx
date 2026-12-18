// CompareSplit -- 2 kolom split-screen, tiap kolom {title, bullets[]} muncul
// staggered. Generik: bisa dipakai utk "siapa pemula vs pro" (job-3) ATAUPUN
// perbandingan A-vs-B apa pun di job lain (sebelum-vs-sesudah, murah-vs-mahal).
//
// Kalau `characterId` diisi (lookup ke `characters[]` scenespec) -> render
// CharacterFigure (mascot SVG beranimasi, ambil `color`+`accessory` dari
// definisi karakter itu). Kalau TIDAK diisi -> fallback lingkaran polos warna
// aksen (dipakai saat perbandingan bukan soal "karakter", mis. produk A-vs-B).
//
// REVISI 2026-12 (pacing): "sorotan kolom mengikuti narasi". Kolom yang sedang
// dibahas (bullet terbarunya yang paling baru muncul, ATAU diatur eksplisit lewat
// `focus`) tampil penuh + garis aksen di bawah judul; kolom lain meredup halus.
// Garis pembatas tengah juga dialiri cahaya yang bergerak terus. Dua-duanya
// deterministik dari frame; tanpa `focus` & tanpa bullet, tampilan = perilaku lama.
//
// params: { left: {characterId?, color?, title, bullets:[], at?:[]}, right: {...},   (color? = override warna aksen/lingkaran)
//           focus?: [{at, side:"left"|"right"}] }   (at = frame lokal)
import { interpolate, useCurrentFrame } from "remotion";
import { sansFont } from "../../ReproVideo.jsx";
import { ZONE, idleY, CLAMP } from "../motion.js";
import { CharacterFigure } from "./CharacterFigure.jsx";

const findCharacter = (characters, id) => (characters || []).find((c) => c.id === id);

const GLOW_PERIOD = 120; // frame, ~4 dtk per lintasan cahaya di garis tengah

const Column = ({ side, frame, width, height, text, divider, dim, focusT }) => {
  const { title, bullets = [], color, accessory, hasCharacter } = side;
  // Portrait (mis. 720x1280): tiap kolom hanya ~50% lebar -> font, bulatan, dan padding dikecilkan.
  const portrait = width < height;
  return (
    <div
      style={{
        position: "absolute",
        top: height * ZONE.stageTop,
        height: height * (ZONE.stageBottom - ZONE.stageTop),
        [divider === "left" ? "left" : "right"]: 0,
        width: width / 2,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "flex-start",
        paddingTop: height * 0.02,
        gap: height * 0.025,
        opacity: 1 - 0.42 * dim,
      }}
    >
      {hasCharacter ? (
        <CharacterFigure color={color} height={height} accessory={accessory} />
      ) : (
        <div
          style={{
            width: height * (portrait ? 0.065 : 0.09),
            height: height * (portrait ? 0.065 : 0.09),
            borderRadius: "50%",
            background: color,
            transform: `translateY(${idleY(frame, height, divider === "left" ? 0 : 1, 0.008)}px)`,
          }}
        />
      )}
      <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: height * 0.008 }}>
        <div style={{ color: text, fontFamily: sansFont, fontWeight: 800, fontSize: height * (portrait ? 0.034 : 0.045), textAlign: "center", lineHeight: 1.12, maxWidth: width * 0.46 }}>{title}</div>
        <div style={{ height: height * 0.006, width: "100%", background: color, transform: `scaleX(${focusT})`, transformOrigin: "center" }} />
      </div>
      <div style={{ display: "flex", flexDirection: "column", gap: height * 0.015, paddingLeft: width * (portrait ? 0.025 : 0.06), paddingRight: width * (portrait ? 0.025 : 0.06) }}>
        {bullets.map((b, i) => {
          const start = side.at?.[i] ?? 10 + i * 8;
          const op = interpolate(frame, [start, start + 10], [0, 1], CLAMP);
          const dx = interpolate(frame, [start, start + 10], [16, 0], CLAMP);
          return (
            <div
              key={i}
              style={{
                opacity: op,
                transform: `translate(${dx}px, ${idleY(frame, height, i + 2, 0.003)}px)`,
                color: text,
                fontFamily: sansFont,
                fontSize: height * (portrait ? 0.028 : 0.034),
                fontWeight: 600,
                lineHeight: 1.18,
                textAlign: "center",
              }}
            >
              {b}
            </div>
          );
        })}
      </div>
    </div>
  );
};

// Sisi yang sedang disorot: `focus` eksplisit menang; kalau tidak ada, urutan kemunculan bullet.
// Kembalikan {side, since, prevSide}: sorotan aktif, frame mulainya, dan sisi sorotan SEBELUMNYA
// (null kalau belum pernah ada) -- dipakai agar peralihan kolom meredup/menyala tanpa lompatan.
const pickFocus = (frame, left, right, focus) => {
  let events = [];
  if (Array.isArray(focus) && focus.length) {
    events = focus.map((f) => ({ at: f.at, side: f.side }));
  } else {
    [["left", left], ["right", right]].forEach(([name, sd]) => {
      (sd.bullets || []).forEach((_, i) => events.push({ at: sd.at?.[i] ?? 10 + i * 8, side: name }));
    });
  }
  events.sort((x, y) => x.at - y.at);
  let idx = -1;
  events.forEach((e, i) => {
    if (frame >= e.at) idx = i;
  });
  if (idx < 0) return { side: null, since: 0, prevSide: null };
  return { side: events[idx].side, since: events[idx].at, prevSide: idx > 0 ? events[idx - 1].side : null };
};

export const CompareSplit = ({ width, height, params = {}, palette = {}, characters = [] }) => {
  const frame = useCurrentFrame();
  const text = palette.text || "#FFFFFF";
  const hi = palette.highlight || "#FACC15";
  const { left = {}, right = {}, focus } = params;
  const leftChar = findCharacter(characters, left.characterId);
  const rightChar = findCharacter(characters, right.characterId);
  const leftSide = {
    ...left,
    color: left.color || leftChar?.color || "#F97316",
    accessory: leftChar?.accessory,
    hasCharacter: !!left.characterId,
  };
  const rightSide = {
    ...right,
    color: right.color || rightChar?.color || "#22C55E",
    accessory: rightChar?.accessory,
    hasCharacter: !!right.characterId,
  };

  const f = pickFocus(frame, left, right, focus);
  const r = f.side ? interpolate(frame, [f.since, f.since + 12], [0, 1], CLAMP) : 0; // 0..1 sejak sorotan pindah
  // dim: 0 = penuh, 1 = redup penuh. focusT: 0..1 garis aksen di bawah judul.
  const dimOf = (name) => {
    if (!f.side) return 0;
    if (f.side !== name) return f.prevSide === name || f.prevSide === null ? r : 1; // baru kehilangan sorotan -> meredup
    return f.prevSide !== null && f.prevSide !== name ? 1 - r : 0; // baru dapat sorotan dari kondisi redup -> menyala
  };
  const focusOf = (name) => {
    if (!f.side) return 0;
    if (f.side === name) return f.prevSide === name ? 1 : r;
    return f.prevSide === name ? 1 - r : 0;
  };

  const stageH = height * (ZONE.stageBottom - ZONE.stageTop);
  const glowT = (frame % GLOW_PERIOD) / GLOW_PERIOD;

  return (
    <div style={{ position: "absolute", inset: 0 }}>
      <div
        style={{
          position: "absolute",
          top: height * ZONE.stageTop,
          height: stageH,
          left: "50%",
          width: 2,
          background: "rgba(255,255,255,0.15)",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            position: "absolute",
            left: 0,
            width: "100%",
            height: "22%",
            top: `${-22 + 144 * glowT}%`,
            background: `linear-gradient(180deg, rgba(255,255,255,0), ${hi}, rgba(255,255,255,0))`,
            opacity: 0.75,
          }}
        />
      </div>
      <Column side={leftSide} frame={frame} width={width} height={height} text={text} divider="left" dim={dimOf("left")} focusT={focusOf("left")} />
      <Column side={rightSide} frame={frame} width={width} height={height} text={text} divider="right" dim={dimOf("right")} focusT={focusOf("right")} />
    </div>
  );
};
