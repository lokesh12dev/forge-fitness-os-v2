"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import { ACESFilmicToneMapping, PCFShadowMap, PMREMGenerator, Vector3 } from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createGymScene, destroyGymScene } from "./scene";
import { layouts, zoneCenter, zoneNames, type DemoGymId, type Zone } from "./layouts";

type Command = Zone | "reset" | "zoomIn" | "zoomOut" | "left" | "right" | "up" | "down";
type Movement = { position: Vector3; target: Vector3; elapsed: number; initial: Vector3; initialTarget: Vector3 };

function Rig({ id, command, onUnavailable }: { id: DemoGymId; command: { action: Command }; onUnavailable: () => void }) {
  const { gl, camera, invalidate, get } = useThree();
  const controls = useRef<OrbitControls | null>(null);
  const animation = useRef<Movement | null>(null);
  const width = layouts[id].width;

  useEffect(() => {
    const { scene } = get();
    const dom = gl.domElement;
    const room = createGymScene(id);
    scene.add(room);
    const environment = new RoomEnvironment();
    const pmrem = new PMREMGenerator(gl);
    const radiance = pmrem.fromScene(environment,.1);
    environment.dispose();
    scene.environment = radiance.texture;
    scene.environmentIntensity = .76;

    const orbit = new OrbitControls(camera,dom);
    orbit.maxPolarAngle = Math.PI*.48;
    orbit.minPolarAngle = .25;
    orbit.maxDistance = 65;
    orbit.minDistance = 7;
    orbit.enableDamping = true;
    orbit.dampingFactor = .13;
    orbit.enablePan = false;
    orbit.addEventListener("change", () => invalidate());
    const stopAnimation = () => { animation.current = null; };
    orbit.addEventListener("start", stopAnimation);
    controls.current = orbit;
    function lost(event: Event) {
      event.preventDefault();
      onUnavailable();
    }
    dom.addEventListener("webglcontextlost",lost);
    return () => {
      dom.removeEventListener("webglcontextlost",lost);
      controls.current = null;
      orbit.dispose();
      scene.remove(room);
      scene.environment = null;
      destroyGymScene(room);
      radiance.dispose();
      pmrem.dispose();
    };
  }, [camera, get, gl, id, invalidate, onUnavailable]);

  useEffect(() => {
    const orbit = controls.current;
    if (!orbit) return;
    const target = orbit.target.clone();
    const position = camera.position.clone();
    const reset = () => position.set(width*.87,width*.91,width*.99);
    switch (command.action) {
      case "reset":
        target.set(-.35,.5,-.4);
        reset();
        break;
      case "zoomIn":
      case "zoomOut": {
        const offset = position.sub(target);
        offset.setLength(Math.min(orbit.maxDistance,Math.max(orbit.minDistance,offset.length()*(command.action === "zoomIn" ? .85 : 1.18))));
        position.add(target);
        break;
      }
      case "left":
      case "right":
        position.sub(target).applyAxisAngle(new Vector3(0,1,0),command.action === "left" ? .18 : -.18).add(target);
        break;
      case "up":
      case "down":
        position.y = Math.max(target.y+.9,Math.min(width*1.25,position.y+(command.action === "up" ? 1.1 : -1.1)));
        break;
      default: {
        const [x,z] = zoneCenter(id,command.action);
        target.set(x,.65,z);
        position.set(x+6.5,7.7,z+10.2);
      }
    }
    animation.current = { position, target, elapsed: 0, initial: camera.position.clone(), initialTarget: orbit.target.clone() };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || document.documentElement.dataset.reduceMotion === "true") {
      animation.current.elapsed = 1;
    }
    invalidate();
  },[camera,command,invalidate,id,width]);

  useFrame((_, delta) => {
    const orbit = controls.current;
    if (!orbit) return;
    const movement = animation.current;
    if (movement) {
      movement.elapsed += delta;
      const fraction = Math.min(1, movement.elapsed / .22);
      const eased = 1 - (1 - fraction) ** 3;
      camera.position.lerpVectors(movement.initial, movement.position, eased);
      orbit.target.lerpVectors(movement.initialTarget, movement.target, eased);
      if (fraction === 1) animation.current = null;
      else invalidate();
    }
    orbit.update();
  });

  return null;
}

const keyboard: Record<string, Command> = {
  ArrowLeft: "left", ArrowRight: "right", ArrowUp: "up", ArrowDown: "down",
  "+": "zoomIn", "=": "zoomIn", "-": "zoomOut", Home: "reset",
};

export default function InteractiveTour({ id, onUnavailable }: { id: DemoGymId; onUnavailable: () => void }) {
  const [command, setCommand] = useState<{ action: Command }>({ action: "reset" });
  const width = layouts[id].width;
  return (
    <div className="space-y-3">
      <div
        role="region"
        tabIndex={0}
        aria-label="Gym 3D viewer"
        aria-describedby="tour-keys"
        className="aspect-[3/2] overflow-hidden rounded-[var(--radius-card)] bg-surface-raised"
        onKeyDown={(event) => {
          const action = keyboard[event.key];
          if (!action || event.target !== event.currentTarget) return;
          event.preventDefault();
          setCommand({ action });
        }}
      >
        <Canvas
          dpr={[1,1.5]}
          frameloop="demand"
          shadows={{ type: PCFShadowMap }}
          camera={{ position: [width*.87,width*.91,width*.99], fov: 40, far: 180 }}
          gl={{ antialias: true, alpha: true }}
          onCreated={({ gl }) => { gl.toneMapping = ACESFilmicToneMapping; }}
          fallback={<p className="p-4 text-fg-secondary">3D unavailable.</p>}
          aria-hidden="true"
        >
          <Rig id={id} command={command} onUnavailable={onUnavailable} />
        </Canvas>
      </div>
      <p id="tour-keys" className="text-[length:var(--font-caption-size)] text-fg-secondary">Drag or use arrow keys. Zoom with + and −.</p>
      <div className="flex flex-wrap gap-x-4 gap-y-1" aria-label="Layout zones">
        {zoneNames.map((zone) => (
          <button key={zone} type="button" aria-pressed={command.action === zone}
            onClick={() => setCommand({ action: zone })}
            className="inline-flex min-h-11 items-center text-accent-text aria-pressed:font-semibold">{zone}</button>
        ))}
        <button type="button" onClick={() => setCommand({ action: "reset" })} className="min-h-11 text-accent-text">Reset view</button>
      </div>
    </div>
  );
}
