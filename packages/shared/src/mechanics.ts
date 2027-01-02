import type { RoleId } from './index.js';
import {
  INTERACTABLES,
  type InteractableDef,
  type ZoneId,
} from './map.js';

export type TaskTier = 'common' | 'core' | 'outer';
export type TaskTemplateKind =
  | 'legacy'
  | 'audit_stamp'
  | 'slider_balance'
  | 'toggle_grid'
  | 'timing_lock'
  | 'clear_sweep'
  | 'choice_dialogue';

export type TransitNetworkHint = 'mrt6' | 'water_taxi' | 'shuttle' | 'walk';

export interface TaskChainStep {
  stepIndex: number;
  zoneId: ZoneId;
  interactableId: string;
  titleEn: string;
  titleBn: string;
  transitHint: TransitNetworkHint;
  transitHintLabelBn: string;
  template: Exclude<TaskTemplateKind, 'legacy'>;
  minDurationMs: number;
  stepRewardTk: number;
}

export type TaskId =
  | 'swipe_family_card'
  | 'desco_recharge'
  | 'deliver_tcb_oil'
  | 'milon_penalty_kick'
  | 'milon_pump_football'
  | 'milon_cone_drill'
  | 'tongi_raid_evidence'
  | 'tongi_informant_tip'
  | 'tongi_mazar_candle'
  // 12 wired outer/mid-ring tasks
  | 'rooppur_console_left'
  | 'rooppur_console_right'
  | 'hsia_customs_scan'
  | 'wasa_pressure_valve'
  | 'desco_master_breaker'
  | 'hc_case_file_desk'
  | 'gulshan_atm_bkash'
  | 'cant_radar_console'
  | 'sadar_cargo_manifest'
  | 'smuct_cse_lab'
  | 'tong_brew_tea'
  | 'tong_carrom_board'
  // 10 new satire tasks across previously taskless zones
  | 'sec_mosquito_bill'
  | 'sec_shredder_rescue'
  | 'shahbagh_graffiti'
  | 'shahbagh_rally_mic'
  | 'thana_gd_desk'
  | 'thana_exhibit_sort'
  | 'bus_half_pass'
  | 'bus_bumper_jam'
  | 'hatir_tiktok_bridge'
  | 'hatir_lake_skim'
  | 'karwan_scale_magnet'
  | 'tongi_bosti_nesha'
  | 'tongi_bosti_room'
  // 3 multi-zone transit chain tasks
  | 'chain_signature_odyssey'
  | 'chain_offshore_money'
  | 'chain_monsoon_report';
export type SabotageKind =
  | 'desco_blackout'
  | 'bus_arson'
  | 'rooppur_grid_trip'
  | 'wasa_flood';
export type ActiveSabotage = '' | SabotageKind;
export type ActionToastTone = 'success' | 'warning' | 'danger' | 'info';

export const ALL_PHASE1_TASKS: readonly TaskId[] = [
  'swipe_family_card',
  'desco_recharge',
  'deliver_tcb_oil',
  'milon_penalty_kick',
  'milon_pump_football',
  'milon_cone_drill',
  'tongi_raid_evidence',
  'tongi_informant_tip',
  'tongi_mazar_candle',
] as const;

export const CHAIN_TASK_IDS: readonly TaskId[] = [
  'chain_signature_odyssey',
  'chain_offshore_money',
  'chain_monsoon_report',
] as const;

export const ALL_TASKS: readonly TaskId[] = [
  ...ALL_PHASE1_TASKS,
  'rooppur_console_left',
  'rooppur_console_right',
  'hsia_customs_scan',
  'wasa_pressure_valve',
  'desco_master_breaker',
  'hc_case_file_desk',
  'gulshan_atm_bkash',
  'cant_radar_console',
  'sadar_cargo_manifest',
  'smuct_cse_lab',
  'tong_brew_tea',
  'tong_carrom_board',
  'sec_mosquito_bill',
  'sec_shredder_rescue',
  'shahbagh_graffiti',
  'shahbagh_rally_mic',
  'thana_gd_desk',
  'thana_exhibit_sort',
  'bus_half_pass',
  'bus_bumper_jam',
  'hatir_tiktok_bridge',
  'hatir_lake_skim',
  'karwan_scale_magnet',
  'tongi_bosti_nesha',
  'tongi_bosti_room',
  ...CHAIN_TASK_IDS,
] as const;

export interface TaskDefinition {
  id: TaskId;
  label: string;
  banglaLabel: string;
  interactableId: string;
  zoneId: ZoneId;
  tier: TaskTier;
  template: TaskTemplateKind;
  minDurationMs: number;
  rewardTk: number;
  inflationDelta: number;
  descoPowerDelta?: number;
  isChain?: boolean;
  steps?: readonly TaskChainStep[];
}

export const TASK_DEFINITIONS: Record<TaskId, TaskDefinition> = {
  // 9 Existing Legacy Tasks
  swipe_family_card: {
    id: 'swipe_family_card',
    label: 'Swipe Family Card',
    banglaLabel: 'ফ্যামিলি কার্ড সোয়াইপ',
    interactableId: 'family_card_desk',
    zoneId: 'ward_office',
    tier: 'common',
    template: 'legacy',
    minDurationMs: 450,
    rewardTk: 250,
    inflationDelta: -0.1,
  },
  desco_recharge: {
    id: 'desco_recharge',
    label: 'Recharge DESCO Meter',
    banglaLabel: 'ডেসকো মিটার রিচার্জ',
    interactableId: 'desco_meter',
    zoneId: 'karwan_bazar',
    tier: 'core',
    template: 'legacy',
    minDurationMs: 1_200,
    rewardTk: 250,
    inflationDelta: -0.05,
    descoPowerDelta: 100,
  },
  deliver_tcb_oil: {
    id: 'deliver_tcb_oil',
    label: 'Inspect LPG & TCB Oil',
    banglaLabel: 'এলপিজি ও টিসিবি তেল',
    interactableId: 'lpg_cage',
    zoneId: 'karwan_bazar',
    tier: 'common',
    template: 'legacy',
    minDurationMs: 2_200,
    rewardTk: 300,
    inflationDelta: -0.1,
  },
  milon_penalty_kick: {
    id: 'milon_penalty_kick',
    label: 'Penalty Shootout',
    banglaLabel: 'পেনাল্টি কিক',
    interactableId: 'milon_penalty_kick',
    zoneId: 'khilkhet_lake_city',
    tier: 'outer',
    template: 'legacy',
    minDurationMs: 1_500,
    rewardTk: 250,
    inflationDelta: -0.05,
  },
  milon_pump_football: {
    id: 'milon_pump_football',
    label: 'Inflate Match Footballs',
    banglaLabel: 'বল পাম্প করা',
    interactableId: 'milon_pump_football',
    zoneId: 'khilkhet_lake_city',
    tier: 'outer',
    template: 'legacy',
    minDurationMs: 1_200,
    rewardTk: 200,
    inflationDelta: -0.05,
  },
  milon_cone_drill: {
    id: 'milon_cone_drill',
    label: 'Cone & Chalk Line Prep',
    banglaLabel: 'কোণ ড্রিল ও চুন মার্কিং',
    interactableId: 'milon_cone_drill',
    zoneId: 'khilkhet_lake_city',
    tier: 'outer',
    template: 'legacy',
    minDurationMs: 1_200,
    rewardTk: 250,
    inflationDelta: -0.05,
  },
  tongi_raid_evidence: {
    id: 'tongi_raid_evidence',
    label: 'Collect Stash Evidence',
    banglaLabel: 'গোপন প্রমাণ সংগ্রহ',
    interactableId: 'tongi_raid_evidence',
    zoneId: 'tongi_mazar_bosti',
    tier: 'outer',
    template: 'legacy',
    minDurationMs: 1_200,
    rewardTk: 250,
    inflationDelta: -0.08,
  },
  tongi_informant_tip: {
    id: 'tongi_informant_tip',
    label: 'Gather Street Intel',
    banglaLabel: 'বস্তির গোপন তথ্য',
    interactableId: 'tongi_informant_tip',
    zoneId: 'tongi_mazar_bosti',
    tier: 'outer',
    template: 'legacy',
    minDurationMs: 1_200,
    rewardTk: 250,
    inflationDelta: -0.05,
  },
  tongi_mazar_candle: {
    id: 'tongi_mazar_candle',
    label: 'Light Mazar Lamps',
    banglaLabel: 'মাজারে মোমবাতি জ্বালানো',
    interactableId: 'tongi_mazar_candle',
    zoneId: 'tongi_mazar_bosti',
    tier: 'outer',
    template: 'legacy',
    minDurationMs: 1_500,
    rewardTk: 200,
    inflationDelta: -0.05,
  },

  // 12 Wired Outer/Mid-Ring Stubs
  rooppur_console_left: {
    id: 'rooppur_console_left',
    label: 'Audit ৳5,957 "Balish" Invoice',
    banglaLabel: 'রুপপুরের বালিশ অডিট',
    interactableId: 'rooppur_console_left',
    zoneId: 'rooppur_atomic',
    tier: 'outer',
    template: 'legacy',
    minDurationMs: 1_500,
    rewardTk: 250,
    inflationDelta: -0.08,
  },
  rooppur_console_right: {
    id: 'rooppur_console_right',
    label: 'Balance Cherenkov Core Rods',
    banglaLabel: 'রিঅ্যাক্টর কুলিং ব্যালেন্স',
    interactableId: 'rooppur_console_right',
    zoneId: 'rooppur_atomic',
    tier: 'outer',
    template: 'slider_balance',
    minDurationMs: 1_200,
    rewardTk: 250,
    inflationDelta: -0.06,
  },
  hsia_customs_scan: {
    id: 'hsia_customs_scan',
    label: 'X-Ray Gold Bar Scanner',
    banglaLabel: 'এয়ারপোর্ট এক্স-রে ও স্বর্ণের বার',
    interactableId: 'hsia_customs_scan',
    zoneId: 'hsia_airport',
    tier: 'outer',
    template: 'legacy',
    minDurationMs: 1_500,
    rewardTk: 250,
    inflationDelta: -0.08,
  },
  wasa_pressure_valve: {
    id: 'wasa_pressure_valve',
    label: 'WASA "100% Pure" Sherbet Test',
    banglaLabel: 'ওয়াসার শরবত পিউরিটি টেস্ট',
    interactableId: 'wasa_pressure_valve',
    zoneId: 'wasa_hq',
    tier: 'outer',
    template: 'legacy',
    minDurationMs: 1_500,
    rewardTk: 250,
    inflationDelta: -0.06,
  },
  desco_master_breaker: {
    id: 'desco_master_breaker',
    label: 'Stop VIP Load-Shedding',
    banglaLabel: 'লোডশেডিং ব্রেকার ব্যালেন্স',
    interactableId: 'desco_master_breaker',
    zoneId: 'desco_hq',
    tier: 'outer',
    template: 'legacy',
    minDurationMs: 1_500,
    rewardTk: 250,
    inflationDelta: -0.06,
    descoPowerDelta: 20,
  },
  hc_case_file_desk: {
    id: 'hc_case_file_desk',
    label: 'Stamp "Midnight Bail" Order',
    banglaLabel: 'আগাম জামিন ও স্টে-অর্ডার',
    interactableId: 'hc_case_file_desk',
    zoneId: 'high_court',
    tier: 'core',
    template: 'legacy',
    minDurationMs: 1_500,
    rewardTk: 250,
    inflationDelta: -0.06,
  },
  gulshan_atm_bkash: {
    id: 'gulshan_atm_bkash',
    label: 'Freeze Begum Para Hundi Wire',
    banglaLabel: 'বেগমপাড়ার হুন্ডি ট্র্যাকিং',
    interactableId: 'gulshan_atm_bkash',
    zoneId: 'gulshan_circle',
    tier: 'core',
    template: 'toggle_grid',
    minDurationMs: 1_200,
    rewardTk: 250,
    inflationDelta: -0.08,
  },
  cant_radar_console: {
    id: 'cant_radar_console',
    label: 'Track Unidentified Chopper',
    banglaLabel: 'রাডারে অচেনা হেলিকপ্টার লক',
    interactableId: 'cant_radar_console',
    zoneId: 'army_cantonment',
    tier: 'outer',
    template: 'legacy',
    minDurationMs: 1_500,
    rewardTk: 250,
    inflationDelta: -0.06,
  },
  sadar_cargo_manifest: {
    id: 'sadar_cargo_manifest',
    label: 'Fix Overloaded Launch Waterline',
    banglaLabel: 'অতিরিক্ত যাত্রী নামানো',
    interactableId: 'sadar_cargo_manifest',
    zoneId: 'sadarghat',
    tier: 'outer',
    template: 'legacy',
    minDurationMs: 1_500,
    rewardTk: 250,
    inflationDelta: -0.06,
  },
  smuct_cse_lab: {
    id: 'smuct_cse_lab',
    label: 'Patch Code Before External Viva',
    banglaLabel: 'ভাইভার আগে বাগ ফিক্স',
    interactableId: 'smuct_cse_lab',
    zoneId: 'smuct_campus',
    tier: 'core',
    template: 'toggle_grid',
    minDurationMs: 1_200,
    rewardTk: 200,
    inflationDelta: -0.05,
  },
  tong_brew_tea: {
    id: 'tong_brew_tea',
    label: 'Pour "Chini Kom" Malai Cha',
    banglaLabel: 'সানোয়ার চাচার মালাই চা',
    interactableId: 'tong_brew_tea',
    zoneId: 'national_stadium',
    tier: 'common',
    template: 'legacy',
    minDurationMs: 1_500,
    rewardTk: 200,
    inflationDelta: -0.05,
  },
  tong_carrom_board: {
    id: 'tong_carrom_board',
    label: 'Pocket the Red Queen',
    banglaLabel: 'ক্যারমের রেড কুইন পকেট',
    interactableId: 'tong_carrom_board',
    zoneId: 'national_stadium',
    tier: 'core',
    template: 'legacy',
    minDurationMs: 1_500,
    rewardTk: 200,
    inflationDelta: -0.05,
  },

  // 10 New Satire Tasks across 5 previously taskless zones
  sec_mosquito_bill: {
    id: 'sec_mosquito_bill',
    label: 'Reject ৳500 Cr Mosquito File',
    banglaLabel: 'উন্নয়নের ভুয়া বিল আটকানো',
    interactableId: 'sec_mosquito_bill',
    zoneId: 'secretariat',
    tier: 'core',
    template: 'audit_stamp',
    minDurationMs: 1_200,
    rewardTk: 250,
    inflationDelta: -0.08,
  },
  sec_shredder_rescue: {
    id: 'sec_shredder_rescue',
    label: 'Rescue Files From Shredder',
    banglaLabel: 'গোপন ফাইল শ্রেডার থামানো',
    interactableId: 'sec_shredder_rescue',
    zoneId: 'secretariat',
    tier: 'core',
    template: 'legacy',
    minDurationMs: 1_500,
    rewardTk: 250,
    inflationDelta: -0.08,
  },
  shahbagh_graffiti: {
    id: 'shahbagh_graffiti',
    label: 'Protest Wall Art',
    banglaLabel: 'শাহবাগে দেয়াল চিত্র আঁকুন',
    interactableId: 'shahbagh_graffiti',
    zoneId: 'shahbagh',
    tier: 'common',
    template: 'legacy',
    minDurationMs: 1_500,
    rewardTk: 200,
    inflationDelta: -0.05,
  },
  shahbagh_rally_mic: {
    id: 'shahbagh_rally_mic',
    label: 'Fix Screaming Rally Mic',
    banglaLabel: 'মাইক চেক: হ্যালো ১-২-৩',
    interactableId: 'shahbagh_rally_mic',
    zoneId: 'shahbagh',
    tier: 'core',
    template: 'slider_balance',
    minDurationMs: 1_200,
    rewardTk: 200,
    inflationDelta: -0.05,
  },
  thana_gd_desk: {
    id: 'thana_gd_desk',
    label: 'Survive "Server Down" GD Desk',
    banglaLabel: 'হারানো ফোনের জিডি এন্ট্রি',
    interactableId: 'thana_gd_desk',
    zoneId: 'local_thana',
    tier: 'core',
    template: 'toggle_grid',
    minDurationMs: 1_200,
    rewardTk: 200,
    inflationDelta: -0.06,
  },
  thana_exhibit_sort: {
    id: 'thana_exhibit_sort',
    label: 'Sort Confiscated Exhibits',
    banglaLabel: 'আলামত লকার মিলানো',
    interactableId: 'thana_exhibit_sort',
    zoneId: 'local_thana',
    tier: 'core',
    template: 'audit_stamp',
    minDurationMs: 1_200,
    rewardTk: 250,
    inflationDelta: -0.06,
  },
  bus_half_pass: {
    id: 'bus_half_pass',
    label: 'Win "Student Half Pass" Argument',
    banglaLabel: 'হাফ পাস নিয়ে কন্ডাক্টরের সাথে তর্ক',
    interactableId: 'bus_half_pass',
    zoneId: 'bus_stand',
    tier: 'core',
    template: 'choice_dialogue',
    minDurationMs: 1_200,
    rewardTk: 200,
    inflationDelta: -0.05,
  },
  bus_bumper_jam: {
    id: 'bus_bumper_jam',
    label: 'Unblock 3-Bus "Bumper Lock"',
    banglaLabel: 'চাপিয়ে দেওয়া বাসের জ্যাম ছাড়ানো',
    interactableId: 'bus_bumper_jam',
    zoneId: 'bus_stand',
    tier: 'core',
    template: 'legacy',
    minDurationMs: 1_500,
    rewardTk: 250,
    inflationDelta: -0.06,
  },
  hatir_tiktok_bridge: {
    id: 'hatir_tiktok_bridge',
    label: 'Clear Bridge "TikToker" Traffic',
    banglaLabel: 'ব্রিজের টিকটকার সরানো',
    interactableId: 'hatir_tiktok_bridge',
    zoneId: 'hatirjheel',
    tier: 'core',
    template: 'clear_sweep',
    minDurationMs: 1_200,
    rewardTk: 200,
    inflationDelta: -0.05,
  },
  hatir_lake_skim: {
    id: 'hatir_lake_skim',
    label: 'Skim Lake Plastic & Odor Check',
    banglaLabel: 'হাতিরঝিলের পানি ও গন্ধ টেস্ট',
    interactableId: 'hatir_lake_skim',
    zoneId: 'hatirjheel',
    tier: 'core',
    template: 'legacy',
    minDurationMs: 1_500,
    rewardTk: 200,
    inflationDelta: -0.05,
  },
  karwan_scale_magnet: {
    id: 'karwan_scale_magnet',
    label: 'Remove Scale Magnet',
    banglaLabel: 'ডিজিটাল পাল্লার চুম্বক খোলা',
    interactableId: 'karwan_scale_magnet',
    zoneId: 'karwan_bazar',
    tier: 'core',
    template: 'legacy',
    minDurationMs: 1_500,
    rewardTk: 250,
    inflationDelta: -0.08,
  },
  tongi_bosti_nesha: {
    id: 'tongi_bosti_nesha',
    label: 'Bosti Addakhana',
    banglaLabel: 'বস্তির নেশার আড্ডা',
    interactableId: 'tongi_bosti_nesha',
    zoneId: 'tongi_mazar_bosti',
    tier: 'core',
    template: 'legacy',
    minDurationMs: 1_500,
    rewardTk: 200,
    inflationDelta: -0.05,
  },
  tongi_bosti_room: {
    id: 'tongi_bosti_room',
    label: 'Shona Banu Red-Light Room',
    banglaLabel: 'সোনা বানুর লাল বাতির ঘর',
    interactableId: 'tongi_bosti_room',
    zoneId: 'tongi_mazar_bosti',
    tier: 'core',
    template: 'legacy',
    minDurationMs: 1_500,
    rewardTk: 200,
    inflationDelta: -0.04,
  },

  // 3 Multi-Zone Transit Chain Tasks
  chain_signature_odyssey: {
    id: 'chain_signature_odyssey',
    label: 'The Eternal Signature Odyssey',
    banglaLabel: 'স্বাক্ষর দৌড়',
    interactableId: 'family_card_desk',
    zoneId: 'ward_office',
    tier: 'outer',
    template: 'toggle_grid',
    minDurationMs: 1_200,
    rewardTk: 250,
    inflationDelta: -0.12,
    isChain: true,
    steps: [
      {
        stepIndex: 0,
        zoneId: 'ward_office',
        interactableId: 'family_card_desk',
        titleEn: "Get Ward Commissioner's Seal",
        titleBn: 'ওয়ার্ড কমিশনারের সিল',
        transitHint: 'walk',
        transitHintLabelBn: '',
        template: 'toggle_grid',
        minDurationMs: 1_200,
        stepRewardTk: 100,
      },
      {
        stepIndex: 1,
        zoneId: 'high_court',
        interactableId: 'hc_case_file_desk',
        titleEn: 'Notarize Writ Order at High Court',
        titleBn: 'হাইকোর্টে নোটারি ও সিল',
        transitHint: 'mrt6',
        transitHintLabelBn: 'মেট্রোরেল (MRT-6) ধরুন',
        template: 'audit_stamp',
        minDurationMs: 1_400,
        stepRewardTk: 100,
      },
      {
        stepIndex: 2,
        zoneId: 'secretariat',
        interactableId: 'sec_mosquito_bill',
        titleEn: 'Submit Signed File Before Lunch Break',
        titleBn: 'সচিবালয়ে ফাইল জমা',
        transitHint: 'mrt6',
        transitHintLabelBn: 'MRT-6 এ শাহবাগ → সচিবালয়',
        template: 'timing_lock',
        minDurationMs: 1_400,
        stepRewardTk: 0,
      },
    ],
  },
  chain_offshore_money: {
    id: 'chain_offshore_money',
    label: 'Follow the Offshore Money',
    banglaLabel: 'পাচারকৃত টাকার খোঁজ',
    interactableId: 'rooppur_console_left',
    zoneId: 'rooppur_atomic',
    tier: 'outer',
    template: 'audit_stamp',
    minDurationMs: 1_400,
    rewardTk: 250,
    inflationDelta: -0.12,
    isChain: true,
    steps: [
      {
        stepIndex: 0,
        zoneId: 'rooppur_atomic',
        interactableId: 'rooppur_console_left',
        titleEn: 'Flag Inflated Balish Invoice Wire',
        titleBn: 'রুপপুরের বালিশ বিল ফ্ল্যাগ',
        transitHint: 'walk',
        transitHintLabelBn: '',
        template: 'audit_stamp',
        minDurationMs: 1_400,
        stepRewardTk: 100,
      },
      {
        stepIndex: 1,
        zoneId: 'gulshan_circle',
        interactableId: 'gulshan_atm_bkash',
        titleEn: 'Trace Begum Para Hundi Slip',
        titleBn: 'গুলশান এটিএমে হুন্ডি ট্র্যাক',
        transitHint: 'shuttle',
        transitHintLabelBn: 'গ্রিড শাটল ধরুন',
        template: 'toggle_grid',
        minDurationMs: 1_400,
        stepRewardTk: 100,
      },
      {
        stepIndex: 2,
        zoneId: 'hsia_airport',
        interactableId: 'hsia_customs_scan',
        titleEn: 'Intercept VIP Gold Suitcase at Terminal 3',
        titleBn: 'এয়ারপোর্টে স্বর্ণের ব্যাগ জব্দ',
        transitHint: 'mrt6',
        transitHintLabelBn: 'বিমানবন্দরের দিকে যান (MRT-6)',
        template: 'audit_stamp',
        minDurationMs: 1_500,
        stepRewardTk: 0,
      },
    ],
  },
  chain_monsoon_report: {
    id: 'chain_monsoon_report',
    label: 'Monsoon Emergency Report',
    banglaLabel: 'জলাবদ্ধতা রিপোর্ট',
    interactableId: 'sadar_cargo_manifest',
    zoneId: 'sadarghat',
    tier: 'outer',
    template: 'slider_balance',
    minDurationMs: 1_400,
    rewardTk: 250,
    inflationDelta: -0.12,
    isChain: true,
    steps: [
      {
        stepIndex: 0,
        zoneId: 'sadarghat',
        interactableId: 'sadar_cargo_manifest',
        titleEn: 'Log Buriganga Flood Surge Gauge',
        titleBn: 'সদরঘাটে বুড়িগঙ্গার পানির মাপ',
        transitHint: 'walk',
        transitHintLabelBn: '',
        template: 'slider_balance',
        minDurationMs: 1_500,
        stepRewardTk: 100,
      },
      {
        stepIndex: 1,
        zoneId: 'hatirjheel',
        interactableId: 'hatir_lake_skim',
        titleEn: 'Sample Hatirjheel Drainage Overflow',
        titleBn: 'হাতিরঝিলের ড্রেনেজ স্যাম্পল',
        transitHint: 'water_taxi',
        transitHintLabelBn: 'ওয়াটার ট্যাক্সি ধরুন',
        template: 'clear_sweep',
        minDurationMs: 1_400,
        stepRewardTk: 100,
      },
      {
        stepIndex: 2,
        zoneId: 'wasa_hq',
        interactableId: 'wasa_pressure_valve',
        titleEn: 'Open WASA Monsoon Relief Valve',
        titleBn: 'ওয়াসার মূল ভালভ খুলুন',
        transitHint: 'walk',
        transitHintLabelBn: '',
        template: 'slider_balance',
        minDurationMs: 1_500,
        stepRewardTk: 0,
      },
    ],
  },
};

export type VentNetworkId = 'core' | 'river';

export interface VentNetworkDef {
  id: VentNetworkId;
  label: string;
  banglaLabel: string;
  vents: readonly string[];
}

export const VENT_NETWORKS: Record<VentNetworkId, VentNetworkDef> = {
  core: {
    id: 'core',
    label: 'Core Drainage Line',
    banglaLabel: 'মূল ড্রেনেজ লাইন',
    vents: ['vent_karwan', 'vent_bus', 'vent_thana'],
  },
  river: {
    id: 'river',
    label: 'Outer River Line',
    banglaLabel: 'নদী ড্রেনেজ লাইন',
    vents: ['vent_tongi', 'vent_wasa', 'vent_sadarghat'],
  },
} as const;

export const VENT_ADJACENCY: Record<string, readonly string[]> = {
  // Core Drainage Line
  vent_karwan: ['vent_bus', 'vent_thana'],
  vent_bus: ['vent_thana', 'vent_karwan'],
  vent_thana: ['vent_karwan', 'vent_bus'],
  // Outer River Line
  vent_tongi: ['vent_wasa', 'vent_sadarghat'],
  vent_wasa: ['vent_sadarghat', 'vent_tongi'],
  vent_sadarghat: ['vent_tongi', 'vent_wasa'],
} as const;

export const VENT_CYCLE = [
  'vent_karwan',
  'vent_bus',
  'vent_thana',
  'vent_tongi',
  'vent_wasa',
  'vent_sadarghat',
] as const;

export const ACTION_COOLDOWNS_MS = {
  SABOTAGE: 30_000,
  VENT: 5_000,
  CHADA: 18_000,
  BUS_ARSON_DURATION: 50_000,
  BUS_ARSON_TURBO_DURATION: 40_000,
  ROOPPUR_DURATION: 65_000,
  ROOPPUR_TURBO_DURATION: 55_000,
} as const;

export interface SabotageDef {
  id: SabotageKind;
  label: string;
  banglaLabel: string;
  fixZoneId: ZoneId;
  fixInteractableIds: readonly string[];
  durationMs: number;
  turboDurationMs: number;
  triggerPanicDelta: number;
  expirePanicDelta: number;
  isStreetSabotage: boolean;
}

export const SABOTAGE_CONFIG = {
  FLOODED_ZONES: [
    'wasa_hq',
    'sadarghat',
    'hatirjheel',
    'karwan_bazar',
    'bus_stand',
    'tongi_mazar_bosti',
    'khilkhet_lake_city',
  ] as readonly ZoneId[],
  WASA_FLOOD_SPEED_MULT: 0.78,
  WASA_FLOOD_FOOTPRINT_MS: 5_000,
  ROOPPUR_LATCH_HOLD_MS: 8_000,
  ROOPPUR_LATCH_DURATION_MS: 2_000,
  ROOPPUR_LATCH_MIN_MS: 1_800,
  DESCO_BLACKOUT_MIN_FIX_MS: 1_200,
  BUS_ARSON_MIN_FIX_MS: 2_200,
  WASA_FLOOD_MIN_FIX_MS: 2_200,
} as const;

export const SABOTAGE_DEFINITIONS: Record<SabotageKind, SabotageDef> = {
  desco_blackout: {
    id: 'desco_blackout',
    label: 'DESCO Master Blackout',
    banglaLabel: 'ডেসকো মেইন ব্ল্যাকআউট',
    fixZoneId: 'desco_hq',
    fixInteractableIds: ['desco_master_breaker'],
    durationMs: 0,
    turboDurationMs: 0,
    triggerPanicDelta: 8,
    expirePanicDelta: 0,
    isStreetSabotage: false,
  },
  bus_arson: {
    id: 'bus_arson',
    label: 'Bus Stand Cocktail Arson',
    banglaLabel: 'বাস স্ট্যান্ডে ককটেল আগুন',
    fixZoneId: 'bus_stand',
    fixInteractableIds: ['bus_arson_spot'],
    durationMs: ACTION_COOLDOWNS_MS.BUS_ARSON_DURATION,
    turboDurationMs: ACTION_COOLDOWNS_MS.BUS_ARSON_TURBO_DURATION,
    triggerPanicDelta: 0,
    expirePanicDelta: 30,
    isStreetSabotage: true,
  },
  rooppur_grid_trip: {
    id: 'rooppur_grid_trip',
    label: 'Rooppur Dual-Console Grid Trip',
    banglaLabel: 'রূপপুর গ্রিড ট্রিপ (ডুয়াল কনসোল)',
    fixZoneId: 'rooppur_atomic',
    fixInteractableIds: ['rooppur_console_left', 'rooppur_console_right'],
    durationMs: ACTION_COOLDOWNS_MS.ROOPPUR_DURATION,
    turboDurationMs: ACTION_COOLDOWNS_MS.ROOPPUR_TURBO_DURATION,
    triggerPanicDelta: 0,
    expirePanicDelta: 35,
    isStreetSabotage: false,
  },
  wasa_flood: {
    id: 'wasa_flood',
    label: 'WASA Urban Waterlogging Flood',
    banglaLabel: 'ওয়াসা জলাবদ্ধতা সংকট',
    fixZoneId: 'wasa_hq',
    fixInteractableIds: ['wasa_pressure_valve'],
    durationMs: 0,
    turboDurationMs: 0,
    triggerPanicDelta: 5,
    expirePanicDelta: 0,
    isStreetSabotage: true,
  },
};

export function isFloodedZone(zoneId: ZoneId): boolean {
  return SABOTAGE_CONFIG.FLOODED_ZONES.includes(zoneId);
}

export function getConnectedVents(originVentId: string): readonly string[] {
  return VENT_ADJACENCY[originVentId] ?? [];
}

export function getVentNetworkId(ventId: string): VentNetworkId | null {
  if (VENT_NETWORKS.core.vents.includes(ventId)) return 'core';
  if (VENT_NETWORKS.river.vents.includes(ventId)) return 'river';
  return null;
}

export interface KillScalingTier {
  startLockMs: number;
  postBoithokLockMs: number;
  hasinaCdMs: number;
  chhatraLeagueCdMs: number;
  pmModiCdMs: number;
  teamStaggerMs: number;
}

export const KILL_CONFIG = {
  KILL_RADIUS_PX: 110,
  REPORT_RADIUS_PX: 130,
  PANIC_ON_BODY_REPORT: 5,
  FOOTPRINT_DURATION_MS: 6_000,
  DELAYED_KILL_TAPE_MS: 15_000,
  POST_SABOTAGE_GRACE_MS: 15_000,
  COMMOTION_RADIUS_DEFAULT_PX: 550,
  COMMOTION_RADIUS_CL_PX: 750,
  SCALING: {
    SMALL: {
      startLockMs: 18_000,
      postBoithokLockMs: 15_000,
      hasinaCdMs: 28_000,
      chhatraLeagueCdMs: 28_000,
      pmModiCdMs: 28_000,
      teamStaggerMs: 0,
    },
    MEDIUM: {
      startLockMs: 22_000,
      postBoithokLockMs: 18_000,
      hasinaCdMs: 32_000,
      chhatraLeagueCdMs: 30_000,
      pmModiCdMs: 32_000,
      teamStaggerMs: 8_000,
    },
    LARGE: {
      startLockMs: 25_000,
      postBoithokLockMs: 20_000,
      hasinaCdMs: 38_000,
      chhatraLeagueCdMs: 35_000,
      pmModiCdMs: 42_000,
      teamStaggerMs: 10_000,
    },
  },
} as const;

export function getKillScaling(playerCount: number): KillScalingTier {
  if (playerCount >= 10) {
    return KILL_CONFIG.SCALING.LARGE;
  }
  if (playerCount >= 7) {
    return KILL_CONFIG.SCALING.MEDIUM;
  }
  return KILL_CONFIG.SCALING.SMALL;
}

export function getRoleKillCooldownMs(role: RoleId, playerCount: number): number {
  const tier = getKillScaling(playerCount);
  if (role === 'chhatra_league') {
    return tier.chhatraLeagueCdMs;
  }
  if (role === 'pm_modi') {
    return tier.pmModiCdMs;
  }
  return tier.hasinaCdMs;
}

export function computeStaggeredKillReadyAt(
  existingReadyAtMs: number,
  nowMs: number,
  staggerMs: number,
): number {
  const safeExisting = Number.isFinite(existingReadyAtMs) ? existingReadyAtMs : 0;
  const safeNow = Number.isFinite(nowMs) ? nowMs : 0;
  const safeStagger = Number.isFinite(staggerMs) && staggerMs > 0 ? staggerMs : 0;
  return Math.max(safeExisting, safeNow + safeStagger);
}

export interface KillCooldownSyncPayload {
  killReadyAtMs: number;
  secondaryReadyAtMs: number;
  secondaryUsesLeft: number;
}

export const CHADA_REWARDS = {
  BOOTH_SKIM: 850,
  PLAYER_EXTORT: 700,
  PLAYER_RANGE: 120,
} as const;

export const INTERACT_GRACE_PX = 24;

export interface StartTaskPayload {
  taskId: TaskId;
}

export interface TaskSessionReadyPayload {
  taskId: TaskId;
  token?: string;
}

export interface CompleteTaskPayload {
  taskId: TaskId;
  token?: string;
  graffitiArtwork?: import('./graffitiArt.js').GraffitiArtworkPayload;
}

function shuffleWithRng<T>(items: readonly T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rng() * (i + 1));
    const idx = Math.max(0, Math.min(i, j));
    const tmp = arr[i];
    arr[i] = arr[idx];
    arr[idx] = tmp;
  }
  return arr;
}

/**
 * Pure randomized per-player task allocator:
 * - Picks 1 match-wide Common Task shared by every player (incl. Impostors & Muscle).
 * - Assigns 1 multi-zone transit Chain Task per player (round-robin shuffled across eligible chains),
 *   occupying 1 of the player's outer slots.
 * - Excludes `chain_signature_odyssey` when `swipe_family_card` is the match's Common Task to prevent
 *   `family_card_desk` collision.
 * - Scales loadout size by lobbySize:
 *   - <= 6 players: 5 tasks (1 Common + 2 Core + 1 Chain + 1 Outer)
 *   - 7–9 players:  6 tasks (1 Common + 3 Core + 1 Chain + 1 Outer)
 *   - >= 10 players: 7 tasks (1 Common + 3 Core + 1 Chain + 2 Outer)
 * - Guarantees zero duplicate task IDs, zero duplicate zones, and zero duplicate interactableIds
 *   across all assigned tasks (including all 3 chain steps).
 */
export function assignMatchTasks(
  playerIds: readonly string[],
  lobbySize: number,
  rng: () => number = Math.random,
): Map<string, TaskId[]> {
  const allDefs = Object.values(TASK_DEFINITIONS);
  const commonPool = allDefs.filter((t) => t.tier === 'common' && !t.isChain);
  const corePool = allDefs.filter((t) => t.tier === 'core' && !t.isChain);
  const outerPool = allDefs.filter((t) => t.tier === 'outer' && !t.isChain);

  const commonIdx = Math.max(
    0,
    Math.min(commonPool.length - 1, Math.floor(rng() * commonPool.length)),
  );
  const commonTask = commonPool[commonIdx];

  const eligibleChainIds: TaskId[] =
    commonTask.id === 'swipe_family_card'
      ? CHAIN_TASK_IDS.filter((id) => id !== 'chain_signature_odyssey')
      : [...CHAIN_TASK_IDS];
  const shuffledChains = shuffleWithRng(eligibleChainIds, rng);

  const coreCount = lobbySize >= 7 ? 3 : 2;
  const nonChainOuterCount = lobbySize >= 10 ? 2 : 1;

  const result = new Map<string, TaskId[]>();
  playerIds.forEach((pid, idx) => {
    const chainId = shuffledChains[idx % shuffledChains.length];
    const chainDef = TASK_DEFINITIONS[chainId];

    const assigned: TaskId[] = [commonTask.id, chainId];
    const usedZones = new Set<ZoneId>([commonTask.zoneId]);
    const usedInteractables = new Set<string>([commonTask.interactableId]);

    if (chainDef.steps) {
      for (const step of chainDef.steps) {
        usedZones.add(step.zoneId);
        usedInteractables.add(step.interactableId);
      }
    } else {
      usedZones.add(chainDef.zoneId);
      usedInteractables.add(chainDef.interactableId);
    }

    for (const candidate of shuffleWithRng(corePool, rng)) {
      if (assigned.length >= 2 + coreCount) break;
      if (usedZones.has(candidate.zoneId)) continue;
      if (usedInteractables.has(candidate.interactableId)) continue;
      assigned.push(candidate.id);
      usedZones.add(candidate.zoneId);
      usedInteractables.add(candidate.interactableId);
    }

    for (const candidate of shuffleWithRng(outerPool, rng)) {
      if (assigned.length >= 2 + coreCount + nonChainOuterCount) break;
      if (usedZones.has(candidate.zoneId)) continue;
      if (usedInteractables.has(candidate.interactableId)) continue;
      assigned.push(candidate.id);
      usedZones.add(candidate.zoneId);
      usedInteractables.add(candidate.interactableId);
    }

    result.set(pid, assigned);
  });

  return result;
}

export interface TriggerSabotagePayload {
  kind: SabotageKind;
}

export interface StartSabotageFixPayload {
  kind: SabotageKind;
  side?: 'left' | 'right';
}

export interface SabotageFixReadyPayload {
  kind: SabotageKind;
  token?: string;
  side?: 'left' | 'right';
}

export interface RooppurLatchPayload {
  side: 'left' | 'right';
}

export interface ResolveSabotagePayload {
  kind: SabotageKind;
  token?: string;
}

export interface UseVentPayload {
  targetVentId: string;
}

export interface VentPuffPayload {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

export interface TaskSyncPayload {
  assignedTasks: TaskId[];
  completedTasks: TaskId[];
  taskSteps?: Partial<Record<TaskId, number>>;
}

export interface ChainStepAdvancedPayload {
  taskId: TaskId;
  nextStepIndex: number;
  nextZoneId: ZoneId;
  nextTitleEn: string;
  nextTitleBn: string;
  transitHint: TransitNetworkHint;
  transitHintLabelBn: string;
  isFake: boolean;
}

export function getActiveTaskStep(
  taskDef: TaskDefinition,
  stepIndex = 0,
): TaskChainStep | undefined {
  if (!taskDef.steps || taskDef.steps.length === 0) {
    return undefined;
  }
  const clamped = Math.max(0, Math.min(taskDef.steps.length - 1, Math.floor(stepIndex)));
  return taskDef.steps[clamped];
}

export function getTaskTargetInteractableId(
  taskDef: TaskDefinition,
  stepIndex = 0,
): string {
  const step = getActiveTaskStep(taskDef, stepIndex);
  return step ? step.interactableId : taskDef.interactableId;
}

export function getTaskTargetZoneId(
  taskDef: TaskDefinition,
  stepIndex = 0,
): ZoneId {
  const step = getActiveTaskStep(taskDef, stepIndex);
  return step ? step.zoneId : taskDef.zoneId;
}

export function findAssignedTaskAtInteractable(
  interactableId: string,
  assignedTasks: readonly TaskId[],
  completedTasks: readonly TaskId[],
  taskSteps?: Partial<Record<TaskId, number>>,
): TaskDefinition | undefined {
  // Prioritize active chain steps at this interactable over single-step tasks.
  for (const taskId of assignedTasks) {
    if (completedTasks.includes(taskId)) continue;
    const def = TASK_DEFINITIONS[taskId];
    if (!def || !def.isChain) continue;
    const stepIdx = taskSteps?.[taskId] ?? 0;
    if (getTaskTargetInteractableId(def, stepIdx) === interactableId) {
      return def;
    }
  }
  for (const taskId of assignedTasks) {
    if (completedTasks.includes(taskId)) continue;
    const def = TASK_DEFINITIONS[taskId];
    if (!def || def.isChain) continue;
    if (def.interactableId === interactableId) {
      return def;
    }
  }
  return undefined;
}

export interface ActionToastPayload {
  message: string;
  tone: ActionToastTone;
}

export interface CooldownSyncPayload {
  sabotageReadyAt: number;
  ventReadyAt: number;
  chadaReadyAt: number;
}

export function calculateCivicStability(
  completedCitizenTasks: number,
  totalCitizenTasks: number,
): number {
  if (!Number.isFinite(totalCitizenTasks) || totalCitizenTasks <= 0) {
    return 0;
  }
  const safeCompleted = Number.isFinite(completedCitizenTasks)
    ? Math.max(0, completedCitizenTasks)
    : 0;
  return Math.min(100, Math.max(0, Math.round((safeCompleted / totalCitizenTasks) * 100)));
}

export function getNextVentId(currentVentId: string): string | null {
  const adj = VENT_ADJACENCY[currentVentId];
  return adj && adj.length > 0 ? adj[0] : null;
}

export function isWithinInteractRange(
  px: number,
  py: number,
  tx: number,
  ty: number,
  radius: number,
): boolean {
  if (
    !Number.isFinite(px) ||
    !Number.isFinite(py) ||
    !Number.isFinite(tx) ||
    !Number.isFinite(ty) ||
    !Number.isFinite(radius)
  ) {
    return false;
  }
  return Math.hypot(px - tx, py - ty) <= radius + INTERACT_GRACE_PX;
}

export function getInteractableById(id: string): InteractableDef | undefined {
  return INTERACTABLES.find((item) => item.id === id);
}

export function getTaskByInteractableId(
  interactableId: string,
): TaskDefinition | undefined {
  const all = Object.values(TASK_DEFINITIONS);
  return (
    all.find((task) => !task.isChain && task.interactableId === interactableId) ??
    all.find((task) => task.interactableId === interactableId)
  );
}
