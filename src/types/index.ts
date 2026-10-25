// Types for Multi-Wavelength Optical Metabolic Scanner, BIA Smart Scale & AI Agent

export type WavelengthChannel = 'red' | 'ir' | 'green' | 'nir';

export interface OpticalWavePacket {
  timestamp: number;
  red: number;       // ~660 nm (Oxygenated/Deoxygenated Hemoglobin)
  ir: number;        // ~940 nm (Deep tissue & glucose baseline absorption)
  green: number;     // ~525 nm (Microvascular capillary pulse & HRV)
  nir: number;       // ~810 nm (Hemoglobin isobestic point for glucose differential)
  fingerDetected: boolean;
  ambientLight: number;
  batteryLevel?: number;
}

export type GlucoseCategory = 
  | 'hypoglycemic'    // < 70 mg/dL
  | 'optimal_fasting' // 70 - 99 mg/dL
  | 'normal_postmeal' // 100 - 139 mg/dL
  | 'pre_diabetic'    // 140 - 199 mg/dL (or 100-125 fasting)
  | 'hyperglycemic';  // >= 200 mg/dL

export type BloodPressureCategory = 
  | 'optimal'         // < 120 and < 80
  | 'elevated'        // 120-129 and < 80
  | 'hypertension_1'  // 130-139 or 80-89
  | 'hypertension_2'  // >= 140 or >= 90
  | 'crisis';         // > 180 and/or > 120

export type StressCategory = 
  | 'deep_relaxation' // SI < 50
  | 'homeostatic'     // SI 50 - 150
  | 'mild_stress'     // SI 150 - 300
  | 'high_stress';    // SI > 300

export interface ProcessedVitals {
  // Glucose
  glucoseMgDl: number;
  glucoseMmolL: number;
  glucoseCategory: GlucoseCategory;
  glucoseConfidence: number; // 0-100%
  
  // Blood Pressure
  systolicBp: number;
  diastolicBp: number;
  bpCategory: BloodPressureCategory;
  
  // Pulse & Oxygen
  heartRate: number;      // BPM
  spo2: number;           // %
  perfusionIndex: number; // %
  
  // Autonomic & Stress
  hrvRmssd: number;       // ms
  stressIndex: number;    // Baevsky Stress Index
  stressCategory: StressCategory;
  sympatheticRatio: number; // 0 - 100%
  
  // Signal Quality
  signalQualityIndex: number; // 0 - 100%
  fingerPresent: boolean;
  timestamp: number;
}

// ==========================================
// BIA (Bioelectrical Impedance Analysis) Types
// ==========================================

export type BmiCategory = 'underweight' | 'normal' | 'overweight' | 'obese';
export type BodyFatCategory = 'essential' | 'athletic' | 'fitness' | 'acceptable' | 'elevated';
export type VisceralFatCategory = 'healthy' | 'elevated' | 'excessive';
export type HydrationCategory = 'optimal' | 'adequate' | 'dehydrated';

export interface BodyCompositionMetrics {
  // Weight & Basic Indices
  weightKg: number;
  weightLbs: number;
  bmi: number;
  bmiCategory: BmiCategory;
  
  // Adipose / Fat Mass
  bodyFatPct: number;
  bodyFatKg: number;
  bodyFatCategory: BodyFatCategory;
  subcutaneousFatPct: number;
  visceralFatLevel: number; // 1 to 59 scale
  visceralFatCategory: VisceralFatCategory;
  
  // Muscle & Lean Body Mass (LBM)
  muscleMassKg: number;
  muscleMassPct: number;
  skeletalMuscleKg: number;
  skeletalMusclePct: number;
  boneMassKg: number;
  proteinPct: number;
  
  // Water & Cellular Hydration
  totalBodyWaterPct: number;
  totalBodyWaterLiters: number;
  hydrationStatus: HydrationCategory;
  extracellularWaterRatio: number; // ECW / TBW (edema/water retention indicator, normal ~0.38)
  
  // Metabolic Rates & Cellular Health
  bmrKcal: number;         // Basal Metabolic Rate (kcal/day)
  metabolicAge: number;    // Biological age vs chronological age
  phaseAngleDeg: number;   // Cellular membrane integrity index (arctan(Xc / R))
  
  // Raw BIA Physics
  impedanceOhms: number;   // Resistance R (opposition to microcurrent, e.g. 450-580 ohms)
  reactanceOhms: number;   // Capacitive reactance Xc from cell membrane bilayers
  measurementStage: 'idle' | 'detecting_weight' | 'stabilizing_weight' | 'measuring_bia' | 'completed';
  timestamp: number;
}

export type BiaSimulationPreset = 
  | 'athletic_lean'
  | 'optimal_healthy'
  | 'visceral_adiposity'
  | 'dehydrated'
  | 'sarcopenic';

export interface HistoricalReading {
  id: string;
  timestamp: number;
  vitals: ProcessedVitals;
  bodyComp?: Partial<BodyCompositionMetrics>;
  mealTag: 'fasting' | 'pre_meal' | 'post_meal' | 'bedtime' | 'workout' | 'general';
  notes: string;
  opticalSnapshot?: {
    ratioOfRatios: number; // R = (AC_red/DC_red) / (AC_ir/DC_ir)
    nirAbsorptionShift: number; // Delta absorption at 810nm
    arterialStiffnessIndex: number; // b/a wave ratio
    crestTimeMs: number;
  };
  aiInsightSummary: string;
}

export interface CalibrationProfile {
  id: string;
  userName: string;
  age: number;
  gender: 'male' | 'female' | 'other';
  heightCm: number;               // Essential for BIA: Height^2 / Resistance equation
  skinToneFitzpatrick: number;     // 1 to 6
  baselineFastingGlucose: number;  // mg/dL
  baselineSystolic: number;
  baselineDiastolic: number;
  baselineWeightKg: number;
  glucoseSlopeCoeff: number;
  glucoseOffsetCoeff: number;
  lastCalibratedAt: number;
}

export type ConnectionState = 
  | 'disconnected' 
  | 'scanning' 
  | 'connecting' 
  | 'connected' 
  | 'simulating' 
  | 'error';

export type SimulationScenario = 
  | 'normal_fasting'
  | 'post_prandial_high'
  | 'stressed_sympathetic'
  | 'deep_meditation'
  | 'hypoglycemic_fasted';

export interface ChatMessage {
  id: string;
  sender: 'agent' | 'user' | 'system';
  text: string;
  timestamp: number;
  suggestedPrompts?: string[];
  metricsContext?: {
    glucose: number;
    bp: string;
    hr: number;
    spo2: number;
    stress: string;
    weightKg?: number;
    bodyFatPct?: number;
    visceralFat?: number;
  };
}
