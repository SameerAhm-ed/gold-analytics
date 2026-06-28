"use client";

import { AnimatePresence, motion } from "framer-motion";
import { BellRing } from "lucide-react";

export interface Toast {
  id: number;
  message: string;
}

export function Toaster({ toasts }: { toasts: Toast[] }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 top-0 z-50 mx-auto flex w-full max-w-md flex-col gap-2 px-5 pt-3">
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: -20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.96 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            className="glass flex items-center gap-3 rounded-2xl px-4 py-3 shadow-2xl ring-1 ring-gold/30"
          >
            <BellRing className="size-5 shrink-0 text-gold" />
            <p className="text-sm font-medium">{t.message}</p>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
