
"""Use the configured inference transforms and expose their visual outputs."""
import base64
import io

import numpy as np
from PIL import Image


def decode_image(payload, case):
    upload = payload.get("image_base64")
    if upload:
        if not isinstance(upload, str):
            raise ValueError("Expected an encoded raster image")
        encoded = upload.split(",", 1)[-1]
        with Image.open(io.BytesIO(base64.b64decode(encoded))) as image:
            return image.convert("RGB")
    if payload.get("case_id") == "custom":
        raise ValueError("Expected an image for a custom case")
    with Image.open(case["image_path"]) as image:
        return image.convert("RGB")


def png_url(image):
    with io.BytesIO() as buffer:
        image.save(buffer, format="PNG")
        return "data:image/png;base64," + base64.b64encode(buffer.getvalue()).decode("ascii")


def normalized_visualization(tensor):
    """Map the actual tensor's [-3, 3] interval to RGB and report channel ranges."""
    rgb = tensor.detach().cpu().permute(1, 2, 0).numpy()
    display = np.rint(np.clip((rgb + 3) / 6, 0, 1) * 255).astype(np.uint8)
    ranges = [
        {"min": float(rgb[:, :, channel].min()), "max": float(rgb[:, :, channel].max())}
        for channel in range(rgb.shape[2])
    ]
    return png_url(Image.fromarray(display)), ranges


def prepare_inputs(backend, image, site, gender, trace):
    resize, tensorize, normalize = backend.EVAL_TRANSFORM.transforms
    with trace.stage("resize") as detail:
        resized = resize(image)
        detail.update(width=resized.width, height=resized.height)
    trace.output("resize", resized_image_base64=png_url(resized))

    with trace.stage("normalize") as detail:
        normalized = normalize(tensorize(resized))
        internal_site, site_group = backend.SITE_MAPPING.get(site, ("Mouth", "Other Skin"))
        features = backend.encode_metadata(internal_site, site_group, gender)
        metadata = backend.torch.tensor(features, dtype=backend.torch.float32).unsqueeze(0)
        detail.update(image_shape=list(normalized.shape), metadata_dimensions=len(features))
    normalized_image, ranges = normalized_visualization(normalized)
    trace.output("normalize", normalized_image_base64=normalized_image, normalized_rgb_ranges=ranges)
    return normalized.unsqueeze(0), metadata
