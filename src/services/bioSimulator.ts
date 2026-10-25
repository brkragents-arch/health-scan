// High-Fidelity Multi-Wavelength Optical Photoplethysmography Simulator
import { OpticalWavePacket, SimulationScenario } from '../types';

export class BioSimulator {
  private timer: number | null = null;
  private sampleRate = 50; // 50 Hz = 20ms per sample
  private sampleIndex = 0;
  private scenario: SimulationScenario = 'normal_fasting';
  private fingerDetected = true;
  private ambientNoiseLevel = 150;
  private onPacketCallback: ((packet: OpticalWavePacket) => void) | null = null;

  // Physiological parameters according to scenario
  private getScenarioParams() {
    switch (this.scenario) {
      case 'post_prandial_high':
        return {
          heartRate: 76,
          hrvVar: 25,
          glucoseOpticalShift: 0.088, // +8.8% differential at 810/940nm
          bpStiffness: 1.15,
          redAcScale: 1.0,
          irAcScale: 0.94,
          spo2Target: 98,
          noiseScale: 1.0,
        };
      case 'stressed_sympathetic':
        return {
          heartRate: 98,
          hrvVar: 12,
          glucoseOpticalShift: 0.048,
          bpStiffness: 1.45, // Steep systolic crest, prominent reflection wave
          redAcScale: 1.25,
          irAcScale: 1.18,
          spo2Target: 97,
          noiseScale: 1.4,
        };
      case 'deep_meditation':
        return {
          heartRate: 54,
          hrvVar: 65,
          glucoseOpticalShift: -0.015,
          bpStiffness: 0.85, // Compliant, relaxed vascular tone
          redAcScale: 0.9,
          irAcScale: 0.9,
          spo2Target: 100,
          noiseScale: 0.6,
        };
      case 'hypoglycemic_fasted':
        return {
          heartRate: 84,
          hrvVar: 18,
          glucoseOpticalShift: -0.042, // Decreased optical absorption
          bpStiffness: 0.98,
          redAcScale: 0.95,
          irAcScale: 0.98,
          spo2Target: 98,
          noiseScale: 1.8, // Micro-tremor from sympathetic adrenergic surge
        };
      case 'normal_fasting':
      default:
        return {
          heartRate: 68,
          hrvVar: 45,
          glucoseOpticalShift: 0.0,
          bpStiffness: 1.0,
          redAcScale: 1.0,
          irAcScale: 1.0,
          spo2Target: 99,
          noiseScale: 0.8,
        };
    }
  }

  public setScenario(scenario: SimulationScenario) {
    this.scenario = scenario;
  }

  public getScenario(): SimulationScenario {
    return this.scenario;
  }

  public setFingerDetected(detected: boolean) {
    this.fingerDetected = detected;
  }

  public isFingerDetected(): boolean {
    return this.fingerDetected;
  }

  public start(callback: (packet: OpticalWavePacket) => void) {
    this.onPacketCallback = callback;
    if (this.timer !== null) {
      clearInterval(this.timer);
    }

    const intervalMs = Math.round(1000 / this.sampleRate);
    this.timer = window.setInterval(() => {
      this.generateAndEmitSample();
    }, intervalMs);
  }

  public stop() {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  public isRunning(): boolean {
    return this.timer !== null;
  }

  private generateAndEmitSample() {
    this.sampleIndex++;
    const t = this.sampleIndex / this.sampleRate; // time in seconds

    if (!this.fingerDetected) {
      // Finger lifted: High optical saturation / ambient baseline only
      const packet: OpticalWavePacket = {
        timestamp: Date.now(),
        red: 1200 + (Math.random() - 0.5) * 40,
        ir: 1400 + (Math.random() - 0.5) * 40,
        green: 800 + (Math.random() - 0.5) * 30,
        nir: 1350 + (Math.random() - 0.5) * 40,
        fingerDetected: false,
        ambientLight: 2800 + Math.sin(t * 2) * 200,
        batteryLevel: 94
      };
      if (this.onPacketCallback) this.onPacketCallback(packet);
      return;
    }

    const params = this.getScenarioParams();

    // 1. Respiratory Sinus Arrhythmia (modulates instantaneous HR slightly)
    const respPhase = Math.sin(2 * Math.PI * 0.25 * t); // ~15 breaths per minute
    const instantHr = params.heartRate + respPhase * (params.hrvVar * 0.15);
    const cardiacCycleSeconds = 60 / instantHr;
    
    // Cycle phase from 0.0 to 1.0 within the heartbeat
    const cyclePhase = (t % cardiacCycleSeconds) / cardiacCycleSeconds;

    // 2. Realistic 4-Gaussian arterial pulse wave model:
    // P1: Systolic percussion wave (rapid ejection)
    // P2: Tidal wave (renal/abdominal reflection)
    // P3: Dicrotic notch & wave (aortic valve rebound)
    // P4: Diastolic runoff
    const g1 = 1.0 * Math.exp(-Math.pow((cyclePhase - 0.18) / (0.07 * (2 - params.bpStiffness * 0.5)), 2));
    const g2 = (0.45 * params.bpStiffness) * Math.exp(-Math.pow((cyclePhase - 0.32) / 0.09, 2));
    const g3 = 0.28 * Math.exp(-Math.pow((cyclePhase - 0.46) / 0.08, 2));
    const g4 = 0.12 * Math.exp(-Math.pow((cyclePhase - 0.70) / 0.15, 2));

    const rawPulse = Math.max(0, g1 + g2 + g3 + g4);

    // 3. Channel-Specific Photoplethysmographic Absorbance:
    // Base DC light intensity after tissue scattering:
    const baseDcRed = 24000;
    const baseDcIr = 28000;
    const baseDcGreen = 18000;
    const baseDcNir = 26500;

    // AC pulsatile amplitude for each wavelength
    const acGreen = rawPulse * 2800; // Green has very strong pulsatile contrast at skin arterioles
    const acRed = rawPulse * 1650 * params.redAcScale;
    const acIr = rawPulse * 1850 * params.irAcScale;
    
    // Near-Infrared (810nm isobestic) is influenced specifically by blood glucose scattering:
    // Higher glucose = increased scattering index mismatch shift in blood plasma
    const glucoseModulation = 1.0 + params.glucoseOpticalShift;
    const acNir = rawPulse * 1780 * glucoseModulation;

    // Respiration baseline wander
    const baselineWander = Math.sin(2 * Math.PI * 0.22 * t) * 120;

    // High frequency noise / thermal sensor jitter
    const noise = (Math.random() - 0.5) * 18 * params.noiseScale;

    // Invert because higher absorption = lower transmitted light intensity
    const red = Math.round(baseDcRed - acRed + baselineWander * 0.8 + noise);
    const ir = Math.round(baseDcIr - acIr + baselineWander * 1.1 + noise);
    const green = Math.round(baseDcGreen - acGreen + baselineWander * 0.5 + noise * 0.8);
    const nir = Math.round(baseDcNir - acNir + baselineWander * 0.9 + noise);

    const packet: OpticalWavePacket = {
      timestamp: Date.now(),
      red,
      ir,
      green,
      nir,
      fingerDetected: true,
      ambientLight: this.ambientNoiseLevel + Math.sin(t * 1.5) * 25,
      batteryLevel: 92
    };

    if (this.onPacketCallback) {
      this.onPacketCallback(packet);
    }
  }
}
