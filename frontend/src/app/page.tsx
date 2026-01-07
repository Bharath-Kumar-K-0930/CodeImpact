'use client';

import { useState, useEffect } from 'react';
import { Sidebar } from '../components/Sidebar';
import { DetailsPanel } from '../components/DetailsPanel';
import { SourceSelector } from '../components/SourceSelector';
import DependencyGraph from '../components/Graph';
import { fetchAnalysis } from '../lib/api';
import { LayoutDashboard, Zap, Activity } from 'lucide-react';
import { Logo } from '../components/Logo';

export default function Home() {
  const [data, setData] = useState<any>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [simulationMode, setSimulationMode] = useState(false);
  const [progress, setProgress] = useState<{ message: string, percent: number }>({ message: 'INITIALIZING', percent: 0 });

  useEffect(() => {
    // Check for persisted analysis
    const savedParams = sessionStorage.getItem('ci_analysis_params');
    if (savedParams) {
      try {
        const params = JSON.parse(savedParams);
        // Don't auto-fetch on mount for home to avoid loops? 
        // Actually, we want to restore state.
        // But if we just restore params, we still need to fetch.
        // Let's just setLoading(false) to show source selector, 
        // BUT if we have data in session storage we could restore THAT.
        // For now, let's just make sure "Back to Graph" works by NOT resetting if we have data?
        // No, the issue is page reload clears state.
        // Let's auto-fetch if params exist.
        handleAnalyze(params);
      } catch (e) {
        console.error("Failed to restore analysis", e);
        setLoading(false);
      }
    } else {
      setLoading(false);
    }
  }, []);

  const selectedFile = data && selectedId ? data[selectedId] : null;

  const handleAnalyze = (params: { repo?: string, path?: string }) => {
    setLoading(true);
    setData(null);
    setProgress({ message: 'CONNECTING...', percent: 0 });

    // Persist params
    sessionStorage.setItem('ci_analysis_params', JSON.stringify(params));

    fetchAnalysis(params, (event) => {
      if (event.type === 'status') {
        setProgress(prev => ({
          message: event.message,
          percent: Math.max(prev.percent, 5)
        }));
      } else if (event.type === 'progress') {
        const pct = Math.round((event.current / event.total) * 100);
        setProgress({
          message: `ANALYZING: ${event.file} (${event.current}/${event.total})`,
          percent: pct
        });
      }
    }).then(res => {
      if (res?.graph) {
        setData(res.graph);
        setSelectedId(null);
      }
      setLoading(false);
    });
  };

  if (loading && !data) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-[#050505] text-brand-lime font-mono gap-6 relative overflow-hidden">
        {/* Matrix/Grid Background */}
        <div className="absolute inset-0 opacity-10"
          style={{ backgroundImage: 'linear-gradient(0deg, transparent 24%, rgba(188, 253, 76, .3) 25%, rgba(188, 253, 76, .3) 26%, transparent 27%, transparent 74%, rgba(188, 253, 76, .3) 75%, rgba(188, 253, 76, .3) 76%, transparent 77%, transparent), linear-gradient(90deg, transparent 24%, rgba(188, 253, 76, .3) 25%, rgba(188, 253, 76, .3) 26%, transparent 27%, transparent 74%, rgba(188, 253, 76, .3) 75%, rgba(188, 253, 76, .3) 76%, transparent 77%, transparent)', backgroundSize: '50px 50px' }}
        ></div>

        <Logo size={64} className="text-brand-lime animate-spin-slow relative z-10" />

        <div className="flex flex-col items-center gap-2 z-10">
          <div className="text-sm font-bold tracking-[0.3em] text-white animate-pulse uppercase">{progress.message}</div>
          <div className="text-[10px] text-gray-500 font-mono">CALCULATING DEPENDENCY ALGORITHMS...</div>
        </div>

        {/* Progress Bar */}
        <div className="w-64 h-1 bg-gray-800 rounded-full overflow-hidden z-10 relative">
          <div
            className="h-full bg-brand-lime transition-all duration-100 ease-out"
            style={{ width: `${progress.percent}%` }}
          ></div>
        </div>
        <div className="text-[10px] text-brand-lime font-mono z-10">{progress.percent}%</div>
      </div>
    );
  }

  const files = data ? Object.values(data) : [];

  return (
    <main className="flex h-screen w-screen bg-background overflow-hidden text-gray-300 font-sans">
      {/* Header - Transparent/Dark Minimal */}
      <div className="absolute top-0 left-0 w-full h-14 border-b border-white/5 bg-[#121212]/95 backdrop-blur flex items-center px-6 z-10 justify-between">

        {/* Brand */}
        <div className="flex items-center gap-3 select-none">
          <Logo size={24} className="text-brand-lime" />
          <div className="font-bold text-lg tracking-tight text-white/90">
            CODEIMPACT
          </div>
        </div>

        {/* Controls */}
        {data && (
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-xs font-bold text-gray-400">
              <Activity size={14} className="text-brand-lime" />
              <span>ANALYSIS MODE</span>
            </div>

            <a href="/dashboard" className="px-3 py-1.5 text-xs font-bold text-gray-300 hover:text-white hover:bg-white/10 rounded transition-colors uppercase tracking-wide">
              View Dashboard
            </a>

            <button
              onClick={() => setSimulationMode(!simulationMode)}
              className={`px-4 py-1.5 text-xs font-bold uppercase tracking-wide transition-all ${simulationMode ? 'bg-brand-lime text-black' : 'bg-white/5 text-gray-300 hover:bg-white/10'}`}
            >
              {simulationMode ? 'Sim Active' : 'Simulate'}
            </button>
          </div>
        )}
      </div>

      <div className="pt-14 flex w-full h-full relative">
        {data && (
          <Sidebar
            files={files}
            selectedId={selectedId}
            onSelect={setSelectedId}
            onAnalyze={handleAnalyze}
          />
        )}

        <div className="flex-1 relative bg-background">
          {data ? (
            <DependencyGraph
              data={data}
              selectedId={selectedId}
              onSelect={setSelectedId}
              simulationMode={simulationMode}
            />
          ) : (
            <SourceSelector onAnalyze={handleAnalyze} />
          )}
        </div>

        {data && (
          <DetailsPanel
            file={selectedFile}
            simulationMode={simulationMode}
            onToggleSimulation={() => setSimulationMode(!simulationMode)}
          />
        )}
      </div>
    </main>
  );
}
