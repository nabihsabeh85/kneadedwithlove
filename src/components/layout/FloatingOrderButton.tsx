import { useEffect, useState } from "react";

/**
 * Phone-only shortcut to the order form. It steps aside while the menu or the
 * order form is on screen: the menu has its own Add buttons, and the button
 * would otherwise sit on top of them.
 */
export function FloatingOrderButton() {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const targets = ["#menu", "#contact"]
      .map((selector) => document.querySelector(selector))
      .filter((element): element is Element => element !== null);
    if (targets.length === 0) return;

    const onScreen = new Set<Element>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) onScreen.add(entry.target);
          else onScreen.delete(entry.target);
        }
        setHidden(onScreen.size > 0);
      },
      { threshold: 0.05 },
    );
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, []);

  return (
    <a
      href="#contact"
      className={`fixed right-4 bottom-4 z-40 inline-flex min-h-12 items-center rounded-full bg-deep-blue px-6 font-body text-sm font-bold text-white shadow-lg transition-[opacity,transform,background-color] duration-300 hover:bg-deep-blue/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-blue md:hidden ${
        hidden ? "pointer-events-none translate-y-4 opacity-0" : "opacity-100"
      }`}
      aria-hidden={hidden}
      tabIndex={hidden ? -1 : undefined}
    >
      Order Now
    </a>
  );
}
