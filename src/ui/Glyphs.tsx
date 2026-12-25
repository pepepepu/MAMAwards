interface StarProps {
  className?: string;
}

export function Star({ className = "" }: StarProps) {
  return (
    <svg className={`star ${className}`.trim()} viewBox="-10 -10 20 20" aria-hidden="true" focusable="false">
      <path d="M0-10C.8-2.5 2.5-.8 10 0 2.5.8.8 2.5 0 10-.8 2.5-2.5.8-10 0-2.5-.8-.8-2.5 0-10Z" />
    </svg>
  );
}
