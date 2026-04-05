import type { Metadata, Viewport } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'ScapWeb — Code Formatter & Syntax Highlighter',
  description:
    'A professional, fast web-based code formatter with syntax highlighting. ' +
    'Supports JavaScript, TypeScript, JSON, HTML, CSS, SQL, Python and many more. ' +
    'Powered by Prettier and Monaco Editor.',
  keywords: ['code formatter', 'syntax highlighter', 'prettier', 'monaco', 'JSON formatter', 'SQL formatter'],
  authors: [{ name: 'ScapWeb' }],
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="h-full overflow-hidden antialiased">
        {children}
      </body>
    </html>
  );
}
