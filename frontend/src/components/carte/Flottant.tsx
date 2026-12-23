import { useEffect, useRef, type ReactNode } from "react";
import L from "leaflet";

/** Élément posé sur la carte : les clics et la molette ne déplacent pas la carte. */
export function Flottant({ className, children }: { className?: string; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    L.DomEvent.disableClickPropagation(ref.current);
    L.DomEvent.disableScrollPropagation(ref.current);
  }, []);
  return <div ref={ref} className={`pointer-events-auto absolute z-[1000] ${className ?? ""}`}>{children}</div>;
}
