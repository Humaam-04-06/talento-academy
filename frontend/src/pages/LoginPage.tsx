import { motion } from 'framer-motion';
import { LoginForm } from '@/features/authentication/LoginForm';
import { usePrefersReducedMotion } from '@/hooks/usePrefersReducedMotion';
import { fadeUp, stagger, transitionSlow } from '@/utils/motion';

export function LoginPage() {
  const reduced = usePrefersReducedMotion();

  return (
    <motion.div initial={reduced ? false : 'hidden'} animate="show" variants={stagger}>
      <motion.p
        variants={fadeUp}
        transition={transitionSlow}
        className="text-sm font-semibold uppercase tracking-[0.18em] text-lime"
      >
        Welcome back
      </motion.p>
      <motion.h2
        variants={fadeUp}
        transition={transitionSlow}
        className="mt-3 font-display text-[2rem] leading-tight"
      >
        Sign in
      </motion.h2>
      <motion.p variants={fadeUp} transition={transitionSlow} className="mt-3 text-muted">
        Use your academy email and password to continue.
      </motion.p>
      <motion.div variants={fadeUp} transition={transitionSlow} className="mt-8">
        <LoginForm />
      </motion.div>
    </motion.div>
  );
}
