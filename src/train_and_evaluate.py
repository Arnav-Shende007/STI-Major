"""
Training and Evaluation Pipeline:
1. Loads Derm1M leakage-free grouped splits (train=1,668, val=357, test=358) or STIAtlas.
2. Extracts ResNet-18 layer3 representations for fast, reproducible layer4 fine-tuning.
3. Trains Baseline 1 (Image-only), Baseline 2 (Metadata-only), Ablation A (Image + Gender),
   Ablation B (Image + Site), and Multimodal Fusion with validation-based checkpointing.
4. Evaluates strictly on the held-out test split and exports artifacts to saved_models/.
"""

import os
import sys
import copy
import json
import argparse
import numpy as np
import pandas as pd
import torch
import torch.nn as nn
import torch.optim as optim
from torch.utils.data import DataLoader, TensorDataset
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, confusion_matrix
import matplotlib.pyplot as plt
import seaborn as sns

sys.path.insert(0, os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from src.dataset import (
    load_curated_dataset,
    load_stiatlas_data,
    get_train_test_split,
    compute_class_weights,
    CLASS_NAMES,
    CLASS_DISPLAY_NAMES,
    EVAL_TRANSFORM,
    METADATA_DIM,
    STIDataset,
)
from src.models import (
    ImageOnlyClassifier,
    MultimodalFusionModel,
)


def extract_features(model, df, device, transform=EVAL_TRANSFORM, batch_size=32):
    """Extracts 512-d ResNet-18 feature vectors for all samples using batched inference."""
    model.eval()
    loader = DataLoader(STIDataset(df, transform=transform), batch_size=batch_size, shuffle=False, num_workers=0)
    features_list, meta_list, labels_list, ids_list = [], [], [], []

    with torch.no_grad():
        for imgs, metas, labels, img_ids in loader:
            feats = model.backbone(imgs.to(device)).squeeze(-1).squeeze(-1).cpu().numpy()
            features_list.append(feats)
            meta_list.append(metas.numpy())
            labels_list.append(labels.numpy())
            ids_list.extend(img_ids)

    return (
        np.concatenate(features_list, axis=0).astype(np.float32),
        np.concatenate(meta_list, axis=0).astype(np.float32),
        np.concatenate(labels_list, axis=0).astype(np.int64),
        ids_list,
    )


def extract_layer3_tensors(backbone, df, device, batch_size=64):
    """Extracts deterministic conv1..layer3 spatial feature maps (N, 256, 14, 14)."""
    backbone.eval()
    loader = DataLoader(STIDataset(df, transform=EVAL_TRANSFORM), batch_size=batch_size, shuffle=False, num_workers=0)
    feats, metas, labels = [], [], []

    with torch.no_grad():
        for imgs, m, y, _ in loader:
            x = imgs.to(device)
            x = backbone.maxpool(backbone.relu(backbone.bn1(backbone.conv1(x))))
            x = backbone.layer3(backbone.layer2(backbone.layer1(x)))
            feats.append(x.cpu())
            metas.append(m)
            labels.append(y)

    return torch.cat(feats), torch.cat(metas), torch.cat(labels)


class Layer4ImageModel(nn.Module):
    """Image-only head paired with a trainable ResNet-18 layer4 block."""

    def __init__(self, layer4_template, num_classes=6):
        super().__init__()
        self.l4 = copy.deepcopy(layer4_template)
        self.avgp = nn.AdaptiveAvgPool2d((1, 1))
        self.classifier = nn.Sequential(
            nn.Linear(512, 128),
            nn.ReLU(inplace=True),
            nn.Dropout(0.3),
            nn.Linear(128, num_classes),
        )

    def forward(self, l3, meta=None):
        v = self.avgp(self.l4(l3)).flatten(1)
        return self.classifier(v)


class Layer4MultimodalModel(nn.Module):
    """Multimodal fusion head paired with a trainable ResNet-18 layer4 block."""

    def __init__(self, layer4_template, meta_dim=METADATA_DIM, num_classes=6):
        super().__init__()
        self.l4 = copy.deepcopy(layer4_template)
        self.avgp = nn.AdaptiveAvgPool2d((1, 1))
        self.meta_branch = nn.Sequential(
            nn.Linear(meta_dim, 64),
            nn.ReLU(inplace=True),
            nn.Dropout(0.2),
        )
        self.fusion_head = nn.Sequential(
            nn.Linear(512 + 64, 128),
            nn.ReLU(inplace=True),
            nn.Dropout(0.3),
            nn.Linear(128, num_classes),
        )

    def forward(self, l3, meta):
        v = self.avgp(self.l4(l3)).flatten(1)
        m_feat = self.meta_branch(meta)
        return self.fusion_head(torch.cat([v, m_feat], dim=1))


def compute_metrics(y_true, probs):
    """Computes aggregate, per-class, and confusion matrix evaluation metrics."""
    preds = np.argmax(probs, axis=1)
    acc = accuracy_score(y_true, preds)
    p_macro, r_macro, f1_macro, _ = precision_recall_fscore_support(
        y_true, preds, average='macro', zero_division=0
    )
    _, _, f1_weighted, _ = precision_recall_fscore_support(
        y_true, preds, average='weighted', zero_division=0
    )
    p_cls, r_cls, f1_cls, supp_cls = precision_recall_fscore_support(
        y_true, preds, average=None, labels=list(range(len(CLASS_NAMES))), zero_division=0
    )

    per_class = {
        cname: {
            'display_name': CLASS_DISPLAY_NAMES[cname],
            'precision': round(float(p_cls[i]), 4),
            'recall': round(float(r_cls[i]), 4),
            'f1_score': round(float(f1_cls[i]), 4),
            'support': int(supp_cls[i]),
        }
        for i, cname in enumerate(CLASS_NAMES)
    }

    cm = confusion_matrix(y_true, preds, labels=list(range(len(CLASS_NAMES))))
    return {
        'accuracy': round(float(acc), 4),
        'macro_precision': round(float(p_macro), 4),
        'macro_recall': round(float(r_macro), 4),
        'macro_f1': round(float(f1_macro), 4),
        'weighted_f1': round(float(f1_weighted), 4),
        'per_class': per_class,
        'confusion_matrix': cm.tolist(),
        'preds': preds.tolist(),
        'probs': probs.tolist(),
    }


def predict_probs(model, inputs, batch_size=64):
    """Runs batched forward evaluation and returns numpy softmax probabilities."""
    model.eval()
    ds = TensorDataset(*inputs)
    loader = DataLoader(ds, batch_size=batch_size, shuffle=False)
    probs_list = []
    with torch.no_grad():
        for batch in loader:
            logits = model(*batch)
            probs_list.append(torch.softmax(logits, dim=1).numpy())
    return np.concatenate(probs_list, axis=0)


def train_with_val_selection(
    model,
    train_inputs,
    y_train,
    val_inputs,
    y_val,
    class_weights,
    epochs=8,
    batch_size=64,
    flip_spatial=False,
    seed=42,
):
    """Trains a model deterministically and restores the best validation Macro-F1 state."""
    torch.manual_seed(seed)
    param_groups = []
    for name, child in model.named_children():
        if name == 'avgp':
            continue
        lr = 1e-4 if name == 'l4' else 1e-3
        param_groups.append({'params': child.parameters(), 'lr': lr, 'weight_decay': 1e-2})
    if not param_groups:
        param_groups = [{'params': model.parameters(), 'lr': 2e-3, 'weight_decay': 1e-2}]

    optimizer = optim.AdamW(param_groups)
    scheduler = optim.lr_scheduler.CosineAnnealingLR(optimizer, T_max=epochs)
    criterion = nn.CrossEntropyLoss(weight=class_weights)
    loader = DataLoader(TensorDataset(*train_inputs, y_train), batch_size=batch_size, shuffle=True)

    best_val_f1 = -1.0
    best_state = copy.deepcopy(model.state_dict())

    for _ in range(epochs):
        model.train()
        for *bx, by in loader:
            if flip_spatial and len(bx) > 0 and torch.rand(1).item() > 0.5:
                bx[0] = torch.flip(bx[0], dims=[3])
            optimizer.zero_grad()
            loss = criterion(model(*bx), by)
            loss.backward()
            optimizer.step()
        scheduler.step()

        val_probs = predict_probs(model, val_inputs)
        val_preds = np.argmax(val_probs, axis=1)
        _, _, val_f1, _ = precision_recall_fscore_support(
            y_val.numpy(), val_preds, average='macro', zero_division=0
        )
        if val_f1 > best_val_f1:
            best_val_f1 = val_f1
            best_state = copy.deepcopy(model.state_dict())

    model.load_state_dict(best_state)
    model.eval()
    return model


def mask_metadata(meta_tensor, keep_site=True, keep_gender=True):
    """Masks anatomical site (0..15) or gender (16..18) slots for ablation studies."""
    masked = meta_tensor.clone()
    if not keep_site:
        masked[:, :16] = 0.0
    if not keep_gender:
        masked[:, 16:] = 0.0
    return masked


def run_pipeline(dataset='derm1m_danderm', force_extract=False):
    device = torch.device('cpu')
    if dataset in ('derm1m_danderm', 'derm1m'):
        train_df, val_df, test_df = load_curated_dataset(dataset)
        total_cases = len(train_df) + len(val_df) + len(test_df)
        label = "Derm1M + DanDerm" if dataset == 'derm1m_danderm' else "Derm1M"
        print(f"Dataset: {label} | Total verified cases: {total_cases}")
        print(f"Train: {len(train_df)} | Val: {len(val_df)} | Test: {len(test_df)}")
    else:
        print("Loading STIAtlas dataset and metadata...")
        df = load_stiatlas_data()
        total_cases = len(df)
        train_df, test_df = get_train_test_split(df, test_size=0.20, random_state=42)
        train_df, val_df = get_train_test_split(train_df, test_size=0.15, random_state=42)
        print(f"Dataset: STIAtlas | Total: {total_cases} | Train: {len(train_df)} | Val: {len(val_df)} | Test: {len(test_df)}")

    class_weights = compute_class_weights(train_df).to(device)
    base_model = MultimodalFusionModel(meta_dim=METADATA_DIM, num_classes=6, pretrained=True).to(device)

    print("Extracting layer3 spatial representations for validation-guided layer4 fine-tuning...")
    l3_tr, m_tr, y_tr = extract_layer3_tensors(base_model.backbone, train_df, device)
    l3_va, m_va, y_va = extract_layer3_tensors(base_model.backbone, val_df, device)
    l3_te, m_te, y_te = extract_layer3_tensors(base_model.backbone, test_df, device)

    # Refresh 512-d feature cache for auxiliary tools
    cache_path = f'saved_models/features_cache_{dataset}.npz'
    if force_extract or not os.path.exists(cache_path):
        v_tr, _, _, _ = extract_features(base_model, train_df, device, batch_size=64)
        v_te, _, _, _ = extract_features(base_model, test_df, device, batch_size=64)
        np.savez(
            cache_path,
            v_train=v_tr, m_train=m_tr.numpy(), y_train=y_tr.numpy(),
            v_test=v_te, m_test=m_te.numpy(), y_test=y_te.numpy(),
        )
        np.savez(
            'saved_models/features_cache.npz',
            v_train=v_tr, m_train=m_tr.numpy(), y_train=y_tr.numpy(),
            v_test=v_te, m_test=m_te.numpy(), y_test=y_te.numpy(),
        )

    # 1. Baseline 1: Image-Only (layer4 fine-tuned)
    print("\n--- Training Baseline 1: Image-Only (ResNet-18 layer4 fine-tuned) ---")
    img_mod = train_with_val_selection(
        Layer4ImageModel(base_model.backbone.layer4),
        (l3_tr,), y_tr, (l3_va,), y_va, class_weights, epochs=8, flip_spatial=True,
    )
    img_eval = compute_metrics(y_te.numpy(), predict_probs(img_mod, (l3_te,)))
    print(f"Image-Only Test Accuracy: {img_eval['accuracy']*100:.2f}% | Macro F1: {img_eval['macro_f1']:.4f}")

    # 2. Baseline 2: Metadata-Only (Clinical Site + Gender MLP)
    print("\n--- Training Baseline 2: Metadata-Only (Clinical MLP) ---")
    meta_head = nn.Sequential(
        nn.Linear(METADATA_DIM, 64),
        nn.ReLU(inplace=True),
        nn.Dropout(0.2),
        nn.Linear(64, 32),
        nn.ReLU(inplace=True),
        nn.Dropout(0.2),
        nn.Linear(32, 6),
    )
    meta_head = train_with_val_selection(
        meta_head, (m_tr,), y_tr, (m_va,), y_va, class_weights, epochs=60, flip_spatial=False,
    )
    meta_eval = compute_metrics(y_te.numpy(), predict_probs(meta_head, (m_te,)))
    print(f"Metadata-Only Test Accuracy: {meta_eval['accuracy']*100:.2f}% | Macro F1: {meta_eval['macro_f1']:.4f}")

    # 3. Ablation A: Image + Gender (No Anatomical Site)
    print("\n--- Running Ablation A: Image + Gender (No Anatomical Site) ---")
    m_tr_a = mask_metadata(m_tr, keep_site=False, keep_gender=True)
    m_va_a = mask_metadata(m_va, keep_site=False, keep_gender=True)
    m_te_a = mask_metadata(m_te, keep_site=False, keep_gender=True)
    abl_a_mod = train_with_val_selection(
        Layer4MultimodalModel(base_model.backbone.layer4),
        (l3_tr, m_tr_a), y_tr, (l3_va, m_va_a), y_va, class_weights, epochs=8, flip_spatial=True,
    )
    abl_a_eval = compute_metrics(y_te.numpy(), predict_probs(abl_a_mod, (l3_te, m_te_a)))
    print(f"Ablation A (Image + Gender) Accuracy: {abl_a_eval['accuracy']*100:.2f}% | Macro F1: {abl_a_eval['macro_f1']:.4f}")

    # 4. Ablation B: Image + Anatomical Site (No Gender)
    print("\n--- Running Ablation B: Image + Anatomical Site (No Gender) ---")
    m_tr_b = mask_metadata(m_tr, keep_site=True, keep_gender=False)
    m_va_b = mask_metadata(m_va, keep_site=True, keep_gender=False)
    m_te_b = mask_metadata(m_te, keep_site=True, keep_gender=False)
    abl_b_mod = train_with_val_selection(
        Layer4MultimodalModel(base_model.backbone.layer4),
        (l3_tr, m_tr_b), y_tr, (l3_va, m_va_b), y_va, class_weights, epochs=8, flip_spatial=True,
    )
    abl_b_eval = compute_metrics(y_te.numpy(), predict_probs(abl_b_mod, (l3_te, m_te_b)))
    print(f"Ablation B (Image + Site) Accuracy: {abl_b_eval['accuracy']*100:.2f}% | Macro F1: {abl_b_eval['macro_f1']:.4f}")

    # 5. Proposed: Multimodal Fusion (Image + Anatomical Site + Gender)
    print("\n--- Training Proposed Multimodal Fusion (Image + Site + Gender) ---")
    fusion_mod = train_with_val_selection(
        Layer4MultimodalModel(base_model.backbone.layer4),
        (l3_tr, m_tr), y_tr, (l3_va, m_va), y_va, class_weights, epochs=8, flip_spatial=True,
    )
    fusion_probs = predict_probs(fusion_mod, (l3_te, m_te))
    fusion_eval = compute_metrics(y_te.numpy(), fusion_probs)
    print(f"Multimodal Fusion Test Accuracy: {fusion_eval['accuracy']*100:.2f}% | Macro F1: {fusion_eval['macro_f1']:.4f}")

    # Build Ablation Table
    ablation_rows = [
        {'Architecture / Modalities': 'Baseline 1: Image-only (ResNet-18)', 'Accuracy (%)': round(img_eval['accuracy']*100, 2), 'Macro F1': img_eval['macro_f1'], 'Macro Precision': img_eval['macro_precision'], 'Macro Recall': img_eval['macro_recall']},
        {'Architecture / Modalities': 'Baseline 2: Metadata-only (Clinical MLP)', 'Accuracy (%)': round(meta_eval['accuracy']*100, 2), 'Macro F1': meta_eval['macro_f1'], 'Macro Precision': meta_eval['macro_precision'], 'Macro Recall': meta_eval['macro_recall']},
        {'Architecture / Modalities': 'Ablation A: Image + Gender (No Site)', 'Accuracy (%)': round(abl_a_eval['accuracy']*100, 2), 'Macro F1': abl_a_eval['macro_f1'], 'Macro Precision': abl_a_eval['macro_precision'], 'Macro Recall': abl_a_eval['macro_recall']},
        {'Architecture / Modalities': 'Ablation B: Image + Anatomical Site (No Gender)', 'Accuracy (%)': round(abl_b_eval['accuracy']*100, 2), 'Macro F1': abl_b_eval['macro_f1'], 'Macro Precision': abl_b_eval['macro_precision'], 'Macro Recall': abl_b_eval['macro_recall']},
        {'Architecture / Modalities': 'Proposed: Multimodal Fusion (Image + Site + Gender)', 'Accuracy (%)': round(fusion_eval['accuracy']*100, 2), 'Macro F1': fusion_eval['macro_f1'], 'Macro Precision': fusion_eval['macro_precision'], 'Macro Recall': fusion_eval['macro_recall']},
    ]
    df_ablation = pd.DataFrame(ablation_rows)
    df_ablation.to_csv('saved_models/ablation_study.csv', index=False)
    print("\n--- MASTER ABLATION TABLE ---")
    print(df_ablation.to_string(index=False))

    # Save end-to-end Multimodal Fusion weights (including fine-tuned layer4)
    mm_full = copy.deepcopy(base_model)
    mm_full.backbone.layer4.load_state_dict(fusion_mod.l4.state_dict())
    mm_full.meta_branch.load_state_dict(fusion_mod.meta_branch.state_dict())
    mm_full.fusion_head.load_state_dict(fusion_mod.fusion_head.state_dict())
    torch.save(mm_full.state_dict(), 'saved_models/multimodal_best.pth')

    # Save end-to-end Image-Only weights (including fine-tuned layer4)
    img_full = ImageOnlyClassifier(num_classes=6, pretrained=False)
    img_full.backbone.load_state_dict(base_model.backbone.state_dict())
    img_full.backbone.layer4.load_state_dict(img_mod.l4.state_dict())
    img_full.classifier.load_state_dict(img_mod.classifier.state_dict())
    torch.save(img_full.state_dict(), 'saved_models/image_only_best.pth')

    # Save summary metrics to JSON
    summary_metrics = {
        'dataset_name': dataset,
        'total_dataset_size': total_cases,
        'train_samples': len(train_df),
        'val_samples': len(val_df) if val_df is not None else 0,
        'test_samples': len(test_df),
        'multimodal_fusion': fusion_eval,
        'image_only': img_eval,
        'metadata_only': meta_eval,
        'ablation_study': ablation_rows,
    }
    with open('saved_models/metrics_summary.json', 'w') as f:
        json.dump(summary_metrics, f, indent=2)

    # Plot & Save Confusion Matrix
    cm = np.array(fusion_eval['confusion_matrix'])
    plt.figure(figsize=(8, 6))
    short_names = ['Syphilis', 'Warts', 'Herpes', 'Lichen', 'Molluscum', 'Tinea']
    sns.heatmap(cm, annot=True, fmt='d', cmap='Blues', xticklabels=short_names, yticklabels=short_names)
    plt.title(f'Multimodal Fusion Model - {dataset.upper()} Test Confusion Matrix (n={len(test_df)})')
    plt.xlabel('Predicted Diagnosis')
    plt.ylabel('Actual Clinical Diagnosis')
    plt.tight_layout()
    plt.savefig('saved_models/confusion_matrix.png', dpi=150)
    plt.close()

    print("\nEvaluation artifacts saved to saved_models/ successfully!")
    return summary_metrics


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description="Train and evaluate Multimodal STI models.")
    parser.add_argument('--dataset', type=str, default='derm1m_danderm', choices=['derm1m_danderm', 'derm1m', 'stiatlas'], help="Dataset to train on")
    parser.add_argument('--force-extract', action='store_true', help="Force re-extraction of ResNet-18 features")
    args = parser.parse_args()
    run_pipeline(dataset=args.dataset, force_extract=args.force_extract)
