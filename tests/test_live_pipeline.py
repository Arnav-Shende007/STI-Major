
import base64
import io
import json
from threading import Event
import unittest
from unittest.mock import patch

from PIL import Image

from live_pipeline import server


STAGES = ["source", "resize", "normalize", "model_queue", "fusion", "heatmap", "contour", "attribution", "amr", "response"]


def events(response):
    return [json.loads(line) for line in response.get_data(as_text=True).splitlines()]


class LiveCaseTests(unittest.TestCase):
    def setUp(self):
        self.client = server.app.test_client()

    def test_stream_matches_legacy_results_and_reports_every_stage(self):
        payload = {"case_id": "case_6", "surveillance_year": 2018, "penicillin_allergic": True}
        legacy = self.client.post("/api/diagnose", json=payload)
        self.assertEqual(legacy.status_code, 200)

        stream = self.client.post("/api/diagnose/stream", json=payload)
        self.assertEqual(stream.status_code, 200)
        self.assertEqual(stream.mimetype, "application/x-ndjson")
        self.assertEqual(stream.headers["X-Accel-Buffering"], "no")
        records = events(stream)
        self.assertEqual(records[-1]["type"], "result")
        stamps = [row["elapsed_ms"] for row in records if "elapsed_ms" in row]
        self.assertEqual(stamps, sorted(stamps))
        started = [row["stage"] for row in records if row.get("status") == "running"]
        finished = [row for row in records if row.get("status") == "complete"]
        self.assertEqual(started, STAGES)
        self.assertEqual([row["stage"] for row in finished], STAGES)
        self.assertTrue(all(row["duration_ms"] >= 0 for row in finished))
        normalize = next(row for row in finished if row["stage"] == "normalize")
        self.assertEqual(normalize["detail"]["image_shape"], [3, 224, 224])
        self.assertEqual(normalize["detail"]["metadata_dimensions"], 19)
        fusion = next(row for row in finished if row["stage"] == "fusion")
        for key in ("visual_encoder_ms", "metadata_encoder_ms", "fusion_head_ms"):
            self.assertGreaterEqual(fusion["detail"][key], 0)
            self.assertLessEqual(fusion["detail"][key], fusion["duration_ms"])

        outputs = {}
        for row in records:
            if row["type"] == "output":
                outputs.update(row["values"])
        expected = legacy.get_json()
        self.assertEqual({key: outputs[key] for key in expected}, expected)
        for key in ("resized_image_base64", "normalized_image_base64", "gradcam_map_base64"):
            decoded = base64.b64decode(outputs[key].split(",", 1)[1])
            with Image.open(io.BytesIO(decoded)) as photo:
                self.assertEqual(photo.size, (224, 224))

    def test_preprocessing_running_event_arrives_before_work_can_finish(self):
        proceed = Event()
        steps = list(server.backend.EVAL_TRANSFORM.transforms)
        original_resize = steps[0]

        def gated_resize(image):
            if not proceed.wait(10):
                raise TimeoutError("Test never released resize")
            return original_resize(image)

        with patch.object(server.backend.EVAL_TRANSFORM, "transforms", [gated_resize, *steps[1:]]):
            response = self.client.post("/api/diagnose/stream", json={"case_id": "case_6"}, buffered=False)
            try:
                chunks = iter(response.response)
                seen = []
                for _ in range(4):
                    seen.append(json.loads(next(chunks)))
                self.assertEqual(seen[-1]["stage"], "resize")
                self.assertEqual(seen[-1]["status"], "running")
            finally:
                proceed.set()
                list(response.response)
                response.close()

    def test_invalid_image_marks_failed_stage_and_never_returns_a_preset(self):
        response = self.client.post("/api/diagnose/stream", json={"case_id": "custom", "image_base64": "invalid"})
        records = events(response)
        self.assertEqual(records[-1]["type"], "error")
        self.assertEqual(records[-2]["stage"], "source")
        self.assertEqual(records[-2]["status"], "failed")
        self.assertNotIn("result", [row["type"] for row in records])
        self.assertEqual(self.client.post("/api/diagnose/stream", json=[]).status_code, 400)


if __name__ == "__main__":
    unittest.main()
