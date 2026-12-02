// Fase 0: server uji sekali pakai. Tanpa dependency; butuh ffmpeg.
import http from 'node:http';
import { execFile } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { createReadStream, existsSync, mkdirSync, readFileSync, readdirSync, statSync, unlinkSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const run = promisify(execFile);
const here = path.dirname(fileURLToPath(import.meta.url));
const MAX_BYTES = 5 * 1024 * 1024; // jauh di atas 90 detik suara
const TYPES = { m4a: 'audio/mp4', webm: 'audio/webm', ogg: 'audio/ogg' };

export function createServer(dataDir) {
  mkdirSync(dataDir, { recursive: true });
  const tokenFile = path.join(dataDir, 'token');
  if (!existsSync(tokenFile)) writeFileSync(tokenFile, randomBytes(12).toString('hex'), { mode: 0o600 });
  const token = readFileSync(tokenFile, 'utf8').trim();

  const server = http.createServer((req, res) => {
    handle(req, res).catch((err) => {
      console.error(err);
      if (!res.headersSent) send(res, 500, { error: 'Kesalahan server' });
      else res.destroy();
    });
  });

  async function handle(req, res) {
    const url = new URL(req.url, 'http://x');
    const [, key, ...rest] = url.pathname.split('/');
    if (key !== token) return send(res, 404, { error: 'Tidak ditemukan' });
    const route = rest.join('/');

    if (req.method === 'GET' && route === '') {
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
      return res.end(readFileSync(path.join(here, 'index.html')));
    }
    if (req.method === 'GET' && route === 'rekaman') {
      const list = readdirSync(dataDir).filter((f) => f.endsWith('.json'))
        .sort().reverse().map((f) => JSON.parse(readFileSync(path.join(dataDir, f), 'utf8')));
      return send(res, 200, list);
    }
    if (req.method === 'POST' && route === 'rekaman') return upload(req, res, url);
    if (req.method === 'GET' && rest[0] === 'file' && rest.length === 2) return serveFile(req, res, rest[1]);
    send(res, 404, { error: 'Tidak ditemukan' });
  }

  async function upload(req, res, url) {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size <= MAX_BYTES) chunks.push(chunk);
    }
    if (size > MAX_BYTES) return send(res, 413, { error: 'Berkas terlalu besar' });
    const body = Buffer.concat(chunks);

    // Jenis ditentukan dari isi berkas, bukan dari header kiriman klien.
    const ext = body.subarray(4, 8).toString() === 'ftyp' ? 'm4a'
      : body.subarray(0, 4).toString('hex') === '1a45dfa3' ? 'webm'
      : body.subarray(0, 4).toString() === 'OggS' ? 'ogg' : null;
    if (!ext) return send(res, 415, { error: 'Bukan rekaman audio yang dikenali' });

    const id = `${Date.now()}-${randomBytes(4).toString('hex')}`;
    const original = `${id}.${ext}`;
    writeFileSync(path.join(dataDir, original), body);

    const meta = {
      id, original, bytes: size,
      label: (url.searchParams.get('label') || '').slice(0, 60),
      mime: String(req.headers['content-type'] || '').slice(0, 80),
      userAgent: String(req.headers['user-agent'] || '').slice(0, 300),
      waktu: new Date().toISOString(),
      codec: null, konversi: null, galat: null,
    };
    const input = path.join(dataDir, original);
    const output = path.join(dataDir, `${id}.aac.m4a`);
    // Demuxer dan protokol dikunci supaya unggahan tidak bisa menyuruh ffmpeg membuka berkas lain.
    const safeInput = ['-protocol_whitelist', 'file', '-f', { m4a: 'mov', webm: 'matroska', ogg: 'ogg' }[ext]];
    try {
      const probe = await run('ffprobe', ['-v', 'error', ...safeInput, '-select_streams', 'a:0',
        '-show_entries', 'stream=codec_name', '-of', 'csv=p=0', input], { timeout: 20000 });
      meta.codec = probe.stdout.trim() || null;
      await run('ffmpeg', ['-v', 'error', '-y', ...safeInput, '-i', input, '-vn', '-ac', '1', '-c:a', 'aac',
        '-b:a', '64k', '-movflags', '+faststart', output], { timeout: 60000 });
      meta.konversi = path.basename(output);
    } catch (err) {
      meta.galat = 'Konversi gagal';
      console.error(err.stderr || err.message);
      if (existsSync(output)) unlinkSync(output);
    }
    writeFileSync(path.join(dataDir, `${id}.json`), JSON.stringify(meta));
    send(res, 201, meta);
  }

  // Safari iOS menolak memutar audio kalau server tidak mendukung Range.
  function serveFile(req, res, name) {
    const match = /^\d+-[0-9a-f]{8}(\.aac)?\.(m4a|webm|ogg)$/.exec(name);
    const file = path.join(dataDir, name);
    if (!match || !existsSync(file)) return send(res, 404, { error: 'Tidak ditemukan' });
    const total = statSync(file).size;
    const headers = { 'content-type': TYPES[match[2]], 'accept-ranges': 'bytes', 'cache-control': 'no-store' };
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (!range || (!range[1] && !range[2])) {
      res.writeHead(200, { ...headers, 'content-length': total });
      return createReadStream(file).pipe(res);
    }
    const start = range[1] ? Number(range[1]) : Math.max(total - Number(range[2]), 0);
    const end = range[1] && range[2] ? Math.min(Number(range[2]), total - 1) : total - 1;
    if (start > end || start >= total) {
      res.writeHead(416, { 'content-range': `bytes */${total}` });
      return res.end();
    }
    res.writeHead(206, { ...headers, 'content-range': `bytes ${start}-${end}/${total}`, 'content-length': end - start + 1 });
    createReadStream(file, { start, end }).pipe(res);
  }

  return { server, token };
}

function send(res, status, data) {
  res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' });
  res.end(JSON.stringify(data));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT || 8787);
  const { server, token } = createServer(path.join(here, '..', '..', 'output', 'fase0'));
  server.listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}/${token}/`));
}
