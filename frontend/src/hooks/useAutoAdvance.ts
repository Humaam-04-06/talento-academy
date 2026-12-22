import { useEffect, useRef, useState } from 'react';

export function useAutoAdvance(length: number, reduced: boolean, intervalMs = 4800) {
  const [index, setIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const startedAt = useRef(0);
  const frame = useRef(0);

  const goTo = (next: number) => {
    setIndex(((next % length) + length) % length);
    setProgress(0);
    startedAt.current = performance.now();
  };

  useEffect(() => {
    if (reduced || length <= 1) {
      setProgress(0);
      return;
    }

    startedAt.current = performance.now();
    setProgress(0);

    const tick = (now: number) => {
      const elapsed = now - startedAt.current;
      const nextProgress = Math.min(elapsed / intervalMs, 1);
      setProgress(nextProgress);
      if (nextProgress >= 1) {
        setIndex((current) => (current + 1) % length);
        return;
      }
      frame.current = window.requestAnimationFrame(tick);
    };

    frame.current = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(frame.current);
  }, [index, intervalMs, length, reduced]);

  return {
    index,
    progress,
    setIndex: goTo,
  };
}
