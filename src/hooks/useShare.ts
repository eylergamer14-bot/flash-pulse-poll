import { useState } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { toast } from '@/hooks/use-toast';

interface ShareData {
  pollId: string;
  title: string;
  description?: string;
}

export const useShare = () => {
  const [isSharing, setIsSharing] = useState(false);

  const getShareUrl = (pollId: string) => {
    const baseUrl = window.location.origin;
    return `${baseUrl}/poll/${pollId}`;
  };

  const getShareText = (title: string, description?: string) => {
    const text = description 
      ? `${title} - ${description}`
      : title;
    return `${text} ¡Vota en FlashPolls! 📊`;
  };

  const trackShare = async (pollId: string, platform: string) => {
    try {
      // Update shares count in polls table
      const { error } = await supabase
        .from('polls')
        .update({ 
          shares_count: supabase.rpc('increment_shares_count', { poll_id: pollId })
        })
        .eq('id', pollId);

      if (error) {
        console.error('Error tracking share:', error);
      }
    } catch (error) {
      console.error('Error tracking share:', error);
    }
  };

  const shareWithWebAPI = async ({ pollId, title, description }: ShareData) => {
    if (!navigator.share) {
      return false;
    }

    setIsSharing(true);
    try {
      await navigator.share({
        title: getShareText(title, description),
        text: description || title,
        url: getShareUrl(pollId)
      });

      await trackShare(pollId, 'web_share_api');
      
      toast({
        title: "¡Compartido!",
        description: "La encuesta se ha compartido correctamente"
      });
      
      return true;
    } catch (error) {
      // User canceled sharing or error occurred
      if (error instanceof Error && error.name !== 'AbortError') {
        console.error('Error sharing:', error);
        toast({
          title: "Error",
          description: "No se pudo compartir la encuesta",
          variant: "destructive"
        });
      }
      return false;
    } finally {
      setIsSharing(false);
    }
  };

  const copyToClipboard = async (pollId: string, title: string, description?: string) => {
    const url = getShareUrl(pollId);
    const text = `${getShareText(title, description)}\n\n${url}`;

    try {
      await navigator.clipboard.writeText(text);
      await trackShare(pollId, 'clipboard');
      
      toast({
        title: "¡Copiado!",
        description: "El enlace se ha copiado al portapapeles"
      });
      
      return true;
    } catch (error) {
      console.error('Error copying to clipboard:', error);
      toast({
        title: "Error",
        description: "No se pudo copiar el enlace",
        variant: "destructive"
      });
      return false;
    }
  };

  const shareToSocialMedia = async (platform: string, { pollId, title, description }: ShareData) => {
    const url = getShareUrl(pollId);
    const text = getShareText(title, description);
    
    let shareUrl = '';
    
    switch (platform) {
      case 'twitter':
        shareUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(text)}&url=${encodeURIComponent(url)}`;
        break;
      case 'facebook':
        shareUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}&quote=${encodeURIComponent(text)}`;
        break;
      case 'whatsapp':
        shareUrl = `https://wa.me/?text=${encodeURIComponent(`${text}\n\n${url}`)}`;
        break;
      case 'telegram':
        shareUrl = `https://t.me/share/url?url=${encodeURIComponent(url)}&text=${encodeURIComponent(text)}`;
        break;
      case 'linkedin':
        shareUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}&title=${encodeURIComponent(title)}&summary=${encodeURIComponent(description || title)}`;
        break;
      default:
        return false;
    }

    try {
      window.open(shareUrl, '_blank', 'width=600,height=400,scrollbars=yes,resizable=yes');
      await trackShare(pollId, platform);
      
      toast({
        title: "¡Compartiendo!",
        description: `Se ha abierto ${platform} para compartir`
      });
      
      return true;
    } catch (error) {
      console.error(`Error sharing to ${platform}:`, error);
      toast({
        title: "Error",
        description: `No se pudo compartir en ${platform}`,
        variant: "destructive"
      });
      return false;
    }
  };

  return {
    isSharing,
    shareWithWebAPI,
    copyToClipboard,
    shareToSocialMedia,
    getShareUrl,
    getShareText,
    hasWebShareAPI: !!navigator.share
  };
};