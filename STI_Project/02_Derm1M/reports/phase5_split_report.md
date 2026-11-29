# Grouped Train/Validation/Test Split Report — Phase 5

- **Date:** 2026-11-28
- **Script:** [prepare_phase5_data.py](file:///D:/Major%20Project/scripts_v2/prepare_phase5_data.py)
- **Random Seed:** `42`
- **Method:** `StratifiedGroupKFold(n_splits=20, shuffle=True, random_state=42)` grouped by `split_group_id` (`1,543` unique heuristic+perceptual clusters), assigning 14 folds to `train` (~70%), 3 folds (`{1, 8, 15}`) to `val` (~15%), and 3 folds (`{4, 11, 18}`) to `test` (~15%).
- **Split Files:**
  - Master index: [derm1m_sti_cleaned_dataset.csv](file:///D:/Major%20Project/data_v2/labels_metadata/derm1m_sti_cleaned_dataset.csv)
  - Train (`1,668` images, `1,077` groups): [train.csv](file:///D:/Major%20Project/data_v2/manifests/splits/train.csv)
  - Val (`357` images, `233` groups): [val.csv](file:///D:/Major%20Project/data_v2/manifests/splits/val.csv)
  - Test (`358` images, `233` groups): [test.csv](file:///D:/Major%20Project/data_v2/manifests/splits/test.csv)

---

## 1. Per-Class Split Statistics

| Target STI Class | Train | Val | Test | Total | Train % | Val % | Test % |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `Early_Syphilis` | 289 | 63 | 63 | 415 | 69.64% | 15.18% | 15.18% |
| `Genital_Warts` | 110 | 23 | 24 | 157 | 70.06% | 14.65% | 15.29% |
| `Herpes_Simplex` | 273 | 59 | 60 | 392 | 69.64% | 15.05% | 15.31% |
| `Lichen_Sclerosus` | 180 | 38 | 38 | 256 | 70.31% | 14.84% | 14.84% |
| `Molluscum_Contagiosum` | 172 | 37 | 36 | 245 | 70.20% | 15.10% | 14.69% |
| `Tinea` | 644 | 137 | 137 | 918 | 70.15% | 14.92% | 14.92% |
| **Total** | **1,668** | **357** | **358** | **2,383** | **70.00%** | **14.98%** | **15.02%** |

---

## 2. Leakage Prevention & Limitations

1. **Zero Group & Duplicate Leakage:** Verified by [test_split_integrity.py](file:///D:/Major%20Project/tests/test_split_integrity.py) — `0` overlap across `train`/`val`/`test` for `split_group_id`, `heuristic_group`, `file_sha256`, `pixel_sha256`, and `0` joint perceptual near-duplicate pairs (`dHash <= 4 AND pHash <= 8`) crossing any split boundary.
2. **No Claim of Patient-Level Separation:** `Derm1M` provides **no `patient_id`**. Grouping relies on PMC article IDs, textbook/page prefixes, and perceptual hash clusters; residual cross-source leakage remains possible if the exact same patient photograph appears in two distinct textbooks or articles with heavy cropping/annotation.
3. **Class Imbalance:** `Tinea` (`918`, `38.5%`) is `5.85×` larger than `Genital_Warts` (`157`, `6.6%`), so balanced inverse class weights on `train` (matching `STI-Major`'s `compute_class_weights`) remain necessary in Phase 6–7.
