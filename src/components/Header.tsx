import React, { useState } from 'react';
import {
  Activity,
  MapPin,
  Volume2,
  VolumeX,
  RefreshCw,
  Bell,
  ShieldAlert,
  Compass,
  BarChart3,
  Bot,
  Package,
  Radio,
  Sliders
} from 'lucide-react';
import { UserLocation } from '../types';
import { PRESET_LOCATIONS, playSeismicSiren, stopSeismicSiren } from '../utils/seismicUtils';

interface HeaderProps {
  activeTab: 'map' | 'list' | 'simulator' | 'analytics' | 'ai' | 'checklist';
  setActiveTab: (tab: 'map' | 'list' | 'simulator' | 'analytics' | 'ai' | 'checklist') => void;
  userLocation: UserLocation;
  setUserLocation: (loc: UserLocation) => void;
  isAutoRefresh: boolean;
  setIsAutoRefresh: (val: boolean) => void;
  lastUpdatedTime: Date | null;
  onManualRefresh: () => void;
  isRefreshing: boolean;
  activeAlertCount: number;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  userLocation,
  setUserLocation,
  isAutoRefresh,
  setIsAutoRefresh,
  lastUpdatedTime,
  onManualRefresh,
  isRefreshing,
  activeAlertCount
}) => {
  const [isPlayingSiren, setIsPlayingSiren] = useState(false);
  const [isGettingLocation, setIsGettingLocation] = useState(false);

  const handleTestSiren = () => {
    if (isPlayingSiren) {
      stopSeismicSiren();
      setIsPlayingSiren(false);
    } else {
      setIsPlayingSiren(true);
      playSeismicSiren(5);
      setTimeout(() => {
        setIsPlayingSiren(false);
      }, 5000);
    }
  };

  const handleUseGeolocation = () => {
    if (!navigator.geolocation) {
      alert('La geolocalización no está soportada en tu navegador.');
      return;
    }
    setIsGettingLocation(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setIsGettingLocation(false);
        setUserLocation({
          name: `Mi Ubicación GPS (${pos.coords.latitude.toFixed(2)}°, ${pos.coords.longitude.toFixed(2)}°)`,
          latitude: pos.coords.latitude,
          longitude: pos.coords.longitude,
          isCustom: true,
        });
      },
      (err) => {
        setIsGettingLocation(false);
        alert('No se pudo obtener la ubicación GPS. Selecciona una ciudad manualmente.');
      },
      { timeout: 10000 }
    );
  };

  return (
    <header className="bg-slate-900 border-b border-slate-800 text-slate-100 sticky top-0 z-40 shadow-xl">
      {/* Top Banner Bar */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          
          {/* Logo & Title */}
          <div className="flex items-center gap-3">
            <div className="p-2.5 bg-red-600/20 border border-red-500/40 rounded-xl text-red-500 shadow-inner flex items-center justify-center animate-pulse">
              <Activity className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-xl font-extrabold tracking-tight text-white font-sans">
                  ALERTA SÍSMICA <span className="text-red-500 font-black">AVANZADA</span>
                </h1>
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/30">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                  USGS Real-time API
                </span>
              </div>
              <p className="text-xs text-slate-400 font-medium">
                Monitoreo Global & Sistema de Alerta Temprana de Ondas P y S
              </p>
            </div>
          </div>

          {/* Location & Controls */}
          <div className="flex flex-wrap items-center gap-2 text-xs">
            
            {/* Location Selector */}
            <div className="flex items-center gap-1.5 bg-slate-800/80 border border-slate-700/80 rounded-lg px-2.5 py-1.5 text-slate-200">
              <MapPin className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <select
                className="bg-transparent text-slate-100 font-medium text-xs focus:outline-none cursor-pointer pr-1"
                value={userLocation.name}
                onChange={(e) => {
                  const loc = PRESET_LOCATIONS.find((p) => p.name === e.target.value);
                  if (loc) setUserLocation(loc);
                }}
              >
                {userLocation.isCustom && (
                  <option value={userLocation.name} className="bg-slate-900 text-white">
                    📍 {userLocation.name}
                  </option>
                )}
                {PRESET_LOCATIONS.map((loc) => (
                  <option key={loc.name} value={loc.name} className="bg-slate-900 text-white">
                    {loc.name}
                  </option>
                ))}
              </select>
              <button
                onClick={handleUseGeolocation}
                disabled={isGettingLocation}
                title="Obtener mi ubicación GPS actual"
                className="p-1 hover:bg-slate-700 rounded text-slate-300 hover:text-white transition-colors"
              >
                <Compass className={`w-3.5 h-3.5 ${isGettingLocation ? 'animate-spin text-amber-400' : ''}`} />
              </button>
            </div>

            {/* Test Siren Button */}
            <button
              onClick={handleTestSiren}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-medium transition-all ${
                isPlayingSiren
                  ? 'bg-red-600 text-white animate-bounce shadow-lg shadow-red-600/50'
                  : 'bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700'
              }`}
            >
              {isPlayingSiren ? (
                <>
                  <VolumeX className="w-3.5 h-3.5" />
                  <span>Detener Sirena</span>
                </>
              ) : (
                <>
                  <Volume2 className="w-3.5 h-3.5 text-red-400" />
                  <span>Probar Sirena</span>
                </>
              )}
            </button>

            {/* Refresh Controls */}
            <div className="flex items-center gap-1 bg-slate-800/80 border border-slate-700/80 rounded-lg p-0.5">
              <button
                onClick={onManualRefresh}
                disabled={isRefreshing}
                className="p-1.5 hover:bg-slate-700 rounded text-slate-300 hover:text-white transition-colors"
                title="Actualizar datos de USGS"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-red-400' : ''}`} />
              </button>
              <button
                onClick={() => setIsAutoRefresh(!isAutoRefresh)}
                className={`flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors ${
                  isAutoRefresh
                    ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
                title="Auto-refresco cada 30 segundos"
              >
                <Radio className={`w-3 h-3 ${isAutoRefresh ? 'animate-pulse text-emerald-400' : ''}`} />
                <span>Auto 30s</span>
              </button>
            </div>

          </div>

        </div>

        {/* Tab Navigation */}
        <nav className="flex items-center gap-1 mt-3 overflow-x-auto pt-2 border-t border-slate-800/80 no-scrollbar">
          <button
            onClick={() => setActiveTab('map')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === 'map'
                ? 'bg-red-600 text-white shadow-md shadow-red-600/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Compass className="w-4 h-4" />
            <span>Mapa Interactivo</span>
          </button>

          <button
            onClick={() => setActiveTab('list')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === 'list'
                ? 'bg-red-600 text-white shadow-md shadow-red-600/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Activity className="w-4 h-4" />
            <span>Registro en Vivo</span>
          </button>

          <button
            onClick={() => setActiveTab('simulator')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all relative ${
              activeTab === 'simulator'
                ? 'bg-red-600 text-white shadow-md shadow-red-600/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <ShieldAlert className="w-4 h-4 text-amber-400" />
            <span>Simulador Ondas P/S</span>
            {activeAlertCount > 0 && (
              <span className="w-2 h-2 rounded-full bg-red-500 animate-ping absolute top-1 right-1" />
            )}
          </button>

          <button
            onClick={() => setActiveTab('analytics')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === 'analytics'
                ? 'bg-red-600 text-white shadow-md shadow-red-600/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <BarChart3 className="w-4 h-4" />
            <span>Estadísticas & Tendencias</span>
          </button>

          <button
            onClick={() => setActiveTab('ai')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === 'ai'
                ? 'bg-red-600 text-white shadow-md shadow-red-600/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Bot className="w-4 h-4 text-cyan-400" />
            <span>Asistente IA GeoSismo</span>
          </button>

          <button
            onClick={() => setActiveTab('checklist')}
            className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap transition-all ${
              activeTab === 'checklist'
                ? 'bg-red-600 text-white shadow-md shadow-red-600/30'
                : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
            }`}
          >
            <Package className="w-4 h-4" />
            <span>Mochila 72h & Contactos</span>
          </button>
        </nav>

      </div>
    </header>
  );
};
