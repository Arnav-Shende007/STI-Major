# Individual Review of Excluded `condyloma lata` Cases (27 Records in Approved Archives)

- **Decision Applied:** Kept **100% EXCLUDED** from the primary `2,383`-image 6-class dataset ([condyloma_lata_excluded_candidates.csv](file:///D:/Major%20Project/data_v2/labels_metadata/condyloma_lata_excluded_candidates.csv)).
- **Clinical Rationale:** *Condyloma lata* are flat, moist mucocutaneous papules/plaques of **secondary syphilis** (*Treponema pallidum*), NOT HPV-induced *condyloma acuminatum* (`Genital_Warts`).
- **Scope:** Of `36` total `condyloma lata` rows in `Derm1M_v2_pretrain.csv`, **`27`** belong to the three approved archives (`edu`: 14, `pubmed`: 11, `note`: 2).

## Summary of Individual Review (`27` Cases)

- **Eligible Clinical Photograph Candidates for `Early_Syphilis` (`22` unique clinical cases + `2` duplicate pairs = `24` unique if deduplicated):**
  - Clean textbook & PubMed clinical lesion photographs whose captions explicitly diagnose *condyloma lata* / *secondary syphilis* (vulvar, perianal, penile, perineal, tongue, buttocks, umbilicus, chest, popliteal fossa).
- **Recommended to Keep Excluded Even Under Reassignment (`3` records):**
  1. `pubmed/62_56_PMC9823193_13555_2022_855_Fig3_HTML_2.png` (`224×166`): **Dermoscopy** image (*"white round structures—arrowheads—and dotted/glomerular vessels"*), not a clinical macro photograph.
  2. `edu/Habif, Thomas P. - Clinical Dermatology (5th ed.)  -Elsevier Health Sciences-部分1_00411_23399.png` (`487×512`): Near-duplicate of `edu/Thomas P. Habif MD - Clinical Dermatology, 5th Edition-Mosby (2009)_00412_02413.png` (`488×512`).
  3. `note/Richard Ashton, Barbara Leppard, Hywel Cooper - Differential Diagnosis in Dermatology-CRC Press (2014)_00361_03841_0.png` (`327×424`): Near-duplicate of `edu/Richard Ashton..._03845.png` (`328×425`), and note its caption describes *both* primary chancre and condylomata lata (still `Early_Syphilis`, but composite).

## Complete Table of the 27 Cases for User Review

| # | Filename | Size | Raw Label | Review Assessment |
| :---: | :--- | :---: | :--- | :--- |
| 1 | `note/Sewon-Kang-Fitzpatrick’s-...-part7_00186_00745_0.png` | 363×511 | `condyloma` | Eligible clinical photo (`Condyloma lata in a female`) |
| 2 | `pubmed/26_51_PMC6896382_IJSTD_40_165_g001_0.png` | 278×254 | `condyloma` | Eligible clinical photo (penile condylomata lata) |
| 3 | `edu/Thomas P. Habif MD - Clinical Dermatology..._02413.png` | 488×512 | `condyloma` | Eligible clinical photo (perianal condylomata lata; canonical of pair w/ #10) |
| 4 | `pubmed/be_86_PMC6986118_IJD_65_74_g002.png` | 512×384 | `condyloma` | Eligible clinical photo (12yo girl; same PMC6986118 paper as #15, #16) |
| 5 | `pubmed/37_63_PMC7941015_gr2_0.jpg` | 351×302 | `condyloma` | Eligible clinical photo (chest; same PMC7941015 paper as #7, #17, #20) |
| 6 | `pubmed/3d_ae_PMC7528198_gr1.png` | 512×456 | `condyloma` | Eligible clinical photo (perianal condyloma lata) |
| 7 | `pubmed/37_63_PMC7941015_gr2_1.jpg` | 346×300 | `condyloma` | Eligible clinical photo (umbilicus; PMC7941015) |
| 8 | `edu/(Eğitim Tanrısı) George Laskaris..._01019.png` | 512×341 | `condyloma` | Eligible clinical photo (perianal condylomata lata) |
| 9 | `edu/Richard Ashton..._00361_03845.png` | 328×425 | `condyloma, syphilis` | Eligible clinical photo (chancre + condylomata lata; canonical of pair w/ #27) |
| 10 | `edu/Habif, Thomas P..._00411_23399.png` | 487×512 | `condyloma` | **Keep excluded (duplicate of #3)** |
| 11 | `edu/临床常见皮肤病与性病彩色图谱OCR_00215_10649.png` | 388×512 | `condyloma` | Eligible clinical photo (`Secondary syphilis - Condyloma lata`) |
| 12 | `edu/Illustrated-Manual-of-Pediatric-Dermatology..._08456.png` | 377×512 | `condyloma` | Eligible clinical photo (`Secondary syphilis - condylomata lata`) |
| 13 | `edu/临床常见皮肤病与性病彩色图谱OCR_00215_10641.png` | 512×386 | `condyloma` | Eligible clinical photo (`Secondary syphilis - Condyloma lata`) |
| 14 | `edu/Sewon-Kang-Fitzpatrick’s-..._00186_00743.png` | 448×311 | `condyloma` | Eligible clinical photo (perineum condyloma lata) |
| 15 | `pubmed/be_86_PMC6986118_IJD_65_74_g003.png` | 384×512 | `condyloma` | Eligible clinical photo (14yo girl; PMC6986118) |
| 16 | `pubmed/be_86_PMC6986118_IJD_65_74_g001.png` | 384×512 | `condyloma` | Eligible clinical photo (5yo girl; PMC6986118) |
| 17 | `pubmed/37_63_PMC7941015_gr2_2.jpg` | 287×298 | `condyloma` | Eligible clinical photo (popliteal fossa; PMC7941015) |
| 18 | `edu/Sewon-Kang-Fitzpatrick’s-..._00186_00744.png` | 448×299 | `condyloma` | Eligible clinical photo (buttocks condyloma lata) |
| 19 | `pubmed/62_56_PMC9823193_13555_2022_855_Fig3_HTML_2.png` | 224×166 | `condyloma` | **Keep excluded (dermoscopy, not clinical photo)** |
| 20 | `pubmed/37_63_PMC7941015_gr1.png` | 374×512 | `condyloma` | Eligible clinical photo (vulva; PMC7941015) |
| 21 | `edu/Paul Schneiderman..._00528_14895.png` | 473×280 | `condyloma` | Eligible clinical photo (`Condylomata lata`) |
| 22 | `pubmed/1e_03_PMC9869822_40257_2022_755_Fig4_HTML.png` | 497×512 | `condyloma` | Eligible clinical photo (anus condyloma lata) |
| 23 | `edu/978-3-642-76200-0_00084_01430.png` | 461×460 | `condyloma` | Eligible clinical photo (genital condyloma latum) |
| 24 | `edu/978-3-642-97931-6_00280_05528.png` | 394×512 | `condyloma` | Eligible clinical photo (`Condylomata lata: Secondary syphilis`) |
| 25 | `edu/Christopher E. M. Griffiths..._00093_00390.png` | 356×237 | `condyloma` | Eligible clinical photo (perianal condylomata lata) |
| 26 | `edu/(Eğitim Tanrısı) George Laskaris..._00252_01020.png` | 512×341 | `condyloma` | Eligible clinical photo (tongue condyloma lata) |
| 27 | `note/Richard Ashton..._00361_03841_0.png` | 327×424 | `condyloma, syphilis` | **Keep excluded (duplicate of #9)** |
