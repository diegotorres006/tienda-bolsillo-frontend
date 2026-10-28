'use client';

import React, { useEffect, useState } from 'react';
import { Badge } from '@/widgets/Badge';

// Interfaces based on Backend Schemas
interface Suscripcion {
  proveedor_id: number;
  proveedor_nombre: string;
  plan_nombre: string;
  estado_suscripcion: string;
  fecha_vencimiento: string | null;
}

interface Historial {
  transaccion_id: string;
  proveedor_nombre: string;
  monto: number;
  estado_pago: string;
  fecha_creacion: string;
}

export default function PagosDashboard() {
  const [suscripciones, setSuscripciones] = useState<Suscripcion[]>([]);
  const [historial, setHistorial] = useState<Historial[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchData() {
      try {
        const [resSuscripciones, resHistorial] = await Promise.all([
          fetch('http://localhost:8083/api/pagos/admin/suscripciones'),
          fetch('http://localhost:8083/api/pagos/admin/historial')
        ]);
        
        if (resSuscripciones.ok) {
          const dataSuscripciones = await resSuscripciones.json();
          setSuscripciones(dataSuscripciones);
        }
        
        if (resHistorial.ok) {
          const dataHistorial = await resHistorial.json();
          setHistorial(dataHistorial);
        }
      } catch (error) {
        console.error("Error fetching data:", error);
      } finally {
        setLoading(false);
      }
    }
    
    fetchData();
  }, []);

  return (
    <div className="space-y-8 fade-in">
      {/* Header section */}
      <div>
        <h2 className="text-2xl font-bold text-text-primary mb-2">Monitoreo de Pagos y Suscripciones</h2>
        <p className="text-text-muted">Control en tiempo real de los negocios suscritos y transacciones procesadas por Deuna.</p>
      </div>

      {loading ? (
        <div className="flex justify-center p-10">
          <div className="w-8 h-8 rounded-full border-4 border-brand border-t-transparent animate-spin" />
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
          
          {/* Tabla de Suscripciones */}
          <div className="glass-card flex flex-col overflow-hidden">
            <div className="p-5 border-b" style={{ borderColor: 'var(--color-border)' }}>
              <h3 className="text-lg font-semibold text-text-primary">Suscripciones Activas</h3>
            </div>
            <div className="overflow-x-auto p-4">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-xs uppercase tracking-wider text-text-muted border-b" style={{ borderColor: 'var(--color-border)' }}>
                    <th className="pb-3 pr-4 font-medium">Negocio</th>
                    <th className="pb-3 px-4 font-medium">Plan</th>
                    <th className="pb-3 pl-4 font-medium">Estado</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {suscripciones.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="py-8 text-center text-text-muted">No hay suscripciones registradas.</td>
                    </tr>
                  ) : (
                    suscripciones.map((sub, idx) => (
                      <tr key={idx} className="border-b last:border-0 hover:bg-surface-hover transition-colors" style={{ borderColor: 'var(--color-border)' }}>
                        <td className="py-3 pr-4 font-medium text-text-primary">{sub.proveedor_nombre}</td>
                        <td className="py-3 px-4 text-text-secondary">{sub.plan_nombre}</td>
                        <td className="py-3 pl-4">
                          <Badge variant={sub.estado_suscripcion === 'ACTIVA' ? 'success' : 'warning'} size="sm">
                            {sub.estado_suscripcion}
                          </Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Tabla de Historial */}
          <div className="glass-card flex flex-col overflow-hidden">
            <div className="p-5 border-b" style={{ borderColor: 'var(--color-border)' }}>
              <h3 className="text-lg font-semibold text-text-primary">Historial de Transacciones (Deuna)</h3>
            </div>
            <div className="overflow-x-auto p-4">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="text-xs uppercase tracking-wider text-text-muted border-b" style={{ borderColor: 'var(--color-border)' }}>
                    <th className="pb-3 pr-4 font-medium">Negocio</th>
                    <th className="pb-3 px-4 font-medium">ID Transacción</th>
                    <th className="pb-3 px-4 font-medium">Monto</th>
                    <th className="pb-3 pl-4 font-medium">Estado</th>
                  </tr>
                </thead>
                <tbody className="text-sm">
                  {historial.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="py-8 text-center text-text-muted">No hay transacciones registradas.</td>
                    </tr>
                  ) : (
                    historial.map((hist, idx) => (
                      <tr key={idx} className="border-b last:border-0 hover:bg-surface-hover transition-colors" style={{ borderColor: 'var(--color-border)' }}>
                        <td className="py-3 pr-4 font-medium text-text-primary">{hist.proveedor_nombre}</td>
                        <td className="py-3 px-4 text-xs font-mono text-text-muted" title={hist.transaccion_id}>
                          {hist.transaccion_id.split('-').pop()}
                        </td>
                        <td className="py-3 px-4 font-medium text-text-primary">${hist.monto}</td>
                        <td className="py-3 pl-4">
                          <Badge 
                            variant={hist.estado_pago === 'APPROVED' ? 'success' : hist.estado_pago === 'PENDING' ? 'warning' : 'danger'} 
                            size="sm"
                          >
                            {hist.estado_pago}
                          </Badge>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

        </div>
      )}
    </div>
  );
}
