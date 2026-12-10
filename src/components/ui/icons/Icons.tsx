'use client';

import { useState } from 'react';
import {
  FiChevronLeft,
  FiChevronRight,
  FiClock,
  FiCpu,
  FiEye,
  FiEyeOff,
  FiList,
  FiLogOut,
  FiMenu,
  FiMonitor,
  FiPlus,
  FiSettings,
  FiTrash2,
  FiUser,
  FiX,
} from 'react-icons/fi';
import {
  MdAdminPanelSettings,
  MdOutlineKeyboard,
  MdOutlineLaptopMac,
} from 'react-icons/md';
import { isSafeImageUrl } from '@/lib/helpers/url-safety';

export function TrashIcon({ size = 15 }: { size?: number }) {
  return <FiTrash2 size={size} aria-hidden="true" />;
}

export function ListIcon({ size = 16 }: { size?: number }) {
  return <FiList size={size} aria-hidden="true" />;
}

export function MenuIcon({ size = 18 }: { size?: number }) {
  return <FiMenu size={size} aria-hidden="true" />;
}

export function ClockIcon({
  size = 14,
  color = '#8bc34a',
}: {
  size?: number;
  color?: string;
}) {
  return <FiClock size={size} color={color} aria-hidden="true" />;
}

export function BrandShieldIcon({
  size = 34,
  color = '#8bc34a',
}: {
  size?: number;
  color?: string;
}) {
  return <MdAdminPanelSettings size={size} color={color} aria-hidden="true" />;
}

export function UserAvatarIcon({ size = 44 }: { size?: number }) {
  return <FiUser size={size} color="#eceff1" aria-hidden="true" />;
}

export function SettingsIcon({ size = 14 }: { size?: number }) {
  return <FiSettings size={size} aria-hidden="true" />;
}

export function ChevronLeftIcon({ size = 16 }: { size?: number }) {
  return <FiChevronLeft size={size} aria-hidden="true" />;
}

export function ChevronRightIcon({ size = 16 }: { size?: number }) {
  return <FiChevronRight size={size} aria-hidden="true" />;
}

export function PlusIcon({ size = 16 }: { size?: number }) {
  return <FiPlus size={size} aria-hidden="true" />;
}

export function CloseIcon({ size = 16 }: { size?: number }) {
  return <FiX size={size} aria-hidden="true" />;
}

export function LogOutIcon({ size = 16 }: { size?: number }) {
  return <FiLogOut size={size} aria-hidden="true" />;
}

export function EyeIcon({ size = 16 }: { size?: number }) {
  return <FiEye size={size} aria-hidden="true" />;
}

export function EyeOffIcon({ size = 16 }: { size?: number }) {
  return <FiEyeOff size={size} aria-hidden="true" />;
}

export function DeviceThumbIcon({ type }: { type?: string }) {
  const normalized = (type ?? '').toLowerCase();

  if (normalized.includes('keyboard')) {
    return <MdOutlineKeyboard size={28} color="#546e7a" aria-hidden="true" />;
  }

  if (normalized.includes('laptop')) {
    return <MdOutlineLaptopMac size={28} color="#546e7a" aria-hidden="true" />;
  }

  if (normalized.includes('motherboard') || normalized.includes('cpu')) {
    return <FiCpu size={24} color="#546e7a" aria-hidden="true" />;
  }

  return <FiMonitor size={26} color="#546e7a" aria-hidden="true" />;
}

export function ProductThumb({
  photo,
  type,
  title,
}: {
  photo?: string | null;
  type?: string;
  title: string;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const trimmedPhoto = photo?.trim() ?? '';

  if (
    trimmedPhoto &&
    isSafeImageUrl(trimmedPhoto) &&
    failedSrc !== trimmedPhoto
  ) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={trimmedPhoto}
        alt={title}
        referrerPolicy="no-referrer"
        loading="lazy"
        onError={() => setFailedSrc(trimmedPhoto)}
      />
    );
  }

  return <DeviceThumbIcon type={type} />;
}
