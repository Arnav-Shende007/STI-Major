
"""Observe the original Grad-CAM and model calls without changing their outputs."""
from threading import Lock

import numpy as np
from PIL import Image

from .images import png_url


MODEL_LOCK = Lock()


def score_outputs(backend, probabilities):
    index = int(np.argmax(probabilities))
    predicted = backend.CLASS_NAMES[index]
    differential = [
        {
            "class_name": name,
            "display_name": backend.CLASS_DISPLAY_NAMES[name],
            "probability": round(float(probabilities[position] * 100.0), 2),
        }
        for position, name in enumerate(backend.CLASS_NAMES)
    ]
    return {
        "predicted_class": predicted,
        "display_name": backend.CLASS_DISPLAY_NAMES[predicted],
        "confidence": round(float(probabilities[index] * 100.0), 2),
        "differential": sorted(differential, key=lambda row: row["probability"], reverse=True),
    }


def run_inference(backend, image, metadata, trace):
    trace.begin("model_queue")
    with MODEL_LOCK:
        trace.finish()

        def observe_scores(_module, _inputs, logits):
            trace.finish(detail={"classes": logits.shape[-1]})
            probabilities = logits.detach().softmax(dim=1)[0].cpu().numpy()
            trace.output("fusion", **score_outputs(backend, probabilities))
            trace.begin("heatmap")

        trace.begin("fusion")
        hook = backend.model.register_forward_hook(observe_scores)
        try:
            activation, predicted_index, _probabilities = backend.gradcam.generate(image, metadata)
        finally:
            hook.remove()
        trace.finish(detail={"map_shape": list(activation.shape)})

    preview = np.rint(np.clip(activation, 0, 1) * 255).astype(np.uint8)
    trace.output("heatmap", gradcam_map_base64=png_url(Image.fromarray(preview)))
    return activation, predicted_index


def explain_modalities(backend, image, metadata, predicted_index, trace):
    with MODEL_LOCK:
        with trace.stage("attribution"):
            return backend.MultimodalModalityExplainer.explain(backend.model, image, metadata, predicted_index)
