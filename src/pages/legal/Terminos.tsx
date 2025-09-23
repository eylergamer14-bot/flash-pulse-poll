import { LegalPage } from '@/components/legal/LegalPage';
import { LEGAL_PAGES } from '@/config/legal';

export default function Terminos() {
  return (
    <LegalPage 
      title={LEGAL_PAGES.terminos.title}
      lastUpdated={LEGAL_PAGES.terminos.lastUpdated}
    >
      <div className="space-y-6">
        <section>
          <h2 className="text-xl font-semibold mb-3">Quiénes somos</h2>
          <p>FlashPolls es una plataforma para crear y participar en encuestas y versus.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Aceptación</h2>
          <p>Al registrarte o usar FlashPolls aceptas estos Términos y la Política de Privacidad.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Cuentas</h2>
          <ul className="list-disc list-inside space-y-2">
            <li>Edad mínima: 13 años.</li>
            <li>Requiere verificación de email para funciones clave.</li>
            <li>Eres responsable de tu cuenta y de mantener tu contraseña segura.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Modo invitado</h2>
          <ul className="list-disc list-inside space-y-2">
            <li>Los invitados pueden votar solo en encuestas globales y ver contenido limitado.</li>
            <li>Para participar plenamente (crear encuestas/versus, comentar), inicia sesión.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Contenido y conducta</h2>
          <ul className="list-disc list-inside space-y-2">
            <li>No publiques spam, acoso, NSFW ilegal o suplantación.</li>
            <li>Podemos moderar contenido y suspender cuentas por uso indebido.</li>
            <li>Tú conservas derechos sobre tu contenido; nos otorgas una licencia mundial no exclusiva para alojarlo y mostrarlo en FlashPolls.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Votos y visibilidad</h2>
          <ul className="list-disc list-inside space-y-2">
            <li>Los votos se agregan de forma anónima.</li>
            <li>Las estadísticas pueden mostrarse en tiempo real.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Marcas y patrocinados</h2>
          <ul className="list-disc list-inside space-y-2">
            <li>El contenido patrocinado estará identificado.</li>
            <li>Las marcas deben cumplir estas reglas y nuestras políticas comerciales.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Pagos/Suscripciones (si aplica)</h2>
          <ul className="list-disc list-inside space-y-2">
            <li>Procesados por Wompi. Términos y comisiones se muestran antes de pagar.</li>
            <li>Cancelaciones futuras desde Perfil &gt; Suscripciones.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Propiedad intelectual</h2>
          <ul className="list-disc list-inside space-y-2">
            <li>FlashPolls y su logotipo son propiedad de Eyner David Mejía.</li>
            <li>Ver <a href="/legal/licencia" className="text-primary hover:underline">/legal/licencia</a> para más detalle.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Limitación de responsabilidad</h2>
          <ul className="list-disc list-inside space-y-2">
            <li>El servicio se ofrece "tal cual". No garantizamos disponibilidad continua.</li>
            <li>No somos responsables por daños indirectos o pérdida de datos.</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Cambios</h2>
          <p>Podemos actualizar estos términos. Notificaremos cambios relevantes dentro de la app.</p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Contacto</h2>
          <p>Soporte: <a href="mailto:soporte@flashpolls.app" className="text-primary hover:underline">soporte@flashpolls.app</a></p>
        </section>
      </div>
    </LegalPage>
  );
}