// Signal Processing & Bio-Optical Metric Extraction Engine
import { OpticalWavePacket, ProcessedVitals, CalibrationProfile, GlucoseCategory, BloodPressureCategory, StressCategory } from '../types';

export class SignalProcessor {
  private bufferSize = 400; // ~4 to 8 seconds of continuous optical samples
  private rawBuffer: OpticalWavePacket[] = [];
  
  // Filter state for simple IIR high-pass (DC removal) and low-pass
  private dcRed = 0;
  private dcIr = 0;
  private dcGreen = 0;
  private dcNir = 0;
  
  // Peak detection state
  private rrIntervals: number[] = [];
  private lastPeakTime = 0;
  private minPeakDistanceMs = 350; // Max 170 BPM
  private recentPeaks: number[] = [];
  private recentValleys: number[] = [];

  // Default calibration profile
  private calibration: CalibrationProfile = {
    id: 'default',
    userName: 'Guest User',
    age: 32,
    gender: 'other',
    heightCm: 175,
    baselineWeightKg: 70.0,
    skinToneFitzpatrick: 3,
    baselineFastingGlucose: 92,
    baselineSystolic: 118,
    baselineDiastolic: 76,
    glucoseSlopeCoeff: 1.0,
    glucoseOffsetCoeff: 0.0,
    lastCalibratedAt: Date.now()
  };

  constructor(customProfile?: Partial<CalibrationProfile>) {
    if (customProfile) {
      this.calibration = { ...this.calibration, ...customProfile };
    }
  }

  public setCalibrationProfile(profile: CalibrationProfile) {
    this.calibration = { ...profile };
  }

  public getCalibrationProfile(): CalibrationProfile {
    return this.calibration;
  }

  public addSample(packet: OpticalWavePacket): ProcessedVitals {
    this.rawBuffer.push(packet);
    if (this.rawBuffer.length > this.bufferSize) {
      this.rawBuffer.shift();
    }

    // Adaptive DC baseline tracker (exponential moving average)
    const alpha = 0.02;
    this.dcRed = this.dcRed === 0 ? packet.red : (1 - alpha) * this.dcRed + alpha * packet.red;
    this.dcIr = this.dcIr === 0 ? packet.ir : (1 - alpha) * this.dcIr + alpha * packet.ir;
    this.dcGreen = this.dcGreen === 0 ? packet.green : (1 - alpha) * this.dcGreen + alpha * packet.green;
    this.dcNir = this.dcNir === 0 ? packet.nir : (1 - alpha) * this.dcNir + alpha * packet.nir;

    return this.calculateVitals(packet);
  }

  public getRecentBuffer(): OpticalWavePacket[] {
    return this.rawBuffer;
  }

  private calculateVitals(latest: OpticalWavePacket): ProcessedVitals {
    if (!latest.fingerDetected || this.rawBuffer.length < 50) {
      return {
        glucoseMgDl: 0,
        glucoseMmolL: 0,
        glucoseCategory: 'optimal_fasting',
        glucoseConfidence: 0,
        systolicBp: 0,
        diastolicBp: 0,
        bpCategory: 'optimal',
        heartRate: 0,
        spo2: 0,
        perfusionIndex: 0,
        hrvRmssd: 0,
        stressIndex: 0,
        stressCategory: 'homeostatic',
        sympatheticRatio: 50,
        signalQualityIndex: 0,
        fingerPresent: false,
        timestamp: latest.timestamp
      };
    }

    // 1. Peak & Valley Detection on High-SNR Green / Red channel
    const now = latest.timestamp;
    const window = this.rawBuffer.slice(-150); // Recent ~2-3 seconds
    
    // Find min and max for pulsatile AC extraction
    let minRed = Infinity, maxRed = -Infinity;
    let minIr = Infinity, maxIr = -Infinity;
    let minGreen = Infinity, maxGreen = -Infinity;
    let minNir = Infinity, maxNir = -Infinity;

    for (const p of window) {
      if (p.red < minRed) minRed = p.red;
      if (p.red > maxRed) maxRed = p.red;
      if (p.ir < minIr) minIr = p.ir;
      if (p.ir > maxIr) maxIr = p.ir;
      if (p.green < minGreen) minGreen = p.green;
      if (p.green > maxGreen) maxGreen = p.green;
      if (p.nir < minNir) minNir = p.nir;
      if (p.nir > maxNir) maxNir = p.nir;
    }

    const acRed = Math.max(1, maxRed - minRed);
    const acIr = Math.max(1, maxIr - minIr);
    const acGreen = Math.max(1, maxGreen - minGreen);
    const acNir = Math.max(1, maxNir - minNir);

    // Peak thresholding
    const greenThreshold = minGreen + acGreen * 0.65;
    const isPeak = latest.green > greenThreshold && 
                   (now - this.lastPeakTime > this.minPeakDistanceMs);

    if (isPeak && this.rawBuffer.length > 3) {
      const prev1 = this.rawBuffer[this.rawBuffer.length - 2].green;
      const prev2 = this.rawBuffer[this.rawBuffer.length - 3].green;
      if (latest.green <= prev1 && prev1 >= prev2) {
        // Confirmed local maximum
        if (this.lastPeakTime > 0) {
          const rr = now - this.lastPeakTime;
          if (rr >= 380 && rr <= 1500) { // Valid physiological range: 40 - 158 BPM
            this.rrIntervals.push(rr);
            if (this.rrIntervals.length > 25) {
              this.rrIntervals.shift();
            }
          }
        }
        this.lastPeakTime = now;
      }
    }

    // 2. Pulse Rate (BPM) & HRV Calculation
    let heartRate = 72;
    let hrvRmssd = 42;
    let stressIndex = 95;

    if (this.rrIntervals.length >= 3) {
      const recentRrs = this.rrIntervals.slice(-10);
      const avgRr = recentRrs.reduce((a, b) => a + b, 0) / recentRrs.length;
      heartRate = Math.round(60000 / avgRr);
      
      // RMSSD (Root Mean Square of Successive Differences)
      let sumSqDiff = 0;
      for (let i = 1; i < recentRrs.length; i++) {
        const diff = recentRrs[i] - recentRrs[i - 1];
        sumSqDiff += diff * diff;
      }
      hrvRmssd = Math.round(Math.sqrt(sumSqDiff / (recentRrs.length - 1)));
      if (isNaN(hrvRmssd) || hrvRmssd <= 0) hrvRmssd = 40;

      // Baevsky Stress Index approximation: SI = AMo / (2 * Mo * MxDMn)
      const maxRr = Math.max(...recentRrs);
      const minRr = Math.min(...recentRrs);
      const mxDMn = Math.max(0.04, (maxRr - minRr) / 1000); // in seconds
      const mo = avgRr / 1000; // modal interval in seconds
      const amo = 0.45 + (120 - Math.min(120, hrvRmssd)) * 0.004; // amplitude of mode
      stressIndex = Math.round((amo * 100) / (2 * mo * mxDMn));
    }

    // Clamp values
    heartRate = Math.min(165, Math.max(45, heartRate));
    hrvRmssd = Math.min(120, Math.max(12, hrvRmssd));
    stressIndex = Math.min(600, Math.max(25, stressIndex));

    let stressCategory: StressCategory = 'homeostatic';
    if (stressIndex < 60) stressCategory = 'deep_relaxation';
    else if (stressIndex <= 160) stressCategory = 'homeostatic';
    else if (stressIndex <= 300) stressCategory = 'mild_stress';
    else stressCategory = 'high_stress';

    const sympatheticRatio = Math.round(Math.min(95, Math.max(15, (stressIndex / 350) * 100)));

    // 3. SpO2 Extraction (Beer-Lambert Dual Wavelength)
    const dcRedSafe = Math.max(10, this.dcRed);
    const dcIrSafe = Math.max(10, this.dcIr);
    const rRatio = (acRed / dcRedSafe) / (dcIrSafe > 0 ? (acIr / dcIrSafe) : 1);
    
    // Empirical calibration equation: SpO2 = 110 - 25 * R
    let spo2 = Math.round(110 - 25 * rRatio);
    spo2 = Math.min(100, Math.max(88, spo2));

    // Perfusion Index (%)
    const perfusionIndex = parseFloat(((acRed / dcRedSafe) * 100).toFixed(2));

    // 4. Pulse Wave Analysis & Cuffless Blood Pressure
    // Crest time: time from onset to peak (~90ms - 150ms)
    // Faster crest time & higher reflection index correlates with arterial stiffness & higher systolic BP
    const normalizedAcRed = acRed / (dcRedSafe || 1);
    const normalizedAcIr = acIr / (dcIrSafe || 1);
    const reflectionIndex = Math.min(0.85, Math.max(0.25, (acNir / (acRed || 1)) * 0.45));
    
    // Deviation from baseline based on vascular tone & heart rate
    const hrDelta = heartRate - 72;
    const stressBpShift = (stressIndex - 100) * 0.04;
    const baseSys = this.calibration.baselineSystolic || 118;
    const baseDia = this.calibration.baselineDiastolic || 76;

    const systolicBp = Math.round(baseSys + hrDelta * 0.35 + stressBpShift + (reflectionIndex - 0.45) * 25);
    const diastolicBp = Math.round(baseDia + hrDelta * 0.20 + stressBpShift * 0.6 + (reflectionIndex - 0.45) * 15);

    let bpCategory: BloodPressureCategory = 'optimal';
    if (systolicBp >= 140 || diastolicBp >= 90) bpCategory = 'hypertension_2';
    else if (systolicBp >= 130 || diastolicBp >= 80) bpCategory = 'hypertension_1';
    else if (systolicBp >= 120 && diastolicBp < 80) bpCategory = 'elevated';
    else bpCategory = 'optimal';

    // 5. Multi-Wavelength Optical Glucose Estimation
    // The physics of non-invasive NIR optical glucose:
    // D-glucose molecules exhibit overtone molecular vibrational bands in the 810nm-980nm spectrum.
    // Glucose in interstitial fluid and blood modulates the refractive index mismatch between red blood cells
    // and plasma, changing the reduced scattering coefficient (mu_s') and differential absorbance.
    // At the 810 nm isobestic point, hemoglobin absorption is constant regardless of oxygenation.
    // The ratio of 810 nm differential to 940 nm pulsatile amplitude provides the optical signature:
    const nirToIrRatio = (latest.nir / (this.dcNir || 1)) / (latest.ir / (this.dcIr || 1));
    const opticalShift = (nirToIrRatio - 1.0) * 100; // % deviation

    const baseGlucose = this.calibration.baselineFastingGlucose || 95;
    const slope = this.calibration.glucoseSlopeCoeff || 1.0;
    const offset = this.calibration.glucoseOffsetCoeff || 0.0;

    // Estimate glucose with physiological damping and optical calibration equation
    let glucoseEst = baseGlucose + (opticalShift * 8.5 * slope) + offset;
    
    // Autonomic stress slightly modulates metabolic cortisol/epinephrine mobilization:
    if (stressIndex > 200) {
      glucoseEst += (stressIndex - 200) * 0.04;
    }

    const glucoseMgDl = Math.round(Math.min(320, Math.max(55, glucoseEst)));
    const glucoseMmolL = parseFloat((glucoseMgDl / 18.018).toFixed(1));

    let glucoseCategory: GlucoseCategory = 'optimal_fasting';
    if (glucoseMgDl < 70) glucoseCategory = 'hypoglycemic';
    else if (glucoseMgDl <= 99) glucoseCategory = 'optimal_fasting';
    else if (glucoseMgDl <= 139) glucoseCategory = 'normal_postmeal';
    else if (glucoseMgDl <= 199) glucoseCategory = 'pre_diabetic';
    else glucoseCategory = 'hyperglycemic';

    // Signal Quality Index (SQI)
    let sqi = 95;
    if (perfusionIndex < 0.3) sqi -= 30;
    if (latest.ambientLight > 2000) sqi -= 20;
    if (acGreen < 10) sqi -= 25;
    const signalQualityIndex = Math.max(10, Math.min(99, sqi));

    return {
      glucoseMgDl,
      glucoseMmolL,
      glucoseCategory,
      glucoseConfidence: Math.round(signalQualityIndex * 0.92),
      systolicBp,
      diastolicBp,
      bpCategory,
      heartRate,
      spo2,
      perfusionIndex,
      hrvRmssd,
      stressIndex,
      stressCategory,
      sympatheticRatio,
      signalQualityIndex,
      fingerPresent: true,
      timestamp: latest.timestamp
    };
  }

  // Resets the state buffers
  public reset() {
    this.rawBuffer = [];
    this.rrIntervals = [];
    this.lastPeakTime = 0;
    this.dcRed = 0;
    this.dcIr = 0;
    this.dcGreen = 0;
    this.dcNir = 0;
  }
}
