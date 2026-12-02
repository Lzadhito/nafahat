// vitest — simulasi berjalan utuh dan ukuran keberhasilan masuk akal.
import assert from 'node:assert/strict';
import { test } from 'vitest';
import { simulasi } from './simulasi.js';

test('simulasi 2 minggu: semua ukuran terhitung dan dalam rentang', async () => {
  const r = await simulasi();
  for (const k of ['setorPerHariMinggu1', 'setorPerHariMinggu2', 'gabunganLengkap']) assert.ok(r[k] > 0 && r[k] <= 100, k);
  assert.ok(r.rataSesiMenit > 0 && r.koreksiPerHari > 0);
});
