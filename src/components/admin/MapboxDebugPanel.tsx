import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { CheckCircle, XCircle, Loader2, MapPin, Eye } from 'lucide-react';

export const MapboxDebugPanel: React.FC = () => {
  const [testing, setTesting] = useState(false);
  const [tokenStatus, setTokenStatus] = useState<{
    hasToken: boolean;
    tokenPreview: string;
    isValid: boolean;
    error?: string;
  } | null>(null);

  const testMapboxConfiguration = async () => {
    setTesting(true);
    setTokenStatus(null);

    try {
      console.log('🔍 Probando configuración de Mapbox...');
      
      // Test 1: Get token from edge function
      const { data, error } = await supabase.functions.invoke('get-mapbox-token');
      
      if (error) {
        setTokenStatus({
          hasToken: false,
          tokenPreview: '',
          isValid: false,
          error: `Error en Edge Function: ${error.message}`
        });
        return;
      }

      if (!data?.success || !data?.token) {
        setTokenStatus({
          hasToken: false,
          tokenPreview: '',
          isValid: false,
          error: 'Token no configurado en los secretos de Supabase'
        });
        return;
      }

      const token = data.token;
      const tokenPreview = `${token.substring(0, 8)}...${token.substring(token.length - 8)}`;
      
      // Test 2: Validate token format
      const isValidFormat = token.startsWith('pk.') && token.length > 20;
      
      if (!isValidFormat) {
        setTokenStatus({
          hasToken: true,
          tokenPreview,
          isValid: false,
          error: 'Token no tiene formato válido de Mapbox (debe empezar con pk.)'
        });
        return;
      }

      // Test 3: Make a test request to Mapbox API
      try {
        const testResponse = await fetch(`https://api.mapbox.com/geocoding/v5/mapbox.places/test.json?access_token=${token}&limit=1`);
        
        if (testResponse.status === 401) {
          setTokenStatus({
            hasToken: true,
            tokenPreview,
            isValid: false,
            error: 'Token inválido o expirado'
          });
          return;
        }

        if (testResponse.status === 403) {
          setTokenStatus({
            hasToken: true,
            tokenPreview,
            isValid: false,
            error: 'Token válido pero sin permisos necesarios'
          });
          return;
        }

        if (testResponse.ok) {
          setTokenStatus({
            hasToken: true,
            tokenPreview,
            isValid: true
          });
        } else {
          setTokenStatus({
            hasToken: true,
            tokenPreview,
            isValid: false,
            error: `API devolvió código: ${testResponse.status}`
          });
        }

      } catch (apiError) {
        setTokenStatus({
          hasToken: true,
          tokenPreview,
          isValid: false,
          error: `Error conectando con Mapbox API: ${apiError instanceof Error ? apiError.message : 'Error desconocido'}`
        });
      }

    } catch (err) {
      setTokenStatus({
        hasToken: false,
        tokenPreview: '',
        isValid: false,
        error: `Error general: ${err instanceof Error ? err.message : 'Error desconocido'}`
      });
    } finally {
      setTesting(false);
    }
  };

  const openMapboxDashboard = () => {
    window.open('https://account.mapbox.com/access-tokens/', '_blank');
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <MapPin className="h-5 w-5" />
          Configuración de Mapbox
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between">
          <Button 
            onClick={testMapboxConfiguration} 
            disabled={testing}
            className="flex items-center gap-2"
          >
            {testing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Probando...
              </>
            ) : (
              'Probar Configuración'
            )}
          </Button>
          
          <Button
            variant="outline"
            onClick={openMapboxDashboard}
            className="flex items-center gap-2"
          >
            <Eye className="h-4 w-4" />
            Ver Tokens Mapbox
          </Button>
        </div>

        {tokenStatus && (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              {tokenStatus.hasToken ? (
                <Badge variant="outline" className="flex items-center gap-1">
                  <CheckCircle className="h-3 w-3 text-green-500" />
                  Token encontrado
                </Badge>
              ) : (
                <Badge variant="destructive" className="flex items-center gap-1">
                  <XCircle className="h-3 w-3" />
                  Sin token
                </Badge>
              )}
            </div>

            {tokenStatus.tokenPreview && (
              <div className="text-sm text-muted-foreground">
                <strong>Token:</strong> {tokenStatus.tokenPreview}
              </div>
            )}

            <div className="flex items-center gap-2">
              {tokenStatus.isValid ? (
                <Badge className="flex items-center gap-1">
                  <CheckCircle className="h-3 w-3" />
                  Token válido
                </Badge>
              ) : (
                <Badge variant="destructive" className="flex items-center gap-1">
                  <XCircle className="h-3 w-3" />
                  Token inválido
                </Badge>
              )}
            </div>

            {tokenStatus.error && (
              <div className="p-3 bg-destructive/10 border border-destructive/20 rounded-md">
                <p className="text-sm text-destructive">{tokenStatus.error}</p>
              </div>
            )}

            {tokenStatus.isValid && (
              <div className="p-3 bg-green-50 border border-green-200 rounded-md">
                <p className="text-sm text-green-700">
                  ✅ Configuración correcta. El mapa debería funcionar.
                </p>
              </div>
            )}
          </div>
        )}

        <div className="mt-4 p-3 bg-muted rounded-md text-sm">
          <h4 className="font-semibold mb-2">Instrucciones:</h4>
          <ol className="list-decimal list-inside space-y-1 text-muted-foreground">
            <li>Ve a <a href="https://account.mapbox.com" target="_blank" rel="noopener noreferrer" className="text-primary hover:underline">account.mapbox.com</a></li>
            <li>Copia tu token público (empieza con pk.)</li>
            <li>Ve a Supabase Edge Function Secrets</li>
            <li>Añade el secreto MAPBOX_PUBLIC_TOKEN con tu token</li>
          </ol>
        </div>
      </CardContent>
    </Card>
  );
};