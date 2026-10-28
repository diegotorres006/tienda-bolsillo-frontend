import Link from 'next/link';
import '../landing.css';

export const metadata = {
  title: 'Términos y Condiciones — Tienda Bolsillo',
  description:
    'Términos y condiciones de uso de la aplicación móvil Tienda Bolsillo: registro, pagos, permisos requeridos y responsabilidades del usuario.',
};

export default function TerminosPage() {
  return (
    <div className="landing-root">
      <header className="lp-header" style={{ background: 'rgba(255, 255, 255, 0.7)', backdropFilter: 'blur(10px)' }}>
        <div className="lp-container">
          <nav className="lp-nav">
            <Link href="/" className="lp-brand">
              <span className="lp-brand-name" style={{ fontSize: '18px' }}>← Volver al inicio</span>
            </Link>
          </nav>
        </div>
      </header>
      <main className="lp-container" style={{ padding: '60px 24px', maxWidth: '800px', minHeight: '60vh' }}>
        <h1 className="lp-section-title" style={{ textAlign: 'left', marginBottom: '8px' }}>Términos y Condiciones</h1>
        <p style={{ color: '#6B7280', marginBottom: '32px' }}>Última actualización: Mayo 2026</p>
        
        <div style={{ color: '#374151', fontSize: '16px', lineHeight: '1.8' }}>
          <p>
            Bienvenido a Tienda Bolsillo. Estos Términos y Condiciones regulan el acceso, uso y funcionamiento del aplicativo móvil y servicios asociados proporcionados por Tienda Bolsillo. Al registrarse, acceder o utilizar la aplicación, el usuario declara haber leído, entendido y aceptado íntegramente los presentes términos.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>1. Registro y Uso de la Cuenta</h3>
          <p>
            Para utilizar determinadas funciones, el usuario deberá registrarse proporcionando información veraz y actualizada. El usuario es responsable de mantener la confidencialidad de sus credenciales y de toda actividad realizada desde su cuenta. La plataforma podrá suspender o eliminar cuentas vinculadas a fraude, suplantación de identidad, actividades ilegales o incumplimiento de estos términos.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>2. Solicitudes, Ofertas y Transacciones</h3>
          <p>
            Los clientes pueden publicar solicitudes y los proveedores enviar ofertas comerciales dentro de la aplicación. La aceptación de una oferta genera un compromiso entre las partes involucradas y puede iniciar procesos de pago, validación y entrega. La plataforma podrá utilizar indicadores visuales de cumplimiento, validaciones operativas y confirmaciones obligatorias para reforzar la transparencia y reducir errores.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>3. Pagos y Comprobantes</h3>
          <p>
            La aplicación puede permitir pagos mediante transferencias bancarias, comprobantes digitales o modalidades contraentrega. Cada usuario es responsable de verificar los datos financieros, montos y autenticidad de los comprobantes enviados. Tienda Bolsillo no garantiza operaciones bancarias entre terceros ni asume responsabilidad por errores financieros externos.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>4. Sistema de Comunicación y Videollamadas</h3>
          <p>
            La app integra herramientas de comunicación en tiempo real mediante servicios externos como Agora RTC y Firebase Cloud Messaging (FCM). Las videollamadas utilizan cámara, micrófono y conexión a internet. Actualmente, únicamente los clientes pueden iniciar llamadas y los proveedores solo pueden recibirlas. Está prohibido utilizar estas funciones para actividades ilegales, acoso, amenazas, spam o contenido inapropiado.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>5. Notificaciones Push</h3>
          <p>
            La aplicación puede enviar notificaciones relacionadas con solicitudes, ofertas, pagos, entregas, mensajes y llamadas. El usuario acepta recibir notificaciones necesarias para el funcionamiento correcto de la app. Estas pueden administrarse desde la configuración del dispositivo.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>6. Permisos del Dispositivo</h3>
          <p>
            La aplicación podrá solicitar acceso a cámara, micrófono, almacenamiento, internet y notificaciones para habilitar funciones operativas de la app. El usuario puede revocar estos permisos desde la configuración de su dispositivo, aunque ciertas funcionalidades podrían verse limitadas.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>7. Protección de Datos Personales</h3>
          <p>
            Tienda Bolsillo recopila y procesa información necesaria para operar la app, incluyendo datos de cuenta, imágenes, comprobantes, tokens de notificación y registros técnicos. La información es utilizada exclusivamente para funciones operativas, seguridad, soporte, comunicación y mejora del servicio. La app implementa medidas razonables de seguridad para proteger la información del usuario, aunque ningún sistema puede garantizar protección absoluta.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>8. Derechos ARCOP</h3>
          <p>
            El usuario podrá ejercer en cualquier momento sus derechos de:
          </p>
          <ul style={{ listStyleType: 'disc', paddingLeft: '24px', marginTop: '12px', marginBottom: '16px' }}>
            <li>Acceso</li>
            <li>Rectificación</li>
            <li>Cancelación</li>
            <li>Oposición</li>
            <li>y Portabilidad de sus datos personales</li>
          </ul>
          <p>
            Para ejercer estos derechos, el usuario podrá solicitarlo mediante los canales oficiales de soporte de Tienda Bolsillo. La solicitud será atendida conforme a la normativa aplicable de protección de datos.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>9. Uso Prohibido</h3>
          <p>Queda prohibido:</p>
          <ul style={{ listStyleType: 'disc', paddingLeft: '24px', marginTop: '12px', marginBottom: '16px' }}>
            <li>utilizar la app para actividades ilegales</li>
            <li>manipular transacciones</li>
            <li>distribuir malware</li>
            <li>vulnerar sistemas de seguridad</li>
            <li>enviar información falsa</li>
            <li>afectar la estabilidad del servicio</li>
            <li>realizar spam o fraude.</li>
          </ul>
          <p>El incumplimiento podrá derivar en suspensión inmediata de la cuenta.</p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>10. Servicios de Terceros</h3>
          <p>
            La app puede integrar servicios externos como Firebase, Agora y proveedores cloud. El funcionamiento de ciertos módulos depende de dichos servicios externos. Tienda Bolsillo no controla directamente la disponibilidad continua de estas plataformas.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>11. Limitación de Responsabilidad</h3>
          <p>Tienda Bolsillo no será responsable por:</p>
          <ul style={{ listStyleType: 'disc', paddingLeft: '24px', marginTop: '12px', marginBottom: '16px' }}>
            <li>acuerdos entre usuarios</li>
            <li>pérdidas económicas</li>
            <li>fallos de conectividad</li>
            <li>interrupciones de servicios externos</li>
            <li>acciones fraudulentas realizadas por terceros</li>
            <li>uso indebido de la plataforma</li>
          </ul>
          <p>El usuario utiliza el servicio bajo su propia responsabilidad.</p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>12. Modificaciones</h3>
          <p>
            Tienda Bolsillo podrá actualizar estos Términos y Condiciones en cualquier momento. Los cambios relevantes podrán notificarse dentro de la aplicación o mediante otros canales oficiales. El uso continuo de la plataforma implica aceptación de las modificaciones realizadas.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>13. Aceptación</h3>
          <p>
            Al utilizar Tienda Bolsillo, el usuario declara haber leído, comprendido y aceptado íntegramente estos Términos y Condiciones.
          </p>
        </div>
      </main>
    </div>
  );
}
