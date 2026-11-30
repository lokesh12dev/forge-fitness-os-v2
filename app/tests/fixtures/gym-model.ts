// Original low-poly studio for exercising the tour workflow in disposable databases.
export function gymModel() {
  const points = [
    [-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5],
    [-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5],
  ];
  const faces = [
    0, 2, 1, 0, 3, 2, 4, 5, 6, 4, 6, 7, 0, 4, 7, 0, 7, 3,
    1, 2, 6, 1, 6, 5, 0, 1, 5, 0, 5, 4, 3, 7, 6, 3, 6, 2,
  ];
  const positions = Buffer.alloc(points.length * 12);
  const indices = Buffer.alloc(faces.length * 2);
  points.flat().forEach((value, index) => positions.writeFloatLE(value, index * 4));
  faces.forEach((value, index) => indices.writeUInt16LE(value, index * 2));
  const geometry = Buffer.concat([positions, indices]);

  const room = [
    { mesh: 0, translation: [0, -0.12, 0], scale: [8, 0.24, 6] },
    { mesh: 1, translation: [0, 1.4, -2.9], scale: [8, 2.8, 0.2] },
    { mesh: 1, translation: [-3.9, 1.4, 0], scale: [0.2, 2.8, 6] },
    { mesh: 2, translation: [1, 0.05, 1.1], scale: [3, 0.1, 1.5] },
    { mesh: 0, translation: [1, 0.56, 1.1], scale: [1.9, 0.2, 0.55] },
    { mesh: 0, translation: [0.4, 0.23, 1.1], scale: [0.22, 0.46, 0.33] },
    { mesh: 0, translation: [1.56, 0.23, 1.1], scale: [0.22, 0.46, 0.33] },
    { mesh: 2, translation: [-1.8, 0.06, -0.7], scale: [2.2, 0.12, 2.2] },
    { mesh: 0, translation: [-2.55, 1.1, -1.05], scale: [0.12, 2.2, 0.12] },
    { mesh: 0, translation: [-1.05, 1.1, -1.05], scale: [0.12, 2.2, 0.12] },
    { mesh: 0, translation: [-1.8, 2.16, -1.05], scale: [1.62, 0.12, 0.12] },
    { mesh: 1, translation: [-1.8, 1.2, -0.9], scale: [2.1, 0.07, 0.07] },
    { mesh: 2, translation: [-2.7, 1.2, -0.9], scale: [0.12, 0.39, 0.39] },
    { mesh: 2, translation: [-0.9, 1.2, -0.9], scale: [0.12, 0.39, 0.39] },
  ];

  const json = JSON.stringify({
    asset: { version: "2.0" },
    extensionsUsed: ["KHR_materials_unlit"],
    scene: 0, scenes: [{ nodes: room.map((_, index) => index) }], nodes: room,
    buffers: [{ byteLength: geometry.length }],
    bufferViews: [
      { buffer: 0, byteLength: positions.length, target: 34962 },
      { buffer: 0, byteOffset: positions.length, byteLength: indices.length, target: 34963 },
    ],
    accessors: [
      { bufferView: 0, componentType: 5126, count: points.length, type: "VEC3", min: [-0.5, -0.5, -0.5], max: [0.5, 0.5, 0.5] },
      { bufferView: 1, componentType: 5123, count: faces.length, type: "SCALAR" },
    ],
    materials: [[0.14, 0.17, 0.22, 1], [0.55, 0.65, 0.72, 1], [0.82, 0.19, 0.06, 1]].map((baseColorFactor) => ({
      pbrMetallicRoughness: { baseColorFactor }, extensions: { KHR_materials_unlit: {} },
    })),
    meshes: [0, 1, 2].map((material) => ({ primitives: [{ attributes: { POSITION: 0 }, indices: 1, material }] })),
  });
  const payload = Buffer.from(json.padEnd(Math.ceil(Buffer.byteLength(json) / 4) * 4, " "));
  const header = Buffer.alloc(20);
  header.write("glTF");
  header.writeUInt32LE(2, 4);
  header.writeUInt32LE(28 + payload.length + geometry.length, 8);
  header.writeUInt32LE(payload.length, 12);
  header.write("JSON", 16);
  const binaryHeader = Buffer.alloc(8);
  binaryHeader.writeUInt32LE(geometry.length, 0);
  binaryHeader.writeUInt32LE(0x004e4942, 4);
  return Buffer.concat([header, payload, binaryHeader, geometry]);
}
