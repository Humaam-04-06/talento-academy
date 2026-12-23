import React, { useRef, useState } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
} from 'framer-motion';
import { Menu, X } from 'lucide-react';
import { cn } from '@/utils/cn';

interface NavbarProps {
  children: React.ReactNode;
  className?: string;
}

interface NavBodyProps {
  children: React.ReactNode;
  className?: string;
  visible?: boolean;
}

interface NavItemsProps {
  items: {
    name: string;
    link: string;
  }[];
  className?: string;
  onItemClick?: () => void;
}

interface MobileNavProps {
  children: React.ReactNode;
  className?: string;
  visible?: boolean;
}

interface MobileNavHeaderProps {
  children: React.ReactNode;
  className?: string;
}

interface MobileNavMenuProps {
  children: React.ReactNode;
  className?: string;
  isOpen: boolean;
  onClose: () => void;
}

export const Navbar = ({ children, className }: NavbarProps) => {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollY } = useScroll();
  const [visible, setVisible] = useState<boolean>(false);

  useMotionValueEvent(scrollY, 'change', (latest) => {
    setVisible(latest > 60);
  });

  return (
    <motion.header
      ref={ref}
      className={cn('sticky inset-x-0 top-0 z-40 w-full px-3 pt-2 md:px-4', className)}
    >
      {React.Children.map(children, (child) =>
        React.isValidElement(child)
          ? React.cloneElement(
            child as React.ReactElement<{ visible?: boolean }>,
            { visible }
          )
          : child
      )}
    </motion.header>
  );
};

export const NavBody = ({ children, className, visible }: NavBodyProps) => {
  return (
    <motion.div
      animate={{
        backdropFilter: visible ? 'blur(12px)' : 'none',
        boxShadow: visible
          ? '0 0 24px rgba(0, 0, 0, 0.32), 0 1px 1px rgba(0, 0, 0, 0.25), 0 0 0 1px rgba(48, 52, 44, 0.9), 0 16px 48px rgba(0, 0, 0, 0.35), 0 1px 0 rgba(200, 255, 0, 0.08) inset'
          : 'none',
        width: visible ? 'min(92%, 1040px)' : '100%',
        y: visible ? 10 : 0,
      }}
      transition={{
        type: 'spring',
        stiffness: 200,
        damping: 42,
      }}
      className={cn(
        'relative z-[60] mx-auto hidden w-full max-w-7xl flex-row items-center justify-between self-start rounded-full bg-transparent px-4 py-2.5 lg:flex xl:px-5',
        visible && 'bg-matte/85',
        className
      )}
    >
      {children}
    </motion.div>
  );
};

export const NavItems = ({ items, className, onItemClick }: NavItemsProps) => {
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <motion.div
      onMouseLeave={() => setHovered(null)}
      className={cn(
        'hidden flex-1 flex-row items-center justify-center space-x-1 text-sm font-medium lg:flex',
        className
      )}
    >
      {items.map((item, idx) => (
        <a
          onMouseEnter={() => setHovered(idx)}
          onClick={onItemClick}
          className="relative px-3.5 py-2 text-muted transition-colors hover:text-warm"
          key={`link-${idx}`}
          href={item.link}
        >
          {hovered === idx && (
            <motion.div
              layoutId="hovered"
              className="absolute inset-0 h-full w-full rounded-full bg-olive"
            />
          )}
          <span className="relative z-20">{item.name}</span>
        </a>
      ))}
    </motion.div>
  );
};

export const MobileNav = ({ children, className, visible }: MobileNavProps) => {
  return (
    <motion.div
      animate={{
        backdropFilter: visible ? 'blur(12px)' : 'none',
        boxShadow: visible
          ? '0 0 24px rgba(0, 0, 0, 0.32), 0 0 0 1px rgba(48, 52, 44, 0.9), 0 12px 32px rgba(0, 0, 0, 0.35)'
          : 'none',
        width: visible ? '94%' : '100%',
        paddingRight: visible ? '14px' : '8px',
        paddingLeft: visible ? '14px' : '8px',
        borderRadius: visible ? '18px' : '24px',
        y: visible ? 8 : 0,
      }}
      transition={{
        type: 'spring',
        stiffness: 200,
        damping: 42,
      }}
      className={cn(
        'relative z-50 mx-auto flex w-full max-w-[calc(100vw-1rem)] flex-col items-center justify-between bg-transparent py-2.5 lg:hidden',
        visible && 'bg-matte/88',
        className
      )}
    >
      {children}
    </motion.div>
  );
};

export const MobileNavHeader = ({
  children,
  className,
}: MobileNavHeaderProps) => {
  return (
    <div className={cn('flex w-full flex-row items-center justify-between', className)}>
      {children}
    </div>
  );
};

export const MobileNavMenu = ({
  children,
  className,
  isOpen,
}: MobileNavMenuProps) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -6 }}
          transition={{ duration: 0.2 }}
          className={cn(
            'absolute inset-x-0 top-16 z-50 flex w-full flex-col items-start justify-start gap-4 rounded-2xl border border-line bg-charcoal/95 px-4 py-6 shadow-2xl backdrop-blur-md',
            className
          )}
        >
          {children}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export const MobileNavToggle = ({
  isOpen,
  onClick,
}: {
  isOpen: boolean;
  onClick: () => void;
}) => {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={isOpen ? 'Close menu' : 'Open menu'}
      className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-line bg-charcoal text-warm transition hover:border-lime hover:text-lime"
    >
      {isOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
    </button>
  );
};

export const NavbarLogo = ({ children }: { children?: React.ReactNode }) => {
  return (
    <a
      href="/"
      className="relative z-20 mr-4 flex items-center space-x-2 px-1 py-1 text-sm font-normal text-warm"
    >
      {children ?? (
        <>
          <img src="/talento-logo.png" alt="Talento Academy logo" width={30} height={30} />
          <span className="font-display font-semibold text-warm">Academy</span>
        </>
      )}
    </a>
  );
};

export const NavbarButton = ({
  href,
  as: Tag = 'a',
  children,
  className,
  variant = 'primary',
  ...props
}: {
  href?: string;
  as?: React.ElementType;
  children: React.ReactNode;
  className?: string;
  variant?: 'primary' | 'secondary' | 'dark' | 'gradient';
} & (
    | React.ComponentPropsWithoutRef<'a'>
    | React.ComponentPropsWithoutRef<'button'>
  )) => {
  const baseStyles =
    'px-4 py-2 rounded-full text-sm font-semibold relative cursor-pointer hover:-translate-y-0.5 transition duration-200 inline-block text-center';

  const variantStyles = {
    primary: 'bg-lime text-matte',
    secondary: 'bg-transparent text-warm hover:text-lime',
    dark: 'bg-charcoal text-warm border border-line hover:border-lime',
    gradient: 'bg-gradient-to-b from-lime to-mint text-matte',
  };

  return (
    <Tag
      href={href || undefined}
      className={cn(baseStyles, variantStyles[variant], className)}
      {...props}
    >
      {children}
    </Tag>
  );
};
