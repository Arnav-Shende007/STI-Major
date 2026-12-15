# Explainable Multimodal STI Decision Support & AMR-Aware Guidance System

**B.Tech Research Project — Technical Artifacts & Decision Support Dashboard**

An end-to-end multimodal clinical decision support system combining deep visual lesion feature extraction (**ResNet-18**), categorical clinical priors (**Anatomical Site & Demographics**), visual explainability (**Grad-CAM & Saliency Contour Segmentation**), and dynamic antimicrobial-resistance (**AMR**)-aware treatment ranking powered by 25 years of CDC GISP surveillance data (1999–2023).

---

## 🚀 Manual Steps to Run

### Step 1: Environment Setup & Python Dependencies
Ensure **Python 3.10+** is installed on your machine. If cloning on Windows, enable Git long paths first (`git config --global core.longpaths true`) before cloning so textbook-citation image filenames in `STI_Project/02_Derm1M/` check out cleanly.

Install the required backend dependencies:

```bash
pip install -r requirements.txt
```

---

### Step 2: Launch the System

You have two manual options to run the application:

#### Option A: Unified Full-Stack Server (Recommended — Single Command)
Flask serves both the compiled high-performance React dashboard and the backend API on a single port:

```bash
python -m live_pipeline
```

Once started, open your web browser and navigate to:
👉 **`http://localhost:8000`** *(or `http://127.0.0.1:8000`)*

---

#### Option B: Independent Development Mode (Hot Reload)
If you wish to make live modifications to the React code with instant hot-module replacement (HMR):

1. **Terminal 1 — Start the Python Backend API:**
   ```bash
   python -m live_pipeline
   ```

2. **Terminal 2 — Start the React Vite Development Server:**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

Once started, open your web browser and navigate to:
👉 **`http://localhost:3000`**

*(Note: If you modify the React frontend and wish to update the static build served by Flask in Option A, simply run `npm run build` inside the `frontend/` directory).*

---

## Case workbench and processing trace

In **Case workbench**, choose a benchmark, a de-identified upload, or one of the three Tinea demos from STIAtlas. The demos use `STIATLAS_062`, `STIATLAS_176`, and `STIATLAS_191` with embedded metadata removed. Select **Run analysis** to submit the image and case context to Flask. Clinical imagery stays hidden until revealed.

**Case workbench** and **Data pipeline** share the active case. The trace streams the source image, actual 224 × 224 server resize and RGB tensor visualization, classification scores, Grad-CAM, contours, attribution, and AMR rankings. Each stage reports its elapsed milliseconds from a monotonic server clock. Fusion shows the visual encoder, metadata encoder, and fusion head separately. Server elapsed includes model queue time and work between stages.

**Clear case** or leaving both views clears the case from the browser. **Stop waiting** dismisses the run in the interface. The browser waits for any dispatched request to finish before submitting another case.

The live endpoint is `POST /api/diagnose/stream`. It responds with newline-delimited JSON as each stage runs and finishes. Each `stage` record includes its status and server elapsed time, and completed stages include `duration_ms`. Artifacts arrive in `output` records, followed by a terminal `result` or `error`. Clinical images stay in the current request and browser state.

For Linux hosting, start `gunicorn --workers 1 --threads 4 --timeout 120 --bind "0.0.0.0:${PORT:-8000}" live_pipeline.server:app` from the repository root. Include `live_pipeline/` in the image if building a Docker deployment. Configure reverse proxies to stream response chunks promptly. This entrypoint keeps `/api/diagnose` available. The original `python backend_api.py` entrypoint supports the final-response fallback.

Run the Flask parity and streaming tests from the repository root with `python -m unittest discover -s tests`.

From `frontend/`, run `npm run lint`, `node --test`, and `npm run build` to check frontend changes.

---

## 🩺 System Capabilities & Architecture

| Module | Implementation | Description |
| :--- | :--- | :--- |
| **Visual Feature Extractor** | ResNet-18 (512-d) | Pre-trained on ImageNet, fine-tuned on clinical lesion imagery, outputting high-level morphological feature maps. |
| **Clinical Prior Embedding** | Categorical MLP (64-d) | One-hot vectorized patient context (19-d: Anatomical Location, Site Group, Gender) embedded into a 64-d representation. |
| **Multimodal Fusion Head** | Linear Concatenation (576-d) | Fuses visual (512-d) + clinical (64-d) vectors $\to$ Linear(576, 128) $\to$ ReLU $\to$ Dropout(0.3) $\to$ 6 disease classes. |
| **Visual Explainability (XAI)** | Grad-CAM + OpenCV Contours | Gradient-weighted class activation maps hooked to `layer4[1].conv2`, generating saliency heatmaps, bounding boxes, centroid coordinates, and field coverage %. |
| **Modality Attribution** | Gradient-based Sensitivity | Quantifies the relative contribution of visual image features vs anatomical site context vs patient demographics. |
| **Smart AMR Recommendation** | CDC GISP Engine (1999–2023) | Real-time mathematical scoring adjusting therapy suitability according to longitudinal resistance trends and contraindications. |

---

## 🔬 Mathematical Formulation: Longitudinal AMR Suitability

The smart recommendation engine dynamically calculates regimen suitability $S(d, t)$ for drug $d$ at surveillance year $t$:

$$\text{Suitability}(d, t) = \max\Big(0, \, \min\big(100, \, E_{\text{base}}(d) - \mathcal{P}_{\text{AMR}}(d, t) - P_{\text{contra}}\big)\Big)$$

Where:
- $E_{\text{base}}(d)$: Frontline clinical cure rate (%) from clinical trial baselines.
- $\mathcal{P}_{\text{AMR}}(d, t)$: Longitudinal resistance penalty computed as:
  $$\mathcal{P}_{\text{AMR}}(d, t) = \alpha \cdot R(d, t) + \beta \cdot \max(0, \Delta R_{5\text{yr}}(d, t))$$
  - $R(d, t)$: Point resistance percentage at year $t$.
  - $\Delta R_{5\text{yr}}(d, t) = R(d, t) - R(d, t-5)$: 5-year longitudinal resistance velocity.
  - $\alpha = 1.2$, $\beta = 0.8$: Trajectory weighting coefficients.
- $P_{\text{contra}}$: Severe contraindication deduction ($100\%$ penalty triggered by confirmed drug allergy or pregnancy risks).

---

## 📊 Master Ablation Study (Held-Out Test Cohort)

Evaluation across 358 strictly held-out test cases (trained on 1,729 Derm1M + DanDerm cases with 357-sample validation selection and ResNet-18 `layer4` fine-tuning):

| Architecture / Modality Configuration | Test Accuracy (%) | Macro F1 | Macro Precision | Macro Recall |
| :--- | :---: | :---: | :---: | :---: |
| Baseline 1: Image-only (ResNet-18) | 52.23% | 0.4568 | 0.4727 | 0.4497 |
| Baseline 2: Metadata-only (Clinical MLP) | 31.01% | 0.2649 | 0.4158 | 0.2688 |
| Ablation A: Image + Gender (No Site) | 51.12% | 0.4508 | 0.4652 | 0.4563 |
| Ablation B: Image + Anatomical Site (No Gender) | 50.84% | 0.4429 | 0.4919 | 0.4305 |
| **Proposed: Multimodal Fusion (Full Test Cohort, n=358)** | **51.12%** | **0.4437** | **0.4774** | **0.4349** |
| **Proposed: Multimodal Fusion (Metadata-Present Cohort, n=122)** | **52.46%** | **0.3706** | — | — |

---

## 📁 Repository Structure

```
STI-Major/
├── backend_api.py             # Flask REST API and static frontend server
├── live_pipeline/             # Flask entrypoint with streaming inference telemetry
├── requirements.txt           # Python dependencies
├── README.md                  # System documentation & manual run steps
├── frontend/                  # Modern React 19 + Vite Web Application
│   ├── src/
│   │   ├── App.jsx            # Root workspace router & state coordinator
│   │   ├── components/        # Shared shell, primitives & workspace navigation
│   │   ├── features/          # Overview, Cases, Pipeline, Benchmarks, AMR & Cohort views
│   │   ├── hooks/             # Resource, task, theme & navigation hooks
│   │   ├── lib/               # API client, formatting & clinical helpers
│   │   ├── styles/            # Modular CSS stylesheets
│   │   ├── index.css          # CSS entrypoint
│   │   └── main.jsx           # React DOM root entrypoint
│   ├── dist/                  # Production-compiled static bundle served by Flask
│   ├── package.json           # Node.js project manifest & scripts
│   └── vite.config.js         # Vite bundler & API proxy configuration
├── src/
│   ├── dataset.py             # STIAtlas & Derm1M loaders, 19-d metadata encoding, class weights
│   ├── models.py              # PyTorch ResNet-18 visual extractor, Clinical MLP, and Fusion head
│   ├── explainability.py      # Grad-CAM, OpenCV contour segmentation, Modality Attribution
│   ├── treatment_amr.py       # CDC 2021/2026 guidelines & CDC GISP longitudinal calculation service
│   └── train_and_evaluate.py  # Validation-guided layer4 training, ablation study, metrics export
├── saved_models/
│   ├── multimodal_best.pth                # Trained PyTorch weights for proposed fusion network
│   ├── image_only_best.pth                # Trained image-only baseline weights
│   ├── features_cache_derm1m_danderm.npz  # Cached 512-d ResNet-18 visual vectors (Derm1M + DanDerm)
│   ├── features_cache.npz                 # Default feature cache
│   ├── ablation_study.csv                 # Master ablation study table
│   ├── metrics_summary.json               # Precision, recall, F1, and confusion matrix data
│   └── confusion_matrix.png               # 6-class multimodal test confusion matrix
└── STI_Project/
    ├── 01_STIAtlas/           # 314 verified clinical photographs and benchmark manifest
    ├── 02_Derm1M/             # 2,383 curated images (1,668 train / 357 val / 358 test) & reports
    ├── 03_GISP/               # 2,511 longitudinal CDC GISP resistance records (1999–2023)
    ├── 04_DanDerm/            # 61 curated DanDerm clinical atlas images (added to train -> 1,729 train)
    └── 05_Documentation/      # Dataset provenance, audit, and ingestion reports
```

---

## 🛡️ Academic & Presentation Standards

- **Clean Anatomical Terminology:** All anatomical locations and preset clinical benchmarks use discreet, non-explicit terminology suitable for academic reviews (*e.g., Oral Mucosa / Lip, Cutaneous Skin, Upper Body / Torso, Flexural Fold, Mucocutaneous Transition Zone*).
- **Strict Quality Control:**
  - **Derm1M + DanDerm Curated Cohort:** `2,383` verified Derm1M images + `61` curated DanDerm Clinical Atlas images (`0` SHA-256 or perceptual duplicates; `1,163` non-STI DanDerm dermatoses excluded) $\to$ **`2,444` verified images** across 6 target classes (`1,729` train / `357` val / `358` test).
  - **STIAtlas Benchmark Cohort:** `316` downloaded images $\to$ `2` non-lesion microscopy slides excluded $\to$ **`314` verified clinical cases** with zero duplicate hashes.
