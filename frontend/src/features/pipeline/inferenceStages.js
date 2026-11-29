
export const inferenceStages = [
  {
    title: 'Case intake', detail: 'The React workbench sends a preset case ID or base64 upload with site, gender and AMR context. Flask resolves a preset image or decodes the selected upload.',
    input: 'Image or preset ID, site, gender and AMR context', output: 'RGB image and case metadata', source: 'GET /api/cases · POST /api/diagnose', link: { page: 'cases', label: 'Open case workbench' },
  },
  {
    title: 'Preprocessing', detail: 'Flask maps the displayed site to a model site and site group. It converts categorical fields into a 19-value encoding and resizes the RGB image to 224 × 224, converts pixels to tensors, and applies per-channel normalization.',
    input: 'RGB image and resolved metadata', output: 'Normalized image tensor and 19 metadata inputs', source: 'backend_api.py · src/dataset.py',
  },
  {
    title: 'Multimodal fusion', detail: 'ResNet-18 produces the visual representation while a clinical branch projects the metadata. The fused representation feeds the six-class classifier and the scores are sorted for review.',
    input: '512 visual features and 64 clinical features', output: 'Six class scores and the highest-scoring label', source: 'src/models.py · saved_models/multimodal_best.pth',
  },
  {
    title: 'Model explanations', detail: 'Grad-CAM highlights image regions associated with the model output. Contour processing returns an overlay, coverage and centroid when present. Gradient sensitivity estimates contributions by modality.',
    input: 'Model, selected class and input tensors', output: 'Heatmap, contours, coverage, centroid and attribution', source: 'src/explainability.py',
  },
  {
    title: 'AMR scoring', detail: 'The recommendation service takes the predicted class and the submitted context. It uses the same scoring engine as the standalone simulator to return ranked research candidates.',
    input: 'Predicted class, year, allergy and pregnancy flags', output: 'Ranked candidates and research rationale', source: 'src/treatment_amr.py',
  },
  {
    title: 'Results and review', detail: 'Flask returns the differential, explanation images, attribution and AMR rankings in one response for React to display. The model exposes a single request status to the browser.',
    input: 'Completed inference and scoring output', output: 'JSON response rendered in the case workbench', source: 'POST /api/diagnose',
  },
];
