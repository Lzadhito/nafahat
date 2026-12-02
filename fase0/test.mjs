// node fase0/test.mjs
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { createServer } from './server.mjs';

const dir = mkdtempSync(path.join(tmpdir(), 'fase0-'));
const { server, token } = createServer(path.join(dir, 'data'));
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const root = `http://127.0.0.1:${server.address().port}`;
const base = `${root}/${token}`;
const post = (body) => fetch(`${base}/rekaman?label=uji`, { method: 'POST', body });

try {
  assert.equal((await fetch(`${root}/salah/rekaman`)).status, 404);
  assert.equal((await fetch(`${base}/`)).status, 200);
  assert.equal((await post('bukan audio')).status, 415);
  assert.equal((await post(Buffer.alloc(6 * 1024 * 1024))).status, 413);

  for (const [name, codec] of [['a.m4a', 'aac'], ['b.webm', 'libopus']]) {
    const file = path.join(dir, name);
    execFileSync('ffmpeg', ['-v', 'error', '-f', 'lavfi', '-i', 'sine=duration=1', '-c:a', codec, file]);
    const res = await post(readFileSync(file));
    assert.equal(res.status, 201);
    const meta = await res.json();
    assert.ok(meta.konversi, `konversi ${name}`);

    const part = await fetch(`${base}/file/${meta.konversi}`, { headers: { range: 'bytes=0-1' } });
    assert.equal(part.status, 206);
    assert.equal((await part.arrayBuffer()).byteLength, 2);
    assert.match(part.headers.get('content-range'), /^bytes 0-1\/\d+$/);
    assert.equal((await fetch(`${base}/file/${meta.original}`)).status, 200);
  }
  assert.equal((await (await fetch(`${base}/rekaman`)).json()).length, 2);
  assert.equal((await fetch(`${base}/file/token`)).status, 404);
  console.log('LULUS');
} finally {
  server.close();
  rmSync(dir, { recursive: true, force: true });
}
