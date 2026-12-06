import { useSyncExternalStore } from "react";

/**
 * The customer's chosen quantities, shared by the menu cards, the order form
 * and the floating order button, so adding a loaf from the menu shows up
 * everywhere without moving the customer away from the menu.
 */
export type OrderQuantities = Readonly<Record<string, number>>;

export const MAX_QUANTITY = 20;

let quantities: OrderQuantities = {};
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot() {
  return quantities;
}

export function setItemQuantity(name: string, next: number) {
  const updated = { ...quantities };
  if (next <= 0) {
    delete updated[name];
  } else {
    updated[name] = Math.min(next, MAX_QUANTITY);
  }
  quantities = updated;
  emit();
}

export function addItemToOrder(name: string) {
  setItemQuantity(name, (quantities[name] ?? 0) + 1);
}

export function clearOrder() {
  quantities = {};
  emit();
}

export function useOrderQuantities(): OrderQuantities {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}

export function totalItemCount(order: OrderQuantities): number {
  return Object.values(order).reduce((sum, quantity) => sum + quantity, 0);
}
