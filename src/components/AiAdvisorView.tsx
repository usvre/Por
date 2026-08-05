import React, { useState } from 'react';
import { Bot, Send, Sparkles, Building2, Car, Package, ShieldCheck, HelpCircle } from 'lucide-react';
import { AIQueryResult } from '../types';

interface Message {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  data?: AIQueryResult;
}

export const AiAdvisorView: React.FC = () => {
  const [messages, setMessages] = useState<Message[]>([
    {
      id: '1',
      sender: 'ai',
      text: '¡Hola! Soy **GeoSismo IA**, tu asistente especializado en prevención sísmica y análisis de riesgos tectónicos. ¿En qué te puedo ayudar hoy? Elige una consulta rápida o escribe tu duda.',
    },
  ]);

  const [inputQuery, setInputQuery] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSendQuery = async (queryText?: string) => {
    const textToSend = queryText || inputQuery;
    if (!textToSend.trim() || isLoading) return;

    const userMsg: Message = {
      id: Date.now().toString(),
      sender: 'user',
      text: textToSend,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!queryText) setInputQuery('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/seismic-ai', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: 'custom_query',
          query: textToSend,
        }),
      });

      const resData = await response.json();
      if (resData.success && resData.data) {
        const aiMsg: Message = {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: resData.data.answer || 'Aquí tienes la información recomendada.',
          data: resData.data,
        };
        setMessages((prev) => [...prev, aiMsg]);
      } else {
        const errorMsg: Message = {
          id: (Date.now() + 1).toString(),
          sender: 'ai',
          text: 'No se pudo procesar tu consulta en este momento. Intenta nuevamente.',
        };
        setMessages((prev) => [...prev, errorMsg]);
      }
    } catch (e) {
      const errorMsg: Message = {
        id: (Date.now() + 1).toString(),
        sender: 'ai',
        text: 'Error de conexión con el servicio de IA.',
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsLoading(false);
    }
  };

  const quickScenarios = [
    {
      icon: <Building2 className="w-4 h-4 text-cyan-400" />,
      title: 'Sismo en Piso Alto (Piso 5+)',
      query: '¿Qué debo hacer exactamente si ocurre un sismo fuerte y estoy en un piso alto (piso 5 o superior)?',
    },
    {
      icon: <Car className="w-4 h-4 text-amber-400" />,
      title: 'Sismo mientras Conduces',
      query: '¿Cuáles son los pasos de seguridad si empieza a temblar fuertemente mientras voy conduciendo un vehículo?',
    },
    {
      icon: <Package className="w-4 h-4 text-emerald-400" />,
      title: 'Mochila de Vida (72 horas)',
      query: '¿Cuáles son los artículos indispensables y medicamentos clave para armar una mochila de emergencia de 72 horas?',
    },
    {
      icon: <ShieldCheck className="w-4 h-4 text-red-400" />,
      title: 'Inspección Estructural Post-Sismo',
      query: '¿Cómo identificar si mi casa o edificio sufrió daños estructurales graves (grietas en X, columnas dañadas) tras un terremoto?',
    },
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden p-5 flex flex-col min-h-[560px] text-white">
      
      {/* Header */}
      <div className="flex items-center gap-3 border-b border-slate-800 pb-4">
        <div className="p-2.5 bg-cyan-500/20 border border-cyan-500/40 rounded-xl text-cyan-400">
          <Bot className="w-6 h-6" />
        </div>
        <div>
          <h2 className="text-lg font-black tracking-tight text-white flex items-center gap-2">
            <span>Asistente IA GeoSismo</span>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-cyan-500/10 text-cyan-300 border border-cyan-500/30">
              Gemini 3.6 Flash
            </span>
          </h2>
          <p className="text-xs text-slate-400">
            Orientación inteligente para prevención sísmica, protocolos de evacuación y seguridad estructural.
          </p>
        </div>
      </div>

      {/* Quick Scenario Cards */}
      <div className="py-4">
        <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-2">
          Consultas Rápidas Recomendadas:
        </label>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {quickScenarios.map((scen, idx) => (
            <button
              key={idx}
              onClick={() => handleSendQuery(scen.query)}
              disabled={isLoading}
              className="p-3 bg-slate-950 hover:bg-slate-800/80 border border-slate-800 hover:border-slate-700 rounded-xl text-left text-xs transition-all space-y-1 group"
            >
              <div className="flex items-center gap-2 font-bold text-slate-200 group-hover:text-cyan-400 transition-colors">
                {scen.icon}
                <span className="line-clamp-1">{scen.title}</span>
              </div>
              <p className="text-[11px] text-slate-400 line-clamp-2">{scen.query}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Chat Messages Log */}
      <div className="flex-1 bg-slate-950 border border-slate-800 rounded-2xl p-4 overflow-y-auto space-y-4 max-h-[360px] no-scrollbar">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex items-start gap-3 ${msg.sender === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {msg.sender === 'ai' && (
              <div className="p-2 rounded-xl bg-cyan-600/20 border border-cyan-500/30 text-cyan-400 shrink-0">
                <Bot className="w-4 h-4" />
              </div>
            )}

            <div className={`max-w-[85%] rounded-2xl p-4 text-xs leading-relaxed space-y-2 ${
              msg.sender === 'user'
                ? 'bg-red-600 text-white rounded-tr-none font-medium'
                : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-none'
            }`}>
              <p className="whitespace-pre-wrap">{msg.text}</p>

              {/* Data payload summary from Gemini */}
              {msg.data && (
                <div className="mt-3 pt-3 border-t border-slate-800 space-y-2">
                  {msg.data.keyTakeaways?.length > 0 && (
                    <div>
                      <span className="font-extrabold text-amber-300 block mb-1">Puntos Clave:</span>
                      <ul className="list-disc list-inside space-y-0.5 text-slate-300">
                        {msg.data.keyTakeaways.map((k, i) => (
                          <li key={i}>{k}</li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {msg.data.safetyTip && (
                    <div className="bg-amber-500/10 border border-amber-500/30 p-2.5 rounded-xl text-amber-300 font-medium">
                      💡 <strong>Consejo Vital:</strong> {msg.data.safetyTip}
                    </div>
                  )}
                </div>
              )}
            </div>

            {msg.sender === 'user' && (
              <div className="p-2 rounded-xl bg-red-600/20 border border-red-500/30 text-red-400 shrink-0">
                👤
              </div>
            )}
          </div>
        ))}

        {isLoading && (
          <div className="flex items-center gap-2 text-cyan-400 text-xs font-semibold p-2">
            <Bot className="w-4 h-4 animate-bounce" />
            <span>GeoSismo IA está escribiendo su respuesta...</span>
          </div>
        )}
      </div>

      {/* Input Box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSendQuery();
        }}
        className="mt-4 flex items-center gap-2"
      >
        <input
          type="text"
          placeholder="Escribe tu consulta sísmica a la IA..."
          value={inputQuery}
          onChange={(e) => setInputQuery(e.target.value)}
          className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-4 py-3 text-xs text-white placeholder-slate-500 focus:outline-none focus:border-cyan-500 transition-colors"
        />
        <button
          type="submit"
          disabled={isLoading || !inputQuery.trim()}
          className="bg-cyan-600 hover:bg-cyan-500 disabled:opacity-50 text-white p-3 rounded-xl font-bold flex items-center justify-center transition-all shadow-md shadow-cyan-600/30"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>

    </div>
  );
};
