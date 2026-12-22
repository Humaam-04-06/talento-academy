import { Link } from 'react-router-dom';

export function ForgotPasswordPage() {
  return (
    <div>
      <p className="text-sm font-semibold uppercase tracking-[0.18em] text-lime">Account help</p>
      <h2 className="mt-3 font-display text-[2rem] leading-tight">Password reset</h2>
      <p className="mt-3 text-muted">
        Password reset is not available yet because the academy authentication service does not
        currently provide a reset endpoint. You can return to login or send an inquiry.
      </p>
      <div className="mt-8 flex flex-col gap-3">
        <Link
          to="/login"
          className="inline-flex h-12 items-center justify-center rounded-full bg-lime font-semibold text-matte"
        >
          Back to login
        </Link>
        <Link
          to="/inquiry"
          className="inline-flex h-12 items-center justify-center rounded-full border border-line font-semibold text-warm"
        >
          Send an inquiry
        </Link>
      </div>
    </div>
  );
}
