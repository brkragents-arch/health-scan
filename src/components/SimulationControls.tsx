import React from 'react';
import { SimulationScenario } from '../types';
import { Cpu, Hand, Zap, Activity, Sliders, AlertCircle } from 'lucide-react';

interface SimulationControlsProps {
  scenario: SimulationScenario;
  onSelectScenario: (scenario: SimulationScenario) => void;
  fingerDetected: boolean;
  onToggleFinger: () => void;
  isSimulating: boolean;
}

export const SimulationControls: React.FC<SimulationControlsProps> = ({
  scenario,
  onSelectScenario,
  fingerDetected,
  onToggleFinger,
  isSimulating
}) => {
  if (!isSimulating) return null;

  const scenarios: { key: SimulationScenario; title: string; subtitle: string; badge: string; color: string }[] = [
    {
      key: 'normal_fasting',
      title: 'Optimal Fasting',
      subtitle: '88 mg/dL • 118/76 mmHg • 68 BPM',
      badge: 'Homeostatic',
      color: 'border-emerald-500/50 hover:border-emerald-400'
    },
    {
      key: 'post_prandial_high',
      title: 'Post-Meal Glycemia',
      subtitle: '168 mg/dL • 126/82 mmHg • 76 BPM',
      badge: 'High NIR Absorbance',
      color: 'border-amber-500/50 hover:border-amber-400'
    },
    {
      key: 'stressed_sympathetic',
      title: 'Acute Stress & Sympathetic',
      subtitle: '136 mg/dL • 146/94 mmHg • 98 BPM',
      badge: 'High Arterial Stiffness',
      color: 'border-rose-500/50 hover:border-rose-400'
    },
    {
      key: 'deep_meditation',
      title: 'Deep Vagal Relaxation',
      subtitle: '84 mg/dL • 104/66 mmHg • 54 BPM',
      badge: 'High HRV (RMSSD >65)',
      color: 'border-indigo-500/50 hover:border-indigo-400'
    },
    {
      key: 'hypoglycemic_fasted',
      title: 'Mild Hypoglycemia',
      subtitle: '62 mg/dL • 110/72 mmHg • 84 BPM',
      badge: 'Low Optical Density',
      color: 'border-blue-500/50 hover:border-blue-400'
    }
  ];

  return (
    <div className="rounded-2xl bg-amber-950/20 border border-amber-600/30 p-4 shadow-xl backdrop-blur-sm animate-in fade-in duration-300">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2">
          <div className="p-1.5 rounded-lg bg-amber-500/20 text-amber-400">
            <Cpu className="w-4 h-4 animate-spin text-amber-400" />
          </div>
          <div>
            <span className="text-xs font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
              Multi-Wavelength Bio-Simulator Active
              <span className="w-2 h-2 rounded-full bg-amber-400 animate-ping"></span>
            </span>
            <p className="text-[11px] text-slate-400">
              Select physiological scenarios to observe how blood light absorption curves and metabolic calibrations react in real time
            </p>
          </div>
        </div>

        {/* Finger Placement Toggle */}
        <button
          onClick={onToggleFinger}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium transition ${
            fingerDetected
              ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300 shadow-sm shadow-emerald-950'
              : 'bg-rose-950/80 border-rose-500 text-rose-300 shadow-sm shadow-rose-950'
          }`}
        >
          <Hand className="w-3.5 h-3.5" />
          <span>{fingerDetected ? 'Finger on Sensor (Contact: OK)' : 'Finger Lifted (No Contact)'}</span>
        </button>
      </div>

      {/* Preset Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5">
        {scenarios.map(s => {
          const isSelected = scenario === s.key;
          return (
            <button
              key={s.key}
              onClick={() => onSelectScenario(s.key)}
              className={`p-3 rounded-xl border text-left transition relative flex flex-col justify-between ${
                isSelected
                  ? 'bg-slate-800/90 border-amber-400 ring-2 ring-amber-400/20 shadow-md'
                  : `bg-slate-900/80 ${s.color} text-slate-300`
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-1 mb-1">
                  <span className={`text-xs font-bold ${isSelected ? 'text-amber-300' : 'text-white'}`}>
                    {s.title}
                  </span>
                </div>
                <p className="text-[10px] text-slate-400 font-mono leading-tight mb-2">
                  {s.subtitle}
                </p>
              </div>
              <span className="text-[9px] font-mono px-1.5 py-0.5 rounded bg-slate-950/80 text-cyan-300 border border-slate-800 w-fit">
                {s.badge}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
};
