import { USGSFeature, WaveArrivalData, UserLocation } from '../types';

/**
 * Calculates Haversine distance between two lat/lon coordinates in kilometers.
 */
export function calculateDistanceKm(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Earth's radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

/**
 * Calculates P-Wave and S-Wave arrival parameters.
 * Average crustal P-wave velocity Vp ≈ 6.0 km/s
 * Average crustal S-wave velocity Vs ≈ 3.5 km/s
 */
export function calculateWaveArrival(
  feature: USGSFeature,
  userLoc: UserLocation
): WaveArrivalData {
  const [epicenterLon, epicenterLat, depthKm] = feature.geometry.coordinates;
  const surfaceDistanceKm = calculateDistanceKm(
    userLoc.latitude,
    userLoc.longitude,
    epicenterLat,
    epicenterLon
  );

  // Hypocentral distance (accounting for depth)
  const hypocenterDistanceKm = Math.sqrt(
    surfaceDistanceKm * surfaceDistanceKm + depthKm * depthKm
  );

  const vp = 6.0; // km/s
  const vs = 3.5; // km/s

  const pWaveTravelSeconds = hypocenterDistanceKm / vp;
  const sWaveTravelSeconds = hypocenterDistanceKm / vs;

  const eventTimestampMs = feature.properties.time;
  const nowMs = Date.now();
  const elapsedSeconds = (nowMs - eventTimestampMs) / 1000;

  const pWavePassed = elapsedSeconds >= pWaveTravelSeconds;
  const sWaveArrived = elapsedSeconds >= sWaveTravelSeconds;
  const sWaveEtaSeconds = Math.max(0, Math.round(sWaveTravelSeconds - elapsedSeconds));

  const mmi = estimateMMI(feature.properties.mag, hypocenterDistanceKm, depthKm);
  const shakingDescription = getMMIDescription(mmi);

  return {
    distanceKm: surfaceDistanceKm,
    pWaveTravelSeconds: Math.round(pWaveTravelSeconds),
    sWaveTravelSeconds: Math.round(sWaveTravelSeconds),
    sWaveEtaSeconds,
    pWavePassed,
    sWaveArrived,
    mmiEstimate: mmi,
    shakingDescription,
  };
}

/**
 * Estimates Modified Mercalli Intensity (MMI) from magnitude, distance, and depth.
 */
export function estimateMMI(mag: number, distanceKm: number, depthKm: number): number {
  // Empirical approximation: MMI = 1.5 * M - 1.8 * log10(R) + 1.2
  const R = Math.max(10, Math.sqrt(distanceKm * distanceKm + depthKm * depthKm));
  let mmi = 1.5 * mag - 1.8 * Math.log10(R) + 1.5;
  mmi = Math.max(1, Math.min(12, Math.round(mmi * 10) / 10));
  return mmi;
}

export function getMMIDescription(mmi: number): string {
  if (mmi < 2) return 'Imperceptible (Solo instrumental)';
  if (mmi < 3) return 'Muy débil (Sentido por pocas personas en reposo)';
  if (mmi < 4) return 'Líquido o lámparas oscilan levemente';
  if (mmi < 5) return 'Moderado (Sentido por la mayoría, objetos se mueven)';
  if (mmi < 6) return 'Fuerte (Sentido por todos, platos/cuadros se caen)';
  if (mmi < 7) return 'Bastante fuerte (Daños leves en estructuras débiles)';
  if (mmi < 8) return 'Muy fuerte (Daño considerable en edificios comunes)';
  if (mmi < 9) return 'Destructivo (Pánico general, grietas en suelos)';
  if (mmi < 10) return 'Desastroso (Estructuras de madera/mampostería destruidas)';
  return 'Catastrófico (Destrucción total, grandes fallas)';
}

/**
 * Converts Richter magnitude to TNT energy equivalent.
 * Log10(E) = 4.8 + 1.5 * M (Joule)
 * 1 ton TNT = 4.184 x 10^9 Joules
 */
export function calculateEnergyTNT(mag: number): {
  joules: number;
  tonsTNT: number;
  displayText: string;
} {
  const logE = 4.8 + 1.5 * mag;
  const joules = Math.pow(10, logE);
  const tonsTNT = joules / 4.184e9;

  let displayText = '';
  if (tonsTNT < 1) {
    displayText = `${(tonsTNT * 1000).toFixed(1)} kg de TNT`;
  } else if (tonsTNT < 1000) {
    displayText = `${tonsTNT.toFixed(1)} toneladas de TNT`;
  } else if (tonsTNT < 1000000) {
    displayText = `${(tonsTNT / 1000).toFixed(1)} kilotones de TNT`;
  } else {
    displayText = `${(tonsTNT / 1000000).toFixed(2)} megatones de TNT`;
  }

  return { joules, tonsTNT, displayText };
}

/**
 * Web Audio Siren & Alert Tone Synthesizer.
 */
let audioCtx: AudioContext | null = null;
let currentOscillator: OscillatorNode | null = null;
let currentGainNode: GainNode | null = null;
let sirenInterval: any = null;

export function playSeismicSiren(durationSeconds = 6) {
  stopSeismicSiren();
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    audioCtx = new AudioContextClass();

    currentGainNode = audioCtx.createGain();
    currentGainNode.gain.setValueAtTime(0.3, audioCtx.currentTime);
    currentGainNode.connect(audioCtx.destination);

    currentOscillator = audioCtx.createOscillator();
    currentOscillator.type = 'sawtooth';
    currentOscillator.frequency.setValueAtTime(440, audioCtx.currentTime);
    currentOscillator.connect(currentGainNode);

    currentOscillator.start();

    let high = true;
    sirenInterval = setInterval(() => {
      if (!audioCtx || !currentOscillator) return;
      const targetFreq = high ? 880 : 440;
      currentOscillator.frequency.exponentialRampToValueAtTime(
        targetFreq,
        audioCtx.currentTime + 0.3
      );
      high = !high;
    }, 400);

    setTimeout(() => {
      stopSeismicSiren();
    }, durationSeconds * 1000);
  } catch (e) {
    console.error('Error playing seismic siren:', e);
  }
}

export function playPulseBeep() {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;
    const ctx = new AudioContextClass();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(784, ctx.currentTime); // G5
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.2);
  } catch (e) {
    // ignore
  }
}

export function stopSeismicSiren() {
  if (sirenInterval) {
    clearInterval(sirenInterval);
    sirenInterval = null;
  }
  if (currentOscillator) {
    try {
      currentOscillator.stop();
      currentOscillator.disconnect();
    } catch (e) {}
    currentOscillator = null;
  }
  if (audioCtx) {
    try {
      audioCtx.close();
    } catch (e) {}
    audioCtx = null;
  }
}

/**
 * Preset Locations
 */
export const PRESET_LOCATIONS: UserLocation[] = [
  { name: 'Ciudad de México, México', latitude: 19.4326, longitude: -99.1332 },
  { name: 'Santiago, Chile', latitude: -33.4489, longitude: -70.6693 },
  { name: 'Tokio, Japón', latitude: 35.6762, longitude: 139.6503 },
  { name: 'Lima, Perú', latitude: -12.0464, longitude: -77.0428 },
  { name: 'Bogotá, Colombia', latitude: 4.711, longitude: -74.0721 },
  { name: 'Quito, Ecuador', latitude: -0.1807, longitude: -78.4678 },
  { name: 'San Francisco, EEUU', latitude: 37.7749, longitude: -122.4194 },
  { name: 'Los Ángeles, EEUU', latitude: 34.0522, longitude: -118.2437 },
  { name: 'Atenas, Grecia', latitude: 37.9838, longitude: 23.7275 },
  { name: 'Yakarta, Indonesia', latitude: -6.2088, longitude: 106.8456 },
];
