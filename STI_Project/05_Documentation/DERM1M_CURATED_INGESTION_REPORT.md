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

## 4. Master Ablation & Model Benchmark Results

Evaluated across the **358 strictly held-out test cohort** (with zero patient, article, or perceptual hash leakage) using validation-guided ResNet-18 `layer4` fine-tuning:

| Architecture / Modality Configuration | Test Accuracy (%) | Macro F1 | Macro Precision | Macro Recall |
| :--- | :---: | :---: | :---: | :---: |
| **Baseline 1: Image-only (ResNet-18)** | 53.35% | 0.4854 | 0.4963 | 0.4876 |
| **Baseline 2: Metadata-only (Clinical MLP)** | 30.73% | 0.2531 | 0.3974 | 0.2618 |
| **Ablation A: Image + Gender (No Site)** | 51.40% | 0.4526 | 0.4635 | 0.4500 |
| **Ablation B: Image + Anatomical Site (No Gender)** | 49.44% | 0.4361 | 0.4527 | 0.4273 |
| **Proposed: Multimodal Fusion (Full Test Cohort, n=358)** | **50.00%** | **0.4378** | **0.4522** | **0.4290** |
| **Proposed: Multimodal Fusion (Metadata-Present Cohort, n=122)** | **48.36%** | **0.3467** | — | — |

### Per-Class Test Performance (Multimodal Model on 358 Held-Out Cases)

| Disease Class | Support (Cases) | Precision | Recall | F1-Score |
| :--- | :---: | :---: | :---: | :---: |
| **Early Syphilis** | 63 | 0.3793 | 0.3492 | 0.3636 |
| **Genital Warts (HPV)** | 24 | 0.3684 | 0.2917 | 0.3256 |
| **Herpes Simplex (HSV)** | 60 | 0.4909 | 0.4500 | 0.4696 |
| **Lichen Sclerosus** | 38 | 0.5263 | 0.5263 | 0.5263 |
| **Molluscum Contagiosum** | 36 | 0.3704 | 0.2778 | 0.3175 |
| **Tinea (Fungal)** | 137 | 0.5776 | 0.6788 | 0.6242 |

> [!NOTE]
> In literature-sourced dermatology collections (such as Derm1M), 67.2% of academic cases do not report structured patient demographics or anatomical sites (encoded honestly with `Other` / `Unknown` tokens). Because only 32.8% of training samples carry non-missing clinical metadata (and only 5.7% carry recorded gender), the image-only visual classifier achieves higher aggregate accuracy (53.35%) on the overall literature cohort than the fused classifier (50.00%), while multimodal fusion provides clinical prior attribution when anatomical site and demographics are documented.

---

## 5. Technical Highlights & Code Adaptations

1. **Windows Extended Path Compatibility (`win_path`):** Several textbook citation filenames exceed Windows' standard 260-character `MAX_PATH` limit. Added `win_path` helper with `\\?\` prefixing across `src/dataset.py` and `src/train_and_evaluate.py` to prevent file I/O exceptions.
2. **Batched Feature Extraction:** Replaced sample-by-sample forward loops with a PyTorch DataLoader (batch size 32), accelerating 2,383-image ResNet-18 feature extraction from ~10 minutes down to ~35 seconds on CPU.
3. **Dynamic Cohort API:** Updated `/api/cohort-stats` in `backend_api.py` to dynamically reflect the expanded 2,383-case cohort and updated regional anatomical distributions.
