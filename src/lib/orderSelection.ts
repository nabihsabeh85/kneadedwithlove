export const ADD_ORDER_ITEM_EVENT = "kneaded:add-order-item";

export function addItemToOrder(name: string) {
  window.dispatchEvent(
    new CustomEvent<string>(ADD_ORDER_ITEM_EVENT, {
      detail: name,
    }),
  );
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  document.querySelector("#contact form")?.scrollIntoView({
    behavior: reduceMotion ? "auto" : "smooth",
    block: "start",
  });
}
