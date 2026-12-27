"use client";

import Link from "next/link";
import { HeaderMenu } from "@/components/ui/MenuList";
import { PlanAvatar, PlanBadge, PlanChip } from "@/components/plan/PlanBadge";
import { useCallback, useEffect, useRef, useState } from "react";
import { ChevronDown, LayoutGrid, LifeBuoy, LogOut, Mail, Menu, X } from "lucide-react";
import { useNavAccount, signOutEverywhere } from "@/components/site/navAccount";
import { Logo } from "@/components/brand/Logo";
import { NAV_LINKS, type NavKey } from "@/lib/site";

const NARROW_AFTER = 60;

/**
 * The shared public navigation: a fixed dark pill above every public page.
 *
 * Two behaviours worth knowing before touching this:
 *
 * 1. The bar narrows to the content grid past 60px of scroll.
 * 2. It lifts away while an element marked `data-nav-hide` sits under it. The
 *    guard is computed from the bar's RESTING footprint, never its live rect -
 *    reading the live rect while hidden collapses the test, the bar animates
 *    back in, and (since the handler only runs on scroll) it comes to rest on
 *    top of the very section it was avoiding.
 */
export function SiteNav({ current }: { current?: NavKey }) {
  const bar = useRef<HTMLElement | null>(null);
  const [narrow, setNarrow] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  // The section links, on a screen too narrow to show them in the bar.
  const [sectionsOpen, setSectionsOpen] = useState(false);

  const account = useNavAccount();

  useEffect(() => {
    const measure = () => {
      const el = bar.current;
      if (!el) return;

      const scrolled = window.scrollY > NARROW_AFTER;
      setNarrow(scrolled);

      const restingTop = scrolled ? 14 : 29;
      const guard = restingTop + el.offsetHeight + 12;

      // At the very top the bar always shows, even over a marked hero.
      const over =
        window.scrollY > NARROW_AFTER &&
        Array.from(document.querySelectorAll("[data-nav-hide]")).some((section) => {
          const r = section.getBoundingClientRect();
          return r.top < guard && r.bottom > 0;
        });
      setHidden(over);
    };

    measure();
    window.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, []);

  useEffect(() => {
    if (!menuOpen) return;
    const onDown = (e: PointerEvent) => {
      if (bar.current && !bar.current.contains(e.target as Node)) setMenuOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  useEffect(() => {
    if (!sectionsOpen) return;
    const onDown = (e: PointerEvent) => {
      if (bar.current && !bar.current.contains(e.target as Node)) setSectionsOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSectionsOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [sectionsOpen]);

  const onSignOut = useCallback(async () => {
    setMenuOpen(false);
    await signOutEverywhere();
  }, []);

  const viewer = account === "unknown" ? null : account;
  const signedIn = !!viewer;

  return (
    <header
      ref={bar}
      className="lf-nav"
      data-narrow={narrow}
      data-hidden={hidden}
      aria-label="Livoform form builder"
    >
      <Link
        href={signedIn ? "/app" : "/"}
        className="lf-nav-logo"
        aria-label={signedIn ? "Livoform, go to your dashboard" : "Livoform home"}
      >
        <span className="lf-nav-logo-full">
          <Logo size={19} tone="current" />
        </span>
        <span className="lf-nav-logo-mark">
          <Logo size={19} tone="current" wordmark={false} />
        </span>
      </Link>

      <nav className="lf-nav-links" aria-label="Sections">
        {NAV_LINKS.map((l) => (
          <Link
            key={l.id}
            href={l.href}
            className="lf-nav-link"
            aria-current={current === l.id ? "page" : undefined}
          >
            {l.label}
          </Link>
        ))}
      </nav>

      <span className="lf-nav-spacer" />

      <span className="lf-nav-sections">
        <button
          type="button"
          className="lf-nav-burger"
          aria-label={sectionsOpen ? "Close the menu" : "Menu"}
          aria-expanded={sectionsOpen}
          aria-controls="lf-nav-sheet"
          onClick={() => {
            setMenuOpen(false);
            setSectionsOpen((o) => !o);
          }}
        >
          {sectionsOpen ? <X size={19} strokeWidth={1.8} aria-hidden /> : <Menu size={19} strokeWidth={1.8} aria-hidden />}
        </button>
        {sectionsOpen && (
          <nav id="lf-nav-sheet" className="lf-nav-sheet" aria-label="Sections">
            {NAV_LINKS.map((l) => (
              <Link
                key={l.id}
                href={l.href}
                className="lf-nav-sheet-link"
                aria-current={current === l.id ? "page" : undefined}
                onClick={() => setSectionsOpen(false)}
              >
                {l.label}
              </Link>
            ))}
          </nav>
        )}
      </span>

      {signedIn ? (
        <span className="lf-nav-account">
          <button
            type="button"
            className="lf-nav-capsule"
            onClick={() => setMenuOpen((o) => !o)}
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            aria-label={`${viewer.name}, account menu`}
          >
            <PlanAvatar plan={viewer.plan}>
              {viewer.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img className="lf-nav-initials lf-nav-avatar" src={viewer.image} alt="" />
              ) : (
                <span className="lf-nav-initials" aria-hidden>
                  {viewer.initials}
                </span>
              )}
            </PlanAvatar>
            <span className="lf-nav-name">{viewer.name}</span>
            <span className="lf-nav-caret">
              <ChevronDown size={15} strokeWidth={1.8} aria-hidden />
            </span>
          </button>

          {menuOpen && (
            <HeaderMenu label="Account" className="lf-nav-menu">
              <span className="lf-nav-menu-head">
                <span
                  style={{
                    display: "block",
                    fontSize: 14.5,
                    fontWeight: 500,
                    color: "var(--neutral-900)",
                  }}
                >
                  {viewer.name}
                </span>
                <span
                  style={{
                    display: "block",
                    marginTop: 2,
                    fontSize: 12.5,
                    color: "var(--color-text-tertiary)",
                    overflow: "hidden",
                    textOverflow: "ellipsis",
                    whiteSpace: "nowrap",
                  }}
                >
                  {viewer.email}
                </span>
                <PlanChip plan={viewer.plan} />
              </span>
              <span className="lf-nav-menu-rule" />
              <Link href="/app" role="menuitem" className="lf-nav-menu-item">
                <LayoutGrid size={16} strokeWidth={1.8} aria-hidden />
                Dashboard
              </Link>
              <Link href="/help" role="menuitem" className="lf-nav-menu-item">
                <LifeBuoy size={16} strokeWidth={1.8} aria-hidden />
                Help center
              </Link>
              <Link href="/contact" role="menuitem" className="lf-nav-menu-item">
                <Mail size={16} strokeWidth={1.8} aria-hidden />
                Contact
              </Link>
              <span className="lf-nav-menu-rule" style={{ margin: "6px 8px" }} />
              <button
                type="button"
                role="menuitem"
                className="lf-nav-menu-item lf-nav-menu-danger"
                onClick={onSignOut}
              >
                <LogOut size={16} strokeWidth={1.8} aria-hidden />
                Log out
              </button>
            </HeaderMenu>
          )}
        </span>
      ) : account === "unknown" ? (
        // Not known yet (the page is static). Both are drawn and CSS picks
        // one from the note the <head> script read: the avatar for someone
        // remembered as signed in, "Sign in" for everyone else. No flash
        // either way. See src/lib/viewerHint.ts.
        <>
          <span className="lf-nav-out">
            <SignedOutLinks />
          </span>
          <span className="lf-nav-account lf-nav-hint">
            <Link href="/app" className="lf-nav-capsule" aria-label="Your dashboard">
              <span className="lf-planavatar">
                <span className="lf-nav-initials lf-nav-hint-face" />
                <PlanBadge plan="pro" />
                <PlanBadge plan="business" />
              </span>
              <span className="lf-nav-name lf-nav-hint-name" />
              <span className="lf-nav-caret">
                <ChevronDown size={15} strokeWidth={1.8} aria-hidden />
              </span>
            </Link>
          </span>
        </>
      ) : (
        <SignedOutLinks />
      )}
    </header>
  );
}

function SignedOutLinks() {
  return (
    <>
      <Link href="/signin" className="lf-nav-signin">
        Sign in
      </Link>
      <Link href="/signup" className="lf-nav-signup">
        Sign up
      </Link>
    </>
  );
}
