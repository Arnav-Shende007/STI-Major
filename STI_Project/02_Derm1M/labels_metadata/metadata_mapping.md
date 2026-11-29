# Metadata Mapping & Missingness Report — Phase 5

- **Date:** 2026-11-28
- **Reference Implementation Verified:** [dataset.py](file:///D:/Major%20Project/STI-Major/src/dataset.py) and [collect_stiatlas.py](file:///D:/Major%20Project/STI-Major/STI_Project/01_STIAtlas/collect_stiatlas.py)
- **Dataset Index:** [derm1m_sti_cleaned_dataset.csv](file:///D:/Major%20Project/data_v2/labels_metadata/derm1m_sti_cleaned_dataset.csv) (`2,383` images, `0` image file copies created)
- **Feature Summary CSV:** [metadata_feature_summary.csv](file:///D:/Major%20Project/data_v2/labels_metadata/metadata_feature_summary.csv)
- **Effective Counts CSV:** [metadata_effective_counts.csv](file:///D:/Major%20Project/data_v2/reports/metadata_effective_counts.csv)

---

## 1. Exact 19-Dimensional Representation Parity (`STI-Major/src/dataset.py`)

No encoders or scalers are fitted (matching `STI-Major`'s deterministic rule-based one-hot encoding, `METADATA_DIM = 19`):

| Index Range | Feature Block | Categories (Exact `STI-Major` Order) | Encoding Rule & Honest Missingness |
| :---: | :--- | :--- | :--- |
| `0..11` | `TOP_ANATOMICAL_SITES` (12) | `Vulva`, `Penis`, `Skin - general`, `Anus`, `Glans penis`, `Buttock`, `Scrotum`, `Mouth`, `Groin`, `Cervix`, `Vagina`, `Other` | Deterministic token match over `body_location`. Cutaneous non-STI sites (`foot`, `scalp`, `face`, `back`, `hand`, `leg`, `arm`, `neck`, etc.) -> `Skin - general` (`2`). Oral/lip/tongue -> `Mouth` (`7`, matching `backend_api.py`). `perineum` -> `Other` (`11`, with `site_group='Genitals'`). **Missing (`No body location information`) -> `Other` (`11`).** |
| `12..15` | `SITE_GROUPS` (4) | `Genitals`, `Other Skin`, `Anus`, `Other` | Exact `collect_stiatlas.py` `get_site_group()` priority: `Anus`/`perianal` -> `Anus` (`14`); genital tokens (`vulva`, `penis`, `glans penis`, `scrotum`, `cervix`, `vagina`, `perineum`) -> `Genitals` (`12`); other known locations -> `Other Skin` (`13`). **Missing `body_location` -> `Other` (`15`), never inferred as `Other Skin` or `Genitals`.** |
| `16..18` | `GENDERS` (3) | `Male`, `Female`, `Unknown` | `'male'` -> `Male` (`16`); `'female'` -> `Female` (`17`); `'No gender information'` or ambiguous `'male, female'` (`3` rows) -> **`Unknown` (`18`)**. |

*Note on `STI-Major` discrepancy verified during mapping:* In `STI-Major/src/dataset.py` line 56, `clean_site_name()` lists `'Penis'` before `'Glans penis'`; in Derm1M `cleaned_manifest.csv`, `'glans penis'` never appears in `body_location`, and our mapper checks `'glans penis'` before `'penis'`. Also `Derm1M`'s `age` (`72/2,383` present) and `symptoms` (`59/2,383` present) are preserved as audit columns in the CSV rather than silently appended to the 19-d vector.

---

## 2. Missingness Report & Feature Counts (`n = 2,383`)

| Feature / Block | Positive / Known Count (`n = 2,383`) | Missing / Unknown / Other Count | Known % | Train Known | Val Known | Test Known |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| `body_location` (populates `site` + `site_group`) | **697** | **1,686** (`site_group:Other`) | 29.25% | 481 | 101 | 115 |
| `gender` (`Male`: 73, `Female`: 63) | **136** | **2,247** (`2,244` missing + `3` `'male, female'`) | 5.71% | 97 | 22 | 17 |
| Both `body_location` & `gender` known | **51** | — | 2.14% | 32 | 9 | 10 |
| Any clinical metadata (`site` OR `gender`) | **782** | **1,601** (all missing) | 32.82% | 546 | 114 | 122 |
| `age` *(not in 19-d vector)* | **72** | **2,311** | 3.02% | 51 | 9 | 12 |

### Exact 19-d Feature Activations Across All `2,383` Images
- `site`: `Other` (`1,689`: `1,686` missing + `3` perineum), `Skin - general` (`443`), `Mouth` (`75`), `Penis` (`59`), `Groin` (`44`), `Vulva` (`31`), `Buttock` (`27`), `Scrotum` (`9`), `Vagina` (`4`), `Anus` (`2`), `Glans penis` (`0`), `Cervix` (`0`).
- `site_group`: `Other` (`1,686`, all missing), `Other Skin` (`588`), `Genitals` (`104`), `Anus` (`5`).
- `gender`: `Unknown` (`2,247`), `Male` (`73`), `Female` (`63`).

---

## 3. Effective Sample Counts for Planned Metadata Experiments (Phase 6–8)

Because `67.18%` (`1,601/2,383`) of images have **no** structured clinical metadata (`site:Other`, `site_group:Other`, `gender:Unknown`), downstream experiments must explicitly report effective informative counts:
- **Full-Cohort Ablations (`n = 2,383`, Train `1,668` / Val `357` / Test `358`):** Tests full dataset with honest missingness tokens (`Other` / `Unknown`); `122/358` test samples (`34.1%`) carry non-missing site or gender, while `236/358` test samples (`65.9%`) rely purely on visual features + missingness vector.
- **Metadata-Present Test Subset Evaluation (`n = 122` test / `782` total):** Evaluates multimodal vs image-only contribution specifically on cases where `body_location` or `gender` is genuinely present (`115` with site, `17` with gender, `10` with both in test).
- **Gender-Only (`Ablation A`) Caution:** Only `17 / 358` test images (`4.75%`) have known gender (`97` train, `22` val), so gender-only ablations have very small effective signal and must be interpreted accordingly.
