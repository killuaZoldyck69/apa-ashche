import type { TaskId } from '@apa-ashche/shared';

export interface AuditStampItem {
  id: string;
  title: string;
  banglaTitle: string;
  detail: string;
  emoji: string;
  shouldApprove: boolean;
  approveLabel: string;
  rejectLabel: string;
}

export interface AuditStampConfig {
  template: 'audit_stamp';
  themeBg: string;
  accentBg: string;
  items: readonly AuditStampItem[];
}

export interface SliderBand {
  id: string;
  label: string;
  banglaLabel: string;
  min: number;
  max: number;
  targetMin: number;
  targetMax: number;
  initial: number;
  unit: string;
}

export interface SliderBalanceConfig {
  template: 'slider_balance';
  themeBg: string;
  accentBg: string;
  holdMs: number;
  sliders: readonly SliderBand[];
}

export interface ToggleGridConfig {
  template: 'toggle_grid';
  themeBg: string;
  accentBg: string;
  mode: 'match_targets' | 'ordered_steps' | 'popup_stamp';
  tiles?: readonly {
    id: string;
    label: string;
    banglaLabel: string;
    emoji: string;
    isTarget?: boolean;
    order?: number;
  }[];
  popups?: readonly string[];
  stampLabel?: string;
}

export interface TimingLockConfig {
  template: 'timing_lock';
  themeBg: string;
  accentBg: string;
  locksNeeded: number;
  targetMin: number;
  targetMax: number;
  speed: number;
  actionLabel: string;
  banglaAction: string;
  markerEmoji: string;
}

export interface ClearSweepConfig {
  template: 'clear_sweep';
  themeBg: string;
  accentBg: string;
  gaugeLabel: string;
  sceneBg: string;
  props: readonly {
    id: string;
    label: string;
    emoji: string;
    x: number;
    y: number;
  }[];
}

export interface ChoiceScenario {
  prompt: string;
  banglaPrompt: string;
  choices: readonly {
    label: string;
    isCorrect: boolean;
    roast?: string;
  }[];
}

export interface ChoiceDialogueConfig {
  template: 'choice_dialogue';
  themeBg: string;
  accentBg: string;
  speaker: string;
  scenarios: readonly ChoiceScenario[];
}

export type SatireTaskConfig =
  | AuditStampConfig
  | SliderBalanceConfig
  | ToggleGridConfig
  | TimingLockConfig
  | ClearSweepConfig
  | ChoiceDialogueConfig;

export const SATIRE_TASK_CONFIGS: Partial<Record<TaskId, SatireTaskConfig>> = {
  // === AUDIT_STAMP (5 tasks) ===
  rooppur_console_left: {
    template: 'audit_stamp',
    themeBg: 'bg-amber-50',
    accentBg: 'bg-yellow-300',
    items: [
      {
        id: 'balish',
        title: '1 Cotton Pillow — ৳5,957',
        banglaTitle: '১টি বালিশ — ৫,৯৫৭ টাকা',
        detail: 'Carrying charge per floor: ৳760 extra!',
        emoji: '🛏️',
        shouldApprove: false,
        approveLabel: 'APPROVE',
        rejectLabel: 'REJECT!',
      },
      {
        id: 'kettle',
        title: 'Electric Kettle — ৳5,313',
        banglaTitle: 'ইলেকট্রিক কেটলি — ৫,৩১৩ টাকা',
        detail: 'Lift charge to 4th floor: ৳2,945!',
        emoji: '🫖',
        shouldApprove: false,
        approveLabel: 'APPROVE',
        rejectLabel: 'REJECT!',
      },
      {
        id: 'helmet',
        title: 'Safety Helmet — ৳650',
        banglaTitle: 'নিরাপত্তা হেলমেট — ৬৫০ টাকা',
        detail: 'Standard certified site PPE receipt.',
        emoji: '⛑️',
        shouldApprove: true,
        approveLabel: 'APPROVE',
        rejectLabel: 'REJECT!',
      },
      {
        id: 'broom',
        title: 'Plastic Broom — ৳4,400',
        banglaTitle: 'ঝাড়ু — ৪,৪০০ টাকা',
        detail: 'Billed as "Nano-Fiber Dust Extractor".',
        emoji: '🧹',
        shouldApprove: false,
        approveLabel: 'APPROVE',
        rejectLabel: 'REJECT!',
      },
    ],
  },
  hsia_customs_scan: {
    template: 'audit_stamp',
    themeBg: 'bg-sky-50',
    accentBg: 'bg-sky-300',
    items: [
      {
        id: 'gold',
        title: 'VIP Briefcase (24K Glow)',
        banglaTitle: 'ভিআইপি ব্রিফকেস (স্বর্ণের বার)',
        detail: 'X-Ray shows 12 gold bricks under socks.',
        emoji: '🥇',
        shouldApprove: false,
        approveLabel: 'PASS',
        rejectLabel: 'SEIZE!',
      },
      {
        id: 'saree',
        title: 'Jamdani Saree Gift Box',
        banglaTitle: 'জামদানি শাড়ির বক্স',
        detail: 'Zero metal density. Clean luggage.',
        emoji: '🎁',
        shouldApprove: true,
        approveLabel: 'PASS',
        rejectLabel: 'SEIZE!',
      },
      {
        id: 'blender',
        title: 'Suspicious "Heavy Blender"',
        banglaTitle: 'অস্বাভাবিক ভারী ব্লেন্ডার',
        detail: 'Weight: 9.4 kg solid yellow core.',
        emoji: '📦',
        shouldApprove: false,
        approveLabel: 'PASS',
        rejectLabel: 'SEIZE!',
      },
      {
        id: 'books',
        title: 'Student Textbooks Pack',
        banglaTitle: 'শিক্ষার্থীর বইয়ের ব্যাগ',
        detail: 'Only noodles, notebooks & charger.',
        emoji: '📚',
        shouldApprove: true,
        approveLabel: 'PASS',
        rejectLabel: 'SEIZE!',
      },
    ],
  },
  hc_case_file_desk: {
    template: 'audit_stamp',
    themeBg: 'bg-amber-50',
    accentBg: 'bg-amber-300',
    items: [
      {
        id: 'midnight',
        title: 'Midnight Bail Petition (2:14 AM)',
        banglaTitle: 'মধ্যরাতের আগাম জামিন আবেদন',
        detail: 'No case number, stamped "VIP Urgent".',
        emoji: '⚖️',
        shouldApprove: false,
        approveLabel: 'GRANT',
        rejectLabel: 'STAY/DENY',
      },
      {
        id: 'citizen_appeal',
        title: 'Verified Citizen Writ',
        banglaTitle: 'বৈধ নাগরিক রিট আবেদন',
        detail: 'Full signatures, court fee attached.',
        emoji: '📜',
        shouldApprove: true,
        approveLabel: 'GRANT',
        rejectLabel: 'STAY/DENY',
      },
      {
        id: 'blank_bail',
        title: 'Blank Name "Open Bail" Form',
        banglaTitle: 'নাম ছাড়া ফাঁকা জামিন ফর্ম',
        detail: 'Signed by "Someone Important".',
        emoji: '📝',
        shouldApprove: false,
        approveLabel: 'GRANT',
        rejectLabel: 'STAY/DENY',
      },
      {
        id: 'public_interest',
        title: 'River Cleanup Writ',
        banglaTitle: 'নদী দূষণ রোধে জনস্বার্থ রিট',
        detail: 'Backed by environmental evidence.',
        emoji: '🌊',
        shouldApprove: true,
        approveLabel: 'GRANT',
        rejectLabel: 'STAY/DENY',
      },
    ],
  },
  sec_mosquito_bill: {
    template: 'audit_stamp',
    themeBg: 'bg-yellow-50',
    accentBg: 'bg-rose-400',
    items: [
      {
        id: 'fogger',
        title: '৳500 Cr Mosquito Fogging Bill',
        banglaTitle: '৫০০ কোটি টাকার মশা নিধন বিল',
        detail: 'Actual spray used: 2 cans of aerosol.',
        emoji: '🦟',
        shouldApprove: false,
        approveLabel: 'PAY BILL',
        rejectLabel: 'REJECT!',
      },
      {
        id: 'study_tour',
        title: 'Europe "Drain Study" Tour',
        banglaTitle: 'ড্রেন দেখতে ইউরোপ সফর বিল',
        detail: '18 officials, zero engineers listed.',
        emoji: '✈️',
        shouldApprove: false,
        approveLabel: 'PAY BILL',
        rejectLabel: 'REJECT!',
      },
      {
        id: 'clinic',
        title: 'Ward Dengue Saline Stock',
        banglaTitle: 'ওয়ার্ড ক্লিনিকের স্যালাইন ক্রয়',
        detail: 'Matched hospital receipt & batch ID.',
        emoji: '🏥',
        shouldApprove: true,
        approveLabel: 'PAY BILL',
        rejectLabel: 'REJECT!',
      },
      {
        id: 'duck',
        title: '৳12 Cr Pond "Anti-Larvae Ducks"',
        banglaTitle: 'মশা খেতে হাঁস কেনা — ১২ কোটি',
        detail: 'No pond exists in Ward 10.',
        emoji: '🦆',
        shouldApprove: false,
        approveLabel: 'PAY BILL',
        rejectLabel: 'REJECT!',
      },
    ],
  },
  thana_exhibit_sort: {
    template: 'audit_stamp',
    themeBg: 'bg-blue-50',
    accentBg: 'bg-sky-300',
    items: [
      {
        id: 'stolen_phone',
        title: 'Evidence #104 — Cracked Phone',
        banglaTitle: 'আলামত ১০৪ — ভাঙা ফোন',
        detail: 'IMEI matches GD report exactly.',
        emoji: '📱',
        shouldApprove: true,
        approveLabel: 'LOG IN',
        rejectLabel: 'FLAG FAKE',
      },
      {
        id: 'empty_bag',
        title: 'Evidence #209 — "Missing" Watch',
        banglaTitle: 'আলামত ২০৯ — শুধু খালি বক্স',
        detail: 'Box is completely empty inside.',
        emoji: '⌚',
        shouldApprove: false,
        approveLabel: 'LOG IN',
        rejectLabel: 'FLAG FAKE',
      },
      {
        id: 'sim_tray',
        title: 'Evidence #311 — Sealed SIM Bag',
        banglaTitle: 'আলামত ৩১১ — সিল করা সিম',
        detail: 'Proper wax seal & OC signature.',
        emoji: '💾',
        shouldApprove: true,
        approveLabel: 'LOG IN',
        rejectLabel: 'FLAG FAKE',
      },
      {
        id: 'toy_gun',
        title: 'Evidence #412 — "Plastic Pistol"',
        banglaTitle: 'আলামত ৪১২ — প্লাস্টিকের খেলনা',
        detail: 'Sticker says "Battery Included".',
        emoji: '🧸',
        shouldApprove: false,
        approveLabel: 'LOG IN',
        rejectLabel: 'FLAG FAKE',
      },
    ],
  },

  // === SLIDER_BALANCE (4 tasks) ===
  rooppur_console_right: {
    template: 'slider_balance',
    themeBg: 'bg-slate-100',
    accentBg: 'bg-emerald-400',
    holdMs: 1200,
    sliders: [
      { id: 'rod_a', label: 'Cooling Rod A', banglaLabel: 'কুলিং রড A', min: 0, max: 100, targetMin: 58, targetMax: 74, initial: 22, unit: '%' },
      { id: 'rod_b', label: 'Cooling Rod B', banglaLabel: 'কুলিং রড B', min: 0, max: 100, targetMin: 40, targetMax: 56, initial: 86, unit: '%' },
      { id: 'pressure', label: 'Steam Valve', banglaLabel: 'স্টিম চাপ', min: 0, max: 100, targetMin: 64, targetMax: 80, initial: 35, unit: 'PSI' },
    ],
  },
  wasa_pressure_valve: {
    template: 'slider_balance',
    themeBg: 'bg-cyan-50',
    accentBg: 'bg-cyan-400',
    holdMs: 1200,
    sliders: [
      { id: 'chlorine', label: 'Chlorine Dose', banglaLabel: 'ক্লোরিন মাত্রা', min: 0, max: 100, targetMin: 48, targetMax: 64, initial: 15, unit: '%' },
      { id: 'turbidity', label: 'Sherbet Filter', banglaLabel: 'ময়লা ফিল্টার', min: 0, max: 100, targetMin: 70, targetMax: 88, initial: 30, unit: '%' },
    ],
  },
  tong_brew_tea: {
    template: 'slider_balance',
    themeBg: 'bg-amber-50',
    accentBg: 'bg-amber-400',
    holdMs: 1200,
    sliders: [
      { id: 'milk', label: 'Malai Milk', banglaLabel: 'ঘন মালাই দুধ', min: 0, max: 100, targetMin: 62, targetMax: 78, initial: 25, unit: '%' },
      { id: 'tea', label: 'Liqueur Decoction', banglaLabel: 'কড়া চা পাতা', min: 0, max: 100, targetMin: 52, targetMax: 68, initial: 85, unit: '%' },
      { id: 'sugar', label: '"Chini Kom"', banglaLabel: 'চিনি কম', min: 0, max: 100, targetMin: 18, targetMax: 34, initial: 76, unit: '%' },
    ],
  },
  shahbagh_rally_mic: {
    template: 'slider_balance',
    themeBg: 'bg-emerald-50',
    accentBg: 'bg-yellow-300',
    holdMs: 1200,
    sliders: [
      { id: 'gain', label: 'Mic Gain (Stop Screech!)', banglaLabel: 'মাইক গেইন', min: 0, max: 100, targetMin: 42, targetMax: 58, initial: 92, unit: '%' },
      { id: 'echo', label: 'Echo Delay', banglaLabel: 'ইকো সাউন্ড', min: 0, max: 100, targetMin: 24, targetMax: 40, initial: 82, unit: '%' },
    ],
  },

  // === TOGGLE_GRID (4 tasks) ===
  desco_master_breaker: {
    template: 'toggle_grid',
    themeBg: 'bg-yellow-50',
    accentBg: 'bg-yellow-400',
    mode: 'match_targets',
    tiles: [
      { id: 'vip1', label: 'VIP Mansion A', banglaLabel: 'ভিআইপি লাইন ১', emoji: '⚡', isTarget: true },
      { id: 'hosp', label: 'Hospital Feeder', banglaLabel: 'হাসপাতাল', emoji: '🏥', isTarget: false },
      { id: 'vip2', label: 'VIP Club Neon', banglaLabel: 'ক্লাব লাইন', emoji: '🪩', isTarget: true },
      { id: 'school', label: 'School Grid', banglaLabel: 'স্কুল লাইন', emoji: '🏫', isTarget: false },
      { id: 'vip3', label: 'VIP AC Tower', banglaLabel: 'এসি টাওয়ার', emoji: '❄️', isTarget: true },
      { id: 'vip4', label: 'VIP Lawn Lights', banglaLabel: 'গার্ডেন লাইট', emoji: '💡', isTarget: true },
    ],
  },
  gulshan_atm_bkash: {
    template: 'toggle_grid',
    themeBg: 'bg-fuchsia-50',
    accentBg: 'bg-pink-400',
    mode: 'match_targets',
    tiles: [
      { id: 'h1', label: 'TORONTO-VIP', banglaLabel: 'বেগমপাড়া', emoji: '🍁', isTarget: true },
      { id: 'r1', label: 'Salary Payroll', banglaLabel: 'বেতন বিল', emoji: '💼', isTarget: false },
      { id: 'h2', label: 'DUBAI-GOLD', banglaLabel: 'হুন্ডি রাউট', emoji: '🏜️', isTarget: true },
      { id: 'r2', label: 'Groceries', banglaLabel: 'বাজার খরচ', emoji: '🥬', isTarget: false },
      { id: 'h3', label: 'OFFSHORE-99', banglaLabel: 'গোপন ট্রান্সফার', emoji: '🛥️', isTarget: true },
      { id: 'h4', label: 'SHELL-CO', banglaLabel: 'ভুয়া অ্যাকাউন্ট', emoji: '🕶️', isTarget: true },
    ],
  },
  smuct_cse_lab: {
    template: 'toggle_grid',
    themeBg: 'bg-indigo-50',
    accentBg: 'bg-sky-300',
    mode: 'ordered_steps',
    tiles: [
      { id: 's3', label: 'npm run build', banglaLabel: 'বিল্ড দিন', emoji: '📦', order: 3 },
      { id: 's1', label: 'Fix Missing ;', banglaLabel: 'সেমিকোলন দিন', emoji: '🔧', order: 1 },
      { id: 's4', label: 'git push origin', banglaLabel: 'পুশ করুন', emoji: '🚀', order: 4 },
      { id: 's2', label: 'Kill Infinite Loop', banglaLabel: 'লুপ থামান', emoji: '🛑', order: 2 },
    ],
  },
  thana_gd_desk: {
    template: 'toggle_grid',
    themeBg: 'bg-blue-50',
    accentBg: 'bg-amber-300',
    mode: 'popup_stamp',
    stampLabel: 'STAMP GD ENTRY',
    popups: [
      '⚠️ সার্ভার ডাউন! রিফ্রেশ দিন!',
      '☕ ওসি স্যার চা খাচ্ছেন — আবার ক্লিক!',
      '🍱 লাঞ্চ ব্রেক চলছে — পপআপ বন্ধ করুন!',
    ],
  },

  // === TIMING_LOCK (3 tasks) ===
  cant_radar_console: {
    template: 'timing_lock',
    themeBg: 'bg-lime-50',
    accentBg: 'bg-lime-400',
    locksNeeded: 3,
    targetMin: 36,
    targetMax: 64,
    speed: 2.3,
    actionLabel: 'LOCK CHOPPER',
    banglaAction: 'রাডার লক!',
    markerEmoji: '🚁',
  },
  tong_carrom_board: {
    template: 'timing_lock',
    themeBg: 'bg-amber-100',
    accentBg: 'bg-rose-500',
    locksNeeded: 3,
    targetMin: 34,
    targetMax: 66,
    speed: 2.5,
    actionLabel: 'STRIKE QUEEN',
    banglaAction: 'রেড কুইন শট!',
    markerEmoji: '🔴',
  },
  sec_shredder_rescue: {
    template: 'timing_lock',
    themeBg: 'bg-red-50',
    accentBg: 'bg-amber-400',
    locksNeeded: 3,
    targetMin: 35,
    targetMax: 65,
    speed: 2.6,
    actionLabel: 'GRAB FILE',
    banglaAction: 'ফাইল উদ্ধার!',
    markerEmoji: '📂',
  },

  // === CLEAR_SWEEP (4 tasks) ===
  sadar_cargo_manifest: {
    template: 'clear_sweep',
    themeBg: 'bg-orange-50',
    accentBg: 'bg-cyan-400',
    gaugeLabel: 'Safe Waterline',
    sceneBg: 'bg-sky-700',
    props: [
      { id: 'sack1', label: 'Rice Sack', emoji: '🌾', x: 18, y: 38 },
      { id: 'sack2', label: 'VIP Bike', emoji: '🏍️', x: 40, y: 58 },
      { id: 'sack3', label: 'Cement', emoji: '🧱', x: 64, y: 35 },
      { id: 'sack4', label: 'Drum', emoji: '🛢️', x: 82, y: 62 },
      { id: 'sack5', label: 'Extra Deck', emoji: '🧳', x: 52, y: 74 },
    ],
  },
  shahbagh_graffiti: {
    template: 'clear_sweep',
    themeBg: 'bg-amber-50',
    accentBg: 'bg-rose-400',
    gaugeLabel: 'Stencil Coverage',
    sceneBg: 'bg-stone-200',
    props: [
      { id: 'st1', label: 'আ', emoji: '🎨', x: 16, y: 45 },
      { id: 'st2', label: 'পা', emoji: '🖌️', x: 34, y: 55 },
      { id: 'st3', label: 'আস', emoji: '✊', x: 54, y: 42 },
      { id: 'st4', label: 'ছে!', emoji: '📢', x: 76, y: 58 },
    ],
  },
  hatir_tiktok_bridge: {
    template: 'clear_sweep',
    themeBg: 'bg-sky-50',
    accentBg: 'bg-amber-400',
    gaugeLabel: 'Bridge Cleared',
    sceneBg: 'bg-slate-700',
    props: [
      { id: 'tt1', label: 'Tripod #1', emoji: '📸', x: 16, y: 54 },
      { id: 'tt2', label: 'Ring Light', emoji: '💡', x: 36, y: 38 },
      { id: 'tt3', label: 'Slow-Mo Bro', emoji: '🕺', x: 56, y: 62 },
      { id: 'tt4', label: 'Drone', emoji: '🎥', x: 76, y: 40 },
      { id: 'tt5', label: 'BGM Speaker', emoji: '🔊', x: 86, y: 66 },
    ],
  },
  hatir_lake_skim: {
    template: 'clear_sweep',
    themeBg: 'bg-teal-50',
    accentBg: 'bg-emerald-400',
    gaugeLabel: 'Water Clarity & Odor',
    sceneBg: 'bg-teal-900',
    props: [
      { id: 'pl1', label: 'Chips Packet', emoji: '🛍️', x: 18, y: 40 },
      { id: 'pl2', label: 'Bottle', emoji: '🧴', x: 38, y: 66 },
      { id: 'pl3', label: 'Foam', emoji: '🫧', x: 58, y: 36 },
      { id: 'pl4', label: 'Can', emoji: '🥫', x: 78, y: 60 },
      { id: 'pl5', label: 'Cup', emoji: '🥤', x: 50, y: 58 },
    ],
  },

  // === CHOICE_DIALOGUE (2 tasks) ===
  bus_half_pass: {
    template: 'choice_dialogue',
    themeBg: 'bg-emerald-50',
    accentBg: 'bg-amber-300',
    speaker: 'বাস কন্ডাক্টর (Helper)',
    scenarios: [
      {
        prompt: '"Mama, today is Friday — NO half pass!"',
        banglaPrompt: '"মামা, আজকে ছুটির দিন — হাফ পাস নাই!"',
        choices: [
          { label: 'Pay double quietly', isCorrect: false, roast: 'Student union will roast you!' },
          { label: 'Show ID & BRTA Gazette Rule!', isCorrect: true },
          { label: 'Cry softly in the back seat', isCorrect: false, roast: 'Conductor says "Neme Jan!"' },
        ],
      },
      {
        prompt: '"Where is your college seal? Too blurry!"',
        banglaPrompt: '"আইডি কার্ডের সিল তো দেখা যায় না!"',
        choices: [
          { label: 'Show fresh semester fee slip + ID', isCorrect: true },
          { label: 'Argue about cricket scores', isCorrect: false, roast: 'Wrong debate, mama!' },
          { label: 'Threaten to review 1-star online', isCorrect: false, roast: 'Bus has no Play Store rating!' },
        ],
      },
      {
        prompt: '"Full ticket ৳30, give ৳20 or get off!"',
        banglaPrompt: '"ভাড়া ৩০ টাকা, ২০ দেন নইলে নামেন!"',
        choices: [
          { label: 'Hand over ৳500 note', isCorrect: false, roast: '"Khuchra nai!" — lost all change!' },
          { label: 'Count exact ৳15 coin-by-coin calmly', isCorrect: true },
          { label: 'Jump off at 40 km/h', isCorrect: false, roast: 'Too dramatic — stay safe!' },
        ],
      },
    ],
  },
  bus_bumper_jam: {
    template: 'choice_dialogue',
    themeBg: 'bg-orange-50',
    accentBg: 'bg-yellow-300',
    speaker: 'ট্রাফিক সার্জেন্ট',
    scenarios: [
      {
        prompt: '3 buses are bumper-locked sideways! Which clears first?',
        banglaPrompt: '৩টা বাস পাশাপাশি লক! কোনটা আগে সরাবেন?',
        choices: [
          { label: 'Honk louder for 10 minutes', isCorrect: false, roast: 'Noise +100, movement 0!' },
          { label: 'Reverse the outer rightmost bus 2m', isCorrect: true },
          { label: 'Wave a random rickshaw inside', isCorrect: false, roast: 'Now it is a 4-layer jam!' },
        ],
      },
      {
        prompt: 'A VIP SUV drives wrong-way into the gap!',
        banglaPrompt: 'রং-সাইডে ভিআইপি গাড়ি ঢুকে পড়েছে!',
        choices: [
          { label: 'Give it a polite salute & let it trap everyone', isCorrect: false, roast: 'Gridlock locked for 2 hours!' },
          { label: 'Blow whistle & reroute back to legal lane', isCorrect: true },
          { label: 'Switch off your flashlight', isCorrect: false, roast: 'Chaos intensified!' },
        ],
      },
      {
        prompt: 'Final bottleneck: CNG auto squeezed between two bumpers.',
        banglaPrompt: 'দুই বাসের ফাঁকে আটকে আছে সিএনজি!',
        choices: [
          { label: 'Guide CNG forward first, then roll left bus', isCorrect: true },
          { label: 'Ask passengers to teleport', isCorrect: false, roast: 'MRT-6 is 2 blocks away!' },
          { label: 'Throw hands up & go buy cha', isCorrect: false, roast: 'Wait until the jam clears!' },
        ],
      },
    ],
  },
};

export const CHAIN_STEP_CONFIGS: Record<string, SatireTaskConfig> = {
  // === Chain 1: The Eternal Signature Odyssey (স্বাক্ষর দৌড়) ===
  'chain_signature_odyssey:0': {
    template: 'toggle_grid',
    themeBg: 'bg-amber-50',
    accentBg: 'bg-yellow-400',
    mode: 'ordered_steps',
    tiles: [
      { id: 'cs1_2', label: 'Carbon Copy #2', banglaLabel: 'কার্বন কপি', emoji: '📑', order: 2 },
      { id: 'cs1_4', label: 'Ward Seal Stamp', banglaLabel: 'কমিশনার সিল', emoji: '🔏', order: 4 },
      { id: 'cs1_1', label: 'Attach Passport Photo', banglaLabel: 'ছবি সংযুক্ত', emoji: '🖼️', order: 1 },
      { id: 'cs1_3', label: 'Pay ৳50 Stamp Fee', banglaLabel: 'স্ট্যাম্প ফি', emoji: '🧾', order: 3 },
    ],
  },
  'chain_signature_odyssey:1': {
    template: 'audit_stamp',
    themeBg: 'bg-amber-50',
    accentBg: 'bg-emerald-400',
    items: [
      {
        id: 'notary_clean',
        title: 'Ward Commissioner Seal Verified',
        banglaTitle: 'ওয়ার্ড কমিশনারের সিল যাচাই',
        detail: 'Serial #WC-10 matches ledger.',
        emoji: '📜',
        shouldApprove: true,
        approveLabel: 'NOTARIZE',
        rejectLabel: 'FLAG FAKE',
      },
      {
        id: 'notary_crayon',
        title: 'Stamp Drawn in Red Crayon',
        banglaTitle: 'লাল রঙ পেন্সিলে আঁকা সিল',
        detail: 'Literally says "Trust Me Bro".',
        emoji: '🖍️',
        shouldApprove: false,
        approveLabel: 'NOTARIZE',
        rejectLabel: 'FLAG FAKE',
      },
      {
        id: 'notary_affidavit',
        title: 'High Court Notary Affidavit',
        banglaTitle: 'হাইকোর্টের নোটারি হলফনামা',
        detail: 'Court fee ticket affixed properly.',
        emoji: '⚖️',
        shouldApprove: true,
        approveLabel: 'NOTARIZE',
        rejectLabel: 'FLAG FAKE',
      },
      {
        id: 'notary_blank',
        title: 'Undated Blank Writ Slip',
        banglaTitle: 'তারিখবিহীন ফাঁকা রিট স্লিপ',
        detail: 'Missing clerk counter signature.',
        emoji: '📝',
        shouldApprove: false,
        approveLabel: 'NOTARIZE',
        rejectLabel: 'FLAG FAKE',
      },
    ],
  },
  'chain_signature_odyssey:2': {
    template: 'timing_lock',
    themeBg: 'bg-yellow-50',
    accentBg: 'bg-amber-400',
    locksNeeded: 3,
    targetMin: 35,
    targetMax: 65,
    speed: 2.5,
    actionLabel: 'SUBMIT FILE',
    banglaAction: 'ফাইল জমা দিন!',
    markerEmoji: '📁',
  },

  // === Chain 2: Follow the Offshore Money (পাচারকৃত টাকার খোঁজ) ===
  'chain_offshore_money:0': {
    template: 'audit_stamp',
    themeBg: 'bg-amber-50',
    accentBg: 'bg-rose-400',
    items: [
      {
        id: 'wire_balish',
        title: 'Invoice: 1 Pillow → ৳5,957 Wire',
        banglaTitle: 'বালিশ বিল — ৫,৯৫৭ টাকা',
        detail: 'Routed via Cayman Shell #42!',
        emoji: '🛏️',
        shouldApprove: false,
        approveLabel: 'CLEAR',
        rejectLabel: 'FLAG!',
      },
      {
        id: 'wire_cable',
        title: 'Certified Grid Cable Invoice',
        banglaTitle: 'অনুমোদিত কেবল ক্রয় বিল',
        detail: 'Matches tender unit price.',
        emoji: '🔌',
        shouldApprove: true,
        approveLabel: 'CLEAR',
        rejectLabel: 'FLAG!',
      },
      {
        id: 'wire_lift',
        title: 'Pillow Lift Fee → ৳2,945 Each',
        banglaTitle: 'লিফট চার্জ — ২,৯৪৫ টাকা',
        detail: 'Billed for a 1-story warehouse!',
        emoji: '🛗',
        shouldApprove: false,
        approveLabel: 'CLEAR',
        rejectLabel: 'FLAG!',
      },
      {
        id: 'wire_ppe',
        title: 'Radiation Badge Maintenance',
        banglaTitle: 'রেডিয়েশন ব্যাজ সার্ভিসিং',
        detail: 'Verified lab receipt attached.',
        emoji: '🛡️',
        shouldApprove: true,
        approveLabel: 'CLEAR',
        rejectLabel: 'FLAG!',
      },
    ],
  },
  'chain_offshore_money:1': {
    template: 'toggle_grid',
    themeBg: 'bg-fuchsia-50',
    accentBg: 'bg-amber-400',
    mode: 'match_targets',
    tiles: [
      { id: 'bp1', label: 'BEGUM-PARA-01', banglaLabel: 'বেগমপাড়া', emoji: '🍁', isTarget: true },
      { id: 'ok1', label: 'School Stipend', banglaLabel: 'বৃত্তির টাকা', emoji: '🎓', isTarget: false },
      { id: 'bp2', label: 'HUNDI-DUBAI', banglaLabel: 'হুন্ডি স্লিপ', emoji: '💸', isTarget: true },
      { id: 'ok2', label: 'Ward Water Bill', banglaLabel: 'পানির বিল', emoji: '💧', isTarget: false },
      { id: 'bp3', label: 'SWISS-CHILL', banglaLabel: 'সুইস ব্যাংক', emoji: '🏦', isTarget: true },
      { id: 'bp4', label: 'VIP-CONDO-9', banglaLabel: 'গোপন ফ্ল্যাট', emoji: '🏢', isTarget: true },
    ],
  },
  'chain_offshore_money:2': {
    template: 'audit_stamp',
    themeBg: 'bg-sky-50',
    accentBg: 'bg-amber-400',
    items: [
      {
        id: 't3_gold',
        title: 'Terminal 3 Suitcase — 14 Gold Bars',
        banglaTitle: 'টার্মিনাল ৩ — ১৪টি স্বর্ণের বার',
        detail: 'Labeled "Choco-Pie Family Pack".',
        emoji: '🥇',
        shouldApprove: false,
        approveLabel: 'PASS',
        rejectLabel: 'SEIZE!',
      },
      {
        id: 't3_cloth',
        title: 'Muslin Sharee Carry-On',
        banglaTitle: 'মসলিন শাড়ির ব্যাগ',
        detail: 'Clean X-ray, valid declaration.',
        emoji: '🎁',
        shouldApprove: true,
        approveLabel: 'PASS',
        rejectLabel: 'SEIZE!',
      },
      {
        id: 't3_bricks',
        title: 'VIP "Doorstop" Briefcase',
        banglaTitle: 'ভিআইপি ভারী ব্রিফকেস',
        detail: '18 kg solid yellow bullion glow.',
        emoji: '💼',
        shouldApprove: false,
        approveLabel: 'PASS',
        rejectLabel: 'SEIZE!',
      },
      {
        id: 't3_passport',
        title: 'Student Laptop Backpack',
        banglaTitle: 'শিক্ষার্থীর ল্যাপটপ ব্যাগ',
        detail: 'Just a laptop and instant noodles.',
        emoji: '💻',
        shouldApprove: true,
        approveLabel: 'PASS',
        rejectLabel: 'SEIZE!',
      },
    ],
  },

  // === Chain 3: Monsoon Emergency Report (জলাবদ্ধতা রিপোর্ট) ===
  'chain_monsoon_report:0': {
    template: 'slider_balance',
    themeBg: 'bg-sky-50',
    accentBg: 'bg-cyan-400',
    holdMs: 1200,
    sliders: [
      { id: 'tide', label: 'Buriganga Tide Gauge', banglaLabel: 'জোয়ারের মাপ', min: 0, max: 100, targetMin: 44, targetMax: 62, initial: 18, unit: 'cm' },
      { id: 'surge', label: 'Monsoon Surge Sensor', banglaLabel: 'বৃষ্টিপাত সেন্সর', min: 0, max: 100, targetMin: 60, targetMax: 78, initial: 90, unit: '%' },
    ],
  },
  'chain_monsoon_report:1': {
    template: 'clear_sweep',
    themeBg: 'bg-teal-50',
    accentBg: 'bg-emerald-400',
    gaugeLabel: 'Drainage Sample Clarity',
    sceneBg: 'bg-cyan-900',
    props: [
      { id: 'dr1', label: 'Polythene', emoji: '🛍️', x: 20, y: 42 },
      { id: 'dr2', label: 'Sludge', emoji: '🫧', x: 40, y: 66 },
      { id: 'dr3', label: 'Bottle', emoji: '🧴', x: 60, y: 38 },
      { id: 'dr4', label: 'Cup', emoji: '🥤', x: 78, y: 62 },
    ],
  },
  'chain_monsoon_report:2': {
    template: 'slider_balance',
    themeBg: 'bg-cyan-50',
    accentBg: 'bg-emerald-400',
    holdMs: 1200,
    sliders: [
      { id: 'relief_a', label: 'Main Relief Valve', banglaLabel: 'মূল রিলিফ ভালভ', min: 0, max: 100, targetMin: 65, targetMax: 82, initial: 20, unit: '%' },
      { id: 'relief_b', label: 'Backflow Gate', banglaLabel: 'ব্যাকফ্লো গেট', min: 0, max: 100, targetMin: 28, targetMax: 46, initial: 80, unit: '%' },
      { id: 'pump', label: 'Drain Pump RPM', banglaLabel: 'পাম্পের গতি', min: 0, max: 100, targetMin: 55, targetMax: 72, initial: 32, unit: '%' },
    ],
  },
};
