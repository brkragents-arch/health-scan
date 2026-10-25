import React from 'react';
import { 
  Activity, 
  Bluetooth, 
  BluetoothConnected, 
  BluetoothOff, 
  Cpu, 
  Sliders, 
  FileCode, 
  Volume2, 
  VolumeX, 
  Sparkles,
  Play,
  Square
} from 'lucide-react';
import { ConnectionState } from '../types';

interface HeaderProps {
  connectionState: ConnectionState;
  deviceName: string | null;
  onConnectBle: () => void;
  onDisconnectBle: () => void;
  onToggleSimulator: () => void;
  isSimulating: boolean;
  onOpenCalibration: () => void;
  onOpenFirmware: () => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  batteryLevel?: number;
}

export const Header: React.FC<HeaderProps> = ({
  connectionState,
  deviceName,
  onConnectBle,
  onDisconnectBle,
  onToggleSimulator,
  isSimulating,
  onOpenCalibration,
  onOpenFirmware,
  soundEnabled,
  onToggleSound,
  batteryLevel = 92
}) => {
  return (
    <header className="border-b border-slate-800 bg-slate-900/80 backdrop-blur-md sticky top-0 z-40 px-4 lg:px-8 py-3.5 transition-all">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Brand & Logo */}
        <div className="flex items-center gap-3">
          <div className="relative flex items-center justify-center w-11 h-11 rounded-xl bg-gradient-to-tr from-cyan-600 via-indigo-600 to-rose-500 shadow-lg shadow-cyan-500/20 p-0.5">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center">
              <Activity className="w-6 h-6 text-cyan-400 animate-pulse" />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight bg-gradient-to-r from-white via-slate-200 to-slate-400 bg-clip-text text-transparent">
                AuraSpectra <span className="text-cyan-400 text-sm font-semibold px-2 py-0.5 rounded-full bg-cyan-950/80 border border-cyan-800/50">AI Agent</span>
              </h1>
            </div>
            <p className="text-xs text-slate-400 hidden sm:block">
              Multi-Wavelength Optical Metabolic Spectrophotometer & Bio-Calibration
            </p>
          </div>
        </div>

        {/* Center / Action Toolbar */}
        <div className="flex items-center flex-wrap gap-2.5">
          
          {/* Web Bluetooth Button */}
          {connectionState === 'connected' ? (
            <button
              onClick={onDisconnectBle}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-emerald-950/70 border border-emerald-600/60 text-emerald-400 hover:bg-emerald-900/60 transition text-xs font-medium shadow-sm shadow-emerald-950"
            >
              <BluetoothConnected className="w-4 h-4 animate-bounce" />
              <span>{deviceName || 'BLE Connected'}</span>
              <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            </button>
          ) : (
            <button
              onClick={onConnectBle}
              disabled={connectionState === 'connecting' || connectionState === 'scanning'}
              className="flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-indigo-600/90 hover:bg-indigo-500 border border-indigo-400/30 text-white transition text-xs font-medium shadow-md shadow-indigo-950 disabled:opacity-50"
              title="Connect physical hardware via Web Bluetooth API"
            >
              <Bluetooth className={`w-4 h-4 ${connectionState === 'connecting' ? 'animate-spin' : ''}`} />
              <span>
                {connectionState === 'connecting' ? 'Connecting...' : connectionState === 'scanning' ? 'Searching...' : 'Pair Bluetooth Device'}
              </span>
            </button>
          )}

          {/* Bio-Simulator Toggle */}
          <button
            onClick={onToggleSimulator}
            className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg text-xs font-medium transition border ${
              isSimulating
                ? 'bg-amber-950/70 border-amber-500/60 text-amber-300 shadow-sm shadow-amber-950'
                : 'bg-slate-800/80 hover:bg-slate-700/80 border-slate-700 text-slate-300'
            }`}
            title="Toggle realistic multi-wavelength physiological simulation"
          >
            <Cpu className="w-4 h-4 text-amber-400" />
            <span>{isSimulating ? 'Stop Simulator' : 'Test Bio-Simulator'}</span>
            <span className={`w-2 h-2 rounded-full ${isSimulating ? 'bg-amber-400 animate-ping' : 'bg-slate-600'}`}></span>
          </button>

          {/* Sound Toggle */}
          <button
            onClick={onToggleSound}
            className="p-2 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-slate-300 transition"
            title={soundEnabled ? 'Mute pulse sound' : 'Enable pulse sound'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-cyan-400" /> : <VolumeX className="w-4 h-4 text-slate-500" />}
          </button>

          {/* Calibration Profile Modal Trigger */}
          <button
            onClick={onOpenCalibration}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-slate-200 transition text-xs font-medium"
            title="Individualize optical glucose & blood pressure calibration"
          >
            <Sliders className="w-3.5 h-3.5 text-cyan-400" />
            <span className="hidden sm:inline">Calibration</span>
          </button>

          {/* Firmware Code Modal Trigger */}
          <button
            onClick={onOpenFirmware}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700/80 border border-slate-700 text-slate-200 transition text-xs font-medium"
            title="View ESP32 / Arduino C++ code & circuit wiring"
          >
            <FileCode className="w-3.5 h-3.5 text-purple-400" />
            <span className="hidden sm:inline">Firmware</span>
          </button>
        </div>

      </div>
    </header>
  );
};
