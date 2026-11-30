import { mkdir, writeFile } from "node:fs/promises";
import sharp from "sharp";

const destination = new URL("../public/directory-art/", import.meta.url);
await mkdir(destination, { recursive: true });

const scenes = [
  ["gym", "#e4ded0", "#292b29", "#b85b39", "strength"],
  ["studio", "#dbded4", "#313d37", "#ba6946", "studio"],
  ["womens_only", "#e7d9d5", "#3c302f", "#a86157", "studio"],
  ["coached_outdoor", "#e0dbc7", "#32443d", "#d7a16b", "turf"],
  ["coached_group", "#d4dbde", "#293839", "#b96c4d", "group"],
  ["equipment_store", "#e5dbcb", "#353030", "#b4734b", "showroom"],
  ["historical", "#ddd8c9", "#494239", "#987653", "historic"],
];

function illustration([type, paper, ink, accent, scene]) {
  const project = ([x, z, height = 0]) => [452 + 34 * (x - z), 421 + 16 * (x + z - 10) - 36 * height];
  const points = (list) => list.map((p) => project(p).join(",")).join(" ");
  const poly = (p, color, extra = "") => `<polygon points="${points(p)}" fill="${color}" ${extra}/>`;
  const ground = (x, z, w, d, color, extra) => poly([[x,z],[x+w,z],[x+w,z+d],[x,z+d]], color, extra);
  const line = (a, b, color, width = 2, extra = "") => {
    const [x1,y1] = project(a);
    const [x2,y2] = project(b);
    return `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="${color}" stroke-width="${width}" stroke-linecap="round" ${extra}/>`;
  };
  const slab = (x,z,w,d,h,color,base = 0) => {
    const a=[x,z,h+base], b=[x+w,z,h+base], c=[x+w,z+d,h+base], e=[x,z+d,h+base];
    return poly([e,c,[x+w,z+d,base],[x,z+d,base]],color)
      + poly([b,c,[x+w,z+d,base],[x+w,z,base]],color)
      + poly([e,c,[x+w,z+d,base],[x,z+d,base]],"#100e0d",'opacity=".17"')
      + poly([b,c,[x+w,z+d,base],[x+w,z,base]],"#100e0d",'opacity=".28"')
      + poly([a,b,c,e],color);
  };
  const floor = scene === "turf" ? "#6d805e" : scene === "historic" ? "#9d8b70" : "#968d7d";
  let body = ground(-.3,-.3,10.6,10.6,ink,'opacity=".19" filter="url(#shadow)" transform="translate(0 12)"');
  body += slab(0,0,10,10,.28,ink,-.28) + ground(0,0,10,10,floor);
  for (let index=1; index < 10; index++) {
    body += line([index,0],[index,10],paper,.6,'opacity=".30"');
    body += line([0,index],[10,index],paper,.6,'opacity=".30"');
  }
  if (scene === "turf") {
    body += ground(1,1,7.9,8,"#536e4d");
    for (let i=2;i<=8;i+=2) body+=line([1.3,i],[8.7,i],paper,1.5,'opacity=".60"');
    for (const x of [1.8, 3.8, 5.8, 7.8]) body+=slab(x,7.4,.65,.95,.32,accent);
    for (const x of [1,8.9]) body+=line([x,1],[x,9],paper,2);
  } else {
    body += poly([[0,0,0],[10,0,0],[10,0,3],[0,0,3]],ink);
    body += poly([[0,0,0],[0,10,0],[0,10,3],[0,0,3]],paper,'stroke="'+ink+'" stroke-width="1"');
    for (let x=1; x < 9; x+=2) {
      body += poly([[x,0,1],[x+1.65,0,1],[x+1.65,0,2.45],[x,0,2.45]],scene === "historic" ? "#8f7e68" : "#74908c");
      body += line([x+.2,0,1.18],[x+1.45,0,2.22],paper,1,'opacity=".49"');
    }
    for (const z of [1,3,5,7,9]) body+=line([0,z,0],[0,z,3],ink,1,'opacity=".25"');
    body += line([0,10,3],[0,0,3],paper,4) + line([0,0,3],[10,0,3],accent,4);
    if (scene === "historic") {
      body += slab(1.1,1.9,6,.32,.63,accent) + slab(.6,3.2,.36,4.4,1.1,ink);
      for (const x of [1,3.3,5.6,7.9]) body+=slab(x,4.9,1.19,2.9,.13,"#807359");
    } else if (scene === "studio" || scene === "group") {
      for (const x of [2,4.3,6.6]) for (const z of [2.3,5,7.5]) {
        body += ground(x,z,1.25,1.86, scene === "group" ? ink : accent);
        body += slab(x+.1,z+.05,.4,.26,.15,paper);
        body += line([x+.18,z+.3,.12],[x+.6,z+.3,.12],paper,1);
      }
    } else {
      for (const x of [2.3,5.3,8.3]) {
        body += slab(x-.53,3.4,1.25,1.65,.11,accent) + slab(x-.5,4.15,1.2,.43,.12,ink,.55);
        for (const z of [2.25,3.75]) body+=line([x-.45,z],[x-.45,z,2.1],ink,4)+line([x+.65,z],[x+.65,z,2.1],ink,4);
        body+=line([x-.45,3.75,2.1],[x+.65,3.75,2.1],ink,4)+line([x-.65,3.75,1.35],[x+.85,3.75,1.35],paper,3);
      }
      for (let x=1.3; x<9; x+=1.65) {
        body+=slab(x,7.1,.76,1.62,.12,ink)+slab(x,7.1,.76,.34,.75,accent);
        body+=line([x,7.35,.73],[x+.76,7.35,.73],paper,1.3);
      }
    }
  }

  const edge = line([0,10],[10,10],paper,1.5,'opacity=".55"')+line([10,10],[10,0],paper,1.5,'opacity=".55"');
  const dust = `<pattern id="draft" patternUnits="userSpaceOnUse" width="20" height="20"><circle cx="2" cy="2" r="1" fill="${ink}" opacity=".11"/></pattern>`;
  const drawing = `<rect x="33" y="33" width="834" height="534" rx="13" fill="none" stroke="${ink}" opacity=".20"/><rect x="49" y="49" width="802" height="502" fill="url(#draft)"/><path d="M63 105V63H105M795 63h42v42M63 495v42h42m690 0h42v-42" stroke="${ink}" stroke-width="1" fill="none" opacity=".5"/><circle cx="103" cy="493" r="17" stroke="${ink}" opacity=".4" fill="none"/><path d="M103 470v46m-23-23h46m665-30h24m-24 11h24m-24 11h24" stroke="${ink}" opacity=".38"/>`;
  const bounds = '<linearGradient id="wash" x2="1" y2="1"><stop stop-color="#ffffff" stop-opacity=".75"/><stop offset="1" stop-color="#ffffff" stop-opacity="0"/></linearGradient>';
  return [type,`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 600" width="900" height="600"><defs>${dust}${bounds}<filter id="shadow"><feGaussianBlur stdDeviation="15"/></filter></defs><rect width="900" height="600" fill="${paper}"/><rect width="900" height="600" fill="url(#wash)" opacity=".48"/>${drawing}<g transform="translate(0 -54)">${body}${edge}</g></svg>`];
}

const manifest = {};
for (const spec of scenes) {
  const [type, svg] = illustration(spec);
  const image = sharp(Buffer.from(svg));
  for (const width of [360, 900]) {
    await image.clone().resize(width).webp({ quality: 86 }).toFile(new URL(`${type}-${width}.webp`, destination).pathname.replaceAll("%20"," "));
  }
  const tiny = await image.clone().resize(24).webp({ quality: 66 }).toBuffer();
  manifest[type] = `data:image/webp;base64,${tiny.toString("base64")}`;
}
await writeFile(new URL("../src/lib/directory-art.json", import.meta.url), JSON.stringify(manifest, null, 2) + "\n");
