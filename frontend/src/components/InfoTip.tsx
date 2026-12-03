import { Info } from "lucide-react";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";

/** Botón «i» con la ayuda en una burbuja: se abre al pasar el cursor, al enfocarlo con teclado o al pulsarlo (móvil),
 *  y se cierra con Escape o al pulsar fuera. Sustituye a los párrafos de ayuda para que la pantalla quede limpia. */
export function InfoTip({ label = "Más información", children }: { label?: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [pinned, setPinned] = useState(false);
  const [pos, setPos] = useState<{ left: number; top?: number; bottom?: number }>({ left: 8 });
  const btn = useRef<HTMLButtonElement>(null);
  const id = useId();

  const show = () => {
    const r = btn.current?.getBoundingClientRect();
    if (r) {
      const left = Math.min(Math.max(8, r.left + r.width / 2 - 140), Math.max(8, window.innerWidth - 288));
      setPos(r.bottom > window.innerHeight * 0.65 ? { left, bottom: window.innerHeight - r.top + 8 } : { left, top: r.bottom + 8 });
    }
    setOpen(true);
  };
  const hide = () => {
    setOpen(false);
    setPinned(false);
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && hide();
    const onDown = (e: MouseEvent) => !btn.current?.contains(e.target as Node) && hide();
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onDown);
    window.addEventListener("scroll", hide, true);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onDown);
      window.removeEventListener("scroll", hide, true);
    };
  }, [open]);

  return (
    <span className="info-tip">
      <button
        ref={btn}
        type="button"
        className="info-tip-btn"
        aria-label={label}
        aria-expanded={open}
        aria-describedby={open ? id : undefined}
        onMouseEnter={show}
        onMouseLeave={() => !pinned && setOpen(false)}
        onFocus={show}
        onBlur={() => !pinned && setOpen(false)}
        onClick={() => (open && pinned ? hide() : (show(), setPinned(true)))}
      >
        <Info size={15} aria-hidden="true" />
      </button>
      {open && (
        <span role="tooltip" id={id} className="info-pop" style={pos}>
          {children}
        </span>
      )}
    </span>
  );
}
