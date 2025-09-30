import { useState, useRef, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { RayoBrand } from '@/components/rayo/RayoBrand';
import { useSubscription } from '@/hooks/useSubscription';
import { useAuth } from '@/contexts/AuthContext';
import { useRayoAI } from '@/hooks/useRayoAI';
import { StreamingProgress } from '@/components/rayo/StreamingProgress';
import { RegenerateButton } from '@/components/rayo/RegenerateButton';
import { 
  Send, 
  Sparkles, 
  Crown, 
  Loader2,
  Zap
} from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  suggestion?: any;
}

interface RayoStreamingChatProps {
  isOpen: boolean;
  onClose: () => void;
  onSuggestionUsed?: (suggestion: any) => void;
}

export function RayoStreamingChat({ isOpen, onClose, onSuggestionUsed }: RayoStreamingChatProps) {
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
  const [streamingStage, setStreamingStage] = useState<'preparing' | 'generating' | 'complete'>('preparing');
  const [tokensGenerated, setTokensGenerated] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const { user } = useAuth();
  const { isPro } = useSubscription();
  const { toast } = useToast();
  const { generatePollSuggestionStream, loading } = useRayoAI();
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const handleStreamingSuggestion = async (userIdea: string) => {
    setStreamingStage('preparing');
    setTokensGenerated(0);
    setIsTyping(true);
    
    let currentText = '';
    const assistantMessageId = Date.now().toString();
    
    await generatePollSuggestionStream(
      userIdea,
      (token) => {
        setStreamingStage('generating');
        currentText += token;
        setTokensGenerated(prev => prev + 1);
        
        setMessages(prev => {
          const filtered = prev.filter(m => m.id !== assistantMessageId);
          return [...filtered, {
            id: assistantMessageId,
            role: 'assistant',
            content: currentText,
            timestamp: new Date()
          }];
        });
      },
      () => {
        setStreamingStage('complete');
        setIsTyping(false);
        
        try {
          const suggestion = JSON.parse(currentText);
          setMessages(prev => {
            const filtered = prev.filter(m => m.id !== assistantMessageId);
            return [...filtered, {
              id: assistantMessageId,
              role: 'assistant',
              content: currentText,
              timestamp: new Date(),
              suggestion
            }];
          });
        } catch (e) {
          console.error('Parse error:', e);
        }
      },
      (error) => {
        console.log('Fallback activado:', error);
      }
    );
  };

  const handleSendMessage = async () => {
    if (!input.trim() || isTyping) return;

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
    const userIdea = input;
    setInput('');
    setAttempts(prev => prev + 1);

    await handleStreamingSuggestion(userIdea);
  };

  const handleRegenerate = () => {
    const lastUserMessage = [...messages].reverse().find(m => m.role === 'user');
    if (lastUserMessage) {
      setAttempts(prev => prev + 1);
      handleStreamingSuggestion(lastUserMessage.content);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-3xl max-h-[90vh] p-0">
        <DialogHeader className="p-6 pb-3">
          <DialogTitle className="flex items-center gap-2">
            <RayoBrand variant="compact" size="sm" />
            <span>Chat con Rayo</span>
            {isPro && <Badge className="bg-yellow-500 text-black"><Crown className="w-3 h-3 mr-1" />Pro</Badge>}
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 flex flex-col h-[500px]">
        <ScrollArea className="flex-1 px-4">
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
                  
                  {message.suggestion && (
                    <div className="mt-3 p-3 bg-background/50 rounded border border-primary/20">
                      <div className="space-y-2">
                        <div>
                          <h4 className="font-semibold text-sm">{message.suggestion.title}</h4>
                          <p className="text-xs text-muted-foreground">{message.suggestion.description}</p>
                        </div>
                        
                        <div className="space-y-1">
                          {message.suggestion.options?.map((option: string, idx: number) => (
                            <div key={idx} className="text-xs py-1 px-2 bg-background rounded border">
                              {option}
                            </div>
                          ))}
                        </div>

                        {message.suggestion.explanation && (
                          <p className="text-xs text-muted-foreground italic">
                            💡 {message.suggestion.explanation}
                          </p>
                        )}

                        <Button
                          size="sm"
                          onClick={() => {
                            onSuggestionUsed?.(message.suggestion);
                            onClose();
                            toast({
                              title: "✨ Sugerencia aplicada",
                              description: "La encuesta se ha agregado al formulario"
                            });
                          }}
                          className="w-full"
                        >
                          <Sparkles className="h-3 w-3 mr-2" />
                          Usar esta encuesta
                        </Button>
                      </div>
                    </div>
                  )}
                  
                  <div className="text-xs opacity-60 mt-1">
                    {message.timestamp.toLocaleTimeString()}
                  </div>
                </div>
              </div>
            ))}

            {isTyping && (
              <div className="space-y-3">
                <div className="flex justify-start">
                  <div className="bg-muted p-3 rounded-lg mr-4 flex items-center gap-2">
                    <Loader2 className="w-3 h-3 animate-spin text-primary" />
                    <span className="text-sm text-muted-foreground">Rayo está pensando...</span>
                  </div>
                </div>
                <StreamingProgress 
                  stage={streamingStage} 
                  tokensGenerated={tokensGenerated}
                />
              </div>
            )}
            
            {messages.length > 1 && !isTyping && (
              <div className="flex justify-center">
                <RegenerateButton
                  onRegenerate={handleRegenerate}
                  disabled={loading || isTyping}
                  attempts={attempts}
                />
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
      </div>
      </DialogContent>
    </Dialog>
  );
}
