"""
Dataset loading, preprocessing, metadata encoding, and splitting for STIAtlas clinical dataset.
"""

import os
import re
import numpy as np
import pandas as pd
import torch
from torch.utils.data import Dataset
from torchvision import transforms
from PIL import Image
from sklearn.model_selection import train_test_split


def win_path(p):
    """Bypasses Windows MAX_PATH (260 char) limit using the extended path prefix."""
    p = os.path.abspath(p)
    if os.name == 'nt' and not p.startswith('\\\\?\\'):
        return '\\\\?\\' + p
    return p


CLASS_NAMES = [
    'Early_Syphilis',
    'Genital_Warts',
    'Herpes_Simplex',
    'Lichen_Sclerosus',
    'Molluscum_Contagiosum',
    'Tinea'
]

CLASS_DISPLAY_NAMES = {
    'Early_Syphilis': 'Early Syphilis',
    'Genital_Warts': 'Genital Warts (HPV)',
    'Herpes_Simplex': 'Herpes Simplex (HSV)',
    'Lichen_Sclerosus': 'Lichen Sclerosus',
    'Molluscum_Contagiosum': 'Molluscum Contagiosum',
    'Tinea': 'Tinea (Fungal)'
}

SITE_GROUPS = ['Genitals', 'Other Skin', 'Anus', 'Other']
GENDERS = ['Male', 'Female', 'Unknown']

TOP_ANATOMICAL_SITES = [
    'Vulva',
    'Penis',
    'Skin - general',
    'Anus',
    'Glans penis',
    'Buttock',
    'Scrotum',
    'Mouth',
    'Groin',
    'Cervix',
    'Vagina',
    'Other'
]


def clean_site_name(raw_site):
    if not isinstance(raw_site, str) or not raw_site.strip() or raw_site == 'nan':
        return 'Other'
    raw = raw_site.strip()
    for s in ['Vulva', 'Penis', 'Anus', 'Glans penis', 'Buttock', 'Scrotum', 'Mouth', 'Groin', 'Cervix', 'Vagina']:
        if s.lower() in raw.lower():
            return s
    if 'skin' in raw.lower():
        return 'Skin - general'
    return 'Other'


def encode_metadata(anatomical_site, site_group, gender):
    """
    Encodes clinical metadata into a fixed-length normalized vector (dim: 12 + 4 + 3 = 19).
    """
    clean_site = clean_site_name(anatomical_site)
    site_vec = [1.0 if clean_site == s else 0.0 for s in TOP_ANATOMICAL_SITES]
    if sum(site_vec) == 0:
        site_vec[-1] = 1.0

    sg = site_group if site_group in SITE_GROUPS else 'Other'
    sg_vec = [1.0 if sg == g else 0.0 for g in SITE_GROUPS]
    if sum(sg_vec) == 0:
        sg_vec[-1] = 1.0

    gen = gender if gender in GENDERS else 'Unknown'
    gen_vec = [1.0 if gen == g else 0.0 for g in GENDERS]
    if sum(gen_vec) == 0:
        gen_vec[-1] = 1.0

    full_vec = np.array(site_vec + sg_vec + gen_vec, dtype=np.float32)
    return full_vec


METADATA_DIM = len(TOP_ANATOMICAL_SITES) + len(SITE_GROUPS) + len(GENDERS)  # 12 + 4 + 3 = 19


def load_stiatlas_data(
    manifest_path='STI_Project/01_STIAtlas/metadata/stiatlas_manifest.csv',
    organized_dir='STI_Project/01_STIAtlas/organized'
):
    df_manifest = pd.read_csv(manifest_path)
    records = []

    for cls_name in CLASS_NAMES:
        cls_dir = os.path.join(organized_dir, cls_name)
        if not os.path.isdir(cls_dir):
            continue
        for fname in os.listdir(cls_dir):
            if fname.lower().endswith(('.jpg', '.jpeg', '.png')):
                img_id = os.path.splitext(fname)[0]
                img_path = os.path.join(cls_dir, fname)
                match = df_manifest[df_manifest['image_id'] == img_id]

                if not match.empty:
                    row = match.iloc[0]
                    site = str(row.get('anatomical_site', 'Unknown'))
                    sg = str(row.get('site_group', 'Genitals'))
                    gender = str(row.get('patient_gender', 'Unknown'))
                    desc = str(row.get('description', ''))
                else:
                    site = 'Unknown'
                    sg = 'Genitals'
                    gender = 'Unknown'
                    desc = ''

                meta_vec = encode_metadata(site, sg, gender)

                records.append({
                    'image_id': img_id,
                    'file_path': img_path,
                    'disease_class': cls_name,
                    'class_idx': CLASS_NAMES.index(cls_name),
                    'anatomical_site': site,
                    'site_group': sg,
                    'gender': gender,
                    'description': desc,
                    'meta_vector': meta_vec
                })

    df_dataset = pd.DataFrame(records)
    return df_dataset


def _build_curated_df(df, img_base, desc_col='disease_label_raw'):
    """Converts a curated manifest DataFrame into standardized image + 19-d metadata records."""
    records = []
    for _, row in df.iterrows():
        full_path = win_path(os.path.join(img_base, row['rel_image_path']))
        if 'meta_00' in row:
            meta_vec = np.array([row[f'meta_{i:02d}'] for i in range(METADATA_DIM)], dtype=np.float32)
        else:
            site = str(row.get('mapped_anatomical_site', 'Other'))
            sg = str(row.get('mapped_site_group', 'Other'))
            gender = str(row.get('mapped_gender', 'Unknown'))
            meta_vec = encode_metadata(site, sg, gender)

        cname = row['target_class']
        cidx = int(row['class_idx']) if 'class_idx' in row else CLASS_NAMES.index(cname)
        records.append({
            'image_id': str(row.get('sample_id', row.get('filename'))),
            'file_path': full_path,
            'disease_class': cname,
            'class_idx': cidx,
            'anatomical_site': str(row.get('mapped_anatomical_site', 'Other')),
            'site_group': str(row.get('mapped_site_group', 'Other')),
            'gender': str(row.get('mapped_gender', 'Unknown')),
            'description': str(row.get(desc_col, '')),
            'split_group_id': str(row.get('split_group_id', '')),
            'meta_vector': meta_vec
        })
    return pd.DataFrame(records)


def load_derm1m_splits(base_dir='STI_Project/02_Derm1M'):
    """
    Loads the curated 2,383-case Derm1M dataset with pre-established leakage-free splits
    (train: 1,668, val: 357, test: 358) and exact 19-dimensional metadata vectors.
    """
    img_base = os.path.join(base_dir, 'images')
    splits = {}
    for split_name in ['train', 'val', 'test']:
        csv_path = os.path.join(base_dir, 'manifests', 'splits', f'{split_name}.csv')
        if not os.path.exists(csv_path):
            raise FileNotFoundError(f"Missing split CSV: {csv_path}")
        splits[split_name] = _build_curated_df(pd.read_csv(csv_path), img_base, desc_col='disease_label_raw')
    return splits['train'], splits['val'], splits['test']


def load_danderm_data(base_dir='STI_Project/04_DanDerm'):
    """
    Loads the curated 61-case DanDerm clinical STI subset with 19-dimensional metadata vectors.
    """
    manifest_path = os.path.join(base_dir, 'metadata', 'danderm_sti_manifest.csv')
    if not os.path.exists(manifest_path):
        raise FileNotFoundError(f"Missing DanDerm manifest: {manifest_path}")
    return _build_curated_df(pd.read_csv(manifest_path), os.path.join(base_dir, 'images'), desc_col='clinical_caption')


def load_curated_dataset(dataset_name='derm1m_danderm'):
    """
    Convenience loader:
    - 'derm1m_danderm': Derm1M (2,383) + DanDerm clinical subset (61 into train) = 2,444 cases
    - 'derm1m': Curated Derm1M STI dataset (2,383 cases, train/val/test splits)
    - 'stiatlas': STIAtlas dataset (314 cases)
    - 'combined': Combines STIAtlas train into Derm1M train while keeping test set clean
    """
    name = dataset_name.lower()
    if name == 'derm1m_danderm':
        d_train, d_val, d_test = load_derm1m_splits()
        dd_train = load_danderm_data()
        return pd.concat([d_train, dd_train], ignore_index=True), d_val, d_test
    elif name == 'derm1m':
        return load_derm1m_splits()
    elif name == 'stiatlas':
        df = load_stiatlas_data()
        train_df, test_df = get_train_test_split(df, test_size=0.20, random_state=42)
        return train_df, None, test_df
    elif name == 'combined':
        d_train, d_val, d_test = load_derm1m_splits()
        s_df = load_stiatlas_data()
        s_train, _ = get_train_test_split(s_df, test_size=0.20, random_state=42)
        combined_train = pd.concat([d_train, s_train], ignore_index=True)
        return combined_train, d_val, d_test
    else:
        raise ValueError(f"Unknown dataset: {dataset_name}")



def get_train_test_split(df_dataset, test_size=0.20, random_state=42):
    """
    Stratified split ensuring representation of imbalanced minority classes.
    """
    train_df, test_df = train_test_split(
        df_dataset,
        test_size=test_size,
        stratify=df_dataset['class_idx'],
        random_state=random_state
    )
    return train_df.reset_index(drop=True), test_df.reset_index(drop=True)


def compute_class_weights(df_train):
    """
    Compute balanced inverse class weights to handle severe class imbalance.
    """
    counts = df_train['class_idx'].value_counts().to_dict()
    total = len(df_train)
    num_classes = len(CLASS_NAMES)
    weights = np.zeros(num_classes, dtype=np.float32)
    for c in range(num_classes):
        cnt = counts.get(c, 1)
        weights[c] = total / (num_classes * cnt)
    return torch.tensor(weights, dtype=torch.float32)


# Image transforms
TRAIN_TRANSFORM = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.RandomHorizontalFlip(p=0.5),
    transforms.RandomRotation(degrees=15),
    transforms.ColorJitter(brightness=0.15, contrast=0.15),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
])

EVAL_TRANSFORM = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225])
])


class STIDataset(Dataset):
    def __init__(self, df, transform=EVAL_TRANSFORM):
        self.df = df
        self.transform = transform

    def __len__(self):
        return len(self.df)

    def __getitem__(self, idx):
        row = self.df.iloc[idx]
        img_path = win_path(row['file_path'])
        image = Image.open(img_path).convert('RGB')
        if self.transform:
            image_tensor = self.transform(image)
        else:
            image_tensor = transforms.ToTensor()(image)

        meta_tensor = torch.tensor(row['meta_vector'], dtype=torch.float32)
        label_tensor = torch.tensor(row['class_idx'], dtype=torch.long)

        return image_tensor, meta_tensor, label_tensor, row['image_id']

