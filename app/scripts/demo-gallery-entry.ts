import * as T from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createGymScene, destroyGymScene } from "../src/components/demo-gym/scene";
import { isDemoGymId, layouts, zoneCenter, type Zone } from "../src/components/demo-gym/layouts";

const renderer = new T.WebGLRenderer({ antialias: true, alpha: false, preserveDrawingBuffer: true });
renderer.setSize(900, 600);
renderer.setPixelRatio(1);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = T.PCFShadowMap;
renderer.toneMapping = T.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
document.body.append(renderer.domElement);
const environment = new RoomEnvironment();
const pmrem = new T.PMREMGenerator(renderer);
const radiance = pmrem.fromScene(environment,.1);
environment.dispose();
const scene = new T.Scene();
scene.background = new T.Color(0x202320);
scene.environment = radiance.texture;
scene.environmentIntensity = .76;
const camera = new T.PerspectiveCamera(40,1.5,.1,180);
const platform = new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshStandardMaterial({color: 0x222522,roughness: .98}));
platform.rotation.x = -Math.PI/2;
platform.position.y = -.42;
platform.receiveShadow = true;
scene.add(platform);
let active: T.Group | undefined;

const closeAngles = [
  { zone: "Free weights", offset: [7.5,6.8,9] },
  { zone: "Cardio", offset: [9,8.3,6.7] },
  { zone: "Functional turf", offset: [5.9,8.5,12] },
  { zone: "Reception", offset: [8,7.2,10.5] },
] satisfies { zone: Zone; offset: [number,number,number] }[];

function renderGym(id: string, angle: number) {
  if (!isDemoGymId(id)) throw new Error("Unknown demo gym");
  if (active) {
    scene.remove(active);
    destroyGymScene(active);
  }
  active = createGymScene(id);
  scene.add(active);
  const width = layouts[id].width;
  if (angle === 0) {
    camera.position.set(width * .87, width * .91, width * .99);
    camera.lookAt(-.35,.5,-.4);
  } else {
    const {zone, offset} = closeAngles[angle-1];
    const [x,z] = zoneCenter(id,zone);
    camera.position.set(x+offset[0], offset[1], z+offset[2]);
    camera.lookAt(x,.72,z);
  }
  renderer.render(scene,camera);
  return {
    calls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
    textures: renderer.info.memory.textures,
  };
}

Object.assign(window, { renderGym });
