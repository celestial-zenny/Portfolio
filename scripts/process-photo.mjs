// Crops the portrait from the mid-chest up, strips all metadata (EXIF, GPS,
// ICC) and writes an optimised WebP to public/images/kelechi.webp.
//
//   npm run photo                      # uses the first image in photo/
//   npm run photo -- path/to/file.jpg  # or a specific file
//
// Crop box as fractions of the original (tuned for the 3:4 portrait):
//   CROP_LEFT, CROP_TOP, CROP_WIDTH, CROP_HEIGHT env vars override it.

import { readdirSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";
import sharp from "sharp";

const root = resolve(import.meta.dirname, "..");
const out = join(root, "public", "images", "kelechi.webp");

let input = process.argv[2];
if (!input) {
  const dir = join(root, "photo");
  const file = readdirSync(dir).find((f) => /\.(jpe?g|png|webp|heic|heif|tiff?)$/i.test(f));
  if (!file) {
    console.error("No image found in photo/. Put the original there or pass a path.");
    process.exit(1);
  }
  input = join(dir, file);
}

const crop = {
  left: Number(process.env.CROP_LEFT ?? 0.25),
  top: Number(process.env.CROP_TOP ?? 0.24),
  width: Number(process.env.CROP_WIDTH ?? 0.5),
  height: Number(process.env.CROP_HEIGHT ?? 0.4166),
};

// .rotate() applies the EXIF orientation before the metadata is dropped.
const image = sharp(input).rotate();
const { width: w, height: h } = await image.metadata();
// metadata() reports the stored size; swap for 90° orientations.
const { orientation } = await sharp(input).metadata();
const [W, H] = orientation && orientation >= 5 ? [h, w] : [w, h];

const region = {
  left: Math.round(W * crop.left),
  top: Math.round(H * crop.top),
  width: Math.round(W * crop.width),
  height: Math.round(H * crop.height),
};

mkdirSync(join(root, "public", "images"), { recursive: true });

// sharp writes no metadata unless .withMetadata() / .keepMetadata() is called.
const info = await image
  .extract(region)
  .resize(640, 800, { fit: "cover", position: "top" })
  .webp({ quality: 80, effort: 6, smartSubsample: true })
  .toFile(out);

const check = await sharp(out).metadata();
console.log(`wrote ${out} (${info.width}x${info.height}, ${(info.size / 1024).toFixed(1)} KB)`);
console.log(`metadata left: exif=${Boolean(check.exif)} icc=${Boolean(check.icc)} xmp=${Boolean(check.xmp)}`);
