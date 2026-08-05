import React, { useState } from 'react';
import { USGSFeature, UserLocation } from '../types';
import { calculateDistanceKm, calculateEnergyTNT, estimateMMI } from '../utils/seismicUtils';
import {
  Activity,
  Search,
  Filter,
  ArrowUpDown,
  ShieldAlert,
  Bot,
  Info,
  ExternalLink,
  MapPin,
  Clock,
  Layers,
  Waves
} from 'lucide-react';

interface EarthquakeListProps {
  features: USGSFeature[];
  userLocation: UserLocation;
  selectedPeriod: string;
  setSelectedPeriod: (period: string) => void;
  onSelectFeature: (feature: USGSFeature) => void;
  onSimulateFeature: (feature: USGSFeature) => void;
  onAnalyzeWithAi: (feature: USGSFeature) => void;
}

export const EarthquakeList: React.FC<EarthquakeListProps> = ({
  features,
  userLocation,
  selectedPeriod,
  setSelectedPeriod,
  onSelectFeature,
  onSimulateFeature,
  onAnalyzeWithAi,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [minMagFilter, setMinMagFilter] = useState<number>(0);
  const [sortBy, setSortBy] = useState<'time' | 'mag' | 'distance'>('time');
  const [onlyTsunami, setOnlyTsunami] = useState(false);

  // Filter features
  let processedFeatures = features.filter((f) => {
    if (f.properties.mag < minMagFilter) return false;
    if (onlyTsunami && f.properties.tsunami !== 1) return false;
    if (
      searchTerm.trim() &&
      !f.properties.place.toLowerCase().includes(searchTerm.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  // Sort features
  processedFeatures.sort((a, b) => {
    if (sortBy === 'mag') return b.properties.mag - a.properties.mag;
    if (sortBy === 'distance') {
      const distA = calculateDistanceKm(
        userLocation.latitude,
        userLocation.longitude,
        a.geometry.coordinates[1],
        a.geometry.coordinates[0]
      );
      const distB = calculateDistanceKm(
        userLocation.latitude,
        userLocation.longitude,
        b.geometry.coordinates[1],
        b.geometry.coordinates[0]
      );
      return distA - distB;
    }
    // Default time (newest first)
    return b.properties.time - a.properties.time;
  });

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden flex flex-col">
      
      {/* Header & Controls Bar */}
      <div className="p-4 sm:p-5 border-b border-slate-800 space-y-4">
        
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Activity className="w-5 h-5 text-red-500" />
            <h2 className="text-base font-extrabold text-white tracking-tight">
              Feed de Registro Sísmico USGS
            </h2>
            <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-800 text-slate-300 border border-slate-700">
              {processedFeatures.length} Sismos
            </span>
          </div>

          {/* Feed Period Tabs */}
          <div className="flex items-center bg-slate-950 p-1 rounded-xl border border-slate-800 text-xs overflow-x-auto no-scrollbar">
            {[
              { id: 'all_hour', label: '1 Hora' },
              { id: 'all_day', label: '24 Horas' },
              { id: '4.5_day', label: 'Mag 4.5+' },
              { id: 'all_week', label: '7 Días' },
            ].map((p) => (
              <button
                key={p.id}
                onClick={() => setSelectedPeriod(p.id)}
                className={`px-3 py-1.5 rounded-lg font-semibold whitespace-nowrap transition-all ${
                  selectedPeriod === p.id
                    ? 'bg-red-600 text-white shadow-md'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        {/* Search & Filters Row */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              placeholder="Buscar por ciudad o país (ej. México, Chile...)"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl pl-9 pr-3 py-2 text-white placeholder-slate-500 focus:outline-none focus:border-red-500 transition-colors"
            />
          </div>

          {/* Min Mag Filter */}
          <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
            <Filter className="w-4 h-4 text-amber-400 shrink-0" />
            <span className="text-slate-400 font-medium whitespace-nowrap">Mag Mínima:</span>
            <select
              value={minMagFilter}
              onChange={(e) => setMinMagFilter(parseFloat(e.target.value))}
              className="bg-transparent text-white font-bold focus:outline-none cursor-pointer w-full"
            >
              <option value="0" className="bg-slate-900">Todos (M0+)</option>
              <option value="2.5" className="bg-slate-900">M2.5+ Leves</option>
              <option value="4.5" className="bg-slate-900">M4.5+ Moderados</option>
              <option value="6.0" className="bg-slate-900">M6.0+ Fuertes</option>
            </select>
          </div>

          {/* Sort By */}
          <div className="flex items-center gap-2 bg-slate-950 px-3 py-1.5 rounded-xl border border-slate-800">
            <ArrowUpDown className="w-4 h-4 text-sky-400 shrink-0" />
            <span className="text-slate-400 font-medium whitespace-nowrap">Ordenar por:</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="bg-transparent text-white font-bold focus:outline-none cursor-pointer w-full"
            >
              <option value="time" className="bg-slate-900">Más recientes</option>
              <option value="mag" className="bg-slate-900">Mayor Magnitud</option>
              <option value="distance" className="bg-slate-900">Más Cercanos</option>
            </select>
          </div>

          {/* Tsunami Only Filter */}
          <button
            onClick={() => setOnlyTsunami(!onlyTsunami)}
            className={`flex items-center justify-center gap-2 px-3 py-2 rounded-xl font-bold border transition-colors ${
              onlyTsunami
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                : 'bg-slate-950 text-slate-400 border-slate-800 hover:text-white'
            }`}
          >
            <Waves className="w-4 h-4 text-cyan-400" />
            <span>Solo Alerta Tsunami</span>
          </button>

        </div>

      </div>

      {/* List Feed Cards */}
      <div className="p-4 sm:p-5 space-y-3 max-h-[600px] overflow-y-auto no-scrollbar">
        {processedFeatures.length === 0 ? (
          <div className="py-12 text-center text-slate-400 space-y-2">
            <Activity className="w-10 h-10 mx-auto text-slate-600 stroke-[1.5]" />
            <p className="font-semibold text-sm">No se encontraron registros sísmicos con los filtros seleccionados.</p>
            <p className="text-xs text-slate-500">Intenta reducir la magnitud mínima o cambiar la búsqueda.</p>
          </div>
        ) : (
          processedFeatures.map((f) => {
            const mag = f.properties.mag;
            const place = f.properties.place;
            const timeAgoMins = Math.round((Date.now() - f.properties.time) / 60000);
            const depthKm = f.geometry.coordinates[2];
            const distKm = Math.round(
              calculateDistanceKm(
                userLocation.latitude,
                userLocation.longitude,
                f.geometry.coordinates[1],
                f.geometry.coordinates[0]
              )
            );
            const mmi = estimateMMI(mag, distKm, depthKm);
            const isTsunami = f.properties.tsunami === 1;

            let magBg = 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40';
            if (mag >= 6.5) magBg = 'bg-red-600/30 text-red-400 border-red-500/60 animate-pulse';
            else if (mag >= 5.0) magBg = 'bg-orange-500/20 text-orange-400 border-orange-500/50';
            else if (mag >= 3.5) magBg = 'bg-amber-500/20 text-amber-300 border-amber-500/40';

            return (
              <div
                key={f.id}
                className="bg-slate-950/80 hover:bg-slate-800/60 border border-slate-800/80 hover:border-slate-700 rounded-2xl p-4 transition-all duration-150 flex flex-col md:flex-row md:items-center justify-between gap-4 group"
              >
                {/* Left: Magnitude & Place info */}
                <div className="flex items-start gap-3.5">
                  <div className={`p-3 rounded-2xl border text-center shrink-0 min-w-[64px] ${magBg}`}>
                    <span className="block text-xl font-black leading-tight">M{mag.toFixed(1)}</span>
                    <span className="block text-[10px] uppercase font-semibold tracking-wider opacity-80">
                      {f.properties.magType || 'Richter'}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-extrabold text-white text-sm sm:text-base group-hover:text-red-400 transition-colors">
                        {place}
                      </h3>
                      {isTsunami && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/20 text-cyan-300 border border-cyan-500/40 flex items-center gap-1">
                          🌊 Tsunami Warning
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400 font-medium">
                      <span className="flex items-center gap-1 text-slate-300">
                        <Clock className="w-3.5 h-3.5 text-slate-500" />
                        Hace {timeAgoMins < 60 ? `${timeAgoMins} min` : `${Math.round(timeAgoMins / 60)} hrs`}
                      </span>
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-amber-400" />
                        <strong className="text-amber-300">{distKm} km</strong> de tu ubicación
                      </span>
                      <span className="flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5 text-slate-500" />
                        Prof. {depthKm} km
                      </span>
                      <span className="text-slate-400">
                        Intensidad MMI ~{mmi}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Right: Actions */}
                <div className="flex items-center gap-2 shrink-0 border-t md:border-t-0 pt-3 md:pt-0 border-slate-800/80">
                  <button
                    onClick={() => onSelectFeature(f)}
                    className="flex-1 md:flex-initial bg-slate-800 hover:bg-slate-700 border border-slate-700 px-3 py-2 rounded-xl text-xs font-semibold text-slate-200 flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Info className="w-3.5 h-3.5" />
                    <span>Ficha Técnica</span>
                  </button>

                  <button
                    onClick={() => onAnalyzeWithAi(f)}
                    className="flex-1 md:flex-initial bg-cyan-600/20 hover:bg-cyan-600 text-cyan-300 hover:text-white border border-cyan-500/30 px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Bot className="w-3.5 h-3.5" />
                    <span>IA Riesgo</span>
                  </button>

                  <button
                    onClick={() => onSimulateFeature(f)}
                    className="flex-1 md:flex-initial bg-red-600/20 hover:bg-red-600 text-red-300 hover:text-white border border-red-500/30 px-3 py-2 rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors"
                    title="Simular llegada de onda P y S"
                  >
                    <ShieldAlert className="w-3.5 h-3.5" />
                    <span>Simular Siren</span>
                  </button>
                </div>

              </div>
            );
          })
        )}
      </div>

    </div>
  );
};
