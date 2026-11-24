import { useRef, type ReactNode } from "react";
import { useFormViewport } from "../../hooks/useFormViewport";

export function FormViewport({ children, className, enabled = true }: {
  children: ReactNode;
  className: string;
  enabled?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useFormViewport(ref, enabled);

  return (
    <div ref={ref} className={className} data-form-viewport={enabled ? "" : undefined}>
      {enabled && <div aria-hidden="true" data-form-viewport-baseline />}
      {children}
    </div>
  );
}
