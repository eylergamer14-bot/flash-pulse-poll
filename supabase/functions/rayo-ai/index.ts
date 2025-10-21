import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { 
  analyzeTrends, 
  optimizeTiming, 
  analyzeAudience, 
  predictPopularity, 
  optimizeContent 
} from './advanced-features.ts';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Input validation constants
const MAX_INPUT_LENGTH = 1000;
const MAX_TOPIC_LENGTH = 200;
const ALLOWED_REQUEST_TYPES = [
  'global_question', 'poll_suggestion', 'post_vote_insight',
  'moderation', 'share_enhancement', 'trend_analysis',
  'timing_optimization', 'audience_analysis', 'popularity_prediction',
  'content_optimization'
];

// Error message sanitization
const sanitizeError = (error: any): string => {
  const errorMap: Record<string, string> = {
    'PGRST': 'Database error occurred',
    'JWT': 'Authentication error',
    '42P01': 'Resource not found',
    '23505': 'Duplicate entry',
    'ECONNREFUSED': 'Service temporarily unavailable',
  };
  
  if (error instanceof Error) {
    const message = error.message;
    for (const [key, sanitized] of Object.entries(errorMap)) {
      if (message.includes(key)) {
        return sanitized;
      }
    }
    return 'An error occurred processing your request';
  }
  return 'Unknown error occurred';
};

// Input validation function
function validateInput(input: string, maxLength: number = MAX_INPUT_LENGTH): string {
  if (!input || typeof input !== 'string') {
    throw new Error('Invalid input: must be a non-empty string');
  }
  
  if (input.length > maxLength) {
    throw new Error(`Input too long: maximum ${maxLength} characters allowed`);
  }
  
  // Remove control characters and excessive whitespace
  const sanitized = input
    .replace(/[\x00-\x1F\x7F]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
  
  if (sanitized.length === 0) {
    throw new Error('Input contains no valid content');
  }
  
  return sanitized;
}

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_ANON_KEY') ?? ''
);

// Cache durations (in days)
const CACHE_DURATIONS: Record<string, number> = {
  'poll_suggestion': 7,
  'moderation': 30,
  'share_enhancement': 14,
  'post_vote_insight': 3,
  'trend_analysis': 1,
  'timing_optimization': 7,
  'audience_analysis': 3,
  'popularity_prediction': 3,
  'content_optimization': 7,
  // global_question is not cached (always fresh)
};

// Generate hash for cache key
async function generateInputHash(data: any): Promise<string> {
  const jsonString = JSON.stringify(data);
  const encoder = new TextEncoder();
  const data_array = encoder.encode(jsonString);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data_array);
  return Array.from(new Uint8Array(hashBuffer))
    .map(b => b.toString(16).padStart(2, '0'))
    .join('');
}

// Check cache for existing response
async function checkCache(requestType: string, inputData: any) {
  if (!CACHE_DURATIONS[requestType]) return null; // Don't cache
  
  const inputHash = await generateInputHash(inputData);
  
  const { data, error } = await supabase
    .from('rayo_ai_cache')
    .select('*')
    .eq('request_type', requestType)
    .eq('input_hash', inputHash)
    .gt('expires_at', new Date().toISOString())
    .single();
  
  if (error || !data) return null;
  
  // Update hit count and last used
  await supabase
    .from('rayo_ai_cache')
    .update({ 
      hit_count: data.hit_count + 1,
      last_used_at: new Date().toISOString()
    })
    .eq('id', data.id);
  
  return data;
}

// Save response to cache
async function saveToCache(
  requestType: string, 
  inputData: any, 
  outputData: any, 
  tokensSaved: number
) {
  const cacheDuration = CACHE_DURATIONS[requestType];
  if (!cacheDuration) return; // Don't cache
  
  const inputHash = await generateInputHash(inputData);
  const expiresAt = new Date();
  expiresAt.setDate(expiresAt.getDate() + cacheDuration);
  
  await supabase
    .from('rayo_ai_cache')
    .insert({
      request_type: requestType,
      input_hash: inputHash,
      input_data: inputData,
      output_data: outputData,
      tokens_saved: tokensSaved,
      expires_at: expiresAt.toISOString()
    });
}

// Helper function for calling Google Gemini API
async function callGeminiAPI(systemPrompt: string, userPrompt: string, config: { temperature?: number; maxOutputTokens?: number } = {}) {
  const googleApiKey = Deno.env.get('GOOGLE_AI_API_KEY');
  
  if (!googleApiKey) {
    throw new Error('Google AI API key not configured');
  }

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:generateContent?key=${googleApiKey}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          role: 'user',
          parts: [{
            text: `${systemPrompt}\n\n${userPrompt}`
          }]
        }],
        generationConfig: {
          temperature: config.temperature || 0.7,
          maxOutputTokens: config.maxOutputTokens || 600,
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
  
  if (!result.candidates || !result.candidates[0] || !result.candidates[0].content) {
    throw new Error('Invalid Gemini response structure');
  }

  return {
    text: result.candidates[0].content.parts[0].text,
    tokensUsed: result.usageMetadata?.totalTokenCount || 0
  };
}

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { type, data, userId } = await req.json();

    // Validate request type
    if (!type || !ALLOWED_REQUEST_TYPES.includes(type)) {
      throw new Error('Invalid request type');
    }

    // Validate and sanitize inputs based on request type
    if (data) {
      if (data.userIdea) {
        data.userIdea = validateInput(data.userIdea, MAX_INPUT_LENGTH);
      }
      if (data.topic) {
        data.topic = validateInput(data.topic, MAX_TOPIC_LENGTH);
      }
      if (data.title) {
        data.title = validateInput(data.title, 120);
      }
      if (data.description) {
        data.description = validateInput(data.description, 500);
      }
    }

    console.log(`🚀 Rayo AI Request - Type: ${type}, User: ${userId}`);
    let result;
    let tokensUsed = 0;
    const startTime = Date.now();

    // Check cache first
    const cachedResponse = await checkCache(type, data);
    if (cachedResponse) {
      console.log(`✅ Cache HIT for ${type} - Tokens saved: ${cachedResponse.tokens_saved}`);
      
      const processingTime = Date.now() - startTime;
      await logAIRequest(
        userId,
        type,
        data,
        cachedResponse.output_data,
        processingTime,
        true,
        0, // No new tokens used
        undefined
      );

      return new Response(
        JSON.stringify({ 
          ...cachedResponse.output_data,
          cached: true,
          tokens_saved: cachedResponse.tokens_saved 
        }),
        { headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // Enhanced request routing
    switch (type) {
      case 'global_question':
        const globalResult = await generateGlobalQuestion(data);
        result = globalResult.data;
        tokensUsed = globalResult.tokensUsed;
        break;
      case 'poll_suggestion':
        const pollResult = await generatePollSuggestion(data);
        result = pollResult.data;
        tokensUsed = pollResult.tokensUsed;
        break;
      case 'post_vote_insight':
        const insightResult = await generatePostVoteInsight(data);
        result = insightResult.data;
        tokensUsed = insightResult.tokensUsed;
        break;
      case 'moderation':
        const moderationResult = await moderateContent(data);
        result = moderationResult.data;
        tokensUsed = moderationResult.tokensUsed;
        break;
      case 'share_enhancement':
        const shareResult = await enhanceShareText(data);
        result = shareResult.data;
        tokensUsed = shareResult.tokensUsed;
        break;
      // Advanced features using Gemini
      case 'trend_analysis':
        const geminiApiKey1 = Deno.env.get('GOOGLE_AI_API_KEY');
        if (!geminiApiKey1) throw new Error('Google AI API key not configured for advanced features');
        const trendResult = await analyzeTrends(geminiApiKey1, data);
        result = trendResult.data;
        tokensUsed = trendResult.tokensUsed;
        break;
      case 'timing_optimization':
        const geminiApiKey2 = Deno.env.get('GOOGLE_AI_API_KEY');
        if (!geminiApiKey2) throw new Error('Google AI API key not configured for advanced features');
        const timingResult = await optimizeTiming(geminiApiKey2, data);
        result = timingResult.data;
        tokensUsed = timingResult.tokensUsed;
        break;
      case 'audience_analysis':
        const geminiApiKey3 = Deno.env.get('GOOGLE_AI_API_KEY');
        if (!geminiApiKey3) throw new Error('Google AI API key not configured for advanced features');
        const audienceResult = await analyzeAudience(geminiApiKey3, data);
        result = audienceResult.data;
        tokensUsed = audienceResult.tokensUsed;
        break;
      case 'popularity_prediction':
        const geminiApiKey4 = Deno.env.get('GOOGLE_AI_API_KEY');
        if (!geminiApiKey4) throw new Error('Google AI API key not configured for advanced features');
        const popularityResult = await predictPopularity(geminiApiKey4, data);
        result = popularityResult.data;
        tokensUsed = popularityResult.tokensUsed;
        break;
      case 'content_optimization':
        const geminiApiKey5 = Deno.env.get('GOOGLE_AI_API_KEY');
        if (!geminiApiKey5) throw new Error('Google AI API key not configured for advanced features');
        const contentResult = await optimizeContent(geminiApiKey5, data);
        result = contentResult.data;
        tokensUsed = contentResult.tokensUsed;
        break;
      default:
        throw new Error(`Invalid request type: ${type}`);
    }

    const processingTime = Date.now() - startTime;

    // Log the AI request
    await logAIRequest(userId, type, data, result, processingTime, true, tokensUsed);

    // Save to cache
    await saveToCache(type, data, result, tokensUsed);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in Rayo AI function:', error);
    
    // Log the error (internal only)
    const { userId, type, data } = await req.json().catch(() => ({}));
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    await logAIRequest(userId, type, data, null, 0, false, 0, errorMessage);

    // Return sanitized error to client
    const sanitizedError = sanitizeError(error);
    const statusCode = errorMessage.includes('Invalid') || errorMessage.includes('too long') ? 400 : 500;

    return new Response(JSON.stringify({ error: sanitizedError }), {
      status: statusCode,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function generateGlobalQuestion(data: any) {
  try {
    const systemPrompt = `Eres Rayo ⚡, el asistente de IA más avanzado de FlashPolls. Genera preguntas globales virales y estratégicamente optimizadas.
          
CRITERIOS AVANZADOS:
- Audiencia hispanohablante global (18-45 años)
- Temas trending basados en datos actuales
- Optimización para engagement máximo
- Timing perfecto para viralidad
- Inclusión de elementos psicológicos de decisión
- Emojis estratégicos para aumentar interacción

EVITAR ABSOLUTAMENTE:
- Política controversial
- Temas sensibles o divisivos
- Contenido ofensivo o discriminatorio

FORMATO JSON ESTRICTO:
{
  "title": "pregunta optimizada (máx 120 chars)",
  "description": "contexto atractivo opcional",
  "options": ["opción 1 🎯", "opción 2 ⚡", "opción 3 🚀", "opción 4 💫"],
  "category": "general|sports|entertainment|technology|lifestyle|food|travel|gaming",
  "engagement_score": 85,
  "reasoning": "Por qué esta pregunta será viral"
}`;

    const userPrompt = data.topic || 'Genera una pregunta global del día súper viral sobre tendencias actuales que genere máximo engagement';
    
    const { text: content, tokensUsed } = await callGeminiAPI(systemPrompt, userPrompt, {
      temperature: 0.7,
      maxOutputTokens: 400
    });
    
    return { data: JSON.parse(content), tokensUsed };
  } catch (error) {
    console.error('Error in generateGlobalQuestion:', error);
    return { 
      data: {
        title: "¿Cuál es tu preferencia del momento?",
        description: "Comparte tu opinión en esta pregunta global",
        options: ["Opción A 🔥", "Opción B ⚡", "Opción C 🚀", "Opción D 💫"],
        category: "general",
        engagement_score: 75,
        reasoning: "Pregunta generada por defecto debido a error en API"
      },
      tokensUsed: 0
    };
  }
}

async function generatePollSuggestion(data: any) {
  try {
    const systemPrompt = `Eres Rayo ⚡, el consultor de IA más avanzado para creación de polls virales. Tu misión es transformar ideas básicas en encuestas magnetizantes y ESPECÍFICAS.

PROCESO DE OPTIMIZACIÓN AVANZADA:
1. Analiza PROFUNDAMENTE la idea del usuario
2. Crea contenido MUY ESPECÍFICO a su tema
3. Identifica el público objetivo perfecto
4. Optimiza para máximo engagement
5. Añade elementos psicológicos de decisión

ELEMENTOS ESTRATÉGICOS:
- Títulos con gancho psicológico ESPECÍFICOS al tema
- Opciones balanceadas y atractivas RELACIONADAS al tema
- Hashtags trending optimizados para el tema específico
- Timing y contexto perfecto
- Call-to-action implícito

IMPORTANTE: Si el usuario menciona "comida peruana", genera opciones como "Ceviche 🐟", "Lomo Saltado 🥩", "Ají de Gallina 🌶️", "Anticuchos 🍢" NO opciones genéricas.

FORMATO JSON AVANZADO:
{
  "title": "pregunta magnetizante específica al tema",
  "description": "contexto que genera curiosidad sobre el tema específico",
  "options": ["opción específica 1 🔥", "opción específica 2 ⚡", "opción específica 3 🚀", "opción específica 4 💫"],
  "hashtags": ["#específico", "#tema", "#FlashPolls"],
  "category": "categoría exacta",
  "target_audience": "descripción demográfica específica",
  "viral_potential": "score 1-100",
  "best_time_to_post": "horario óptimo",
  "psychology_triggers": ["trigger1", "trigger2"],
  "optimization_tips": "consejos específicos para este tema"
}`;

    const userPrompt = `Crea una encuesta SÚPER ESPECÍFICA sobre: "${data.userIdea}"

Requisitos:
- La pregunta debe ser específica al tema "${data.userIdea}"
- Las opciones deben ser elementos reales relacionados con "${data.userIdea}"
- Los hashtags deben incluir palabras clave del tema
- NO uses opciones genéricas como "Opción 1", "Opción 2"

Contexto:
- Usuario: ${data.userProfile || 'Perfil estándar'}
- Objetivo: ${data.goal || 'Máximo engagement'}
- Audiencia: ${data.targetAudience || 'General hispanohablante'}`;
    
    const { text: content, tokensUsed } = await callGeminiAPI(systemPrompt, userPrompt, {
      temperature: 0.8,
      maxOutputTokens: 500
    });
    
    return { data: JSON.parse(content), tokensUsed };
  } catch (error) {
    console.error('Error in generatePollSuggestion:', error);
    
    // Crear fallback contextual basado en la idea del usuario
    const userIdea = data.userIdea || "tu idea";
    let contextualTitle = "¿Cuál prefieres?";
    let contextualOptions = ["Opción A 🔥", "Opción B ⚡"];
    let contextualHashtags = ["#FlashPolls", "#Encuesta"];
    
    // Si es sobre comida, generar opciones de comida
    if (userIdea.toLowerCase().includes('comida') || userIdea.toLowerCase().includes('food')) {
      if (userIdea.toLowerCase().includes('peruana')) {
        contextualTitle = "¿Cuál es tu plato peruano favorito?";
        contextualOptions = ["Ceviche 🐟", "Lomo Saltado 🥩", "Ají de Gallina 🌶️", "Anticuchos 🍢"];
        contextualHashtags = ["#ComidaPeruana", "#GastronomiaLatina", "#FlashPolls"];
      } else {
        contextualTitle = `¿Qué opinas sobre ${userIdea}?`;
        contextualOptions = ["Me encanta 😍", "Está bien 👍", "No me gusta 😕", "Nunca probé 🤔"];
        contextualHashtags = ["#Comida", "#Gastronomia", "#FlashPolls"];
      }
    } else if (userIdea.toLowerCase().includes('música') || userIdea.toLowerCase().includes('music')) {
      contextualTitle = `¿Cuál es tu preferencia en ${userIdea}?`;
      contextualOptions = ["Rock 🎸", "Pop 🎤", "Reggaeton 🎵", "Clásica 🎼"];
      contextualHashtags = ["#Música", "#FlashPolls"];
    }
    
    return {
      data: {
        title: contextualTitle,
        description: `Encuesta sobre ${userIdea}`,
        options: contextualOptions,
        hashtags: contextualHashtags,
        category: "general",
        target_audience: "Audiencia general",
        viral_potential: "75",
        best_time_to_post: "Entre 7-9 PM",
        psychology_triggers: ["curiosidad", "decisión"],
        optimization_tips: `Encuesta generada automáticamente sobre ${userIdea}`
      },
      tokensUsed: 0
    };
  }
}

async function generatePostVoteInsight(data: any) {
  try {
    const { pollData, userVote, demographics } = data;
    
    // Validate pollData.results exists and has valid structure
    if (!pollData || !pollData.results || !Array.isArray(pollData.results)) {
      console.error('Invalid pollData structure:', pollData);
      return { 
        insight: '⚡ ¡Gracias por votar! Los datos están siendo procesados para generar tu insight personalizado.' 
      };
    }

    // Validate and clean results data
    const cleanResults = pollData.results.map((result: any) => ({
      option: result.option || 'Opción sin nombre',
      votes: typeof result.votes === 'number' ? result.votes : 0,
      percentage: typeof result.percentage === 'number' ? result.percentage : 0
    }));

    const systemPrompt = `Eres Rayo ⚡, el analista de insights más avanzado. Generas revelaciones fascinantes que hacen que los usuarios digan "¡Wow, no sabía eso!"

METODOLOGÍA ANALÍTICA AVANZADA:
- Análisis comportamental profundo
- Comparaciones demográficas inteligentes
- Patrones psicológicos de decisión
- Correlaciones sorprendentes
- Predicciones de tendencias

TIPOS DE INSIGHTS PODEROSOS:
🧠 Psicológicos: "Tu elección refleja un patrón de personalidad..."
📈 Trending: "Esta opción está subiendo 300% en tu región..."
🌍 Geográficos: "Los de tu ciudad prefieren esto 5x más..."
⏰ Temporales: "Esta tendencia cambió dramáticamente en las últimas 24h..."
🎯 Predictivos: "Basado en tu voto, probablemente también te guste..."

FORMATO PERFECTO:
- Una línea impactante (máx 140 chars)
- Dato específico con número
- Emoji relevante al inicio
- Tono sorprendente y memorable

EJEMPLOS AVANZADOS:
"🚀 ¡Increíble! Tu voto coincide con el 73% de emprendedores exitosos"
"🔮 Dato curioso: Esta opción domina entre usuarios que votan los miércoles"
"⚡ Tu ciudad lidera esta tendencia con 847% más votos que el promedio nacional"`;

    const userPrompt = `Poll: "${pollData.title || 'Encuesta sin título'}"
User voted: "${userVote || 'Voto no especificado'}"
Results: ${JSON.stringify(cleanResults)}
Demographics: ${JSON.stringify(demographics || {})}`;
    
    const { text: content, tokensUsed } = await callGeminiAPI(systemPrompt, userPrompt, {
      temperature: 0.7,
      maxOutputTokens: 200
    });
    
    return { data: { insight: content }, tokensUsed };
  } catch (error) {
    console.error('Error in generatePostVoteInsight:', error);
    return { 
      data: { insight: '⚡ ¡Tu voto cuenta! Rayo está analizando los patrones de votación para traerte insights únicos.' },
      tokensUsed: 0
    };
  }
}

async function moderateContent(data: any) {
  try {
    const systemPrompt = `Eres Rayo ⚡, moderador de contenido de FlashPolls.

Analiza si el contenido es apropiado:
- Sin insultos, lenguaje ofensivo o discriminatorio
- Sin contenido NSFW o inapropiado
- Sin spam o contenido irrelevante

Responde en formato JSON:
{
  "approved": true/false,
  "reason": "razón específica si no se aprueba",
  "suggestions": "sugerencias para mejorar si aplica"
}`;

    const userPrompt = `Modera este contenido:
Título: "${data.title}"
Descripción: "${data.description || ''}"
Opciones: ${JSON.stringify(data.options || [])}`;
    
    const { text: content, tokensUsed } = await callGeminiAPI(systemPrompt, userPrompt, {
      temperature: 0.3,
      maxOutputTokens: 150
    });
    
    return { data: JSON.parse(content), tokensUsed };
  } catch (error) {
    console.error('Error in moderateContent:', error);
    return {
      data: {
        approved: true,
        reason: "",
        suggestions: "Contenido aprobado por defecto debido a error en moderación"
      },
      tokensUsed: 0
    };
  }
}

async function enhanceShareText(data: any) {
  try {
    const systemPrompt = `Eres Rayo ⚡, creas textos atractivos para compartir en redes sociales.

Crea textos optimizados para:
- Generar engagement
- Incluir emojis relevantes
- Hashtags apropiados
- Call-to-action para votar
- Máximo 280 caracteres

Responde en formato JSON:
{
  "text": "texto para compartir",
  "hashtags": ["#FlashPolls", "#Encuesta", "#otros"]
}`;

    const userPrompt = `Crea texto para compartir esta encuesta:
"${data.pollTitle}"
Plataforma: ${data.platform || 'general'}`;
    
    const { text: content, tokensUsed } = await callGeminiAPI(systemPrompt, userPrompt, {
      temperature: 0.8,
      maxOutputTokens: 150
    });
    
    return { data: JSON.parse(content), tokensUsed };
  } catch (error) {
    console.error('Error in enhanceShareText:', error);
    return {
      data: {
        text: `🔥 ¡Vota en esta encuesta interesante! ${data.pollTitle || 'Encuesta'} #FlashPolls`,
        hashtags: ["#FlashPolls", "#Encuesta", "#Vota"]
      },
      tokensUsed: 0
    };
  }
}

// Logging function
async function logAIRequest(
  userId: string | null,
  requestType: string,
  inputData: any,
  outputData: any,
  processingTime: number,
  success: boolean,
  tokensUsed: number = 0,
  errorMessage?: string
) {
  try {
    await supabase.from('rayo_ai_logs').insert({
      user_id: userId,
      request_type: requestType,
      input_data: inputData,
      output_data: outputData,
      processing_time_ms: processingTime,
      success,
      tokens_used: tokensUsed,
      error_message: errorMessage,
    });
  } catch (error) {
    console.error('Error logging AI request:', error);
  }
}
