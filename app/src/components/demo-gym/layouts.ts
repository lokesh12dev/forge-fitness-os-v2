export const zoneNames = ["Free weights", "Cardio", "Machines", "Functional turf", "Reception", "Mobility"] as const;
export type Zone = typeof zoneNames[number];

type Theme = {
  width: number;
  depth: number;
  accent: number;
  wall: number;
  floor: number;
  turf: number;
  wood: number;
  label: string;
  order: readonly [number, number, number, number, number, number];
};
export const layouts = {
  "perungudi-strength-lab": { width: 20, depth: 14, accent: 0xe47042, wall: 0x44433d, floor: 0x292b2a, turf: 0x506349, wood: 0x9a6949, label: "PERUNGUDI / STRENGTH LAB", order: [0,1,2,3,4,5] },
  "thoraipakkam-athletic-club": { width: 22, depth: 15, accent: 0xc99252, wall: 0xd6d1b9, floor: 0x514c43, turf: 0x647760, wood: 0xb87d59, label: "THORAIPAKKAM / ATHLETIC CLUB", order: [3,2,1,5,4,0] },
  "sholinganallur-barbell-turf": { width: 23, depth: 13, accent: 0xacc26d, wall: 0x333738, floor: 0x343a38, turf: 0x738449, wood: 0x917056, label: "SHOLINGANALLUR / BARBELL & TURF", order: [4,3,0,2,5,1] },
  "navalur-performance-house": { width: 21, depth: 16, accent: 0xe5b15e, wall: 0x595d60, floor: 0x3d4249, turf: 0x597477, wood: 0xa48159, label: "NAVALUR / PERFORMANCE HOUSE", order: [2,0,1,4,3,5] },
  "thiruvanmiyur-coastal-gym": { width: 20, depth: 16, accent: 0x8fbcc0, wall: 0xe0dfd1, floor: 0x777d74, turf: 0x658377, wood: 0xc0a07a, label: "THIRUVANMIYUR / COASTAL GYM", order: [1,5,4,3,0,2] },
  "palavakkam-functional-studio": { width: 18, depth: 14, accent: 0xd9946b, wall: 0xab8f79, floor: 0x564b46, turf: 0x776852, wood: 0xb4805d, label: "PALAVAKKAM / FUNCTIONAL STUDIO", order: [5,1,3,2,0,4] },
  "neelankarai-strength-conditioning": { width: 24, depth: 15, accent: 0x88adae, wall: 0x425552, floor: 0x2d3938, turf: 0x537366, wood: 0xa78a65, label: "NEELANKARAI / STRENGTH & CONDITIONING", order: [3,0,2,1,4,5] },
  "injambakkam-wellness-arena": { width: 21, depth: 17, accent: 0xc6b375, wall: 0x88877b, floor: 0x66645a, turf: 0x7b8061, wood: 0xb09974, label: "INJAMBAKKAM / WELLNESS ARENA", order: [5,2,0,1,3,4] },
} satisfies Record<string, Theme>;

export type DemoGymId = keyof typeof layouts;
export function isDemoGymId(id: string): id is DemoGymId {
  return Object.hasOwn(layouts, id);
}

export function zoneCenter(id: DemoGymId, zone: Zone): [number, number] {
  const { order, width, depth } = layouts[id];
  const position = order.indexOf(zoneNames.indexOf(zone));
  return [((position % 3) - 1) * width / 3, position < 3 ? -depth / 4 : depth / 4];
}
