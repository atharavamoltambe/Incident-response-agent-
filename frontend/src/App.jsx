import React, { useState, useEffect } from 'react';
import Header from './components/Header';
import Simulator from './components/Simulator';
import TopologyMap from './components/TopologyMap';
import Telemetry from './components/Telemetry';
import AgentTerminal from './components/AgentTerminal';
import MemoryBank from './components/MemoryBank';
import PostMortemForm from './components/PostMortemForm';

export default function App() {
  const [activeTab, setActiveTab] = useState('incident_room');
  const [status, setStatus] = useState('healthy');
  const [autopilot, setAutopilot] = useState(false);
  const [activeIncident, setActiveIncident] = useState(null);
  const [timeline, setTimeline] = useState([]);
  
  // Real-time telemetry history logic
  const [metrics, setMetrics] = useState({
    "auth-gateway": { "cpu": 12.0, "memory": 240.0, "latency": 15.0 },
    "postgres-db": { "cpu": 18.0, "connections": 15.0, "latency": 8.0 },
    "order-service": { "cpu": 15.0, "memory": 310.0, "latency": 25.0 },
    "checkout-api": { "cpu": 10.0, "memory": 180.0, "latency": 45.0 }
  });
  const [history, setHistory] = useState([]);
  const [showPostMortem, setShowPostMortem] = useState(false);

  // Initialize history buffer on mount
  useEffect(() => {
    const initialHistory = [];
    for (let i = 0; i < 15; i++) {
      initialHistory.push(metrics);
    }
    setHistory(initialHistory);
  }, []);

  // Polling loop for status updates and chart telemetry
  useEffect(() => {
    const interval = setInterval(async () => {
      try {
        const res = await fetch('http://localhost:8000/api/status');
        if (res.ok) {
          const data = await res.json();
          
          setStatus(data.state);
          setActiveIncident(data.active_incident);
          setTimeline(data.timeline);

          // Update metrics
          let currentMetrics = data.metrics;
          
          // Generate small micro-variance to make metrics graph feel alive when system is healthy
          if (data.state === 'healthy') {
            currentMetrics = {
              "auth-gateway": {
                cpu: 10 + Math.random() * 5,
                memory: 235 + Math.random() * 10,
                latency: 12 + Math.random() * 6
              },
              "postgres-db": {
                cpu: 15 + Math.random() * 6,
                connections: 13 + Math.floor(Math.random() * 4),
                latency: 6 + Math.random() * 4
              },
              "order-service": {
                cpu: 12 + Math.random() * 5,
                memory: 300 + Math.random() * 20,
                latency: 20 + Math.random() * 8
              },
              "checkout-api": {
                cpu: 8 + Math.random() * 4,
                memory: 175 + Math.random() * 10,
                latency: 40 + Math.random() * 10
              }
            };
          }
          
          setMetrics(currentMetrics);
          setHistory(prev => {
            const updated = [...prev, currentMetrics];
            if (updated.length > 18) updated.shift(); // keep sliding window of 18 points
            return updated;
          });
        }
      } catch (err) {
        console.warn("Backend API not reachable. Check server status.");
      }
    }, 1200);

    return () => clearInterval(interval);
  }, []);

  const triggerIncident = async (incidentType) => {
    try {
      await fetch('http://localhost:8000/api/trigger', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ incident_type: incidentType })
      });
      // Force plan formulation instantly for snappier experience
      setTimeout(() => planIncident(), 1500);
    } catch (err) {
      console.error("Error triggering incident:", err);
    }
  };

  const planIncident = async () => {
    try {
      const apiKey = localStorage.getItem('openai_api_key') || '';
      const headers = { 'Content-Type': 'application/json' };
      if (apiKey) {
        headers['Authorization'] = `Bearer ${apiKey}`;
      }
      
      await fetch('http://localhost:8000/api/plan', {
        method: 'POST',
        headers: headers
      });
    } catch (err) {
      console.error("Error planning incident resolution:", err);
    }
  };

  const executeMitigation = async () => {
    try {
      await fetch('http://localhost:8000/api/mitigate', { method: 'POST' });
    } catch (err) {
      console.error("Error mitigating incident:", err);
    }
  };

  const commitPostMortem = async (payload) => {
    try {
      const res = await fetch('http://localhost:8000/api/commit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      if (res.ok) {
        setShowPostMortem(false);
      }
    } catch (err) {
      console.error("Error committing post-mortem to Hindsight database:", err);
    }
  };

  const resetOperations = async () => {
    try {
      await fetch('http://localhost:8000/api/reset', { method: 'POST' });
      setShowPostMortem(false);
    } catch (err) {
      console.error("Error resetting ops:", err);
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col relative pb-12">
      {/* Decorative scanline grid overlay */}
      <div className="scanlines"></div>

      {/* Main header block */}
      <Header status={status} autopilot={autopilot} setAutopilot={setAutopilot} />

      {/* Tabs Switcher Navigation */}
      <div className="max-w-7xl mx-auto w-full px-6 mt-6 flex justify-between items-center gap-4">
        <div className="flex gap-2 bg-slate-900/50 border border-slate-900 rounded-xl p-1 z-10">
          <button
            onClick={() => setActiveTab('incident_room')}
            className={`px-4 py-2 rounded-lg text-xs font-mono font-bold tracking-wider transition-all duration-200 cursor-pointer ${
              activeTab === 'incident_room'
                ? 'bg-gradient-to-r from-cyan-950 to-cyan-900 text-cyan-400 border border-cyan-500/20'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            🕹️ INCIDENT OPERATIONS ROOM
          </button>
          
          <button
            onClick={() => setActiveTab('hindsight_explorer')}
            className={`px-4 py-2 rounded-lg text-xs font-mono font-bold tracking-wider transition-all duration-200 cursor-pointer ${
              activeTab === 'hindsight_explorer'
                ? 'bg-gradient-to-r from-cyan-950 to-cyan-900 text-cyan-400 border border-cyan-500/20'
                : 'text-slate-400 hover:text-slate-200 border border-transparent'
            }`}
          >
            🧠 HINDSIGHT VECTOR DB EXPLORER
          </button>
        </div>

        <div className="text-[10px] text-slate-500 font-mono tracking-widest uppercase hidden sm:block">
          Cluster: ir-ops-prod-01
        </div>
      </div>

      {/* Primary Panels Layout */}
      <main className="max-w-7xl mx-auto w-full px-6 mt-6 flex-1">
        {activeTab === 'incident_room' ? (
          <div className="space-y-6">
            {/* Top triggers */}
            <Simulator
              onTrigger={triggerIncident}
              activeIncident={activeIncident}
              onReset={resetOperations}
              status={status}
            />

            {/* Dashboard grid panel */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              {/* Left Column: Topology Map & Live Graphs */}
              <div className="lg:col-span-7 space-y-6">
                <TopologyMap metrics={metrics} activeIncident={activeIncident} />
                <Telemetry history={history} />
              </div>

              {/* Right Column: Running Agent Terminal Shell */}
              <div className="lg:col-span-5 h-full">
                <AgentTerminal
                  status={status}
                  timeline={timeline}
                  activeIncident={activeIncident}
                  onPlan={planIncident}
                  onMitigate={executeMitigation}
                  onOpenPostMortem={() => setShowPostMortem(true)}
                  autopilot={autopilot}
                />
              </div>
            </div>
          </div>
        ) : (
          <div className="animate-fade-in">
            <MemoryBank />
          </div>
        )}
      </main>

      {/* Post-Mortem pop-up Form */}
      {showPostMortem && activeIncident && activeIncident.post_mortem && (
        <PostMortemForm
          postMortemText={activeIncident.post_mortem}
          onSubmit={commitPostMortem}
          onCancel={() => setShowPostMortem(false)}
        />
      )}
    </div>
  );
}
