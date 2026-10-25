import React, { useRef, useEffect, useState } from 'react';
import { OpticalWavePacket, WavelengthChannel } from '../types';
import { Eye, EyeOff, Layers, Sliders, Maximize2, Radio, Info } from 'lucide-react';

interface OscilloscopeCanvasProps {
  packets: OpticalWavePacket[];
  fingerPresent: boolean;
  heartRate: number;
  perfusionIndex: number;
}

export const OscilloscopeCanvas: React.FC<OscilloscopeCanvasProps> = ({
  packets,
  fingerPresent,
  heartRate,
  perfusionIndex
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  
  // Visible channel toggles
  const [visibleChannels, setVisibleChannels] = useState<Record<WavelengthChannel, boolean>>({
    green: true,
    red: true,
    ir: true,
    nir: true
  });

  const [gain, setGain] = useState<number>(1.2);
  const [showGrid, setShowGrid] = useState<boolean>(true);

  const toggleChannel = (channel: WavelengthChannel) => {
    setVisibleChannels(prev => ({ ...prev, [channel]: !prev[channel] }));
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;

    const render = () => {
      const width = canvas.width;
      const height = canvas.height;

      // Dark oscilloscope background
      ctx.fillStyle = '#060910';
      ctx.fillRect(0, 0, width, height);

      // Render biomedical grid
      if (showGrid) {
        ctx.strokeStyle = 'rgba(30, 41, 59, 0.4)';
        ctx.lineWidth = 1;

        const gridStepX = 40;
        const gridStepY = 30;

        ctx.beginPath();
        for (let x = 0; x < width; x += gridStepX) {
          ctx.moveTo(x, 0);
          ctx.lineTo(x, height);
        }
        for (let y = 0; y < height; y += gridStepY) {
          ctx.moveTo(0, y);
          ctx.lineTo(width, y);
        }
        ctx.stroke();

        // Subtle center crosshair
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.15)';
        ctx.beginPath();
        ctx.moveTo(0, height / 2);
        ctx.lineTo(width, height / 2);
        ctx.stroke();
      }

      // If finger not present, show gentle standby sine sweep or warning
      if (!fingerPresent || packets.length < 5) {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.15)';
        ctx.fillRect(0, 0, width, height);

        ctx.font = '600 15px system-ui, sans-serif';
        ctx.fillStyle = '#f87171';
        ctx.textAlign = 'center';
        ctx.fillText('NO FINGER DETECTED ON OPTICAL SENSOR', width / 2, height / 2 - 10);
        ctx.font = '400 12px system-ui, sans-serif';
        ctx.fillStyle = '#94a3b8';
        ctx.fillText('Rest your fingertip lightly over the multi-wavelength optical emitter', width / 2, height / 2 + 15);
        return;
      }

      // Plot visible channels
      const channelConfig: {
        key: WavelengthChannel;
        name: string;
        wavelength: string;
        color: string;
        glow: string;
        getY: (p: OpticalWavePacket) => number;
      }[] = [
        {
          key: 'green',
          name: 'Green',
          wavelength: '525 nm',
          color: '#10b981',
          glow: 'rgba(16, 185, 129, 0.35)',
          getY: p => p.green
        },
        {
          key: 'red',
          name: 'Red',
          wavelength: '660 nm',
          color: '#ef4444',
          glow: 'rgba(239, 68, 68, 0.35)',
          getY: p => p.red
        },
        {
          key: 'ir',
          name: 'Infrared',
          wavelength: '940 nm',
          color: '#a855f7',
          glow: 'rgba(168, 85, 247, 0.35)',
          getY: p => p.ir
        },
        {
          key: 'nir',
          name: 'NIR (Isobestic)',
          wavelength: '810 nm',
          color: '#f59e0b',
          glow: 'rgba(245, 158, 11, 0.35)',
          getY: p => p.nir
        }
      ];

      const count = packets.length;
      const xStep = width / Math.max(1, count - 1);

      channelConfig.forEach(cfg => {
        if (!visibleChannels[cfg.key]) return;

        // Auto-center and normalize each channel's AC amplitude
        const values = packets.map(cfg.getY);
        const minVal = Math.min(...values);
        const maxVal = Math.max(...values);
        const range = Math.max(10, maxVal - minVal);
        const midVal = (maxVal + minVal) / 2;

        ctx.save();
        ctx.strokeStyle = cfg.color;
        ctx.lineWidth = 2.2;
        ctx.shadowColor = cfg.glow;
        ctx.shadowBlur = 8;
        ctx.lineJoin = 'round';
        ctx.lineCap = 'round';

        ctx.beginPath();
        for (let i = 0; i < count; i++) {
          const val = values[i];
          const x = i * xStep;
          
          // Normalized Y coordinate (inverted for natural absorption pulse display)
          // Larger absorption = upward systolic pulse deflection
          const normalized = (val - midVal) / (range / 2);
          const y = (height / 2) - normalized * (height * 0.32) * gain;

          if (i === 0) {
            ctx.moveTo(x, y);
          } else {
            ctx.lineTo(x, y);
          }
        }
        ctx.stroke();
        ctx.restore();

        // Draw glowing leading edge dot on latest sample
        if (count > 0) {
          const lastVal = values[count - 1];
          const lastNormalized = (lastVal - midVal) / (range / 2);
          const lastY = (height / 2) - lastNormalized * (height * 0.32) * gain;
          const lastX = (count - 1) * xStep;

          ctx.save();
          ctx.fillStyle = cfg.color;
          ctx.shadowColor = cfg.color;
          ctx.shadowBlur = 12;
          ctx.beginPath();
          ctx.arc(lastX, lastY, 3.5, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();
        }
      });
    };

    render();

    return () => {
      if (animationFrameId) {
        cancelAnimationFrame(animationFrameId);
      }
    };
  }, [packets, visibleChannels, gain, showGrid, fingerPresent]);

  return (
    <div className="relative rounded-2xl bg-slate-900/90 border border-slate-800 p-4 shadow-xl overflow-hidden backdrop-blur-sm">
      
      {/* Top Bar / Controls */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3 border-b border-slate-800/80 pb-3">
        <div className="flex items-center gap-2">
          <div className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-ping"></div>
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
            Real-Time Optical Oscilloscope
          </span>
          <span className="text-[11px] font-mono text-cyan-400 bg-cyan-950/70 border border-cyan-800/60 px-2 py-0.5 rounded">
            50 Hz Multi-Band Sampling
          </span>
        </div>

        {/* Wavelength Toggles */}
        <div className="flex items-center flex-wrap gap-2 text-xs">
          
          <button
            onClick={() => toggleChannel('green')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-mono transition ${
              visibleChannels.green
                ? 'bg-emerald-950/80 border-emerald-500 text-emerald-300 shadow-sm shadow-emerald-950'
                : 'bg-slate-800/40 border-slate-700/60 text-slate-500'
            }`}
            title="Green 525nm: Microvascular superficial capillary pulse"
          >
            <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
            <span>525nm Green</span>
          </button>

          <button
            onClick={() => toggleChannel('red')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-mono transition ${
              visibleChannels.red
                ? 'bg-rose-950/80 border-rose-500 text-rose-300 shadow-sm shadow-rose-950'
                : 'bg-slate-800/40 border-slate-700/60 text-slate-500'
            }`}
            title="Red 660nm: Deoxygenated Hemoglobin absorption"
          >
            <span className="w-2 h-2 rounded-full bg-rose-500"></span>
            <span>660nm Red</span>
          </button>

          <button
            onClick={() => toggleChannel('ir')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-mono transition ${
              visibleChannels.ir
                ? 'bg-purple-950/80 border-purple-500 text-purple-300 shadow-sm shadow-purple-950'
                : 'bg-slate-800/40 border-slate-700/60 text-slate-500'
            }`}
            title="IR 940nm: Oxygenated Hemoglobin & deep tissue penetration"
          >
            <span className="w-2 h-2 rounded-full bg-purple-400"></span>
            <span>940nm IR</span>
          </button>

          <button
            onClick={() => toggleChannel('nir')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-md border font-mono transition ${
              visibleChannels.nir
                ? 'bg-amber-950/80 border-amber-500 text-amber-300 shadow-sm shadow-amber-950'
                : 'bg-slate-800/40 border-slate-700/60 text-slate-500'
            }`}
            title="NIR 810nm: Hemoglobin isobestic point for isolated glucose refraction"
          >
            <span className="w-2 h-2 rounded-full bg-amber-400"></span>
            <span>810nm NIR</span>
          </button>

          {/* Gain and Grid toggles */}
          <div className="flex items-center gap-1 ml-auto">
            <button
              onClick={() => setGain(g => g === 1.2 ? 1.8 : g === 1.8 ? 0.8 : 1.2)}
              className="px-2 py-1 rounded bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-mono text-[11px]"
              title="Adjust signal vertical gain"
            >
              Gain: {gain}x
            </button>
            <button
              onClick={() => setShowGrid(!showGrid)}
              className={`p-1 rounded border text-[11px] ${
                showGrid ? 'bg-cyan-950/70 border-cyan-700 text-cyan-300' : 'bg-slate-800 border-slate-700 text-slate-500'
              }`}
              title="Toggle oscilloscope grid"
            >
              Grid
            </button>
          </div>

        </div>
      </div>

      {/* Main Canvas Viewport */}
      <div className="relative w-full h-56 sm:h-64 rounded-xl overflow-hidden border border-slate-800 bg-[#060910]">
        <canvas
          ref={canvasRef}
          width={880}
          height={260}
          className="w-full h-full block"
        />

        {/* Live HUD Watermark / Calibration Overlay */}
        <div className="absolute top-2 left-3 pointer-events-none flex items-center gap-4 text-[11px] font-mono text-slate-400">
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">HEART RATE:</span>
            <span className="text-emerald-400 font-semibold">{fingerPresent ? `${heartRate} BPM` : '--'}</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="text-slate-500">PERFUSION:</span>
            <span className="text-cyan-400 font-semibold">{fingerPresent ? `${perfusionIndex}%` : '--'}</span>
          </div>
          <div className="flex items-center gap-1.5 hidden sm:flex">
            <span className="text-slate-500">ABSORPTION RATIO:</span>
            <span className="text-amber-400 font-semibold">{fingerPresent ? '0.82 ΔOD' : '--'}</span>
          </div>
        </div>

        {/* Optical Legend Bottom Bar */}
        <div className="absolute bottom-2 left-3 right-3 pointer-events-none flex items-center justify-between text-[10px] text-slate-500 font-mono">
          <span>Beer-Lambert Spectrophotometry</span>
          <span>100ms / div</span>
        </div>
      </div>

    </div>
  );
};
