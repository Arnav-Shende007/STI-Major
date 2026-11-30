
"""Instrumented inference using the original NeuroSTI model and services."""
from .images import decode_image, prepare_inputs
from .inference import explain_modalities, run_inference


def run_case(payload, backend, trace):
    with trace.stage("source") as detail:
        cases = backend.CLEAN_PRESET_CASES
        case = cases.get(payload.get("case_id", "case_1"), cases["case_1"])
        photo = decode_image(payload, case)
        site = payload.get("clean_site") or case["clean_site"]
        gender = payload.get("gender") or case["gender"]
        year = int(payload.get("surveillance_year", 2023))
        detail.update(width=photo.width, height=photo.height, surveillance_year=year)
    trace.output("source", original_image_base64=backend.pil_to_base64(photo))

    image, metadata = prepare_inputs(backend, photo, site, gender, trace)
    activation, predicted_index = run_inference(backend, image, metadata, trace)
    predicted = backend.CLASS_NAMES[predicted_index]

    with trace.stage("contour") as detail:
        segmentation = backend.LesionSegmenter.segment_lesion(activation, photo)
        detail.update(coverage_pct=segmentation["coverage_pct"], centroid=segmentation["centroid"])
    trace.output(
        "contour",
        heatmap_base64=backend.numpy_to_base64(segmentation["blended_heatmap"]),
        contour_base64=backend.numpy_to_base64(segmentation["contour_overlay"]),
        coverage_pct=segmentation["coverage_pct"],
        centroid=segmentation["centroid"],
    )

    attribution = explain_modalities(backend, image, metadata, predicted_index, trace)
    trace.output("attribution", modality_attribution=attribution)

    with trace.stage("amr") as detail:
        recommendations = backend.gisp_service.calculate_smart_recommendations(
            predicted,
            surveillance_year=year,
            penicillin_allergic=bool(payload.get("penicillin_allergic", False)),
            is_pregnant=bool(payload.get("is_pregnant", False)),
        )
        detail["candidates"] = len(recommendations)
    trace.output("amr", recommendations=recommendations)

    with trace.stage("response"):
        guidelines = backend.TREATMENT_GUIDELINES.get(predicted, {})
        final_fields = {
            "guidelines": guidelines,
            "icd10": guidelines.get("icd10", ""),
            "pathogen": guidelines.get("pathogen", ""),
        }
    trace.output("response", **final_fields)
    trace.result()
