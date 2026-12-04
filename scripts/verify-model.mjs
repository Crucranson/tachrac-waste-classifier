import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const tf = require('@tensorflow/tfjs');

const modelDir = path.resolve('public/model');
const demoDir = path.resolve('public/demo');
const metadataPath = path.join(modelDir, 'metadata.json');
const modelJsonPath = path.join(modelDir, 'model.json');

if (!fs.existsSync(metadataPath) || !fs.existsSync(modelJsonPath)) {
  console.error('Thiếu public/model/metadata.json hoặc public/model/model.json');
  process.exit(1);
}

const metadata = JSON.parse(fs.readFileSync(metadataPath, 'utf8'));
const modelJson = JSON.parse(fs.readFileSync(modelJsonPath, 'utf8'));
const imageSize = Number(metadata.imageSize) > 0 ? Number(metadata.imageSize) : 224;

const weightSpecs = [];
const weightChunks = [];
for (const group of modelJson.weightsManifest ?? []) {
  if (Array.isArray(group.weights)) {
    weightSpecs.push(...group.weights);
  }
  for (const relPath of group.paths ?? []) {
    const fullShard = path.join(modelDir, relPath);
    if (!fs.existsSync(fullShard)) {
      console.error(`Thiếu tệp trọng số: ${fullShard}`);
      process.exit(1);
    }
    weightChunks.push(fs.readFileSync(fullShard));
  }
}

const combinedWeights = Buffer.concat(weightChunks);
const weightData = combinedWeights.buffer.slice(
  combinedWeights.byteOffset,
  combinedWeights.byteOffset + combinedWeights.byteLength
);

const model = await tf.loadLayersModel({
  load: async () => ({
    modelTopology: modelJson.modelTopology,
    weightSpecs,
    weightData,
  }),
});

const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'tachrac-verify-'));
try {
  const psScriptPath = path.join(tmpDir, 'extract_rgb.ps1');
  const psScript = `
Add-Type -AssemblyName System.Drawing
$demoDir = '${demoDir.replace(/'/g, "''")}'
$outDir = '${tmpDir.replace(/'/g, "''")}'
$size = ${imageSize}
Get-ChildItem -Path $demoDir -Filter "*.jpg" | Sort-Object Name | ForEach-Object {
  $img = [System.Drawing.Image]::FromFile($_.FullName)
  try {
    $minDim = [Math]::Min($img.Width, $img.Height)
    $cropX = [int](($img.Width - $minDim) / 2)
    $cropY = [int](($img.Height - $minDim) / 2)
    $bmp = New-Object System.Drawing.Bitmap($size, $size, [System.Drawing.Imaging.PixelFormat]::Format24bppRgb)
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.DrawImage($img, (New-Object System.Drawing.Rectangle(0, 0, $size, $size)), (New-Object System.Drawing.Rectangle($cropX, $cropY, $minDim, $minDim)), [System.Drawing.GraphicsUnit]::Pixel)
    $g.Dispose()
    $rgb = New-Object byte[] ($size * $size * 3)
    $idx = 0
    for ($y = 0; $y -lt $size; $y++) {
      for ($x = 0; $x -lt $size; $x++) {
        $px = $bmp.GetPixel($x, $y)
        $rgb[$idx++] = $px.R
        $rgb[$idx++] = $px.G
        $rgb[$idx++] = $px.B
      }
    }
    $bmp.Dispose()
    [System.IO.File]::WriteAllBytes((Join-Path $outDir ($_.BaseName + ".rgb")), $rgb)
  } finally {
    $img.Dispose()
  }
}
`;
  fs.writeFileSync(psScriptPath, psScript, 'utf8');
  execFileSync('powershell', ['-ExecutionPolicy', 'Bypass', '-File', psScriptPath], {
    stdio: 'pipe',
  });

  const prefixExpected = [
    ['pet-bottle', 'Nhựa tái chế'],
    ['cardboard-box', 'Giấy & Carton'],
    ['glass-jar', 'Thủy tinh'],
    ['aluminum-can', 'Kim loại / Vỏ lon'],
    ['organic-fruit', 'Rác hữu cơ'],
    ['used-battery', 'Pin'],
    ['background-object', 'Nền / Vật lạ'],
  ];

  const rgbFiles = fs
    .readdirSync(tmpDir)
    .filter((f) => f.endsWith('.rgb'))
    .sort();

  let passCount = 0;
  console.log(`Model: ${metadata.modelName || 'TachRac'} (${imageSize}x${imageSize})`);
  console.log(`Weights: ${(combinedWeights.length / (1024 * 1024)).toFixed(2)} MB (${weightChunks.length} shard)\n`);

  for (const file of rgbFiles) {
    const base = path.parse(file).name;
    const expected = prefixExpected.find(([p]) => base.startsWith(p))?.[1];
    const raw = fs.readFileSync(path.join(tmpDir, file));
    const floatData = new Float32Array(imageSize * imageSize * 3);
    for (let i = 0; i < raw.length; i += 1) {
      floatData[i] = raw[i] / 127.5 - 1.0;
    }

    const input = tf.tensor4d(floatData, [1, imageSize, imageSize, 3]);
    const output = model.predict(input);
    const probs = Array.from(await output.data());
    input.dispose();
    output.dispose();

    const ranked = (metadata.labels ?? [])
      .map((label, idx) => ({ label, prob: probs[idx] ?? 0 }))
      .sort((a, b) => b.prob - a.prob);

    const ok = ranked[0]?.label === expected && ranked[0].prob >= 0.6;
    if (ok) passCount += 1;

    console.log(
      `${ok ? 'PASS' : 'FAIL'} | ${base}.jpg (expected: ${expected}) -> #1 ${ranked[0].label} (${(
        ranked[0].prob * 100
      ).toFixed(1)}%), #2 ${ranked[1].label} (${(ranked[1].prob * 100).toFixed(1)}%)`
    );
  }

  console.log(`\nKết quả: ${passCount}/${rgbFiles.length} ảnh mẫu đạt chuẩn (>= 60%).`);
  if (passCount < rgbFiles.length) {
    process.exitCode = 1;
  }
} finally {
  model.dispose();
  fs.rmSync(tmpDir, { recursive: true, force: true });
}
