import Link from "next/link";
import { HeartPulseIcon, ShieldAlertIcon } from "lucide-react";

import { FooterAccountLinks } from "@/components/layout/footer-account-links";
import { NAV_LINKS, X_PROFILE_URL } from "@/lib/navigation";

const LINK_CLASS =
  "text-sm text-muted-foreground transition-colors hover:text-foreground";

export function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-border/70 bg-muted/30">
      <div className="mx-auto w-full max-w-6xl px-6 py-12">
        <div className="grid gap-10 md:grid-cols-[1.6fr_1fr_1fr]">
          <div className="max-w-sm space-y-4">
            <Link
              href="/"
              aria-label="CareSync home"
              className="inline-flex items-center gap-2.5 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                <HeartPulseIcon aria-hidden="true" className="size-5" />
              </span>
              <span className="text-base font-semibold tracking-tight">
                CareSync
              </span>
            </Link>
            <p className="text-sm leading-relaxed text-muted-foreground">
              CareSync brings appointments, specialist search, and care
              coordination together for patients, operators, and
              administrators.
            </p>
            <a
              href={X_PROFILE_URL}
              target="_blank"
              rel="noopener noreferrer"
              aria-label="CareSync on X (opens in a new tab)"
              className="inline-flex size-9 items-center justify-center rounded-lg border border-border bg-background text-muted-foreground transition-colors outline-none hover:border-foreground/20 hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
            >
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className="size-4"
                fill="currentColor"
              >
                <path d="M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.638 7.584H.474l8.6-9.83L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z" />
              </svg>
            </a>
          </div>

          <nav aria-label="Explore">
            <h2 className="text-sm font-semibold">Explore</h2>
            <ul className="mt-4 space-y-2.5">
              {NAV_LINKS.map((link) => (
                <li key={link.href}>
                  <Link href={link.href} className={LINK_CLASS}>
                    {link.label}
                  </Link>
                </li>
              ))}
              <li>
                <Link href="/about" className={LINK_CLASS}>
                  About CareSync
                </Link>
              </li>
              <li>
                <Link href="/contact" className={LINK_CLASS}>
                  Contact &amp; support
                </Link>
              </li>
            </ul>
          </nav>

          <nav aria-label="Account">
            <h2 className="text-sm font-semibold">Account</h2>
            <div className="mt-4">
              <FooterAccountLinks />
            </div>
          </nav>
        </div>

        <div
          role="note"
          aria-label="Medical disclaimer"
          className="mt-10 flex gap-3 rounded-xl border border-border/80 bg-background/70 p-4 sm:p-5"
        >
          <ShieldAlertIcon
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-amber-600 dark:text-amber-400"
          />
          <div className="space-y-1">
            <p className="text-sm font-semibold">Medical disclaimer</p>
            <p className="text-sm leading-relaxed text-muted-foreground">
              CareSync helps you find clinicians and manage appointments, but
              it does not provide medical advice, diagnosis, or treatment. The
              AI Health Assistant offers general guidance only and is not a
              substitute for a licensed professional. If you think you may
              have a medical emergency, call your local emergency number
              immediately.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-col gap-2 border-t border-border/70 pt-6 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {year} CareSync. All rights reserved.</p>
          <p>Care, coordinated from one place.</p>
        </div>
      </div>
    </footer>
  );
}
