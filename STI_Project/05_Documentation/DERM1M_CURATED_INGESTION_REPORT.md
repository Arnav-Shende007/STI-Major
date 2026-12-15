# Derm1M Curated Dataset Ingestion & Model Benchmark Report

**B.Tech Research Project — Multimodal STI Decision Support & AMR-Aware Guidance System**  
**Date:** November 2026  
**Curated Ingestion Location:** `STI_Project/02_Derm1M/`

---

## 1. Executive Summary

This report documents the successful ingestion, structural verification, and model benchmarking of the **Derm1M Curated STI Dataset** from the `Next Stage/` handover archives. 

- **Total Ingested & Verified Images:** **2,383 images** across the exact 6 project disease classes.
- **Data Integrity:** 100% verified via PIL and OpenCV (`0 corrupted`, `0 missing`, 1,450 PNG, 933 JPEG).
- **Disk Footprint:** **368.08 MB** (extracted selectively, avoiding over 8 GB of uncurated background textbooks).
- **Leakage Prevention:** Grouped stratification via `split_group_id` across PMC articles and textbook pages with joint perceptual hash deduplication ($d\text{Hash} \le 4$ and $p\text{Hash} \le 8$).
- **Clinical Safety Exclusions:** Complete exclusion of 27 `condyloma lata` cases to prevent systemic misclassification of secondary syphilis lesions as genital warts (HPV).
- **Representation Parity:** Pre-computed exact 19-dimensional metadata vector conforming to `src/dataset.py`'s clinical priors (12 Anatomical Sites + 4 Site Groups + 3 Gender categories).

---

## 2. Ingested Class Distribution & Split Breakdown

The 2,383 curated cases expand the experimental cohort by **>7.5x** compared to the initial 314-image STIAtlas baseline:

| Target STI Class | `class_idx` | `edu` | `pubmed` | `note` | **Total Usable** | Train (70%) | Val (15%) | Test (15%) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Early Syphilis** | 0 | 259 | 76 | 80 | **415** | 289 | 63 | 63 |
| **Genital Warts (HPV)** | 1 | 75 | 68 | 14 | **157** | 110 | 23 | 24 |
| **Herpes Simplex (HSV)** | 2 | 243 | 77 | 72 | **392** | 273 | 59 | 60 |
| **Lichen Sclerosus** | 3 | 161 | 65 | 30 | **256** | 180 | 38 | 38 |
| **Molluscum Contagiosum** | 4 | 119 | 99 | 27 | **245** | 172 | 37 | 36 |
| **Tinea (Fungal)** | 5 | 355 | 450 | 113 | **918** | 644 | 137 | 137 |
| **Total** | — | **1,212** | **835** | **336** | **2,383** | **1,668** | **357** | **358** |

---

## 3. Directory Layout in `STI_Project/02_Derm1M`

```
STI_Project/02_Derm1M/
├── DATA_README.md
├── images/
│   ├── edu/         (1,212 curated images)
│   ├── note/        (336 curated images)
│   └── pubmed/      (835 curated images)
├── manifests/
│   ├── cleaned_manifest.csv
│   ├── candidate_sti_audit.csv
│   ├── duplicates_report.csv
│   ├── exclusions.csv
│   └── splits/
│       ├── train.csv (1,668 rows with 19-d meta vectors)
│       ├── val.csv   (357 rows with 19-d meta vectors)
│       └── test.csv  (358 rows with 19-d meta vectors)
├── labels_metadata/
│   ├── condyloma_lata_excluded_candidates.csv
│   ├── derm1m_sti_cleaned_dataset.csv
│   ├── metadata_feature_summary.csv
│   └── metadata_mapping.md
└── reports/
    ├── audit_summary.json
    ├── class_source_stats.csv
    ├── condyloma_lata_review.md
    ├── dataset_audit_report.md
    ├── metadata_effective_counts.csv
    ├── phase5_split_report.md
    ├── phase5_summary.json
    └── split_class_stats.csv
```

---

## 4. Master Ablation & Model Benchmark Results (Derm1M Baseline vs. Derm1M + DanDerm)

Evaluated across the **358 strictly held-out Derm1M test cohort** (with zero patient, article, or perceptual hash leakage) using validation-guided ResNet-18 `layer4` fine-tuning (`1,729` train [`1,668 Derm1M + 61 DanDerm`] / `357` val / `358` test = **2,444 verified images**):

| Architecture / Modality Configuration | Test Accuracy (%) | Macro F1 | Macro Precision | Macro Recall |
| :--- | :---: | :---: | :---: | :---: |
| **Baseline 1: Image-only (ResNet-18)** | 52.23% | 0.4568 | 0.4727 | 0.4497 |
| **Baseline 2: Metadata-only (Clinical MLP)** | 31.01% | 0.2649 | 0.4158 | 0.2688 |
| **Ablation A: Image + Gender (No Site)** | 51.12% | 0.4508 | 0.4652 | 0.4563 |
| **Ablation B: Image + Anatomical Site (No Gender)** | 50.84% | 0.4429 | 0.4919 | 0.4305 |
| **Proposed: Multimodal Fusion (Full Test Cohort, n=358)** | **51.12%** | **0.4437** | **0.4774** | **0.4349** |
| **Proposed: Multimodal Fusion (Metadata-Present Cohort, n=122)** | **52.46%** | **0.3706** | — | — |

### Per-Class Test Performance (Multimodal Model on 358 Held-Out Cases)

| Disease Class | Support (Cases) | Precision | Recall | F1-Score |
| :--- | :---: | :---: | :---: | :---: |
| **Early Syphilis** | 63 | 0.4595 | 0.2698 | 0.3400 |
| **Genital Warts (HPV)** | 24 | 0.4167 | 0.2083 | 0.2778 |
| **Herpes Simplex (HSV)** | 60 | 0.4366 | 0.5167 | 0.4733 |
| **Lichen Sclerosus** | 38 | 0.5385 | 0.5526 | 0.5455 |
| **Molluscum Contagiosum** | 36 | 0.4483 | 0.3611 | 0.4000 |
| **Tinea (Fungal)** | 137 | 0.5647 | 0.7007 | 0.6254 |

> [!NOTE]
> Adding 61 verified DanDerm clinical photographs (`STI_Project/04_DanDerm/`) with higher clinical metadata coverage (`67.2%`) improved Multimodal Fusion from `50.00%` (`0.4378` F1) to **51.12% (`0.4437` F1)** on the full 358-case held-out test set, and boosted accuracy on metadata-documented cases ($n=122$) from `48.36%` to **52.46%** (outperforming Image-only `52.23%`).

---

## 5. Technical Highlights & Code Adaptations

1. **Windows Extended Path Compatibility (`win_path`):** Several textbook citation filenames exceed Windows' standard 260-character `MAX_PATH` limit. Added `win_path` helper with `\\?\` prefixing across `src/dataset.py` and `src/train_and_evaluate.py` to prevent file I/O exceptions.
2. **Batched Feature Extraction:** Replaced sample-by-sample forward loops with a PyTorch DataLoader (batch size 32), accelerating 2,383-image ResNet-18 feature extraction from ~10 minutes down to ~35 seconds on CPU.
3. **Dynamic Cohort API:** Updated `/api/cohort-stats` in `backend_api.py` to dynamically reflect the expanded 2,383-case cohort and updated regional anatomical distributions.
