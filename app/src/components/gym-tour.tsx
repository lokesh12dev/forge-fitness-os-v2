"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui";

export function GymTour({ gymId }: { gymId: string }) {
  const [show, setShow] = useState(false);
  const [status, setStatus] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const adjust = useRef<(operation: "left" | "right" | "in" | "out") => void>(() => {});

  useEffect(() => {
    if (!show || !canvas.current) return;
    const element = canvas.current;
    const controller = new AbortController();
    let release = () => {};
    setStatus("Loading tour…");
    void Promise.all([
      import("three"),
      import("three/addons/loaders/GLTFLoader.js"),
      import("three/addons/controls/OrbitControls.js"),
      fetch("/api/gyms/" + gymId + "/tour", { signal: controller.signal }).then((response) => {
        if (!response.ok) throw new Error("Tour unavailable");
        return response.arrayBuffer();
      }),
    ]).then(async ([three, { GLTFLoader }, { OrbitControls }, asset]) => {
      if (controller.signal.aborted) return;
      const renderer = new three.WebGLRenderer({ canvas: element, antialias: true, alpha: true });
      release = () => renderer.dispose();
      // Only self-contained files are accepted by the server.
      const loader = new GLTFLoader(new three.LoadingManager().setURLModifier(() => {
        throw new Error("Tour references an external resource");
      }));
      const { scene } = await loader.parseAsync(asset, "");
      const disposeScene = () => scene.traverse((object) => {
        if (!(object instanceof three.Mesh)) return;
        object.geometry.dispose();
        for (const material of Array.isArray(object.material) ? object.material : [object.material]) material.dispose();
      });
      if (controller.signal.aborted) {
        disposeScene();
        return;
      }
      release = () => { disposeScene(); renderer.dispose(); };
      const bounds = new three.Box3().setFromObject(scene);
      const center = bounds.getCenter(new three.Vector3());
      const span = bounds.getSize(new three.Vector3()).length();
      if (!Number.isFinite(span) || span <= 0) throw new Error("Empty tour");
      const camera = new three.PerspectiveCamera(48, 1, span / 1000, span * 30);
      camera.position.copy(center).add(new three.Vector3(span * 0.6, span * 0.42, span * 0.7));
      const light = new three.DirectionalLight(0xffffff, 2);
      light.position.set(1, 4, 2);
      scene.add(light, new three.HemisphereLight(0xffffff, 0x6e6e73, 2));
      const controls = new OrbitControls(camera, element);
      controls.target.copy(center);
      controls.minDistance = span * 0.12;
      controls.maxDistance = span * 5;
      const render = () => renderer.render(scene, camera);
      controls.addEventListener("change", render);
      controls.update();
      const resize = new ResizeObserver(() => {
        camera.aspect = element.clientWidth / Math.max(1, element.clientHeight);
        camera.updateProjectionMatrix();
        renderer.setSize(element.clientWidth, element.clientHeight, false);
        render();
      });
      resize.observe(element);
      release = () => { resize.disconnect(); controls.dispose(); disposeScene(); renderer.dispose(); };
      adjust.current = (operation) => {
        const offset = camera.position.clone().sub(controls.target);
        if (operation === "left" || operation === "right") {
          offset.applyAxisAngle(new three.Vector3(0, 1, 0), operation === "left" ? 0.25 : -0.25);
        } else {
          offset.setLength(three.MathUtils.clamp(offset.length() * (operation === "in" ? 0.8 : 1.25),
            controls.minDistance, controls.maxDistance));
        }
        camera.position.copy(controls.target).add(offset);
        controls.update();
        render();
      };
      setStatus("");
    }).catch(() => {
      if (!controller.signal.aborted) setStatus("3D tour is unavailable on this device.");
      release();
    });
    return () => {
      controller.abort();
      release();
      adjust.current = () => {};
    };
  }, [show, gymId]);

  return (
    <section className="space-y-3">
      <Button variant="secondary" aria-expanded={show} onClick={() => setShow(!show)}>
        {show ? "Close 3D tour" : "View 3D tour"}
      </Button>
      {show && <>
        <canvas ref={canvas} aria-label="3D gym model" role="img"
          className="aspect-video w-full rounded-[var(--radius-card)] bg-surface-raised" />
        <p role="status" className="text-fg-secondary">{status}</p>
        {!status && <div className="flex flex-wrap gap-2">
          <Button variant="secondary" onClick={() => adjust.current("left")}>Rotate left</Button>
          <Button variant="secondary" onClick={() => adjust.current("right")}>Rotate right</Button>
          <Button variant="secondary" onClick={() => adjust.current("in")}>Zoom in</Button>
          <Button variant="secondary" onClick={() => adjust.current("out")}>Zoom out</Button>
        </div>}
      </>}
    </section>
  );
}
