import React from 'react';
import { USGSFeature } from '../types';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from 'recharts';
import { BarChart3, PieChart as PieIcon, Activity, Zap, Waves, ShieldAlert } from 'lucide-react';

interface AnalyticsViewProps {
  features: USGSFeature[];
}

export const AnalyticsView: React.FC<AnalyticsViewProps> = ({ features }) => {
  // Aggregate Magnitude buckets
  const magBuckets = [
    { name: 'M1.0 - 2.9 (Menor)', count: 0, color: '#10b981' },
    { name: 'M3.0 - 4.4 (Leve)', count: 0, color: '#eab308' },
    { name: 'M4.5 - 5.9 (Moderado)', count: 0, color: '#f97316' },
    { name: 'M6.0+ (Fuerte / Severo)', count: 0, color: '#dc2626' },
  ];

  let maxMag = 0;
  let totalDepth = 0;
  let tsunamiCount = 0;

  features.forEach((f) => {
    const mag = f.properties.mag;
    if (mag > maxMag) maxMag = mag;
    totalDepth += f.geometry.coordinates[2];
    if (f.properties.tsunami === 1) tsunamiCount++;

    if (mag >= 6.0) magBuckets[3].count++;
    else if (mag >= 4.5) magBuckets[2].count++;
    else if (mag >= 3.0) magBuckets[1].count++;
    else magBuckets[0].count++;
  });

  const avgDepth = features.length > 0 ? Math.round(totalDepth / features.length) : 0;

  // Time series data (group events by hour intervals)
  const timeBucketsMap: { [key: string]: number } = {};
  features.slice(0, 50).forEach((f) => {
    const d = new Date(f.properties.time);
    const hourKey = `${d.getHours()}:00`;
    timeBucketsMap[hourKey] = (timeBucketsMap[hourKey] || 0) + 1;
  });

  const timeSeriesData = Object.keys(timeBucketsMap).map((k) => ({
    time: k,
    sismos: timeBucketsMap[k],
  }));

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl p-5 space-y-6 text-white">
      
      {/* Title */}
      <div className="flex items-center justify-between border-b border-slate-800 pb-4">
        <div className="flex items-center gap-3">
          <div className="p-2.5 bg-sky-500/20 border border-sky-500/40 rounded-xl text-sky-400">
            <BarChart3 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="text-lg font-black tracking-tight text-white">
              Análisis Estadístico & Tendencias Sísmicas
            </h2>
            <p className="text-xs text-slate-400">
              Distribución de magnitudes, frecuencia horaria y niveles de energía reportados por USGS.
            </p>
          </div>
        </div>
      </div>

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        
        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">TOTAL SISMOS REGISTRADOS</span>
          <span className="text-2xl font-black text-white">{features.length}</span>
          <p className="text-[11px] text-slate-400">En el feed activo</p>
        </div>

        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">MÁXIMA MAGNITUD</span>
          <span className="text-2xl font-black text-red-500">M{maxMag.toFixed(1)}</span>
          <p className="text-[11px] text-slate-400">Evento máximo registrado</p>
        </div>

        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">PROFUNDIDAD PROMEDIO</span>
          <span className="text-2xl font-black text-amber-400">{avgDepth} km</span>
          <p className="text-[11px] text-slate-400">Hipocentro promedio</p>
        </div>

        <div className="bg-slate-950 p-4 rounded-2xl border border-slate-800 space-y-1">
          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider block">ALERTAS TSUNAMI</span>
          <span className="text-2xl font-black text-cyan-400">{tsunamiCount}</span>
          <p className="text-[11px] text-slate-400">Eventos marítimos activos</p>
        </div>

      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        
        {/* Chart 1: Magnitude Distribution */}
        <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4">
          <h3 className="text-sm font-extrabold text-slate-200 flex items-center gap-2">
            <PieIcon className="w-4 h-4 text-amber-400" />
            <span>Distribución por Rango de Magnitud</span>
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={magBuckets}>
                <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                />
                <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                  {magBuckets.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Chart 2: Hourly Activity Trend */}
        <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-4">
          <h3 className="text-sm font-extrabold text-slate-200 flex items-center gap-2">
            <Activity className="w-4 h-4 text-emerald-400" />
            <span>Frecuencia de Eventos por Hora</span>
          </h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={timeSeriesData}>
                <XAxis dataKey="time" stroke="#64748b" fontSize={10} tickLine={false} />
                <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', borderRadius: '12px' }}
                />
                <Area type="monotone" dataKey="sismos" stroke="#10b981" fill="#10b981" fillOpacity={0.2} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

    </div>
  );
};
