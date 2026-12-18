// ExplainerVideo -- composition "ExplainerFromSpec", SIBLING dari ReproVideo
// (ReproFromIR), BUKAN penggantinya. ReproVideo = overlay hijau polos utk
// dikomposit nanti; ExplainerVideo = video motion-graphic JADI (karakter,
// storyboard, dll), latar warna bebas lewat `scenespec.palette.bg`.
//
// KONTRAK (sama prinsip ReproVideo.jsx): file ini TAK PERNAH menghitung ulang
// timing -- from_frame/duration_frames selalu dari data (props.json utk
// caption, scenespec.json utk scenes). Lihat SCENESPEC.md utk skema penuh +
// cara nambah template baru.
//
// FALLBACK SENGAJA: rentang frame yg tak dicakup `scenes[]` manapun (atau
// scene dgn `template` yg tak terdaftar di TEMPLATES) cukup tampilkan caption
// track seperti biasa -- scene-spec BOLEH parsial/sparse, nol crash.
import { AbsoluteFill, Sequence, useCurrentFrame } from "remotion";
import { CounterReveal } from "./templates/CounterReveal.jsx";
import { CompareSplit } from "./templates/CompareSplit.jsx";
import { ChecklistIcons } from "./templates/ChecklistIcons.jsx";
import { GridCells } from "./templates/GridCells.jsx";
import { StepCards } from "./templates/StepCards.jsx";
import { FormulaSteps } from "./templates/FormulaSteps.jsx";
import { CardPool } from "./templates/CardPool.jsx";
import { StepLadder } from "./templates/StepLadder.jsx";
import { IconSpotlight } from "./templates/IconSpotlight.jsx";
import { EnergyPause } from "./templates/EnergyPause.jsx";
import { LineChart } from "./templates/LineChart.jsx";
import { TimelineCut } from "./templates/TimelineCut.jsx";
import { LevelMeters } from "./templates/LevelMeters.jsx";
import { EditCompare } from "./templates/EditCompare.jsx";
import { PhoneSafeZone } from "./templates/PhoneSafeZone.jsx";
import { DialogBubbles } from "./templates/DialogBubbles.jsx";
import { ChapterTitle } from "./templates/ChapterTitle.jsx";
import { FactSheet } from "./templates/FactSheet.jsx";
import { VolumeRows } from "./templates/VolumeRows.jsx";
import { SegmentBar } from "./templates/SegmentBar.jsx";
import { DataTable } from "./templates/DataTable.jsx";
import { FunnelDrop } from "./templates/FunnelDrop.jsx";
import { PhaseRoadmap } from "./templates/PhaseRoadmap.jsx";
import { BigStatement } from "./templates/BigStatement.jsx";
import { FlowNodes } from "./templates/FlowNodes.jsx";
import { EventTimeline } from "./templates/EventTimeline.jsx";
import { BarShift } from "./templates/BarShift.jsx";
import { FactStack } from "./templates/FactStack.jsx";
import { SceneShell } from "./SceneShell.jsx";
import { ExplainerCaption } from "./ExplainerCaption.jsx";
import { ChapterBar } from "./ChapterBar.jsx";
import { BrollLayer } from "./BrollLayer.jsx";

// Registry template -- nambah template BARU = 1 file baru di templates/ + 1
// baris di sini, TANPA ubah apa pun yg lain (scenes lama tetap jalan).
export const TEMPLATES = {
  "counter-reveal": CounterReveal,
  "compare-split": CompareSplit,
  "checklist-icons": ChecklistIcons,
  "grid-cells": GridCells,
  "step-cards": StepCards,
  "formula-steps": FormulaSteps,
  "card-pool": CardPool,
  "step-ladder": StepLadder,
  "icon-spotlight": IconSpotlight,
  "energy-pause": EnergyPause,
  "line-chart": LineChart,
  "timeline-cut": TimelineCut,
  "level-meters": LevelMeters,
  "edit-compare": EditCompare,
  "phone-safezone": PhoneSafeZone,
  "dialog-bubbles": DialogBubbles,
  "chapter-title": ChapterTitle,
  "fact-sheet": FactSheet,
  "volume-rows": VolumeRows,
  "segment-bar": SegmentBar,
  "data-table": DataTable,
  "funnel-drop": FunnelDrop,
  "phase-roadmap": PhaseRoadmap,
  "big-statement": BigStatement,
  "flow-nodes": FlowNodes,
  "event-timeline": EventTimeline,
  "bar-shift": BarShift,
  "fact-stack": FactStack,
};

// Ambient -- partikel kecil redup yang melayang pelan DI BELAKANG semua scene & caption, supaya
// tidak ada frame yang 100% diam (termasuk rentang caption-only). Murni deterministik dari
// frame (nol Math.random: posisi dari deret golden-ratio). Opacity sengaja sangat rendah.
// Opsional lewat `scenespec.ambient`: false = mati; {count?, opacity?} = atur; kosong = default.
const fract = (x) => x - Math.floor(x);
const Ambient = ({ width, height, color, count = 18, opacity = 0.07 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: "none", overflow: "hidden" }}>
      {Array.from({ length: count }).map((_, i) => {
        const size = height * (0.004 + 0.006 * fract(i * 0.7548776662));
        const speed = height * (0.00018 + 0.00032 * fract(i * 0.5698402909)); // px/frame, naik pelan
        const x0 = fract(i * 0.6180339887) * width;
        const y0 = fract(i * 0.3247179572 + 0.17) * height;
        const y = (((y0 - frame * speed) % height) + height) % height;
        const x = x0 + Math.sin(frame / 90 + i * 1.3) * width * 0.012;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: x,
              top: y,
              width: size,
              height: size,
              borderRadius: "50%",
              background: color,
              opacity: opacity * (0.55 + 0.45 * Math.sin(frame / 50 + i)),
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

export const ExplainerVideo = ({ width, height, captions, scenespec }) => {
  const spec = scenespec || {};
  const palette = spec.palette || {};
  const characters = spec.characters || [];
  const scenes = spec.scenes || [];
  const bg = palette.bg || "#0F172A";

  return (
    <AbsoluteFill style={{ background: bg }}>
      <BrollLayer broll={spec.broll} />
      {spec.ambient !== false && (
        <Ambient
          width={width}
          height={height}
          color={palette.text || "#FFFFFF"}
          count={(spec.ambient && spec.ambient.count) || 18}
          opacity={(spec.ambient && spec.ambient.opacity) || 0.07}
        />
      )}
      {scenes.map((s, i) => {
        const Comp = TEMPLATES[s.template];
        if (!Comp) return null; // template tak dikenal -> skip diam2, caption tetap tampil
        return (
          <Sequence key={"scene" + i} from={s.from_frame} durationInFrames={s.duration_frames}>
            <SceneShell index={i} durationInFrames={s.duration_frames} width={width} height={height}>
              <Comp
                width={width}
                height={height}
                durationInFrames={s.duration_frames}
                params={s.params || {}}
                palette={palette}
                characters={characters}
              />
            </SceneShell>
          </Sequence>
        );
      })}
      {(captions || []).map((c, i) => (
        <Sequence key={"cap" + i} from={c.from_frame} durationInFrames={c.duration_frames}>
          <ExplainerCaption text={c.text} durationInFrames={c.duration_frames} width={width} height={height} color={palette.text} />
        </Sequence>
      ))}
      <ChapterBar width={width} height={height} chapters={spec.chapters} palette={palette} />
    </AbsoluteFill>
  );
};
