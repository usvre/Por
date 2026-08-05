import React, { useState, useEffect, useRef } from 'react';
import {
  USGSFeature,
  UserLocation,
} from '../types';
import {
  calculateDistanceKm,
  calculateWaveArrival,
  calculateEnergyTNT,
} from '../utils/seismicUtils';
import {
  Compass,
  Layers,
  Zap,
  ShieldAlert,
  Bot,
  Info,
  Sliders,
  Maximize2,
  Minimize2,
  Navigation,
  Globe
} from 'lucide-react';

interface InteractiveSeismicMapProps {
  features: USGSFeature[];
  userLocation: UserLocation;
  onSelectFeature: (feature: USGSFeature) => void;
  onSimulateFeature: (feature: USGSFeature) => void;
  onAnalyzeWithAi: (feature: USGSFeature) => void;
}

export const InteractiveSeismicMap: React.FC<InteractiveSeismicMapProps> = ({
  features,
  userLocation,
  onSelectFeature,
  onSimulateFeature,
  onAnalyzeWithAi,
}) => {
  const [minMagnitude, setMinMagnitude] = useState<number>(2.5);
  const [showFaultLines, setShowFaultLines] = useState<boolean>(true);
  const [showWaves, setShowWaves] = useState<boolean>(true);
  const [selectedFeature, setSelectedFeature] = useState<USGSFeature | null>(null);

  // Region bounds filter: 'all' | 'americas' | 'asia_pacific' | 'europe_africa'
  const [regionFocus, setRegionFocus] = useState<'all' | 'americas' | 'asia_pacific' | 'europe_africa'>('all');

  // Convert lat/lon coordinates to SVG viewBox coordinates (Equirectangular / Mercator style)
  // Lon: -180 to 180 -> X: 0 to 1000
  // Lat: 85 to -85 -> Y: 0 to 500
  const coordToSvg = (lon: number, lat: number) => {
    let x = ((lon + 180) / 360) * 1000;
    // Mercator approximation for latitudes between -80 and 80
    const clampedLat = Math.max(-80, Math.min(80, lat));
    const latRad = (clampedLat * Math.PI) / 180;
    const mercN = Math.log(Math.tan(Math.PI / 4 + latRad / 2));
    let y = 250 - (mercN * 250) / Math.PI;
    return { x, y };
  };

  const filteredFeatures = features.filter((f) => {
    if (f.properties.mag < minMagnitude) return false;
    const [lon, lat] = f.geometry.coordinates;

    if (regionFocus === 'americas' && (lon < -170 || lon > -30)) return false;
    if (regionFocus === 'asia_pacific' && lon > -30 && lon < 90) return false;
    if (regionFocus === 'europe_africa' && (lon < -30 || lon > 60)) return false;

    return true;
  });

  const userSvgPos = coordToSvg(userLocation.longitude, userLocation.latitude);

  // Simple Tectonic Plate Paths for SVG backdrop
  const plateBoundaries = [
    // Ring of Fire (Pacific)
    [
      [-175, 60], [-140, 58], [-125, 45], [-120, 35], [-105, 20], [-90, 10], [-80, -5],
      [-75, -20], [-72, -35], [-75, -50]
    ],
    [
      [140, 50], [145, 35], [130, 30], [125, 15], [130, 0], [140, -10], [175, -20], [180, -40]
    ],
    // San Andreas / Cocos / Nazca
    [
      [-125, 48], [-120, 34], [-110, 24], [-95, 15], [-85, 8], [-78, -2], [-70, -20], [-72, -45]
    ],
    // Mid-Atlantic Ridge
    [
      [-30, 75], [-25, 60], [-30, 40], [-35, 20], [-30, 0], [-20, -20], [-15, -45]
    ],
    // Alpine-Himalayan Belt
    [
      [-10, 36], [10, 38], [30, 38], [50, 30], [70, 30], [90, 28], [100, 20], [105, 5]
    ]
  ];

  return (
    <div className="bg-slate-950 rounded-2xl border border-slate-800 shadow-2xl overflow-hidden flex flex-col">
      
      {/* Map Control Header */}
      <div className="bg-slate-900 border-b border-slate-800 p-4 flex flex-wrap items-center justify-between gap-3">
        
        <div className="flex items-center gap-2">
          <Globe className="w-5 h-5 text-red-500" />
          <h2 className="text-sm font-extrabold text-white tracking-wide uppercase">
            Mapa Tectónico & Epicentros en Vivo
          </h2>
          <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-slate-800 text-red-400 border border-slate-700">
            {filteredFeatures.length} Eventos Mostrados
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs">
          
          {/* Min Magnitude Slider */}
          <div className="flex items-center gap-2 bg-slate-800/80 px-3 py-1.5 rounded-xl border border-slate-700">
            <Sliders className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-slate-300 font-medium">Mag Mínima:</span>
            <input
              type="range"
              min="1.0"
              max="7.0"
              step="0.5"
              value={minMagnitude}
              onChange={(e) => setMinMagnitude(parseFloat(e.target.value))}
              className="w-24 accent-red-500 cursor-pointer"
            />
            <span className="font-extrabold text-amber-300 w-8">M{minMagnitude.toFixed(1)}+</span>
          </div>

          {/* Fault lines toggle */}
          <button
            onClick={() => setShowFaultLines(!showFaultLines)}
            className={`px-2.5 py-1.5 rounded-xl font-medium border transition-colors ${
              showFaultLines
                ? 'bg-red-500/20 text-red-300 border-red-500/40'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
          >
            Fallas Tectónicas
          </button>

          {/* Region focus buttons */}
          <div className="flex items-center bg-slate-800 rounded-xl p-0.5 border border-slate-700">
            <button
              onClick={() => setRegionFocus('all')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                regionFocus === 'all' ? 'bg-red-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Global
            </button>
            <button
              onClick={() => setRegionFocus('americas')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                regionFocus === 'americas' ? 'bg-red-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Américas
            </button>
            <button
              onClick={() => setRegionFocus('asia_pacific')}
              className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors ${
                regionFocus === 'asia_pacific' ? 'bg-red-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              Asia/Pacífico
            </button>
          </div>

        </div>

      </div>

      {/* Main Map Stage */}
      <div className="relative w-full aspect-[16/9] min-h-[420px] bg-slate-950 overflow-hidden group select-none">
        
        <svg
          viewBox="0 0 1000 500"
          className="w-full h-full object-cover"
          style={{ background: '#030712' }}
        >
          {/* Grid lines */}
          <g stroke="#1e293b" strokeWidth="0.5" strokeDasharray="3 3">
            {[100, 200, 300, 400, 500, 600, 700, 800, 900].map((x) => (
              <line key={`x-${x}`} x1={x} y1="0" x2={x} y2="500" />
            ))}
            {[100, 200, 300, 400].map((y) => (
              <line key={`y-${y}`} x1="0" y1={y} x2="1000" y2={y} />
            ))}
          </g>

          {/* World Continents Rough Vector Outline */}
          <g fill="#0f172a" stroke="#1e293b" strokeWidth="1">
            {/* North America */}
            <path d="M 120,80 L 280,60 L 320,130 L 260,180 L 180,240 L 140,210 L 100,140 Z" />
            {/* South America */}
            <path d="M 260,250 L 350,260 L 320,380 L 280,460 L 250,380 L 240,290 Z" />
            {/* Eurasia */}
            <path d="M 450,70 L 750,60 L 920,100 L 880,220 L 750,200 L 620,180 L 520,140 Z" />
            {/* Africa */}
            <path d="M 460,160 L 580,170 L 600,280 L 540,380 L 480,320 L 440,220 Z" />
            {/* Australia */}
            <path d="M 780,320 L 900,310 L 920,390 L 810,410 Z" />
          </g>

          {/* Plate Boundary Fault Lines */}
          {showFaultLines && (
            <g stroke="#ef4444" strokeWidth="1.2" strokeOpacity="0.5" fill="none" strokeDasharray="4 2">
              {plateBoundaries.map((pts, i) => {
                const pathStr = pts
                  .map((p, idx) => {
                    const pos = coordToSvg(p[0], p[1]);
                    return `${idx === 0 ? 'M' : 'L'} ${pos.x},${pos.y}`;
                  })
                  .join(' ');
                return <path key={`fault-${i}`} d={pathStr} />;
              })}
            </g>
          )}

          {/* User Location Marker & Radius Rings */}
          <g>
            <circle
              cx={userSvgPos.x}
              cy={userSvgPos.y}
              r="25"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="1"
              strokeDasharray="2 2"
              className="animate-ping opacity-60"
            />
            <circle
              cx={userSvgPos.x}
              cy={userSvgPos.y}
              r="6"
              fill="#38bdf8"
              stroke="#ffffff"
              strokeWidth="2"
            />
            <text
              x={userSvgPos.x + 10}
              y={userSvgPos.y + 4}
              fill="#38bdf8"
              fontSize="10"
              fontWeight="bold"
            >
              📍 {userLocation.name.split(',')[0]}
            </text>
          </g>

          {/* Earthquake Epicenters */}
          {filteredFeatures.map((f) => {
            const [lon, lat, depth] = f.geometry.coordinates;
            const pos = coordToSvg(lon, lat);
            const mag = f.properties.mag;
            const isTsunami = f.properties.tsunami === 1;

            // Radius scales exponentially with magnitude
            const r = Math.max(4, Math.pow(mag, 1.4));
            
            // Color based on magnitude
            let fillColor = '#10b981'; // Green < 3.0
            if (mag >= 6.5) fillColor = '#dc2626'; // Red >= 6.5
            else if (mag >= 5.0) fillColor = '#f97316'; // Orange >= 5.0
            else if (mag >= 3.5) fillColor = '#eab308'; // Yellow >= 3.5

            const isSelected = selectedFeature?.id === f.id;

            return (
              <g
                key={f.id}
                className="cursor-pointer hover:opacity-100 transition-transform"
                onClick={() => setSelectedFeature(f)}
              >
                {/* Shockwave expanding ring for M5.0+ */}
                {mag >= 5.0 && (
                  <circle
                    cx={pos.x}
                    cy={pos.y}
                    r={r * 2.5}
                    fill="none"
                    stroke={fillColor}
                    strokeWidth="1.5"
                    className="animate-ping opacity-40"
                  />
                )}

                {/* Epicenter Main Circle */}
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={r}
                  fill={fillColor}
                  fillOpacity={isSelected ? 0.95 : 0.75}
                  stroke={isSelected ? '#ffffff' : '#000000'}
                  strokeWidth={isSelected ? 2.5 : 1}
                />

                {/* Tsunami Icon Marker */}
                {isTsunami && (
                  <text
                    x={pos.x - 6}
                    y={pos.y - r - 2}
                    fontSize="10"
                  >
                    🌊
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {/* Selected Earthquake Quick Details Card Overlay */}
        {selectedFeature && (
          <div className="absolute bottom-4 left-4 right-4 md:left-auto md:right-4 md:w-96 bg-slate-900/95 backdrop-blur-md border border-slate-700/80 rounded-2xl p-4 shadow-2xl text-white space-y-3 z-30 animate-in fade-in slide-in-from-bottom-4 duration-200">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className={`px-2.5 py-1 rounded-lg text-sm font-black text-white ${
                  selectedFeature.properties.mag >= 6.0 ? 'bg-red-600' :
                  selectedFeature.properties.mag >= 5.0 ? 'bg-orange-500' : 'bg-amber-500'
                }`}>
                  M{selectedFeature.properties.mag.toFixed(1)}
                </span>
                <div>
                  <h3 className="font-extrabold text-sm line-clamp-1">{selectedFeature.properties.place}</h3>
                  <p className="text-xs text-slate-400 font-medium">
                    Hace {Math.round((Date.now() - selectedFeature.properties.time) / 60000)} minutos
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedFeature(null)}
                className="text-slate-400 hover:text-white p-1"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 bg-slate-800/80 rounded-xl p-2.5 text-center text-xs">
              <div>
                <span className="text-slate-400 block text-[10px]">PROFUNDIDAD</span>
                <span className="font-bold text-slate-200">{selectedFeature.geometry.coordinates[2]} km</span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">DISTANCIA</span>
                <span className="font-bold text-amber-300">
                  {Math.round(calculateDistanceKm(
                    userLocation.latitude,
                    userLocation.longitude,
                    selectedFeature.geometry.coordinates[1],
                    selectedFeature.geometry.coordinates[0]
                  ))} km
                </span>
              </div>
              <div>
                <span className="text-slate-400 block text-[10px]">ENERGÍA TNT</span>
                <span className="font-bold text-emerald-400 text-[11px]">
                  {calculateEnergyTNT(selectedFeature.properties.mag).displayText.split(' ')[0]}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-1">
              <button
                onClick={() => {
                  onSelectFeature(selectedFeature);
                  setSelectedFeature(null);
                }}
                className="flex-1 bg-slate-800 hover:bg-slate-700 border border-slate-700 py-2 rounded-xl text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 transition-colors"
              >
                <Info className="w-3.5 h-3.5" />
                <span>Detalles</span>
              </button>

              <button
                onClick={() => {
                  onAnalyzeWithAi(selectedFeature);
                  setSelectedFeature(null);
                }}
                className="flex-1 bg-cyan-600 hover:bg-cyan-500 text-white py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors shadow-md shadow-cyan-600/30"
              >
                <Bot className="w-3.5 h-3.5" />
                <span>Análisis IA</span>
              </button>

              <button
                onClick={() => {
                  onSimulateFeature(selectedFeature);
                  setSelectedFeature(null);
                }}
                className="bg-red-600 hover:bg-red-500 text-white px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1 transition-colors shadow-md shadow-red-600/30"
                title="Simular Alerta Temprana de Ondas P/S"
              >
                <ShieldAlert className="w-3.5 h-3.5" />
                <span>Simular</span>
              </button>
            </div>

          </div>
        )}

        {/* Legend */}
        <div className="absolute top-4 left-4 bg-slate-900/90 border border-slate-800 rounded-xl p-2.5 text-[11px] text-slate-300 space-y-1.5 pointer-events-none">
          <div className="font-bold text-white text-xs">Simbología</div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-red-600 border border-white inline-block" />
            <span>Mag ≥ 6.5 (Alto Riesgo)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-orange-500 inline-block" />
            <span>Mag 5.0 - 6.4 (Moderado)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-amber-400 inline-block" />
            <span>Mag 3.5 - 4.9 (Leve)</span>
          </div>
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 rounded-full bg-emerald-500 inline-block" />
            <span>Mag &lt; 3.5 (Menor)</span>
          </div>
        </div>

      </div>
    </div>
  );
};
