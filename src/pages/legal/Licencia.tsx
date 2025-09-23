import { LegalPage } from '@/components/legal/LegalPage';
import { LEGAL_PAGES } from '@/config/legal';

export default function Licencia() {
  return (
    <LegalPage 
      title={LEGAL_PAGES.licencia.title}
      lastUpdated={LEGAL_PAGES.licencia.lastUpdated}
    >
      <div className="space-y-6">
        <section className="text-center">
          <h2 className="text-2xl font-bold mb-4">FlashPolls – Todos los derechos reservados</h2>
          <p className="text-lg"><strong>Copyright (c) 2025 Eyner David Mejía</strong></p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Licencia Propietaria</h2>
          <p className="leading-relaxed">
            Este software es propiedad exclusiva de su autor. No está permitido copiar, distribuir, 
            modificar, publicar ni utilizar ninguna parte del código fuente o recursos de este 
            proyecto sin autorización expresa por escrita del propietario.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Dependencias de Terceros</h2>
          <p className="leading-relaxed">
            El uso de dependencias de terceros (React, Supabase, Tailwind, etc.) se rige por sus 
            licencias de código abierto. Estas licencias no alteran la naturaleza propietaria de 
            FlashPolls.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Restricciones</h2>
          <ul className="list-disc list-inside space-y-2">
            <li>Prohibida la reproducción o distribución no autorizada</li>
            <li>Prohibida la ingeniería inversa del código</li>
            <li>Prohibido el uso comercial sin licencia</li>
            <li>Prohibida la creación de obras derivadas</li>
          </ul>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Marca Comercial</h2>
          <p className="leading-relaxed">
            "FlashPolls" y el logotipo asociado son marcas comerciales registradas de Eyner David Mejía. 
            Su uso está estrictamente prohibido sin autorización expresa.
          </p>
        </section>

        <section>
          <h2 className="text-xl font-semibold mb-3">Contacto Legal</h2>
          <p>
            Para consultas sobre licencias o permisos de uso:
            <br />
            <a href="mailto:legal@flashpolls.app" className="text-primary hover:underline">
              legal@flashpolls.app
            </a>
          </p>
        </section>

        <section className="bg-muted/50 p-4 rounded-lg">
          <p className="text-sm text-muted-foreground">
            <strong>Aviso:</strong> Esta licencia es válida únicamente para FlashPolls. 
            Las bibliotecas y frameworks de terceros mantienen sus propias licencias.
          </p>
        </section>
      </div>
    </LegalPage>
  );
}