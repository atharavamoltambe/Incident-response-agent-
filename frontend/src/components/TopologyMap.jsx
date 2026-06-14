import React, { useState } from 'react';

export default function TopologyMap({ metrics, activeIncident }) {
  const [hoveredNode, setHoveredNode] = useState(null);

  // Define nodes and their status
  const nodes = [
    { id: 'cloudflare', name: 'Cloudflare Edge', type: 'network', x: 80, y: 150 },
    { id: 'auth-gateway', name: 'Auth Gateway', type: 'service', x: 260, y: 80, metricKey: 'auth-gateway' },
    { id: 'checkout-api', name: 'Checkout API', type: 'service', x: 260, y: 220, metricKey: 'checkout-api' },
    { id: 'order-service', name: 'Order Service', type: 'service', x: 440, y: 150, metricKey: 'order-service' },
    { id: 'postgres-db', name: 'PostgreSQL DB', type: 'database', x: 620, y: 150, metricKey: 'postgres-db' }
  ];

  // Helper to determine node health status
  const getNodeHealth = (nodeId) => {
    if (activeIncident && activeIncident.affected_service === nodeId) {
      return activeIncident.type === 'db_connection_leak' || activeIncident.type === 'ddos_latency_spike'
        ? 'critical'
        : 'warning';
    }
    return 'healthy';
  };

  const getNodeColor = (health) => {
    switch (health) {
      case 'critical': return { bg: '#991b1b', border: '#ef4444', text: '#fca5a5', glow: 'rgba(239, 68, 68, 0.5)' };
      case 'warning': return { bg: '#78350f', border: '#f59e0b', text: '#fde047', glow: 'rgba(245, 158, 11, 0.5)' };
      default: return { bg: '#064e3b', border: '#10b981', text: '#a7f3d0', glow: 'rgba(16, 185, 129, 0.3)' };
    }
  };

  // Define connection paths
  const connections = [
    { from: 'cloudflare', to: 'auth-gateway' },
    { from: 'cloudflare', to: 'checkout-api' },
    { from: 'auth-gateway', to: 'order-service' },
    { from: 'checkout-api', to: 'order-service' },
    { from: 'order-service', to: 'postgres-db' }
  ];

  return (
    <div className="bg-slate-950/40 border border-slate-900 rounded-xl p-5 backdrop-blur-sm shadow-xl flex flex-col relative h-[360px]">
      <h2 className="text-sm font-bold tracking-wider text-slate-300 font-mono uppercase mb-1">
        Infrastructure Topology Map
      </h2>
      <p className="text-[10px] text-slate-500 font-mono mb-4">
        Hover nodes to audit telemetry stats. Red highlights indicate localized error boundaries.
      </p>

      <div className="flex-1 w-full relative">
        <svg className="w-full h-full min-h-[250px]" viewBox="0 0 720 280">
          <defs>
            <filter id="glow-cyan" x="-20%" y="-20%" width="140%" height="140%">
              <feGaussianBlur stdDeviation="5" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
            
            {/* Custom moving traffic dots */}
            <linearGradient id="cyan-grad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#06b6d4" stopOpacity="0.2"/>
              <stop offset="100%" stopColor="#06b6d4" stopOpacity="1"/>
            </linearGradient>
          </defs>

          {/* Connection Lines */}
          {connections.map((conn, idx) => {
            const fromNode = nodes.find(n => n.id === conn.from);
            const toNode = nodes.find(n => n.id === conn.to);
            const isAffected = activeIncident && 
              (activeIncident.affected_service === conn.from || activeIncident.affected_service === conn.to);
            
            return (
              <g key={idx}>
                {/* Background trace line */}
                <path
                  d={`M ${fromNode.x} ${fromNode.y} L ${toNode.x} ${toNode.y}`}
                  stroke={isAffected ? '#ef4444' : '#1e293b'}
                  strokeWidth="2.5"
                  fill="none"
                  className="transition-colors duration-500"
                />
                {/* Flowing data packet animation */}
                <path
                  d={`M ${fromNode.x} ${fromNode.y} L ${toNode.x} ${toNode.y}`}
                  stroke={isAffected ? '#f87171' : '#06b6d4'}
                  strokeWidth="2"
                  strokeDasharray="8 20"
                  strokeDashoffset="100"
                  fill="none"
                  className="transition-colors duration-500 animate-[dash_6s_linear_infinite]"
                  style={{
                    animationName: 'dash',
                    animationDuration: isAffected ? '1.5s' : '5s',
                    animationIterationCount: 'infinite',
                    animationTimingFunction: 'linear'
                  }}
                />
              </g>
            );
          })}

          {/* Node Elements */}
          {nodes.map((node) => {
            const health = getNodeHealth(node.id);
            const colors = getNodeColor(health);
            const isHovered = hoveredNode === node.id;
            
            return (
              <g 
                key={node.id}
                transform={`translate(${node.x}, ${node.y})`}
                className="cursor-pointer select-none"
                onMouseEnter={() => setHoveredNode(node.id)}
                onMouseLeave={() => setHoveredNode(null)}
              >
                {/* Glow ring */}
                <circle 
                  r="24" 
                  fill="none" 
                  stroke={colors.border} 
                  strokeWidth="2.5"
                  className="transition-all duration-300"
                  style={{
                    filter: 'drop-shadow(0px 0px 8px ' + colors.glow + ')',
                    animation: health !== 'healthy' ? 'blink 1.5s infinite' : 'none'
                  }}
                />
                {/* Center dot */}
                <circle 
                  r="20" 
                  fill="#030712" 
                  stroke={colors.border} 
                  strokeWidth="1.5"
                />

                {/* Node icon label mapping */}
                <g transform="translate(-10, -10)" stroke={colors.border} strokeWidth="1.5" fill="none">
                  {node.type === 'network' && (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M3 15a4 4 0 004 4h9a5 5 0 10-.1-9.999 5.002 5.002 0 10-9.78 2.096A4.001 4.001 0 003 15z" />
                  )}
                  {node.type === 'service' && (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" />
                  )}
                  {node.type === 'database' && (
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="1.5" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4m0 5c0 2.21-3.582 4-8 4s-8-1.79-8-4" />
                  )}
                </g>

                {/* Text Title */}
                <text
                  y="40"
                  textAnchor="middle"
                  fill={isHovered ? '#06b6d4' : '#94a3b8'}
                  className="text-[9px] font-mono tracking-wider transition-colors duration-200 uppercase font-semibold"
                >
                  {node.name}
                </text>
              </g>
            );
          })}
        </svg>
      </div>

      {/* Styled node tooltip */}
      {hoveredNode && nodes.find(n => n.id === hoveredNode)?.metricKey && (
        (() => {
          const node = nodes.find(n => n.id === hoveredNode);
          const stats = metrics[node.metricKey] || {};
          const health = getNodeHealth(node.id);
          
          return (
            <div className="absolute right-4 bottom-4 bg-slate-950/95 border border-slate-800 rounded-lg p-3 w-56 shadow-2xl font-mono text-xs z-30 transition-all animate-fade-in">
              <div className="flex justify-between items-center border-b border-slate-900 pb-1.5 mb-1.5">
                <span className="font-bold text-slate-300 uppercase">{node.name}</span>
                <span className={`text-[9px] font-bold px-1.5 rounded ${
                  health === 'healthy' ? 'bg-emerald-950 text-emerald-400' :
                  health === 'warning' ? 'bg-amber-950 text-amber-400' : 'bg-red-950 text-red-400'
                }`}>
                  {health.toUpperCase()}
                </span>
              </div>
              
              <div className="space-y-1 text-slate-400 text-[10px]">
                {stats.cpu !== undefined && (
                  <div className="flex justify-between">
                    <span>CPU LOAD:</span>
                    <span className={stats.cpu > 80 ? 'text-red-400 font-bold' : 'text-slate-300'}>
                      {stats.cpu.toFixed(1)}%
                    </span>
                  </div>
                )}
                {stats.memory !== undefined && (
                  <div className="flex justify-between">
                    <span>RAM USED:</span>
                    <span className={stats.memory > 1500 ? 'text-red-400 font-bold' : 'text-slate-300'}>
                      {stats.memory.toFixed(0)} MB
                    </span>
                  </div>
                )}
                {stats.connections !== undefined && (
                  <div className="flex justify-between">
                    <span>SQL POOL SOCKS:</span>
                    <span className={stats.connections >= 95 ? 'text-red-400 font-bold animate-pulse' : 'text-slate-300'}>
                      {stats.connections.toFixed(0)} / 100
                    </span>
                  </div>
                )}
                {stats.latency !== undefined && (
                  <div className="flex justify-between">
                    <span>API RESPONSE:</span>
                    <span className={stats.latency > 1000 ? 'text-red-400 font-bold animate-pulse' : 'text-slate-300'}>
                      {stats.latency.toFixed(0)} ms
                    </span>
                  </div>
                )}
              </div>
            </div>
          );
        })()
      )}

      {/* CSS injection for stroke animation */}
      <style>{`
        @keyframes dash {
          to {
            stroke-dashoffset: 0;
          }
        }
      `}</style>
    </div>
  );
}
