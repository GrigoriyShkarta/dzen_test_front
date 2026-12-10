'use client';

import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import L from 'leaflet';
import type { WarehouseDto } from '@/features/warehouses/types/warehouse.types';
import { formatCurrencyAmount } from '@/lib/format/currency-format';
import { useI18n } from '@/lib/i18n';
import styles from '../MapPageClient/MapPageClient.module.scss';

interface WarehousesLeafletMapProps {
  warehouses: WarehouseDto[];
  selectedWarehouseId: number | null;
  onSelect: (warehouseId: number) => void;
}

const UKRAINE_CENTER: [number, number] = [49.0, 31.4];
const DEFAULT_ZOOM = 6;
const SELECTED_ZOOM = 11;

function escapeHtml(raw: string): string {
  return raw
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

export function WarehousesLeafletMap({
  warehouses,
  selectedWarehouseId,
  onSelect,
}: WarehousesLeafletMapProps) {
  const { t } = useI18n();
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const markersRef = useRef<Map<number, L.Marker>>(new Map());
  const onSelectRef = useRef(onSelect);

  useEffect(() => {
    onSelectRef.current = onSelect;
  }, [onSelect]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const markers = markersRef.current;

    const map = L.map(container, {
      center: UKRAINE_CENTER,
      zoom: DEFAULT_ZOOM,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 18,
    }).addTo(map);

    mapRef.current = map;

    return () => {
      markers.clear();
      map.remove();
      mapRef.current = null;
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((marker) => marker.remove());
    markersRef.current.clear();

    const bounds: L.LatLngExpression[] = [];

    for (const warehouse of warehouses) {
      const isSelected = warehouse.id === selectedWarehouseId;
      const icon = L.divIcon({
        className: '',
        html: `<div class="warehouse-pin${isSelected ? ' warehouse-pin--active' : ''}">${warehouse.ordersCount}</div>`,
        iconSize: [28, 28],
        iconAnchor: [14, 14],
        popupAnchor: [0, -14],
      });

      const totalText = `${formatCurrencyAmount(warehouse.totals.usd, 'USD')} — ${formatCurrencyAmount(warehouse.totals.uah, 'UAH')}`;
      const popupHtml = `
        <div style="min-width:190px;font-family:inherit;line-height:1.45;">
          <div style="font-weight:700;font-size:13px;color:#2c3e50;margin-bottom:2px;">${escapeHtml(warehouse.name)}</div>
          <div style="font-size:12px;color:#7f8c8d;margin-bottom:6px;">${escapeHtml(warehouse.city)}, ${escapeHtml(warehouse.address)}</div>
          <div style="font-size:12px;color:#2c3e50;">
            ${escapeHtml(t.map.ordersLabel)}: <strong>${warehouse.ordersCount}</strong> &bull;
            ${escapeHtml(t.map.productsLabel)}: <strong>${warehouse.productsCount}</strong>
          </div>
          <div style="font-size:12px;font-weight:700;color:#7cb342;margin-top:4px;">${escapeHtml(totalText)}</div>
        </div>
      `;

      const marker = L.marker([warehouse.latitude, warehouse.longitude], {
        icon,
      })
        .addTo(map)
        .bindPopup(popupHtml);

      marker.on('click', () => {
        onSelectRef.current(warehouse.id);
      });

      markersRef.current.set(warehouse.id, marker);
      bounds.push([warehouse.latitude, warehouse.longitude]);
    }

    if (selectedWarehouseId !== null) {
      const selected = warehouses.find((w) => w.id === selectedWarehouseId);
      const selectedMarker = markersRef.current.get(selectedWarehouseId);
      if (selected && selectedMarker) {
        map.flyTo([selected.latitude, selected.longitude], SELECTED_ZOOM, {
          duration: 0.6,
        });
        selectedMarker.openPopup();
      }
    } else if (bounds.length > 0) {
      map.fitBounds(L.latLngBounds(bounds), { padding: [40, 40], maxZoom: 7 });
    }
  }, [warehouses, selectedWarehouseId, t.map.ordersLabel, t.map.productsLabel]);

  return (
    <div className={styles['map-page__map-card']}>
      <div
        ref={containerRef}
        className={styles['map-page__canvas']}
        role="region"
        aria-label={t.map.mapAriaLabel}
      />
    </div>
  );
}
