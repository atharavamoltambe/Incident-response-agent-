import React from 'react';

export default function Simulator({ onTrigger, activeIncident, onReset, status }) {
  const incidentCards = [
    {
      id: 'ssh_brute_force',
      name: 'SSH Brute Force',
      target: 'auth-gateway',
      severity: 'HIGH',
      color: 'border-red-500/50 bg-red-950/20 text-red-400 hover:bg-red-950/30',
      description: 'SSH server receives rapid login failures from a single foreign IP.'
    },
    {
      id: 'db_connection_leak',
      name: 'DB Pool Leak',
      target: 'postgres-db',
      severity: 'CRITICAL',
      color: 'border-rose-500/50 bg-rose-950/20 text-rose-400 hover:bg-rose-950/30',
      description: 'Unclosed transaction cursors deplete SQL client connection slots.'
    },
    {
      id: 'api_memory_leak',
      name: 'OOM Cache Leak',
      target: 'order-service',
      severity: 'HIGH',
      color: 'border-orange-500/50 bg-orange-950/20 text-orange-400 hover:bg-orange-950/30',
      description: 'Order routing service cache inflates linearly towards container boundaries.'
    },
    {
      id: 'ddos_latency_spike',
      name: 'DDoS Latency Spike',
      target: 'checkout-api',
      severity: 'CRITICAL',
      color: 'border-amber-500/50 bg-amber-950/20 text-amber-400 hover:bg-amber-950/30',
      description: 'Distributed proxy bot traffic exhausts checkout endpoint response threads.'
    }
  ];

  return (
    <div className="bg-slate-950/40 border border-slate-900 rounded-xl p-5 backdrop-blur-sm shadow-xl">
      <div className="flex justify-between items-center mb-4">
        <div>
          <h2 className="text-sm font-bold tracking-wider text-slate-300 font-mono uppercase">
            Incident Command Console
          </h2>
          <p className="text-[10px] text-slate-500 font-mono mt-0.5">
            Select an outage type to simulate system errors and launch investigation threads.
          </p>
        </div>
        
        {status !== 'healthy' && (
          <button
            onClick={onReset}
            className="px-3 py-1 bg-slate-900 border border-slate-700 hover:border-slate-500 hover:bg-slate-800 rounded text-xs font-mono font-semibold text-slate-300 transition-colors shadow-sm cursor-pointer"
          >
            RESET INFRASTRUCTURE
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {incidentCards.map((card) => {
          const isActive = activeIncident && activeIncident.type === card.id;
          const isDisabled = activeIncident && activeIncident.type !== card.id;
          
          return (
            <button
              key={card.id}
              onClick={() => !isDisabled && onTrigger(card.id)}
              disabled={isDisabled || status === 'executing'}
              className={`text-left border rounded-xl p-4 transition-all duration-300 flex flex-col justify-between group cursor-pointer ${
                isActive 
                  ? 'border-red-500 bg-red-950/40 text-red-300 panel-glow-red scale-[1.02]' 
                  : isDisabled
                    ? 'border-slate-900 bg-slate-950/10 text-slate-600 opacity-40 cursor-not-allowed'
                    : 'border-slate-800 bg-slate-900/30 text-slate-400 hover:border-cyan-500/50 hover:bg-slate-900/50 hover:scale-[1.01]'
              }`}
            >
              <div>
                <div className="flex justify-between items-start mb-2">
                  <span className="text-[9px] font-mono tracking-widest bg-slate-950/70 border border-slate-800/80 px-2 py-0.5 rounded text-slate-500 uppercase">
                    {card.target}
                  </span>
                  <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded ${
                    card.severity === 'CRITICAL' ? 'bg-red-950 text-red-400' : 'bg-amber-950 text-amber-400'
                  }`}>
                    {card.severity}
                  </span>
                </div>
                
                <h3 className={`font-bold tracking-tight text-sm mb-1.5 transition-colors group-hover:text-cyan-400 ${
                  isActive ? 'text-red-400' : 'text-slate-300'
                }`}>
                  {card.name}
                </h3>
                
                <p className="text-[10px] text-slate-500 font-mono leading-relaxed line-clamp-3 mb-2">
                  {card.description}
                </p>
              </div>

              <div className="flex items-center gap-1 mt-2 text-[10px] font-mono text-cyan-500 font-semibold uppercase tracking-wider group-hover:translate-x-1 transition-transform">
                {isActive ? (
                  <span className="text-red-400 animate-pulse flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-red-500 inline-block animate-ping"></span>
                    ACTIVE OUTAGE
                  </span>
                ) : isDisabled ? (
                  <span className="text-slate-600">LOCKED</span>
                ) : (
                  <>
                    Trigger Simulation
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7" />
                    </svg>
                  </>
                )}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
