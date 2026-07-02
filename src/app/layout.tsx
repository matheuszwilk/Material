"use client"; // 💡 Adicionado para podermos ler a rota atual no layout base

// PrimeReact base theme FIRST, so our design-system overrides in index.css
// (imported last) win the cascade.
import "primereact/resources/themes/lara-dark-blue/theme.css";
import "primereact/resources/primereact.min.css";
import "primeicons/primeicons.css";
import '../index.css';

import { useState } from 'react';
import { IBM_Plex_Sans, IBM_Plex_Mono } from 'next/font/google';
import Sidebar from '../components/Sidebar';
import Header from '../components/Header';
import RoleGuard from '../components/RoleGuard'; // 🔒 Importa o envelopador de segurança
import { usePathname } from 'next/navigation'; // 💡 Importa o leitor de rotas

import NextTopLoader from 'nextjs-toploader';

// 🔤 Tipografia "Industrial Precision": superfamília IBM Plex carregada de verdade.
const plexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-plex-sans',
  display: 'swap',
});
const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-plex-mono',
  display: 'swap',
});

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  // 🚪🔒 FILTRO DE BLINDAGEM VISUAL: Usa .startsWith() para garantir que sub-rotas
  // ou parâmetros (?token=...) também removam as molduras e menus do sistema.
  const isAuthPage =
    pathname.startsWith("/login") ||
    pathname.startsWith("/forgot-password") ||
    pathname.startsWith("/reset-password");

  return (
    <html lang="pt-BR" className={`${plexSans.variable} ${plexMono.variable}`}>
      <body className="antialiased">
        <NextTopLoader color="#8ed5ff" height={2} showSpinner={false} shadow="0 0 10px #8ed5ff,0 0 5px #8ed5ff" />
        {isAuthPage ? (
          // 🖥️ Tela Cheia Isolada para Login e Fluxos de Recuperação de Credenciais
          <div className="app-grid text-industrial-text min-h-screen">
            {children}
          </div>
        ) : (
          // 💼 Moldura Industrial Completa com Sidebar e Header para o dia a dia da Operação
          // Altura travada na viewport: a sidebar ocupa a tela inteira e SÓ o <main> rola.
          <div className="flex h-screen overflow-hidden app-grid text-industrial-text">
            <Sidebar mobileOpen={mobileNavOpen} onClose={() => setMobileNavOpen(false)} />
            {/* 📱 Backdrop da gaveta (apenas mobile) */}
            {mobileNavOpen && (
              <div
                className="fixed inset-0 z-40 bg-industrial-surface-lowest/70 backdrop-blur-sm lg:hidden"
                onClick={() => setMobileNavOpen(false)}
                aria-hidden="true"
              />
            )}
            <div className="flex-1 flex flex-col min-w-0 h-screen">
              <Header onMenuClick={() => setMobileNavOpen(true)} />
              <main className="flex-1 min-h-0 overflow-y-auto p-4 sm:p-6 lg:p-8">
                <RoleGuard>
                  {children}
                </RoleGuard>
              </main>
            </div>
          </div>
        )}
      </body>
    </html>
  );
}
