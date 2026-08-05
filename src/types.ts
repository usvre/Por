export interface USGSFeature {
  id: string;
  type: string;
  properties: {
    mag: number;
    place: string;
    time: number;
    updated: number;
    tz?: number;
    url: string;
    detail: string;
    felt?: number;
    cdi?: number;
    mmi?: number;
    alert?: string | null;
    status: string;
    tsunami: number;
    sig: number;
    net: string;
    code: string;
    ids: string;
    sources: string;
    types: string;
    nst?: number;
    dmin?: number;
    rms?: number;
    gap?: number;
    magType: string;
    type: string;
    title: string;
  };
  geometry: {
    type: string;
    coordinates: [number, number, number]; // [longitude, latitude, depth_km]
  };
}

export interface USGSGeoJSON {
  type: string;
  metadata: {
    generated: number;
    url: string;
    title: string;
    status: number;
    api: string;
    count: number;
  };
  features: USGSFeature[];
  bbox?: number[];
}

export interface UserLocation {
  name: string;
  latitude: number;
  longitude: number;
  isCustom?: boolean;
}

export interface WaveArrivalData {
  distanceKm: number;
  pWaveTravelSeconds: number;
  sWaveTravelSeconds: number;
  sWaveEtaSeconds: number; // Seconds remaining until S-wave arrives at user
  pWavePassed: boolean;
  sWaveArrived: boolean;
  mmiEstimate: number; // Modified Mercalli Intensity
  shakingDescription: string;
}

export interface AIAnalysisResult {
  riskLevel: 'BAJO' | 'MODERADO' | 'ALTO' | 'EXTREMO';
  summary: string;
  aftershockProbability: string;
  immediateActions: string[];
  tsunamiAssessment: string;
  structuralAdvice: string;
}

export interface AISafetyAdviceResult {
  before: string[];
  during: string[];
  after: string[];
  emergencyKitItems: string[];
}

export interface AIQueryResult {
  answer: string;
  keyTakeaways: string[];
  safetyTip: string;
}

export interface EmergencyContact {
  id: string;
  name: string;
  phone: string;
  relation: string;
}

export interface ChecklistItem {
  id: string;
  label: string;
  category: 'agua_alimentos' | 'primeros_auxilios' | 'documentos' | 'herramientas' | 'higiene';
  completed: boolean;
  notes?: string;
}
