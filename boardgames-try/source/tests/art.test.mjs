// Every character and opening picture named in the themes exists, and nothing still points at the old drawings.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const { THEMES } = await import('../../js/themes.js'), { SCENES } = await import('../../js/scenes.js');
const at = (p) => new URL('../../' + p, import.meta.url);
test('each character has a picture, a face to crop and a role', () => {
  for (const [k, t] of Object.entries(THEMES)) {
    for (const [id, p] of Object.entries(t.who)) {
      const b = fs.readFileSync(at(p.img)); assert.equal(b.toString('latin1', 8, 12), 'WEBP', id); assert.ok(b.length < 150e3, id + ' ' + b.length);
      const [x, y, w, h] = p.face.split(' ').map(Number); assert.ok(x >= 0 && y >= 0 && w === h && x + w <= 400 && y + h <= 460, id);
    }
    for (const id of [...Object.values(t.levels), ...t.ai, ...t.me]) assert.ok(t.who[id], k + ' ' + id);
    assert.ok(fs.existsSync(at(SCENES[k]().match(/href="([^"]+)"/)[1])), k);
  }
});
