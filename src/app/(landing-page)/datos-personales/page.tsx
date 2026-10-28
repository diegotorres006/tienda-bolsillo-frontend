import Link from 'next/link';
import '../landing.css';

export const metadata = {
  title: 'Política de Privacidad y Protección de Datos Personales — Tienda Bolsillo',
  description:
    'Política de privacidad de Tienda Bolsillo: qué datos personales recopilamos, con qué finalidad los usamos y cómo ejercer tus derechos de acceso, rectificación y eliminación.',
};

export default function DatosPersonalesPage() {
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
        <h1 className="lp-section-title" style={{ textAlign: 'left', marginBottom: '8px' }}>POLÍTICA DE PRIVACIDAD Y PROTECCIÓN DE DATOS PERSONALES</h1>
        <p style={{ color: '#6B7280', marginBottom: '32px' }}>Última actualización: 2026</p>
        
        <div style={{ color: '#374151', fontSize: '16px', lineHeight: '1.8' }}>
          <p>
            En Tienda Bolsillo valoramos, respetamos y protegemos la privacidad de los Datos Personales de nuestros usuarios. La presente Política de Privacidad y Protección de Datos describe cómo recopilamos, utilizamos, almacenamos, procesamos y protegemos la información personal utilizada por la aplicación móvil, servicios web y ecosistema tecnológico. Al registrarse, acceder o utilizar la plataforma, el/la usuario/a declara haber leído, comprendido y aceptado las prácticas descritas en esta Política. Tienda Bolsillo adopta medidas razonables de seguridad, confidencialidad y tratamiento responsable de datos personales, conforme a la legislación ecuatoriana vigente y buenas prácticas tecnológicas aplicables a plataformas digitales y aplicaciones móviles.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>1. Alcance y Consentimiento</h3>
          <p>
            Esta Política de Protección y Privacidad de Datos Personales se aplicará a todas las Bases de Datos y/o Archivos que contengan Datos Personales, incluyendo datos de identificación de tipo biométrico y accesos técnicos de dispositivos, que sean objeto de Tratamiento por parte de Tienda Bolsillo, como responsable en la administración de Datos Personales. Al registrarse, acceder o utilizar la plataforma y aplicación móvil, el usuario declara haber leído, comprendido y aceptado expresamente el tratamiento de sus datos bajo las condiciones fijadas en el presente instrumento.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>2. Responsable de Tratamiento de Datos Personales</h3>
          <p>
            El tratamiento técnico, operativo y legal de los datos es administrado por Tienda Bolsillo. Los usuarios podrán dirigir toda consulta, petición, queja o reclamo relacionado con el ejercicio de sus derechos de protección de datos a través de los canales de atención especificados en el Formulario A.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>3. Tratamiento y Finalidad de la Recolección</h3>
          <p>
            Tienda Bolsillo, para el desarrollo de las actividades operativas, fortalecimiento de relaciones comerciales y provisión de servicios tecnológicos, recopila, registra, organiza, estructura, conserva, custodia, adapta, modifica, indexa, extrae, consulta, utiliza, aprovecha, distribuye, comunica o transfiere los Datos Personales de las personas naturales y personas jurídicas (usuarios, clientes, proveedores y colaboradores). El tratamiento se rige bajo los principios de legalidad, necesidad y proporcionalidad para los siguientes propósitos específicos:
          </p>

          <h4 style={{ marginTop: '24px', marginBottom: '12px', color: '#111827', fontSize: '18px', fontWeight: 'bold' }}>3.1 Finalidad General y Data Recopilada</h4>
          <p>
            La plataforma recopila información proporcionada por el usuario al momento de registrarse y al usar la aplicación, tales como: nombre y datos de registro, número de identificación, correo electrónico, número telefónico, información comercial, ubicación geográfica, imágenes, archivos cargados, comprobantes de pago, datos de cuenta bancaria, mensajes y contenidos enviados dentro de la aplicación. Estos datos se tratan para:
          </p>
          <ul style={{ listStyleType: 'disc', paddingLeft: '24px', marginTop: '12px', marginBottom: '16px' }}>
            <li>Crear, administrar y operar las cuentas de usuarios dentro del ecosistema de Tienda Bolsillo.</li>
            <li>Conectar eficientemente a clientes y proveedores dentro del entorno comercial de la aplicación.</li>
            <li>Procesar de forma segura solicitudes, ofertas comerciales, transacciones y gestiones operativas derivadas de la actividad del usuario.</li>
            <li>Evaluar la calidad del servicio, realizar estudios estadísticos y análisis internos sobre hábitos de uso para mejorar la estabilidad, usabilidad y seguridad de la plataforma.</li>
            <li>Validar pagos, comprobantes transaccionales y mitigar riesgos asociados a fraudes electrónicos.</li>
            <li>Permitir y gestionar la participación de los Titulares en actividades promocionales o de mercadeo organizadas por la plataforma.</li>
            <li>Atender y dar respuesta oportuna a consultas, peticiones, quejas y reclamos interpuestos por los Titulares o por organismos de control.</li>
          </ul>

          <h4 style={{ marginTop: '24px', marginBottom: '12px', color: '#111827', fontSize: '18px', fontWeight: 'bold' }}>3.2 Permisos y Accesos Técnicos del Dispositivo</h4>
          <p>
            Para la ejecución de funciones internas críticas de la aplicación, se requiere de accesos técnicos específicos del dispositivo, los cuales el usuario concede explícitamente al activar las funcionalidades correspondientes:
          </p>
          <ul style={{ listStyleType: 'disc', paddingLeft: '24px', marginTop: '12px', marginBottom: '16px' }}>
            <li><strong>Cámara y Micrófono:</strong> Utilizados exclusivamente para entablar videollamadas, comunicación en tiempo real y transmisión de audio/video entre los usuarios (clientes y proveedores) con fines de negociación y soporte técnico. Tienda Bolsillo utiliza servicios de infraestructura externa especializada como Agora RTC para garantizar la estabilidad de las conexiones. La plataforma procesa únicamente los metadatos técnicos estrictamente necesarios para enlazar la comunicación y bajo ninguna circunstancia utiliza el contenido de las videollamadas para fines publicitarios ni activa estos periféricos sin la intención directa del usuario.</li>
            <li><strong>Ubicación (GPS):</strong> Utilizada para calcular la distancia y el costo de envío entre el cliente y el proveedor al momento de publicar, aceptar o entregar un pedido, y para mostrar negocios cercanos a la ubicación del usuario. La aplicación accede a la ubicación únicamente mientras se usa activamente para estos fines; no realiza seguimiento continuo de la ubicación en segundo plano.</li>
            <li><strong>Almacenamiento del Dispositivo, Archivos e Imágenes:</strong> Utilizados únicamente para permitir la carga y compartición de imágenes de perfil, fotos de productos, comprobantes de pago y documentación adjunta relevante para las ofertas y solicitudes comerciales dentro del sistema.</li>
          </ul>

          <h4 style={{ marginTop: '24px', marginBottom: '12px', color: '#111827', fontSize: '18px', fontWeight: 'bold' }}>3.3 Datos Financieros y Bancarios</h4>
          <p>
            Los proveedores que ofrecen productos o servicios a través de la plataforma deben registrar una cuenta bancaria (número de cuenta, nombre del titular y número de identificación asociado) para poder recibir los pagos correspondientes a sus ventas. Esta información se almacena cifrada en las bases de datos de Tienda Bolsillo y se utiliza exclusivamente para procesar los pagos al proveedor; no se comparte con terceros ni se destina a fines distintos al procesamiento de pagos dentro de la plataforma.
          </p>

          <h4 style={{ marginTop: '24px', marginBottom: '12px', color: '#111827', fontSize: '18px', fontWeight: 'bold' }}>3.4 Notificaciones Push</h4>
          <p>
            Tienda Bolsillo utiliza tecnologías de mensajería en la nube para enviar alertas inmediatas al dispositivo del usuario. Este tratamiento involucra el almacenamiento de tokens de notificación asociados unívocamente al dispositivo móvil. Las notificaciones se limitan a eventos operativos, incluyendo: nuevas ofertas, solicitudes del sistema, confirmación de pagos, estatus de entregas, mensajería interna, llamadas en curso y recordatorios estrictamente vinculados con la operación del servicio.
          </p>

          <h4 style={{ marginTop: '24px', marginBottom: '12px', color: '#111827', fontSize: '18px', fontWeight: 'bold' }}>3.5 Tratamiento sobre los Datos de Colaboradores y Proveedores</h4>
          <ul style={{ listStyleType: 'disc', paddingLeft: '24px', marginTop: '12px', marginBottom: '16px' }}>
            <li>Administrar y operar los procesos de selección, vinculación laboral y contractual, manteniendo estricta confidencialidad sobre la información recopilada.</li>
            <li>Desarrollar la gestión interna de Recursos Humanos, incluyendo nómina, seguridad social, control operativo de asistencia e identificación para accesos a herramientas informáticas críticas.</li>
            <li>Invitar a proveedores a participar en procesos de contratación, gestionar el registro en sistemas contables de la plataforma, procesar pagos y auditar saldos pendientes.</li>
          </ul>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>4. Derechos del Titular</h3>
          <p>
            Las personas naturales cuyos datos personales sean objeto de tratamiento por parte de Tienda Bolsillo gozan de los derechos de acceso, rectificación, actualización, eliminación o supresión y limitación del tratamiento, los cuales podrán ejercer en cualquier momento de conformidad con el marco constitucional y legal aplicable.
          </p>

          <h4 style={{ marginTop: '24px', marginBottom: '12px', color: '#111827', fontSize: '18px', fontWeight: 'bold' }}>4.1. Acceso y Rectificación</h4>
          <p>
            El Titular puede conocer qué datos están siendo tratados y solicitar la corrección inmediata en caso de que sean parciales, inexactos, incompletos, fraccionados o induzcan a error.
          </p>

          <h4 style={{ marginTop: '24px', marginBottom: '12px', color: '#111827', fontSize: '18px', fontWeight: 'bold' }}>4.2 Supresión y Revocatoria de la Autorización</h4>
          <p>
            El Titular podrá solicitar la eliminación de sus Datos Personales y/o revocar el consentimiento previamente otorgado siguiendo el procedimiento del Formulario A.
          </p>
          <p>
            No obstante, la solicitud de supresión y la revocatoria no procederán cuando el Titular tenga un deber legal o contractual de permanecer en las bases de datos de la plataforma, ni mientras se encuentre vigente la relación comercial o de servicio entre el Titular y Tienda Bolsillo.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>5. Compartición y Transferencia de Información</h3>
          <p>
            El usuario puede eliminar su cuenta en cualquier momento a través de la aplicación o solicitándolo formalmente. Al eliminar la cuenta, se eliminarán todos los datos personales, salvo los que deban conservarse por ley. Esta medida cumple con las regulaciones de protección de datos y privacidad para que el usuario tenga control sobre su información.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>6. Seguridad de la Información</h3>
          <p>
            Tienda Bolsillo implementa medidas técnicas, humanas y administrativas razonables para resguardar los registros de datos, evitando su adulteración, pérdida, consulta, uso o acceso no autorizado o fraudulento.
          </p>
          <p>
            Estas salvaguardas comprenden mecanismos de autenticación segura, validación de sesiones activas, control estricto de accesos a nivel de base de datos y esquemas avanzados de protección para endpoints y canales de comunicación cifrados. No obstante, el usuario reconoce que ningún sistema de transmisión electrónica o almacenamiento digital es completamente infalible, por lo que Tienda Bolsillo se compromete a disponer de los medios adecuados para este fin, limitando su responsabilidad de acuerdo con los estándares técnicos de la industria.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>7. Control de Edad y Registro de Menores</h3>
          <p>
            La aplicación permite el registro de usuarios a partir de los 16 años de edad, siempre que cuenten con la debida supervisión, acompañamiento y autorización de un adulto responsable. Está estrictamente prohibido el registro y uso de la plataforma por parte de menores de 16 años. Si Tienda Bolsillo detecta o posee indicios razonables de que un usuario registrado no cumple con la edad mínima estipulada, procederá a la baja de la cuenta y a la destrucción y eliminación inmediata de toda su información personal asociada de forma irreversible en sus bases de datos.
          </p>

          <h3 style={{ marginTop: '32px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>8. Actualización y Cambios a la Política</h3>
          <p>
            Tienda Bolsillo se reserva el derecho de modificar, complementar o actualizar parcial o total la presente Política de Privacidad en cualquier momento para adaptarla a la base legal vigente, cambios técnicos en la plataforma o políticas del modelo de negocio y de operación. Las modificaciones de carácter sustancial serán comunicadas oportunamente a los usuarios a través de la aplicación o mediante los canales oficiales de Tienda Bolsillo.
          </p>
          <p>
            El uso continuo de los servicios y de la plataforma posterior a la publicación de los cambios constituirá una aceptación tácita e informada de la política actualizada.
          </p>

          <h3 style={{ marginTop: '48px', marginBottom: '16px', color: '#111827', fontSize: '20px', fontWeight: 'bold' }}>FORMULARIO A: PROCESO DE ATENCIÓN Y RESPUESTA A PETICIONES, CONSULTAS, QUEJAS Y RECLAMOS DE LOS TITULARES DE LOS DATOS PERSONALES</h3>
          <p>
            Los titulares de datos personales tratados por Tienda Bolsillo tienen derecho a acceder a sus datos personales y a los detalles de dicho tratamiento, así como a rectificarlos y actualizarlos en caso de ser inexactos o a solicitar su eliminación. Para ello, se han habilitado canales oficiales de comunicación corporativa que atenderán los requerimientos de los usuarios o sus representantes debidamente acreditados.
          </p>
          <p><strong>Procedimiento General:</strong></p>
          <ul style={{ listStyleType: 'disc', paddingLeft: '24px', marginTop: '12px', marginBottom: '16px' }}>
            <li>La solicitud de petición, consulta, queja o reclamo deberá radicarse por escrito a través de los soportes y herramientas de contacto integradas en la aplicación o los canales habilitados para soporte técnico.</li>
            <li>El solicitante deberá acreditar plenamente su identidad (o la de su representante legal con la autorización correspondiente). Si es formulada por un tercero no autorizado, no procederá la petición para proteger la privacidad del titular primario.</li>
            <li>La solicitud debe contener obligatoriamente el nombre del titular, información de contacto para notificar la respuesta y una descripción clara, precisa y detallada de los hechos o datos sobre los cuales desea ejercer su derecho.</li>
            <li>Si la solicitud resulta incompleta, Tienda Bolsillo requerirá al interesado dentro de los 8 a 15 días hábiles subsanar o completar el formulario con los datos requeridos. Si transcurrido un mes a partir de la última actualización del requerimiento, el solicitante no completa la información faltante, se entenderá legalmente que ha desistido de la solicitud.</li>
            <li>Las consultas y reclamos formales serán resueltas en un término máximo de treinta (30) días hábiles contados a partir de la fecha de recepción completa de la información. En caso de requerir una prórroga, el interesado expondrá los motivos, sin que el término excepcional supere los (8) días hábiles adicionales.</li>
          </ul>
        </div>
      </main>
    </div>
  );
}
