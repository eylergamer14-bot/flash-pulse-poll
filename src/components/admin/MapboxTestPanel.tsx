import React from 'react';
import { MapDebugPanel } from '@/components/map/MapDebugPanel';
import { GlobalPollMap } from '@/components/map/GlobalPollMap';
import { MapboxTestDataPanel } from './MapboxTestDataPanel';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';

export const MapboxTestPanel: React.FC = () => {
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>🗺️ Prueba de Mapa Global</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground mb-4">
            Esta es una vista de prueba del mapa global. Si no se carga correctamente, 
            usa la herramienta de diagnóstico abajo para identificar el problema.
          </p>
          <GlobalPollMap />
        </CardContent>
      </Card>
      
      <MapboxTestDataPanel />
      
      <MapDebugPanel />
    </div>
  );
};