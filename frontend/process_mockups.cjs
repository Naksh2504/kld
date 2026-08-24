const sharp = require('sharp');
const path = require('path');
const fs = require('fs');

const images = [
  'box_mockup.jpg',
  'pouch_mockup.jpg',
  'bottle_mockup.jpg',
  'can_mockup.jpg',
  'tube_mockup.jpg',
  'cup_mockup.jpg',
  'food_mockup.jpg',
  'water_bottle_mockup.jpg',
  'giftbox_mockup.jpg',
  'paper_bag_mockup.jpg',
  'pizza_mockup.jpg',
  'supplement_mockup.jpg'
];

const imgDir = path.join(__dirname, 'public', 'images');

async function processImage(filename) {
  const inputPath = path.join(imgDir, filename);
  const outputFilename = filename.replace(/\.(jpg|jpeg)$/, '.png');
  const outputPath = path.join(imgDir, outputFilename);

  if (!fs.existsSync(inputPath)) {
    console.log(`Missing ${inputPath}`);
    return;
  }

  const image = sharp(inputPath);
  const { data, info } = await image.raw().ensureAlpha().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;

  // Background sample from border edges
  let bgR = 0, bgG = 0, bgB = 0, samples = 0;
  for (let x = 0; x < width; x += 10) {
    for (let y of [0, height - 1]) {
      const idx = (y * width + x) * channels;
      bgR += data[idx];
      bgG += data[idx + 1];
      bgB += data[idx + 2];
      samples++;
    }
  }
  bgR /= samples;
  bgG /= samples;
  bgB /= samples;

  for (let i = 0; i < data.length; i += channels) {
    const r = data[i];
    const g = data[i + 1];
    const b = data[i + 2];

    const diffR = Math.abs(r - bgR);
    const diffG = Math.abs(g - bgG);
    const diffB = Math.abs(b - bgB);
    const colorDist = Math.sqrt(diffR * diffR + diffG * diffG + diffB * diffB);
    const maxChannelDiff = Math.max(Math.abs(r - g), Math.abs(g - b), Math.abs(r - b));

    if (colorDist < 12 && maxChannelDiff < 8) {
      data[i + 3] = 0;
    } else if (colorDist < 35 && maxChannelDiff < 14) {
      const factor = (colorDist - 12) / (35 - 12);
      data[i + 3] = Math.round(factor * 255);
    } else if (r > 242 && g > 242 && b > 242 && maxChannelDiff < 8) {
      data[i + 3] = 0;
    }
  }

  await sharp(data, {
    raw: {
      width,
      height,
      channels
    }
  })
  .png()
  .toFile(outputPath);

  console.log(`Processed ${filename} -> ${outputFilename}`);
}

async function run() {
  for (const img of images) {
    await processImage(img);
  }
  console.log('Done processing all images!');
}

run();
