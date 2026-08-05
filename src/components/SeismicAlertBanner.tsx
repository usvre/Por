import React, { useEffect, useState } from 'react';
import { ShieldAlert, Volume2, VolumeX, X, AlertTriangle, Radio } from 'lucide-react';
import { USGSFeature, UserLocation, WaveArrivalData } from '../types';
import { calculateWaveArrival, playSeismicSiren, stopSeismicSiren } from '../utils/seismicUtils';

interface SeismicAlertBannerProps {
  alertFeature: USGSFeature | null;
  userLocation: UserLocation;
  onDismiss: () => void;
  isSimulation?: boolean;
}

export const SeismicAlertBanner: React.FC<SeismicAlertBannerProps> = ({
  alertFeature,
  userLocation,
  onDismiss,
  isSimulation = false,
}) => {
  const [waveData, setWaveData] = useState<WaveArrivalData | null>(null);
  const [isMuted, setIsMuted] = useState(false);

  useEffect(() => {
    if (!alertFeature) return;

    // Trigger siren sound once on trigger unless muted
    if (!isMuted) {
      playSeismicSiren(8);
    }

    const interval = setInterval(() => {
      const data = calculateWaveArrival(alertFeature, userLocation);
      setWaveData(data);
    }, 500);

    return () => {
      clearInterval(interval);
      stopSeismicSiren();
    };
  }, [alertFeature, userLocation]);

  if (!alertFeature || !waveData) return null;

  const toggleMute = () => {
    if (isMuted) {
      playSeismicSiren(6);
      setIsMuted(false);
    } else {
      stopSeismicSiren();
      setIsMuted(true);
    }
  };

  const mag = alertFeature.properties.mag;
  const place = alertFeature.properties.place;

  return (
    <div className="bg-gradient-to-r from-red-950 via-red-900 to-amber-950 border-b-2 border-red-500 text-white p-4 shadow-2xl relative animate-pulse-subtle">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
        
        {/* Left: Alert Icon & Big Magnitude Badge */}
        <div className="flex items-center gap-4">
          <div className="p-3 bg-red-600 rounded-2xl shadow-lg shadow-red-600/50 text-white flex items-center justify-center animate-bounce">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-wider bg-red-500 text-white animate-pulse">
                {isSimulation ? 'SIMULACIÓN DE ALERTA SÍSMICA' : '¡ALERTA SÍSMICA EN TIEMPO REAL!'}
              </span>
              {alertFeature.properties.tsunami === 1 && (
                <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-cyan-500 text-slate-950">
                  🌊 ALERTA TSUNAMI
                </span>
              )}
            </div>
            <h2 className="text-xl md:text-2xl font-black tracking-tight mt-1">
              MAGNITUD {mag.toFixed(1)} <span className="text-amber-300 font-semibold text-lg">— {place}</span>
            </h2>
            <p className="text-xs text-red-200 mt-0.5 font-medium">
              A {Math.round(waveData.distanceKm)} km de tu ubicación ({userLocation.name}).
            </p>
          </div>
        </div>

        {/* Center: ETA & Wave arrival countdown */}
        <div className="bg-black/40 border border-red-500/40 rounded-xl p-3 flex items-center gap-4 text-center min-w-[280px]">
          <div>
            <p className="text-[10px] uppercase font-extrabold tracking-wider text-red-300">
              LLEGADA ONDA S (SACUDIDA)
            </p>
            <div className="text-3xl font-black tracking-tight text-amber-400">
              {waveData.sWaveArrived ? (
                <span className="text-red-400 font-black animate-ping">¡SACUDIDA ACTIVA!</span>
              ) : (
                `${waveData.sWaveEtaSeconds} s`
              )}
            </div>
          </div>
          <div className="h-10 w-px bg-red-800/60" />
          <div className="text-left text-xs space-y-1">
            <div className="flex items-center gap-1.5">
              <span className={`w-2.5 h-2.5 rounded-full ${waveData.pWavePassed ? 'bg-emerald-400' : 'bg-slate-500'}`} />
              <span className="text-slate-300">Onda P (Inaudible):</span>
              <span className="font-bold text-white">{waveData.pWavePassed ? 'Detectada' : 'En camino'}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <span className={`w-2.5 h-2.5 rounded-full ${waveData.sWaveArrived ? 'bg-red-500 animate-ping' : 'bg-amber-400'}`} />
              <span className="text-slate-300">Intensidad MMI:</span>
              <span className="font-bold text-amber-300">Nivel {waveData.mmiEstimate}</span>
            </div>
          </div>
        </div>

        {/* Right: Actions (Mute & Dismiss) */}
        <div className="flex items-center gap-2">
          <button
            onClick={toggleMute}
            className={`p-2.5 rounded-xl border font-bold text-xs flex items-center gap-1.5 transition-all ${
              isMuted
                ? 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
                : 'bg-red-600 text-white border-red-400 hover:bg-red-500 shadow-md'
            }`}
          >
            {isMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            <span>{isMuted ? 'Silenciado' : 'Silenciar'}</span>
          </button>

          <button
            onClick={() => {
              stopSeismicSiren();
              onDismiss();
            }}
            className="p-2.5 rounded-xl bg-slate-900/80 hover:bg-slate-900 text-slate-300 hover:text-white border border-slate-700 transition-colors"
            title="Cerrar alerta"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

      </div>
    </div>
  );
};
