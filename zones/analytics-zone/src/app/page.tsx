'use client';

import { useEffect, useState } from 'react';

interface AnalyticsSummary {
  totalOrders: number;
  totalProducts: number;
  totalUsd: number;
  totalUah: number;
  newProducts: number;
  usedProducts: number;
}

export default function AnalyticsZonePage() {
  const [summary, setSummary] = useState<AnalyticsSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/analytics/summary', { credentials: 'include' })
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json() as Promise<AnalyticsSummary>;
      })
      .then((data) => {
        if (active) setSummary(data);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(
            err instanceof Error ? err.message : 'Failed to load analytics',
          );
        }
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <main style={{ maxWidth: 960, margin: '0 auto', padding: '32px 24px' }}>
      <header
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: 24,
        }}
      >
        <div>
          <span
            style={{
              fontSize: 12,
              fontWeight: 600,
              color: '#5c8a2c',
              textTransform: 'uppercase',
            }}
          >
            Next.js Multi-Zone Micro Frontend
          </span>
          <h1 style={{ margin: '4px 0 0', fontSize: 24 }}>
            Аналитика (Independent Zone)
          </h1>
        </div>
        <nav style={{ display: 'flex', gap: 16 }}>
          <a href="/orders" style={{ color: '#2c3c44', fontWeight: 600 }}>
            Приходы
          </a>
          <a href="/products" style={{ color: '#2c3c44', fontWeight: 600 }}>
            Продукты
          </a>
        </nav>
      </header>

      {error && (
        <div
          role="alert"
          style={{
            padding: 16,
            background: '#fff3f3',
            border: '1px solid #ef9a9a',
            borderRadius: 6,
          }}
        >
          Не удалось загрузить сводку аналитики ({error}). Убедитесь, что вы
          авторизованы.
        </div>
      )}

      {!error && !summary && <p>Загрузка аналитики...</p>}

      {summary && (
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: 16,
          }}
        >
          <div
            style={{
              background: '#fff',
              padding: 20,
              borderRadius: 8,
              border: '1px solid #cfd8dc',
            }}
          >
            <div style={{ fontSize: 13, color: '#546e7a' }}>Всего приходов</div>
            <div style={{ fontSize: 28, fontWeight: 700, marginTop: 8 }}>
              {summary.totalOrders}
            </div>
          </div>
          <div
            style={{
              background: '#fff',
              padding: 20,
              borderRadius: 8,
              border: '1px solid #cfd8dc',
            }}
          >
            <div style={{ fontSize: 13, color: '#546e7a' }}>Всего продуктов</div>
            <div style={{ fontSize: 28, fontWeight: 700, marginTop: 8 }}>
              {summary.totalProducts}
            </div>
          </div>
          <div
            style={{
              background: '#fff',
              padding: 20,
              borderRadius: 8,
              border: '1px solid #cfd8dc',
            }}
          >
            <div style={{ fontSize: 13, color: '#546e7a' }}>Общая сумма</div>
            <div style={{ fontSize: 20, fontWeight: 700, marginTop: 8 }}>
              {summary.totalUsd} $ / {summary.totalUah} UAH
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
