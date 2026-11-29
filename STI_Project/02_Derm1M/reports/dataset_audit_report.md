# Dataset Audit Report — Phase 4 (`Derm1M` Selective Clinical/Academic Subset)

- **Audit Date:** 2026-11-28
- **Script:** [audit_derm1m_phase4.py](file:///D:/Major%20Project/scripts_v2/audit_derm1m_phase4.py)
- **Approved Source Archives (`D:\Major Project\data_v2\raw\incoming\derm1m\`):**
  1. `pubmed.zip`: `1,709,734,919` B (`77,552` files, `1,697,701,761` B uncompressed, `testzip=OK`, SHA-256 `0a834f2f0f6ecdb0af748624be2992c19b2db20b35d66861f7e5198548c95f59`)
  2. `note.zip`: `2,428,137,811` B (`12,506` files, `2,424,666,881` B uncompressed, `testzip=OK`, SHA-256 `9eb2f43df1b922122e1f4c4680513abd081f380e3e2e84cf2eae30f57014ec6f`)
  3. `edu.zip`: `5,911,258,187` B (`27,151` files, `5,902,240,577` B uncompressed, `testzip=OK`, SHA-256 `5fcdcdd000b66a62746a97a6d0f3733d3e01344135feb54aaa309466e41d1bf`)
- **Extraction Verification (`D:\Major Project\data_v2\raw_extracted\derm1m\`):** `117,209 / 117,209` files (`10,024,609,219 / 10,024,609,219` bytes), 100% matched; documented in [acquisition_manifest.json](file:///D:/Major%20Project/data_v2/manifests/acquisition_manifest.json).
- **Preservation Confirmed:** `STI-Major` (`git status -s` clean), original `saved_models/`, `SkinDisNet_2.zip`, and raw downloaded ZIPs remain completely unmodified.

---

## 1. Reconciliation Summary (Zero Unexplained Gaps)

| Metric | Count | % of Candidates | Source Artifact |
| :--- | :---: | :---: | :--- |
| Total extracted files (`pubmed + edu + note`) | 117,209 | — | [acquisition_manifest.json](file:///D:/Major%20Project/data_v2/manifests/acquisition_manifest.json) |
| Matched 6-class STI candidate rows (`Derm1M_v2_pretrain.csv`) | **2,464** | 100.00% | [candidate_sti_audit.csv](file:///D:/Major%20Project/data_v2/manifests/candidate_sti_audit.csv) |
| Excluded during Phase 4 audit | **81** | 3.29% | [exclusions.csv](file:///D:/Major%20Project/data_v2/manifests/exclusions.csv) |
| **Final Usable Cleaned STI Images** | **2,383** | **96.71%** | [cleaned_manifest.csv](file:///D:/Major%20Project/data_v2/manifests/cleaned_manifest.csv) |
| Reconciliation Check (`2,383 + 81 == 2,464`) | **Exact Match** | 100.00% | [audit_summary.json](file:///D:/Major%20Project/data_v2/reports/audit_summary.json) |

Total disk footprint of the `2,383` usable images: **`377,433,539` bytes (`359.95 MiB`)**.

---

## 2. Class-Wise & Source-Wise Statistics

| Target STI Class | Original `STIAtlas` | `Derm1M` Candidates | Excluded | **Usable Total** | `edu` | `pubmed` | `note` | Unique `split_group_id` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| `Early_Syphilis` | 110 | 435 | 20 | **415** *(3.8×)* | 259 | 76 | 80 | 269 |
| `Genital_Warts` | 86 | 186 | 29 | **157** *(1.8×)* | 75 | 68 | 14 | 107 |
| `Herpes_Simplex` | 64 | 400 | 8 | **392** *(6.1×)* | 243 | 77 | 72 | 290 |
| `Lichen_Sclerosus` | 35 | 258 | 2 | **256** *(7.3×)* | 161 | 65 | 30 | 157 |
| `Molluscum_Contagiosum` | 12 | 253 | 8 | **245** *(20.4×)* | 119 | 99 | 27 | 154 |
| `Tinea` | 7 | 932 | 14 | **918** *(131.1×)* | 355 | 450 | 113 | 607 |
| **Total** | **314** | **2,464** | **81** | **2,383** *(7.6×)* | **1,212** | **835** | **336** | **1,543** *(38 cross-class)* |

- **Image Formats & Dimensions (`2,383` usable):** `PNG`: `1,450`, `JPEG`: `933`; `RGB`: `2,382`, `RGBA`: `1` (converted to `RGB` at load time by `STIDataset`). Width `60–781` px (median `445` px), height `39–770` px (median `355` px).
- **Visualizations:** [class_distribution.png](file:///D:/Major%20Project/data_v2/reports/class_distribution.png), [source_breakdown.png](file:///D:/Major%20Project/data_v2/reports/source_breakdown.png), [image_dimensions.png](file:///D:/Major%20Project/data_v2/reports/image_dimensions.png).

---

## 3. Exclusions Breakdown (`81` Excluded, `3.29%`)

| Exclusion Rule | Count | Explanation |
| :--- | :---: | :--- |
| `non_clinical_pathology_or_imaging` | 41 | Captions matching histology, microscopy, aorta/esophagus pathology, endoscopy, radiology, or diagrams (14 `Early_Syphilis`, 12 `Tinea`, 6 `Herpes_Simplex`, 6 `Molluscum_Contagiosum`, 2 `Lichen_Sclerosus`, 1 `Genital_Warts`). *(Conservative keyword rule: 1 case `note/..._04438_0.png` matched `'spirochetes'` describing chancre exudate rather than microscopy.)* |
| `condyloma_lata_not_warts` | 25 | Raw label `condyloma`, but caption explicitly states `condyloma lata` / `condylomata lata` (secondary syphilis). Excluded from `Genital_Warts` and logged separately. |
| `too_small` | 5 | Minimum dimension `< 32 px` (e.g., `2×196` strip). |
| `exact_file_duplicate` | 4 | Byte-identical duplicate files (2 `Early_Syphilis`, 1 `Herpes_Simplex`, 1 `Molluscum_Contagiosum`). |
| `pseudo_condyloma_benign_variant` | 3 | Raw label `condyloma`, but caption states `pseudo-condyloma` (benign vestibular papillomatosis, not HPV). |
| `extreme_aspect_ratio` | 3 | Aspect ratio `> 4.0` (e.g., banner/strip crops). |

- **Multi-panel caption warning flag:** `21` usable images have multi-panel `(A)/(B)` style captions and are flagged (`is_multipanel_caption == True`) in `cleaned_manifest.csv` for optional sensitivity checks.

---

## 4. Separate Investigation of `condyloma lata` Cases

Report: [condyloma_lata_investigation.csv](file:///D:/Major%20Project/data_v2/reports/condyloma_lata_investigation.csv)
- **Total rows across full `Derm1M_v2_pretrain.csv` where `disease_label` contains `condyloma` and caption indicates `condyloma lata` / `syphilis` (without `acuminatum`):** **`36`** (`14` `edu`, `11` `pubmed`, `2` `note`, `8` `IIYI`, `1` `youtube`). *(Earlier preliminary filter counted 38 because 2 `IIYI` `condyloma acuminatum` rows mentioned "ruled out syphilis" in differential text.)*
- **Within approved archives (`pubmed + edu + note`):** **`27` rows** (`25` labeled `condyloma`, `2` labeled `condyloma, syphilis`).
- **Action taken:** None of these `27` cases were placed in `Genital_Warts`. Because `condyloma lata` is a mucocutaneous manifestation of **secondary syphilis**, they are held separately pending your Phase 5 decision on whether to **reassign the `25–27` verified `condyloma lata` clinical photos to `Early_Syphilis`** or leave them excluded.

---

## 5. Duplicate Detection & Cross-Source Leakage Audit

Report: [duplicates_report.csv](file:///D:/Major%20Project/data_v2/manifests/duplicates_report.csv)
- **Exact File / Pixel Duplicates (`4` excluded):** `4` byte-identical duplicates removed; `0` cross-class exact pixel conflicts (`0` label collisions).
- **Perceptual Near-Duplicate Threshold Selection (`dHash <= 4 AND pHash <= 8`):**
  - Initial loose test (`dHash <= 6`) flagged `402` pairs including `193` cross-class false positives that chained `123` unrelated smooth-background images into a single cluster (`GRP_0032`).
  - Adding 64-bit DCT `pHash` and tightening to **`dHash <= 4 AND pHash <= 8`** yielded **`102` genuine near-duplicate pairs** with **`0` cross-class false positives**, cleanly catching cross-edition textbook duplicates (e.g., *Habif 5th Ed.* Mosby vs Elsevier in `edu/`, *Fitzpatrick's Dermatology* in `edu/` vs `note/`, Springer German vs English ISBNs).
- **Heuristic `split_group_id` (`1,543` groups, max size `17`):**
  - Combines PMC article ID (`pubmed_PMC*`), textbook+page prefix (`edu_*`, `note_*`), and `dHash <= 4 AND pHash <= 8` connected components.
  - **Privacy & Residual Leakage Caveat:** `Derm1M` contains **no `patient_id`**. We do **not** claim true patient-level splitting; `split_group_id` mitigates same-paper, same-textbook-page, and cross-edition leakage, while residual risk remains if the same clinical photo appears across two different textbooks or papers with heavy cropping/annotation.

---

## 6. Readiness for Phase 5–8 Experiments (Clinical Metadata & Source Reliability)

1. **Source Reliability:** `pubmed` (`835` usable, peer-reviewed PMC case reports) and `edu`/`note` (`1,548` usable, dermatology textbooks) provide far higher label credibility than forum/social/DermNet-collapsed sources, **though** labels in `Derm1M` were extracted from figure captions/textbooks rather than verified via a uniform laboratory PCR protocol like `STIAtlas`.
2. **Image-Only Classification & Explainability (`2,383` usable images):** **Fully supported** across all 6 STI classes (`157`–`918` images and `107`–`607` split groups per class — `7.6×` larger than `STIAtlas`).
3. **Multimodal Metadata (`19`-d Clinical Branch):** **Severely sparse (`29.25%` `body_location`, `5.83%` `gender`, `3.02%` `age`):**
   - `body_location` is present for `697 / 2,383` (`29.25%`); `gender` is present for `139 / 2,383` (`5.83%`); `1,686` (`70.75%`) lack `body_location` and `2,244` (`94.17%`) lack `gender`.
   - Missing fields will stay explicitly coded as `'Other'` / `'Unknown'` (no fabrication), meaning we can run the full multimodal + ablation workflow honestly **and** we should report both overall test metrics and a metadata-present subset breakdown to document how missingness affects multimodal gain vs `STIAtlas`.
