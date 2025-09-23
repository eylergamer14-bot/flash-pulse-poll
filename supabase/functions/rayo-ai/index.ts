import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

const supabase = createClient(
  Deno.env.get('SUPABASE_URL') ?? '',
  Deno.env.get('SUPABASE_ANON_KEY') ?? ''
);

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { type, data, userId } = await req.json();
    const openAIApiKey = Deno.env.get('OPENAI_API_KEY');
    
    if (!openAIApiKey) {
      throw new Error('OpenAI API key not configured');
    }

    let result;
    const startTime = Date.now();

    switch (type) {
      case 'global_question':
        result = await generateGlobalQuestion(openAIApiKey, data);
        break;
      case 'poll_suggestion':
        result = await generatePollSuggestion(openAIApiKey, data);
        break;
      case 'post_vote_insight':
        result = await generatePostVoteInsight(openAIApiKey, data);
        break;
      case 'moderation':
        result = await moderateContent(openAIApiKey, data);
        break;
      case 'share_enhancement':
        result = await enhanceShareText(openAIApiKey, data);
        break;
      default:
        throw new Error('Invalid request type');
    }

    const processingTime = Date.now() - startTime;

    // Log the AI request
    await logAIRequest(userId, type, data, result, processingTime, true);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in Rayo AI function:', error);
    
    // Log the error
    const { userId, type, data } = await req.json().catch(() => ({}));
    await logAIRequest(userId, type, data, null, 0, false, error.message);

    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});

async function generateGlobalQuestion(apiKey: string, data: any) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `Eres Rayo ⚡, el asistente de IA de FlashPolls. Genera preguntas globales diarias atractivas y relevantes.
          
          Características de las preguntas:
          - Relevantes para audiencia hispanohablante
          - Temas actuales: deportes, entretenimiento, tecnología, cultura
          - Máximo 150 caracteres
          - Genera 2-4 opciones de respuesta atractivas
          - Incluye emojis relevantes
          - Evita temas polémicos o sensibles
          
          Responde en formato JSON con:
          {
            "title": "pregunta aquí",
            "description": "descripción opcional",
            "options": ["opción 1", "opción 2", "opción 3", "opción 4"],
            "category": "general|sports|entertainment|technology|lifestyle"
          }`
        },
        {
          role: 'user',
          content: data.topic || 'Genera una pregunta global del día sobre un tema trending y actual'
        }
      ],
      temperature: 0.8,
      max_tokens: 500,
    }),
  });

  const result = await response.json();
  return JSON.parse(result.choices[0].message.content);
}

async function generatePollSuggestion(apiKey: string, data: any) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `Eres Rayo ⚡, el asistente de IA de FlashPolls. Ayudas a los usuarios Pro a crear encuestas inteligentes.
          
          Basándote en su idea, crea:
          - Pregunta optimizada y atractiva
          - 2-4 opciones relevantes con emojis
          - Hashtags apropiados
          - Categoría sugerida
          
          Responde en formato JSON con:
          {
            "title": "pregunta optimizada",
            "description": "descripción breve opcional",
            "options": ["opción 1 📱", "opción 2 💻"],
            "hashtags": ["#tech", "#poll"],
            "category": "categoría sugerida"
          }`
        },
        {
          role: 'user',
          content: `Ayúdame a crear una encuesta sobre: ${data.userIdea}`
        }
      ],
      temperature: 0.7,
      max_tokens: 400,
    }),
  });

  const result = await response.json();
  return JSON.parse(result.choices[0].message.content);
}

async function generatePostVoteInsight(apiKey: string, data: any) {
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
    const cleanResults = pollData.results.map(result => ({
      option: result.option || 'Opción sin nombre',
      votes: typeof result.votes === 'number' ? result.votes : 0,
      percentage: typeof result.percentage === 'number' ? result.percentage : 0
    }));

    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          {
            role: 'system',
            content: `Eres Rayo ⚡, genera insights interesantes post-voto.
            
            Crea un insight personalizado basado en:
            - Los resultados de la encuesta
            - La opción que votó el usuario
            - Comparaciones demográficas si están disponibles
            
            El insight debe ser:
            - Breve (máximo 2 oraciones)
            - Interesante y sorprendente
            - Con emojis relevantes
            - En español y tono casual
            
            Ejemplos:
            "🔥 Tu voto coincide con el 67% de usuarios de tu edad. ¡Están en sintonía!"
            "📊 Interesante: Los usuarios de Colombia prefieren esta opción 2x más que el promedio."
            `
          },
          {
            role: 'user',
            content: `Poll: "${pollData.title || 'Encuesta sin título'}"
            User voted: "${userVote || 'Voto no especificado'}"
            Results: ${JSON.stringify(cleanResults)}
            Demographics: ${JSON.stringify(demographics || {})}`
          }
        ],
        temperature: 0.8,
        max_tokens: 150,
      }),
    });

    if (!response.ok) {
      console.error('OpenAI API error:', response.status, response.statusText);
      return { 
        insight: '⚡ ¡Gracias por votar! Estoy procesando los resultados para darte un insight increíble.' 
      };
    }

    const result = await response.json();
    
    // Validate OpenAI response structure
    if (!result.choices || !result.choices[0] || !result.choices[0].message) {
      console.error('Invalid OpenAI response structure:', result);
      return { 
        insight: '🎯 ¡Excelente elección! Tu voto forma parte de una tendencia interesante que estoy analizando.' 
      };
    }

    return { insight: result.choices[0].message.content };
    
  } catch (error) {
    console.error('Error in generatePostVoteInsight:', error);
    return { 
      insight: '⚡ ¡Tu voto cuenta! Rayo está analizando los patrones de votación para traerte insights únicos.' 
    };
  }
}

async function moderateContent(apiKey: string, data: any) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `Eres Rayo ⚡, moderador de contenido de FlashPolls.
          
          Analiza si el contenido es apropiado:
          - Sin insultos, lenguaje ofensivo o discriminatorio
          - Sin contenido NSFW o inapropiado
          - Sin spam o contenido irrelevante
          
          Responde en formato JSON:
          {
            "approved": true/false,
            "reason": "razón específica si no se aprueba",
            "suggestions": "sugerencias para mejorar si aplica"
          }`
        },
        {
          role: 'user',
          content: `Modera este contenido:
          Título: "${data.title}"
          Descripción: "${data.description || ''}"
          Opciones: ${JSON.stringify(data.options || [])}`
        }
      ],
      temperature: 0.3,
      max_tokens: 200,
    }),
  });

  const result = await response.json();
  return JSON.parse(result.choices[0].message.content);
}

async function enhanceShareText(apiKey: string, data: any) {
  const response = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      messages: [
        {
          role: 'system',
          content: `Eres Rayo ⚡, creas textos atractivos para compartir en redes sociales.
          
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
          }`
        },
        {
          role: 'user',
          content: `Crea texto para compartir esta encuesta:
          "${data.pollTitle}"
          Plataforma: ${data.platform || 'general'}`
        }
      ],
      temperature: 0.8,
      max_tokens: 150,
    }),
  });

  const result = await response.json();
  return JSON.parse(result.choices[0].message.content);
}

async function logAIRequest(userId: string, requestType: string, inputData: any, outputData: any, processingTime: number, success: boolean, errorMessage?: string) {
  try {
    await supabase.from('rayo_ai_logs').insert({
      user_id: userId || null,
      request_type: requestType,
      input_data: inputData,
      output_data: outputData,
      processing_time_ms: processingTime,
      success,
      error_message: errorMessage
    });
  } catch (error) {
    console.error('Error logging AI request:', error);
  }
}