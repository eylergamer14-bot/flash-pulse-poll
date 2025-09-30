import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { BarChart3, Zap, Plus, X, Upload, Eye, Sparkles, Crown } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';
import { Badge } from '@/components/ui/badge';
import { ImageUploadButton } from '@/components/ui/image-upload-button';
import { RayoStreamingChat } from '@/components/create/RayoStreamingChat';
import { RayoAnalyticsModal } from '@/components/rayo/RayoAnalyticsModal';
import { useSubscription } from '@/hooks/useSubscription';
import { useAuth } from '@/contexts/AuthContext';
import { supabase } from '@/integrations/supabase/client';
import { Database } from '@/integrations/supabase/types';

interface CreateContentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onPollCreated?: () => void;
}

interface PollOption {
  id: string;
  text: string;
  imageUrl?: string;
}

export const CreateContentModal = ({ isOpen, onClose, onPollCreated }: CreateContentModalProps) => {
  const [contentType, setContentType] = useState<'poll' | 'versus'>('poll');
  const [isLoading, setIsLoading] = useState(false);
  const [showPreview, setShowPreview] = useState(false);
  const [showRayoModal, setShowRayoModal] = useState(false);
  const [showAnalyticsModal, setShowAnalyticsModal] = useState(false);
  const { toast } = useToast();
  const { isPro } = useSubscription();
  const { user } = useAuth();

  const [pollData, setPollData] = useState({
    title: '',
    description: '',
    category: 'general' as string,
    imageUrl: '',
    options: [
      { id: '1', text: '', imageUrl: '' },
      { id: '2', text: '', imageUrl: '' }
    ] as PollOption[]
  });

  const [versusData, setVersusData] = useState({
    title: '',
    description: '',
    category: 'general' as string,
    option1: { text: '', imageUrl: '' },
    option2: { text: '', imageUrl: '' }
  });

  const categories = [
    { value: 'general', label: '🌐 General' },
    { value: 'sports', label: '⚽ Deportes' },
    { value: 'entertainment', label: '🎬 Entretenimiento' },
    { value: 'tech', label: '💻 Tecnología' },
    { value: 'lifestyle', label: '🏠 Estilo de Vida' },
    { value: 'politics', label: '🏛️ Política' },
    { value: 'brands', label: '🏷️ Marcas' }
  ];

  const addPollOption = () => {
    if (pollData.options.length < 6) {
      setPollData({
        ...pollData,
        options: [
          ...pollData.options,
          { id: Date.now().toString(), text: '', imageUrl: '' }
        ]
      });
    }
  };

  const removePollOption = (id: string) => {
    if (pollData.options.length > 2) {
      setPollData({
        ...pollData,
        options: pollData.options.filter(option => option.id !== id)
      });
    }
  };

  const updatePollOption = (id: string, field: 'text' | 'imageUrl', value: string) => {
    setPollData({
      ...pollData,
      options: pollData.options.map(option =>
        option.id === id ? { ...option, [field]: value } : option
      )
    });
  };


  const handleCreatePoll = async () => {
    if (!user) {
      toast({
        title: "Regístrate para crear encuestas",
        description: "Como invitado solo puedes votar. ¡Regístrate para crear contenido y desbloquear todas las funciones!",
        variant: "default"
      });
      
      setTimeout(() => {
        onClose();
        window.dispatchEvent(new CustomEvent('guest-conversion-needed'));
      }, 2000);
      return;
    }

    if (!pollData.title.trim()) {
      toast({
        title: "Error",
        description: "El título es obligatorio",
        variant: "destructive"
      });
      return;
    }

    const validOptions = pollData.options.filter(opt => opt.text.trim());
    if (validOptions.length < 2) {
      toast({
        title: "Error",
        description: "Necesitas al menos 2 opciones",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    
    try {
      // Create the poll
      const { data: poll, error: pollError } = await supabase
        .from('polls')
        .insert({
          user_id: user.id,
          type: 'poll' as const,
          title: pollData.title.trim(),
          description: pollData.description.trim() || null,
          category: pollData.category as Database['public']['Enums']['poll_category'],
          image_url: pollData.imageUrl || null,
        })
        .select()
        .single();

      if (pollError) throw pollError;

      // Create the poll options
      const optionsToInsert = validOptions.map((option, index) => ({
        poll_id: poll.id,
        text: option.text.trim(),
        image_url: option.imageUrl || null,
        order_index: index,
      }));

      const { error: optionsError } = await supabase
        .from('poll_options')
        .insert(optionsToInsert);

      if (optionsError) throw optionsError;
      
      toast({
        title: "¡Encuesta creada!",
        description: "Tu encuesta ha sido publicada exitosamente"
      });
      
      onClose();
      resetForms();
      onPollCreated?.(); // Refresh the polls list
    } catch (error: any) {
      console.error('Error creating poll:', error);
      toast({
        title: "Error",
        description: error.message || "No se pudo crear la encuesta",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateVersus = async () => {
    if (!user) {
      toast({
        title: "Regístrate para crear versus",
        description: "Como invitado solo puedes votar. ¡Regístrate para crear batallas épicas y más!",
        variant: "default"
      });
      
      setTimeout(() => {
        onClose();
        window.dispatchEvent(new CustomEvent('guest-conversion-needed'));
      }, 2000);
      return;
    }

    if (!versusData.title.trim()) {
      toast({
        title: "Error",
        description: "El título es obligatorio",
        variant: "destructive"
      });
      return;
    }

    if (!versusData.option1.text.trim() || !versusData.option2.text.trim()) {
      toast({
        title: "Error",
        description: "Ambas opciones son obligatorias",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    
    try {
      // Create the versus poll
      const { data: poll, error: pollError } = await supabase
        .from('polls')
        .insert({
          user_id: user.id,
          type: 'versus' as const,
          title: versusData.title.trim(),
          description: versusData.description.trim() || null,
          category: versusData.category as Database['public']['Enums']['poll_category'],
        })
        .select()
        .single();

      if (pollError) throw pollError;

      // Create the two versus options
      const optionsToInsert = [
        {
          poll_id: poll.id,
          text: versusData.option1.text.trim(),
          image_url: versusData.option1.imageUrl || null,
          order_index: 0,
        },
        {
          poll_id: poll.id,
          text: versusData.option2.text.trim(),
          image_url: versusData.option2.imageUrl || null,
          order_index: 1,
        }
      ];

      const { error: optionsError } = await supabase
        .from('poll_options')
        .insert(optionsToInsert);

      if (optionsError) throw optionsError;
      
      toast({
        title: "¡Versus creado!",
        description: "Tu batalla épica ha sido publicada"
      });
      
      onClose();
      resetForms();
      onPollCreated?.(); // Refresh the polls list
    } catch (error: any) {
      console.error('Error creating versus:', error);
      toast({
        title: "Error",
        description: error.message || "No se pudo crear el versus",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const resetForms = () => {
    setPollData({
      title: '',
      description: '',
      category: 'general',
      imageUrl: '',
      options: [
        { id: '1', text: '', imageUrl: '' },
        { id: '2', text: '', imageUrl: '' }
      ]
    });
    
    setVersusData({
      title: '',
      description: '',
      category: 'general',
      option1: { text: '', imageUrl: '' },
      option2: { text: '', imageUrl: '' }
    });
    
    setShowPreview(false);
    setShowRayoModal(false);
    setShowAnalyticsModal(false);
  };

  const handleApplyRayoSuggestion = (suggestion: any) => {
    if (contentType === 'poll') {
      setPollData({
        title: suggestion.title,
        description: suggestion.description || '',
        category: suggestion.category || 'general',
        imageUrl: '',
        options: suggestion.options.map((text: string, index: number) => ({
          id: String(index + 1),
          text,
          imageUrl: ''
        }))
      });
    }
    
    toast({
      title: "⚡ Sugerencia aplicada",
      description: "Rayo ⚡ ha optimizado tu encuesta. ¡Revisa y ajusta si es necesario!",
    });
  };

  const PreviewPoll = () => (
    <div className="glass-card p-6 space-y-4">
      <div className="flex items-center justify-between">
        <Badge className="poll-gradient text-white">
          {categories.find(c => c.value === pollData.category)?.label}
        </Badge>
        <span className="text-xs text-muted-foreground">Hace pocos segundos</span>
      </div>
      
      <div className="space-y-2">
        <h3 className="text-lg font-semibold">{pollData.title || 'Título de la encuesta'}</h3>
        {pollData.description && (
          <p className="text-muted-foreground">{pollData.description}</p>
        )}
      </div>

      {pollData.imageUrl && (
        <img src={pollData.imageUrl} alt="Poll" className="w-full h-48 object-cover rounded-lg" />
      )}

      <div className="space-y-3">
        {pollData.options.filter(opt => opt.text.trim()).map((option, index) => (
          <div key={option.id} className="vote-option">
            <div className="flex items-center space-x-3">
              {option.imageUrl && (
                <img src={option.imageUrl} alt="" className="w-12 h-12 rounded object-cover" />
              )}
              <div className="flex-1">
                <p className="font-medium">{option.text}</p>
                <div className="flex items-center space-x-2 mt-1">
                  <div className="bg-muted h-2 rounded-full flex-1">
                    <div 
                      className="bg-primary h-2 rounded-full transition-all duration-300"
                      style={{ width: `${25 + (index * 15)}%` }}
                    />
                  </div>
                  <span className="text-sm text-muted-foreground">
                    {25 + (index * 15)}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );

  const PreviewVersus = () => (
    <div className="glass-card p-6 space-y-4">
      <div className="flex items-center justify-between">
        <Badge className="versus-gradient text-white">
          {categories.find(c => c.value === versusData.category)?.label}
        </Badge>
        <span className="text-xs text-muted-foreground">Hace pocos segundos</span>
      </div>
      
      <div className="space-y-2">
        <h3 className="text-lg font-semibold">{versusData.title || 'Título del versus'}</h3>
        {versusData.description && (
          <p className="text-muted-foreground">{versusData.description}</p>
        )}
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="vote-option">
          {versusData.option1.imageUrl && (
            <img src={versusData.option1.imageUrl} alt="" className="w-full h-32 object-cover rounded mb-2" />
          )}
          <p className="font-medium text-center">{versusData.option1.text || 'Opción 1'}</p>
          <div className="mt-2 text-center">
            <span className="text-2xl font-bold text-primary">60%</span>
          </div>
        </div>
        
        <div className="vote-option">
          {versusData.option2.imageUrl && (
            <img src={versusData.option2.imageUrl} alt="" className="w-full h-32 object-cover rounded mb-2" />
          )}
          <p className="font-medium text-center">{versusData.option2.text || 'Opción 2'}</p>
          <div className="mt-2 text-center">
            <span className="text-2xl font-bold text-accent">40%</span>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto" aria-describedby="create-content-description">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-between">
            <span className="flex items-center gap-2">
              {contentType === 'poll' ? (
                <BarChart3 className="w-6 h-6 text-primary" />
              ) : (
                <Zap className="w-6 h-6 text-accent" />
              )}
              {contentType === 'poll' ? 'Crear Encuesta' : 'Crear Versus'}
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setShowPreview(!showPreview)}
              className="text-muted-foreground"
            >
              <Eye className="w-4 h-4 mr-2" />
              {showPreview ? 'Ocultar' : 'Preview'}
            </Button>
          </DialogTitle>
        </DialogHeader>
        <div id="create-content-description" className="sr-only">
          Formulario para crear nuevo contenido: {contentType === 'poll' ? 'encuestas' : 'comparaciones versus'}
        </div>

        <div className={`grid ${showPreview ? 'grid-cols-2' : 'grid-cols-1'} gap-6`}>
          <div className="space-y-6">
            <Tabs value={contentType} onValueChange={(value) => setContentType(value as 'poll' | 'versus')}>
              <TabsList className="grid w-full grid-cols-2">
                <TabsTrigger value="poll" className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4" />
                  Encuesta
                </TabsTrigger>
                <TabsTrigger value="versus" className="flex items-center gap-2">
                  <Zap className="w-4 h-4" />
                  Versus
                </TabsTrigger>
              </TabsList>

              {/* Poll Form */}
              <TabsContent value="poll" className="space-y-4 mt-6">
                <div className="space-y-2">
                  <Label htmlFor="poll-title">Título *</Label>
                  <Input
                    id="poll-title"
                    placeholder="¿Cuál es tu opinión sobre...?"
                    value={pollData.title}
                    onChange={(e) => setPollData({ ...pollData, title: e.target.value })}
                    maxLength={100}
                  />
                  <p className="text-xs text-muted-foreground">
                    {pollData.title.length}/100 caracteres
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="poll-description">Descripción</Label>
                  <Textarea
                    id="poll-description"
                    placeholder="Añade contexto a tu encuesta..."
                    value={pollData.description}
                    onChange={(e) => setPollData({ ...pollData, description: e.target.value })}
                    maxLength={280}
                    rows={3}
                  />
                  <p className="text-xs text-muted-foreground">
                    {pollData.description.length}/280 caracteres
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Categoría</Label>
                  <Select value={pollData.category} onValueChange={(value) => setPollData({ ...pollData, category: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category.value} value={category.value}>
                          {category.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label>Opciones *</Label>
                    {pollData.options.length < 6 && (
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addPollOption}
                      >
                        <Plus className="w-4 h-4 mr-2" />
                        Añadir opción
                      </Button>
                    )}
                  </div>

                  {pollData.options.map((option, index) => (
                    <div key={option.id} className="flex items-center space-x-2">
                      <div className="flex-1 space-y-2">
                        <Input
                          placeholder={`Opción ${index + 1}`}
                          value={option.text}
                          onChange={(e) => updatePollOption(option.id, 'text', e.target.value)}
                          maxLength={50}
                        />
                        <ImageUploadButton
                          onImageUpload={(url) => updatePollOption(option.id, 'imageUrl', url)}
                          onImageRemove={() => updatePollOption(option.id, 'imageUrl', '')}
                          currentImage={option.imageUrl}
                          placeholder={`Imagen para opción ${index + 1}`}
                          className="mt-2"
                        />
                      </div>
                      {pollData.options.length > 2 && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          onClick={() => removePollOption(option.id)}
                          className="text-destructive hover:text-destructive"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  ))}
                </div>

                <div className="flex items-center justify-between">
                  <div className="flex gap-2">
                    {/* Chat Streaming con Rayo ⚡ */}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowRayoModal(true)}
                      className="flex items-center gap-2 bg-gradient-to-r from-blue-50 to-purple-50 border-blue-200 hover:from-blue-100 hover:to-purple-100 text-blue-700"
                      disabled={!isPro}
                    >
                      <Sparkles className="w-4 h-4" />
                      Chat con Rayo ⚡
                      {isPro && <Crown className="w-3 h-3 text-yellow-500" />}
                    </Button>

                    {/* Analytics Avanzados */}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowAnalyticsModal(true)}
                      className="flex items-center gap-2 bg-gradient-to-r from-purple-50 to-pink-50 border-purple-200 hover:from-purple-100 hover:to-pink-100 text-purple-700"
                      disabled={!isPro}
                    >
                      <BarChart3 className="w-4 h-4" />
                      Analytics ⚡
                      {isPro && <Crown className="w-3 h-3 text-yellow-500" />}
                    </Button>
                  </div>
                  
                  <Button
                    onClick={handleCreatePoll}
                    className="gradient-primary text-white"
                    disabled={isLoading}
                  >
                    {isLoading ? "Creando encuesta..." : "Crear Encuesta"}
                  </Button>
                </div>
              </TabsContent>

              {/* Versus Form */}
              <TabsContent value="versus" className="space-y-4 mt-6">
                <div className="space-y-2">
                  <Label htmlFor="versus-title">Título *</Label>
                  <Input
                    id="versus-title"
                    placeholder="¿Quién ganaría en...?"
                    value={versusData.title}
                    onChange={(e) => setVersusData({ ...versusData, title: e.target.value })}
                    maxLength={100}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="versus-description">Descripción</Label>
                  <Textarea
                    id="versus-description"
                    placeholder="Describe la batalla épica..."
                    value={versusData.description}
                    onChange={(e) => setVersusData({ ...versusData, description: e.target.value })}
                    maxLength={280}
                    rows={3}
                  />
                </div>

                <div className="space-y-2">
                  <Label>Categoría</Label>
                  <Select value={versusData.category} onValueChange={(value) => setVersusData({ ...versusData, category: value })}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category.value} value={category.value}>
                          {category.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Opción 1 *</Label>
                    <Input
                      placeholder="Primera opción"
                      value={versusData.option1.text}
                      onChange={(e) => setVersusData({ 
                        ...versusData, 
                        option1: { ...versusData.option1, text: e.target.value }
                      })}
                      maxLength={50}
                    />
                    <ImageUploadButton
                      onImageUpload={(url) => setVersusData({
                        ...versusData,
                        option1: { ...versusData.option1, imageUrl: url }
                      })}
                      onImageRemove={() => setVersusData({
                        ...versusData,
                        option1: { ...versusData.option1, imageUrl: '' }
                      })}
                      currentImage={versusData.option1.imageUrl}
                      placeholder="Imagen para opción 1"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Opción 2 *</Label>
                    <Input
                      placeholder="Segunda opción"
                      value={versusData.option2.text}
                      onChange={(e) => setVersusData({ 
                        ...versusData, 
                        option2: { ...versusData.option2, text: e.target.value }
                      })}
                      maxLength={50}
                    />
                    <ImageUploadButton
                      onImageUpload={(url) => setVersusData({
                        ...versusData,
                        option2: { ...versusData.option2, imageUrl: url }
                      })}
                      onImageRemove={() => setVersusData({
                        ...versusData,
                        option2: { ...versusData.option2, imageUrl: '' }
                      })}
                      currentImage={versusData.option2.imageUrl}
                      placeholder="Imagen para opción 2"
                    />
                  </div>
                </div>

                <Button
                  onClick={handleCreateVersus}
                  className="w-full gradient-accent text-white"
                  disabled={isLoading}
                >
                  {isLoading ? "Creando versus..." : "Crear Versus"}
                </Button>
              </TabsContent>
            </Tabs>
          </div>

          {/* Preview Panel */}
          {showPreview && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-medium text-muted-foreground">Vista Previa</h3>
              </div>
              {contentType === 'poll' ? <PreviewPoll /> : <PreviewVersus />}
            </div>
          )}
        </div>
      </DialogContent>
      
      {/* Rayo ⚡ Streaming Chat */}
      <RayoStreamingChat
        isOpen={showRayoModal}
        onClose={() => setShowRayoModal(false)}
        onSuggestionUsed={handleApplyRayoSuggestion}
      />

      {/* Rayo ⚡ Analytics Modal */}
      <RayoAnalyticsModal
        isOpen={showAnalyticsModal}
        onClose={() => setShowAnalyticsModal(false)}
        pollData={{
          title: pollData.title,
          description: pollData.description,
          options: pollData.options.map(o => o.text).filter(t => t.trim()),
          category: pollData.category
        }}
      />
    </Dialog>
  );
};