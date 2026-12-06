import { type ChangeEvent, type FormEvent, useEffect, useMemo, useRef, useState } from "react";
import {
  BRAND,
  PAYMENT,
  PAYMENT_METHODS,
  paymentDestination,
  type PaymentMethodId,
} from "../../constants";
import { menuCategories } from "../../data/menu";
import { fetchPickupDates, getOrderIntakeUrl, submitOrder } from "../../lib/orderIntake";
import { ADD_ORDER_ITEM_EVENT } from "../../lib/orderSelection";
import { listAvailablePickupDates, formatPickupDateLabel } from "../../lib/pickupAvailability";
import { PickupCalendar } from "../ui/PickupCalendar";
import { SectionHeading } from "../ui/SectionHeading";
import { Button } from "../ui/Button";

type FormState = {
  name: string;
  phone: string;
  email: string;
  pickupDate: string;
  paymentMethod: PaymentMethodId | "";
  message: string;
};

type OrderQuantities = Record<string, number>;

const ORDERABLE_ITEM_NAMES = new Set(
  menuCategories.flatMap((category) => category.items.map((item) => item.name)),
);

const ORDER_CONVERSION_SEND_TO = "AW-18434421182/tKzxCNyZhrkdEL7jm9ZE";

function reportOrderConversion(): void {
  if (typeof window.gtag !== "function") return;
  window.gtag("event", "conversion", {
    send_to: ORDER_CONVERSION_SEND_TO,
  });
}

const initialState: FormState = {
  name: "",
  phone: "",
  email: "",
  pickupDate: "",
  paymentMethod: "",
  message: "",
};

type SubmitStatus = "idle" | "sending" | "success" | "error";

/** Which part of the form a validation message belongs to, in on-screen order. */
type FormStep = "details" | "items" | "date" | "payment";

type FormError = { step: FormStep; message: string } | null;

type PlacedOrder = {
  items: { name: string; quantity: number; total: string }[];
  estimatedTotal: string;
  pickupDate: string;
  paymentMethod: PaymentMethodId | "";
};

const shortDate = new Intl.DateTimeFormat("en-US", {
  weekday: "short",
  month: "short",
  day: "numeric",
});

function formatShortPickupDate(ymd: string): string {
  const [year, month, day] = ymd.split("-").map(Number);
  if (!year || !month || !day) return ymd;
  return shortDate.format(new Date(year, month - 1, day));
}

const ORDER_RECEIVED_PARAM = "order-received";

function customerConfirmation(paymentMethod: PaymentMethodId | "") {
  const paymentNote =
    paymentMethod === "zelle"
      ? `You chose Zelle. After we confirm, please send payment to ${paymentDestination("zelle")} (${PAYMENT.zelleName}).`
      : paymentMethod === "venmo"
        ? `You chose Venmo. After we confirm, please send payment to ${paymentDestination("venmo")}.`
        : paymentMethod === "pickup"
          ? "You chose to pay at pickup. Cash, Zelle, or Venmo are all welcome then."
          : "You can pay by Zelle, Venmo, or at pickup once we confirm.";

  return `Thank you for your order request from Kneaded with Love!

We received your order and will contact you within 6 hours to confirm your pickup date.

${paymentNote}

We cannot wait to bake something sweet and special for you!

Kneaded with Love
${BRAND.phone}
${BRAND.instagramHandle}`;
}

const currency = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
});

export function Contact() {
  const [form, setForm] = useState<FormState>(initialState);
  const [quantities, setQuantities] = useState<OrderQuantities>({});
  const [status, setStatus] = useState<SubmitStatus>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  const [formError, setFormError] = useState<FormError>(null);
  const [placedOrder, setPlacedOrder] = useState<PlacedOrder | null>(null);
  const detailsRef = useRef<HTMLDivElement>(null);
  const itemsRef = useRef<HTMLFieldSetElement>(null);
  const dateRef = useRef<HTMLFieldSetElement>(null);
  const paymentRef = useRef<HTMLFieldSetElement>(null);
  // Set only once the order backend confirms it sent the confirmation email, so
  // the success dialog never promises mail we cannot account for.
  const [confirmationEmail, setConfirmationEmail] = useState("");
  const [pickupDates, setPickupDates] = useState<string[]>(() =>
    listAvailablePickupDates(new Date()),
  );
  const [pickupDatesStatus, setPickupDatesStatus] = useState<"loading" | "ready" | "local">(
    getOrderIntakeUrl() ? "loading" : "local",
  );

  useEffect(() => {
    const intakeUrl = getOrderIntakeUrl();
    if (!intakeUrl) return;

    let cancelled = false;
    setPickupDatesStatus("loading");

    void fetchPickupDates(intakeUrl)
      .then((dates) => {
        if (cancelled) return;
        setPickupDates(dates);
        setPickupDatesStatus("ready");
      })
      .catch((error) => {
        console.error("Could not load pickup dates from the order system", error);
        if (cancelled) return;
        setPickupDates(listAvailablePickupDates(new Date()));
        setPickupDatesStatus("local");
      });

    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (!form.pickupDate) return;
    if (pickupDates.includes(form.pickupDate)) return;
    setForm((prev) => ({ ...prev, pickupDate: "" }));
  }, [form.pickupDate, pickupDates]);

  const stepOfField: Partial<Record<keyof FormState, FormStep>> = {
    name: "details",
    phone: "details",
    email: "details",
    pickupDate: "date",
    paymentMethod: "payment",
  };

  /** A message goes away as soon as the customer touches the part it is about. */
  const clearErrorFor = (step: FormStep) => {
    setFormError((current) => (current?.step === step ? null : current));
  };

  const update =
    (field: keyof FormState) =>
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      setForm((prev) => ({ ...prev, [field]: e.target.value }));
      const step = stepOfField[field];
      if (step) clearErrorFor(step);
    };

  const setQuantity = (name: string, next: number) => {
    clearErrorFor("items");
    setQuantities((prev) => {
      const updated = { ...prev };
      if (next <= 0) {
        delete updated[name];
      } else {
        updated[name] = Math.min(next, 20);
      }
      return updated;
    });
  };

  useEffect(() => {
    const addMenuItem = (event: Event) => {
      const name = (event as CustomEvent<string>).detail;
      if (!ORDERABLE_ITEM_NAMES.has(name)) return;

      setFormError((current) => (current?.step === "items" ? null : current));
      setQuantities((current) => ({
        ...current,
        [name]: Math.min((current[name] ?? 0) + 1, 20),
      }));
    };

    window.addEventListener(ADD_ORDER_ITEM_EVENT, addMenuItem);
    return () => window.removeEventListener(ADD_ORDER_ITEM_EVENT, addMenuItem);
  }, []);

  const selectedItems = useMemo(
    () =>
      menuCategories
        .flatMap((category) => category.items)
        .filter((item) => quantities[item.name] > 0)
        .map((item) => ({
          name: item.name,
          price: item.price,
          quantity: quantities[item.name],
          lineTotal: item.priceUsd === null ? null : item.priceUsd * quantities[item.name],
        })),
    [quantities],
  );

  const pricedTotal = selectedItems.reduce((sum, item) => sum + (item.lineTotal ?? 0), 0);
  const hasUnpricedItem = selectedItems.some((item) => item.lineTotal === null);
  const estimatedTotal = hasUnpricedItem
    ? pricedTotal > 0
      ? `${currency.format(pricedTotal)} plus items we'll price when we confirm`
      : "We'll confirm the price with your order"
    : currency.format(pricedTotal);

  const buildNotification = (data: FormState) =>
    [
      "New Kneaded with Love order request",
      "",
      `Name: ${data.name}`,
      `Phone / Text: ${data.phone}`,
      `Customer email: ${data.email}`,
      `Pickup date: ${formatPickupDateLabel(data.pickupDate)}`,
      `Payment: ${
        data.paymentMethod
          ? PAYMENT_METHODS.find((method) => method.id === data.paymentMethod)?.label
          : "(not selected)"
      }`,
      "",
      "Order:",
      ...selectedItems.map(
        (item) =>
          `- ${item.quantity} x ${item.name} (${item.price}) = ${
            item.lineTotal === null ? item.price : currency.format(item.lineTotal)
          }`,
      ),
      `Estimated total: ${estimatedTotal}`,
      "",
      "Message / special requests:",
      data.message.trim() || "(none)",
      "",
      `Submitted from: ${BRAND.website}`,
    ].join("\n");

  const stepRefs = {
    details: detailsRef,
    items: itemsRef,
    date: dateRef,
    payment: paymentRef,
  } as const;

  /**
   * Shows the message inside the step that needs attention and brings that
   * step on screen, so the customer is never left looking at a dead button.
   */
  const showFormError = (step: FormStep, message: string, focusTarget?: HTMLElement | null) => {
    setStatus("idle");
    setErrorMessage("");
    setFormError({ step, message });
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const target = stepRefs[step].current;
    target?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "start" });
    (focusTarget ?? target)?.focus({ preventScroll: true });
  };

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    // Checks run in the same order as the steps on screen.
    const formElement = e.currentTarget;
    const invalidDetail = (["name", "phone", "email"] as const)
      .map((field) => formElement.elements.namedItem(field))
      .find(
        (input): input is HTMLInputElement =>
          input instanceof HTMLInputElement && !input.checkValidity(),
      );

    if (invalidDetail || !form.name.trim() || !form.phone.trim() || !form.email.trim()) {
      e.preventDefault();
      showFormError("details", "Please complete every required field.", invalidDetail);
      return;
    }

    if (selectedItems.length === 0) {
      e.preventDefault();
      showFormError("items", "Please add at least one item to your order.");
      return;
    }

    if (pickupDatesStatus === "loading") {
      e.preventDefault();
      showFormError("date", "Pickup dates are still loading. Please wait a moment and try again.");
      return;
    }

    if (!form.pickupDate || !pickupDates.includes(form.pickupDate)) {
      e.preventDefault();
      showFormError("date", "Please choose an available pickup date.");
      return;
    }

    if (!form.paymentMethod) {
      e.preventDefault();
      showFormError("payment", "Please choose how you'd like to pay (Zelle, Venmo, or at pickup).");
      return;
    }

    setFormError(null);

    const intakeUrl = getOrderIntakeUrl();
    if (!intakeUrl) {
      // No order backend configured: fall through to the native FormSubmit POST,
      // which notifies the bakery but cannot confirm the customer email.
      setStatus("sending");
      setErrorMessage("");
      return;
    }

    e.preventDefault();
    setStatus("sending");
    setErrorMessage("");

    const honeypot = String(new FormData(e.currentTarget).get("company") || "");
    const email = form.email.trim();

    try {
      await submitOrder(intakeUrl, {
        name: form.name.trim(),
        phone: form.phone.trim(),
        email,
        pickupDate: form.pickupDate,
        paymentMethod: form.paymentMethod,
        items: selectedItems.map((item) => ({
          name: item.name,
          quantity: item.quantity,
        })),
        message: form.message.trim(),
        honeypot,
        source: BRAND.website,
      });
      setPlacedOrder({
        items: selectedItems.map((item) => ({
          name: item.name,
          quantity: item.quantity,
          total: item.lineTotal === null ? item.price : currency.format(item.lineTotal),
        })),
        estimatedTotal,
        pickupDate: form.pickupDate,
        paymentMethod: form.paymentMethod,
      });
      setConfirmationEmail(email);
      setStatus("success");
      reportOrderConversion();
      setForm(initialState);
      setQuantities({});
    } catch (error) {
      console.error("Order submission failed", error);
      setStatus("error");
      setErrorMessage(
        `We could not submit your order. Please try again, or text us at ${BRAND.phone}.`,
      );
    }
  };

  // FormSubmit fallback only: it redirects back with this flag after posting.
  // Nothing here confirms a customer email, so confirmationEmail stays empty.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get(ORDER_RECEIVED_PARAM) !== "1") return;

    setStatus("success");
    reportOrderConversion();
    params.delete(ORDER_RECEIVED_PARAM);
    const query = params.toString();
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${query ? `?${query}` : ""}#contact`,
    );
  }, []);

  const inputClass =
    "w-full rounded-2xl border border-lavender/70 bg-white px-4 py-3 font-body text-warm-gray placeholder:text-warm-gray/80 transition-colors focus:border-deep-blue focus:outline-none focus:ring-2 focus:ring-lavender/40 aria-[invalid=true]:border-red-700";

  const stepperClass =
    "flex h-11 w-11 items-center justify-center rounded-full border border-lavender/70 bg-white text-deep-blue transition-colors hover:border-lavender hover:bg-light-lavender/40 disabled:cursor-not-allowed disabled:opacity-40";

  const stepHeadingClass = "block font-display text-2xl font-bold text-deep-blue sm:text-[1.75rem]";
  const stepNumberClass = "mr-1.5 text-lavender";

  const stepError = (step: FormStep) =>
    formError?.step === step ? (
      <p
        id={`order-error-${step}`}
        role="alert"
        className="mt-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 font-body text-sm font-semibold text-red-800"
      >
        {formError.message}
      </p>
    ) : null;

  const detailsInvalid = formError?.step === "details";
  const detailsErrorProps = (value: string) =>
    detailsInvalid && !value.trim()
      ? { "aria-invalid": true as const, "aria-describedby": "order-error-details" }
      : detailsInvalid
        ? { "aria-describedby": "order-error-details" }
        : {};

  const recapParts = [
    selectedItems.length > 0
      ? `${selectedItems.reduce((sum, item) => sum + item.quantity, 0)} ${
          selectedItems.reduce((sum, item) => sum + item.quantity, 0) === 1 ? "item" : "items"
        }`
      : null,
    selectedItems.length > 0 ? estimatedTotal : null,
    form.pickupDate ? `Pickup ${formatShortPickupDate(form.pickupDate)}` : null,
  ].filter(Boolean);

  const dismissDialog = () => {
    setStatus("idle");
    setPlacedOrder(null);
  };

  return (
    <section
      id="contact"
      className="section-padding bg-gradient-to-b from-cream to-light-lavender/25"
      aria-labelledby="contact-heading"
    >
      <div className="mx-auto grid max-w-6xl gap-12 lg:grid-cols-5 lg:gap-16">
        <div className="lg:sticky lg:top-28 lg:col-span-2 lg:self-start">
          <SectionHeading
            headingId="contact-heading"
            title="Build your order"
            subtitle="Choose your bakes and a pickup date. Nothing is charged until your order is confirmed."
            align="left"
          />

          <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-3 font-body text-sm sm:text-base">
            <dt className="font-bold text-deep-blue">Pickup</dt>
            <dd className="min-w-0 break-words">
              <span>
                {BRAND.location} · choose a date
              </span>
            </dd>
            <dt className="font-bold text-deep-blue">Phone / Text</dt>
            <dd className="min-w-0 break-words">
              <a href={`tel:${BRAND.phoneTel}`} className="hover:text-lavender">
                {BRAND.phone}
              </a>
            </dd>
            <dt className="font-bold text-deep-blue">Email</dt>
            <dd className="min-w-0 break-words">
              <a href={`mailto:${BRAND.orderEmail}`} className="hover:text-lavender">
                {BRAND.orderEmail}
              </a>
            </dd>
            <dt className="font-bold text-deep-blue">Pay</dt>
            <dd className="min-w-0 break-words">
              <span>
                Zelle to {PAYMENT.zelleRecipient}, Venmo @{PAYMENT.venmoUsername}, or pay at pickup
              </span>
            </dd>
            <dt className="font-bold text-deep-blue">Instagram</dt>
            <dd className="min-w-0 break-words">
              <a
                href={BRAND.instagram}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-lavender"
              >
                {BRAND.instagramHandle}
              </a>
            </dd>
            <dt className="font-bold text-deep-blue">Facebook</dt>
            <dd className="min-w-0 break-words">
              <a
                href={BRAND.facebook}
                target="_blank"
                rel="noopener noreferrer"
                className="hover:text-lavender"
              >
                Kneaded with Love
              </a>
            </dd>
          </dl>

          <p className="mt-6 font-body text-xs leading-relaxed text-warm-gray">
            {BRAND.cottageFoodNote}
          </p>
        </div>

        <div className="min-w-0 lg:col-span-3">
          <form
            noValidate
            onSubmit={(event) => {
              void handleSubmit(event);
            }}
            action={
              getOrderIntakeUrl()
                ? undefined
                : `https://formsubmit.co/${BRAND.orderEmail}`
            }
            method="POST"
            className="relative card-surface space-y-6 p-6 sm:p-8"
          >
            <input
              type="hidden"
              name="_next"
              value={`${BRAND.website}/?${ORDER_RECEIVED_PARAM}=1`}
            />
            <input
              type="hidden"
              name="_subject"
              value={`New order request from ${form.name || "Customer"}`}
            />
            <input type="hidden" name="_template" value="table" />
            <input type="hidden" name="_autoresponse" value={customerConfirmation(form.paymentMethod)} />
            <input type="hidden" name="_honey" value="" />
            <label className="absolute -left-[9999px] h-px w-px overflow-hidden" aria-hidden="true">
              Company
              <input type="text" name="company" tabIndex={-1} autoComplete="off" />
            </label>
            <input
              type="hidden"
              name="order"
              value={selectedItems
                .map((item) => `${item.quantity} x ${item.name} (${item.price})`)
                .join(", ")}
            />
            <input
              type="hidden"
              name="estimated_total"
              value={estimatedTotal}
            />
            <input type="hidden" name="pickup_date" value={form.pickupDate} />
            <input type="hidden" name="payment_method" value={form.paymentMethod} />
            <input type="hidden" name="details" value={buildNotification(form)} />
            <div ref={detailsRef} tabIndex={-1} className="scroll-mt-28 focus:outline-none">
              <h3 className={stepHeadingClass}>
                <span className={stepNumberClass}>1.</span>Your details
              </h3>
              <p className="sr-only">Step 1 of 4</p>
              {stepError("details")}
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block">
                <span className="mb-1.5 block font-body text-sm font-semibold text-deep-blue">
                  Name <span aria-hidden="true">*</span>
                </span>
                <input
                  type="text"
                  name="name"
                  required
                  minLength={2}
                  value={form.name}
                  onChange={update("name")}
                  {...detailsErrorProps(form.name)}
                  className={inputClass}
                  autoComplete="name"
                />
              </label>
              <label className="block">
                <span className="mb-1.5 block font-body text-sm font-semibold text-deep-blue">
                  Phone number <span aria-hidden="true">*</span>
                </span>
                <input
                  type="tel"
                  name="phone"
                  required
                  minLength={7}
                  value={form.phone}
                  onChange={update("phone")}
                  {...detailsErrorProps(form.phone)}
                  className={inputClass}
                  autoComplete="tel"
                />
              </label>
            </div>

            <label className="block">
              <span className="mb-1.5 block font-body text-sm font-semibold text-deep-blue">
                Email <span aria-hidden="true">*</span>
              </span>
              <input
                type="email"
                name="email"
                required
                value={form.email}
                onChange={update("email")}
                {...detailsErrorProps(form.email)}
                className={inputClass}
                autoComplete="email"
              />
            </label>

            <fieldset
              ref={itemsRef}
              tabIndex={-1}
              className="min-w-0 scroll-mt-28 focus:outline-none"
              aria-describedby={formError?.step === "items" ? "order-error-items" : undefined}
            >
              <legend className="mb-4 block">
                <span className={stepHeadingClass}>
                  <span className={stepNumberClass}>2.</span>Choose your bakes{" "}
                  <span aria-hidden="true">*</span>
                  <span className="sr-only">, step 2 of 4</span>
                </span>
              </legend>
              {stepError("items")}

              <div className="space-y-5">
                {menuCategories.map((category) => (
                  <div key={category.id}>
                    <p className="mb-2 font-body text-sm font-bold text-lavender">
                      {category.title}
                    </p>
                    <ul className="space-y-2" aria-label={category.title}>
                      {category.items.map((item) => {
                        const quantity = quantities[item.name] ?? 0;
                        const selected = quantity > 0;

                        return (
                          <li
                            key={item.name}
                            className={`flex items-center justify-between gap-3 rounded-2xl border px-4 py-3 transition-colors ${
                              selected
                                ? "border-deep-blue bg-soft-blue/10"
                                : "border-lavender/40 bg-white"
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="break-words font-body text-sm font-semibold text-deep-blue">
                                {item.name}
                              </p>
                              <p className="font-body text-xs text-warm-gray">{item.price}</p>
                            </div>

                            {selected ? (
                              <div className="flex shrink-0 items-center gap-2">
                                <button
                                  type="button"
                                  className={stepperClass}
                                  onClick={() => setQuantity(item.name, quantity - 1)}
                                  aria-label={`Remove one ${item.name}`}
                                >
                                  <svg className="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                                    <path d="M3 8h10" />
                                  </svg>
                                </button>
                                <span
                                  className="w-6 text-center font-body text-sm font-bold text-deep-blue"
                                  aria-live="polite"
                                >
                                  {quantity}
                                </span>
                                <button
                                  type="button"
                                  className={stepperClass}
                                  onClick={() => setQuantity(item.name, quantity + 1)}
                                  aria-label={`Add one more ${item.name}`}
                                  disabled={quantity >= 20}
                                >
                                  <svg className="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                                    <path d="M3 8h10M8 3v10" />
                                  </svg>
                                </button>
                              </div>
                            ) : (
                              <button
                                type="button"
                                onClick={() => setQuantity(item.name, 1)}
                                className="inline-flex min-h-11 shrink-0 items-center rounded-full border border-deep-blue/30 bg-white px-5 font-body text-sm font-semibold text-deep-blue transition-colors hover:border-lavender hover:bg-light-lavender/40"
                                aria-label={`Add ${item.name}`}
                              >
                                Add
                              </button>
                            )}
                          </li>
                        );
                      })}
                    </ul>
                  </div>
                ))}
              </div>

              <div className="mt-4 rounded-2xl border border-lavender/30 bg-white/70 px-4 py-3 font-body text-sm text-deep-blue">
                {selectedItems.length === 0 ? (
                  <span className="text-warm-gray">No items added yet.</span>
                ) : (
                  <>
                    <ul className="space-y-1">
                      {selectedItems.map((item) => (
                        <li key={item.name} className="flex justify-between gap-3">
                          <span>
                            {item.quantity} × {item.name}
                          </span>
                          <span className="font-semibold">
                            {item.lineTotal === null ? item.price : currency.format(item.lineTotal)}
                          </span>
                        </li>
                      ))}
                    </ul>
                    <p className="mt-2 flex justify-between gap-3 border-t border-lavender/30 pt-2 font-bold">
                      <span>Estimated total</span>
                      <span>{estimatedTotal}</span>
                    </p>
                  </>
                )}
              </div>
            </fieldset>

            <fieldset
              ref={dateRef}
              tabIndex={-1}
              className="min-w-0 scroll-mt-28 focus:outline-none"
              aria-describedby={formError?.step === "date" ? "order-error-date" : undefined}
            >
              <legend className="mb-4 block">
                <span className={stepHeadingClass}>
                  <span className={stepNumberClass}>3.</span>Choose a pickup date{" "}
                  <span aria-hidden="true">*</span>
                  <span className="sr-only">, step 3 of 4</span>
                </span>
              </legend>
              {stepError("date")}
              {pickupDatesStatus === "loading" ? (
                <p className="rounded-2xl border border-lavender/40 bg-white px-4 py-3 font-body text-sm text-warm-gray">
                  Loading available pickup dates…
                </p>
              ) : (
                <PickupCalendar
                  availableDates={pickupDates}
                  value={form.pickupDate}
                  disabled={status === "sending"}
                  onChange={(pickupDate) => {
                    setForm((prev) => ({ ...prev, pickupDate }));
                    clearErrorFor("date");
                  }}
                />
              )}
              {pickupDatesStatus === "local" && getOrderIntakeUrl() ? (
                <p className="mt-3 font-body text-xs text-warm-gray">
                  Closed dates may not be shown until you submit. If a date is not
                  available, we will ask you to pick another.
                </p>
              ) : null}
              <input type="hidden" name="pickupDate" value={form.pickupDate} />
            </fieldset>

            <fieldset
              ref={paymentRef}
              tabIndex={-1}
              className="min-w-0 scroll-mt-28 focus:outline-none"
              aria-describedby={formError?.step === "payment" ? "order-error-payment" : undefined}
            >
              <legend className="mb-4 block">
                <span className={stepHeadingClass}>
                  <span className={stepNumberClass}>4.</span>Payment preference{" "}
                  <span aria-hidden="true">*</span>
                  <span className="sr-only">, step 4 of 4</span>
                </span>
              </legend>
              {stepError("payment")}
              <div className="grid gap-3">
                {PAYMENT_METHODS.map((method) => (
                  <label
                    key={method.id}
                    className={`flex cursor-pointer items-start gap-3 rounded-2xl border px-4 py-3 font-body transition-colors ${
                      form.paymentMethod === method.id
                        ? "border-deep-blue bg-soft-blue/10 text-deep-blue"
                        : "border-lavender/40 bg-white text-warm-gray hover:border-lavender"
                    }`}
                  >
                    <input
                      type="radio"
                      name="paymentMethod"
                      value={method.id}
                      required
                      checked={form.paymentMethod === method.id}
                      onChange={update("paymentMethod")}
                      className="mt-1 h-4 w-4 accent-deep-blue"
                    />
                    <span>
                      <span className="block font-semibold text-deep-blue">{method.label}</span>
                      <span className="mt-0.5 block text-sm text-warm-gray">
                        {method.description}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
              {form.paymentMethod === "zelle" || form.paymentMethod === "venmo" ? (
                <PaymentDetails method={form.paymentMethod} />
              ) : null}
            </fieldset>

            <label className="block">
              <span className="mb-1.5 block font-body text-sm font-semibold text-deep-blue">
                Special request <span className="font-normal text-warm-gray/80">(optional)</span>
              </span>
              <textarea
                name="message"
                rows={4}
                value={form.message}
                onChange={update("message")}
                className={`${inputClass} resize-y`}
                placeholder="Allergies, gift notes, or anything else we should know"
              />
            </label>

            <div className="space-y-4 border-t border-light-lavender pt-6">
              {recapParts.length > 0 ? (
                <p className="font-body text-sm font-semibold text-deep-blue" aria-live="polite">
                  {recapParts.join(" · ")}
                </p>
              ) : null}
              {status === "error" ? (
                <p
                  role="alert"
                  className="rounded-2xl border border-red-200 bg-red-50 px-4 py-3 font-body text-sm font-semibold text-red-800"
                >
                  {errorMessage || "Something went wrong. Please try again or text us directly."}
                </p>
              ) : null}
              <Button
                type="submit"
                variant="primary"
                className="w-full sm:w-auto"
                disabled={status === "sending"}
              >
                {status === "sending" ? "Sending…" : "Send My Order Request"}
              </Button>
            </div>
          </form>
        </div>
      </div>

      {status === "success" && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center overflow-y-auto bg-deep-blue/55 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.currentTarget === event.target) {
              dismissDialog();
            }
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              dismissDialog();
              return;
            }
            if (event.key !== "Tab") return;

            const focusable = Array.from(
              event.currentTarget.querySelectorAll<HTMLElement>(
                'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
              ),
            );
            const first = focusable[0];
            const last = focusable.at(-1);
            if (!first || !last) return;

            if (event.shiftKey && document.activeElement === first) {
              event.preventDefault();
              last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
              event.preventDefault();
              first.focus();
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-confirmation-title"
            aria-describedby="order-confirmation-message"
            className="w-full max-w-md rounded-3xl border border-light-lavender bg-cream p-7 text-center shadow-2xl sm:p-9"
          >
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-light-lavender text-lavender">
              <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" aria-hidden>
                <path d="M12 20s-7.5-4.6-7.5-10.1A4.4 4.4 0 0 1 12 7.3a4.4 4.4 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20Z" />
              </svg>
            </div>
            <h3
              id="order-confirmation-title"
              className="mt-4 font-display text-3xl font-bold text-deep-blue"
            >
              Order Request Received!
            </h3>
            <p
              id="order-confirmation-message"
              className="mt-3 font-body leading-relaxed text-warm-gray"
            >
              {confirmationEmail ? (
                <>
                  Thank you! We emailed your order details to{" "}
                  <strong className="text-deep-blue">{confirmationEmail}</strong> and will
                  contact you within <strong className="text-deep-blue">6 hours</strong> to
                  confirm your pickup date. You can pay by Zelle, Venmo, or at pickup.
                </>
              ) : (
                <>
                  Thank you! We have your request and will contact you within{" "}
                  <strong className="text-deep-blue">6 hours</strong> to confirm your pickup
                  date. You can pay by Zelle, Venmo, or at pickup.
                </>
              )}
            </p>
            {placedOrder ? (
              <div className="mt-5 rounded-2xl border border-lavender/40 bg-white px-4 py-3 text-left font-body text-sm text-deep-blue">
                <p className="font-bold">Your order</p>
                <ul className="mt-2 space-y-1">
                  {placedOrder.items.map((item) => (
                    <li key={item.name} className="flex justify-between gap-3">
                      <span>
                        {item.quantity} × {item.name}
                      </span>
                      <span className="shrink-0 font-semibold">{item.total}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-2 flex justify-between gap-3 border-t border-light-lavender pt-2 font-bold">
                  <span>Estimated total</span>
                  <span>{placedOrder.estimatedTotal}</span>
                </p>
                <p className="mt-2">
                  Pickup on <strong>{formatPickupDateLabel(placedOrder.pickupDate)}</strong>
                </p>
                <p className="mt-1">
                  Payment:{" "}
                  <strong>
                    {PAYMENT_METHODS.find((method) => method.id === placedOrder.paymentMethod)?.label}
                  </strong>
                </p>
                {placedOrder.paymentMethod === "zelle" || placedOrder.paymentMethod === "venmo" ? (
                  <PaymentDetails method={placedOrder.paymentMethod} />
                ) : null}
              </div>
            ) : null}
            {confirmationEmail ? (
              <p className="mt-3 font-body text-sm text-warm-gray">
                No email within a few minutes? Check your spam folder, or text us at{" "}
                <a href={`tel:${BRAND.phoneTel}`} className="font-semibold text-deep-blue">
                  {BRAND.phone}
                </a>
                .
              </p>
            ) : null}
            <p className="mt-3 font-body text-sm italic text-lavender">
              We can&apos;t wait to bake something sweet and special for you!
            </p>
            <Button
              type="button"
              variant="primary"
              className="mt-6 w-full"
              onClick={dismissDialog}
              autoFocus
            >
              Sweet, thank you!
            </Button>
          </div>
        </div>
      )}
    </section>
  );
}

function PaymentDetails({ method }: { method: Extract<PaymentMethodId, "zelle" | "venmo"> }) {
  const [copied, setCopied] = useState(false);
  const destination = paymentDestination(method);
  const venmoUrl = PAYMENT.venmoUsername
    ? `https://venmo.com/u/${PAYMENT.venmoUsername}`
    : undefined;

  const copyDestination = async () => {
    try {
      await navigator.clipboard.writeText(destination);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="mt-3 rounded-2xl border border-lavender/40 bg-white/70 px-4 py-3 text-left font-body text-sm text-deep-blue">
      <p className="font-semibold">
        {method === "zelle" ? "Zelle" : "Venmo"}: {destination}
        {method === "zelle" ? ` · ${PAYMENT.zelleName}` : ""}
      </p>
      <p className="mt-1 text-warm-gray">
        Please wait until we confirm your order before sending payment.
      </p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            void copyDestination();
          }}
          className="inline-flex min-h-11 items-center rounded-full border border-deep-blue/30 bg-white px-5 font-semibold text-deep-blue transition-colors hover:border-lavender hover:bg-light-lavender/40"
        >
          {copied ? "Copied" : "Copy"}
        </button>
        {method === "venmo" && venmoUrl ? (
          <a
            href={venmoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center rounded-full border border-deep-blue/30 bg-white px-5 font-semibold text-deep-blue transition-colors hover:border-lavender hover:bg-light-lavender/40"
          >
            Open Venmo
          </a>
        ) : null}
      </div>
    </div>
  );
}
