export type HatId =
  | 'none'
  | 'press_badge'
  | 'police_cap'
  | 'student_headband'
  | 'panjabi_cap'
  | 'neta_shades';

export interface HatOption {
  id: HatId;
  label: string;
  banglaLabel: string;
}

export const HAT_OPTIONS: readonly HatOption[] = [
  { id: 'none', label: 'None', banglaLabel: 'খালি মাথা' },
  { id: 'press_badge', label: 'PRESS Badge', banglaLabel: 'প্রেস ব্যাজ' },
  { id: 'police_cap', label: 'Police Cap', banglaLabel: 'পুলিশ ক্যাপ' },
  { id: 'student_headband', label: 'Student Headband', banglaLabel: 'ছাত্র ব্যান্ড' },
  { id: 'panjabi_cap', label: 'Panjabi Cap', banglaLabel: 'পাঞ্জাবি টুপি' },
  { id: 'neta_shades', label: 'Neta Shades', banglaLabel: 'নেতা চশমা' },
] as const;

const VALID_HAT_IDS = new Set<string>(HAT_OPTIONS.map((h) => h.id));

export function isValidHatId(value: unknown): value is HatId {
  return typeof value === 'string' && VALID_HAT_IDS.has(value);
}
