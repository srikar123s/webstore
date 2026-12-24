import { useEffect, useState } from 'react';

function detectMobile() {
  if (typeof window === 'undefined') return false;
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches;
  const narrowScreen = window.innerWidth < 768;
  const mobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(
    navigator.userAgent || ''
  );
  return mobileUa || (coarsePointer && narrowScreen) || narrowScreen;
}

/**
 * Detects mobile/touch viewports so the app can hide desktop-only QR codes
 * and present direct AR launch & native share controls on phones.
 */
export default function useIsMobile() {
  const [isMobile, setIsMobile] = useState(() => detectMobile());

  useEffect(() => {
    const handleChange = () => setIsMobile(detectMobile());
    window.addEventListener('resize', handleChange);
    const mq = window.matchMedia?.('(pointer: coarse)');
    mq?.addEventListener?.('change', handleChange);
    return () => {
      window.removeEventListener('resize', handleChange);
      mq?.removeEventListener?.('change', handleChange);
    };
  }, []);

  return isMobile;
}
