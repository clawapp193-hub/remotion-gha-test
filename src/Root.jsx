import { Composition } from "remotion";
import { TestComposition } from "./Composition.jsx";
import { CarouselVideo, TOTAL_FRAMES } from "./CarouselVideo.jsx";
import { ReproVideo } from "./ReproVideo.jsx";
import { ExplainerVideo } from "./explainer/ExplainerVideo.jsx";
import { Outro, TOTAL_FRAMES as OUTRO_FRAMES } from "./outro/Outro.jsx";

// Fixture kecil cuma supaya Studio preview "ReproFromIR" bisa dibuka tanpa file
// eksternal -- render NYATA selalu pakai inputProps dari ir_to_remotion.py
// (lewat render-repro.mjs), fixture ini TIDAK dipakai saat render asli.
const REPRO_FIXTURE_PROPS = {
  fps: 30,
  width: 1080,
  height: 1920,
  total_frames: 150,
  captions: [
    { from_frame: 0, duration_frames: 60, text: "Contoh caption baris pertama" },
    { from_frame: 60, duration_frames: 90, text: "Baris kedua sedikit lebih panjang" },
  ],
  phases: [{ from_frame: 0, duration_frames: 150, semantic: "unknown", hook: true }],
  cuts: [0, 75],
  strong_hook_timestamps_sec: [0],
};

// Fixture kecil utk Studio preview "ExplainerFromSpec" -- render NYATA selalu
// pakai inputProps gabungan (props.json + scenespec.json) lewat render-repro.mjs.
const EXPLAINER_FIXTURE_PROPS = {
  fps: 30,
  width: 1920,
  height: 1080,
  total_frames: 150,
  captions: [{ from_frame: 0, duration_frames: 150, text: "Contoh caption" }],
  scenespec: {
    version: 1,
    palette: { bg: "#0F172A", text: "#FFFFFF", ok: "#22C55E", bad: "#F97316", highlight: "#FACC15" },
    characters: [{ id: "a", label: "A", color: "#F97316" }],
    scenes: [
      { from_frame: 0, duration_frames: 150, template: "counter-reveal",
        params: { label: "Contoh", target: 100, suffix: "%" } },
    ],
  },
};

export const RemotionRoot = () => {
  return (
    <>
      <Composition
        id="TestComposition"
        component={TestComposition}
        durationInFrames={300}
        fps={30}
        width={1280}
        height={720}
      />
      <Composition
        id="CarouselOmega3"
        component={CarouselVideo}
        durationInFrames={TOTAL_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="ReproFromIR"
        component={ReproVideo}
        durationInFrames={1}
        fps={30}
        width={1080}
        height={1920}
        defaultProps={REPRO_FIXTURE_PROPS}
        calculateMetadata={({ props }) => ({
          durationInFrames: props.total_frames,
          fps: props.fps,
          width: props.width,
          height: props.height,
        })}
      />
      <Composition
        id="ExplainerFromSpec"
        component={ExplainerVideo}
        durationInFrames={1}
        fps={30}
        width={1920}
        height={1080}
        defaultProps={EXPLAINER_FIXTURE_PROPS}
        calculateMetadata={({ props }) => ({
          durationInFrames: props.total_frames,
          fps: props.fps,
          width: props.width,
          height: props.height,
        })}
      />
      <Composition
        id="OutroPortrait"
        component={Outro}
        durationInFrames={OUTRO_FRAMES}
        fps={30}
        width={1080}
        height={1920}
      />
      <Composition
        id="OutroLandscape"
        component={Outro}
        durationInFrames={OUTRO_FRAMES}
        fps={30}
        width={1920}
        height={1080}
      />
    </>
  );
};
