import React, { useState } from 'react';
import { 
  ProcessedVitals, 
  GlucoseCategory, 
  BloodPressureCategory, 
  StressCategory,
  HistoricalReading 
} from '../types';
import { 
  Droplet, 
  Heart, 
  Activity, 
  Wind, 
  Brain, 
  ShieldCheck, 
  BookmarkPlus, 
  Check, 
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Minus
} from 'lucide-react';

interface VitalMetricsGridProps {
  vitals: ProcessedVitals;
  onSaveReading: (tag: HistoricalReading['mealTag'], notes: string) => void;
}

export const VitalMetricsGrid: React.FC<VitalMetricsGridProps> = ({
  vitals,
  onSaveReading
}) => {
  const [selectedTag, setSelectedTag] = useState<HistoricalReading['mealTag']>('fasting');
  const [readingNotes, setReadingNotes] = useState<string>('');
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  const handleSave = () => {
    if (!vitals.fingerPresent || vitals.glucoseMgDl === 0) return;
    onSaveReading(selectedTag, readingNotes);
    setSaveSuccess(true);
    setReadingNotes('');
    setTimeout(() => setSaveSuccess(false), 2400);
  };

  // Helper formatting functions
  const getGlucoseBadge = (cat: GlucoseCategory) => {
    switch (cat) {
      case 'hypoglycemic':
        return { label: 'Hypoglycemia', bg: 'bg-rose-950/80 border-rose-500 text-rose-300' };
      case 'optimal_fasting':
        return { label: 'Optimal Fasting', bg: 'bg-emerald-950/80 border-emerald-500 text-emerald-300' };
      case 'normal_postmeal':
        return { label: 'Normal Post-Meal', bg: 'bg-teal-950/80 border-teal-500 text-teal-300' };
      case 'pre_diabetic':
        return { label: 'Elevated / Caution', bg: 'bg-amber-950/80 border-amber-500 text-amber-300' };
      case 'hyperglycemic':
        return { label: 'Hyperglycemia Alert', bg: 'bg-red-950/80 border-red-500 text-red-300' };
    }
  };

  const getBpBadge = (cat: BloodPressureCategory) => {
    switch (cat) {
      case 'optimal':
        return { label: 'Optimal (<120/<80)', bg: 'bg-emerald-950/80 border-emerald-500 text-emerald-300' };
      case 'elevated':
        return { label: 'Elevated (120-129)', bg: 'bg-yellow-950/80 border-yellow-500 text-yellow-300' };
      case 'hypertension_1':
        return { label: 'Stage 1 Hypertension', bg: 'bg-amber-950/80 border-amber-500 text-amber-300' };
      case 'hypertension_2':
        return { label: 'Stage 2 Hypertension', bg: 'bg-rose-950/80 border-rose-500 text-rose-300' };
      case 'crisis':
        return { label: 'Hypertensive Crisis', bg: 'bg-red-950/90 border-red-500 text-red-200' };
    }
  };

  const getStressBadge = (cat: StressCategory) => {
    switch (cat) {
      case 'deep_relaxation':
        return { label: 'Deep Vagal Tone', bg: 'bg-indigo-950/80 border-indigo-500 text-indigo-300' };
      case 'homeostatic':
        return { label: 'Balanced Homeostasis', bg: 'bg-emerald-950/80 border-emerald-500 text-emerald-300' };
      case 'mild_stress':
        return { label: 'Moderate Sympathetic', bg: 'bg-amber-950/80 border-amber-500 text-amber-300' };
      case 'high_stress':
        return { label: 'High Stress Load', bg: 'bg-rose-950/80 border-rose-500 text-rose-300' };
    }
  };

  const glucoseBadge = getGlucoseBadge(vitals.glucoseCategory);
  const bpBadge = getBpBadge(vitals.bpCategory);
  const stressBadge = getStressBadge(vitals.stressCategory);

  return (
    <div className="space-y-4">
      {/* 4 Core Vital Cards Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        
        {/* 1. Blood Glucose Card */}
        <div className="relative rounded-2xl bg-gradient-to-br from-slate-900 to-slate-900/90 border border-slate-800 p-5 shadow-xl hover:border-amber-500/40 transition group overflow-hidden">
          <div className="absolute top-0 right-0 w-28 h-28 bg-amber-500/10 rounded-full blur-2xl pointer-events-none group-hover:bg-amber-500/20 transition"></div>
          
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-amber-950/80 border border-amber-600/40 text-amber-400">
                <Droplet className="w-5 h-5 fill-amber-400/20" />
              </div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Blood Glucose
              </span>
            </div>
            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${glucoseBadge.bg}`}>
              {glucoseBadge.label}
            </span>
          </div>

          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-3xl font-extrabold tracking-tight text-white font-mono">
              {vitals.fingerPresent ? vitals.glucoseMgDl : '--'}
            </span>
            <span className="text-sm font-semibold text-amber-400">mg/dL</span>
            <span className="text-xs text-slate-500 ml-auto font-mono">
              {vitals.fingerPresent ? `(${vitals.glucoseMmolL} mmol/L)` : ''}
            </span>
          </div>

          {/* Visual Glycemic Slider Bar */}
          <div className="space-y-1 mt-3">
            <div className="h-1.5 w-full bg-slate-800 rounded-full overflow-hidden flex">
              <div className="w-[20%] bg-blue-500/60" title="Hypoglycemic (<70)"></div>
              <div className="w-[30%] bg-emerald-500/80" title="Normal Fasting (70-99)"></div>
              <div className="w-[25%] bg-teal-500/80" title="Normal Post-Meal (100-139)"></div>
              <div className="w-[25%] bg-amber-500/80" title="Elevated (>140)"></div>
            </div>
            <div className="flex justify-between text-[10px] text-slate-500 font-mono">
              <span>70</span>
              <span>100</span>
              <span>140</span>
              <span>200+</span>
            </div>
          </div>

          <div className="mt-3 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span>810nm Isobestic Shift</span>
            <span className="text-amber-300 font-mono font-medium">
              {vitals.fingerPresent ? '±0.06 ΔOD' : '--'}
            </span>
          </div>
        </div>

        {/* 2. Cuffless Blood Pressure Card */}
        <div className="relative rounded-2xl bg-gradient-to-br from-slate-900 to-slate-900/90 border border-slate-800 p-5 shadow-xl hover:border-cyan-500/40 transition group overflow-hidden">
          <div className="absolute top-0 right-0 w-28 h-28 bg-cyan-500/10 rounded-full blur-2xl pointer-events-none group-hover:bg-cyan-500/20 transition"></div>

          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-cyan-950/80 border border-cyan-600/40 text-cyan-400">
                <Activity className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Blood Pressure
              </span>
            </div>
            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${bpBadge.bg}`}>
              {bpBadge.label}
            </span>
          </div>

          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-3xl font-extrabold tracking-tight text-white font-mono">
              {vitals.fingerPresent ? `${vitals.systolicBp}/${vitals.diastolicBp}` : '--/--'}
            </span>
            <span className="text-sm font-semibold text-cyan-400">mmHg</span>
          </div>

          <p className="text-xs text-slate-400 mt-2">
            Derived via Pulse Wave Velocity (PWV) & Augmentation Index
          </p>

          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span>Vascular Stiffness</span>
            <span className="text-cyan-300 font-mono font-medium">
              {vitals.fingerPresent ? 'Normal Elastic' : '--'}
            </span>
          </div>
        </div>

        {/* 3. Pulse & Heart Rate Card */}
        <div className="relative rounded-2xl bg-gradient-to-br from-slate-900 to-slate-900/90 border border-slate-800 p-5 shadow-xl hover:border-rose-500/40 transition group overflow-hidden">
          <div className="absolute top-0 right-0 w-28 h-28 bg-rose-500/10 rounded-full blur-2xl pointer-events-none group-hover:bg-rose-500/20 transition"></div>

          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-rose-950/80 border border-rose-600/40 text-rose-400">
                <Heart className="w-5 h-5 fill-rose-500/30 animate-pulse" />
              </div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Pulse / Heart Rate
              </span>
            </div>
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full border bg-emerald-950/80 border-emerald-500 text-emerald-300">
              {vitals.heartRate > 100 ? 'Tachycardia' : vitals.heartRate < 60 ? 'Bradycardia' : 'Normal Sinus'}
            </span>
          </div>

          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-3xl font-extrabold tracking-tight text-white font-mono">
              {vitals.fingerPresent ? vitals.heartRate : '--'}
            </span>
            <span className="text-sm font-semibold text-rose-400">BPM</span>
          </div>

          <div className="flex items-center gap-2 mt-3 text-xs text-slate-400">
            <span>HRV (RMSSD):</span>
            <span className="font-mono text-emerald-400 font-semibold">
              {vitals.fingerPresent ? `${vitals.hrvRmssd} ms` : '--'}
            </span>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span>Perfusion Index</span>
            <span className="text-emerald-300 font-mono font-medium">
              {vitals.fingerPresent ? `${vitals.perfusionIndex}%` : '--'}
            </span>
          </div>
        </div>

        {/* 4. SpO2 Oxygenation Card */}
        <div className="relative rounded-2xl bg-gradient-to-br from-slate-900 to-slate-900/90 border border-slate-800 p-5 shadow-xl hover:border-purple-500/40 transition group overflow-hidden">
          <div className="absolute top-0 right-0 w-28 h-28 bg-purple-500/10 rounded-full blur-2xl pointer-events-none group-hover:bg-purple-500/20 transition"></div>

          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-xl bg-purple-950/80 border border-purple-600/40 text-purple-400">
                <Wind className="w-5 h-5" />
              </div>
              <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                Blood Oxygen (SpO2)
              </span>
            </div>
            <span className="text-[10px] font-medium px-2 py-0.5 rounded-full border bg-emerald-950/80 border-emerald-500 text-emerald-300">
              {vitals.spo2 >= 95 ? 'Normal (>95%)' : 'Caution'}
            </span>
          </div>

          <div className="flex items-baseline gap-2 mb-2">
            <span className="text-3xl font-extrabold tracking-tight text-white font-mono">
              {vitals.fingerPresent ? vitals.spo2 : '--'}
            </span>
            <span className="text-sm font-semibold text-purple-400">%</span>
          </div>

          <p className="text-xs text-slate-400 mt-2">
            660nm Red / 940nm Infrared Ratio-of-Ratios
          </p>

          <div className="mt-4 pt-3 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
            <span>Signal Quality (SQI)</span>
            <span className="text-purple-300 font-mono font-medium">
              {vitals.fingerPresent ? `${vitals.signalQualityIndex}%` : '--'}
            </span>
          </div>
        </div>

      </div>

      {/* Secondary Bar: Autonomic Stress & Quick Save Bar */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        
        {/* Stress & Autonomic Balance Banner */}
        <div className="lg:col-span-2 rounded-2xl bg-slate-900/90 border border-slate-800 p-4 shadow-xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3 w-full sm:w-auto">
            <div className="p-2.5 rounded-xl bg-indigo-950/80 border border-indigo-600/40 text-indigo-400">
              <Brain className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-400 uppercase tracking-wider">
                  Autonomic Nervous System & Stress Index
                </span>
                <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${stressBadge.bg}`}>
                  {stressBadge.label}
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Baevsky Index: <span className="font-mono font-bold text-white">{vitals.fingerPresent ? vitals.stressIndex : '--'}</span> (Parasympathetic / Sympathetic Balance)
              </p>
            </div>
          </div>

          {/* Balance Ratio Bar */}
          <div className="w-full sm:w-56 space-y-1">
            <div className="flex justify-between text-[10px] text-slate-400 font-medium">
              <span>Parasympathetic (Calm)</span>
              <span>Sympathetic (Stress)</span>
            </div>
            <div className="h-2 w-full bg-slate-800 rounded-full overflow-hidden flex">
              <div 
                className="bg-emerald-500 transition-all duration-500" 
                style={{ width: `${100 - vitals.sympatheticRatio}%` }}
              ></div>
              <div 
                className="bg-rose-500 transition-all duration-500" 
                style={{ width: `${vitals.sympatheticRatio}%` }}
              ></div>
            </div>
          </div>
        </div>

        {/* Save Current Reading Action Card */}
        <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-4 shadow-xl flex flex-col justify-between gap-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
              <BookmarkPlus className="w-4 h-4 text-cyan-400" />
              Save Reading
            </span>
            {saveSuccess && (
              <span className="text-xs text-emerald-400 flex items-center gap-1 animate-fadeIn">
                <Check className="w-3.5 h-3.5" /> Saved!
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <select
              value={selectedTag}
              onChange={e => setSelectedTag(e.target.value as any)}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-200 focus:outline-none focus:border-cyan-500"
            >
              <option value="fasting">Fasting</option>
              <option value="pre_meal">Pre-Meal</option>
              <option value="post_meal">Post-Meal</option>
              <option value="workout">Workout</option>
              <option value="bedtime">Bedtime</option>
              <option value="general">General</option>
            </select>

            <input
              type="text"
              placeholder="Notes (optional)..."
              value={readingNotes}
              onChange={e => setReadingNotes(e.target.value)}
              className="flex-1 px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-cyan-500"
            />
          </div>

          <button
            onClick={handleSave}
            disabled={!vitals.fingerPresent || vitals.glucoseMgDl === 0}
            className="w-full py-1.5 rounded-lg bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 text-white font-medium text-xs transition shadow-md shadow-cyan-950 flex items-center justify-center gap-1.5"
          >
            <BookmarkPlus className="w-3.5 h-3.5" />
            Record Scan to History
          </button>
        </div>

      </div>
    </div>
  );
};
