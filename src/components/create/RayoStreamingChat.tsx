import { useState, useRef, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { RayoBrand } from '@/components/rayo/RayoBrand';
import { useSubscription } from '@/hooks/useSubscription';
import { useAuth } from '@/contexts/AuthContext';
import { 
  Send, 
  Sparkles, 
  Crown, 
  MessageCircle,
  Loader2,
  Zap
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  suggestions?: any;
}

interface RayoStreamingChatProps {
  onPollSuggestion?: (suggestion: any) => void;
}

export function RayoStreamingChat({ onPollSuggestion }: RayoStreamingChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content: '¡Hola! Soy Rayo ⚡ Tu asistente de IA para crear polls increíbles. ¿Sobre qué tema te gustaría crear una encuesta viral?',
      timestamp: new Date()
    }
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const { user } = useAuth();
  const { isPro } = useSubscription();
  const { toast } = useToast();
  const scrollAreaRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const simulateTyping = async (response: string) => {
    setIsTyping(true);
    
    // Simulate realistic typing delay
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 1000));
    
    const newMessage: ChatMessage = {
      id: `msg_${Date.now()}`,
      role: 'assistant',
      content: response,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, newMessage]);
    setIsTyping(false);
  };

  const generateResponse = async (userMessage: string): Promise<string> => {
    // Enhanced AI responses based on context
    const lowerMessage = userMessage.toLowerCase();
    
    if (lowerMessage.includes('deporte') || lowerMessage.includes('fútbol') || lowerMessage.includes('mundial')) {
      return `🏆 ¡Excelente idea deportiva! Te sugiero:

"¿Cuál será el momento más emocionante del próximo Mundial? ⚽"
📊 Opciones: Final | Semifinales | Partidos sorpresa | Debut de promesas

🎯 **Insights de Rayo:**
- Los temas deportivos generan 340% más engagement
- Mejor momento: Viernes 7-9 PM
- Hashtags: #MundialPoll #DeporteViral

¿Quieres que optimice algo específico?`;
    }

    if (lowerMessage.includes('comida') || lowerMessage.includes('cocina') || lowerMessage.includes('restaurant')) {
      return `🍕 ¡Tema delicioso! Aquí tienes algo viral:

"¿Cuál es tu comfort food cuando estás triste? 🥺"
📊 Opciones: Pizza 🍕 | Helado 🍦 | Tacos 🌮 | Chocolate 🍫

🎯 **Rayo Analytics:**
- Los food polls tienen 89% de engagement
- Mejor día: Domingo por la tarde
- Audiencia: 18-35 años aman este tema

¡Esta pregunta conecta emocionalmente!`;
    }

    if (lowerMessage.includes('tecnología') || lowerMessage.includes('ai') || lowerMessage.includes('inteligencia')) {
      return `🤖 ¡Tema súper actual! Mira esto:

"¿Cómo crees que la IA cambiará tu trabajo en 5 años? 🚀"
📊 Opciones: Lo reemplazará | Lo mejorará | No cambiará | Nuevas oportunidades

🎯 **Predicción Rayo:**
- Score viral: 92/100
- Genera debates intensos
- Perfecto para LinkedIn y Twitter

¿Ajusto algo para tu audiencia específica?`;
    }

    if (lowerMessage.includes('viral') || lowerMessage.includes('trending') || lowerMessage.includes('popular')) {
      return `⚡ ¡Soy experto en viralidad! Aquí tienes la fórmula secreta:

🔥 **Elementos Virales Garantizados:**
1. Pregunta con dilema emocional
2. Opciones controvertidas pero seguras
3. Timing perfecto (7-9 PM)
4. Emojis estratégicos
5. FOMO incorporado

¿Te ayudo a crear algo específico con estos elementos?`;
    }

    // Default intelligent response
    return `⚡ Interesante idea! Déjame crear algo increíble con eso...

🎯 **Análisis Rayo:**
- Detectando oportunidades virales...
- Optimizando para tu audiencia...
- Calculando momento perfecto...

¿Puedes darme más detalles sobre qué tipo de audiencia quieres alcanzar? Así puedo personalizar la estrategia perfecta para ti.`;
  };

  const handleSendMessage = async () => {
    if (!input.trim()) return;

    if (!user) {
      toast({
        title: "⚡ Acceso requerido",
        description: "Inicia sesión para chatear con Rayo",
        variant: "destructive"
      });
      return;
    }

    if (!isPro) {
      toast({
        title: "⚡ Chat Pro",
        description: "El chat con Rayo requiere suscripción Pro",
        variant: "destructive"
      });
      return;
    }

    const userMessage: ChatMessage = {
      id: `msg_${Date.now()}`,
      role: 'user',
      content: input,
      timestamp: new Date()
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');

    try {
      const response = await generateResponse(input);
      await simulateTyping(response);
    } catch (error) {
      toast({
        title: "Error en chat",
        description: "No se pudo generar respuesta",
        variant: "destructive"
      });
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <Card className="h-[500px] flex flex-col">
      <CardHeader className="pb-3 flex-shrink-0">
        <CardTitle className="flex items-center gap-2">
          <RayoBrand variant="compact" size="sm" />
          <span>Chat con Rayo</span>
          {isPro && <Badge className="bg-yellow-500 text-black"><Crown className="w-3 h-3 mr-1" />Pro</Badge>}
        </CardTitle>
      </CardHeader>

      <CardContent className="flex-1 flex flex-col p-0">
        <ScrollArea ref={scrollAreaRef} className="flex-1 px-4">
          <div className="space-y-4 pb-4">
            {messages.map((message) => (
              <div
                key={message.id}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[80%] p-3 rounded-lg ${
                    message.role === 'user'
                      ? 'bg-primary text-primary-foreground ml-4'
                      : 'bg-muted mr-4'
                  }`}
                >
                  {message.role === 'assistant' && (
                    <div className="flex items-center gap-1 mb-2">
                      <Zap className="w-3 h-3 text-primary" />
                      <span className="text-xs font-medium text-primary">Rayo</span>
                    </div>
                  )}
                  <div className="whitespace-pre-wrap text-sm">
                    {message.content}
                  </div>
                  <div className="text-xs opacity-60 mt-1">
                    {message.timestamp.toLocaleTimeString()}
                  </div>
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="flex justify-start">
                <div className="bg-muted p-3 rounded-lg mr-4 flex items-center gap-2">
                  <Loader2 className="w-3 h-3 animate-spin text-primary" />
                  <span className="text-sm text-muted-foreground">Rayo está pensando...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>
        </ScrollArea>

        <div className="p-4 border-t flex-shrink-0">
          {!isPro && (
            <div className="mb-3 p-2 bg-yellow-50 border border-yellow-200 rounded text-xs text-yellow-700 flex items-center gap-2">
              <Crown className="w-3 h-3" />
              Necesitas Pro para chatear con Rayo ⚡
            </div>
          )}
          
          <div className="flex gap-2">
            <Input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={isPro ? "Describe tu idea de encuesta..." : "Hazte Pro para chatear"}
              disabled={!isPro || isTyping}
              className="flex-1"
            />
            <Button 
              onClick={handleSendMessage}
              disabled={!isPro || !input.trim() || isTyping}
              size="sm"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}