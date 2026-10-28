'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/widgets/Button';
import { Input, PasswordInput } from '@/widgets/Input';

export default function LoginPage() {
  const router = useRouter();
  const { login, isAuthenticated } = useAuth();

  const [email, setEmail]       = useState('');
  const [password, setPassword] = useState('');
  const [error, setError]       = useState('');
  const [loading, setLoading]   = useState(false);

  useEffect(() => {
    if (isAuthenticated) router.replace('/dashboard');
  }, [isAuthenticated, router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email.trim())    { setError('Ingresa tu correo electrónico.'); return; }
    if (!password.trim()) { setError('Ingresa tu contraseña.');         return; }

    setLoading(true);
    const err = await login(email.trim(), password);
    setLoading(false);

    if (err) setError(err);
    else router.replace('/dashboard');
  };

  return (
    <div
      className="min-h-screen flex items-center justify-center p-4"
      style={{ background: '#FFFFFF', color: '#242d36' }}
    >
      <div className="w-full max-w-sm fade-in">

        {/* Logo */}
        <div className="flex flex-col items-center mb-10">
          <div
            className="w-20 h-20 rounded-2xl flex items-center justify-center mb-4"
            style={{ 
              background: '#FFFFFF', // Fondo blanco fuerte para contrastar en modo oscuro
              boxShadow: '0 8px 24px rgba(0,0,0,0.15)'
            }}
          >
            <img 
              src="/storefront/brand-square.png"
              alt="Tienda Bolsillo" 
              style={{ width: '80%', height: '80%', objectFit: 'contain' }} 
            />
          </div>
          <h1 className="text-xl font-semibold" style={{ color: '#242d36' }}>Portal Administrativo</h1>
          <p className="text-sm text-text-muted mt-1">Tienda Bolsillo</p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <Input
            id="login-email"
            label="Correo electrónico"
            type="email"
            placeholder="usuario@tiendabolsillo.com"
            value={email}
            onChange={(e) => { setEmail(e.target.value); setError(''); }}
            autoComplete="email"
          />

          <PasswordInput
            id="login-password"
            label="Contraseña"
            placeholder="••••••••"
            value={password}
            onChange={(e) => { setPassword(e.target.value); setError(''); }}
            autoComplete="current-password"
          />

          {/* Error */}
          {error && (
            <p className="text-xs text-danger text-center" role="alert">
              {error}
            </p>
          )}

          <Button
            id="login-submit"
            type="submit"
            variant="primary"
            size="lg"
            fullWidth
            loading={loading}
          >
            Iniciar sesión
          </Button>

          <div className="text-center">
            <button
              type="button"
              className="text-xs text-text-muted hover:text-brand transition-colors"
              onClick={() => alert('Contacta al Administrador de Plataforma para restablecer tu acceso.')}
            >
              ¿Olvidaste tu contraseña?
            </button>
          </div>
        </form>

        <div className="mt-8 pt-6 border-t" style={{ borderColor: 'var(--color-border)' }}>
          <Link
            href="/"
            className="flex items-center justify-center gap-2 text-sm font-medium text-text-secondary hover:text-brand transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M19 12H5" />
              <polyline points="12 19 5 12 12 5" />
            </svg>
            Volver a la página principal
          </Link>
        </div>

      </div>
    </div>
  );
}
