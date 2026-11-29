
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MODEL_SIZE, normalizedPixels, RGB_CHANNELS } from '../src/features/cases/imageStages.js';

test('browser preparation uses the model input size and evaluation channel statistics', () => {
  assert.equal(MODEL_SIZE, 224);
  assert.deepEqual(RGB_CHANNELS.map(({ mean, deviation }) => [mean, deviation]), [
    [0.485, 0.229],
    [0.456, 0.224],
    [0.406, 0.225],
  ]);
});

test('normalized RGB pixels match their channel ranges and produce an opaque display image', () => {
  const rgba = Uint8ClampedArray.of(0, 128, 255, 0, 255, 0, 0, 255);
  const { display, ranges } = normalizedPixels(rgba);

  RGB_CHANNELS.forEach(({ mean, deviation }, index) => {
    const values = [(rgba[index] / 255 - mean) / deviation, (rgba[4 + index] / 255 - mean) / deviation];
    assert.deepEqual(ranges[index], { min: Math.min(...values), max: Math.max(...values) });
    assert.equal(display[index], Uint8ClampedArray.of((values[0] + 3) * (255 / 6))[0]);
    assert.equal(display[4 + index], Uint8ClampedArray.of((values[1] + 3) * (255 / 6))[0]);
  });
  assert.equal(display[3], 255);
  assert.equal(display[7], 255);
  assert.equal(rgba[3], 0);
});
