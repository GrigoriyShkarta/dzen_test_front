import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Analytics Zone | Inventory MFE',
};

export default function AnalyticsZoneLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ru">
      <body
        style={{
          margin: 0,
          fontFamily:
            "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif",
          background: '#f0f3f5',
          color: '#2c3c44',
        }}
      >
        {children}
      </body>
    </html>
  );
}
