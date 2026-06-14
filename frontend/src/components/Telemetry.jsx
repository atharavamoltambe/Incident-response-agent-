import React from 'react';

export default function Telemetry({ history }) {
  // Extract lists of historical data to render sparkline coordinates
  const getCoordinates = (values, maxVal, width = 160, height = 45) => {
    if (values.length < 2) return '';
    const step = width / (values.length - 1);
    return values.map((val, index) => {
      const x = index * step;
      // Invert Y coordinate since SVG (0,0) is top-left
      const y = height - (Math.min(val, maxVal) / maxVal) * height;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ');
  };

  const getSparklineColor = (latestValue, threshold, isHighBetter = false) => {
    if (isHighBetter) {
      return latestValue < threshold ? 'stroke-red-500' : 'stroke-cyan-400';
    }
    return latestValue > threshold ? 'stroke-red-500 animate-pulse' : 'stroke-cyan-400';
  };

  const renderMetric = (title, key, service, maxVal, unit, threshold) => {
    // Collect the past history values for this specific key
    const dataPoints = history.map(h => h[service]?.[key] || 0);
    const latestValue = dataPoints[dataPoints.length - 1] || 0;
    const pointsStr = getCoordinates(dataPoints, maxVal);
    const isCritical = latestValue > threshold;
    const strokeColorClass = getSparklineColor(latestValue, threshold);

    return (
      <div className="bg-slate-900/30 border border-slate-900/80 rounded-lg p-3 flex items-center justify-between gap-4">
        <div>
          <span className="text-[9px] text-slate-500 font-mono tracking-widest block uppercase">
            {service}
          </span>
          <span className="text-xs font-bold text-slate-300 font-mono">
            {title}
          </span>
          <div className="flex items-baseline gap-1 mt-1 font-mono">
            <span className={`text-base font-bold tracking-tight ${isCritical ? 'text-red-400' : 'text-cyan-400'}`}>
              {latestValue.toFixed(latestValue < 10 ? 1 : 0)}
            </span>
            <span className="text-[10px] text-slate-600">{unit}</span>
          </div>
        </div>

        <div className="relative w-[160px] h-[45px] bg-slate-950/60 border border-slate-900 rounded overflow-hidden">
          {/* Background grid line helper */}
          <div className="absolute inset-0 flex flex-col justify-between pointer-events-none opacity-20">
            <div className="border-b border-slate-800 w-full h-0"></div>
            <div className="border-b border-slate-800 w-full h-0"></div>
            <div className="border-b border-slate-800 w-full h-0"></div>
          </div>
          
          <svg className="w-full h-full" viewBox="0 0 160 45">
            {pointsStr && (
              <>
                {/* Glow drop-shadow line path */}
                <polyline
                  fill="none"
                  className={`${strokeColorClass} opacity-40`}
                  strokeWidth="3.5"
                  points={pointsStr}
                  style={{ filter: 'blur(2px)' }}
                />
                {/* Foreground thin line path */}
                <polyline
                  fill="none"
                  className={strokeColorClass}
                  strokeWidth="1.5"
                  points={pointsStr}
                />
                {/* Small indicator circle at the latest point */}
                {dataPoints.length > 0 && (
                  <circle
                    cx="160"
                    cy={45 - (Math.min(latestValue, maxVal) / maxVal) * 45}
                    r="2.5"
                    className={isCritical ? 'fill-red-500 animate-ping' : 'fill-cyan-400'}
                  />
                )}
              </>
            )}
          </svg>
        </div>
      </div>
    );
  };

  return (
    <div className="bg-slate-950/40 border border-slate-900 rounded-xl p-5 backdrop-blur-sm shadow-xl flex flex-col">
      <h2 className="text-sm font-bold tracking-wider text-slate-300 font-mono uppercase mb-1">
        Real-Time System Telemetry
      </h2>
      <p className="text-[10px] text-slate-500 font-mono mb-4">
        Outages trigger metric anomalies. Resolution commands restore baseline latency and workload counts.
      </p>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {renderMetric('Gateway CPU', 'cpu', 'auth-gateway', 100, '%', 80)}
        {renderMetric('SQL Socket Connections', 'connections', 'postgres-db', 100, 'sockets', 90)}
        {renderMetric('Memory Pool Size', 'memory', 'order-service', 2000, 'MB', 1500)}
        {renderMetric('Checkout API Latency', 'latency', 'checkout-api', 5000, 'ms', 1000)}
      </div>
    </div>
  );
}
