import { useEffect, useRef, useState } from "react";
import { BRAND, NAV_LINKS } from "../../constants";
import { Logo } from "../Logo";

export function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    document.body.style.overflow = menuOpen ? "hidden" : "";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        toggleRef.current?.focus();
        return;
      }
      if (event.key !== "Tab") return;

      // Keep Tab inside the open menu: the page behind it is scroll-locked.
      const focusable = [
        toggleRef.current,
        ...Array.from(menuRef.current?.querySelectorAll<HTMLElement>("a[href]") ?? []),
      ].filter((element): element is HTMLElement => element !== null);
      const first = focusable[0];
      const last = focusable.at(-1);
      if (!first || !last) return;
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      } else if (!focusable.includes(document.activeElement as HTMLElement)) {
        event.preventDefault();
        first.focus();
      }
    };
    if (menuOpen) document.addEventListener("keydown", onKeyDown);

    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header
      className={`sticky top-0 z-50 transition-all duration-300 ${
        scrolled
          ? "border-b border-light-lavender/80 bg-cream/95 shadow-soft backdrop-blur-md"
          : "bg-cream/80 backdrop-blur-sm"
      }`}
    >
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-3 sm:px-8 lg:px-12">
        <a
          href="#home"
          className="flex items-center gap-3 rounded-full leading-none text-deep-blue focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-deep-blue"
        >
          <Logo size="sm" linked={false} />
          <span className="hidden sm:block">
            <span className="block font-display text-xl font-bold">Kneaded with Love</span>
            <span className="mt-1 block font-body text-xs font-bold tracking-[0.12em] text-lavender uppercase">
              West Boca bakery
            </span>
          </span>
          <span className="sr-only sm:hidden">{BRAND.name}, back to home</span>
        </a>

        <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
          {NAV_LINKS.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className="font-body text-sm font-semibold text-warm-gray transition-colors hover:text-lavender"
            >
              {link.label}
            </a>
          ))}
        </nav>

        <a
          href="#contact"
          className="hidden min-h-11 items-center rounded-full bg-deep-blue px-5 text-sm font-bold text-white shadow-soft transition-[background-color,transform] hover:-translate-y-0.5 hover:bg-deep-blue/90 md:inline-flex"
        >
          Order Now
        </a>

        <button
          ref={toggleRef}
          type="button"
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-light-lavender bg-white/80 text-deep-blue md:hidden"
          aria-expanded={menuOpen}
          aria-controls="mobile-menu"
          aria-label={menuOpen ? "Close menu" : "Open menu"}
          onClick={() => setMenuOpen((open) => !open)}
        >
          <span className="sr-only">{menuOpen ? "Close" : "Menu"}</span>
          <svg
            className="h-5 w-5"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            aria-hidden
          >
            {menuOpen ? (
              <path strokeLinecap="round" d="M6 6l12 12M18 6L6 18" />
            ) : (
              <path strokeLinecap="round" d="M4 7h16M4 12h16M4 17h16" />
            )}
          </svg>
        </button>
      </div>

      <div
        id="mobile-menu"
        ref={menuRef}
        className={`md:hidden ${menuOpen ? "block" : "hidden"}`}
      >
        <nav
          className="border-t border-light-lavender/80 bg-cream px-5 py-6 shadow-soft"
          aria-label="Mobile navigation"
        >
          <ul className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => (
              <li key={link.href}>
                <a
                  href={link.href}
                  onClick={closeMenu}
                  className="flex min-h-12 items-center font-body text-lg font-semibold text-deep-blue"
                >
                  {link.label}
                </a>
              </li>
            ))}
            <li className="pt-4">
              <a
                href="#contact"
                onClick={closeMenu}
                className="inline-flex min-h-12 w-full items-center justify-center rounded-full bg-deep-blue px-6 font-semibold text-white"
              >
                Start Your Order
              </a>
            </li>
          </ul>
        </nav>
      </div>

      <span className="sr-only">{BRAND.name}</span>
    </header>
  );
}
