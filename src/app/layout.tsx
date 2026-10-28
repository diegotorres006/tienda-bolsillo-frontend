import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'Tienda Bolsillo — Portal Administrativo',
  description: 'Panel de administración interno para el equipo de Tienda Bolsillo.',
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/storefront/brand-square.png' },
    ],
    apple: '/storefront/brand-square.png',
  },
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
