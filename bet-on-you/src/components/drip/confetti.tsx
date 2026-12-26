"use client";

import { motion } from "motion/react";

const COLOURS = ["bg-steel", "bg-pop", "bg-water", "bg-flame", "bg-felt"];
const SHAPES = ["size-3 rounded-full", "h-4 w-2.5 rounded-xs", "size-3.5 rounded-sm"];

/** Thrown from the middle of whatever it sits in. A fixed spread, so no two renders disagree. */
export function Confetti({ pieces = 44, reach = 190, fall = 320 }: { pieces?: number; reach?: number; fall?: number }) {
  return (
    <span className="pointer-events-none absolute inset-0" aria-hidden>
      {Array.from({ length: pieces }, (_, i) => {
        const angle = (i / pieces) * Math.PI * 2;
        const far = reach * (0.55 + ((i * 47) % 100) / 110);
        const y = Math.sin(angle) * far;
        return (
          <motion.span
            key={i}
            className={`absolute top-1/2 left-1/2 ${SHAPES[i % SHAPES.length]} ${COLOURS[i % COLOURS.length]}`}
            initial={{ x: 0, y: 0, opacity: 1, rotate: 0 }}
            animate={{ x: Math.cos(angle) * far, y: [0, y - fall / 4, y + fall], rotate: (i % 2 ? 1 : -1) * 400, opacity: [1, 1, 0] }}
            transition={{ duration: fall > 100 ? 1.9 : 0.8, ease: "easeOut" }}
          />
        );
      })}
    </span>
  );
}
