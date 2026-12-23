import { motion } from 'framer-motion';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import TinctureSlosh from '@/components/originkit/ui/tincture-slosh';
import { cn } from '@/utils/cn';

type TinctureSize = 'sm' | 'md' | 'lg';

interface TinctureButtonProps {
  label: string;
  to?: string;
  href?: string;
  type?: 'button' | 'submit';
  disabled?: boolean;
  loading?: boolean;
  onClick?: () => void;
  size?: TinctureSize;
  width?: number;
  className?: string;
  textColor?: string;
  /** Use 'css' in persistent chrome (navbar) or high-count pages to avoid WebGL context exhaustion. */
  renderer?: 'webgl' | 'css';
}

const SIZE_CONFIG: Record<
  TinctureSize,
  { wrapper: string; buttonWidth: number; buttonHeight: number; fontSize: number; radius: number; pill: string }
> = {
  sm: {
    wrapper: 'h-[96px] w-[196px] -my-[26px] -mx-[24px]',
    buttonWidth: 920,
    buttonHeight: 332,
    fontSize: 112,
    radius: 166,
    pill: 'h-10 px-5 text-sm',
  },
  md: {
    wrapper: 'h-[104px] w-[220px] -my-[28px] -mx-[26px]',
    buttonWidth: 980,
    buttonHeight: 330,
    fontSize: 108,
    radius: 165,
    pill: 'h-11 px-6 text-sm',
  },
  lg: {
    wrapper: 'h-[112px] w-[240px] -my-[32px] -mx-[26px]',
    buttonWidth: 1000,
    buttonHeight: 342,
    fontSize: 112,
    radius: 171,
    pill: 'h-12 px-7 text-[15px]',
  },
};

function LiquidPillFallback({
  label,
  size,
  type,
  href,
  disabled,
  onClick,
  className,
}: {
  label: string;
  size: TinctureSize;
  type: 'button' | 'submit';
  href?: string;
  disabled: boolean;
  onClick: () => void;
  className?: string;
}) {
  const [pos, setPos] = useState({ x: 50, y: 50, hovered: false });
  const cfg = SIZE_CONFIG[size];

  const handleMove = (e: React.PointerEvent<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setPos({
      x: ((e.clientX - rect.left) / Math.max(rect.width, 1)) * 100,
      y: ((e.clientY - rect.top) / Math.max(rect.height, 1)) * 100,
      hovered: true,
    });
  };

  const style: React.CSSProperties = {
    background: pos.hovered
      ? `radial-gradient(circle at ${pos.x}% ${pos.y}%, #f4ffb0 0%, #c8ff00 42%, #8ec700 100%)`
      : 'linear-gradient(180deg, #e2ff66 0%, #c8ff00 48%, #9bd600 100%)',
    boxShadow: pos.hovered
      ? '0 10px 28px -6px rgba(200, 255, 0, 0.55), inset 0 2px 3px rgba(255, 255, 255, 0.65), inset 0 -4px 8px rgba(45, 75, 0, 0.25)'
      : '0 8px 22px -8px rgba(200, 255, 0, 0.42), inset 0 2px 3px rgba(255, 255, 255, 0.55), inset 0 -4px 8px rgba(45, 75, 0, 0.22)',
  };

  const sharedClasses = cn(
    'relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-matte transition-[box-shadow,transform] duration-200 select-none',
    'focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-lime',
    disabled && 'pointer-events-none opacity-60',
    cfg.pill,
    className
  );

  const gloss = (
    <span
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-3 top-1 h-[38%] rounded-full bg-gradient-to-b from-white/55 to-transparent"
    />
  );

  if (href) {
    return (
      <motion.a
        href={href}
        onClick={onClick}
        onPointerMove={handleMove}
        onPointerLeave={() => setPos((p) => ({ ...p, hovered: false }))}
        whileTap={{ scale: 0.96 }}
        style={style}
        className={sharedClasses}
      >
        {gloss}
        <span className="relative z-10 whitespace-nowrap">{label}</span>
      </motion.a>
    );
  }

  return (
    <motion.button
      type={type}
      disabled={disabled}
      onClick={onClick}
      onPointerMove={handleMove}
      onPointerLeave={() => setPos((p) => ({ ...p, hovered: false }))}
      whileTap={{ scale: 0.96 }}
      style={style}
      className={sharedClasses}
    >
      {gloss}
      <span className="relative z-10 whitespace-nowrap">{label}</span>
    </motion.button>
  );
}

export function TinctureButton({
  label,
  to,
  href,
  type = 'button',
  disabled = false,
  loading = false,
  onClick,
  size = 'lg',
  width,
  className,
  textColor = '#10110f',
  renderer = 'webgl',
}: TinctureButtonProps) {
  const navigate = useNavigate();
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const [contextLost, setContextLost] = useState(false);
  const cfg = SIZE_CONFIG[size];
  const isDisabled = disabled || loading;

  const handleClick = () => {
    if (isDisabled) return;
    onClick?.();
    if (type === 'submit') {
      const form = wrapperRef.current?.closest('form');
      if (form) {
        form.requestSubmit();
      }
      return;
    }
    if (to) {
      navigate(to);
    }
  };

  useEffect(() => {
    if (renderer !== 'webgl' || contextLost) return;
    const wrapper = wrapperRef.current;
    if (!wrapper) return;

    const canvas = wrapper.querySelector('canvas');
    if (!canvas) return;

    const onLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };

    canvas.addEventListener('webglcontextlost', onLost, { once: true });
    return () => {
      canvas.removeEventListener('webglcontextlost', onLost);
    };
  }, [renderer, contextLost]);

  if (renderer === 'css' || contextLost) {
    return (
      <div ref={wrapperRef} className="inline-flex shrink-0 items-center justify-center">
        <LiquidPillFallback
          label={label}
          size={size}
          type={type}
          href={href}
          disabled={isDisabled}
          onClick={handleClick}
          className={className}
        />
      </div>
    );
  }

  return (
    <div
      ref={wrapperRef}
      aria-disabled={isDisabled || undefined}
      className={cn(
        'relative inline-flex shrink-0 items-center justify-center align-middle',
        isDisabled && 'pointer-events-none opacity-60',
        cfg.wrapper,
        className
      )}
    >
      <TinctureSlosh
        label={label}
        link={href}
        onClick={handleClick}
        background="transparent"
        textColor={textColor}
        buttonWidth={width ?? cfg.buttonWidth}
        buttonHeight={cfg.buttonHeight}
        radius={cfg.radius}
        font={{
          fontFamily: 'Inter',
          fontWeight: 600,
          fontSize: cfg.fontSize,
        }}
        colors={{
          mode: 'gradient',
          base: '#c8ff00',
          dye: '#b8d8a5',
          dyes: ['#c8ff00', '#e8ff66', '#b8d8a5', '#8be000'],
        }}
        reflection={{
          intensity: 42,
          distance: 16,
          blur: 14,
        }}
        response={{
          reach: 1,
          pour: 5,
          stir: 5,
          swirl: 5,
          ripple: 5,
          wobble: 5,
          dent: 4,
          letters: 4,
          press: 5,
        }}
        fade={2.6}
        advanced={{
          depth: 58,
          gloss: 85,
          refraction: 90,
          gradientSpan: 1.5,
          detail: 95,
          waveSpeed: 2.1,
          vignette: 0,
        }}
        style={{
          background: 'transparent',
          aspectRatio: 'auto',
        }}
      />
    </div>
  );
}
