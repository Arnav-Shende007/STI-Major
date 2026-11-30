
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readEventStream } from '../src/lib/readEventStream.js';

test('fragmented UTF-8 and a final unterminated record are decoded', async () => {
  const bytes = new TextEncoder().encode('{"type":"stage","text":"×"}\n\n{"type":"result"}');
  const body = new ReadableStream({
    start(controller) {
      for (const byte of bytes) controller.enqueue(Uint8Array.of(byte));
      controller.close();
    },
  });
  const events = [];
  await readEventStream(body, (event) => events.push(event));
  assert.deepEqual(events, [{ type: 'stage', text: '×' }, { type: 'result' }]);
});
