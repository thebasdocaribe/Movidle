/**
 * Recomprime clipes pesados de web/public/clips para 720p (H.264 CRF 23, áudio AAC 96k).
 * Só mexe em clipes com bitrate > 2.5 Mbps (os de domínio público já são leves).
 *
 * Uso:
 *   node scripts/compress-clips.mjs              # todos os clipes pesados
 *   node scripts/compress-clips.mjs jumanji.mp4  # só um
 *   node scripts/compress-clips.mjs --dry-run    # só lista
 */
import { spawnSync } from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const CLIPS = path.join(__dirname, '..', 'web', 'public', 'clips')
const MAX_HEIGHT = 720
const MAX_BITRATE = 2_500_000

const args = process.argv.slice(2)
const dryRun = args.includes('--dry-run')
const only = args.filter((a) => !a.startsWith('--'))

function probe(file) {
  const r = spawnSync('ffprobe', [
    '-v', 'error', '-select_streams', 'v:0',
    '-show_entries', 'stream=height:format=bit_rate',
    '-of', 'json', file,
  ], { encoding: 'utf8' })
  const j = JSON.parse(r.stdout || '{}')
  return {
    height: Number(j.streams?.[0]?.height || 0),
    bitrate: Number(j.format?.bit_rate || 0),
  }
}

function hasAudio(file) {
  const r = spawnSync('ffprobe', [
    '-v', 'error', '-select_streams', 'a', '-show_entries', 'stream=index',
    '-of', 'csv=p=0', file,
  ], { encoding: 'utf8' })
  return Boolean(r.stdout.trim())
}

const files = (only.length ? only : fs.readdirSync(CLIPS))
  .filter((f) => f.endsWith('.mp4'))

let before = 0
let after = 0
for (const name of files) {
  const file = path.join(CLIPS, name)
  const { height, bitrate } = probe(file)
  if (bitrate <= MAX_BITRATE) continue
  const size = fs.statSync(file).size
  if (dryRun) {
    console.log(`${name}: ${height}p, ${(bitrate / 1e6).toFixed(1)} Mbps, ${(size / 1048576).toFixed(1)} MB`)
    continue
  }
  const tmp = `${file}.tmp.mp4`
  const audio = hasAudio(file) ? ['-c:a', 'aac', '-b:a', '96k'] : ['-an']
  const r = spawnSync('ffmpeg', [
    '-v', 'error', '-y', '-i', file,
    '-vf', `scale=-2:'min(${MAX_HEIGHT},ih)'`,
    '-c:v', 'libx264', '-preset', 'slow', '-crf', '23', '-pix_fmt', 'yuv420p',
    ...audio, '-movflags', '+faststart', tmp,
  ], { stdio: 'inherit' })
  if (r.status !== 0) {
    fs.rmSync(tmp, { force: true })
    console.error(`✗ ${name}: ffmpeg falhou`)
    continue
  }
  const newSize = fs.statSync(tmp).size
  try {
    fs.renameSync(tmp, file)
  } catch {
    // Windows: arquivo aberto em player/antivírus — tenta sobrescrever por cópia
    try {
      fs.copyFileSync(tmp, file)
      fs.rmSync(tmp, { force: true })
    } catch (err) {
      fs.rmSync(tmp, { force: true })
      console.error(`✗ ${name}: arquivo em uso (${err.code}) — feche o player e rode de novo`)
      continue
    }
  }
  before += size
  after += newSize
  console.log(`✓ ${name}: ${(size / 1048576).toFixed(1)} MB → ${(newSize / 1048576).toFixed(2)} MB`)
}
if (!dryRun && before) {
  console.log(`Total: ${(before / 1048576).toFixed(0)} MB → ${(after / 1048576).toFixed(1)} MB`)
}
