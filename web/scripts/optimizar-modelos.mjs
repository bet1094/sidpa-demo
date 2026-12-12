// Reduce los modelos 3D generados con Higgsfield (docs/media_fuente/modelos) para la web: texturas WebP de 1024 px.
import { NodeIO } from "@gltf-transform/core";
import { ALL_EXTENSIONS } from "@gltf-transform/extensions";
import { dedup, prune, quantize, textureCompress, weld } from "@gltf-transform/functions";
import sharp from "sharp";
import { mkdirSync } from "node:fs";

const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
mkdirSync("public/modelos", { recursive: true });
for (const n of ["estacion", "brazo"]) {
  const doc = await io.read(`../docs/media_fuente/modelos/${n}.glb`);
  await doc.transform(dedup(), weld(), prune(), quantize(), textureCompress({ encoder: sharp, targetFormat: "webp", resize: [1024, 1024], quality: 82 }));
  await io.write(`public/modelos/${n}.glb`, doc);
}
