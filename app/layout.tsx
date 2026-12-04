// import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { SmoothScroll } from '@/components/smooth-scroll'
import { ScrollReveal } from '@/components/scroll-reveal'
import { Chatbot } from '@/components/chatbot'
import 'lenis/dist/lenis.css'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL('https://compro-globe.robokomputer.workers.dev'),
  title: 'RoboKomputer — Solusi Digital untuk Bisnis Modern',
  description: 'Aplikasi web, desktop, dashboard realtime, dan service laptop untuk membantu bisnis tumbuh lebih cepat.',
  icons: {
    icon: '/icon.svg',
  },
  openGraph: {
    title: 'RoboKomputer — Solusi Digital untuk Bisnis Modern',
    description: 'Aplikasi web, desktop, dashboard realtime, dan service laptop untuk membantu bisnis tumbuh lebih cepat.',
    url: 'https://compro-globe.robokomputer.workers.dev',
    siteName: 'RoboKomputer',
    images: [
      {
        url: 'https://compro-globe.robokomputer.workers.dev/placeholder_t.jpg',
        width: 1200,
        height: 630,
        alt: 'RoboKomputer Preview',
      },
    ],
    locale: 'id_ID',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'RoboKomputer — Solusi Digital untuk Bisnis Modern',
    description: 'Aplikasi web, desktop, dashboard realtime, dan service laptop untuk membantu bisnis tumbuh lebih cepat.',
    images: ['https://compro-globe.robokomputer.workers.dev/placeholder_t.jpg'],
  },
}

export const viewport: Viewport = {
  colorScheme: 'light dark',
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: 'white' },
    { media: '(prefers-color-scheme: dark)', color: 'black' },
  ],
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://cdn.jsdelivr.net" crossOrigin="anonymous" />
        <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@n8n/chat/dist/style.css" />
      </head>
      <body className="antialiased">
        <SmoothScroll>
          <ScrollReveal />
          {children}
        </SmoothScroll>
        <Chatbot />
        {/* {process.env.NODE_ENV === 'production' && <Analytics />} */}
      </body>
    </html>
  )
}
