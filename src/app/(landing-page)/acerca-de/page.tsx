import Link from 'next/link';
import '../landing.css';

export const metadata = {
  title: 'Acerca de Tienda Bolsillo',
};

export default function AcercaDePage() {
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
        <h1 className="lp-section-title" style={{ textAlign: 'left', marginBottom: '32px' }}>Tienda Bolsillo</h1>
        
        <div style={{ color: '#374151', fontSize: '16px', lineHeight: '1.8' }}>
          <p>
            <strong>Tienda Bolsillo</strong> es la aplicación móvil que redefine el comercio reactivo en la ciudad. Una solución móvil que conecta clientes finales con negocios de proximidad, diseñada para responder en línea la demanda. Es intuitiva, rápida, con una interfaz amigable, ajustada al ritmo de la vida urbana. 
          </p>
          <br/>
          <p>
            Tienda Bolsillo es una app efectiva para consumidores como tú, que buscan comprar sin complicaciones y muy eficiente para comercios de proximidad que buscan vender sin fricción. Democratizar la tecnología y potenciar la economía local es imperativo. Ahora desde tu negocio puedes hacerlo de forma disruptiva. 
          </p>
          <br/>
          <p>
            Transforma el teléfono celular en un canal directo de venta, elimina cadena de intermediarios y simplifica tu forma de gestionar la venta. Tienda Bolsillo, experiencia digital de comercio directo que valora el tiempo y el ahorro.
          </p>
        </div>
      </main>
    </div>
  );
}
