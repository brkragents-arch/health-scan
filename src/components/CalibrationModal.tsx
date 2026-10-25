import React, { useState } from 'react';
import { CalibrationProfile } from '../types';
import { Sliders, CheckCircle2, Info, ShieldCheck, User, Sparkles, Scale, Ruler } from 'lucide-react';

interface CalibrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentProfile: CalibrationProfile;
  onSaveProfile: (profile: CalibrationProfile) => void;
}

export const CalibrationModal: React.FC<CalibrationModalProps> = ({
  isOpen,
  onClose,
  currentProfile,
  onSaveProfile
}) => {
  const [formData, setFormData] = useState<CalibrationProfile>({ 
    ...currentProfile,
    heightCm: currentProfile.heightCm || 175,
    baselineWeightKg: currentProfile.baselineWeightKg || 70.0
  });
  const [success, setSuccess] = useState<boolean>(false);

  if (!isOpen) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();

    const updated: CalibrationProfile = {
      ...formData,
      lastCalibratedAt: Date.now()
    };

    onSaveProfile(updated);
    setSuccess(true);
    setTimeout(() => {
      setSuccess(false);
      onClose();
    }, 1200);
  };

  const skinTypes = [
    { type: 1, label: 'Type I', desc: 'Pale white / Freckles', hex: '#fbe2d5' },
    { type: 2, label: 'Type II', desc: 'Fair / Burns easily', hex: '#f0c7a5' },
    { type: 3, label: 'Type III', desc: 'Medium / Olive', hex: '#d4a179' },
    { type: 4, label: 'Type IV', desc: 'Moderate brown', hex: '#ad6f49' },
    { type: 5, label: 'Type V', desc: 'Dark brown', hex: '#774728' },
    { type: 6, label: 'Type VI', desc: 'Deep black / Rich melanin', hex: '#3d2516' },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4 animate-in fade-in duration-200 max-h-[90vh] overflow-y-auto">
        
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-cyan-950/80 border border-cyan-600/40 text-cyan-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Individual Bio-Optical & BIA Calibration</h3>
              <p className="text-xs text-slate-400">Calibrate optical absorption curves and body impedance formulas</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
          >
            ✕
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSave} className="space-y-4 text-xs">
          
          {/* User Details */}
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-slate-300 font-medium mb-1">User Name</label>
              <input
                type="text"
                value={formData.userName}
                onChange={e => setFormData({ ...formData, userName: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-cyan-500"
                required
              />
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">Age</label>
              <input
                type="number"
                min="10"
                max="105"
                value={formData.age}
                onChange={e => setFormData({ ...formData, age: parseInt(e.target.value) || 30 })}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-cyan-500 font-mono"
                required
              />
            </div>
            <div>
              <label className="block text-slate-300 font-medium mb-1">Gender (BIA)</label>
              <select
                value={formData.gender}
                onChange={e => setFormData({ ...formData, gender: e.target.value as any })}
                className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-white focus:outline-none focus:border-cyan-500"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other / Unisex</option>
              </select>
            </div>
          </div>

          {/* Height and Baseline Weight (Crucial for BIA H^2 / R) */}
          <div className="grid grid-cols-2 gap-3 p-3 rounded-xl bg-slate-950/50 border border-slate-800">
            <div>
              <label className="block text-slate-300 font-medium mb-1 flex items-center gap-1.5">
                <Ruler className="w-3.5 h-3.5 text-cyan-400" />
                <span>Height (cm) - Essential for BIA</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  min="100"
                  max="240"
                  value={formData.heightCm}
                  onChange={e => setFormData({ ...formData, heightCm: parseInt(e.target.value) || 175 })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-cyan-300 font-mono focus:outline-none focus:border-cyan-500"
                  required
                />
                <span className="absolute right-3 top-2.5 text-[11px] text-slate-500 font-mono">cm</span>
              </div>
            </div>

            <div>
              <label className="block text-slate-300 font-medium mb-1 flex items-center gap-1.5">
                <Scale className="w-3.5 h-3.5 text-amber-400" />
                <span>Baseline Weight (kg)</span>
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.1"
                  min="30"
                  max="250"
                  value={formData.baselineWeightKg}
                  onChange={e => setFormData({ ...formData, baselineWeightKg: parseFloat(e.target.value) || 70.0 })}
                  className="w-full px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-amber-300 font-mono focus:outline-none focus:border-cyan-500"
                  required
                />
                <span className="absolute right-3 top-2.5 text-[11px] text-slate-500 font-mono">kg</span>
              </div>
            </div>
          </div>

          {/* Skin Phototype (Fitzpatrick Scale) */}
          <div>
            <label className="block text-slate-300 font-medium mb-1.5 flex items-center justify-between">
              <span>Fitzpatrick Skin Phototype (Optical Melanin Compensation)</span>
              <span className="text-[11px] text-cyan-400 font-mono">Type {formData.skinToneFitzpatrick}</span>
            </label>
            <div className="grid grid-cols-6 gap-2">
              {skinTypes.map(s => (
                <button
                  type="button"
                  key={s.type}
                  onClick={() => setFormData({ ...formData, skinToneFitzpatrick: s.type })}
                  className={`p-2 rounded-xl border flex flex-col items-center gap-1 transition ${
                    formData.skinToneFitzpatrick === s.type
                      ? 'border-cyan-400 bg-cyan-950/40 ring-2 ring-cyan-500/30'
                      : 'border-slate-800 bg-slate-800/40 hover:border-slate-700'
                  }`}
                  title={`${s.label}: ${s.desc}`}
                >
                  <span
                    className="w-5 h-5 rounded-full border border-slate-600 shadow-sm"
                    style={{ backgroundColor: s.hex }}
                  ></span>
                  <span className="text-[10px] font-mono text-slate-300">{s.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Clinical Reference Benchmarks */}
          <div className="p-3.5 rounded-xl bg-slate-950/70 border border-slate-800/80 space-y-3">
            <span className="text-slate-300 font-semibold block text-[11px] uppercase tracking-wider text-cyan-400">
              Gold-Standard Reference Calibration
            </span>

            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-slate-400 mb-1 text-[11px]">Fasting Glucose</label>
                <div className="relative">
                  <input
                    type="number"
                    min="50"
                    max="350"
                    value={formData.baselineFastingGlucose}
                    onChange={e => setFormData({ ...formData, baselineFastingGlucose: parseInt(e.target.value) || 90 })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-amber-300 font-mono focus:outline-none focus:border-cyan-500"
                    required
                  />
                  <span className="absolute right-2 top-2 text-[10px] text-slate-500">mg/dL</span>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 text-[11px]">Systolic BP</label>
                <div className="relative">
                  <input
                    type="number"
                    min="70"
                    max="220"
                    value={formData.baselineSystolic}
                    onChange={e => setFormData({ ...formData, baselineSystolic: parseInt(e.target.value) || 120 })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-cyan-300 font-mono focus:outline-none focus:border-cyan-500"
                    required
                  />
                  <span className="absolute right-2 top-2 text-[10px] text-slate-500">mmHg</span>
                </div>
              </div>

              <div>
                <label className="block text-slate-400 mb-1 text-[11px]">Diastolic BP</label>
                <div className="relative">
                  <input
                    type="number"
                    min="40"
                    max="140"
                    value={formData.baselineDiastolic}
                    onChange={e => setFormData({ ...formData, baselineDiastolic: parseInt(e.target.value) || 80 })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-slate-800 border border-slate-700 text-cyan-300 font-mono focus:outline-none focus:border-cyan-500"
                    required
                  />
                  <span className="absolute right-2 top-2 text-[10px] text-slate-500">mmHg</span>
                </div>
              </div>
            </div>

            <p className="text-[10px] text-slate-500 leading-relaxed">
              💡 Tip: Height ($H$) is used in the BIA biological impedance index ($H^2/R$) to calculate muscle and fat free mass. Reference fasting glucose anchors the 810nm NIR isobestic absorption curve.
            </p>
          </div>

          {/* Action buttons */}
          <div className="flex items-center justify-between pt-2">
            <span className="text-[10px] text-slate-500 font-mono">
              Last calibrated: {new Date(formData.lastCalibratedAt).toLocaleDateString()}
            </span>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white font-semibold flex items-center gap-1.5 transition shadow-md shadow-cyan-950"
              >
                {success ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-300" />
                    <span>Calibrated!</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Apply Calibration</span>
                  </>
                )}
              </button>
            </div>
          </div>

        </form>

      </div>
    </div>
  );
};
