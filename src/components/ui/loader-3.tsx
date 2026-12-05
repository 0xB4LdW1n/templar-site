import { cn } from "@/lib/utils";
import "./loader-3.css";

// The cube that builds itself, after the "loader-3" block of 21st.dev (Uiverse.io, Admin12121, MIT): eight pieces
// come down onto a plate and build a cube; the cube is sealed (one whole cube, .whole, takes their place), the
// plate lights up and the cube sinks into it, then it starts again.
// Plain markup and CSS, so Astro renders it without JavaScript (no client: directive). Decorative: hidden from
// assistive tech. Colours, sizes and motion live in loader-3.css.

const BOXES = [0, 1, 2, 3, 4, 5, 6, 7];

export function Component({ className }: { className?: string }) {
  return (
    <div className={cn("lq-cube", className)} aria-hidden="true">
      <div className="ground">
        <div />
      </div>
      <div className="body">
        {BOXES.map((n) => (
          <div key={n} className={`box box${n}`}>
            <div />
          </div>
        ))}
        <div className="box whole">
          <div />
        </div>
      </div>
    </div>
  );
}

export default Component;
