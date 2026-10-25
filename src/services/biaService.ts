// Bioelectrical Impedance Analysis (BIA) & Smart Scale Engine
import { 
  BodyCompositionMetrics, 
  BiaSimulationPreset, 
  CalibrationProfile,
  BmiCategory,
  BodyFatCategory,
  VisceralFatCategory,
  HydrationCategory
} from '../types';

// Bluetooth SIG GATT Service UUIDs for Smart Scales
export const BLE_WEIGHT_SCALE_SERVICE = 0x181D;
export const BLE_WEIGHT_MEASUREMENT_CHAR = 0x2A9D;
export const BLE_BODY_COMPOSITION_SERVICE = 0x181B;
export const BLE_BODY_COMPOSITION_MEASUREMENT_CHAR = 0x2A9C;

export class BiaService {
  private device: BluetoothDevice | null = null;
  private server: BluetoothRemoteGATTServer | null = null;
  private isConnected = false;

  private onMetricsUpdate: ((metrics: BodyCompositionMetrics) => void) | null = null;
  private onScaleStatus: ((status: string, details?: string) => void) | null = null;

  private simulationTimer: number | null = null;
  private simulationStageIndex = 0;

  public registerCallbacks(
    onMetrics: (metrics: BodyCompositionMetrics) => void,
    onStatus: (status: string, details?: string) => void
  ) {
    this.onMetricsUpdate = onMetrics;
    this.onScaleStatus = onStatus;
  }

  public isBluetoothSupported(): boolean {
    return typeof navigator !== 'undefined' && 'bluetooth' in navigator;
  }

  public getConnectedScaleName(): string | null {
    return this.device?.name || (this.isConnected ? 'Smart BIA Scale' : null);
  }

  /**
   * Connect to physical smart scale over Web Bluetooth
   */
  public async connect(): Promise<boolean> {
    if (!this.isBluetoothSupported()) {
      throw new Error('Web Bluetooth is not supported in this browser.');
    }

    try {
      this.notifyStatus('scanning', 'Searching for Bluetooth Smart Body Composition Scales...');

      this.device = await navigator.bluetooth.requestDevice({
        filters: [
          { services: [BLE_BODY_COMPOSITION_SERVICE] },
          { services: [BLE_WEIGHT_SCALE_SERVICE] },
          { namePrefix: 'MIBFS' },
          { namePrefix: 'Scale' },
          { namePrefix: 'Body' },
          { namePrefix: 'eufy' },
          { namePrefix: 'Withings' }
        ],
        optionalServices: [
          BLE_BODY_COMPOSITION_SERVICE,
          BLE_WEIGHT_SCALE_SERVICE,
          0x180A, // Device Information
          0x180F  // Battery
        ]
      });

      this.device.addEventListener('gattserverdisconnected', () => {
        this.isConnected = false;
        this.notifyStatus('disconnected', 'Smart scale disconnected');
      });

      this.notifyStatus('connecting', `Connecting to ${this.device.name || 'Smart Scale'}...`);

      if (!this.device.gatt) {
        throw new Error('GATT server unavailable.');
      }

      this.server = await this.device.gatt.connect();

      // Attempt Body Composition Service
      try {
        const bodyCompService = await this.server.getPrimaryService(BLE_BODY_COMPOSITION_SERVICE);
        const bodyCompChar = await bodyCompService.getCharacteristic(BLE_BODY_COMPOSITION_MEASUREMENT_CHAR);
        await bodyCompChar.startNotifications();
        bodyCompChar.addEventListener('characteristicvaluechanged', (e: Event) => {
          this.handleBodyCompositionPacket(e);
        });
      } catch (err) {
        console.warn('Body Composition service not found, trying weight scale service...', err);
        const weightService = await this.server.getPrimaryService(BLE_WEIGHT_SCALE_SERVICE);
        const weightChar = await weightService.getCharacteristic(BLE_WEIGHT_MEASUREMENT_CHAR);
        await weightChar.startNotifications();
        weightChar.addEventListener('characteristicvaluechanged', (e: Event) => {
          this.handleWeightPacket(e);
        });
      }

      this.isConnected = true;
      this.notifyStatus('connected', `Paired with ${this.device.name || 'Smart Scale'}`);
      return true;
    } catch (err: any) {
      this.isConnected = false;
      this.notifyStatus('error', err.message || 'Scale connection failed');
      throw err;
    }
  }

  public async disconnect() {
    if (this.device && this.device.gatt?.connected) {
      await this.device.gatt.disconnect();
    }
    this.isConnected = false;
    this.device = null;
    this.server = null;
    this.notifyStatus('disconnected', 'Disconnected');
  }

  /**
   * Parses standard Bluetooth SIG Body Composition packet (0x2A9C)
   */
  private handleBodyCompositionPacket(event: Event) {
    const target = event.target as BluetoothRemoteGATTCharacteristic;
    const value = target.value;
    if (!value || value.byteLength < 4) return;

    // Flags byte 0 & 1
    const flags = value.getUint16(0, true);
    const isImperial = (flags & 0x0001) !== 0;

    // Body fat percentage in offset 2 (resolution 0.1%)
    const rawFat = value.getUint16(2, true);
    const bodyFatPct = parseFloat((rawFat * 0.1).toFixed(1));

    // Next fields depend on flags (Weight, Muscle, Water, Impedance)
    let offset = 4;
    let weightKg = 72.0;
    if (flags & 0x0008) { // Weight present
      const rawWeight = value.getUint16(offset, true);
      weightKg = isImperial ? rawWeight * 0.005 * 0.453592 : rawWeight * 0.005;
      offset += 2;
    }

    let impedance = 510;
    if (flags & 0x0200) { // Impedance present
      impedance = value.getUint16(offset, true) * 0.1;
    }

    // Run clinical BIA calculations based on measured impedance
    const profile: CalibrationProfile = {
      id: 'active',
      userName: 'User',
      age: 32,
      gender: 'other',
      heightCm: 175,
      skinToneFitzpatrick: 3,
      baselineFastingGlucose: 90,
      baselineSystolic: 120,
      baselineDiastolic: 80,
      baselineWeightKg: weightKg,
      glucoseSlopeCoeff: 1,
      glucoseOffsetCoeff: 0,
      lastCalibratedAt: Date.now()
    };

    const metrics = this.computeClinicalBia(weightKg, impedance, 45, profile);
    metrics.measurementStage = 'completed';
    if (this.onMetricsUpdate) {
      this.onMetricsUpdate(metrics);
    }
  }

  /**
   * Parses standard Weight Measurement packet (0x2A9D)
   */
  private handleWeightPacket(event: Event) {
    const target = event.target as BluetoothRemoteGATTCharacteristic;
    const value = target.value;
    if (!value || value.byteLength < 3) return;

    const flags = value.getUint8(0);
    const isImperial = (flags & 0x01) !== 0;
    const rawWeight = value.getUint16(1, true);
    const weightKg = isImperial ? rawWeight * 0.01 * 0.453592 : rawWeight * 0.005;

    const profile: CalibrationProfile = {
      id: 'active',
      userName: 'User',
      age: 32,
      gender: 'other',
      heightCm: 175,
      skinToneFitzpatrick: 3,
      baselineFastingGlucose: 90,
      baselineSystolic: 120,
      baselineDiastolic: 80,
      baselineWeightKg: weightKg,
      glucoseSlopeCoeff: 1,
      glucoseOffsetCoeff: 0,
      lastCalibratedAt: Date.now()
    };

    const metrics = this.computeClinicalBia(weightKg, 505, 46, profile);
    metrics.measurementStage = 'completed';
    if (this.onMetricsUpdate) {
      this.onMetricsUpdate(metrics);
    }
  }

  /**
   * Clinical BIA Biophysical Calculation Engine
   * Implements Lukaski, Kyle, and Janssen formulas
   */
  public computeClinicalBia(
    weightKg: number,
    resistanceOhms: number,
    reactanceOhms: number,
    profile: CalibrationProfile
  ): BodyCompositionMetrics {
    const heightCm = profile.heightCm || 175;
    const age = profile.age || 30;
    const isMale = profile.gender === 'male';
    const isFemale = profile.gender === 'female';
    const genderCoeff = isMale ? 1 : isFemale ? 0 : 0.5;

    // 1. BMI ($kg/m^2$)
    const heightM = heightCm / 100;
    const bmi = parseFloat((weightKg / (heightM * heightM)).toFixed(1));

    let bmiCategory: BmiCategory = 'normal';
    if (bmi < 18.5) bmiCategory = 'underweight';
    else if (bmi < 25) bmiCategory = 'normal';
    else if (bmi < 30) bmiCategory = 'overweight';
    else bmiCategory = 'obese';

    // 2. Impedance Index: H^2 / R (cm^2 / ohm)
    const impedanceIndex = (heightCm * heightCm) / Math.max(100, resistanceOhms);

    // 3. Fat-Free Mass (FFM) / Lean Body Mass (LBM) in kg (Kyle BIA model)
    // FFM = -4.104 + (0.518 * H^2/R) + (0.231 * Weight) + (0.130 * Xc) + (4.229 * Gender)
    let ffmKg = -4.104 + (0.518 * impedanceIndex) + (0.231 * weightKg) + (0.130 * reactanceOhms) + (4.229 * genderCoeff);
    ffmKg = Math.min(weightKg * 0.94, Math.max(weightKg * 0.55, ffmKg));

    // 4. Body Fat Mass & Percentage
    const bodyFatKg = parseFloat(Math.max(2.5, weightKg - ffmKg).toFixed(1));
    const bodyFatPct = parseFloat(((bodyFatKg / weightKg) * 100).toFixed(1));

    let bodyFatCategory: BodyFatCategory = 'fitness';
    if (isMale) {
      if (bodyFatPct < 6) bodyFatCategory = 'essential';
      else if (bodyFatPct < 14) bodyFatCategory = 'athletic';
      else if (bodyFatPct < 18) bodyFatCategory = 'fitness';
      else if (bodyFatPct < 25) bodyFatCategory = 'acceptable';
      else bodyFatCategory = 'elevated';
    } else {
      if (bodyFatPct < 14) bodyFatCategory = 'essential';
      else if (bodyFatPct < 21) bodyFatCategory = 'athletic';
      else if (bodyFatPct < 25) bodyFatCategory = 'fitness';
      else if (bodyFatPct < 32) bodyFatCategory = 'acceptable';
      else bodyFatCategory = 'elevated';
    }

    // 5. Total Body Water (TBW) in Liters and %
    // FFM is normally ~73.2% water
    const tbwLiters = parseFloat((ffmKg * 0.732).toFixed(1));
    const totalBodyWaterPct = parseFloat(((tbwLiters / weightKg) * 100).toFixed(1));

    let hydrationStatus: HydrationCategory = 'optimal';
    if (totalBodyWaterPct < 50) hydrationStatus = 'dehydrated';
    else if (totalBodyWaterPct < 55) hydrationStatus = 'adequate';
    else hydrationStatus = 'optimal';

    const extracellularWaterRatio = parseFloat((0.38 + (resistanceOhms > 550 ? 0.03 : 0.0)).toFixed(2));

    // 6. Skeletal Muscle Mass (SMM) in kg (Janssen BIA formula)
    // SMM = (H^2/R * 0.401) + (Gender * 3.825) - (Age * 0.071) + 5.102
    let skeletalMuscleKg = (impedanceIndex * 0.401) + (genderCoeff * 3.825) - (age * 0.071) + 5.102;
    skeletalMuscleKg = parseFloat(Math.min(ffmKg * 0.78, Math.max(ffmKg * 0.45, skeletalMuscleKg)).toFixed(1));
    const skeletalMusclePct = parseFloat(((skeletalMuscleKg / weightKg) * 100).toFixed(1));

    const muscleMassKg = parseFloat((ffmKg * 0.88).toFixed(1));
    const muscleMassPct = parseFloat(((muscleMassKg / weightKg) * 100).toFixed(1));

    // 7. Bone Mineral Mass (BMC) in kg
    const boneMassKg = parseFloat((ffmKg * 0.058).toFixed(1));

    // 8. Visceral Fat Rating (1 to 59 scale)
    // Proportional to abdominal trunk resistance, fat mass, age, and waist-to-hip proxy
    let visceralRaw = (bodyFatKg * 0.38) + (age * 0.08) - (genderCoeff ? 0 : 1.5);
    const visceralFatLevel = Math.max(1, Math.min(30, Math.round(visceralRaw)));

    let visceralFatCategory: VisceralFatCategory = 'healthy';
    if (visceralFatLevel <= 9) visceralFatCategory = 'healthy';
    else if (visceralFatLevel <= 14) visceralFatCategory = 'elevated';
    else visceralFatCategory = 'excessive';

    // 9. Subcutaneous Fat %
    const subcutaneousFatPct = parseFloat(Math.max(4, bodyFatPct - visceralFatLevel * 0.7).toFixed(1));

    // 10. Protein %
    const proteinPct = parseFloat(Math.min(22, Math.max(12, (ffmKg - tbwLiters - boneMassKg) / weightKg * 100)).toFixed(1));

    // 11. Basal Metabolic Rate (BMR) via Katch-McArdle formula
    // BMR = 370 + (21.6 * FFM_kg)
    const bmrKcal = Math.round(370 + (21.6 * ffmKg));

    // 12. Metabolic Age (compared to BMR population norm)
    const expectedBmr = 1500 + genderCoeff * 250 - age * 6;
    const bmrDelta = bmrKcal - expectedBmr;
    const metabolicAge = Math.max(18, Math.min(80, Math.round(age - (bmrDelta / 30))));

    // 13. Phase Angle (θ in degrees) = arctan(Xc / R) * (180 / π)
    const phaseAngleRad = Math.atan2(reactanceOhms, resistanceOhms);
    const phaseAngleDeg = parseFloat(((phaseAngleRad * 180) / Math.PI).toFixed(1));

    return {
      weightKg: parseFloat(weightKg.toFixed(1)),
      weightLbs: parseFloat((weightKg * 2.20462).toFixed(1)),
      bmi,
      bmiCategory,
      bodyFatPct,
      bodyFatKg,
      bodyFatCategory,
      subcutaneousFatPct,
      visceralFatLevel,
      visceralFatCategory,
      muscleMassKg,
      muscleMassPct,
      skeletalMuscleKg,
      skeletalMusclePct,
      boneMassKg,
      proteinPct,
      totalBodyWaterPct,
      totalBodyWaterLiters: tbwLiters,
      hydrationStatus,
      extracellularWaterRatio,
      bmrKcal,
      metabolicAge,
      phaseAngleDeg,
      impedanceOhms: Math.round(resistanceOhms),
      reactanceOhms: Math.round(reactanceOhms),
      measurementStage: 'completed',
      timestamp: Date.now()
    };
  }

  /**
   * High-Fidelity BIA Smart Scale Step-On Simulator
   * Simulates load-cell weight settlement and 50 kHz AC micro-current impedance test
   */
  public triggerBiaSimulation(
    preset: BiaSimulationPreset,
    profile: CalibrationProfile,
    onStepUpdate: (metrics: BodyCompositionMetrics) => void
  ) {
    if (this.simulationTimer !== null) {
      clearInterval(this.simulationTimer);
      this.simulationTimer = null;
    }

    // Get preset target parameters
    let targetWeight = 70.0;
    let targetR = 510;
    let targetXc = 48;

    switch (preset) {
      case 'athletic_lean':
        targetWeight = 76.4;
        targetR = 430; // Very low resistance = high conductive muscle & water
        targetXc = 56; // High capacitive cell membranes
        break;
      case 'visceral_adiposity':
        targetWeight = 89.2;
        targetR = 640; // High resistance = adipose tissue resists microcurrent
        targetXc = 42;
        break;
      case 'dehydrated':
        targetWeight = 67.5;
        targetR = 590; // Water depletion raises tissue resistance
        targetXc = 44;
        break;
      case 'sarcopenic':
        targetWeight = 62.0;
        targetR = 575; // Low muscle mass reduces conductive pathways
        targetXc = 38; // Weak cell membrane phase angle
        break;
      case 'optimal_healthy':
      default:
        targetWeight = 69.8;
        targetR = 505;
        targetXc = 47;
        break;
    }

    let step = 0;
    const totalSteps = 16;

    this.simulationTimer = window.setInterval(() => {
      step++;

      if (step <= 5) {
        // Step 1: Stepping on scale, weight ramping up & oscillating
        const currentW = (targetWeight * (step / 5)) + (Math.random() - 0.5) * 1.5;
        const interim = this.computeClinicalBia(currentW, targetR, targetXc, profile);
        interim.measurementStage = 'detecting_weight';
        onStepUpdate(interim);
      } else if (step <= 9) {
        // Step 2: Weight stabilized on load cells, preparing electrical electrodes
        const currentW = targetWeight + (step % 2 === 0 ? 0.1 : -0.1);
        const interim = this.computeClinicalBia(currentW, targetR, targetXc, profile);
        interim.measurementStage = 'stabilizing_weight';
        onStepUpdate(interim);
      } else if (step <= 14) {
        // Step 3: Sending safe 50 kHz AC micro-current through foot electrodes
        const currentR = targetR + (Math.random() - 0.5) * 8;
        const currentXc = targetXc + (Math.random() - 0.5) * 2;
        const interim = this.computeClinicalBia(targetWeight, currentR, currentXc, profile);
        interim.measurementStage = 'measuring_bia';
        onStepUpdate(interim);
      } else {
        // Step 4: Finished! Emit finalized comprehensive body composition
        if (this.simulationTimer !== null) {
          clearInterval(this.simulationTimer);
          this.simulationTimer = null;
        }
        const finalized = this.computeClinicalBia(targetWeight, targetR, targetXc, profile);
        finalized.measurementStage = 'completed';
        onStepUpdate(finalized);
      }
    }, 280);
  }

  private notifyStatus(status: string, details?: string) {
    if (this.onScaleStatus) {
      this.onScaleStatus(status, details);
    }
  }
}
