import { LegalPage } from '@/components/legal/LegalPage';
import { LEGAL_PAGES } from '@/config/legal';

export default function Privacidad() {
  return (
    <LegalPage 
      title={LEGAL_PAGES.privacidad.title}
      lastUpdated={LEGAL_PAGES.privacidad.lastUpdated}
    >
      <div className="space-y-6">
        <section>
          <h2 className="text-xl font-semibold mb-3">Datos que recopilamos</h2>
          <ul className="list-disc list-inside space-y-2">
            <li><strong>Cuenta:</strong> email, nombre de usuario, avatar.</li>
            <li><strong>Uso:</strong> votos, comentarios, encuestas creadas.</li>
            <li><strong>Dispositivo/telemetría:</strong> IP general, tipo de dispositivo, ID de sesión (para seguridad y prevención de fraude).</li>
            <li>Cookies/localStorage para mantener sesión y preferencias.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Base legal y finalidades</h2>
          <ul className="list-disc list-inside space-y-2">
            <li>Ejecución del servicio (crear/participar en encuestas).</li>
            <li>Interés legítimo (seguridad, prevención de abuso, analítica básica).</li>
            <li>Consentimiento (notificaciones, marketing opcional).</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Terceros y subencargados</h2>
          <ul className="list-disc list-inside space-y-2">
            <li>Supabase (backend y base de datos).</li>
            <li>Mapbox (mapas globales), si corresponde.</li>
            <li>Wompi (pagos), en planes premium.</li>
            <li>Sentry/LogRocket (monitoring) si están habilitados.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Retención</h2>
          <ul className="list-disc list-inside space-y-2">
            <li>Conservamos datos mientras tengas cuenta o sean necesarios para el servicio.</li>
            <li>Puedes solicitar eliminación desde Perfil &gt; Privacidad.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Tus derechos</h2>
          <ul className="list-disc list-inside space-y-2">
            <li>Acceder, rectificar, exportar (CSV/JSON), eliminar tu cuenta.</li>
            <li>Revocar consentimientos opcionales.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Seguridad</h2>
          <ul className="list-disc list-inside space-y-2">
            <li>Cifrado en tránsito (HTTPS).</li>
            <li>Reglas RLS en Supabase y auditoría básica de accesos.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Transferencias internacionales</h2>
          <p>Algunos proveedores pueden alojar datos fuera de tu país; usamos proveedores con medidas adecuadas.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Contacto</h2>
          <p><a href="mailto:privacidad@flashpolls.app" className="text-primary hover:underline">privacidad@flashpolls.app</a></p>
        </section>
      </div>
    </LegalPage>
  );
}