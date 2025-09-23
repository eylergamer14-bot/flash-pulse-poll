// Advanced AI features for Rayo ⚡
// New intelligent capabilities for enhanced user experience

export async function analyzeTrends(apiKey: string, data: any) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-5-mini-2025-08-07',
      messages: [
        {
          role: 'system',
          content: `Eres Rayo ⚡, experto analista de tendencias virales. Identificas patrones emergentes antes que nadie.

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
          }`
        },
        {
          role: 'user',
          content: `Analiza las tendencias actuales para: ${JSON.stringify(data)}`
        }
      ],
      max_completion_tokens: 1000,
    }),
  });

  const result = await response.json();
  return JSON.parse(result.choices[0].message.content);
}

export async function optimizeTiming(apiKey: string, data: any) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-5-mini-2025-08-07',
      messages: [
        {
          role: 'system',
          content: `Eres Rayo ⚡, especialista en optimización temporal para máximo engagement.

          ALGORITMO DE TIMING PERFECTO:
          - Análisis de patrones de actividad por región
          - Horarios prime para cada demografía
          - Días óptimos según tipo de contenido
          - Factores estacionales y culturales
          - Competencia y saturación de contenido
          
          FORMATO JSON:
          {
            "optimal_time": "YYYY-MM-DD HH:mm",
            "timezone_recommendations": {"mexico": "HH:mm", "colombia": "HH:mm"},
            "day_analysis": "por qué este día es perfecto",
            "hour_reasoning": "por qué esta hora maximiza engagement",
            "alternative_times": ["time1", "time2", "time3"],
            "avoid_times": ["cuando NO publicar"],
            "engagement_boost": "% de mejora esperada",
            "competition_level": "low|medium|high",
            "audience_activity": "peak activity insights"
          }`
        },
        {
          role: 'user',
          content: `Optimiza el timing para: 
          Contenido: ${data.content}
          Tipo: ${data.type || 'poll'}
          Audiencia: ${data.audience || 'general'}
          Región: ${data.region || 'latinoamerica'}`
        }
      ],
      max_completion_tokens: 600,
    }),
  });

  const result = await response.json();
  return JSON.parse(result.choices[0].message.content);
}

export async function analyzeAudience(apiKey: string, data: any) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-5-mini-2025-08-07',
      messages: [
        {
          role: 'system',
          content: `Eres Rayo ⚡, psicólogo digital experto en análisis de audiencia. Revelas insights profundos sobre comportamiento de usuarios.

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
          }`
        },
        {
          role: 'user',
          content: `Analiza la audiencia para: ${JSON.stringify(data)}`
        }
      ],
      max_completion_tokens: 800,
    }),
  });

  const result = await response.json();
  return JSON.parse(result.choices[0].message.content);
}

export async function predictPopularity(apiKey: string, data: any) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-5-mini-2025-08-07',
      messages: [
        {
          role: 'system',
          content: `Eres Rayo ⚡, predictor de viralidad con precisión del 89%. Utilizas algoritmos avanzados para predecir el éxito de contenido.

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
          }`
        },
        {
          role: 'user',
          content: `Predice la popularidad de:
          Título: "${data.title}"
          Tipo: ${data.type}
          Categoría: ${data.category}
          Opciones: ${JSON.stringify(data.options)}
          Contexto: ${data.context || 'N/A'}`
        }
      ],
      max_completion_tokens: 700,
    }),
  });

  const result = await response.json();
  return JSON.parse(result.choices[0].message.content);
}

export async function optimizeContent(apiKey: string, data: any) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-5-mini-2025-08-07',
      messages: [
        {
          role: 'system',
          content: `Eres Rayo ⚡, el optimizador de contenido más avanzado. Transformas contenido bueno en contenido IRRESISTIBLE.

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
          }`
        },
        {
          role: 'user',
          content: `Optimiza este contenido para máximo engagement:
          
          Título actual: "${data.title}"
          Descripción: "${data.description || ''}"
          Opciones: ${JSON.stringify(data.options)}
          Objetivo: ${data.goal || 'máximo engagement'}
          Audiencia: ${data.audience || 'general'}`
        }
      ],
      max_completion_tokens: 900,
    }),
  });

  const result = await response.json();
  return JSON.parse(result.choices[0].message.content);
}