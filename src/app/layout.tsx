import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jbMono = JetBrains_Mono({
  variable: "--font-jbmono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Natsuki · asistente virtual de Wil",
  description:
    "Natsuki: asistente virtual paisa con IA, voz, cuerpo realista que se mueve. Pendiente de Wil: hora, lugar, clima y memoria. Incluye el desk Sakura.",
  keywords: ["Natsuki", "asistente virtual", "IA", "paisa", "Medellín", "Sakura"],
  icons: {
    icon: "https://z-cdn.chatglm.cn/z-ai/static/logo.svg",
  },
};

// Fija el tema guardado ANTES del primer paint (sin parpadeo). Por defecto: oscuro.
const themeInit = `try{var t=localStorage.getItem('sakura-theme');if(t==='light'){document.documentElement.classList.remove('dark');document.documentElement.style.colorScheme='light'}else{document.documentElement.classList.add('dark');document.documentElement.style.colorScheme='dark'}}catch(e){}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="es" className="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body className={`${inter.variable} ${jbMono.variable} antialiased bg-[var(--sk-page)] text-[var(--sk-text)]`}>
        {children}
        <Toaster />
      </body>
    </html>
  );
}
