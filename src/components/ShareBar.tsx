"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "framer-motion";
import { Share2, Check, Copy, X } from "lucide-react";
import { type SimState, buildShareUrl, buildEmbedCode } from "@/lib/share";

interface Props {
  state: SimState;
}

function CopyField({ label, value, multiline }: { label: string; value: string; multiline?: boolean }) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard indisponible : on ignore */
    }
  }

  const fieldClass =
    "w-full rounded-lg border border-border bg-surface/60 text-foreground outline-none transition focus:border-primary";

  return (
    <div>
      <p className="mb-1.5 text-xs font-medium uppercase tracking-wide text-foreground-muted">{label}</p>
      <div className="flex items-start gap-2">
        {multiline ? (
          <textarea
            readOnly
            value={value}
            rows={3}
            onFocus={(e) => e.currentTarget.select()}
            className={`${fieldClass} resize-none p-2.5 font-mono text-xs leading-relaxed`}
          />
        ) : (
          <input
            readOnly
            value={value}
            onFocus={(e) => e.currentTarget.select()}
            className={`${fieldClass} px-3 py-2 text-sm`}
          />
        )}
        <button
          type="button"
          onClick={copy}
          className="btn-primary flex shrink-0 items-center gap-1.5 px-3 py-2 text-xs font-semibold"
        >
          {copied ? <Check size={14} /> : <Copy size={14} />} {copied ? "Copié" : "Copier"}
        </button>
      </div>
    </div>
  );
}

export default function ShareBar({ state }: Props) {
  const [open, setOpen] = useState(false);
  const [origin, setOrigin] = useState("");

  useEffect(() => {
    if (typeof window !== "undefined") setOrigin(window.location.origin);
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  const btn =
    "flex items-center gap-2 rounded-lg border border-border bg-surface/50 px-3 py-2 text-sm text-foreground-muted transition hover:border-primary hover:text-foreground";

  const shareUrl = buildShareUrl(origin, state);
  const embedCode = buildEmbedCode(origin, state);

  return (
    <>
      <div className="flex">
        <button type="button" className={btn} onClick={() => setOpen(true)}>
          <Share2 size={15} /> Partager / Intégrer
        </button>
      </div>

      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {open && (
              <motion.div
                className="fixed inset-0 z-50 grid place-items-center p-4"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                onMouseDown={() => setOpen(false)}
              >
                <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
                <motion.div
                  role="dialog"
                  aria-modal="true"
                  aria-label="Partager et intégrer la simulation"
                  className="relative z-10 w-full max-w-lg rounded-2xl border border-border p-6"
                  style={{ background: "#0d1424", boxShadow: "0 24px 70px -24px rgba(0,0,0,0.75)" }}
                  initial={{ opacity: 0, scale: 0.96, y: 10 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96, y: 10 }}
                  transition={{ duration: 0.2, ease: "easeOut" }}
                  onMouseDown={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    aria-label="Fermer"
                    onClick={() => setOpen(false)}
                    className="absolute right-4 top-4 text-foreground-muted transition hover:text-foreground"
                  >
                    <X size={18} />
                  </button>

                  <h3 className="text-gold-gradient mb-1 text-lg font-bold">Partager &amp; intégrer</h3>
                  <p className="mb-5 text-sm text-foreground-muted">
                    Partage ta simulation, ou intègre le simulateur sur n’importe quel site en collant le code ci-dessous.
                  </p>

                  <div className="space-y-5">
                    <CopyField label="Lien de partage" value={shareUrl} />
                    <CopyField label="Code d’intégration (iframe)" value={embedCode} multiline />
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body,
        )}
    </>
  );
}
