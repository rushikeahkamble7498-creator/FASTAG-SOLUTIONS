import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { FirebaseProvider } from '@/components/FirebaseProvider';
import { MotionShell } from '@/components/MotionShell';

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-jakarta',
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-dm-sans',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jetbrains',
});

export const metadata: Metadata = {
  title: 'FASTAG SOLUTIONS | Official FASTag Registration, KYC & Support Services',
  description:
    'FASTAG SOLUTIONS led by Dipak Karle in Sillod, Maharashtra. Reliable online FASTag registration, KYC updates, hotlist removal, replacement, and dispute assistance.',
  openGraph: {
    title: 'FASTAG SOLUTIONS | Official FASTag Registration, KYC & Support Services',
    description:
      'FASTAG SOLUTIONS led by Dipak Karle in Sillod, Maharashtra. Reliable online FASTag registration, KYC updates, hotlist removal, replacement, and dispute assistance.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FASTAG SOLUTIONS | Official FASTag Registration, KYC & Support Services',
    description:
      'FASTAG SOLUTIONS led by Dipak Karle in Sillod, Maharashtra. Reliable online FASTag registration, KYC updates, hotlist removal, replacement, and dispute assistance.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${jakarta.variable} ${dmSans.variable} ${jetbrainsMono.variable}`}
    >
      <body suppressHydrationWarning className="min-h-screen bg-white text-slate-900 antialiased">
        <ErrorBoundary>
          <FirebaseProvider>
            <MotionShell>{children}</MotionShell>
          </FirebaseProvider>
        </ErrorBoundary>
      </body>
    </html>
  );
}
