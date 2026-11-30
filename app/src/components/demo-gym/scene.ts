import * as T from "three";
import { layouts, zoneCenter, type DemoGymId, type Zone } from "./layouts";

function texture(kind: "rubber" | "wood" | "turf") {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  const pixels = ctx.createImageData(128, 128);
  let noise = 47;
  for (let y = 0; y < 128; y++) {
    for (let x = 0; x < 128; x++) {
      noise = (Math.imul(noise, 1664525) + 1013904223) >>> 0;
      const grain = (noise & 255) / 255;
      const tone = kind === "wood" ? 215 + 16 * Math.sin(y * .3 + Math.sin(x * .075)) + grain * 20
        : kind === "turf" ? 198 + grain * 51 + (x % 3) * 2
        : x < 2 || y < 2 ? 172 : 218 + grain * 35;
      const i = (y * 128 + x) * 4;
      pixels.data.set([tone, tone, tone, 255], i);
    }
  }
  ctx.putImageData(pixels, 0, 0);
  const result = new T.CanvasTexture(canvas);
  result.wrapS = result.wrapT = T.RepeatWrapping;
  result.colorSpace = T.SRGBColorSpace;
  result.anisotropy = 4;
  return result;
}

function lettering(text: string, color: string, size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.font = "600 54px Arial";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = color;
    ctx.fillText(text, 512, 64, 969);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const material = new T.MeshBasicMaterial({ map, transparent: true, depthWrite: false, toneMapped: false, side: T.DoubleSide });
  return new T.Mesh(new T.PlaneGeometry(size, size / 8), material);
}

export function createGymScene(id: DemoGymId) {
  const theme = layouts[id];
  const group = new T.Group();
  const standard = (color: number, roughness = .65, metalness = 0, map: T.Texture | null = null) =>
    new T.MeshStandardMaterial({ color, roughness, metalness, map });
  const rubber = texture("rubber");
  rubber?.repeat.set(theme.width / 1.1, theme.depth / 1.1);
  const woodMap = texture("wood");
  woodMap?.repeat.set(1, 2);
  const turfMap = texture("turf");
  turfMap?.repeat.set(6, 7);
  const contactCanvas = document.createElement("canvas");
  contactCanvas.width = contactCanvas.height = 64;
  const ctx = contactCanvas.getContext("2d");
  if (ctx) {
    const gradient = ctx.createRadialGradient(32,32,2,32,32,32);
    gradient.addColorStop(0,"rgba(0,0,0,.64)");
    gradient.addColorStop(.42,"rgba(0,0,0,.35)");
    gradient.addColorStop(1,"rgba(0,0,0,0)");
    ctx.fillStyle = gradient;
    ctx.fillRect(0,0,64,64);
  }
  const occlusion = new T.MeshBasicMaterial({
    map: new T.CanvasTexture(contactCanvas), transparent: true, depthWrite: false,
  });
  const contactPlane = new T.PlaneGeometry(1,1);
  function contact(x: number, z: number, w: number, d: number) {
    const mesh = new T.Mesh(contactPlane,occlusion);
    mesh.rotation.x = -Math.PI/2;
    mesh.position.set(x,.042,z);
    mesh.scale.set(w,d,1);
    group.add(mesh);
  }
  const floor = standard(theme.floor, .95, 0, rubber);
  const wall = standard(theme.wall, .82);
  const framing = standard(0x272c2d, .38, .65);
  const steel = standard(0x7e8586, .29, .74);
  const upholstery = standard(0x242526, .91);
  const accent = standard(theme.accent, .53, .2);
  const trim = standard(0xe1dbcc, .72);
  const wood = standard(theme.wood, .59, 0, woodMap);
  const turf = standard(theme.turf, .94, 0, turfMap);
  const mirror = standard(0xa7c9ce, .13, .86);
  const display = new T.MeshStandardMaterial({ color: 0x243334, emissive: 0x315658, emissiveIntensity: .45, roughness: .32 });
  const lightStrip = new T.MeshBasicMaterial({ color: 0xffecce });

  const box = new T.BoxGeometry(1, 1, 1);
  const cylinder = new T.CylinderGeometry(.5,.5,1,14);
  const sphere = new T.SphereGeometry(.5,12,8);
  const geometries = { box, cylinder, sphere };
  type Shape = keyof typeof geometries;
  type Instance = { position: T.Vector3; scale: T.Vector3; rotation: T.Euler };
  const batches = new Map<string, { shape: Shape; material: T.Material; instances: Instance[] }>();
  function piece(material: T.Material, x: number, y: number, z: number, w: number, h: number, d: number,
      shape: Shape = "box", tilt = 0, yaw = 0, roll = 0) {
    const key = `${shape}-${material.id}`;
    const batch = batches.get(key) ?? { material, shape, instances: [] };
    batch.instances.push({ position: new T.Vector3(x,y,z), scale: new T.Vector3(w,h,d), rotation: new T.Euler(tilt,yaw,roll) });
    batches.set(key, batch);
  }

  const W = theme.width;
  const D = theme.depth;
  piece(framing, 0,-.21,0,W+.38,.38,D+.38);
  const floorMesh = new T.Mesh(new T.PlaneGeometry(W,D), floor);
  floorMesh.rotation.x = -Math.PI/2;
  floorMesh.receiveShadow = true;
  group.add(floorMesh);

  piece(wall,0,1.65,-D/2,W,3.3,.20);
  piece(wall,-W/2,1.65,0,.20,3.3,D);
  piece(wood,0,3.38,-D/2,W,.14,.28);
  piece(wood,-W/2,3.38,0,.25,.14,D);
  piece(framing,0,.10,-D/2+.11,W,.2,.12);
  piece(framing,-W/2+.11,.10,0,.12,.2,D);
  piece(trim,W/2,.055,0,.16,.11,D);
  piece(trim,0,.055,D/2,W,.11,.16);
  for (let x=-W/2+.7; x<W/2-.4; x+=.26) piece(wood,x,2.70,-D/2+.15,.085,1.08,.13);
  for (let z=-D/2+.7; z<D/2-.7; z+=2.4) {
    piece(framing,-W/2+.13,1.63,z,.08,1.68,2.14);
    piece(mirror,-W/2+.19,1.63,z,.024,1.57,2.04);
    piece(lightStrip,-W/2+.22,2.48,z,.025,.04,1.8);
  }
  const sign = lettering(theme.label, "#fcf3df", Math.min(W*.9, 15));
  sign.position.set(0,2.79,-D/2+.23);
  group.add(sign);

  function platform(zone: Zone, material: T.Material, padding = .48) {
    const [x,z] = zoneCenter(id, zone);
    const width = W/3-padding;
    const depth = D/2-padding;
    piece(material,x,.021,z,width,.038,depth);
    const text = lettering(zone.toUpperCase(), "#fcf3df", Math.min(width-.25,4.9));
    text.rotation.x = -Math.PI/2;
    text.position.set(x,.046,z+depth/2-.38);
    group.add(text);
    return [x,z,width,depth];
  }

  const [fx,fz,fw,fd] = platform("Free weights", framing);
  for (const direction of [-1, 1]) {
    const x = fx+direction*fw*.24, z = fz-.65;
    contact(x,z,2.4,3.4);
    piece(wood,x,.044,z,1.63,.014,2.3);
    for (const side of [-1,1]) {
      for (const end of [-1,1]) piece(steel,x+side*.53,1.24,z+end*.54,.086,2.42,.086);
      piece(framing,x+side*.53,2.41,z,.095,.11,1.15);
      piece(framing,x+side*.53,.078,z,.13,.12,1.25);
    }
    for (const end of [-1,1]) piece(framing,x,2.40,z+end*.53,1.14,.1,.10);
    piece(steel,x,1.39,z+.53,.045,1.72,.045,"cylinder",0,0,Math.PI/2);
    for (const side of [-1,1]) {
      piece(upholstery,x+side*.67,1.39,z+.53,.43,.085,.43,"cylinder",0,0,Math.PI/2);
      piece(accent,x+side*.72,1.39,z+.53,.28,.032,.28,"cylinder",0,0,Math.PI/2);
    }
    piece(framing,x,.18,z+.68,.28,.27,1.25);
    piece(upholstery,x,.35,z+.68,.38,.12,1.22);
  }
  const gz = fz-fd*.34;
  piece(framing,fx,.51,gz,3.45,.13,.36);
  for (const end of [-1,1]) piece(framing,fx+end*1.49,.29,gz,.18,.44,.43);
  for (let i=0;i<8;i++) {
    const x = fx-1.4+i*.4;
    piece(steel,x,.68,gz,.055,.27,.055,"cylinder",Math.PI/2);
    for (const end of [-1,1]) piece(upholstery,x,.68,gz+end*.105,.21,.13,.21,"cylinder",Math.PI/2);
  }

  const [cx,cz,cw] = platform("Cardio", wood);
  for (let i=-1; i<=1; i++) {
    const x = cx+i*Math.min(cw*.27,1.5), z = cz-.2;
    contact(x,z,1.6,2.8);
    piece(framing,x,.115,z,.91,.14,1.96);
    piece(upholstery,x,.202,z,.65,.052,1.7);
    piece(accent,x,.16,z-.92,.89,.24,.23);
    for (const side of [-1,1]) {
      piece(steel,x+side*.37,.68,z-.71,.07,1.17,.09,"box",-.13);
      piece(framing,x+side*.37,1.23,z-.51,.08,.06,.51);
    }
    piece(framing,x,1.33,z-.72,.71,.15,.25,"box",-.38);
    piece(display,x,1.422,z-.685,.45,.026,.16,"box",-.38);
  }

  const [mx,mz,mw] = platform("Machines", framing);
  for (const side of [-1,1]) {
    const x = mx+side*mw*.25;
    contact(x,mz,1.8,2.85);
    for (const n of [-1,1]) piece(steel,x+n*.44,1.1,mz-.56,.075,2.10,.075);
    piece(framing,x,2.14,mz-.56,1,.12,.21);
    piece(framing,x,.25,mz-.56,.60,.34,.36);
    for (let i=0;i<6;i++) piece(upholstery,x,.24+i*.059,mz-.53,.32,.049,.24);
    piece(framing,x,.16,mz+.45,.74,.23,1.07);
    piece(upholstery,x,.48,mz+.48,.47,.11,.46);
    piece(upholstery,x,.80,mz+.23,.39,.60,.08,"box",-.11);
    piece(steel,x,1.45,mz+.12,.04,.88,.04,"cylinder",0,0,Math.PI/2);
    for (const n of [-1,1]) piece(accent,x+n*.42,1.44,mz+.12,.06,.17,.07);
  }

  const [tx,tz,tw,td] = platform("Functional turf", turf);
  for (const direction of [-1,1]) piece(trim,tx+direction*(tw/2-.43),.047,tz,.034,.009,td-.84);
  for (let i=-2; i<=2; i++) piece(trim,tx,.046,tz+i*.62,tw-.88,.009,.033);
  piece(framing,tx-.7,.105,tz+.3,.65,.12,.7);
  for (const x of [tx-.95,tx-.45]) piece(steel,x,.52,tz+.6,.05,.90,.05);
  for (const direction of [-1,1]) piece(accent,tx+direction*.65,.21,tz-.98,.43,.37,.48);

  const [rx,rz] = platform("Reception", wood);
  contact(rx,rz-.52,3.6,1.7);
  contact(rx-1,rz+.83,2.4,1.5);
  piece(wood,rx,.56,rz-.52,2.68,1.04,.65);
  piece(framing,rx,1.11,rz-.52,2.82,.11,.76);
  piece(display,rx+.58,1.35,rz-.55,.46,.32,.047);
  piece(upholstery,rx-1,.29,rz+.83,1.42,.37,.61);
  piece(accent,rx-1,.58,rz+1.06,1.42,.40,.15);
  piece(wood,rx+1.05,.24,rz+.82,.52,.39,.52,"cylinder");
  for (let i=0;i<5;i++) piece(turf,rx+1.05+.12*Math.cos(i*1.26),.57+(i%2)*.12,rz+.82+.12*Math.sin(i*1.26),.34,.48,.24,"sphere",.3,i, .3);

  const [sx,sz,sw] = platform("Mobility", wood);
  for (const i of [-1,0,1]) {
    const x = sx+i*sw*.25;
    piece(accent,x,.047,sz,.69,.014,1.64);
    piece(upholstery,x,.15,sz-.59,.15,.42,.15,"cylinder",0,0,Math.PI/2);
    piece(accent,x,.32,sz-1.23,.44,.44,.44,"sphere");
  }

  const transform = new T.Object3D();
  for (const { shape, material, instances } of batches.values()) {
    const mesh = new T.InstancedMesh(geometries[shape], material, instances.length);
    for (const [index, instance] of instances.entries()) {
      transform.position.copy(instance.position);
      transform.rotation.copy(instance.rotation);
      transform.scale.copy(instance.scale);
      transform.updateMatrix();
      mesh.setMatrixAt(index, transform.matrix);
    }
    mesh.castShadow = material !== wall && material !== turf && material !== wood && material !== lightStrip;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  const sky = new T.HemisphereLight(0xfff1dc,0x798892,2.38);
  const key = new T.DirectionalLight(0xffead1,2.65);
  key.position.set(5,15,8);
  key.castShadow = true;
  key.shadow.mapSize.set(1024,1024);
  key.shadow.camera.left = key.shadow.camera.bottom = -19;
  key.shadow.camera.right = key.shadow.camera.top = 19;
  key.shadow.camera.far = 60;
  key.shadow.normalBias = .035;
  key.shadow.radius = 3;
  const fill = new T.DirectionalLight(0xbbd9e5,1.7);
  fill.position.set(-8,9,1);
  const front = new T.DirectionalLight(0xf4cfb8,.65);
  front.position.set(1,4,15);
  group.add(sky,key,fill,front);
  return group;
}

export function destroyGymScene(group: T.Group) {
  const geometries = new Set<T.BufferGeometry>();
  const materials = new Set<T.Material>();
  group.traverse((child) => {
    if (child instanceof T.DirectionalLight) child.shadow.dispose();
    if (!(child instanceof T.Mesh)) return;
    geometries.add(child.geometry);
    for (const material of Array.isArray(child.material) ? child.material : [child.material]) materials.add(material);
    if (child instanceof T.InstancedMesh) child.dispose();
  });
  geometries.forEach((geometry) => geometry.dispose());
  materials.forEach((material) => {
    if (material instanceof T.MeshStandardMaterial || material instanceof T.MeshBasicMaterial) material.map?.dispose();
    material.dispose();
  });
}
