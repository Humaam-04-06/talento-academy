export const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0 },
};

export const fadeIn = {
  hidden: { opacity: 0 },
  show: { opacity: 1 },
};

export const stagger = {
  hidden: {},
  show: {
    transition: {
      staggerChildren: 0.08,
    },
  },
};

export const transitionFast = { duration: 0.2, ease: [0.22, 1, 0.36, 1] as const };
export const transitionBase = { duration: 0.3, ease: [0.22, 1, 0.36, 1] as const };
export const transitionSlow = { duration: 0.45, ease: [0.22, 1, 0.36, 1] as const };
