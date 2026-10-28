'use client';
import {AuthProvider} from '@/context/AuthContext';
import {ThemeProvider} from '@/context/ThemeContext';
export default function AdminLayout({children}:{children:React.ReactNode}) {
  return <ThemeProvider><AuthProvider>{children}</AuthProvider></ThemeProvider>;
}
