# STI Derm1M Curated Dataset Handover (`STI_Dataset_Handover`)

This is a **data-only** handover package containing the curated six-class STI clinical/academic image subset from **Derm1M** (`pubmed`, `edu`, and `note` archives), the original downloaded Derm1M source archives and metadata CSVs, cleaned dataset manifests, grouped `train`/`val`/`test` splits, and dataset provenance reports. It intentionally excludes model code, training scripts, checkpoints, and non-STI Derm1M images.

> **Research Use Only:** Released for non-commercial academic research under **CC BY-NC 4.0**. This dataset is **not** clinically validated and contains **no patient-level identifiers (`patient_id`)**.

---

## 1. Six STI Classes & Image Counts (`2,383` Curated Images)

From `2,464` candidate records in `pubmed + edu + note`, `81` (`3.29%`) were excluded under objective audit rules (`data_v2/manifests/exclusions.csv`), leaving **`2,383` verified usable images** (`359.95 MiB`; `1,450` PNG, `933` JPEG):

| Target STI Class | `class_idx` | `edu` | `pubmed` | `note` | **Total Usable** | `train` (70%) | `val` (15%) | `test` (15%) |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `Early_Syphilis` | 0 | 259 | 76 | 80 | **415** | 289 | 63 | 63 |
| `Genital_Warts` | 1 | 75 | 68 | 14 | **157** | 110 | 23 | 24 |
| `Herpes_Simplex` | 2 | 243 | 77 | 72 | **392** | 273 | 59 | 60 |
| `Lichen_Sclerosus` | 3 | 161 | 65 | 30 | **256** | 180 | 38 | 38 |
| `Molluscum_Contagiosum` | 4 | 119 | 99 | 27 | **245** | 172 | 37 | 36 |
| `Tinea` | 5 | 355 | 450 | 113 | **918** | 644 | 137 | 137 |
| **Total** | — | **1,212** | **835** | **336** | **2,383** | **1,668** | **357** | **358** |

- **Excluded `condyloma lata` Cases (`27` records):** Kept **100% excluded** from the primary 6-class dataset (`data_v2/labels_metadata/condyloma_lata_excluded_candidates.csv` and `data_v2/reports/condyloma_lata_review.md`) so secondary syphilis lesions are never mislabeled as `Genital_Warts`.
- **Splitting & Leakage Prevention:** `StratifiedGroupKFold(n_splits=20, shuffle=True, random_state=42)` grouped by `split_group_id` (`1,543` clusters built from PMC article IDs, textbook/page prefixes, and joint perceptual near-duplicate hashes `dHash <= 4 AND pHash <= 8`). Zero group, exact-hash, or near-duplicate overlap exists across `train`/`val`/`test`. Because Derm1M has **no `patient_id`**, true patient-level separation is not claimed.

---

## 2. Source & Licensing (`CC BY-NC 4.0`)

- **Upstream Dataset:** `redlessone/Derm1M` (HuggingFace commit `3c1da1beeae41027b73d5aa8e9b4ec4c5dc83ad7`), mirrored in `data_v2/raw/incoming/derm1m/`.
- **License:** Creative Commons Attribution-NonCommercial 4.0 International (**CC BY-NC 4.0**) — strictly non-commercial academic/research use with attribution (see `data_v2/raw/incoming/derm1m/README.md` and `data_v2/raw/incoming/derm1m/ontology.json`).
- **Required Citations:**
  - Yan, S., Hu, M., Jiang, Y., Li, X., Fei, H., Tschandl, P., Kittler, H., & Ge, Z. (2025). *Derm1M: A Million-Scale Vision-Language Dataset Aligned with Clinical Ontology Knowledge for Dermatology.* arXiv:2503.14911.
  - Yan, S., Yu, Z., Primiero, C., et al. (2025). *A multimodal vision foundation model for clinical dermatology.* Nature Medicine.

---

## 3. Metadata Encoding & Missing-Value Handling (`19`-d Vector)

`data_v2/labels_metadata/derm1m_sti_cleaned_dataset.csv` and `data_v2/manifests/splits/{train,val,test}.csv` contain pre-encoded 19-dimensional clinical vectors (`meta_00`..`meta_18`; see `data_v2/labels_metadata/metadata_feature_summary.csv` and `data_v2/labels_metadata/metadata_mapping.md`):
- `meta_00..meta_11` (`12` dims): `TOP_ANATOMICAL_SITES` (`Vulva`, `Penis`, `Skin - general`, `Anus`, `Glans penis`, `Buttock`, `Scrotum`, `Mouth`, `Groin`, `Cervix`, `Vagina`, `Other`)
- `meta_12..meta_15` (`4` dims): `SITE_GROUPS` (`Genitals`, `Other Skin`, `Anus`, `Other`)
- `meta_16..meta_18` (`3` dims): `GENDERS` (`Male`, `Female`, `Unknown`)

**Honest Missingness Policy (No Synthetic Imputation):**
- Missing `body_location` (`1,686 / 2,383 = 70.75%`) maps explicitly to `site:Other` (`meta_11 = 1`) and `site_group:Other` (`meta_15 = 1`).
- Missing or ambiguous (`'male, female'`) `gender` (`2,247 / 2,383 = 94.29%`) maps explicitly to `gender:Unknown` (`meta_18 = 1`).
- Effective known metadata across the `2,383` images: `697` (`29.25%`) have `body_location`, `136` (`5.71%`) have `gender`, `51` (`2.14%`) have both, `782` (`32.82%`) have either, and `1,601` (`67.18%`) have all clinical metadata missing.

---

## 4. How to Resolve Image Paths (Use Relative Paths, NOT `disk_path`)

The manifest CSVs (`cleaned_manifest.csv`, `derm1m_sti_cleaned_dataset.csv`, `train.csv`, `val.csv`, `test.csv`) retain an original `disk_path` column pointing to `D:\Major Project\...` for provenance. **Always resolve images relative to this folder using `rel_image_path` (or `filename`)**:

```python
import os
import pandas as pd

HANDOVER_ROOT = r"/path/to/STI_Dataset_Handover"
IMG_ROOT = os.path.join(HANDOVER_ROOT, "data_v2", "raw_extracted", "derm1m")

df_train = pd.read_csv(os.path.join(HANDOVER_ROOT, "data_v2", "manifests", "splits", "train.csv"))
img_paths = [os.path.join(IMG_ROOT, p.replace("/", os.sep)) for p in df_train["rel_image_path"]]
```

> **Windows Path-Length Tip:** Some textbook filenames in `edu/` and `note/` are up to `198` characters long. Place `STI_Dataset_Handover` at a short root path (e.g., `D:\STI_Dataset_Handover\`) or enable Windows long-path prefixes (`\\?\`).

---

## 5. How to Reconstruct the Full Source Dataset (All `117,209` Files)

Only the `2,383` curated STI images are extracted in `data_v2/raw_extracted/derm1m/` to avoid bloating this folder with ~114,800 non-STI images. If you ever need all `117,209` images from the three archives, extract the untouched ZIPs located in `data_v2/raw/incoming/derm1m/` directly into their matching subdirectories:
- `pubmed.zip` (`77,552` files) → `data_v2/raw_extracted/derm1m/pubmed/`
- `note.zip` (`12,506` files) → `data_v2/raw_extracted/derm1m/note/`
- `edu.zip` (`27,151` files) → `data_v2/raw_extracted/derm1m/edu/`
