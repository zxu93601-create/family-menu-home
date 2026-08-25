import sharp from "/Users/macbookair2020/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/node_modules/sharp/dist/index.mjs";

const sourceDir = "public/menu/generated-v2";
const outputDir = `${sourceDir}/webp`;

function isCheckerboardPixel(data, offset, channels) {
  const red = data[offset];
  const green = data[offset + 1];
  const blue = data[offset + 2];
  const brightest = Math.max(red, green, blue);
  const darkest = Math.min(red, green, blue);
  return darkest >= 236 && brightest - darkest <= 6 && (channels < 4 || data[offset + 3] > 0);
}

async function createCutout(id) {
  const input = `${sourceDir}/dish-${id}.png`;
  const output = `${outputDir}/dish-${id}.webp`;
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const pixelCount = width * height;
  const background = new Uint8Array(pixelCount);
  const queue = new Uint32Array(pixelCount);
  let head = 0;
  let tail = 0;

  const enqueue = (index) => {
    if (background[index]) return;
    if (!isCheckerboardPixel(data, index * channels, channels)) return;
    background[index] = 1;
    queue[tail++] = index;
  };

  for (let x = 0; x < width; x += 1) {
    enqueue(x);
    enqueue((height - 1) * width + x);
  }
  for (let y = 1; y < height - 1; y += 1) {
    enqueue(y * width);
    enqueue(y * width + width - 1);
  }

  while (head < tail) {
    const index = queue[head++];
    const x = index % width;
    const y = Math.floor(index / width);
    for (let dy = -1; dy <= 1; dy += 1) {
      for (let dx = -1; dx <= 1; dx += 1) {
        if (dx === 0 && dy === 0) continue;
        const nextX = x + dx;
        const nextY = y + dy;
        if (nextX < 0 || nextY < 0 || nextX >= width || nextY >= height) continue;
        enqueue(nextY * width + nextX);
      }
    }
  }

  for (let index = 0; index < pixelCount; index += 1) {
    if (background[index]) data[index * channels + 3] = 0;
  }

  // Keep only the main connected plate/bowl component. This removes any
  // disconnected generation marks that survived the bright-background mask.
  const visited = new Uint8Array(pixelCount);
  let largestComponent = [];
  for (let start = 0; start < pixelCount; start += 1) {
    if (visited[start] || data[start * channels + 3] === 0) continue;
    const component = [];
    head = 0;
    tail = 0;
    visited[start] = 1;
    queue[tail++] = start;
    while (head < tail) {
      const index = queue[head++];
      component.push(index);
      const x = index % width;
      const y = Math.floor(index / width);
      for (let dy = -1; dy <= 1; dy += 1) {
        for (let dx = -1; dx <= 1; dx += 1) {
          if (dx === 0 && dy === 0) continue;
          const nextX = x + dx;
          const nextY = y + dy;
          if (nextX < 0 || nextY < 0 || nextX >= width || nextY >= height) continue;
          const next = nextY * width + nextX;
          if (visited[next] || data[next * channels + 3] === 0) continue;
          visited[next] = 1;
          queue[tail++] = next;
        }
      }
    }
    if (component.length > largestComponent.length) largestComponent = component;
  }

  const keep = new Uint8Array(pixelCount);
  for (const index of largestComponent) keep[index] = 1;
  for (let index = 0; index < pixelCount; index += 1) {
    if (!keep[index]) data[index * channels + 3] = 0;
  }

  await sharp(data, { raw: info })
    .resize(512, 512, { fit: "contain" })
    .webp({ quality: 86, alphaQuality: 100, effort: 5 })
    .toFile(output);

  return { id, removedPixels: tail, totalPixels: pixelCount };
}

const results = [];
for (let id = 1; id <= 90; id += 1) results.push(await createCutout(id));

const suspicious = results.filter(({ removedPixels, totalPixels }) => removedPixels / totalPixels < 0.05);
console.log(JSON.stringify({ processed: results.length, suspicious }, null, 2));
