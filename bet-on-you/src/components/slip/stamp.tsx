"use client";

import { motion } from "motion/react";
import { cn } from "@/lib/utils";

/** A rubber stamp that lands with a thump. */
export function Stamp({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.span
      initial={{ scale: 2.4, opacity: 0, rotate: -20 }}
      animate={{ scale: 1, opacity: 1, rotate: -9 }}
      transition={{ type: "spring", stiffness: 420, damping: 22 }}
      className={cn("pointer-events-none inline-block rounded-md border-4 border-stamp bg-turf px-3 py-1 font-heading text-3xl leading-none font-black text-stamp", className)}
    >
      {children}
    </motion.span>
  );
}
