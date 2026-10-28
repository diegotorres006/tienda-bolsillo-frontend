import Link from 'next/link';
import '../landing.css';

export const metadata = {
  title: 'Eliminación de Cuenta — Tienda Bolsillo',
  description:
    'Cómo solicitar la eliminación permanente de tu cuenta y tus datos personales en Tienda Bolsillo.',
};

export default function EliminacionCuentaPage() {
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
        <h1 className="lp-section-title" style={{ textAlign: 'left', marginBottom: '32px' }}>Eliminación de la cuenta</h1>
        
        <div style={{ color: '#374151', fontSize: '16px', lineHeight: '1.8' }}>
          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>1. Solicitud de Eliminación</h3>
          <p>
            Los usuarios pueden solicitar la eliminación permanente de su cuenta comunicándose mediante el correo oficial de soporte.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>2. Información Necesaria</h3>
          <p>
            Para procesar su solicitud, el usuario deberá proveer el correo electrónico asociado a la cuenta y validar su identidad.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>3. Eliminación de Datos</h3>
          <p>
            Una vez validada y confirmada la solicitud, se procederá con la desactivación de la cuenta y la eliminación permanente de todos los datos personales del usuario.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>4. Información Conservada</h3>
          <p>
            Cierta información podrá conservarse temporalmente cuando exista obligación legal, fiscal, de seguridad o prevención de fraude conforme a la normativa vigente.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>5. Tiempo de Procesamiento</h3>
          <p>
            Las solicitudes de eliminación de cuenta serán procesadas en un plazo razonable dependiendo de la validación.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>6. Contacto</h3>
          <p>Para consultas relacionadas con eliminación de cuenta puede comunicarse mediante:</p>
          <ul style={{ listStyleType: 'none', paddingLeft: '0', marginTop: '12px', marginBottom: '16px' }}>
            <li><strong>Correo electrónico:</strong> <a href="mailto:info@tiendabolsillo.com" style={{ color: '#CC0000', textDecoration: 'none' }}>info@tiendabolsillo.com</a></li>
            <li><strong>Sitio web:</strong> <a href="https://www.tiendabolsillo.com" style={{ color: '#CC0000', textDecoration: 'none' }} target="_blank" rel="noopener noreferrer">www.tiendabolsillo.com</a></li>
          </ul>
        </div>
      </main>
    </div>
  );
}
