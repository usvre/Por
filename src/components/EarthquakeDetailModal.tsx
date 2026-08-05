import React, { useState, useEffect } from 'react';
import { USGSFeature, UserLocation, AIAnalysisResult } from '../types';
import {
  calculateDistanceKm,
  calculateEnergyTNT,
  estimateMMI,
  getMMIDescription,
} from '../utils/seismicUtils';
import {
  X,
  Activity,
  MapPin,
  Clock,
  Layers,
  Zap,
  Bot,
  ShieldAlert,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  RefreshCw,
  Waves
} from 'lucide-react';

interface EarthquakeDetailModalProps {
  feature: USGSFeature | null;
  userLocation: UserLocation;
  onClose: () => void;
  onSimulate: (feature: USGSFeature) => void;
}

export const EarthquakeDetailModal: React.FC<EarthquakeDetailModalProps> = ({
  feature,
  userLocation,
  onClose,
  onSimulate,
}) => {
  const [aiAnalysis, setAiAnalysis] = useState<AIAnalysisResult | null>(null);
  const [isLoadingAi, setIsLoadingAi] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  useEffect(() => {
    if (!feature) {
      setAiAnalysis(null);
      return;
    }

    fetchAiAnalysis();
  }, [feature]);

  if (!feature) return null;

  const mag = feature.properties.mag;
  const place = feature.properties.place;
  const depthKm = feature.geometry.coordinates[2];
  const [lon, lat] = feature.geometry.coordinates;

  const distKm = Math.round(
    calculateDistanceKm(userLocation.latitude, userLocation.longitude, lat, lon)
  );

  const mmi = estimateMMI(mag, distKm, depthKm);
  const mmiDesc = getMMIDescription(mmi);
  const tntData = calculateEnergyTNT(mag);
  const isTsunami = feature.properties.tsunami === 1;

  const fetchAiAnalysis = async () => {
    setIsLoadingAi(true);
    setAiError(null);
    try {
      const response = await fetch('/api/seismic-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'earthquake_analysis',
          eventDetails: {
            magnitude: mag,
            magType: feature.properties.magType,
            place,
            depth: depthKm,
            coordinates: [lon, lat],
            tsunami: isTsunami,
            distanceKm: distKm,
            mmi,
          },
        }),
      });

      const resData = await response.json();
      if (resData.success && resData.data) {
        setAiAnalysis(resData.data);
      } else {
        setAiError(resData.error || 'No se pudo generar el análisis de IA.');
      }
    } catch (err: any) {
      setAiError('Error al comunicarse con el servicio de IA.');
    } finally {
      setIsLoadingAi(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-slate-900 border border-slate-700/80 rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl flex flex-col text-white">
        
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-slate-900 via-slate-850 to-slate-900 p-5 border-b border-slate-800 flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className={`p-3 rounded-2xl border text-center font-black ${
              mag >= 6.5 ? 'bg-red-600 text-white border-red-500' :
              mag >= 5.0 ? 'bg-orange-500 text-white border-orange-400' : 'bg-amber-500 text-slate-950 border-amber-400'
            }`}>
              <span className="text-2xl leading-none">M{mag.toFixed(1)}</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-xs uppercase font-extrabold tracking-wider text-slate-400">
                  Informe Técnico & Riesgo
                </span>
                {isTsunami && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500 text-slate-950 flex items-center gap-1">
                    <Waves className="w-3 h-3" /> Tsunami Alert
                  </span>
                )}
              </div>
              <h2 className="text-lg font-black tracking-tight text-white leading-tight mt-0.5">
                {place}
              </h2>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Scroll Content */}
        <div className="p-6 overflow-y-auto space-y-6 text-sm no-scrollbar">
          
          {/* Quick Technical Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-slate-950 p-4 rounded-2xl border border-slate-800 text-center">
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">DISTANCIA</span>
              <span className="font-extrabold text-amber-300 text-base">{distKm} km</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">PROFUNDIDAD</span>
              <span className="font-extrabold text-slate-200 text-base">{depthKm} km</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">INTENSIDAD MMI</span>
              <span className="font-extrabold text-red-400 text-base">Nivel {mmi}</span>
            </div>
            <div>
              <span className="text-[10px] uppercase font-bold text-slate-500 block">ENERGÍA TNT</span>
              <span className="font-extrabold text-emerald-400 text-xs line-clamp-1">{tntData.displayText}</span>
            </div>
          </div>

          {/* MMI Mercalli Description */}
          <div className="bg-slate-800/60 p-3.5 rounded-xl border border-slate-700/80 flex items-start gap-3">
            <Zap className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <span className="font-bold text-xs text-amber-300 uppercase tracking-wide">
                Estimación Mercalli Modificada (MMI Nivel {mmi})
              </span>
              <p className="text-slate-300 text-xs mt-0.5">{mmiDesc}</p>
            </div>
          </div>

          {/* AI Gemini Analysis Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Bot className="w-5 h-5 text-cyan-400" />
                <h3 className="font-extrabold text-white text-base">Análisis de Inteligencia Artificial (GeoSismo IA)</h3>
              </div>
              <button
                onClick={fetchAiAnalysis}
                disabled={isLoadingAi}
                className="text-xs text-cyan-400 hover:text-cyan-300 flex items-center gap-1 font-semibold"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoadingAi ? 'animate-spin' : ''}`} />
                <span>Re-analizar</span>
              </button>
            </div>

            {isLoadingAi ? (
              <div className="bg-slate-950 border border-slate-800 p-6 rounded-2xl text-center space-y-3">
                <Bot className="w-8 h-8 text-cyan-400 mx-auto animate-bounce" />
                <p className="text-slate-300 font-semibold text-sm">Evaluando parámetros tectónicos con Gemini 3.6 Flash...</p>
                <p className="text-xs text-slate-500">Calculando riesgos de réplicas, tsunamis y directrices de protección civil.</p>
              </div>
            ) : aiError ? (
              <div className="bg-red-950/40 border border-red-500/40 p-4 rounded-2xl text-red-300 text-xs">
                {aiError}
              </div>
            ) : aiAnalysis ? (
              <div className="bg-slate-950 border border-slate-800 p-5 rounded-2xl space-y-4">
                
                {/* Risk Level Badge */}
                <div className="flex items-center justify-between border-b border-slate-800 pb-3">
                  <span className="text-xs text-slate-400 font-medium">Nivel de Riesgo Evaluado:</span>
                  <span className={`px-3 py-1 rounded-full text-xs font-black uppercase ${
                    aiAnalysis.riskLevel === 'EXTREMO' ? 'bg-red-600 text-white animate-pulse' :
                    aiAnalysis.riskLevel === 'ALTO' ? 'bg-orange-500 text-white' :
                    aiAnalysis.riskLevel === 'MODERADO' ? 'bg-amber-500 text-slate-950' : 'bg-emerald-500 text-slate-950'
                  }`}>
                    {aiAnalysis.riskLevel}
                  </span>
                </div>

                {/* Summary */}
                <div>
                  <h4 className="font-bold text-slate-200 text-xs uppercase text-cyan-400">Resumen Tectónico:</h4>
                  <p className="text-slate-300 text-xs mt-1 leading-relaxed">{aiAnalysis.summary}</p>
                </div>

                {/* Immediate Actions */}
                {aiAnalysis.immediateActions?.length > 0 && (
                  <div>
                    <h4 className="font-bold text-slate-200 text-xs uppercase text-amber-400">Acciones Inmediatas:</h4>
                    <ul className="mt-1.5 space-y-1 text-xs">
                      {aiAnalysis.immediateActions.map((act, idx) => (
                        <li key={idx} className="flex items-start gap-2 text-slate-300">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                          <span>{act}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* Aftershock & Tsunami */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 text-xs">
                  <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                    <span className="font-bold text-slate-300 block mb-1">Probabilidad de Réplicas:</span>
                    <p className="text-slate-400">{aiAnalysis.aftershockProbability}</p>
                  </div>
                  <div className="bg-slate-900/80 p-3 rounded-xl border border-slate-800">
                    <span className="font-bold text-slate-300 block mb-1">Evaluación Marítima / Tsunami:</span>
                    <p className="text-slate-400">{aiAnalysis.tsunamiAssessment}</p>
                  </div>
                </div>

              </div>
            ) : null}
          </div>

          {/* Coordinates & USGS Link */}
          <div className="flex flex-wrap items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-800 gap-2">
            <div>
              Coordenadas: Lat {lat.toFixed(4)}°, Lon {lon.toFixed(4)}° | Fecha: {new Date(feature.properties.time).toLocaleString('es-ES')}
            </div>
            <a
              href={feature.properties.url}
              target="_blank"
              rel="noopener noreferrer"
              className="text-red-400 hover:text-red-300 flex items-center gap-1 font-semibold underline"
            >
              <span>Ver en USGS.gov</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-slate-950 border-t border-slate-800 flex items-center justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold text-xs transition-colors"
          >
            Cerrar
          </button>
          <button
            onClick={() => {
              onClose();
              onSimulate(feature);
            }}
            className="px-5 py-2.5 rounded-xl bg-red-600 hover:bg-red-500 text-white font-bold text-xs flex items-center gap-2 shadow-lg shadow-red-600/30 transition-all"
          >
            <ShieldAlert className="w-4 h-4" />
            <span>Simular Alerta Temprana</span>
          </button>
        </div>

      </div>
    </div>
  );
};
