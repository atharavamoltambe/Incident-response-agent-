import React, { useEffect, useRef } from 'react';

export default function AgentTerminal({ status, timeline, activeIncident, onPlan, onMitigate, onOpenPostMortem, autopilot }) {
  const terminalEndRef = useRef(null);

  // Automatically scroll terminal to the bottom as logs accumulate
  useEffect(() => {
    terminalEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [timeline]);

  // Handle Autopilot flow
  useEffect(() => {
    if (autopilot && status === 'awaiting_approval') {
      const timer = setTimeout(() => {
        onMitigate();
      }, 2500); // 2.5s delay to make it readable during presentations
      return () => clearTimeout(timer);
    }
  }, [status, autopilot]);

  const getSenderColor = (sender) => {
    switch (sender) {
      case 'system': return 'text-rose-500 font-bold';
      case 'agent': return 'text-cyan-400 font-semibold';
      default: return 'text-slate-300';
    }
  };

  return (
    <div className="bg-[#030712]/90 border border-cyan-950/50 rounded-xl overflow-hidden shadow-2xl flex flex-col h-[480px] panel-glow-cyan">
      {/* Terminal Header Bar */}
      <div className="bg-slate-950 px-4 py-2 flex justify-between items-center border-b border-cyan-950/40">
        <div className="flex items-center gap-1.5">
          <div className="w-2.5 h-2.5 rounded-full bg-red-500/80"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-yellow-500/80"></div>
          <div className="w-2.5 h-2.5 rounded-full bg-green-500/80"></div>
          <span className="text-[10px] text-slate-500 font-mono tracking-widest uppercase ml-2">
            Incident Response Terminal v1.0.4
          </span>
        </div>
        <div className="text-[10px] text-cyan-600 font-mono">
          STATUS: {status.toUpperCase()}
        </div>
      </div>

      {/* Terminal Body Screen */}
      <div className="flex-1 p-4 font-mono text-xs overflow-y-auto space-y-3 bg-black/40">
        {timeline.length === 0 ? (
          <div className="text-slate-600 italic">
            agent@hindsight-agent:~# system idle. waiting for telemetry triggers...
            <span className="terminal-cursor"></span>
          </div>
        ) : (
          timeline.map((log, index) => (
            <div key={index} className="leading-relaxed border-l-2 border-slate-900 pl-3">
              <span className="text-slate-600 mr-2">[{log.time || '00:00'}]</span>
              <span className={`${getSenderColor(log.sender)} mr-1.5`}>
                {log.sender === 'agent' ? 'agent@hindsight:~#' : '[SYS-CORE]:'}
              </span>
              <span className="text-slate-300 whitespace-pre-wrap">{log.text}</span>
            </div>
          ))
        )}

        {/* Plan Formulated / Hindsight Recall Stage */}
        {activeIncident && status === 'awaiting_approval' && activeIncident.action_plan && (
          <div className="mt-4 border border-dashed border-cyan-500/30 rounded-lg p-3 bg-cyan-950/10 animate-pulse-glow">
            <div className="flex items-center gap-2 mb-2">
              <div className="h-1.5 w-1.5 rounded-full bg-cyan-400"></div>
              <span className="text-xs font-bold text-cyan-400 uppercase tracking-wide">
                Hindsight Retrieval Match
              </span>
            </div>
            
            <div className="space-y-1.5 text-[11px] text-slate-400 leading-relaxed pl-3 border-l border-cyan-950">
              <div>
                <span className="text-slate-500 uppercase font-semibold">Matched Past Experience:</span>
                <p className="text-slate-300 font-sans mt-0.5 mb-2">
                  {activeIncident.action_plan.used_runbook_title || "Outage Mitigation Profile"} (Matched via vector similarity search)
                </p>
              </div>
              <div>
                <span className="text-slate-500 uppercase font-semibold">Recommended Shell Command:</span>
                <pre className="bg-black/80 border border-slate-900 rounded p-2 text-cyan-300 overflow-x-auto mt-1 text-[10px] font-mono leading-none">
                  {activeIncident.action_plan.command_to_run}
                </pre>
              </div>
            </div>
          </div>
        )}

        {/* Auto-scroll anchor */}
        <div ref={terminalEndRef} />
      </div>

      {/* Terminal Action Panel Footer */}
      {activeIncident && (
        <div className="bg-slate-950 p-4 border-t border-cyan-950/40 flex justify-between items-center gap-4">
          <div className="flex-1">
            {status === 'investigating' && (
              <div className="text-xs font-mono text-slate-400 flex items-center gap-2">
                <span className="animate-spin h-3.5 w-3.5 border-2 border-cyan-500 border-t-transparent rounded-full"></span>
                Recalling historical incidents & generating resolution plan...
              </div>
            )}
            {status === 'awaiting_approval' && (
              <div className="text-xs font-mono text-slate-300">
                {autopilot ? (
                  <span className="text-cyan-500 font-bold animate-pulse">
                    Autopilot active. Executing mitigation command automatically...
                  </span>
                ) : (
                  <>
                    Review the plan. Press <span className="text-red-400 font-bold">APPROVE</span> to execute recovery command.
                  </>
                )}
              </div>
            )}
            {status === 'executing' && (
              <div className="text-xs font-mono text-slate-400 flex items-center gap-2">
                <span className="animate-spin h-3.5 w-3.5 border-2 border-cyan-500 border-t-transparent rounded-full"></span>
                Running target SSH/shell configuration updates...
              </div>
            )}
            {status === 'resolved' && (
              <div className="text-xs font-mono text-emerald-400 flex items-center gap-1.5 font-semibold">
                <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M5 13l4 4L19 7" />
                </svg>
                OUTAGE MITIGATED SUCCESSFULLY.
              </div>
            )}
          </div>

          <div>
            {status === 'investigating' && (
              <button
                onClick={onPlan}
                className="px-4 py-2 bg-cyan-600 hover:bg-cyan-500 rounded text-xs font-mono font-bold text-slate-950 transition-colors shadow-[0_0_15px_rgba(6,182,212,0.3)] shadow-sm cursor-pointer"
              >
                FORMULATE PLAN
              </button>
            )}
            
            {status === 'awaiting_approval' && !autopilot && (
              <button
                onClick={onMitigate}
                className="px-4 py-2 bg-red-600 hover:bg-red-500 rounded text-xs font-mono font-bold text-slate-100 transition-colors animate-pulse shadow-[0_0_15px_rgba(239,68,68,0.3)] cursor-pointer"
              >
                APPROVE & RUN MITIGATION
              </button>
            )}
            
            {status === 'resolved' && (
              <button
                onClick={onOpenPostMortem}
                className="px-4 py-2 bg-indigo-650 hover:bg-indigo-550 rounded text-xs font-mono font-bold text-slate-100 transition-colors shadow-[0_0_15px_rgba(99,102,241,0.3)] cursor-pointer animate-pulse"
              >
                CREATE POST-MORTEM & SAVE
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
