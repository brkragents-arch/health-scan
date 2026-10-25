import React, { useState } from 'react';
import { 
  BodyCompositionMetrics, 
  BiaSimulationPreset, 
  CalibrationProfile,
  ConnectionState
} from '../types';
import { BiaService } from '../services/biaService';
import { 
  Scale, 
  Zap, 
  Bluetooth, 
  BluetoothConnected, 
  Activity, 
  Droplet, 
  Flame, 
  Sparkles, 
  ShieldCheck, 
  Layers, 
  Dna, 
  Clock, 
  UserCheck, 
  Check, 
  Info,
  ChevronRight,
  TrendingDown,
  TrendingUp,
  RefreshCw
} from 'lucide-react';

interface SmartScalePanelProps {
  metrics: BodyCompositionMetrics;
  onTriggerSimulation: (preset: BiaSimulationPreset) => void;
  onConnectBleScale: () => void;
  scaleConnectionState: ConnectionState;
  connectedScaleName: string | null;
  profile: CalibrationProfile;
}

export const SmartScalePanel: React.FC<SmartScalePanelProps> = ({
  metrics,
  onTriggerSimulation,
  onConnectBleScale,
  scaleConnectionState,
  connectedScaleName,
  profile
}) => {
  const [unit, setUnit] = useState<'kg' | 'lbs'>('kg');
  const [selectedPreset, setSelectedPreset] = useState<BiaSimulationPreset>('optimal_healthy');

  const presets: { key: BiaSimulationPreset; label: string; desc: string; color: string }[] = [
    {
      key: 'optimal_healthy',
      label: 'Optimal Healthy',
      desc: '69.8 kg • 19.5% Fat • 52kg Muscle • Visceral 6',
      color: 'border-emerald-500/50 hover:border-emerald-400'
    },
    {
      key: 'athletic_lean',
      label: 'Athletic / Lean',
      desc: '76.4 kg • 12.8% Fat • High Muscle • Phase Angle 8.2°',
      color: 'border-cyan-500/50 hover:border-cyan-400'
    },
    {
      key: 'visceral_adiposity',
      label: 'Elevated Visceral Fat',
      desc: '89.2 kg • 32.4% Fat • Visceral 13 (High) • Insulin Strain',
      color: 'border-amber-500/50 hover:border-amber-400'
    },
    {
      key: 'dehydrated',
      label: 'Dehydrated State',
      desc: '67.5 kg • 46.2% Water (Low) • High Blood Viscosity',
      color: 'border-blue-500/50 hover:border-blue-400'
    },
    {
      key: 'sarcopenic',
      label: 'Sarcopenic / Low Muscle',
      desc: '62.0 kg • 30.5% Fat • Low Muscle Mass (37.8kg)',
      color: 'border-rose-500/50 hover:border-rose-400'
    }
  ];

  const handleStepOn = (presetKey: BiaSimulationPreset) => {
    setSelectedPreset(presetKey);
    onTriggerSimulation(presetKey);
  };

  // Helper formatting badges
  const getFatBadge = (cat: BodyCompositionMetrics['bodyFatCategory']) => {
    switch (cat) {
      case 'athletic':
        return { label: 'Athletic Lean', bg: 'bg-cyan-950/80 border-cyan-500 text-cyan-300' };
      case 'fitness':
        return { label: 'Fitness Optimal', bg: 'bg-emerald-950/80 border-emerald-500 text-emerald-300' };
      case 'acceptable':
        return { label: 'Acceptable', bg: 'bg-teal-950/80 border-teal-500 text-teal-300' };
      case 'elevated':
        return { label: 'Elevated Adiposity', bg: 'bg-amber-950/80 border-amber-500 text-amber-300' };
      case 'essential':
      default:
        return { label: 'Essential Fat', bg: 'bg-blue-950/80 border-blue-500 text-blue-300' };
    }
  };

  const getVisceralBadge = (lvl: number) => {
    if (lvl <= 9) return { label: 'Optimal (<9)', bg: 'bg-emerald-950/80 border-emerald-500 text-emerald-300' };
    if (lvl <= 14) return { label: 'Caution (10-14)', bg: 'bg-amber-950/80 border-amber-500 text-amber-300' };
    return { label: 'Excessive (15+)', bg: 'bg-rose-950/80 border-rose-500 text-rose-300' };
  };

  const fatBadge = getFatBadge(metrics.bodyFatCategory);
  const visceralBadge = getVisceralBadge(metrics.visceralFatLevel);

  const displayWeight = unit === 'kg' ? metrics.weightKg : metrics.weightLbs;

  return (
    <div className="space-y-5">
      
      {/* Smart Scale Hardware & Interactive Simulator Header */}
      <div className="rounded-2xl bg-gradient-to-r from-slate-900 via-indigo-950/30 to-slate-900 border border-slate-800 p-5 shadow-xl backdrop-blur-sm">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-cyan-950/80 border border-cyan-600/40 text-cyan-400 shadow-lg shadow-cyan-950">
              <Scale className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white tracking-tight">
                  Bioelectrical Impedance Smart Scale (BIA)
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-cyan-950/80 border border-cyan-800 text-cyan-300">
                  50 kHz Micro-Current
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                Multi-frequency AC tissue conductivity analysis • Fat, Skeletal Muscle, Water & Visceral Fat
              </p>
            </div>
          </div>

          {/* Scale Actions (Connect BLE Scale & Unit Toggle) */}
          <div className="flex items-center flex-wrap gap-2.5">
            
            {/* Unit Toggle */}
            <div className="flex items-center bg-slate-800/80 p-0.5 rounded-lg border border-slate-700 text-xs">
              <button
                onClick={() => setUnit('kg')}
                className={`px-2.5 py-1 rounded-md font-mono transition ${
                  unit === 'kg' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                KG
              </button>
              <button
                onClick={() => setUnit('lbs')}
                className={`px-2.5 py-1 rounded-md font-mono transition ${
                  unit === 'lbs' ? 'bg-cyan-600 text-white font-bold' : 'text-slate-400 hover:text-white'
                }`}
              >
                LBS
              </button>
            </div>

            {/* Web Bluetooth Scale Button */}
            {scaleConnectionState === 'connected' ? (
              <div className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-emerald-950/80 border border-emerald-600 text-emerald-300 text-xs font-medium">
                <BluetoothConnected className="w-4 h-4 animate-bounce" />
                <span>{connectedScaleName || 'Scale Connected'}</span>
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
              </div>
            ) : (
              <button
                onClick={onConnectBleScale}
                className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-indigo-600/90 hover:bg-indigo-500 border border-indigo-400/30 text-white transition text-xs font-medium shadow-md shadow-indigo-950"
                title="Pair physical smart scale over Web Bluetooth (SIG 0x181B / 0x181D)"
              >
                <Bluetooth className="w-4 h-4" />
                <span>Pair Bluetooth Scale</span>
              </button>
            )}

            {/* Quick Step-On Simulation Button */}
            <button
              onClick={() => handleStepOn(selectedPreset)}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 text-white transition text-xs font-semibold shadow-md shadow-cyan-950"
              title="Simulate stepping on smart scale barefoot"
            >
              <Zap className="w-4 h-4 text-cyan-200" />
              <span>Step On Scale (Simulate)</span>
            </button>

          </div>

        </div>

        {/* Step-on Scale Presets Row */}
        <div className="mt-4 pt-4 border-t border-slate-800/80 space-y-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 block">
            Select Body Composition Physiology Preset:
          </span>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2">
            {presets.map(p => (
              <button
                key={p.key}
                onClick={() => handleStepOn(p.key)}
                className={`p-2.5 rounded-xl border text-left transition text-xs ${
                  selectedPreset === p.key
                    ? 'bg-slate-800 border-cyan-400 ring-2 ring-cyan-500/20'
                    : `bg-slate-900/60 ${p.color} text-slate-300`
                }`}
              >
                <div className="font-bold text-white text-xs mb-0.5">{p.label}</div>
                <div className="text-[10px] text-slate-400 font-mono leading-tight">{p.desc}</div>
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Main Glass Scale Stage & Measurement Display */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        
        {/* Left: Virtual Tempered Glass Smart Scale */}
        <div className="rounded-3xl bg-gradient-to-b from-slate-900 via-slate-950 to-slate-900 border-2 border-slate-800 p-6 shadow-2xl relative overflow-hidden flex flex-col items-center justify-between min-h-[360px]">
          
          {/* Subtle ITO Glass Electrode Rings */}
          <div className="absolute top-8 left-8 w-24 h-24 rounded-full border-2 border-cyan-500/20 pointer-events-none"></div>
          <div className="absolute top-8 right-8 w-24 h-24 rounded-full border-2 border-cyan-500/20 pointer-events-none"></div>
          <div className="absolute bottom-8 left-8 w-24 h-24 rounded-full border-2 border-cyan-500/20 pointer-events-none"></div>
          <div className="absolute bottom-8 right-8 w-24 h-24 rounded-full border-2 border-cyan-500/20 pointer-events-none"></div>

          {/* Scale Brand Logo */}
          <div className="text-[11px] font-mono tracking-widest text-slate-500 uppercase mt-1">
            AURASPECTRA • BIA BIO-IMPEDANCE
          </div>

          {/* High-Tech Glowing LED Display */}
          <div className="w-full max-w-xs my-auto py-5 px-6 rounded-2xl bg-black/90 border border-slate-800 text-center shadow-inner relative overflow-hidden">
            
            {/* LED Status Indicator */}
            <div className="flex items-center justify-center gap-2 mb-1.5">
              {metrics.measurementStage === 'measuring_bia' ? (
                <div className="flex items-center gap-1.5 text-cyan-400 text-[11px] font-mono animate-pulse">
                  <Zap className="w-3.5 h-3.5" />
                  <span>50kHz AC Impedance Test...</span>
                </div>
              ) : metrics.measurementStage === 'detecting_weight' || metrics.measurementStage === 'stabilizing_weight' ? (
                <div className="flex items-center gap-1.5 text-amber-400 text-[11px] font-mono animate-pulse">
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  <span>Stabilizing Load Cells...</span>
                </div>
              ) : (
                <div className="flex items-center gap-1.5 text-emerald-400 text-[11px] font-mono">
                  <Check className="w-3.5 h-3.5" />
                  <span>Measurement Locked</span>
                </div>
              )}
            </div>

            {/* Big LED Digits */}
            <div className="flex items-baseline justify-center gap-2">
              <span className="text-5xl font-extrabold font-mono tracking-tight text-white drop-shadow-[0_0_15px_rgba(6,182,212,0.4)]">
                {displayWeight > 0 ? displayWeight : '--'}
              </span>
              <span className="text-lg font-bold font-mono text-cyan-400">{unit}</span>
            </div>

            {/* Sub-indices display */}
            <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex items-center justify-between text-[11px] font-mono text-slate-400">
              <span>BMI: <strong className="text-white">{metrics.bmi || '--'}</strong></span>
              <span>FAT: <strong className="text-amber-400">{metrics.bodyFatPct || '--'}%</strong></span>
              <span>MUSCLE: <strong className="text-emerald-400">{metrics.muscleMassKg || '--'}kg</strong></span>
            </div>

            {/* Electrical Micro-Current Wave Animation when measuring */}
            {metrics.measurementStage === 'measuring_bia' && (
              <div className="absolute inset-x-0 bottom-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent animate-beam"></div>
            )}
          </div>

          {/* Electrode Touch Status Footer */}
          <div className="text-center text-[11px] text-slate-500 font-mono">
            {metrics.measurementStage === 'measuring_bia' ? (
              <span className="text-cyan-400 animate-pulse">
                ⚡ Passing 500µA AC Micro-Current through Left & Right Foot...
              </span>
            ) : (
              <span>Barefoot Contact: Dual-Foot Stainless Steel Electrodes</span>
            )}
          </div>

        </div>

        {/* Right: Key Body Composition Cards (2 columns on lg) */}
        <div className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-2 gap-4">
          
          {/* 1. Body Fat & Adipose Breakdown */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-amber-500/40 transition">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-amber-950/80 border border-amber-600/40 text-amber-400">
                  <Flame className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Body Fat Analysis
                </span>
              </div>
              <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${fatBadge.bg}`}>
                {fatBadge.label}
              </span>
            </div>

            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-3xl font-extrabold font-mono text-white">
                {metrics.bodyFatPct}%
              </span>
              <span className="text-xs text-slate-400 font-mono">
                ({metrics.bodyFatKg} kg Fat Mass)
              </span>
            </div>

            <p className="text-[11px] text-slate-400 leading-tight mb-3">
              Non-conductive lipid matrix. High resistance ($R$) to AC current due to low (~10%) water content.
            </p>

            <div className="space-y-1.5 pt-2 border-t border-slate-800 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Subcutaneous Fat:</span>
                <span className="font-mono text-slate-200">{metrics.subcutaneousFatPct}%</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Fat-Free Mass (FFM):</span>
                <span className="font-mono text-emerald-400 font-semibold">
                  {(metrics.weightKg - metrics.bodyFatKg).toFixed(1)} kg
                </span>
              </div>
            </div>
          </div>

          {/* 2. Skeletal Muscle & Lean Mass */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-emerald-500/40 transition">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-emerald-950/80 border border-emerald-600/40 text-emerald-400">
                  <Dna className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Skeletal Muscle Mass
                </span>
              </div>
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full border bg-emerald-950/80 border-emerald-500 text-emerald-300">
                High Glucose Sink
              </span>
            </div>

            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-3xl font-extrabold font-mono text-white">
                {metrics.skeletalMuscleKg}
              </span>
              <span className="text-xs font-semibold text-emerald-400">kg SMM</span>
              <span className="text-xs text-slate-400 font-mono ml-auto">
                ({metrics.skeletalMusclePct}%)
              </span>
            </div>

            <p className="text-[11px] text-slate-400 leading-tight mb-3">
              Electrolyte-rich intracellular fluid conducts micro-current with lowest resistance ($R$). Absorbs &gt;80% of post-meal glucose!
            </p>

            <div className="space-y-1.5 pt-2 border-t border-slate-800 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Total Muscle Mass:</span>
                <span className="font-mono text-slate-200">{metrics.muscleMassKg} kg</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Bone Mineral Mass:</span>
                <span className="font-mono text-slate-200">{metrics.boneMassKg} kg</span>
              </div>
            </div>
          </div>

          {/* 3. Visceral Fat Level (Metabolic Risk Engine) */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-rose-500/40 transition">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-rose-950/80 border border-rose-600/40 text-rose-400">
                  <Activity className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Visceral Fat Level
                </span>
              </div>
              <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${visceralBadge.bg}`}>
                {visceralBadge.label}
              </span>
            </div>

            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-3xl font-extrabold font-mono text-white">
                Level {metrics.visceralFatLevel}
              </span>
              <span className="text-xs text-slate-500 font-mono">/ 59 scale</span>
            </div>

            <p className="text-[11px] text-slate-400 leading-tight mb-3">
              Deep intra-abdominal fat surrounding vital organs. Strongest driver of insulin resistance and blood pressure spikes.
            </p>

            <div className="space-y-1 pt-2 border-t border-slate-800">
              <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden flex">
                <div className="w-[30%] bg-emerald-500" title="Optimal (<9)"></div>
                <div className="w-[20%] bg-amber-500" title="Elevated (10-14)"></div>
                <div className="w-[50%] bg-rose-500" title="Excessive (15+)"></div>
              </div>
              <div className="flex justify-between text-[10px] text-slate-500 font-mono">
                <span>1 (Optimal)</span>
                <span>9</span>
                <span>14</span>
                <span>20+</span>
              </div>
            </div>
          </div>

          {/* 4. Total Body Water & Cellular Phase Angle */}
          <div className="p-4 rounded-2xl bg-slate-900/90 border border-slate-800 hover:border-cyan-500/40 transition">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2">
                <div className="p-2 rounded-xl bg-cyan-950/80 border border-cyan-600/40 text-cyan-400">
                  <Droplet className="w-4 h-4" />
                </div>
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                  Hydration & Cellular Health
                </span>
              </div>
              <span className="text-[10px] font-medium px-2 py-0.5 rounded-full border bg-cyan-950/80 border-cyan-500 text-cyan-300">
                {metrics.hydrationStatus.toUpperCase()}
              </span>
            </div>

            <div className="flex items-baseline gap-2 mb-2">
              <span className="text-3xl font-extrabold font-mono text-white">
                {metrics.totalBodyWaterPct}%
              </span>
              <span className="text-xs text-cyan-400 font-mono font-semibold">
                ({metrics.totalBodyWaterLiters} L)
              </span>
            </div>

            <p className="text-[11px] text-slate-400 leading-tight mb-3">
              Cellular Phase Angle ($\\theta = \\arctan(X_c / R)$) indicates cell membrane integrity and capacitor function.
            </p>

            <div className="space-y-1.5 pt-2 border-t border-slate-800 text-xs">
              <div className="flex justify-between text-slate-400">
                <span>Phase Angle ($\\theta$):</span>
                <span className="font-mono text-cyan-300 font-bold">{metrics.phaseAngleDeg}°</span>
              </div>
              <div className="flex justify-between text-slate-400">
                <span>Electrical Resistance ($R$):</span>
                <span className="font-mono text-slate-300">{metrics.impedanceOhms} Ω</span>
              </div>
            </div>
          </div>

        </div>

      </div>

      {/* Metabolic Rate & Cellular Vitality Footer Banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        
        <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-purple-950/80 border border-purple-600/40 text-purple-400">
            <Flame className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-semibold text-slate-400">Basal Metabolic Rate</span>
            <p className="text-lg font-bold font-mono text-white">
              {metrics.bmrKcal} <span className="text-xs text-purple-400 font-sans">kcal/day</span>
            </p>
            <span className="text-[10px] text-slate-500">Katch-McArdle LBM Formula</span>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-indigo-950/80 border border-indigo-600/40 text-indigo-400">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-semibold text-slate-400">Metabolic Biological Age</span>
            <p className="text-lg font-bold font-mono text-white">
              {metrics.metabolicAge} <span className="text-xs text-indigo-400 font-sans">years</span>
            </p>
            <span className="text-[10px] text-slate-500">
              {metrics.metabolicAge < profile.age ? 'Younger than chronological age 🎉' : 'Opportunity for recomposition'}
            </span>
          </div>
        </div>

        <div className="p-3.5 rounded-2xl bg-slate-900/90 border border-slate-800 flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-teal-950/80 border border-teal-600/40 text-teal-400">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <span className="text-[10px] uppercase font-semibold text-slate-400">Cellular Membrane Integrity</span>
            <p className="text-lg font-bold font-mono text-white">
              {metrics.phaseAngleDeg}° <span className="text-xs text-teal-400 font-sans">Phase Angle</span>
            </p>
            <span className="text-[10px] text-slate-500">
              {metrics.phaseAngleDeg >= 6.5 ? 'Robust cellular capacitance' : 'Cellular restoration mode'}
            </span>
          </div>
        </div>

      </div>

    </div>
  );
};
