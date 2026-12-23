import { motion, useAnimate, type Transition } from 'framer-motion';
import {
  useCallback,
  useEffect,
  useRef,
  type FocusEvent,
  type ReactNode,
} from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { cn } from '@/utils/cn';

const wavePath = (period: number, amp: number, invert = false): string => {
  const count = Math.round(400 / period);
  const q = period / 4;
  const a = invert ? amp : -amp;
  let d = 'M 0 15';
  for (let i = 0; i < count; i++) {
    const x0 = i * period;
    d += ` C ${x0 + q} ${15 + a}, ${x0 + period - q} ${15 - a}, ${x0 + period} 15`;
  }
  return `${d} V 40 H 0 Z`;
};

const BACK_WAVE_PATH = wavePath(200, 9, true);
const FRONT_WAVE_PATH = wavePath(100, 10);

const FILL_TRANSITION: Transition = {
  type: 'tween',
  ease: [0.25, 1, 0.5, 1],
  duration: 0.45,
};

export type SlideFillTheme = 'primary' | 'secondary' | 'outline' | 'light';

interface ThemeTokens {
  baseClass: string;
  waveColor: string;
  textColor: string;
  hoverTextColor: string;
}

export const SLIDE_FILL_THEMES: Record<SlideFillTheme, ThemeTokens> = {
  primary: {
    baseClass: 'bg-lime text-matte border border-lime/80',
    waveColor: '#f5f5f0',
    textColor: '#10110f',
    hoverTextColor: '#10110f',
  },
  secondary: {
    baseClass: 'bg-charcoal text-warm border border-line hover:border-lime/70',
    waveColor: '#c8ff00',
    textColor: '#f5f5f0',
    hoverTextColor: '#10110f',
  },
  outline: {
    baseClass: 'bg-transparent text-warm border border-line hover:border-lime',
    waveColor: '#c8ff00',
    textColor: '#f5f5f0',
    hoverTextColor: '#10110f',
  },
  light: {
    baseClass: 'bg-matte text-warm border border-matte',
    waveColor: '#c8ff00',
    textColor: '#f5f5f0',
    hoverTextColor: '#10110f',
  },
};

export function useSlideFillAnimation(theme: SlideFillTheme, disabled?: boolean) {
  const reduced = usePrefersReducedMotion();
  const [scope, animate] = useAnimate();
  const waterRef = useRef<HTMLDivElement | null>(null);
  const contentRef = useRef<HTMLSpanElement | null>(null);
  const backRef = useRef<SVGSVGElement | null>(null);
  const frontRef = useRef<SVGSVGElement | null>(null);
  const hovered = useRef(false);
  const focused = useRef(false);
  const filled = useRef(false);

  const tokens = SLIDE_FILL_THEMES[theme];

  useEffect(() => {
    if (reduced) return;
    const controls = [
      backRef.current
        ? animate(backRef.current, { x: ['0%', '-50%'] }, { duration: 4.05, repeat: Infinity, ease: 'linear' })
        : null,
      frontRef.current
        ? animate(frontRef.current, { x: ['-50%', '0%'] }, { duration: 3, repeat: Infinity, ease: 'linear' })
        : null,
    ].filter(Boolean);

    return () => {
      controls.forEach((ctrl) => ctrl?.stop());
    };
  }, [animate, reduced]);

  const setFill = useCallback(
    (want: boolean, instant = false) => {
      if (disabled && want) return;
      const transition = instant || reduced ? { duration: 0 } : FILL_TRANSITION;
      if (waterRef.current) {
        animate(waterRef.current, { y: want ? '0%' : 'calc(100% + 18px)' }, transition);
      }
      if (contentRef.current) {
        animate(
          contentRef.current,
          { color: want ? tokens.hoverTextColor : tokens.textColor },
          transition
        );
      }
    },
    [animate, disabled, reduced, tokens.hoverTextColor, tokens.textColor]
  );

  useEffect(() => {
    setFill(hovered.current || focused.current, true);
  }, [setFill]);

  const sync = useCallback(() => {
    const want = !disabled && (hovered.current || focused.current);
    if (want === filled.current) return;
    filled.current = want;
    setFill(want);
  }, [disabled, setFill]);

  const handlers = {
    onPointerEnter: () => {
      hovered.current = true;
      sync();
    },
    onPointerLeave: () => {
      hovered.current = false;
      sync();
    },
    onFocus: (e: FocusEvent<HTMLElement>) => {
      let visible = true;
      try {
        visible = e.currentTarget.matches(':focus-visible');
      } catch {
        // Fallback when :focus-visible is unsupported
      }
      if (!visible) return;
      focused.current = true;
      sync();
    },
    onBlur: () => {
      focused.current = false;
      sync();
    },
  };

  const waveLayer = (
    <motion.div
      ref={waterRef}
      aria-hidden="true"
      initial={{ y: 'calc(100% + 18px)' }}
      className="pointer-events-none absolute inset-0 z-0"
      style={{ backgroundColor: tokens.waveColor }}
    >
      <div
        className="pointer-events-none absolute -top-[14px] left-0 right-0 h-[15px] overflow-visible"
      >
        <motion.svg
          ref={backRef}
          viewBox="0 0 400 30"
          preserveAspectRatio="none"
          className="absolute left-0 top-0 h-full w-[200%] opacity-45"
        >
          <path d={BACK_WAVE_PATH} fill={tokens.waveColor} />
        </motion.svg>
        <motion.svg
          ref={frontRef}
          viewBox="0 0 400 30"
          preserveAspectRatio="none"
          className="absolute left-0 top-0 h-full w-[200%]"
        >
          <path d={FRONT_WAVE_PATH} fill={tokens.waveColor} />
        </motion.svg>
        <div
          className="absolute left-0 right-0 top-[calc(100%-2px)] h-6"
          style={{ backgroundColor: tokens.waveColor }}
        />
      </div>
    </motion.div>
  );

  return {
    scope,
    contentRef,
    waveLayer,
    handlers,
    tokens,
  };
}

const SIZE_CLASSES = {
  sm: 'h-10 px-4 text-sm',
  md: 'h-11 px-5 text-sm',
  lg: 'h-12 px-6 text-base',
};

interface SlideFillLinkProps extends LinkProps {
  variant?: SlideFillTheme;
  size?: 'sm' | 'md' | 'lg';
  icon?: ReactNode;
  children: ReactNode;
}

export function SlideFillLink({
  variant = 'outline',
  size = 'lg',
  icon,
  className,
  children,
  ...props
}: SlideFillLinkProps) {
  const { scope, contentRef, waveLayer, handlers, tokens } = useSlideFillAnimation(variant);

  return (
    <Link
      ref={scope}
      className={cn(
        'relative inline-flex items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-full font-semibold transition-colors duration-200',
        'focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-lime',
        tokens.baseClass,
        SIZE_CLASSES[size],
        className
      )}
      {...handlers}
      {...props}
    >
      {waveLayer}
      <span
        ref={contentRef}
        className="relative z-10 inline-flex items-center justify-center gap-2"
        style={{ color: tokens.textColor }}
      >
        {children}
        {icon}
      </span>
    </Link>
  );
}

interface SlideFillAnchorProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  variant?: SlideFillTheme;
  size?: 'sm' | 'md' | 'lg';
  icon?: ReactNode;
  children: ReactNode;
}

export function SlideFillAnchor({
  variant = 'outline',
  size = 'lg',
  icon,
  className,
  children,
  ...props
}: SlideFillAnchorProps) {
  const { scope, contentRef, waveLayer, handlers, tokens } = useSlideFillAnimation(variant);

  return (
    <a
      ref={scope}
      className={cn(
        'relative inline-flex items-center justify-center gap-2 overflow-hidden whitespace-nowrap rounded-full font-semibold transition-colors duration-200',
        'focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-lime',
        tokens.baseClass,
        SIZE_CLASSES[size],
        className
      )}
      {...handlers}
      {...props}
    >
      {waveLayer}
      <span
        ref={contentRef}
        className="relative z-10 inline-flex items-center justify-center gap-2"
        style={{ color: tokens.textColor }}
      >
        {children}
        {icon}
      </span>
    </a>
  );
}
