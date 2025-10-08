import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Checkbox } from '@/components/ui/checkbox';
import { Eye, EyeOff, Mail, Lock, User, Zap } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/hooks/use-toast';
import { Separator } from '@/components/ui/separator';
import { LEGAL_CONFIG } from '@/config/legal';
import { Link } from 'react-router-dom';

interface UnifiedAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onGuestContinue: () => void;
}

export const UnifiedAuthModal = ({ isOpen, onClose, onGuestContinue }: UnifiedAuthModalProps) => {
  const [activeTab, setActiveTab] = useState<string>('signin');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [termsAccepted, setTermsAccepted] = useState(false);
  const { signIn, signUp, sendMagicLink } = useAuth();
  const { toast } = useToast();

  const [formData, setFormData] = useState({
    email: '',
    password: '',
    confirmPassword: '',
    username: ''
  });

  const handleInputChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const { error } = await signIn(formData.email, formData.password);
      if (error) {
        toast({
          title: "Error de inicio de sesión",
          description: error.message,
          variant: "destructive"
        });
      } else {
        toast({
          title: "¡Bienvenido de vuelta!",
          description: "Has iniciado sesión correctamente"
        });
        onClose();
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Ha ocurrido un error inesperado",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleSignUp = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!termsAccepted) {
      toast({
        title: "Error",
        description: "Debes aceptar los términos y la política de privacidad",
        variant: "destructive"
      });
      return;
    }
    
    if (formData.password !== formData.confirmPassword) {
      toast({
        title: "Error",
        description: "Las contraseñas no coinciden",
        variant: "destructive"
      });
      return;
    }

    if (formData.password.length < 8) {
      toast({
        title: "Contraseña débil",
        description: "La contraseña debe tener al menos 8 caracteres, una mayúscula, un número y un carácter especial",
        variant: "destructive"
      });
      return;
    }
    
    // Basic password strength check
    const hasUpperCase = /[A-Z]/.test(formData.password);
    const hasNumber = /[0-9]/.test(formData.password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(formData.password);
    
    if (!hasUpperCase || !hasNumber || !hasSpecialChar) {
      toast({
        title: "Contraseña débil",
        description: "La contraseña debe incluir mayúsculas, números y caracteres especiales (!@#$%^&*)",
        variant: "destructive"
      });
      return;
    }

    setIsLoading(true);
    
    try {
      const { error } = await signUp(formData.email, formData.password, formData.username);
      if (error) {
        toast({
          title: "Error de registro",
          description: error.message,
          variant: "destructive"
        });
      } else {
        toast({
          title: "¡Cuenta creada!",
          description: "Revisa tu email para verificar tu cuenta"
        });
        onClose();
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Ha ocurrido un error inesperado",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleMagicLink = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const { error } = await sendMagicLink(formData.email);
      if (error) {
        toast({
          title: "Error",
          description: error.message,
          variant: "destructive"
        });
      } else {
        toast({
          title: "¡Link mágico enviado!",
          description: "Revisa tu email para acceder sin contraseña"
        });
        onClose();
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Ha ocurrido un error inesperado",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md" aria-describedby="auth-modal-description">
        <DialogHeader>
          <DialogTitle className="flex items-center justify-center gap-3 text-2xl">
            <img src="/logo.png" alt="FlashPolls" className="w-8 h-8" />
            <span className="bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent">
              FlashPolls
            </span>
          </DialogTitle>
        </DialogHeader>
        <div id="auth-modal-description" className="sr-only">
          Modal de autenticación para iniciar sesión o crear cuenta en FlashPolls
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="signin">Iniciar</TabsTrigger>
            <TabsTrigger value="signup">Crear Cuenta</TabsTrigger>
            <TabsTrigger value="magic">Link Mágico</TabsTrigger>
          </TabsList>

          {/* Sign In Tab */}
          <TabsContent value="signin" className="space-y-4 mt-6">
            <form onSubmit={handleSignIn} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="email-signin">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    id="email-signin"
                    type="email"
                    placeholder="tu@email.com"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password-signin">Contraseña</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    id="password-signin"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => handleInputChange('password', e.target.value)}
                    className="pl-10 pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button 
                type="submit" 
                className="w-full gradient-primary text-white"
                disabled={isLoading}
              >
                {isLoading ? "Iniciando..." : "Iniciar Sesión"}
              </Button>
            </form>
          </TabsContent>

          {/* Sign Up Tab */}
          <TabsContent value="signup" className="space-y-4 mt-6">
            <form onSubmit={handleSignUp} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="username-signup">Nombre de usuario</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    id="username-signup"
                    type="text"
                    placeholder="tu_usuario"
                    value={formData.username}
                    onChange={(e) => handleInputChange('username', e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email-signup">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    id="email-signup"
                    type="email"
                    placeholder="tu@email.com"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="password-signup">Contraseña</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    id="password-signup"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={formData.password}
                    onChange={(e) => handleInputChange('password', e.target.value)}
                    className="pl-10 pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-password">Confirmar contraseña</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    id="confirm-password"
                    type={showPassword ? "text" : "password"}
                    placeholder="••••••••"
                    value={formData.confirmPassword}
                    onChange={(e) => handleInputChange('confirmPassword', e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              {/* Terms and Privacy Consent */}
              <div className="flex items-start space-x-3 p-3 bg-muted/30 rounded-lg">
                <Checkbox
                  id="terms-consent"
                  checked={termsAccepted}
                  onCheckedChange={(checked) => setTermsAccepted(checked as boolean)}
                />
                <div className="text-xs text-muted-foreground leading-relaxed">
                  <Label htmlFor="terms-consent" className="cursor-pointer">
                    Al continuar, acepto los{' '}
                    <Link 
                      to={LEGAL_CONFIG.urls.terms} 
                      className="text-primary hover:underline"
                      target="_blank"
                    >
                      Términos del servicio
                    </Link>
                    {' '}y la{' '}
                    <Link 
                      to={LEGAL_CONFIG.urls.privacy} 
                      className="text-primary hover:underline"
                      target="_blank"
                    >
                      Política de privacidad
                    </Link>
                    {' '}de FlashPolls.
                  </Label>
                </div>
              </div>

              <Button 
                type="submit" 
                className="w-full gradient-accent text-white"
                disabled={isLoading || !termsAccepted}
              >
                {isLoading ? "Creando cuenta..." : "Crear Cuenta"}
              </Button>
            </form>
          </TabsContent>

          {/* Magic Link Tab */}
          <TabsContent value="magic" className="space-y-4 mt-6">
            <form onSubmit={handleMagicLink} className="space-y-4">
              <div className="text-center space-y-2">
                <Zap className="w-8 h-8 text-accent mx-auto" />
                <p className="text-sm text-muted-foreground">
                  Te enviaremos un link mágico para acceder sin contraseña
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="email-magic">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
                  <Input
                    id="email-magic"
                    type="email"
                    placeholder="tu@email.com"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              <Button 
                type="submit" 
                className="w-full gradient-brand text-white"
                disabled={isLoading}
              >
                {isLoading ? "Enviando..." : "Enviar Link Mágico"}
              </Button>
            </form>
          </TabsContent>
        </Tabs>

        <Separator className="my-6" />

        <div className="space-y-3">
          <Button
            variant="outline"
            className="w-full"
            onClick={onGuestContinue}
          >
            Continuar como Invitado
          </Button>
          
          <p className="text-center text-xs text-muted-foreground">
            Como invitado puedes votar hasta 10 veces por día
          </p>
          
          <div className="text-center text-xs text-muted-foreground border-t border-border/50 pt-3">
            Al usar FlashPolls, aceptas nuestros{' '}
            <Link to={LEGAL_CONFIG.urls.terms} className="text-primary hover:underline">
              Términos
            </Link>
            {' '}y{' '}
            <Link to={LEGAL_CONFIG.urls.privacy} className="text-primary hover:underline">
              Privacidad
            </Link>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};