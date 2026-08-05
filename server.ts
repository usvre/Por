import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize GoogleGenAI lazily / safely
const getGenAI = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// API Route: AI Seismic Analysis & Emergency Advisor
app.post("/api/seismic-ai", async (req, res) => {
  try {
    const { type, eventDetails, userContext, query } = req.body;

    const ai = getGenAI();

    let systemInstruction = `Eres "GeoSismo AI", un experto vulcanólogo, sismólogo y especialista en prevención de desastres y protección civil de habla hispana. 
Proporcionas análisis técnicos precisos pero accesibles, evaluación de riesgos sísmicos, probabilidades de réplicas, recomendaciones de evacuación y orientación para mochilas de emergencia en situaciones sísmicas en tiempo real.
Siempre responde en formato JSON bien estructurado. Evita el pánico infundado pero mantén una postura preventiva y clara.`;

    let prompt = "";

    if (type === "earthquake_analysis") {
      prompt = `Analiza el siguiente evento sísmico detectado recientemente:
- Magnitud: M${eventDetails?.magnitude || 'N/A'} ${eventDetails?.magType || ''}
- Ubicación: ${eventDetails?.place || 'Desconocida'}
- Profundidad: ${eventDetails?.depth || 0} km
- Coordenadas: Lat ${eventDetails?.coordinates?.[1] || 0}, Lon ${eventDetails?.coordinates?.[0] || 0}
- Alerta Tsunami: ${eventDetails?.tsunami ? 'SÍ (Activo)' : 'NO'}
- Distancia al usuario: ${eventDetails?.distanceKm ? Math.round(eventDetails.distanceKm) + ' km' : 'Desconocida'}
- Intensidad Estimada (MMI): ${eventDetails?.mmi || 'N/A'}

Proporciona una evaluación técnica y preventiva comprensible en JSON con los siguientes campos:
1. "riskLevel": ("BAJO" | "MODERADO" | "ALTO" | "EXTREMO")
2. "summary": Una explicación concisa (2-3 oraciones) de lo que significa este sismo en términos tectónicos y de sensación.
3. "aftershockProbability": Estimación y consejo sobre réplicas esperables.
4. "immediateActions": Lista de 3 a 5 acciones de seguridad inmediatas según la magnitud y si el usuario está cerca.
5. "tsunamiAssessment": Explicación breve sobre el riesgo sísmico/marítimo.
6. "structuralAdvice": Consejos de inspección rápida de infraestructura para la zona afectada.`;
    } else if (type === "safety_advice") {
      prompt = `Proporciona orientación de seguridad personalizada para este escenario de usuario:
- Escenario/Ubicación: ${userContext?.location || 'Lugar cerrado / Edificio'}
- Tipo de inmueble: ${userContext?.buildingType || 'Casa o departamento'}
- Magnitud del evento reciente: M${eventDetails?.magnitude || '6.0'}
- Pregunta específica: ${query || '¿Qué debo hacer antes, durante y después del sismo?'}

Responde en JSON con:
1. "before": Acciones de preparación previas (mochila de vida, puntos de reunión).
2. "during": Qué hacer DURANTE la sacudida sísmica según el lugar donde está el usuario.
3. "after": Pasos vitales INMEDIATAMENTE DESPUÉS de que cesa el movimiento.
4. "emergencyKitItems": Lista de 6 artículos clave indispensables para este escenario.`;
    } else {
      prompt = `Responde a la siguiente consulta sobre sismología, fallas tectónicas o preparación ante emergencias:
"${query}"

Responde en JSON con:
1. "answer": Explicación detallada pero clara y educacional.
2. "keyTakeaways": Lista de 3 puntos clave resumidos.
3. "safetyTip": Un consejo de seguridad vital relacionado.`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-3.6-flash",
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        temperature: 0.2,
      },
    });

    const responseText = response.text || "{}";
    const parsedData = JSON.parse(responseText);

    res.json({ success: true, data: parsedData });
  } catch (error: any) {
    console.error("Error en /api/seismic-ai:", error);
    res.status(500).json({
      success: false,
      error: error.message || "Error procesando solicitud de IA sísmica",
    });
  }
});

// Proxy USGS feed endpoint for resilience
app.get("/api/usgs-feed", async (req, res) => {
  try {
    const period = (req.query.period as string) || "all_day"; // all_hour, all_day, all_week, all_month, 4.5_day, etc.
    const url = `https://earthquake.usgs.gov/earthquakes/feed/v1.0/summary/${period}.geojson`;
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`USGS HTTP error! status: ${response.status}`);
    }
    const data = await response.json();
    res.json(data);
  } catch (err: any) {
    console.error("Error fetching USGS feed:", err);
    res.status(500).json({ error: "No se pudo consultar el feed de USGS" });
  }
});

// Start Express + Vite Dev or Prod
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
