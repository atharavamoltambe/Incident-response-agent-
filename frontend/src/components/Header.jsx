import React, { useState, useEffect } from 'react';

export default function Header({ status, autopilot, setAutopilot }) {
  const [apiKey, setApiKey] = useState('');
  const [showKeyInput, setShowKeyInput] = useState(false);

  useEffect(() => {
    // Load saved key from localStorage on mount
    const savedKey = localStorage.getItem('openai_api_key');
    if (savedKey) {
      setApiKey(savedKey);
    }
  }, []);

  const handleKeyChange = (e) => {
    const value = e.target.value;
    setApiKey(value);
    localStorage.setItem('openai_api_key', value);
  };

  const getStatusBadge = () => {
    switch (status) {
      case 'healthy':
        return (
          <div className="flex items-center gap-2 px-3 py-1 bg-emerald-950/80 border border-emerald-500/50 rounded-full text-emerald-400 text-xs font-semibold shadow-[0_0_10px_rgba(16,185,129,0.2)]">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
            </span>
            SYSTEM HEALTHY
          </div>
        );
      case 'investigating':
      case 'raw_recalled':
      case 'plan_formulated':
        return (
          <div className="flex items-center gap-2 px-3 py-1 bg-amber-950/85 border border-amber-500/50 rounded-full text-amber-400 text-xs font-semibold animate-pulse shadow-[0_0_10px_rgba(245,158,11,0.2)]">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-500"></span>
            </span>
            AGENT INVESTIGATING
          </div>
        );
      case 'awaiting_approval':
        return (
          <div className="flex items-center gap-2 px-3 py-1 bg-red-950/80 border border-red-500/50 rounded-full text-red-400 text-xs font-semibold animate-bounce shadow-[0_0_10px_rgba(239,68,68,0.2)]">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-red-500"></span>
            </span>
            APPROVAL REQUIRED
          </div>
        );
      case 'executing':
        return (
          <div className="flex items-center gap-2 px-3 py-1 bg-cyan-950/80 border border-cyan-500/50 rounded-full text-cyan-400 text-xs font-semibold shadow-[0_0_10px_rgba(6,182,212,0.2)]">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-cyan-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2 w-2 bg-cyan-500"></span>
            </span>
            MITIGATING OUTAGE
          </div>
        );
      case 'resolved':
        return (
          <div className="flex items-center gap-2 px-3 py-1 bg-indigo-950/80 border border-indigo-500/50 rounded-full text-indigo-400 text-xs font-semibold shadow-[0_0_10px_rgba(99,102,241,0.2)]">
            <span className="h-2 w-2 rounded-full bg-indigo-500"></span>
            INCIDENT RESOLVED
          </div>
        );
      default:
        return (
          <div className="flex items-center gap-2 px-3 py-1 bg-gray-900 border border-gray-600 rounded-full text-gray-400 text-xs">
            UNKNOWN
          </div>
        );
    }
  };

  return (
    <header className="border-b border-cyan-950/50 bg-slate-950/90 backdrop-blur-md px-6 py-4 flex flex-col md:flex-row justify-between items-center gap-4 sticky top-0 z-50">
      <div className="flex items-center gap-3">
        <div className="p-2 bg-cyan-950/50 border border-cyan-500/40 rounded-lg shadow-[0_0_10px_rgba(6,182,212,0.15)]">
          <svg className="w-6 h-6 text-cyan-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
          </svg>
        </div>
        <div>
          <h1 className="text-xl font-bold tracking-wider text-transparent bg-clip-text bg-gradient-to-r from-cyan-400 via-teal-300 to-indigo-400 uppercase m-0 leading-none">
            Hindsight
          </h1>
          <p className="text-[10px] tracking-widest text-cyan-600 font-mono mt-1 uppercase">
            Agentic Incident Response Operations
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-4">
        {/* Status indicator */}
        {getStatusBadge()}

        {/* Autopilot Mode toggle */}
        <div className="flex items-center gap-2 bg-slate-900/90 border border-slate-800 rounded-lg px-3 py-1.5">
          <span className="text-xs text-slate-400 font-mono">AUTOPILOT</span>
          <button
            onClick={() => setAutopilot(!autopilot)}
            className={`w-10 h-5 rounded-full p-0.5 transition-colors duration-200 focus:outline-none ${
              autopilot ? 'bg-cyan-500' : 'bg-slate-700'
            }`}
          >
            <div
              className={`w-4 h-4 rounded-full bg-slate-900 transition-transform duration-200 ${
                autopilot ? 'translate-x-5' : 'translate-x-0'
              }`}
            />
          </button>
        </div>

        {/* API key settings */}
        <div className="relative">
          <button
            onClick={() => setShowKeyInput(!showKeyInput)}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 rounded-lg text-xs font-mono text-slate-300 transition-all"
          >
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 7a2 2 0 012 2m0 0a2 2 0 01-2 2m2-2a2 2 0 00-2-2m0 0a2 2 0 00-2 2m2 2h3.5l1 1L21 12l-1.5 1.5-1.5-.5V17h-2.5v-2.5l-1-1H12.5a2.5 2.5 0 01-2.5-2.5V9.5A2.5 2.5 0 0112.5 7H15z" />
            </svg>
            {apiKey ? 'API KEY SET' : 'MOCK MODE'}
          </button>
          
          {showKeyInput && (
            <div className="absolute right-0 mt-2 w-64 bg-slate-950 border border-slate-800 rounded-lg p-3 shadow-2xl z-50">
              <div className="text-xs font-semibold text-slate-300 mb-1.5 font-mono">OpenAI API Key</div>
              <input
                type="password"
                placeholder="sk-..."
                value={apiKey}
                onChange={handleKeyChange}
                className="w-full text-xs bg-slate-900 border border-slate-800 focus:border-cyan-500 rounded px-2 py-1.5 outline-none font-mono text-cyan-400 placeholder-slate-600"
              />
              <p className="text-[9px] text-slate-500 mt-1.5 leading-relaxed font-mono">
                Stored locally in your browser. Leave empty to use simulated GPT responses.
              </p>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
