// Storage & Analytics Service for Multi-Wavelength Health & BIA Smart Scale Readings
import { HistoricalReading, CalibrationProfile, ProcessedVitals, BodyCompositionMetrics } from '../types';

const READINGS_STORAGE_KEY = 'auraspectra_health_readings_v1';
const CALIBRATION_STORAGE_KEY = 'auraspectra_calibration_profile_v1';

export class StorageService {
  public static getReadings(): HistoricalReading[] {
    try {
      const data = localStorage.getItem(READINGS_STORAGE_KEY);
      if (!data) {
        const seed = this.generateSeedReadings();
        this.saveAllReadings(seed);
        return seed;
      }
      return JSON.parse(data);
    } catch (e) {
      console.error('Error loading readings from storage:', e);
      return [];
    }
  }

  public static saveReading(
    vitals: ProcessedVitals, 
    mealTag: HistoricalReading['mealTag'] = 'general', 
    notes: string = '',
    aiSummary: string = '',
    bodyComp?: Partial<BodyCompositionMetrics>
  ): HistoricalReading {
    const readings = this.getReadings();
    
    const newReading: HistoricalReading = {
      id: 'scan_' + Date.now() + '_' + Math.random().toString(36).substr(2, 5),
      timestamp: Date.now(),
      vitals: { ...vitals },
      bodyComp: bodyComp ? { ...bodyComp } : undefined,
      mealTag,
      notes,
      opticalSnapshot: {
        ratioOfRatios: parseFloat(((vitals.perfusionIndex || 1.2) * 0.8).toFixed(3)),
        nirAbsorptionShift: vitals.glucoseMgDl > 100 ? 0.052 : 0.012,
        arterialStiffnessIndex: parseFloat((0.45 + (vitals.systolicBp - 115) * 0.005).toFixed(2)),
        crestTimeMs: Math.round(120 - (vitals.systolicBp - 110) * 0.4)
      },
      aiInsightSummary: aiSummary || `Glucose: ${vitals.glucoseMgDl} mg/dL, BP: ${vitals.systolicBp}/${vitals.diastolicBp} mmHg, HR: ${vitals.heartRate} BPM, SpO2: ${vitals.spo2}%.`
    };

    readings.unshift(newReading);
    this.saveAllReadings(readings);
    return newReading;
  }

  public static deleteReading(id: string): boolean {
    const readings = this.getReadings().filter(r => r.id !== id);
    this.saveAllReadings(readings);
    return true;
  }

  public static clearAllReadings(): void {
    localStorage.removeItem(READINGS_STORAGE_KEY);
  }

  private static saveAllReadings(readings: HistoricalReading[]): void {
    try {
      localStorage.setItem(READINGS_STORAGE_KEY, JSON.stringify(readings));
    } catch (e) {
      console.error('Error saving readings to storage:', e);
    }
  }

  public static getCalibrationProfile(): CalibrationProfile {
    try {
      const data = localStorage.getItem(CALIBRATION_STORAGE_KEY);
      if (data) {
        return JSON.parse(data);
      }
    } catch (e) {
      console.error('Error reading calibration profile:', e);
    }

    const defaultProfile: CalibrationProfile = {
      id: 'default_user',
      userName: 'Alex Chen',
      age: 32,
      gender: 'other',
      heightCm: 175,
      skinToneFitzpatrick: 3,
      baselineFastingGlucose: 92,
      baselineSystolic: 118,
      baselineDiastolic: 76,
      baselineWeightKg: 70.0,
      glucoseSlopeCoeff: 1.0,
      glucoseOffsetCoeff: 0.0,
      lastCalibratedAt: Date.now() - 86400000 * 2
    };
    this.saveCalibrationProfile(defaultProfile);
    return defaultProfile;
  }

  public static saveCalibrationProfile(profile: CalibrationProfile): void {
    try {
      localStorage.setItem(CALIBRATION_STORAGE_KEY, JSON.stringify(profile));
    } catch (e) {
      console.error('Error saving calibration profile:', e);
    }
  }

  /**
   * Computes statistical metrics across historical logs
   */
  public static getAnalyticsSummary() {
    const readings = this.getReadings();
    if (readings.length === 0) {
      return {
        totalScans: 0,
        avgGlucose: 0,
        timeInRangePct: 0,
        avgSystolic: 0,
        avgDiastolic: 0,
        avgHeartRate: 0,
        avgSpo2: 0,
        glucoseStdDev: 0,
        latestWeightKg: 0,
        latestBodyFatPct: 0,
        latestMuscleKg: 0
      };
    }

    const validReadings = readings.filter(r => r.vitals.glucoseMgDl > 0);
    const total = validReadings.length;
    if (total === 0) return { totalScans: 0, avgGlucose: 0, timeInRangePct: 0, avgSystolic: 0, avgDiastolic: 0, avgHeartRate: 0, avgSpo2: 0, glucoseStdDev: 0, latestWeightKg: 0, latestBodyFatPct: 0, latestMuscleKg: 0 };

    let sumGlucose = 0;
    let inRangeCount = 0;
    let sumSys = 0;
    let sumDia = 0;
    let sumHr = 0;
    let sumSpo2 = 0;

    for (const r of validReadings) {
      const g = r.vitals.glucoseMgDl;
      sumGlucose += g;
      if (g >= 70 && g <= 140) inRangeCount++;
      sumSys += r.vitals.systolicBp;
      sumDia += r.vitals.diastolicBp;
      sumHr += r.vitals.heartRate;
      sumSpo2 += r.vitals.spo2;
    }

    const avgGlucose = Math.round(sumGlucose / total);
    const timeInRangePct = Math.round((inRangeCount / total) * 100);
    const avgSystolic = Math.round(sumSys / total);
    const avgDiastolic = Math.round(sumDia / total);
    const avgHeartRate = Math.round(sumHr / total);
    const avgSpo2 = Math.round(sumSpo2 / total);

    const variance = validReadings.reduce((acc, r) => acc + Math.pow(r.vitals.glucoseMgDl - avgGlucose, 2), 0) / total;
    const glucoseStdDev = Math.round(Math.sqrt(variance));

    const latestWithBodyComp = readings.find(r => r.bodyComp && (r.bodyComp.weightKg || 0) > 0);
    const latestWeightKg = latestWithBodyComp?.bodyComp?.weightKg || 70.0;
    const latestBodyFatPct = latestWithBodyComp?.bodyComp?.bodyFatPct || 19.5;
    const latestMuscleKg = latestWithBodyComp?.bodyComp?.muscleMassKg || 52.0;

    return {
      totalScans: readings.length,
      avgGlucose,
      timeInRangePct,
      avgSystolic,
      avgDiastolic,
      avgHeartRate,
      avgSpo2,
      glucoseStdDev,
      latestWeightKg,
      latestBodyFatPct,
      latestMuscleKg
    };
  }

  public static exportToCsv(): string {
    const readings = this.getReadings();
    const headers = [
      'ID', 'Timestamp', 'Date', 'Time', 'Meal_Tag', 'Glucose_mg_dL', 'Glucose_Category', 
      'Systolic_BP', 'Diastolic_BP', 'BP_Category', 'Heart_Rate_BPM', 'SpO2_pct', 
      'HRV_RMSSD_ms', 'Stress_Index', 'Weight_kg', 'Body_Fat_pct', 'Muscle_Mass_kg',
      'Visceral_Fat_Level', 'Total_Body_Water_pct', 'Phase_Angle_deg', 'Signal_Quality_pct', 'Notes'
    ];

    const rows = readings.map(r => {
      const d = new Date(r.timestamp);
      const bc = r.bodyComp || {};
      return [
        r.id,
        r.timestamp,
        d.toLocaleDateString(),
        d.toLocaleTimeString(),
        r.mealTag,
        r.vitals.glucoseMgDl,
        r.vitals.glucoseCategory,
        r.vitals.systolicBp,
        r.vitals.diastolicBp,
        r.vitals.bpCategory,
        r.vitals.heartRate,
        r.vitals.spo2,
        r.vitals.hrvRmssd,
        r.vitals.stressIndex,
        bc.weightKg || '',
        bc.bodyFatPct || '',
        bc.muscleMassKg || '',
        bc.visceralFatLevel || '',
        bc.totalBodyWaterPct || '',
        bc.phaseAngleDeg || '',
        r.vitals.signalQualityIndex,
        `"${(r.notes || '').replace(/"/g, '""')}"`
      ].join(',');
    });

    return [headers.join(','), ...rows].join('\n');
  }

  public static exportToJson(): string {
    return JSON.stringify(this.getReadings(), null, 2);
  }

  private static generateSeedReadings(): HistoricalReading[] {
    const now = Date.now();
    const dayMs = 86400000;
    const hourMs = 3600000;

    return [
      {
        id: 'seed_1',
        timestamp: now - hourMs * 1.5,
        vitals: {
          glucoseMgDl: 138,
          glucoseMmolL: 7.7,
          glucoseCategory: 'normal_postmeal',
          glucoseConfidence: 94,
          systolicBp: 122,
          diastolicBp: 78,
          bpCategory: 'elevated',
          heartRate: 74,
          spo2: 98,
          perfusionIndex: 1.8,
          hrvRmssd: 38,
          stressIndex: 130,
          stressCategory: 'homeostatic',
          sympatheticRatio: 52,
          signalQualityIndex: 96,
          fingerPresent: true,
          timestamp: now - hourMs * 1.5
        },
        bodyComp: {
          weightKg: 69.8,
          bodyFatPct: 19.5,
          muscleMassKg: 52.1,
          skeletalMuscleKg: 30.5,
          visceralFatLevel: 6,
          totalBodyWaterPct: 58.5,
          phaseAngleDeg: 7.1
        },
        mealTag: 'post_meal',
        notes: 'Lunch: Quinoa bowl with salmon. BIA step-on post-meal.',
        aiInsightSummary: 'Healthy post-prandial glycemic surge. BIA muscle buffer (52.1 kg) provides ample GLUT-4 glucose disposal. Visceral fat is in optimal range (Level 6).'
      },
      {
        id: 'seed_2',
        timestamp: now - hourMs * 5,
        vitals: {
          glucoseMgDl: 89,
          glucoseMmolL: 4.9,
          glucoseCategory: 'optimal_fasting',
          glucoseConfidence: 97,
          systolicBp: 116,
          diastolicBp: 74,
          bpCategory: 'optimal',
          heartRate: 64,
          spo2: 99,
          perfusionIndex: 2.1,
          hrvRmssd: 48,
          stressIndex: 85,
          stressCategory: 'homeostatic',
          sympatheticRatio: 42,
          signalQualityIndex: 98,
          fingerPresent: true,
          timestamp: now - hourMs * 5
        },
        bodyComp: {
          weightKg: 69.4,
          bodyFatPct: 19.3,
          muscleMassKg: 52.3,
          skeletalMuscleKg: 30.7,
          visceralFatLevel: 6,
          totalBodyWaterPct: 58.8,
          phaseAngleDeg: 7.2
        },
        mealTag: 'fasting',
        notes: 'Morning fasting scan and scale measurement.',
        aiInsightSummary: 'Optimal baseline fasting glucose and blood pressure. BIA shows healthy cellular hydration and phase angle (7.2°).'
      },
      {
        id: 'seed_3',
        timestamp: now - dayMs * 1 - hourMs * 2,
        vitals: {
          glucoseMgDl: 162,
          glucoseMmolL: 9.0,
          glucoseCategory: 'pre_diabetic',
          glucoseConfidence: 91,
          systolicBp: 132,
          diastolicBp: 84,
          bpCategory: 'hypertension_1',
          heartRate: 88,
          spo2: 97,
          perfusionIndex: 1.4,
          hrvRmssd: 24,
          stressIndex: 240,
          stressCategory: 'mild_stress',
          sympatheticRatio: 68,
          signalQualityIndex: 92,
          fingerPresent: true,
          timestamp: now - dayMs * 1 - hourMs * 2
        },
        bodyComp: {
          weightKg: 70.2,
          bodyFatPct: 20.1,
          muscleMassKg: 51.8,
          skeletalMuscleKg: 30.2,
          visceralFatLevel: 7,
          totalBodyWaterPct: 56.5,
          phaseAngleDeg: 6.8
        },
        mealTag: 'post_meal',
        notes: 'Dinner: High carbohydrate curry. Work deadline pressure.',
        aiInsightSummary: 'Post-prandial spike combined with sympathetic stress response. Recommending evening walk to activate muscle glucose uptake.'
      },
      {
        id: 'seed_4',
        timestamp: now - dayMs * 1 - hourMs * 9,
        vitals: {
          glucoseMgDl: 94,
          glucoseMmolL: 5.2,
          glucoseCategory: 'optimal_fasting',
          glucoseConfidence: 96,
          systolicBp: 118,
          diastolicBp: 76,
          bpCategory: 'optimal',
          heartRate: 66,
          spo2: 99,
          perfusionIndex: 1.9,
          hrvRmssd: 44,
          stressIndex: 92,
          stressCategory: 'homeostatic',
          sympatheticRatio: 45,
          signalQualityIndex: 97,
          fingerPresent: true,
          timestamp: now - dayMs * 1 - hourMs * 9
        },
        bodyComp: {
          weightKg: 69.5,
          bodyFatPct: 19.4,
          muscleMassKg: 52.2,
          skeletalMuscleKg: 30.6,
          visceralFatLevel: 6,
          totalBodyWaterPct: 58.6,
          phaseAngleDeg: 7.1
        },
        mealTag: 'fasting',
        notes: 'Morning fasting check.',
        aiInsightSummary: 'Consistent optical absorbance across 810nm and 940nm channels. Stable body composition.'
      },
      {
        id: 'seed_5',
        timestamp: now - dayMs * 2 - hourMs * 3,
        vitals: {
          glucoseMgDl: 82,
          glucoseMmolL: 4.6,
          glucoseCategory: 'optimal_fasting',
          glucoseConfidence: 98,
          systolicBp: 108,
          diastolicBp: 68,
          bpCategory: 'optimal',
          heartRate: 56,
          spo2: 100,
          perfusionIndex: 2.4,
          hrvRmssd: 68,
          stressIndex: 45,
          stressCategory: 'deep_relaxation',
          sympatheticRatio: 28,
          signalQualityIndex: 99,
          fingerPresent: true,
          timestamp: now - dayMs * 2 - hourMs * 3
        },
        bodyComp: {
          weightKg: 69.2,
          bodyFatPct: 19.2,
          muscleMassKg: 52.4,
          skeletalMuscleKg: 30.8,
          visceralFatLevel: 6,
          totalBodyWaterPct: 59.2,
          phaseAngleDeg: 7.3
        },
        mealTag: 'general',
        notes: 'Post yoga and breathwork.',
        aiInsightSummary: 'Profound vagal activation noted in HRV and arterial relaxation. Blood pressure and glucose in ideal resting range.'
      }
    ];
  }
}
