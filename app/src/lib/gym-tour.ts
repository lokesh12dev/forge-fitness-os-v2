import { z } from "zod";

export const MAX_TOUR_BYTES = 700 * 1024;

const model = z.object({
  asset: z.object({ version: z.literal("2.0") }),
  buffers: z.array(z.object({ byteLength: z.number().int().positive().max(MAX_TOUR_BYTES), uri: z.undefined().optional() })).length(1),
  accessors: z.array(z.object({ count: z.number().int().positive().max(90_000), sparse: z.undefined().optional() })).max(200).optional(),
  nodes: z.array(z.object({ children: z.array(z.number().int().nonnegative()).max(128).optional() })).max(128).optional(),
  meshes: z.array(z.object({ primitives: z.array(z.unknown()).max(30) })).min(1).max(80),
  images: z.array(z.never()).max(0).optional(),
  extensionsRequired: z.array(z.never()).max(0).optional(),
  extensionsUsed: z.array(z.literal("KHR_materials_unlit")).optional(),
});

export function validGymTour(bytes: Buffer): boolean {
  if (bytes.length < 28 || bytes.length > MAX_TOUR_BYTES) return false;
  if (bytes.toString("ascii", 0, 4) !== "glTF" || bytes.readUInt32LE(4) !== 2 || bytes.readUInt32LE(8) !== bytes.length) return false;
  const jsonLength = bytes.readUInt32LE(12);
  const binHeader = 20 + jsonLength;
  if (binHeader + 8 > bytes.length || bytes.toString("ascii", 16, 20) !== "JSON") return false;
  if (bytes.readUInt32LE(binHeader + 4) !== 0x004e4942 || bytes.readUInt32LE(binHeader) !== bytes.length - binHeader - 8) return false;
  try {
    const result = model.safeParse(JSON.parse(bytes.toString("utf8", 20, binHeader)));
    if (!result.success || result.data.buffers[0].byteLength > bytes.length - binHeader - 8) return false;
    // A scene graph must be an acyclic tree. Reject links to unknown nodes.
    const nodes = result.data.nodes ?? [];
    const parents = new Set<number>();
    for (const node of nodes) {
      for (const child of node.children ?? []) {
        if (child >= nodes.length || parents.has(child)) return false;
        parents.add(child);
      }
    }
    const visited = new Set<number>();
    const visit = (id: number) => {
      visited.add(id);
      for (const child of nodes[id].children ?? []) visit(child);
    };
    for (let id = 0; id < nodes.length; id++) {
      if (!parents.has(id)) visit(id);
    }
    return visited.size === nodes.length;
  } catch {
    return false;
  }
}
