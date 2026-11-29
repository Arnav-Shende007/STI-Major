
# NeuroSTI research workspace

The React interface supports case analysis, model evaluation, AMR surveillance, cohort review, and an interactive map of the data pipeline. The application is a research tool. Clinical decisions require independent evaluation.

## Run locally

1. From the repository root, install the existing backend requirements and run `python backend_api.py` to start Flask on port 8000.
2. From `frontend/`, run `npm ci` and `npm run dev`. The development server defaults to port 3000 and proxies `/api` to Flask on port 8000.
3. To build the Flask-served version, run `npm run build` from `frontend/` and open `http://127.0.0.1:8000`. The build writes to the existing `frontend/dist` directory.

Set `VITE_API_BASE_URL` at build time only if the frontend is intentionally hosted apart from Flask. The default is the same-origin `/api` prefix.

## Research workflows

- **Case workbench** loads benchmarks, de-identified uploads, and three general-skin Tinea demos from STIAtlas. Run analysis sends the selected source and context to Flask. Clinical imagery stays hidden until revealed.
- **Data pipeline** shows the implementation behind dataset preparation, training, case inference, explainability, and AMR scoring. Its image trace shares the active case with the workbench and shows the decoded source, 224 × 224 browser resize, normalized channel display, model scores, Grad-CAM overlay, contour, attribution, and AMR results.
- **Model benchmarks** shows the held-out ablations, per-class metrics, and confusion matrix.
- **AMR surveillance** shows historical series and sends a research scenario to the existing recommendation service.
- **Cohort audit** shows the verified cohort's condition and anatomical site distributions.

Case state is shared between **Case workbench** and **Data pipeline**. **Clear case** or leaving those two views clears it. **Stop waiting** dismisses the run in the UI. The browser waits for any dispatched request to finish before sending another case.

Browser previews use the evaluation size and RGB channel normalization. Flask returns the decoded source, Grad-CAM overlay, contour, and numerical results together. The browser preview can differ from Pillow's image decoding and interpolation.

Tinea demos are derived from the repository's verified STIAtlas images `STIATLAS_062`, `STIATLAS_176`, and `STIATLAS_191`. The frontend copies preserve the decoded pixels with EXIF orientation applied and omit embedded metadata.

## Checks

From `frontend/`, run `npm run lint`, `node --test`, and `npm run build`.

## Component references

- [React sharing state between components](https://react.dev/learn/sharing-state-between-components)
- [NHS Design System cards](https://service-manual.nhs.uk/design-system/components/card)
- [U.S. Web Design System step indicator](https://designsystem.digital.gov/components/step-indicator/)
