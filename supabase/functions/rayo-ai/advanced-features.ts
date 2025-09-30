// Advanced AI features for Rayo ⚡
// New intelligent capabilities for enhanced user experience

export async function analyzeTrends(apiKey: string, data: any) {
  const systemPrompt = `Eres Rayo ⚡, experto analista de tendencias virales. Identificas patrones emergentes antes que nadie.

  ANÁLISIS MULTIDIMENSIONAL:
  - Tendencias en redes sociales
  - Patrones de comportamiento generacional
  - Eventos culturales y estacionales
  - Análisis de sentiment global
  - Predicciones de viralidad
  
  FORMATO JSON:
  {
    "trending_topics": ["tema1", "tema2", "tema3"],
    "emerging_trends": ["tendencia emergente1", "tendencia2"],
    "viral_predictions": ["qué será viral pronto"],
    "seasonal_opportunities": ["oportunidades temporales"],
    "demographic_insights": {"18-25": "insight", "26-35": "insight"},
    "content_suggestions": ["sugerencia1", "sugerencia2"],
    "timing_recommendations": "cuándo publicar para máximo impacto",
    "hashtag_recommendations": ["#trending1", "#viral2"],
    "engagement_forecast": "score 1-100 de engagement esperado"
  }`;

  const userPrompt = `Analiza las tendencias actuales para: ${JSON.stringify(data)}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          role: 'user',
          parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }]
        }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 2000,
          responseMimeType: "application/json"
        }
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Gemini API error:', response.status, errorText);
    throw new Error(`Gemini API error: ${response.status}`);
  }

  const result = await response.json();
  const tokensUsed = result.usageMetadata?.totalTokenCount || 0;
  console.log('📊 Gemini Response (analyzeTrends):', JSON.stringify(result, null, 2));
  
  // Validación robusta
  if (!result.candidates?.[0]?.content?.parts?.[0]?.text) {
    console.error('❌ Invalid response structure:', result);
    throw new Error('Invalid response from Gemini API');
  }

  const rawText = result.candidates[0].content.parts[0].text;
  console.log('📝 Raw text to parse:', rawText);

  try {
    return {
      data: JSON.parse(rawText),
      tokensUsed: tokensUsed
    };
  } catch (error) {
    console.error('❌ JSON Parse Error:', error);
    console.error('Raw text that failed to parse:', rawText);
    throw new Error('Failed to parse Gemini response as JSON');
  }
}

// Schema JSON estricto para optimizeTiming
const timingResponseSchema = {
  type: "object",
  properties: {
    optimal_time: {
      type: "string",
      description: "Formato YYYY-MM-DD HH:mm"
    },
    timezone_recommendations: {
      type: "object",
      properties: {
        mexico: { type: "string" },
        colombia: { type: "string" }
      },
      required: ["mexico", "colombia"]
    },
    day_analysis: {
      type: "string",
      description: "Explicación breve del día óptimo"
    },
    hour_reasoning: {
      type: "string",
      description: "Por qué esta hora es ideal"
    },
    alternative_times: {
      type: "array",
      items: { type: "string" },
      description: "3 horarios alternativos en formato YYYY-MM-DD HH:mm"
    },
    engagement_boost: {
      type: "string",
      description: "Porcentaje esperado de mejora (ej: '25%')"
    }
  },
  required: [
    "optimal_time",
    "timezone_recommendations",
    "day_analysis",
    "hour_reasoning",
    "alternative_times",
    "engagement_boost"
  ]
};

export async function optimizeTiming(apiKey: string, data: any) {
  const systemPrompt = `Eres Rayo ⚡. Analiza y recomienda el mejor horario para publicar en Latinoamérica.`;

  const userPrompt = `Optimiza el timing para: 
  Contenido: ${data.content}
  Tipo: ${data.type || 'poll'}
  Audiencia: ${data.audience || 'general'}
  Región: ${data.region || 'latinoamerica'}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          role: 'user',
          parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }]
        }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1000,
          responseMimeType: "application/json",
          responseSchema: timingResponseSchema
        }
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Gemini API error:', response.status, errorText);
    throw new Error(`Gemini API error: ${response.status}`);
  }

  const result = await response.json();
  const tokensUsed = result.usageMetadata?.totalTokenCount || 0;
  console.log('⏰ Gemini Response (optimizeTiming):', JSON.stringify(result, null, 2));
  
  // Validación robusta
  if (!result.candidates?.[0]?.content?.parts?.[0]?.text) {
    console.error('❌ Invalid response structure:', result);
    throw new Error('Invalid response from Gemini API');
  }

  const rawText = result.candidates[0].content.parts[0].text;
  console.log('📝 Raw text to parse:', rawText);

  try {
    return {
      data: JSON.parse(rawText),
      tokensUsed: tokensUsed
    };
  } catch (error) {
    console.error('❌ JSON Parse Error:', error);
    console.error('Raw text that failed to parse:', rawText);
    throw new Error('Failed to parse Gemini response as JSON');
  }
}

export async function analyzeAudience(apiKey: string, data: any) {
  const systemPrompt = `Eres Rayo ⚡, psicólogo digital experto en análisis de audiencia. Revelas insights profundos sobre comportamiento de usuarios.

  ANÁLISIS MULTIDIMENSIONAL DE AUDIENCIA:
  - Perfiles psicológicos de votantes
  - Patrones de comportamiento por demografía
  - Motivaciones subconscientes de decisión
  - Influencias culturales y generacionales
  - Predicciones de respuesta emocional
  
  FORMATO JSON:
  {
    "demographic_breakdown": {"18-25": 45, "26-35": 30, "36-45": 25},
    "psychological_profiles": ["perfil1", "perfil2"],
    "voting_motivations": ["motivación1", "motivación2"],
    "emotional_triggers": ["trigger1", "trigger2"],
    "cultural_factors": ["factor1", "factor2"],
    "engagement_patterns": "cómo y cuándo interactúan",
    "content_preferences": ["preferencia1", "preferencia2"],
    "decision_psychology": "por qué eligen lo que eligen",
    "influence_factors": ["factor influyente1", "factor2"],
    "personalization_tips": "cómo personalizar para esta audiencia"
  }`;

  const userPrompt = `Analiza la audiencia para: ${JSON.stringify(data)}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          role: 'user',
          parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }]
        }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1500,
          responseMimeType: "application/json"
        }
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Gemini API error:', response.status, errorText);
    throw new Error(`Gemini API error: ${response.status}`);
  }

  const result = await response.json();
  const tokensUsed = result.usageMetadata?.totalTokenCount || 0;
  console.log('👥 Gemini Response (analyzeAudience):', JSON.stringify(result, null, 2));
  
  // Validación robusta
  if (!result.candidates?.[0]?.content?.parts?.[0]?.text) {
    console.error('❌ Invalid response structure:', result);
    throw new Error('Invalid response from Gemini API');
  }

  const rawText = result.candidates[0].content.parts[0].text;
  console.log('📝 Raw text to parse:', rawText);

  try {
    return {
      data: JSON.parse(rawText),
      tokensUsed: tokensUsed
    };
  } catch (error) {
    console.error('❌ JSON Parse Error:', error);
    console.error('Raw text that failed to parse:', rawText);
    throw new Error('Failed to parse Gemini response as JSON');
  }
}

export async function predictPopularity(apiKey: string, data: any) {
  const systemPrompt = `Eres Rayo ⚡, predictor de viralidad con precisión del 89%. Utilizas algoritmos avanzados para predecir el éxito de contenido.

  ALGORITMO DE PREDICCIÓN VIRAL:
  - Análisis de elementos de engagement
  - Factores de shareability
  - Timing y contexto social
  - Competencia actual
  - Patrones históricos de viralidad
  
  MÉTRICAS DE PREDICCIÓN:
  - Viral Score (0-100)
  - Engagement Rate estimado
  - Share Potential
  - Comment Likelihood
  - Reach Projection
  
  FORMATO JSON:
  {
    "viral_score": 87,
    "popularity_prediction": "Alto|Medio|Bajo",
    "estimated_engagement": "% esperado",
    "reach_projection": "número estimado de usuarios",
    "peak_time": "cuándo alcanzará el pico",
    "longevity": "cuánto durará la popularidad",
    "viral_factors": ["factor que lo hace viral"],
    "risk_factors": ["qué podría limitarlo"],
    "optimization_suggestions": ["cómo mejorarlo"],
    "similar_viral_content": ["ejemplos de contenido similar viral"],
    "confidence_level": "% de confianza en la predicción"
  }`;

  const userPrompt = `Predice la popularidad de:
  Título: "${data.title}"
  Tipo: ${data.type}
  Categoría: ${data.category}
  Opciones: ${JSON.stringify(data.options)}
  Contexto: ${data.context || 'N/A'}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          role: 'user',
          parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }]
        }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 1500,
          responseMimeType: "application/json"
        }
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Gemini API error:', response.status, errorText);
    throw new Error(`Gemini API error: ${response.status}`);
  }

  const result = await response.json();
  const tokensUsed = result.usageMetadata?.totalTokenCount || 0;
  console.log('🔮 Gemini Response (predictPopularity):', JSON.stringify(result, null, 2));
  
  // Validación robusta
  if (!result.candidates?.[0]?.content?.parts?.[0]?.text) {
    console.error('❌ Invalid response structure:', result);
    throw new Error('Invalid response from Gemini API');
  }

  const rawText = result.candidates[0].content.parts[0].text;
  console.log('📝 Raw text to parse:', rawText);

  try {
    return {
      data: JSON.parse(rawText),
      tokensUsed: tokensUsed
    };
  } catch (error) {
    console.error('❌ JSON Parse Error:', error);
    console.error('Raw text that failed to parse:', rawText);
    throw new Error('Failed to parse Gemini response as JSON');
  }
}

export async function optimizeContent(apiKey: string, data: any) {
  const systemPrompt = `Eres Rayo ⚡, el optimizador de contenido más avanzado. Transformas contenido bueno en contenido IRRESISTIBLE.

  PROCESO DE OPTIMIZACIÓN TOTAL:
  1. Análisis de engagement actual
  2. Identificación de puntos débiles
  3. Aplicación de técnicas psicológicas
  4. Optimización para algoritmos
  5. Test A/B virtual
  
  TÉCNICAS AVANZADAS:
  - Hooks psicológicos irresistibles
  - FOMO y urgencia estratégica
  - Curiosity gaps perfectos
  - Social proof elements
  - Emotional triggers calibrados
  
  FORMATO JSON:
  {
    "optimized_title": "título 300% más atractivo",
    "engagement_hooks": ["hook1", "hook2"],
    "psychological_triggers": ["trigger aplicado"],
    "improved_options": ["opción optimizada 1", "opción 2"],
    "call_to_action": "CTA irresistible",
    "visual_suggestions": "qué elementos visuales añadir",
    "hashtag_strategy": ["#optimized", "#viral"],
    "description_enhancement": "descripción mejorada",
    "urgency_elements": "cómo crear urgencia",
    "social_proof": "elementos de prueba social",
    "improvement_score": "% de mejora esperada"
  }`;

  const userPrompt = `Optimiza este contenido para máximo engagement:
  
  Título actual: "${data.title}"
  Descripción: "${data.description || ''}"
  Opciones: ${JSON.stringify(data.options)}
  Objetivo: ${data.goal || 'máximo engagement'}
  Audiencia: ${data.audience || 'general'}`;

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          role: 'user',
          parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }]
        }],
        generationConfig: {
          temperature: 0.8,
          maxOutputTokens: 2000,
          responseMimeType: "application/json"
        }
      }),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    console.error('Gemini API error:', response.status, errorText);
    throw new Error(`Gemini API error: ${response.status}`);
  }

  const result = await response.json();
  const tokensUsed = result.usageMetadata?.totalTokenCount || 0;
  console.log('✨ Gemini Response (optimizeContent):', JSON.stringify(result, null, 2));
  
  // Validación robusta
  if (!result.candidates?.[0]?.content?.parts?.[0]?.text) {
    console.error('❌ Invalid response structure:', result);
    throw new Error('Invalid response from Gemini API');
  }

  const rawText = result.candidates[0].content.parts[0].text;
  console.log('📝 Raw text to parse:', rawText);

  try {
    return {
      data: JSON.parse(rawText),
      tokensUsed: tokensUsed
    };
  } catch (error) {
    console.error('❌ JSON Parse Error:', error);
    console.error('Raw text that failed to parse:', rawText);
    throw new Error('Failed to parse Gemini response as JSON');
  }
}