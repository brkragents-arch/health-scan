import React, { useState } from 'react';
import { HistoricalReading } from '../types';
import { StorageService } from '../services/storageService';
import { 
  History, 
  Download, 
  Trash2, 
  Filter, 
  TrendingUp, 
  Calendar, 
  FileSpreadsheet, 
  Printer,
  ChevronDown,
  CheckCircle,
  Clock,
  Sparkles
} from 'lucide-react';

interface HistoryTrendsProps {
  readings: HistoricalReading[];
  onRefresh: () => void;
}

export const HistoryTrends: React.FC<HistoryTrendsProps> = ({
  readings,
  onRefresh
}) => {
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [selectedReading, setSelectedReading] = useState<HistoricalReading | null>(null);

  const analytics = StorageService.getAnalyticsSummary();

  const filteredReadings = selectedTag === 'all' 
    ? readings 
    : readings.filter(r => r.mealTag === selectedTag);

  const handleDelete = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm('Delete this health scan record?')) {
      StorageService.deleteReading(id);
      onRefresh();
    }
  };

  const handleExportCsv = () => {
    const csvContent = StorageService.exportToCsv();
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `auraspectra_health_scans_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleExportJson = () => {
    const jsonContent = StorageService.exportToJson();
    const blob = new Blob([jsonContent], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `auraspectra_health_scans_${Date.now()}.json`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrintReport = () => {
    window.print();
  };

  // Helper for badge color
  const getGlucoseBadge = (val: number) => {
    if (val < 70) return 'text-rose-400 bg-rose-950/80 border-rose-500/40';
    if (val <= 99) return 'text-emerald-400 bg-emerald-950/80 border-emerald-500/40';
    if (val <= 139) return 'text-teal-400 bg-teal-950/80 border-teal-500/40';
    if (val <= 199) return 'text-amber-400 bg-amber-950/80 border-amber-500/40';
    return 'text-red-400 bg-red-950/80 border-red-500/40';
  };

  return (
    <div className="space-y-6">
      
      {/* Top Analytics Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        
        <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
          <span className="text-[10px] uppercase font-semibold text-slate-400">Total Scans</span>
          <p className="text-xl font-bold font-mono text-white mt-1">{analytics.totalScans}</p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
          <span className="text-[10px] uppercase font-semibold text-slate-400">Avg Glucose</span>
          <p className="text-xl font-bold font-mono text-amber-400 mt-1">
            {analytics.avgGlucose} <span className="text-xs text-slate-400 font-sans">mg/dL</span>
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
          <span className="text-[10px] uppercase font-semibold text-slate-400">Time-In-Range</span>
          <p className="text-xl font-bold font-mono text-emerald-400 mt-1">
            {analytics.timeInRangePct}%
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
          <span className="text-[10px] uppercase font-semibold text-slate-400">Avg Blood Pressure</span>
          <p className="text-xl font-bold font-mono text-cyan-400 mt-1">
            {analytics.avgSystolic}/{analytics.avgDiastolic}
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
          <span className="text-[10px] uppercase font-semibold text-slate-400">Avg Heart Rate</span>
          <p className="text-xl font-bold font-mono text-rose-400 mt-1">
            {analytics.avgHeartRate} <span className="text-xs text-slate-400 font-sans">BPM</span>
          </p>
        </div>

        <div className="p-3.5 rounded-xl bg-slate-900/90 border border-slate-800">
          <span className="text-[10px] uppercase font-semibold text-slate-400">Glycemic StdDev</span>
          <p className="text-xl font-bold font-mono text-indigo-400 mt-1">
            ±{analytics.glucoseStdDev} <span className="text-xs text-slate-400 font-sans">mg/dL</span>
          </p>
        </div>

      </div>

      {/* Visual Glucose Trendline Chart (SVG) */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 shadow-xl">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div className="flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-amber-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Glycemic & Blood Pressure Trajectory Over Time
            </h3>
          </div>
          <div className="flex items-center gap-3 text-xs text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400"></span>
              Glucose (mg/dL)
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400"></span>
              Systolic BP (mmHg)
            </span>
            <span className="flex items-center gap-1.5 hidden sm:flex">
              <span className="w-3 h-2 bg-emerald-500/20 border border-emerald-500/50 rounded-sm"></span>
              Optimal Zone (70-140)
            </span>
          </div>
        </div>

        {/* SVG Sparkline / Multi-trend view */}
        <div className="w-full h-44 relative bg-slate-950/60 rounded-xl p-3 overflow-hidden border border-slate-800/80">
          {readings.length < 2 ? (
            <div className="h-full flex items-center justify-center text-xs text-slate-500">
              Not enough scans recorded yet for trend graph. Record more scans to view trajectory.
            </div>
          ) : (
            (() => {
              // Chronological order for chart
              const chron = [...readings].reverse().slice(-14);
              const width = 800;
              const height = 150;
              const paddingX = 40;
              const paddingY = 20;

              const minVal = 50;
              const maxVal = 220;
              const range = maxVal - minVal;

              const getX = (index: number) => paddingX + (index / (chron.length - 1)) * (width - paddingX * 2);
              const getY = (val: number) => height - paddingY - ((val - minVal) / range) * (height - paddingY * 2);

              const glucosePoints = chron.map((r, i) => `${getX(i)},${getY(r.vitals.glucoseMgDl)}`).join(' ');
              const bpPoints = chron.map((r, i) => `${getX(i)},${getY(r.vitals.systolicBp)}`).join(' ');

              const targetZoneTop = getY(140);
              const targetZoneBottom = getY(70);

              return (
                <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
                  {/* Target green zone */}
                  <rect
                    x={paddingX}
                    y={targetZoneTop}
                    width={width - paddingX * 2}
                    height={targetZoneBottom - targetZoneTop}
                    fill="rgba(16, 185, 129, 0.08)"
                    stroke="rgba(16, 185, 129, 0.25)"
                    strokeDasharray="3 3"
                  />

                  {/* Horizontal grid guide lines */}
                  {[70, 100, 140, 180].map(val => (
                    <g key={val}>
                      <line
                        x1={paddingX}
                        y1={getY(val)}
                        x2={width - paddingX}
                        y2={getY(val)}
                        stroke="rgba(51, 65, 85, 0.4)"
                        strokeDasharray="2 2"
                      />
                      <text
                        x={paddingX - 6}
                        y={getY(val) + 3}
                        fill="#64748b"
                        fontSize="9"
                        textAnchor="end"
                        fontFamily="monospace"
                      >
                        {val}
                      </text>
                    </g>
                  ))}

                  {/* Glucose Trend Polyline */}
                  <polyline
                    fill="none"
                    stroke="#f59e0b"
                    strokeWidth="2.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={glucosePoints}
                  />

                  {/* BP Systolic Trend Polyline */}
                  <polyline
                    fill="none"
                    stroke="#06b6d4"
                    strokeWidth="2"
                    strokeDasharray="4 2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={bpPoints}
                  />

                  {/* Data Points */}
                  {chron.map((r, i) => (
                    <g key={r.id}>
                      <circle
                        cx={getX(i)}
                        cy={getY(r.vitals.glucoseMgDl)}
                        r="3.5"
                        fill="#f59e0b"
                        stroke="#090d16"
                        strokeWidth="1.5"
                      />
                      <circle
                        cx={getX(i)}
                        cy={getY(r.vitals.systolicBp)}
                        r="3"
                        fill="#06b6d4"
                        stroke="#090d16"
                        strokeWidth="1.5"
                      />
                    </g>
                  ))}
                </svg>
              );
            })()
          )}
        </div>
      </div>

      {/* History Log Section */}
      <div className="rounded-2xl bg-slate-900/90 border border-slate-800 p-5 shadow-xl space-y-4">
        
        {/* Actions & Filters Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <History className="w-4 h-4 text-cyan-400" />
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
              Readings Log ({filteredReadings.length})
            </h3>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            
            {/* Tag Filter */}
            <div className="flex items-center gap-1 bg-slate-800/80 p-1 rounded-lg border border-slate-700 text-xs">
              <Filter className="w-3.5 h-3.5 text-slate-400 ml-1.5" />
              <select
                value={selectedTag}
                onChange={e => setSelectedTag(e.target.value)}
                className="bg-transparent text-slate-200 text-xs focus:outline-none pr-2 py-0.5 cursor-pointer"
              >
                <option value="all">All Tags</option>
                <option value="fasting">Fasting</option>
                <option value="pre_meal">Pre-Meal</option>
                <option value="post_meal">Post-Meal</option>
                <option value="workout">Workout</option>
                <option value="bedtime">Bedtime</option>
                <option value="general">General</option>
              </select>
            </div>

            {/* Export Actions */}
            <button
              onClick={handleExportCsv}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 transition"
              title="Download CSV spreadsheet"
            >
              <FileSpreadsheet className="w-3.5 h-3.5 text-emerald-400" />
              <span>CSV</span>
            </button>

            <button
              onClick={handleExportJson}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 transition"
              title="Download raw JSON data"
            >
              <Download className="w-3.5 h-3.5 text-cyan-400" />
              <span>JSON</span>
            </button>

            <button
              onClick={handlePrintReport}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs text-slate-200 transition"
              title="Print clinical summary report"
            >
              <Printer className="w-3.5 h-3.5 text-purple-400" />
              <span className="hidden sm:inline">Print Report</span>
            </button>

          </div>
        </div>

        {/* Readings Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-800">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-950/60 text-slate-400 font-mono text-[11px] uppercase border-b border-slate-800">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Tag</th>
                <th className="px-4 py-3">Glucose</th>
                <th className="px-4 py-3">Blood Pressure</th>
                <th className="px-4 py-3">Pulse / SpO2</th>
                <th className="px-4 py-3">Stress Index</th>
                <th className="px-4 py-3">Notes & AI Summary</th>
                <th className="px-4 py-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/80">
              {filteredReadings.map(r => {
                const date = new Date(r.timestamp);
                const badge = getGlucoseBadge(r.vitals.glucoseMgDl);

                return (
                  <tr 
                    key={r.id} 
                    className="hover:bg-slate-800/40 transition cursor-pointer"
                    onClick={() => setSelectedReading(r)}
                  >
                    <td className="px-4 py-3 whitespace-nowrap text-slate-300 font-mono">
                      <div className="font-medium">{date.toLocaleDateString()}</div>
                      <div className="text-[10px] text-slate-500">{date.toLocaleTimeString()}</div>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="px-2 py-0.5 rounded-md bg-slate-800 text-slate-300 border border-slate-700 text-[10px] uppercase font-mono">
                        {r.mealTag.replace('_', ' ')}
                      </span>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`px-2.5 py-1 rounded-lg border font-mono font-bold text-xs ${badge}`}>
                        {r.vitals.glucoseMgDl} mg/dL
                      </span>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap font-mono text-cyan-300 font-semibold">
                      {r.vitals.systolicBp}/{r.vitals.diastolicBp} <span className="text-[10px] text-slate-500">mmHg</span>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap font-mono text-slate-300">
                      <span className="text-rose-400 font-semibold">{r.vitals.heartRate} BPM</span>
                      <span className="text-slate-600 mx-1">|</span>
                      <span className="text-purple-400 font-semibold">{r.vitals.spo2}%</span>
                    </td>

                    <td className="px-4 py-3 whitespace-nowrap font-mono">
                      <span className="text-indigo-400 font-medium">{r.vitals.stressIndex}</span>
                      <span className="text-[10px] text-slate-500 ml-1">({r.vitals.hrvRmssd}ms)</span>
                    </td>

                    <td className="px-4 py-3 text-slate-300 max-w-xs truncate">
                      {r.notes ? (
                        <span>{r.notes}</span>
                      ) : (
                        <span className="text-slate-500 italic text-[11px] truncate block">
                          {r.aiInsightSummary}
                        </span>
                      )}
                    </td>

                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <button
                        onClick={e => handleDelete(r.id, e)}
                        className="p-1.5 rounded hover:bg-rose-950/60 text-slate-500 hover:text-rose-400 transition"
                        title="Delete reading"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

      </div>

      {/* Reading Detail Snapshot Modal */}
      {selectedReading && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <h3 className="text-sm font-bold text-white flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-cyan-400" />
                  Optical Reading Snapshot Details
                </h3>
                <p className="text-xs text-slate-400">
                  {new Date(selectedReading.timestamp).toLocaleString()} ({selectedReading.mealTag.replace('_', ' ')})
                </p>
              </div>
              <button
                onClick={() => setSelectedReading(null)}
                className="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                <span className="text-slate-400">Blood Glucose</span>
                <p className="text-lg font-bold font-mono text-amber-400 mt-0.5">
                  {selectedReading.vitals.glucoseMgDl} mg/dL
                </p>
                <span className="text-[10px] text-slate-500">
                  {selectedReading.vitals.glucoseMmolL} mmol/L ({selectedReading.vitals.glucoseCategory})
                </span>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                <span className="text-slate-400">Blood Pressure</span>
                <p className="text-lg font-bold font-mono text-cyan-400 mt-0.5">
                  {selectedReading.vitals.systolicBp}/{selectedReading.vitals.diastolicBp} mmHg
                </p>
                <span className="text-[10px] text-slate-500">{selectedReading.vitals.bpCategory}</span>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                <span className="text-slate-400">Heart Rate & SpO2</span>
                <p className="text-lg font-bold font-mono text-rose-400 mt-0.5">
                  {selectedReading.vitals.heartRate} BPM / {selectedReading.vitals.spo2}%
                </p>
                <span className="text-[10px] text-slate-500">Perfusion: {selectedReading.vitals.perfusionIndex}%</span>
              </div>

              <div className="p-3 rounded-xl bg-slate-950/70 border border-slate-800">
                <span className="text-slate-400">Autonomic Stress Index</span>
                <p className="text-lg font-bold font-mono text-indigo-400 mt-0.5">
                  {selectedReading.vitals.stressIndex} (RMSSD {selectedReading.vitals.hrvRmssd}ms)
                </p>
                <span className="text-[10px] text-slate-500">{selectedReading.vitals.stressCategory}</span>
              </div>
            </div>

            {selectedReading.notes && (
              <div className="p-3 rounded-xl bg-slate-800/40 border border-slate-700/60 text-xs">
                <span className="font-semibold text-slate-300 block mb-1">User Notes:</span>
                <p className="text-slate-400">{selectedReading.notes}</p>
              </div>
            )}

            <div className="p-3.5 rounded-xl bg-cyan-950/30 border border-cyan-800/40 text-xs text-slate-300 leading-relaxed">
              <span className="font-semibold text-cyan-300 flex items-center gap-1.5 mb-1">
                <Sparkles className="w-3.5 h-3.5" />
                AI Agent Clinical Analysis
              </span>
              <p className="text-[11px] text-slate-300">{selectedReading.aiInsightSummary}</p>
            </div>

            <div className="flex justify-end pt-2">
              <button
                onClick={() => setSelectedReading(null)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-semibold text-white transition"
              >
                Close
              </button>
            </div>

          </div>
        </div>
      )}

    </div>
  );
};
