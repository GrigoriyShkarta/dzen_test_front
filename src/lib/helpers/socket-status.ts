import type { SocketConnectionStatus } from '@/components/providers/SocketProvider';
import type { Locale } from '@/lib/i18n/types';

const SOCKET_STATUS_LABELS: Record<
  Locale,
  Record<SocketConnectionStatus, string>
> = {
  ru: {
    connected: 'Онлайн',
    connecting: 'Подключение...',
    disconnected: 'Нет связи',
  },
  en: {
    connected: 'Online',
    connecting: 'Connecting...',
    disconnected: 'Offline',
  },
};

export function getSocketStatusLabel(
  status: SocketConnectionStatus,
  locale: Locale = 'ru',
): string {
  return SOCKET_STATUS_LABELS[locale][status];
}
