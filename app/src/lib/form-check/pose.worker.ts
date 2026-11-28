/// <reference lib="webworker" />

import type { PoseLandmark } from "./biomechanics";

interface WorkerLandmarker {
  detectForVideo: (
    image: ImageBitmap,
    timestampMs: number,
  ) => { landmarks?: PoseLandmark[][] };
  close?: () => void;
}

let landmarker: WorkerLandmarker | null = null;
let initPromise: Promise<boolean> | null = null;

async function initLandmarker(): Promise<boolean> {
  if (landmarker) return true;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const vision = await import("@mediapipe/tasks-vision");
      const fileset = await vision.FilesetResolver.forVisionTasks("/mediapipe/wasm");
      try {
        landmarker = (await vision.PoseLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: "/mediapipe/models/pose_landmarker_lite.task",
            delegate: "GPU",
          },
          runningMode: "VIDEO",
          numPoses: 1,
        })) as unknown as WorkerLandmarker;
      } catch {
        landmarker = (await vision.PoseLandmarker.createFromOptions(fileset, {
          baseOptions: {
            modelAssetPath: "/mediapipe/models/pose_landmarker_lite.task",
            delegate: "CPU",
          },
          runningMode: "VIDEO",
          numPoses: 1,
        })) as unknown as WorkerLandmarker;
      }
      return true;
    } catch {
      return false;
    }
  })();

  return initPromise;
}

self.onmessage = async (
  event: MessageEvent<
    | { type: "init" }
    | { type: "frame"; bitmap: ImageBitmap; timestampMs: number }
    | { type: "close" }
  >,
) => {
  const msg = event.data;
  if (msg.type === "init") {
    const ok = await initLandmarker();
    self.postMessage({ type: "ready", ok });
    return;
  }
  if (msg.type === "close") {
    landmarker?.close?.();
    landmarker = null;
    initPromise = null;
    return;
  }
  if (msg.type === "frame") {
    try {
      if (!landmarker) {
        const ok = await initLandmarker();
        if (!ok || !landmarker) {
          msg.bitmap.close();
          self.postMessage({ type: "result", landmarks: null });
          return;
        }
      }
      const res = landmarker.detectForVideo(msg.bitmap, msg.timestampMs);
      msg.bitmap.close();
      self.postMessage({
        type: "result",
        landmarks: res.landmarks?.[0] ?? null,
      });
    } catch {
      try {
        msg.bitmap.close();
      } catch {
        /* ignore */
      }
      self.postMessage({ type: "result", landmarks: null });
    }
  }
};
