import Storefront from '@/storefront/Storefront';

export const metadata = {
  title: 'Tienda Bolsillo — Mi Negocio',
  description: 'Registra tu negocio, consulta planes y precios y administra tus locales en Tienda Bolsillo.',
  icons: {
    icon: [
      { url: '/favicon.ico' },
      { url: '/storefront/brand-square.png' },
    ],
    apple: '/storefront/brand-square.png',
  },
};

export default function LandingPage() {
  return <Storefront />;
}
