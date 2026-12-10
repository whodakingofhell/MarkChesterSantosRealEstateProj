// Records each tour line with Kokoro (Apache-2.0, runs locally on CPU).
// Usage: node voice.mjs <layouts.json> <public/tour> [voice]
import { KokoroTTS } from 'kokoro-js';
import fs from 'fs';
import { execFileSync } from 'child_process';
const [,, layoutsPath, outRoot, voice = 'bm_george'] = process.argv;
const data = JSON.parse(fs.readFileSync(layoutsPath, 'utf8'));
const tts = await KokoroTTS.from_pretrained('onnx-community/Kokoro-82M-v1.0-ONNX', { dtype: 'fp32', device: 'cpu' });
// speak numbers and abbreviations the way a person would read them
const say = (t) => t
  .replace(/\bBGC\b/g, 'B G C').replace(/\bSLEX\b/g, 'slex').replace(/\bAC\b/g, 'A C')
  .replace(/(\d+)-Bedroom/g, '$1 bedroom').replace(/\s+/g, ' ').trim();
for (const [key, v] of Object.entries(data)) {
  const dir = `${outRoot}/${v.id}`; fs.mkdirSync(dir, { recursive: true });
  for (const [stop, line] of Object.entries(v.narration)) {
    const wav = `${process.env.TMPDIR || '/tmp'}/tour-${key}-${stop}.wav`;
    const audio = await tts.generate(say(line.text), { voice, speed: 0.95 });
    await audio.save(wav);
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', wav, '-af', 'highpass=f=70,equalizer=f=180:t=q:w=1:g=2,loudnorm=I=-18:TP=-1.5', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k', `${dir}/${stop}.mp3`]);
    fs.writeFileSync(`${dir}/${stop}.txt`, line.text);
    console.log(key, stop);
  }
}
