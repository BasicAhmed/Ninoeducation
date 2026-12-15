"use client";

import { useEffect, useRef } from "react";

/**
 * Draw-to-sign pad (finger, stylus or mouse). Reports a trimmed PNG data
 * URL after every stroke, or null when cleared/empty.
 */
export function SignaturePad({
  onChange,
  hint = "Sign above with your finger or mouse",
  clearLabel = "Clear",
}: {
  onChange: (png: string | null) => void;
  hint?: string;
  clearLabel?: string;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false);
  const strokes = useRef(0);

  useEffect(() => {
    const c = canvas.current!;
    const ratio = window.devicePixelRatio || 1;
    let lastWidth = 0;
    const fit = () => {
      const { width, height } = c.getBoundingClientRect();
      // Phones fire resize when the keyboard or address bar moves; only a
      // real width change should reset the pad, or the signature vanishes.
      if (Math.round(width) === lastWidth) return;
      lastWidth = Math.round(width);
      c.width = width * ratio;
      c.height = height * ratio;
      const ctx = c.getContext("2d")!;
      ctx.scale(ratio, ratio);
      ctx.lineWidth = 2.2;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.strokeStyle = "#0b0d0f";
      strokes.current = 0;
      onChange(null);
    };
    fit();
    window.addEventListener("resize", fit);
    return () => window.removeEventListener("resize", fit);
  }, [onChange]);

  const point = (e: React.PointerEvent) => {
    const r = canvas.current!.getBoundingClientRect();
    return { x: e.clientX - r.left, y: e.clientY - r.top };
  };

  return (
    <div>
      <canvas
        ref={canvas}
        className="h-40 w-full touch-none rounded-xl border-2 border-dashed border-nino-line bg-white"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          drawing.current = true;
          const ctx = canvas.current!.getContext("2d")!;
          const p = point(e);
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x + 0.1, p.y + 0.1);
          ctx.stroke();
        }}
        onPointerMove={(e) => {
          if (!drawing.current) return;
          const ctx = canvas.current!.getContext("2d")!;
          const p = point(e);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }}
        onPointerUp={() => {
          if (!drawing.current) return;
          drawing.current = false;
          strokes.current++;
          onChange(canvas.current!.toDataURL("image/png"));
        }}
      />
      <div className="mt-1 flex justify-between text-xs text-nino-ink/50">
        <span>{hint}</span>
        <button
          type="button"
          onClick={() => {
            const c = canvas.current!;
            c.getContext("2d")!.clearRect(0, 0, c.width, c.height);
            strokes.current = 0;
            onChange(null);
          }}
          className="underline"
        >
          {clearLabel}
        </button>
      </div>
    </div>
  );
}
