// Rayo AI Streaming - Force redeploy
import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const googleApiKey = Deno.env.get('GOOGLE_AI_API_KEY');

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

// Input validation
const MAX_INPUT_LENGTH = 1000;

function validateInput(input: string): string {
  if (!input || typeof input !== 'string') {
    throw new Error('Invalid input');
  }
  
  if (input.length > MAX_INPUT_LENGTH) {
    throw new Error('Input too long');
  }
  
  return input.replace(/[\x00-\x1F\x7F]/g, '').replace(/\s+/g, ' ').trim();
}

// Error sanitization
const sanitizeError = (error: any): string => {
  if (error instanceof Error) {
    if (error.message.includes('Invalid') || error.message.includes('too long')) {
      return error.message;
    }
    if (error.message.includes('API key')) {
      return 'Service configuration error';
    }
  }
  return 'An error occurred';
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { userIdea, userId } = await req.json();

    if (!userId) {
      return new Response(JSON.stringify({ error: 'Authentication required' }), {
        status: 401,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

    // Validate and sanitize input
    const sanitizedIdea = validateInput(userIdea);

    if (!googleApiKey) {
      throw new Error('Google AI API key not configured');
    }

    const systemPrompt = `Eres Rayo ⚡, el asistente de IA de FlashPolls. Tu trabajo es ayudar a crear encuestas ESPECÍFICAS y VIRALES.

IMPORTANTE:
- Genera encuestas MUY CONCRETAS y ESPECÍFICAS
- Usa temas actuales y relevantes
- Las opciones deben ser claras y contrastantes
- Máximo 4 opciones
- Evita encuestas genéricas o aburridas
- Sé creativo y sorprende al usuario

Formato de respuesta JSON:
{
  "title": "Título específico y atractivo (máx 100 caracteres)",
  "description": "Descripción breve y clara (máx 200 caracteres)",
  "options": ["Opción 1", "Opción 2", "Opción 3", "Opción 4"],
  "category": "general|tech|entertainment|sports|politics|lifestyle",
  "explanation": "Por qué esta encuesta será viral (1-2 líneas)"
}`;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash-exp:streamGenerateContent?key=${googleApiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{
                text: `${systemPrompt}\n\nTarea: Crea una encuesta viral sobre: ${sanitizedIdea}`
              }]
            }
          ],
          generationConfig: {
            temperature: 0.8,
            maxOutputTokens: 800,
          }
        }),
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Google Gemini API error:', response.status, errorText);
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const encoder = new TextEncoder();
    const stream = new ReadableStream({
      async start(controller) {
        const reader = response.body?.getReader();
        if (!reader) {
          controller.close();
          return;
        }

        const decoder = new TextDecoder();
        let buffer = '';

        try {
          while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });

            // Regex para extraer objetos JSON completos
            const jsonRegex = /\{(?:[^{}]|(?:\{[^{}]*\}))*\}/g;
            let match;
            let lastIndex = 0;

            while ((match = jsonRegex.exec(buffer)) !== null) {
              try {
                const json = JSON.parse(match[0]);
                const content = json.candidates?.[0]?.content?.parts?.[0]?.text;
                
                if (content) {
                  console.log('✅ Token received from Gemini');
                  controller.enqueue(encoder.encode(`data: ${JSON.stringify({ token: content })}\n\n`));
                }
                
                lastIndex = match.index + match[0].length;
              } catch (e) {
                // Ignorar errores de objetos JSON mal formados
                console.error('JSON parse error (ignorando):', e);
              }
            }

            // Mantener solo la parte no procesada del buffer
            if (lastIndex > 0) {
              buffer = buffer.slice(lastIndex);
            }
            
            // Si el buffer es muy grande sin matches, limpiarlo para evitar memory leaks
            if (buffer.length > 5000) {
              console.warn('Buffer muy grande, limpiando...');
              buffer = buffer.slice(-1000);
            }
          }

          controller.enqueue(encoder.encode('data: [DONE]\n\n'));
          controller.close();
        } catch (error) {
          console.error('Streaming error:', error);
          controller.error(error);
        }
      },
    });

    return new Response(stream, {
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    console.error('Streaming error:', error);
    const sanitizedError = sanitizeError(error);
    const statusCode = error instanceof Error && 
      (error.message.includes('Invalid') || error.message.includes('too long')) ? 400 : 500;
    
    return new Response(JSON.stringify({ error: sanitizedError }), {
      status: statusCode,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  }
});
