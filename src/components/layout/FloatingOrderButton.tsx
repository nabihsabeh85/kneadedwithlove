import { useEffect, useState } from "react";
import { totalItemCount, useOrderQuantities } from "../../lib/orderSelection";

/**
 * Phone-only shortcut to the order form. While the order is empty it steps
 * aside over the menu, so it never covers an "Add to order" button. Once
 * something is added it becomes a full-width bar with the count, and the menu
 * has extra bottom space so the last cards can scroll clear of it. It always
 * hides at the order form itself.
 */
export function FloatingOrderButton() {
  const [menuOnScreen, setMenuOnScreen] = useState(false);
  const [formOnScreen, setFormOnScreen] = useState(false);
  const count = totalItemCount(useOrderQuantities());

  useEffect(() => {
    const menu = document.querySelector("#menu");
    const form = document.querySelector("#contact");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.target === menu) setMenuOnScreen(entry.isIntersecting);
          if (entry.target === form) setFormOnScreen(entry.isIntersecting);
        }
      },
      { threshold: 0.05 },
    );
    if (menu) observer.observe(menu);
    if (form) observer.observe(form);
    return () => observer.disconnect();
  }, []);

  const hidden = formOnScreen || (menuOnScreen && count === 0);

  return (
    <a
      href="#contact"
      className={`fixed bottom-4 z-40 inline-flex min-h-12 items-center justify-center rounded-full bg-deep-blue px-6 font-body text-sm font-bold text-white shadow-lift transition-[opacity,transform,background-color] duration-300 hover:bg-deep-blue/90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-deep-blue md:hidden ${
        count > 0 ? "inset-x-4" : "right-4"
      } ${hidden ? "pointer-events-none translate-y-4 opacity-0" : "opacity-100"}`}
      aria-hidden={hidden}
      tabIndex={hidden ? -1 : undefined}
    >
      {count > 0 ? `Order Now · ${count} ${count === 1 ? "item" : "items"}` : "Order Now"}
    </a>
  );
}
