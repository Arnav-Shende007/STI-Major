
export const SITES = [
  'Oral Mucosa / Lip (Perioral)',
  'Cutaneous Skin - General (Trunk & Limbs)',
  'Upper Body / Torso (Chest & Back)',
  'Flexural Fold / Inguinal (Upper Thigh)',
  'Mucocutaneous Transition Zone',
  'Perianal Mucocutaneous Zone',
  'General Dermal Region',
];

export const CONDITIONS = {
  Early_Syphilis: 'Early syphilis',
  Genital_Warts: 'Genital warts (HPV)',
  Herpes_Simplex: 'Herpes simplex (HSV)',
  Lichen_Sclerosus: 'Lichen sclerosus',
  Molluscum_Contagiosum: 'Molluscum contagiosum',
  Tinea: 'Tinea',
};

export const YEARS = Array.from({ length: 24 }, (_, index) => 2023 - index);

export const DEFAULT_CONTEXT = {
  site: SITES[0],
  gender: 'Unknown',
  year: 2023,
  allergy: false,
  pregnancy: false,
};

export function casePayload(context, source) {
  return {
    case_id: source.id,
    // Flask falls back to a preset for data URLs of 100 characters or fewer.
    // Its base64 decoder ignores the space padding needed for tiny raster files.
    image_base64: source.image?.padEnd(101) ?? null,
    clean_site: context.site,
    gender: context.gender,
    surveillance_year: context.year,
    penicillin_allergic: context.allergy,
    is_pregnant: context.pregnancy,
  };
}

export function simulationPayload({ condition, year, allergy, pregnancy }) {
  return { condition, year, penicillin_allergic: allergy, is_pregnant: pregnancy };
}
