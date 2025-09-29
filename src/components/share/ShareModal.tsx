import React, { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { 
  Share2, 
  Copy, 
  MessageCircle, 
  Send, 
  Linkedin, 
  Facebook,
  Twitter,
  Smartphone,
  Users
} from 'lucide-react';
import { useShare } from '@/hooks/useShare';
import { toast } from '@/hooks/use-toast';
import { useAuth } from '@/contexts/AuthContext';
import { SearchModal } from '@/components/search/SearchModal';
import { useMessages } from '@/hooks/useMessages';

interface ShareModalProps {
  pollId: string;
  title: string;
  description?: string;
  children?: React.ReactNode;
}

export const ShareModal: React.FC<ShareModalProps> = ({ 
  pollId, 
  title, 
  description,
  children 
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showUserSearch, setShowUserSearch] = useState(false);
  const [sendingMessage, setSendingMessage] = useState(false);
  const { user } = useAuth();
  const { sendMessage } = useMessages();
  const { 
    isSharing, 
    shareWithWebAPI, 
    copyToClipboard, 
    shareToSocialMedia, 
    getShareUrl,
    hasWebShareAPI 
  } = useShare();

  const shareUrl = getShareUrl(pollId);

  const handleNativeShare = async () => {
    const success = await shareWithWebAPI({ pollId, title, description });
    if (success) {
      setIsOpen(false);
    }
  };

  const handleCopyLink = async () => {
    await copyToClipboard(pollId, title, description);
  };

  const handleSocialShare = async (platform: string) => {
    await shareToSocialMedia(platform, { pollId, title, description });
  };

  const handleSendMessage = async (recipientId: string) => {
    if (!user) {
      toast({
        title: "Error",
        description: "Debes iniciar sesión para enviar mensajes",
        variant: "destructive"
      });
      return;
    }

    try {
      setSendingMessage(true);
      const message = `¡Te compartí esta encuesta! "${title}" - ¡Ve y vota!`;
      
      await sendMessage(recipientId, message, 'poll_reference', pollId);
      
      toast({
        title: "¡Mensaje enviado!",
        description: "La encuesta ha sido compartida por mensaje privado"
      });
      
      setShowUserSearch(false);
      setIsOpen(false);
    } catch (error) {
      console.error('Error sending message:', error);
      toast({
        title: "Error",
        description: "No se pudo enviar el mensaje. Inténtalo de nuevo.",
        variant: "destructive"
      });
    } finally {
      setSendingMessage(false);
    }
  };

  const socialPlatforms = [
    {
      name: 'WhatsApp',
      key: 'whatsapp',
      icon: MessageCircle,
      color: 'hover:bg-green-50 hover:text-green-600',
      bgColor: 'bg-green-500'
    },
    {
      name: 'Twitter',
      key: 'twitter', 
      icon: Twitter,
      color: 'hover:bg-blue-50 hover:text-blue-600',
      bgColor: 'bg-blue-500'
    },
    {
      name: 'Facebook',
      key: 'facebook',
      icon: Facebook,
      color: 'hover:bg-blue-50 hover:text-blue-700',
      bgColor: 'bg-blue-700'
    },
    {
      name: 'Telegram',
      key: 'telegram',
      icon: Send,
      color: 'hover:bg-blue-50 hover:text-blue-500',
      bgColor: 'bg-blue-500'
    },
    {
      name: 'LinkedIn',
      key: 'linkedin',
      icon: Linkedin,
      color: 'hover:bg-blue-50 hover:text-blue-800',
      bgColor: 'bg-blue-800'
    }
  ];

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {children || (
          <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-foreground">
            <Share2 className="w-4 h-4" />
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-w-md" aria-describedby="share-modal-description">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Share2 className="w-5 h-5" />
            <span>Compartir encuesta</span>
          </DialogTitle>
          <DialogDescription id="share-modal-description">
            Comparte esta encuesta con tus amigos y redes sociales para obtener más votos
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Native Share (Mobile) */}
          {hasWebShareAPI && (
            <>
              <div className="space-y-3">
                <Button
                  onClick={handleNativeShare}
                  disabled={isSharing}
                  className="w-full bg-primary hover:bg-primary/90"
                  size="lg"
                >
                  <Smartphone className="w-5 h-5 mr-2" />
                  {isSharing ? 'Compartiendo...' : 'Compartir'}
                </Button>
              </div>
              
              <div className="relative">
                <div className="absolute inset-0 flex items-center">
                  <Separator className="w-full" />
                </div>
                <div className="relative flex justify-center text-xs uppercase">
                  <span className="bg-background px-2 text-muted-foreground">
                    O elige una opción
                  </span>
                </div>
              </div>
            </>
          )}

          {/* Send Private Message */}
          {user && (
            <div className="space-y-3">
              <Label className="text-sm font-medium">
                Enviar por mensaje privado
              </Label>
              <Button
                onClick={() => setShowUserSearch(true)}
                disabled={sendingMessage}
                variant="outline"
                className="w-full flex items-center justify-center space-x-2 h-12 hover:bg-primary/5 hover:text-primary"
              >
                <div className="w-6 h-6 rounded-full bg-primary flex items-center justify-center">
                  <Users className="w-3 h-3 text-white" />
                </div>
                <span className="text-sm font-medium">
                  {sendingMessage ? 'Enviando...' : 'Compartir por mensaje'}
                </span>
              </Button>
            </div>
          )}

          {/* Copy Link */}
          <div className="space-y-3">
            <Label htmlFor="shareUrl" className="text-sm font-medium">
              Enlace de la encuesta
            </Label>
            <div className="flex space-x-2">
              <Input
                id="shareUrl"
                value={shareUrl}
                readOnly
                className="flex-1 text-sm"
              />
              <Button 
                onClick={handleCopyLink}
                variant="outline"
                size="sm"
                className="px-3"
              >
                <Copy className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Social Media Options */}
          <div className="space-y-3">
            <Label className="text-sm font-medium">
              Compartir en redes sociales
            </Label>
            <div className="grid grid-cols-2 gap-2">
              {socialPlatforms.map((platform) => {
                const IconComponent = platform.icon;
                return (
                  <Button
                    key={platform.key}
                    onClick={() => handleSocialShare(platform.key)}
                    variant="outline"
                    className={`flex items-center justify-start space-x-2 h-12 ${platform.color}`}
                  >
                    <div className={`w-6 h-6 rounded-full ${platform.bgColor} flex items-center justify-center`}>
                      <IconComponent className="w-3 h-3 text-white" />
                    </div>
                    <span className="text-sm font-medium">{platform.name}</span>
                  </Button>
                );
              })}
            </div>
          </div>

          {/* Poll Preview */}
          <div className="bg-muted/30 rounded-lg p-4 space-y-2">
            <h4 className="font-medium text-sm text-foreground line-clamp-2">
              {title}
            </h4>
            {description && (
              <p className="text-xs text-muted-foreground line-clamp-2">
                {description}
              </p>
            )}
            <p className="text-xs text-muted-foreground">
              FlashPolls • Encuesta interactiva
            </p>
          </div>
        </div>
      </DialogContent>
      
      {/* User Search Modal for Messaging */}
      <SearchModal
        open={showUserSearch}
        onClose={() => setShowUserSearch(false)}
        onUserMessage={handleSendMessage}
        onVote={() => {}}
        onLike={() => {}}
        onComment={() => {}}
        onShare={() => {}}
        initialTab="users"
      />
    </Dialog>
  );
};