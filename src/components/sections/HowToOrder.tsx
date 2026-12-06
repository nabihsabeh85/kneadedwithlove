import { BRAND } from "../../constants";
import { SectionHeading } from "../ui/SectionHeading";

const steps = [
  {
    number: "1",
    title: "Build your order",
    description: "Choose your loaves and cookies in the order form below.",
  },
  {
    number: "2",
    title: "We confirm the details",
    description: "We’ll reply within 6 hours to confirm your pickup date.",
  },
  {
    number: "3",
    title: "Pick up & enjoy",
    description: `We’ll send the ${BRAND.location} address. Pay by Zelle, Venmo, or at pickup.`,
  },
];

export function HowToOrder() {
  return (
    <section
      id="order"
      className="bg-gradient-to-b from-light-lavender/30 to-cream px-5 py-14 sm:px-8 sm:py-16 lg:px-12 lg:py-20"
      aria-labelledby="order-heading"
    >
      <div className="mx-auto max-w-6xl">
        <SectionHeading
          headingId="order-heading"
          title="How to Order"
          subtitle="Ordering is easy. We're a small home bakery, so every order gets personal attention."
        />

        <ol className="relative grid gap-8 md:grid-cols-3 md:gap-10">
          <span
            className="absolute top-6 left-6 bottom-6 w-px bg-deep-blue/15 md:top-6 md:right-[16.66%] md:bottom-auto md:left-[16.66%] md:h-px md:w-auto"
            aria-hidden
          />
          {steps.map((step) => (
            <li
              key={step.number}
              className="relative grid grid-cols-[3rem_minmax(0,1fr)] gap-x-5 md:flex md:flex-col md:items-center md:text-center"
            >
              <span className="relative flex h-12 w-12 items-center justify-center rounded-full border border-lavender/60 bg-cream font-display text-2xl font-bold text-lavender">
                {step.number}
              </span>
              <div>
                <h3 className="font-display text-2xl font-bold text-deep-blue md:mt-4">{step.title}</h3>
                <p className="mt-1 max-w-xs font-body text-sm leading-relaxed text-warm-gray md:mx-auto">
                  {step.description}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <p className="mt-10 rounded-2xl border border-lavender/30 bg-white/70 px-6 py-4 text-center font-body text-sm leading-relaxed text-deep-blue sm:text-base">
          <strong className="font-bold">Pre-order only.</strong> Choose a pickup date at least{" "}
          <strong>2 days in advance</strong> (order by <strong>12pm Eastern</strong>). Exact pickup
          address sent after your order is confirmed. Pay with <strong>Zelle</strong>,{" "}
          <strong>Venmo</strong>, or at pickup.
        </p>
      </div>
    </section>
  );
}
