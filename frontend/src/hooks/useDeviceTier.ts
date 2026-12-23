import { useEffect, useState } from 'react';

export type DeviceTier = 'low' | 'medium' | 'high';

interface NetworkInfo {
  saveData?: boolean;
  effectiveType?: string;
}

interface NavigatorExtended extends Navigator {
  deviceMemory?: number;
  connection?: NetworkInfo;
}

function detectTier(): { tier: DeviceTier; isCompact: boolean } {
  if (typeof window === 'undefined') {
    return { tier: 'high', isCompact: false };
  }

  const isCompact = window.matchMedia('(max-width: 767px)').matches;
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const nav = navigator as NavigatorExtended;
  const cores = nav.hardwareConcurrency ?? 8;
  const memory = nav.deviceMemory ?? 8;
  const saveData = Boolean(nav.connection?.saveData);
  const slowNet = nav.connection?.effectiveType === '2g' || nav.connection?.effectiveType === 'slow-2g';

  if (reduced || saveData || slowNet || memory <= 2 || cores <= 2) {
    return { tier: 'low', isCompact };
  }

  if (isCompact || memory <= 4 || cores <= 4) {
    return { tier: 'medium', isCompact };
  }

  return { tier: 'high', isCompact };
}

export function useDeviceTier() {
  const [info, setInfo] = useState(detectTier);

  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const onChange = () => setInfo(detectTier());
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  return info;
}
