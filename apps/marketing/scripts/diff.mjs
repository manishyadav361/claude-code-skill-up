import pixelmatch from "pixelmatch";
import { PNG } from "pngjs";

/** Compares two PNG files. A difference in size counts as differing pixels. */
export function diff(expected, actual) {
  const a = PNG.sync.read(expected);
  const b = PNG.sync.read(actual);
  const width = Math.max(a.width, b.width);
  const height = Math.max(a.height, b.height);
  // Missing areas are filled with two different colours, so they never match.
  const pad = (image, colour) => {
    const out = new PNG({ width, height });
    out.data.fill(Buffer.from(colour));
    PNG.bitblt(image, out, 0, 0, image.width, image.height, 0, 0);
    return out;
  };
  const picture = new PNG({ width, height });
  const count = pixelmatch(
    pad(a, [255, 0, 255, 255]).data,
    pad(b, [0, 255, 0, 255]).data,
    picture.data,
    width,
    height,
    { threshold: 0.1 },
  );
  return {
    ratio: count / (width * height),
    expectedSize: `${a.width}x${a.height}`,
    actualSize: `${b.width}x${b.height}`,
    picture: PNG.sync.write(picture),
  };
}
