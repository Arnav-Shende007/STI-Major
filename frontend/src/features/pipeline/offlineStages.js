
export const trainingStages = [
  {
    title: 'Collect and verify clinical images', detail: 'STIAtlas photographs are reviewed and organized into six target labels. The dataset loader joins files to the image manifest and reads anatomical site, site group and recorded gender.',
    input: 'Organized STIAtlas images and stiatlas_manifest.csv', output: 'Labeled clinical image records with metadata', source: 'STI_Project/01_STIAtlas · src/dataset.py',
  },
  {
    title: 'Split the cohort and weight classes', detail: 'The training script uses a stratified 80/20 split with seed 42. Inverse-frequency weights are computed from the training subset to account for class imbalance.',
    input: 'Labeled cohort', output: 'Training and held-out cohorts with class weights', source: 'src/dataset.py · src/train_and_evaluate.py',
  },
  {
    title: 'Extract and cache features', detail: 'Evaluation transforms normalize the RGB image for ResNet-18. The backbone produces a 512-value visual feature vector. The dataset also produces 19 one-hot metadata inputs.',
    input: 'Photographs and categorical metadata', output: 'Cached visual vectors, metadata and labels', source: 'src/dataset.py · saved_models/features_cache.npz',
  },
  {
    title: 'Train and compare configurations', detail: 'The script trains image-only, metadata-only and multimodal heads, plus two ablations that remove either site or gender. The multimodal head projects metadata to 64 values and concatenates those with 512 visual features.',
    input: 'Training features and class weights', output: 'Model heads and a 576-value fusion representation', source: 'src/models.py · src/train_and_evaluate.py',
  },
  {
    title: 'Evaluate and export artifacts', detail: 'Each configuration is evaluated on held-out cases. The script exports aggregate and per-class metrics, the ablation comparison, confusion matrix and model weights used by Flask.',
    input: 'Trained heads and held-out features', output: 'Checkpoints, metrics JSON, comparison CSV and confusion matrix', source: 'saved_models · GET /api/metrics', link: { page: 'benchmarks', label: 'View model benchmarks' },
  },
];

export const surveillanceStages = [
  {
    title: 'Collect CDC GISP surveillance data', detail: 'The project retains source reports and a manifest for its historical gonococcal resistance dataset. These records follow Neisseria gonorrhoeae, an organism outside the lesion classifier’s six labels.',
    input: 'CDC GISP source reports', output: 'Source manifest and historical observations', source: 'STI_Project/03_GISP/raw · STI_Project/03_GISP/metadata',
  },
  {
    title: 'Review and structure observations', detail: 'The project stores manual verification records and a resistance CSV keyed by year and antimicrobial. The service aggregates observations into annual drug series for the chart.',
    input: 'Extracted observations and verification records', output: 'Resistance CSV and yearly drug series', source: 'src/treatment_amr.py · GET /api/amr-trends', link: { page: 'amr', label: 'View AMR trends' },
  },
  {
    title: 'Score and rank research candidates', detail: 'The service uses GISP lookup values where a candidate has a supported mapping and configured literature values otherwise. It combines baseline efficacy, current resistance, positive five-year change and contraindication penalties, then sorts by suitability score.',
    input: 'Condition, surveillance year, allergy and pregnancy flags', output: 'Ranked candidates with penalties and rationale', source: 'src/treatment_amr.py · POST /api/recommendations', link: { page: 'amr', label: 'Open research simulator' },
  },
];
