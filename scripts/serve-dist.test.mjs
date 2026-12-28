import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { serveDist } from './serve-dist.mjs';

test('local checks serve only built files, even for broken URLs and symlinks', (t) => {
  const folder = mkdtempSync(join(tmpdir(), 'serve-dist-'));
  t.after(() => rmSync(folder, { recursive: true, force: true }));
  const root = join(folder, 'dist');
  mkdirSync(join(root, 'de'), { recursive: true });
  writeFileSync(join(root, 'de/index.html'), 'home');
  writeFileSync(join(root, '404.html'), 'missing');
  writeFileSync(join(folder, 'outside.txt'), 'outside');
  symlinkSync(join(folder, 'outside.txt'), join(root, 'link'));

  const serve = serveDist(root);
  function request(url) {
    const res = { statusCode: 200, setHeader() {}, end(body) { this.body = String(body ?? ''); } };
    serve({ url }, res);
    return [res.statusCode, res.body];
  }
  assert.deepEqual(request('/%'), [400, '']);
  assert.deepEqual(request('/link'), [404, 'missing']);
  assert.deepEqual(request('/absent'), [404, 'missing']);
  assert.deepEqual(request('/de/?q=1'), [200, 'home']);
});
