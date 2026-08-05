import React, { useState, useEffect, useCallback } from 'react';
import {
  USGSFeature,
  USGSGeoJSON,
  UserLocation,
} from './types';
import { PRESET_LOCATIONS, playPulseBeep } from './utils/seismicUtils';
import { Header } from './components/Header';
import { SeismicAlertBanner } from './components/SeismicAlertBanner';
import { InteractiveSeismicMap } from './components/InteractiveSeismicMap';
import { EarthquakeList } from './components/EarthquakeList';
import { EarthquakeDetailModal } from './components/EarthquakeDetailModal';
import { EarlyWarningSimulator } from './components/EarlyWarningSimulator';
import { AnalyticsView } from './components/AnalyticsView';
import { AiAdvisorView } from './components/AiAdvisorView';
import { EmergencyKitChecklist } from './components/EmergencyKitChecklist';

export default function App() {
  const [activeTab, setActiveTab] = useState<'map' | 'list' | 'simulator' | 'analytics' | 'ai' | 'checklist'>('map');
  const [userLocation, setUserLocation] = useState<UserLocation>(PRESET_LOCATIONS[0]);
  const [selectedPeriod, setSelectedPeriod] = useState<string>('all_day');
  
  const [features, setFeatures] = useState<USGSFeature[]>([]);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isAutoRefresh, setIsAutoRefresh] = useState<boolean>(true);
  const [lastUpdatedTime, setLastUpdatedTime] = useState<Date | null>(null);

  const [activeAlertFeature, setActiveAlertFeature] = useState<USGSFeature | null>(null);
  const [selectedDetailFeature, setSelectedDetailFeature] = useState<USGSFeature | null>(null);
  const [simulatorFeature, setSimulatorFeature] = useState<USGSFeature | null>(null);

  // Fetch USGS feed data
  const fetchSeismicData = useCallback(async () => {
    setIsRefreshing(true);
    try {
      // Try local server proxy endpoint first, fallback to direct USGS URL
      let data: USGSGeoJSON | null = null;
      try {
        const res = await fetch(`/api/usgs-feed?period=${selectedPeriod}`);
        if (res.ok) data = await res.json();
      } catch (err) {
        // Direct USGS fallback
        const resDirect = await fetch(`https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/${selectedPeriod}.geojson`);
        if (resDirect.ok) data = await resDirect.json();
      }

      if (data && data.features) {
        setFeatures(data.features);
        setLastUpdatedTime(new Date());

        // Check if there's any recent high magnitude event (M6.0+ within last 30 mins)
        const recentMajor = data.features.find(
          (f) => f.properties.mag >= 6.0 && Date.now() - f.properties.time < 30 * 60 * 1000
        );

        if (recentMajor && (!activeAlertFeature || activeAlertFeature.id !== recentMajor.id)) {
          setActiveAlertFeature(recentMajor);
          playPulseBeep();
        }
      }
    } catch (error) {
      console.error('Error cargando datos sísmicos:', error);
    } finally {
      setIsRefreshing(false);
    }
  }, [selectedPeriod, activeAlertFeature]);

  useEffect(() => {
    fetchSeismicData();
  }, [fetchSeismicData]);

  // Auto Refresh Polling
  useEffect(() => {
    if (!isAutoRefresh) return;
    const interval = setInterval(() => {
      fetchSeismicData();
    }, 30000); // 30 seconds

    return () => clearInterval(interval);
  }, [isAutoRefresh, fetchSeismicData]);

  const handleSimulateFeature = (feature: USGSFeature) => {
    setActiveAlertFeature(feature);
    setSimulatorFeature(feature);
    setActiveTab('simulator');
  };

  const handleAnalyzeWithAi = (feature: USGSFeature) => {
    setSelectedDetailFeature(feature);
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col font-sans selection:bg-red-500 selection:text-white">
      
      {/* Header Bar */}
      <Header
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        userLocation={userLocation}
        setUserLocation={setUserLocation}
        isAutoRefresh={isAutoRefresh}
        setIsAutoRefresh={setIsAutoRefresh}
        lastUpdatedTime={lastUpdatedTime}
        onManualRefresh={fetchSeismicData}
        isRefreshing={isRefreshing}
        activeAlertCount={activeAlertFeature ? 1 : 0}
      />

      {/* Critical Early Warning Banner (If Active) */}
      <SeismicAlertBanner
        alertFeature={activeAlertFeature}
        userLocation={userLocation}
        onDismiss={() => setActiveAlertFeature(null)}
        isSimulation={false}
      />

      {/* Main Container */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        
        {/* Tab 1: Interactive Map */}
        {activeTab === 'map' && (
          <InteractiveSeismicMap
            features={features}
            userLocation={userLocation}
            onSelectFeature={(f) => setSelectedDetailFeature(f)}
            onSimulateFeature={handleSimulateFeature}
            onAnalyzeWithAi={handleAnalyzeWithAi}
          />
        )}

        {/* Tab 2: Live Feed */}
        {activeTab === 'list' && (
          <EarthquakeList
            features={features}
            userLocation={userLocation}
            selectedPeriod={selectedPeriod}
            setSelectedPeriod={setSelectedPeriod}
            onSelectFeature={(f) => setSelectedDetailFeature(f)}
            onSimulateFeature={handleSimulateFeature}
            onAnalyzeWithAi={handleAnalyzeWithAi}
          />
        )}

        {/* Tab 3: Early Warning Wave Simulator */}
        {activeTab === 'simulator' && (
          <EarlyWarningSimulator
            userLocation={userLocation}
            preselectedFeature={simulatorFeature}
          />
        )}

        {/* Tab 4: Analytics */}
        {activeTab === 'analytics' && (
          <AnalyticsView features={features} />
        )}

        {/* Tab 5: AI Gemini Advisor */}
        {activeTab === 'ai' && (
          <AiAdvisorView />
        )}

        {/* Tab 6: 72h Survival Kit Checklist */}
        {activeTab === 'checklist' && (
          <EmergencyKitChecklist />
        )}

      </main>

      {/* Technical Detail Modal */}
      {selectedDetailFeature && (
        <EarthquakeDetailModal
          feature={selectedDetailFeature}
          userLocation={userLocation}
          onClose={() => setSelectedDetailFeature(null)}
          onSimulate={handleSimulateFeature}
        />
      )}

      {/* Footer */}
      <footer className="bg-slate-900 border-t border-slate-800 text-slate-400 text-xs py-4 px-4 text-center">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>© {new Date().getFullYear()} Alerta Sísmica Avanzada — Monitoreo sísmico global en tiempo real.</p>
          <div className="flex items-center gap-3">
            <span>Fuente de datos: <strong>USGS (U.S. Geological Survey)</strong></span>
            <span>|</span>
            <span>Asistente IA: <strong>Gemini 3.6 Flash</strong></span>
          </div>
        </div>
      </footer>

    </div>
  );
}
