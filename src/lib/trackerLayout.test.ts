/// <reference types="node" />
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { seatLayout } from './trackerLayout.ts';

const W = 400;
const H = 800;

for (const n of [2, 3, 4]) {
  test(`${n} players: seats tile the whole screen without overlapping`, () => {
    const seats = seatLayout(n, W, H);
    assert.equal(seats.length, n);
    const area = seats.reduce((s, x) => s + x.width * x.height, 0);
    assert.equal(area, W * H);
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = seats[i], b = seats[j];
      const overlap = a.left < b.left + b.width && b.left < a.left + a.width && a.top < b.top + b.height && b.top < a.top + a.height;
      assert.equal(overlap, false, `seats ${i} and ${j} overlap`);
    }
  });
}

test('sideways seats swap their reading size', () => {
  const [bl] = seatLayout(4, W, H);
  assert.equal(bl.rotate, 90);
  assert.deepEqual([bl.innerWidth, bl.innerHeight], [H / 2, W / 2]);
});

test('seats go clockwise: west side upwards, north, then east side downwards', () => {
  const s = seatLayout(4, W, H);
  assert.ok(s[0].top > s[1].top && s[0].left === s[1].left); // up the west side
  assert.ok(s[2].left > s[1].left && s[2].top === s[1].top); // across the north
  assert.ok(s[3].top > s[2].top && s[3].left === s[2].left); // down the east side
});

test('2 players keep the classic layout: bottom upright, top upside down', () => {
  const [p0, p1] = seatLayout(2, W, H);
  assert.equal(p0.rotate, 0);
  assert.equal(p1.rotate, 180);
  assert.ok(p0.top > p1.top);
});
