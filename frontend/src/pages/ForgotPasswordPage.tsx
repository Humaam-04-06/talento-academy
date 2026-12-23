import { SlideFillLink } from '@/components/ui/SlideFill';
import { TinctureButton } from '@/components/ui/TinctureButton';

export function ForgotPasswordPage() {
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">Account help</p>
      <h2 className="mt-3 font-display text-[2rem] leading-tight">Password reset</h2>
      <p className="mt-3 text-muted">
        Password reset is not available yet because the academy authentication service does not
        currently provide a reset endpoint. You can return to login or send an inquiry.
      </p>
      <div className="mt-8 flex flex-col items-center gap-4">
        <TinctureButton label="Back to login" to="/login" size="lg" width={1140} className="w-[260px]" />
        <SlideFillLink to="/inquiry" variant="outline" size="lg" className="w-full">
          Send an inquiry
        </SlideFillLink>
      </div>
    </div>
  );
}
