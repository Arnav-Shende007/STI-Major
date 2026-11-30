
"""Opt-in WSGI application extending the existing Flask routes."""
from functools import wraps
import json
from threading import Event, Thread
from queue import Empty, Queue

from flask import Response, jsonify, request
from PIL import UnidentifiedImageError

import backend_api as backend
from .analysis import run_case
from .inference import MODEL_LOCK
from .trace import RunCancelled, RunTrace


app = backend.app


def _serialize_legacy_diagnosis(view):
    @wraps(view)
    def guarded(*args, **kwargs):
        with MODEL_LOCK:
            return view(*args, **kwargs)

    return guarded


app.view_functions["diagnose"] = _serialize_legacy_diagnosis(app.view_functions["diagnose"])


def _event_lines(payload, logger):
    events = Queue()
    disconnected = Event()
    trace = RunTrace(events.put, disconnected)

    def process():
        try:
            run_case(payload, backend, trace)
        except RunCancelled:
            pass
        except Exception as error:
            if not disconnected.is_set():
                invalid_input = isinstance(error, (ValueError, TypeError, UnidentifiedImageError))
                if not invalid_input:
                    logger.exception("Live inference failed")
                message = "The selected case or image could not be processed." if invalid_input else "The server could not complete this analysis."
                try:
                    trace.error(message)
                except RunCancelled:
                    pass
        finally:
            events.put(None)

    worker = Thread(target=process, name="live-case-analysis", daemon=True)
    worker.start()
    try:
        while True:
            try:
                event = events.get(timeout=5)
            except Empty:
                event = {"type": "heartbeat"}
            if event is None:
                break
            yield json.dumps(event, separators=(",", ":"), allow_nan=False) + "\n"
    finally:
        disconnected.set()


@app.post("/api/diagnose/stream")
def diagnose_stream():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "Expected a JSON case object."}), 400

    return Response(
        _event_lines(payload, app.logger),
        content_type="application/x-ndjson",
        headers={"Cache-Control": "no-store, no-transform", "X-Accel-Buffering": "no"},
    )
