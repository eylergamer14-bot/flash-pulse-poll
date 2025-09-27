import React, { useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { supabase } from '@/integrations/supabase/client';
import { RefreshCw, CheckCircle, XCircle, AlertCircle, ExternalLink } from 'lucide-react';

interface DebugStatus {
  step: string;
  status: 'pending' | 'success' | 'error' | 'warning';
  message: string;
  details?: any;
}

export const MapDebugPanel: React.FC = () => {
  const [debugging, setDebugging] = useState(false);
  const [debugSteps, setDebugSteps] = useState<DebugStatus[]>([]);

  const addDebugStep = (step: string, status: DebugStatus['status'], message: string, details?: any) => {
    setDebugSteps(prev => [...prev, { step, status, message, details }]);
  };

  const runDiagnostics = async () => {
    setDebugging(true);
    setDebugSteps([]);

    try {
      // Step 1: Check Mapbox token
      addDebugStep('token', 'pending', 'Verificando token de Mapbox...');
      
      const { data: tokenData, error: tokenError } = await supabase.functions.invoke('get-mapbox-token');
      
      if (tokenError) {
        addDebugStep('token', 'error', `Error obteniendo token: ${tokenError.message}`, tokenError);
        return;
      }
      
      if (!tokenData?.success || !tokenData?.token) {
        addDebugStep('token', 'error', 'Token no configurado o inválido', tokenData);
        return;
      }
      
      addDebugStep('token', 'success', `Token recibido (${tokenData.token.substring(0, 8)}...)`, tokenData);

      // Step 2: Test Mapbox API directly
      addDebugStep('api', 'pending', 'Probando API de Mapbox...');
      
      try {
        const testResponse = await fetch(`https://api.mapbox.com/styles/v1/mapbox/light-v11?access_token=${tokenData.token}`);
        
        if (testResponse.ok) {
          addDebugStep('api', 'success', 'API de Mapbox responde correctamente');
        } else {
          const errorText = await testResponse.text();
          addDebugStep('api', 'error', `Error API: ${testResponse.status} - ${errorText}`);
          return;
        }
      } catch (apiError) {
        addDebugStep('api', 'error', `Error conectando con Mapbox: ${apiError}`);
        return;
      }

      // Step 3: Check global poll data
      addDebugStep('data', 'pending', 'Verificando datos de encuesta global...');
      
      const { data: globalPoll, error: pollError } = await supabase.rpc('get_current_global_poll');
      
      if (pollError) {
        addDebugStep('data', 'warning', `Error obteniendo encuesta: ${pollError.message}`, pollError);
      } else if (!globalPoll || globalPoll.length === 0) {
        addDebugStep('data', 'warning', 'No hay encuesta global activa');
      } else {
        addDebugStep('data', 'success', `Encuesta encontrada: ${globalPoll[0].title}`, globalPoll[0]);
        
        // Check votes with location
        const { data: votes, error: votesError } = await supabase
          .from('votes')
          .select('id, latitude, longitude, country_code, city')
          .eq('poll_id', globalPoll[0].id)
          .not('latitude', 'is', null)
          .not('longitude', 'is', null);
        
        if (votesError) {
          addDebugStep('votes', 'warning', `Error obteniendo votos: ${votesError.message}`);
        } else {
          addDebugStep('votes', 'success', `${votes?.length || 0} votos con ubicación encontrados`);
        }
      }

      // Step 4: Check container dimensions
      addDebugStep('container', 'pending', 'Verificando contenedor del mapa...');
      
      const mapContainer = document.querySelector('[data-map-container]') as HTMLElement;
      if (mapContainer) {
        const rect = mapContainer.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          addDebugStep('container', 'success', `Contenedor: ${Math.round(rect.width)}x${Math.round(rect.height)}px`);
        } else {
          addDebugStep('container', 'error', 'Contenedor sin dimensiones válidas');
        }
      } else {
        addDebugStep('container', 'warning', 'Contenedor del mapa no encontrado');
      }

      // Step 5: Check Mapbox GL JS
      addDebugStep('mapbox-gl', 'pending', 'Verificando Mapbox GL JS...');
      
      try {
        const mapboxgl = await import('mapbox-gl');
        addDebugStep('mapbox-gl', 'success', `Mapbox GL JS v${mapboxgl.default.version} cargado`);
      } catch (glError) {
        addDebugStep('mapbox-gl', 'error', `Error cargando Mapbox GL JS: ${glError}`);
      }

    } catch (error) {
      addDebugStep('general', 'error', `Error general: ${error}`);
    } finally {
      setDebugging(false);
    }
  };

  const getStatusIcon = (status: DebugStatus['status']) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'error':
        return <XCircle className="h-4 w-4 text-red-500" />;
      case 'warning':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      case 'pending':
        return <RefreshCw className="h-4 w-4 text-blue-500 animate-spin" />;
    }
  };

  const getStatusBadge = (status: DebugStatus['status']) => {
    const variants = {
      success: 'default',
      error: 'destructive',
      warning: 'secondary',
      pending: 'outline'
    } as const;
    
    return (
      <Badge variant={variants[status]} className="ml-2">
        {status}
      </Badge>
    );
  };

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            🔧 Diagnóstico del Mapa
          </CardTitle>
          <div className="flex gap-2">
            <Button 
              onClick={runDiagnostics} 
              disabled={debugging}
              size="sm"
            >
              {debugging ? (
                <>
                  <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                  Verificando...
                </>
              ) : (
                'Ejecutar Diagnóstico'
              )}
            </Button>
            <Button 
              variant="outline" 
              size="sm"
              onClick={() => window.open('https://docs.mapbox.com/help/troubleshooting/', '_blank')}
            >
              <ExternalLink className="h-4 w-4 mr-2" />
              Docs Mapbox
            </Button>
          </div>
        </div>
      </CardHeader>
      
      <CardContent>
        {debugSteps.length === 0 ? (
          <p className="text-muted-foreground text-center py-4">
            Ejecuta el diagnóstico para verificar la configuración del mapa
          </p>
        ) : (
          <div className="space-y-3">
            {debugSteps.map((step, index) => (
              <div key={index} className="flex items-start gap-3 p-3 rounded-lg border">
                {getStatusIcon(step.status)}
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium">{step.step}</span>
                    {getStatusBadge(step.status)}
                  </div>
                  <p className="text-sm text-muted-foreground mt-1">
                    {step.message}
                  </p>
                  {step.details && (
                    <details className="mt-2">
                      <summary className="text-xs text-muted-foreground cursor-pointer">
                        Ver detalles
                      </summary>
                      <pre className="text-xs bg-muted p-2 rounded mt-1 overflow-auto max-h-32">
                        {JSON.stringify(step.details, null, 2)}
                      </pre>
                    </details>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
};