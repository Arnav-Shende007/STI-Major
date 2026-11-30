
export async function readEventStream(body, onEvent) {
  if (!body) throw new Error('The server returned an empty analysis stream.');
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let pending = '';

  function emit(line) {
    if (line.trim()) onEvent(JSON.parse(line));
  }

  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      pending += decoder.decode(value, { stream: true });
      let newline = pending.indexOf('\n');
      while (newline !== -1) {
        emit(pending.slice(0, newline));
        pending = pending.slice(newline + 1);
        newline = pending.indexOf('\n');
      }
    }
    emit(pending + decoder.decode());
  } catch (error) {
    await reader.cancel().catch(() => {});
    throw error;
  } finally {
    reader.releaseLock();
  }
}
