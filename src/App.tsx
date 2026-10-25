import React, { useState, useEffect, useRef, useMemo, useCallback } from 'react';
import { 
  OpticalWavePacket, 
  ProcessedVitals, 
  CalibrationProfile, 
  ConnectionState, 
  SimulationScenario,
  HistoricalReading,
  BodyCompositionMetrics,
  BiaSimulationPreset
} from './types';
import { SignalProcessor } from './services/signalProcessor';
import { BioSimulator } from './services/bioSimulator';
import { BleService } from './services/bleService';
import { BiaService } from './services/biaService';
import { AiAgentService } from './services/aiAgent';
import { StorageService } from './services/storageService';

import { Header } from './components/Header';
import { OscilloscopeCanvas } from './components/OscilloscopeCanvas';
import { VitalMetricsGrid } from './components/VitalMetricsGrid';
import { AIAgentPanel } from './components/AIAgentPanel';
import { HistoryTrends } from './components/HistoryTrends';
import { CalibrationModal } from './components/CalibrationModal';
import { DeviceFirmwareModal } from './components/DeviceFirmwareModal';
import { SimulationControls } from './components/SimulationControls';
import { SmartScalePanel } from './components/SmartScalePanel';

import { Activity, History, Sliders, Shield, Heart, Sparkles, Cpu, Scale, Zap } from 'lucide-react';

export const App: React.FC = () => {
  // Navigation tab: 'monitor' | 'smart_scale' | 'history'
  const [activeTab, setActiveTab] = useState<'monitor' | 'smart_scale' | 'history'>('monitor');

  // Services instances
  const signalProcessor = useMemo(() => new SignalProcessor(), []);
  const bioSimulator = useMemo(() => new BioSimulator(), []);
  const bleService = useMemo(() => new BleService(), []);
  const biaService = useMemo(() => new BiaService(), []);
  const aiService = useMemo(() => new AiAgentService(), []);

  // Application State
  const [connectionState, setConnectionState] = useState<ConnectionState>('simulating');
  const [deviceName, setDeviceName] = useState<string | null>(null);
  const [recentPackets, setRecentPackets] = useState<OpticalWavePacket[]>([]);
  
  const [calibrationProfile, setCalibrationProfile] = useState<CalibrationProfile>(() => {
    return StorageService.getCalibrationProfile();
  });

  const [vitals, setVitals] = useState<ProcessedVitals>(() => {
    return {
      glucoseMgDl: 88,
      glucoseMmolL: 4.9,
      glucoseCategory: 'optimal_fasting',
      glucoseConfidence: 96,
      systolicBp: 118,
      diastolicBp: 76,
      bpCategory: 'optimal',
      heartRate: 68,
      spo2: 99,
      perfusionIndex: 1.8,
      hrvRmssd: 45,
      stressIndex: 90,
      stressCategory: 'homeostatic',
      sympatheticRatio: 44,
      signalQualityIndex: 97,
      fingerPresent: true,
      timestamp: Date.now()
    };
  });

  // BIA Body Composition State
  const [bodyCompMetrics, setBodyCompMetrics] = useState<BodyCompositionMetrics>(() => {
    return biaService.computeClinicalBia(69.8, 505, 47, calibrationProfile);
  });
  const [scaleConnectionState, setScaleConnectionState] = useState<ConnectionState>('disconnected');
  const [connectedScaleName, setConnectedScaleName] = useState<string | null>(null);

  const [readings, setReadings] = useState<HistoricalReading[]>(() => {
    return StorageService.getReadings();
  });

  // Simulator controls
  const [isSimulating, setIsSimulating] = useState<boolean>(true);
  const [simulationScenario, setSimulationScenario] = useState<SimulationScenario>('normal_fasting');
  const [fingerDetected, setFingerDetected] = useState<boolean>(true);

  // Sound settings
  const [soundEnabled, setSoundEnabled] = useState<boolean>(false);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const lastChimeTimeRef = useRef<number>(0);

  // Modals
  const [isCalibrationOpen, setIsCalibrationOpen] = useState<boolean>(false);
  const [isFirmwareOpen, setIsFirmwareOpen] = useState<boolean>(false);

  // Pulse Audio Chime
  const playPulseChime = useCallback((spo2: number) => {
    if (!soundEnabled) return;
    try {
      if (!audioCtxRef.current) {
        audioCtxRef.current = new (window.AudioContext || (window as any).webkitAudioContext)();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === 'suspended') {
        ctx.resume();
      }

      const baseFreq = 500 + Math.max(0, (spo2 - 85)) * 26;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(baseFreq, ctx.currentTime);

      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start();
      osc.stop(ctx.currentTime + 0.09);
    } catch (e) {
      // Audio context might be restricted before user gesture
    }
  }, [soundEnabled]);

  // Handle incoming optical packet
  const handleIncomingPacket = useCallback((packet: OpticalWavePacket) => {
    const updatedVitals = signalProcessor.addSample(packet);
    setVitals(updatedVitals);

    setRecentPackets(prev => {
      const next = [...prev, packet];
      if (next.length > 160) {
        return next.slice(-160);
      }
      return next;
    });

    const now = Date.now();
    if (updatedVitals.fingerPresent && now - lastChimeTimeRef.current > 60000 / (updatedVitals.heartRate || 70)) {
      lastChimeTimeRef.current = now;
      playPulseChime(updatedVitals.spo2);
    }
  }, [signalProcessor, playPulseChime]);

  // Sync calibration profile into signal processor
  useEffect(() => {
    signalProcessor.setCalibrationProfile(calibrationProfile);
  }, [calibrationProfile, signalProcessor]);

  // Start BioSimulator on mount
  useEffect(() => {
    if (isSimulating) {
      bioSimulator.start(handleIncomingPacket);
      setConnectionState('simulating');
    }

    return () => {
      bioSimulator.stop();
    };
  }, [isSimulating, bioSimulator, handleIncomingPacket]);

  // Toggle BioSimulator
  const handleToggleSimulator = () => {
    if (isSimulating) {
      bioSimulator.stop();
      setIsSimulating(false);
      setConnectionState('disconnected');
    } else {
      if (connectionState === 'connected') {
        bleService.disconnect();
      }
      bioSimulator.start(handleIncomingPacket);
      setIsSimulating(true);
      setConnectionState('simulating');
    }
  };

  // Change simulation scenario
  const handleSelectScenario = (scenario: SimulationScenario) => {
    setSimulationScenario(scenario);
    bioSimulator.setScenario(scenario);
  };

  // Toggle simulated finger presence
  const handleToggleFinger = () => {
    const nextState = !fingerDetected;
    setFingerDetected(nextState);
    bioSimulator.setFingerDetected(nextState);
  };

  // Connect Physical Bluetooth Device (Optical Spectrophotometer)
  const handleConnectBle = async () => {
    try {
      if (isSimulating) {
        bioSimulator.stop();
        setIsSimulating(false);
      }

      setConnectionState('connecting');

      bleService.registerCallbacks(
        (packet) => {
          handleIncomingPacket(packet);
        },
        (status, details) => {
          if (status === 'connected') {
            setConnectionState('connected');
            setDeviceName(bleService.getConnectedDeviceName());
          } else if (status === 'disconnected') {
            setConnectionState('disconnected');
            setDeviceName(null);
          } else if (status === 'error') {
            setConnectionState('error');
            alert(details || 'Bluetooth error occurred');
          }
        }
      );

      await bleService.connect();
    } catch (err: any) {
      console.warn('Bluetooth connection cancelled or failed:', err);
      if (!isSimulating && connectionState !== 'connected') {
        handleToggleSimulator();
      }
    }
  };

  // Disconnect Bluetooth Device
  const handleDisconnectBle = async () => {
    await bleService.disconnect();
    setConnectionState('disconnected');
    setDeviceName(null);
  };

  // Trigger BIA Smart Scale Step-On Simulation
  const handleTriggerBiaSimulation = (preset: BiaSimulationPreset) => {
    biaService.triggerBiaSimulation(preset, calibrationProfile, (updatedMetrics) => {
      setBodyCompMetrics(updatedMetrics);
    });
  };

  // Connect Physical Bluetooth Smart Scale
  const handleConnectBleScale = async () => {
    try {
      setScaleConnectionState('connecting');
      biaService.registerCallbacks(
        (metrics) => {
          setBodyCompMetrics(metrics);
        },
        (status, details) => {
          if (status === 'connected') {
            setScaleConnectionState('connected');
            setConnectedScaleName(biaService.getConnectedScaleName());
          } else if (status === 'disconnected') {
            setScaleConnectionState('disconnected');
            setConnectedScaleName(null);
          } else if (status === 'error') {
            setScaleConnectionState('error');
            alert(details || 'Smart scale connection error');
          }
        }
      );
      await biaService.connect();
    } catch (err: any) {
      console.warn('Smart scale Bluetooth connection error:', err);
      setScaleConnectionState('disconnected');
    }
  };

  // Save current reading to history (with combined Optical + BIA data!)
  const handleSaveReading = (tag: HistoricalReading['mealTag'], notes: string) => {
    const summary = aiService.generateClinicalBriefing(vitals, calibrationProfile, bodyCompMetrics);
    const newReading = StorageService.saveReading(vitals, tag, notes, summary, bodyCompMetrics);
    setReadings(StorageService.getReadings());
  };

  // Save calibration updates
  const handleSaveCalibrationProfile = (updated: CalibrationProfile) => {
    setCalibrationProfile(updated);
    StorageService.saveCalibrationProfile(updated);
    signalProcessor.setCalibrationProfile(updated);
  };

  return (
    <div className="min-h-screen bg-[#070b14] text-slate-100 flex flex-col font-sans selection:bg-cyan-500 selection:text-white">
      
      {/* App Header */}
      <Header
        connectionState={connectionState}
        deviceName={deviceName}
        onConnectBle={handleConnectBle}
        onDisconnectBle={handleDisconnectBle}
        onToggleSimulator={handleToggleSimulator}
        isSimulating={isSimulating}
        onOpenCalibration={() => setIsCalibrationOpen(true)}
        onOpenFirmware={() => setIsFirmwareOpen(true)}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled(s => !s)}
      />

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 lg:px-8 py-5 flex-1 w-full space-y-5">
        
        {/* Navigation Tabs (Live Monitor vs Smart Scale BIA vs History Trends) */}
        <div className="flex flex-wrap items-center justify-between border-b border-slate-800 pb-2.5 gap-3">
          <div className="flex items-center flex-wrap gap-2">
            
            {/* Tab 1: Optical Monitor */}
            <button
              onClick={() => setActiveTab('monitor')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                activeTab === 'monitor'
                  ? 'bg-cyan-950/80 border border-cyan-500/60 text-cyan-300 shadow-md shadow-cyan-950/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              <Activity className="w-4 h-4 text-cyan-400" />
              <span>Optical Metabolic Monitor</span>
            </button>

            {/* Tab 2: Smart Scale & BIA */}
            <button
              onClick={() => setActiveTab('smart_scale')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                activeTab === 'smart_scale'
                  ? 'bg-cyan-950/80 border border-cyan-500/60 text-cyan-300 shadow-md shadow-cyan-950/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              <Scale className="w-4 h-4 text-amber-400" />
              <span>BIA Smart Scale Agent</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-slate-800 text-amber-300 border border-slate-700">
                {bodyCompMetrics.weightKg} kg
              </span>
            </button>

            {/* Tab 3: History & Analytics */}
            <button
              onClick={() => setActiveTab('history')}
              className={`flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                activeTab === 'history'
                  ? 'bg-cyan-950/80 border border-cyan-500/60 text-cyan-300 shadow-md shadow-cyan-950/40'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
              }`}
            >
              <History className="w-4 h-4 text-purple-400" />
              <span>Readings History & Trends</span>
              <span className="text-[10px] font-mono px-1.5 py-0.2 rounded-full bg-slate-800 text-slate-300 border border-slate-700">
                {readings.length}
              </span>
            </button>
          </div>

          {/* Quick status pill */}
          <div className="hidden sm:flex items-center gap-2 text-xs font-mono text-slate-400">
            <span>Profile:</span>
            <span className="text-white font-semibold">{calibrationProfile.userName}</span>
            <span className="text-slate-600">|</span>
            <span className="text-cyan-400">{calibrationProfile.heightCm} cm</span>
            <span className="text-slate-600">|</span>
            <span className="text-amber-400">{bodyCompMetrics.bodyFatPct}% Fat</span>
          </div>
        </div>

        {/* Simulator controls banner when active on Monitor tab */}
        {activeTab === 'monitor' && (
          <SimulationControls
            scenario={simulationScenario}
            onSelectScenario={handleSelectScenario}
            fingerDetected={fingerDetected}
            onToggleFinger={handleToggleFinger}
            isSimulating={isSimulating}
          />
        )}

        {/* Tab 1: Live Monitor View */}
        {activeTab === 'monitor' && (
          <div className="space-y-5 animate-in fade-in duration-200">
            
            {/* Top: 4-Channel Oscilloscope Canvas */}
            <OscilloscopeCanvas
              packets={recentPackets}
              fingerPresent={vitals.fingerPresent}
              heartRate={vitals.heartRate}
              perfusionIndex={vitals.perfusionIndex}
            />

            {/* Middle: Vital Metrics Grid (Glucose, BP, Pulse, SpO2, Stress, Quick Save) */}
            <VitalMetricsGrid
              vitals={vitals}
              onSaveReading={handleSaveReading}
            />

            {/* Bottom: AuraSpectra AI Agent Panel (with BIA Synergy Context!) */}
            <AIAgentPanel
              vitals={vitals}
              calibration={calibrationProfile}
              aiService={aiService}
            />

          </div>
        )}

        {/* Tab 2: Smart Scale & BIA Agent View */}
        {activeTab === 'smart_scale' && (
          <div className="space-y-5 animate-in fade-in duration-200">
            
            {/* Smart Scale Glass Visualizer & Comprehensive Biometrics */}
            <SmartScalePanel
              metrics={bodyCompMetrics}
              onTriggerSimulation={handleTriggerBiaSimulation}
              onConnectBleScale={handleConnectBleScale}
              scaleConnectionState={scaleConnectionState}
              connectedScaleName={connectedScaleName}
              profile={calibrationProfile}
            />

            {/* AI Agent Panel with Body Composition Context */}
            <AIAgentPanel
              vitals={vitals}
              calibration={calibrationProfile}
              aiService={aiService}
            />

          </div>
        )}

        {/* Tab 3: History & Trends View */}
        {activeTab === 'history' && (
          <div className="animate-in fade-in duration-200">
            <HistoryTrends
              readings={readings}
              onRefresh={() => setReadings(StorageService.getReadings())}
            />
          </div>
        )}

      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-slate-950/80 text-slate-500 text-xs py-4 px-4 text-center mt-auto">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Shield className="w-4 h-4 text-cyan-400" />
            <span>AuraSpectra Multi-Wavelength Optical Metabolic Scanner & BIA Smart Scale Agent</span>
          </div>
          <div className="font-mono text-[11px] text-slate-400">
            Web Bluetooth GATT (0x181B / 0x181D) • 50 kHz AC Bioelectrical Impedance • Multi-Spectral NIR
          </div>
        </div>
      </footer>

      {/* Modals */}
      <CalibrationModal
        isOpen={isCalibrationOpen}
        onClose={() => setIsCalibrationOpen(false)}
        currentProfile={calibrationProfile}
        onSaveProfile={handleSaveCalibrationProfile}
      />

      <DeviceFirmwareModal
        isOpen={isFirmwareOpen}
        onClose={() => setIsFirmwareOpen(false)}
      />

    </div>
  );
};

export default App;
