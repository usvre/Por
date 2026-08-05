import React, { useState, useEffect } from 'react';
import { UserLocation } from '../types';
import { playSeismicSiren, stopSeismicSiren } from '../utils/seismicUtils';
import {
  ShieldAlert,
  Play,
  RotateCcw,
  Volume2,
  VolumeX,
  Radio,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Info
} from 'lucide-react';

interface EarlyWarningSimulatorProps {
  userLocation: UserLocation;
  preselectedFeature?: any;
}

export const EarlyWarningSimulator: React.FC<EarlyWarningSimulatorProps> = ({
  userLocation,
  preselectedFeature,
}) => {
  const [magnitude, setMagnitude] = useState<number>(7.2);
  const [distanceKm, setDistanceKm] = useState<number>(320);
  const [depthKm, setDepthKm] = useState<number>(20);

  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [elapsedTime, setElapsedTime] = useState<number>(0);
  const [isAudioMuted, setIsAudioMuted] = useState<boolean>(false);

  // Speed constants
  const vp = 6.0; // P-wave velocity ~6.0 km/s
  const vs = 3.5; // S-wave velocity ~3.5 km/s

  const hypocenterDistance = Math.sqrt(distanceKm * distanceKm + depthKm * depthKm);
  const pTravelTime = hypocenterDistance / vp;
  const sTravelTime = hypocenterDistance / vs;

  const pArrived = elapsedTime >= pTravelTime;
  const sArrived = elapsedTime >= sTravelTime;
  const sEta = Math.max(0, Math.ceil(sTravelTime - elapsedTime));

  useEffect(() => {
    if (preselectedFeature) {
      setMagnitude(preselectedFeature.properties.mag || 7.0);
      setDepthKm(preselectedFeature.geometry?.coordinates[2] || 20);
    }
  }, [preselectedFeature]);

  useEffect(() => {
    let interval: any = null;
    if (isRunning) {
      interval = setInterval(() => {
        setElapsedTime((prev) => {
          const next = prev + 0.2;
          if (next >= sTravelTime + 10) {
            setIsRunning(false);
            stopSeismicSiren();
          }
          return next;
        });
      }, 200);
    } else {
      stopSeismicSiren();
    }

    return () => {
      clearInterval(interval);
    };
  }, [isRunning, sTravelTime]);

  // Trigger siren when P-wave arrives until S-wave passes
  useEffect(() => {
    if (isRunning && pArrived && !sArrived && !isAudioMuted) {
      playSeismicSiren(6);
    }
  }, [isRunning, pArrived, sArrived, isAudioMuted]);

  const handleStart = () => {
    setElapsedTime(0);
    setIsRunning(true);
  };

  const handleReset = () => {
    setIsRunning(false);
    setElapsedTime(0);
    stopSeismicSiren();
  };

  // Preset earthquake scenarios
  const presets = [
    { name: 'Sismo Brecha de Guerrero → CDMX', mag: 7.5, dist: 320, depth: 15 },
    { name: 'Sismo Subducción Valparaíso → Santiago', mag: 8.0, dist: 120, depth: 30 },
    { name: 'Sismo Falla de San Andrés → San Francisco', mag: 6.9, dist: 75, depth: 10 },
    { name: 'Sismo Costa Central → Lima', mag: 7.8, dist: 150, depth: 25 },
    { name: 'Sismo Falla de Boso → Tokio', mag: 7.3, dist: 90, depth: 40 },
  ];

  // SVG dimensions for wave simulator
  const svgWidth = 600;
  const svgHeight = 240;
  const epicX = 80;
  const epicY = 120;
  const targetX = 520;
  const targetY = 120;
  const scale = (targetX - epicX) / distanceKm;

  const currentPRadius = elapsedTime * vp * scale;
  const currentSRadius = elapsedTime * vs * scale;

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden p-5 space-y-6 text-white">
      
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-red-600/20 border border-red-500/40 rounded-xl text-red-400">
            <ShieldAlert className="w-6 h-6 stroke-[2.5]" />
          </div>
          <div>
            <h2 className="text-lg font-black tracking-tight text-white">
              Simulador de Alerta Temprana & Propagación de Ondas P y S
            </h2>
            <p className="text-xs text-slate-400">
              Experimenta el tiempo de oportunidad entre la detección de la Onda P y la llegada de la Onda S destructiva.
            </p>
          </div>
        </div>

        {/* Mute Toggle */}
        <button
          onClick={() => {
            setIsAudioMuted(!isAudioMuted);
            if (!isAudioMuted) stopSeismicSiren();
          }}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold transition-all ${
            isAudioMuted
              ? 'bg-slate-800 text-slate-400 border-slate-700'
              : 'bg-red-600 text-white border-red-500 shadow-md shadow-red-600/30'
          }`}
        >
          {isAudioMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          <span>{isAudioMuted ? 'Audio Silenciado' : 'Audio Alerta Activo'}</span>
        </button>
      </div>

      {/* Preset Scenarios Selector */}
      <div className="space-y-2">
        <label className="text-xs font-bold text-slate-400 uppercase tracking-wider block">
          Escenarios Tectónicos Predefinidos:
        </label>
        <div className="flex flex-wrap gap-2">
          {presets.map((p, idx) => (
            <button
              key={idx}
              onClick={() => {
                setMagnitude(p.mag);
                setDistanceKm(p.dist);
                setDepthKm(p.depth);
                handleReset();
              }}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all ${
                distanceKm === p.dist && magnitude === p.mag
                  ? 'bg-red-600 text-white border-red-500 shadow-md'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              {p.name} (M{p.mag})
            </button>
          ))}
        </div>
      </div>

      {/* Sliders Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 bg-slate-950 p-4 rounded-2xl border border-slate-800 text-xs">
        <div>
          <div className="flex justify-between font-bold mb-1">
            <span className="text-slate-400">Magnitud:</span>
            <span className="text-amber-400 font-extrabold text-sm">M{magnitude.toFixed(1)}</span>
          </div>
          <input
            type="range"
            min="4.0"
            max="9.0"
            step="0.1"
            value={magnitude}
            onChange={(e) => setMagnitude(parseFloat(e.target.value))}
            className="w-full accent-red-500 cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between font-bold mb-1">
            <span className="text-slate-400">Distancia al Epicentro:</span>
            <span className="text-sky-400 font-extrabold text-sm">{distanceKm} km</span>
          </div>
          <input
            type="range"
            min="20"
            max="600"
            step="10"
            value={distanceKm}
            onChange={(e) => setDistanceKm(parseInt(e.target.value))}
            className="w-full accent-sky-500 cursor-pointer"
          />
        </div>

        <div>
          <div className="flex justify-between font-bold mb-1">
            <span className="text-slate-400">Profundidad Hypocentral:</span>
            <span className="text-emerald-400 font-extrabold text-sm">{depthKm} km</span>
          </div>
          <input
            type="range"
            min="5"
            max="150"
            step="5"
            value={depthKm}
            onChange={(e) => setDepthKm(parseInt(e.target.value))}
            className="w-full accent-emerald-500 cursor-pointer"
          />
        </div>
      </div>

      {/* Main Interactive Wave Propagation SVG Visualizer */}
      <div className="relative bg-slate-950 border border-slate-800 rounded-2xl p-4 overflow-hidden">
        
        {/* SVG Diagram */}
        <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto">
          {/* Distance baseline */}
          <line
            x1={epicX}
            y1={epicY}
            x2={targetX}
            y2={targetY}
            stroke="#334155"
            strokeWidth="2"
            strokeDasharray="4 4"
          />

          {/* Expanding P-Wave (Cyan Circle) */}
          <circle
            cx={epicX}
            cy={epicY}
            r={Math.min(500, currentPRadius)}
            fill="none"
            stroke="#38bdf8"
            strokeWidth="2"
            strokeOpacity="0.8"
          />

          {/* Expanding S-Wave (Red Circle) */}
          <circle
            cx={epicX}
            cy={epicY}
            r={Math.min(500, currentSRadius)}
            fill="none"
            stroke="#ef4444"
            strokeWidth="3"
            strokeOpacity="0.9"
            className={sArrived ? 'animate-ping' : ''}
          />

          {/* Epicenter Marker */}
          <g>
            <circle cx={epicX} cy={epicY} r="8" fill="#ef4444" />
            <circle cx={epicX} cy={epicY} r="16" fill="none" stroke="#ef4444" strokeWidth="1.5" className="animate-ping" />
            <text x={epicX - 30} y={epicY + 30} fill="#f87171" fontSize="11" fontWeight="bold">
              💥 EPICENTRO (M{magnitude.toFixed(1)})
            </text>
          </g>

          {/* Target City Marker */}
          <g>
            <circle
              cx={targetX}
              cy={targetY}
              r="8"
              fill={sArrived ? '#ef4444' : pArrived ? '#f59e0b' : '#38bdf8'}
            />
            <text x={targetX - 45} y={targetY + 30} fill="#ffffff" fontSize="11" fontWeight="bold">
              📍 TU UBICACIÓN ({distanceKm}km)
            </text>
          </g>
        </svg>

        {/* Live Simulation Metrics Panel */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-4 pt-4 border-t border-slate-800 text-center text-xs">
          <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
            <span className="text-slate-400 block text-[10px]">TIEMPO TRANSCURRIDO</span>
            <span className="text-lg font-black text-white">{elapsedTime.toFixed(1)} s</span>
          </div>

          <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
            <span className="text-slate-400 block text-[10px]">LLEGADA ONDA P (DETECCIÓN)</span>
            <span className={`text-lg font-black ${pArrived ? 'text-emerald-400' : 'text-slate-400'}`}>
              {pArrived ? '¡DETECTADA!' : `${Math.max(0, Math.ceil(pTravelTime - elapsedTime))} s`}
            </span>
          </div>

          <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
            <span className="text-slate-400 block text-[10px]">TIEMPO DE OPORTUNIDAD (ETA ONDA S)</span>
            <span className={`text-2xl font-black ${sArrived ? 'text-red-500 animate-bounce' : 'text-amber-400'}`}>
              {sArrived ? '¡SACUDIDA!' : `${sEta} s`}
            </span>
          </div>

          <div className="bg-slate-900 p-2.5 rounded-xl border border-slate-800">
            <span className="text-slate-400 block text-[10px]">ESTADO DE LA ALERTA</span>
            <span className={`font-black text-xs ${
              sArrived ? 'text-red-400' : pArrived ? 'text-amber-300' : 'text-slate-400'
            }`}>
              {sArrived ? '⚠️ SACUDIDA ACTIVA' : pArrived ? '🚨 ALERTA TEMPRANA ACTIVA' : '🟢 MONITOREO NORMAL'}
            </span>
          </div>
        </div>

      </div>

      {/* Start / Reset Controls */}
      <div className="flex items-center justify-center gap-3">
        <button
          onClick={handleStart}
          disabled={isRunning}
          className="bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white font-black px-6 py-3 rounded-xl flex items-center gap-2 shadow-lg shadow-red-600/30 transition-all text-sm"
        >
          <Play className="w-5 h-5 fill-white" />
          <span>Iniciar Simulación</span>
        </button>

        <button
          onClick={handleReset}
          className="bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold px-5 py-3 rounded-xl flex items-center gap-2 border border-slate-700 text-sm transition-colors"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Reiniciar</span>
        </button>
      </div>

      {/* Educational Emergency Guide */}
      <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-3 text-xs">
        <h3 className="font-extrabold text-amber-400 flex items-center gap-1.5">
          <Info className="w-4 h-4" />
          <span>¿Por qué funciona la Alerta Temprana?</span>
        </h3>
        <p className="text-slate-300 leading-relaxed">
          Las ondas P (Primarias) viajan casi el doble de rápido (~6 km/s) que las ondas S (Secundarias, ~3.5 km/s) que causan los daños. 
          Al detectar la Onda P cerca del epicentro, el sistema transmite una señal de radio/internet a la velocidad de la luz (300,000 km/s), otorgando entre <strong className="text-amber-300">20 y 80 segundos de anticipación</strong> antes de que llegue la sacudida principal.
        </p>
      </div>

    </div>
  );
};
