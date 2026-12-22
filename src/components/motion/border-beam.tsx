'use client';

const BEAM_BASE_CLASS = 'tb-border-beam';
const BEAM_VARIANT_CLASS = {
  primary: 'tb-border-beam-primary',
  warm: 'tb-border-beam-warm',
} as const;

interface BorderBeamProps {
  variant?: keyof typeof BEAM_VARIANT_CLASS;
  className?: string;
}

/** Renders a bounded Violet V4 border highlight sweep along a rounded interactive surface. */
export function BorderBeam({ variant = 'primary', className }: BorderBeamProps) {
  return (
    <span
      aria-hidden="true"
      data-border-beam={variant}
      className={`${BEAM_BASE_CLASS} ${BEAM_VARIANT_CLASS[variant]}${className ? ` ${className}` : ''}`}
    />
  );
}
