
# NeuroSTI research workspace

The React interface supports case analysis, model evaluation, AMR surveillance, cohort review, and an interactive map of the data pipeline. The application is a research tool. Clinical decisions require independent evaluation.

## Run locally

1. From the repository root, install the existing backend requirements and run `python backend_api.py` to start Flask on port 8000.
2. From `frontend/`, run `npm ci` and `npm run dev`. The development server defaults to port 3000 and proxies `/api` to Flask on port 8000.
3. To build the Flask-served version, run `npm run build` from `frontend/` and open `http://127.0.0.1:8000`. The build writes to the existing `frontend/dist` directory.

Set `VITE_API_BASE_URL` at build time only if the frontend is intentionally hosted apart from Flask. The default is the same-origin `/api` prefix.

## Research workflows

- **Case workbench** loads benchmark cases and accepts de-identified images in raster formats supported by Flask. Run analysis to send the selected case and structured context to Flask. Clinical photos and overlays are hidden until revealed.
- **Data pipeline** shows the implementation behind dataset preparation, model training, case inference, explainability, and AMR scoring. Its stages describe the repository's orchestration. The API reports the overall case request status.
- **Model benchmarks** shows the held-out ablations, per-class metrics, and confusion matrix.
- **AMR surveillance** shows historical series and sends a research scenario to the existing recommendation service.
- **Cohort audit** shows the verified cohort's condition and anatomical site distributions.

Uploaded images and case inputs are held in the active workbench's browser state. Choosing **Clear case** or leaving the workbench clears that state. Running analysis sends the selected image and context to the configured backend.

## Checks

From `frontend/`, run `npm run lint`, `node --test`, and `npm run build`.

## Component references

- [React sharing state between components](https://react.dev/learn/sharing-state-between-components)
- [NHS Design System cards](https://service-manual.nhs.uk/design-system/components/card)
- [U.S. Web Design System step indicator](https://designsystem.digital.gov/components/step-indicator/)
