
export const trainingStages = [
  {
    title: 'Collect and verify clinical images', detail: 'Curated Derm1M (2,383 images across PubMed, Edu, Note) and DanDerm Clinical Atlas (61 verified STI cases) are audited into six target labels (2,444 total verified images; 27 condyloma lata cases excluded). Metadata mapping produces exact 19-dimensional anatomical site, site group and gender vectors.',
    input: 'Curated Derm1M + DanDerm images and manifests', output: '2,444 verified clinical records with 19-d metadata', source: 'STI_Project/02_Derm1M · STI_Project/04_DanDerm · src/dataset.py',
  },
  {
    title: 'Split the cohort and weight classes', detail: 'Leakage-free StratifiedGroupKFold (Derm1M 70/15/15) plus DanDerm training additions partition the cohort into 1,729 train, 357 validation and 358 held-out test cases across grouped article/page/plate clusters and perceptual hashes (dHash/pHash). Inverse-frequency weights address class imbalance.',
    input: 'Grouped cohort manifests', output: '1,729 train · 357 val · 358 test splits with class weights', source: 'STI_Project/02_Derm1M/manifests/splits · STI_Project/04_DanDerm · src/dataset.py',
  },
  {
    title: 'Extract and represent features', detail: 'Evaluation transforms normalize RGB images (224×224) for ResNet-18, producing spatial and 512-value visual representations paired with the 19 one-hot clinical metadata inputs.',
    input: 'Photographs and 19-d categorical metadata', output: 'Visual feature representations, metadata tensors and class labels', source: 'src/dataset.py · saved_models/features_cache_derm1m_danderm.npz',
  },
  {
    title: 'Train and compare configurations', detail: 'The pipeline trains image-only, metadata-only and multimodal heads, plus two ablations removing either site or gender, selecting checkpoints using the 357-sample validation split. Multimodal fusion projects metadata to 64 values and concatenates with 512 visual features (576-d).',
    input: 'Training features, validation split and class weights', output: 'Model checkpoints and 576-value fusion representation', source: 'src/models.py · src/train_and_evaluate.py',
  },
  {
    title: 'Evaluate and export artifacts', detail: 'Each configuration is evaluated on the 358 strictly held-out test cases. The script exports aggregate and per-class metrics, the ablation comparison, confusion matrix and model weights used by Flask.',
    input: 'Selected checkpoints and 358 held-out test cases', output: 'Checkpoints, metrics JSON, comparison CSV and confusion matrix', source: 'saved_models · GET /api/metrics', link: { page: 'benchmarks', label: 'View model benchmarks' },
  },
];

export const surveillanceStages = [
  {
    title: 'Collect CDC GISP surveillance data', detail: 'The project retains 2,511 CDC GISP records (2000–2023 across 31 U.S. geographies) for historical gonococcal resistance surveillance. These records follow Neisseria gonorrhoeae alongside pathogen-specific clinical guidelines.',
    input: 'CDC GISP source reports', output: 'Source manifest and 2,511 historical observations', source: 'STI_Project/03_GISP/raw · STI_Project/03_GISP/metadata',
  },
  {
    title: 'Review and structure observations', detail: 'The project stores manual verification records and a resistance CSV keyed by year, geography and antimicrobial. The service aggregates annual observations into drug series for the chart.',
    input: 'Extracted observations and verification records', output: 'gisp_resistance_data.csv and yearly drug series', source: 'src/treatment_amr.py · GET /api/amr-trends', link: { page: 'amr', label: 'View AMR trends' },
  },
  {
    title: 'Score and rank research candidates', detail: 'The service uses GISP lookup values where a candidate has an active GISP link and pathogen-specific literature baselines otherwise (such as T. pallidum macrolide resistance). It combines baseline efficacy, current resistance, positive five-year change and contraindication penalties.',
    input: 'Condition, surveillance year, allergy and pregnancy flags', output: 'Ranked candidates with penalties and rationale', source: 'src/treatment_amr.py · POST /api/recommendations', link: { page: 'amr', label: 'Open research simulator' },
  },
];
