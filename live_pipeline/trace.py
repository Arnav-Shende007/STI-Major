
"""Request-scoped events for the live inference trace."""
from contextlib import contextmanager
from time import perf_counter_ns


class RunCancelled(Exception):
    """The browser closed its response stream."""


class RunTrace:
    def __init__(self, publish, cancelled, clock=perf_counter_ns):
        self._publish = publish
        self._cancelled = cancelled
        self._clock = clock
        self._started = clock()
        self._active = None

    @staticmethod
    def _ms(nanos):
        return round(nanos / 1_000_000, 3)

    def heartbeat(self):
        return {"type": "heartbeat", "elapsed_ms": self._ms(self._clock() - self._started)}

    def check_open(self):
        if self._cancelled.is_set():
            raise RunCancelled()

    def _emit(self, event_type, now, **fields):
        self.check_open()
        self._publish({"type": event_type, "elapsed_ms": self._ms(now - self._started), **fields})

    def begin(self, stage):
        now = self._clock()
        self._emit("stage", now, stage=stage, status="running")
        self._active = stage, now

    def finish(self, status="complete", detail=None):
        if self._active is None:
            return
        stage, started = self._active
        self._active = None
        now = self._clock()
        self._emit("stage", now, stage=stage, status=status, duration_ms=self._ms(now - started), detail=detail or {})

    @contextmanager
    def stage(self, name):
        self.begin(name)
        detail = {}
        try:
            yield detail
        except Exception:
            self.finish("failed")
            raise
        self.finish(detail=detail)

    def output(self, stage, **values):
        self._emit("output", self._clock(), stage=stage, values=values)

    def result(self):
        self._emit("result", self._clock())

    def error(self, message):
        self.finish("failed")
        self._emit("error", self._clock(), message=message)
