import { menuCategories } from "../../data/menu";
import {
  MAX_QUANTITY,
  addItemToOrder,
  setItemQuantity,
  useOrderQuantities,
} from "../../lib/orderSelection";
import { SectionHeading } from "../ui/SectionHeading";
import { ImagePlaceholder } from "../ui/ImagePlaceholder";
import { Button } from "../ui/Button";

const stepperClass =
  "flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-deep-blue/30 bg-white text-deep-blue transition-colors hover:border-lavender hover:bg-light-lavender/40 disabled:cursor-not-allowed disabled:opacity-40";

export function Menu() {
  const quantities = useOrderQuantities();

  return (
    <section id="menu" className="px-5 pt-16 pb-28 sm:px-8 sm:pt-20 sm:pb-20 lg:px-12 lg:pt-12 lg:pb-28" aria-labelledby="menu-heading">
      <div className="mx-auto max-w-6xl">
        <SectionHeading headingId="menu-heading" title="Choose your favorite" />

        <div className="space-y-16">
          {menuCategories.map((category) => (
            <div key={category.id}>
              <div className="mb-6 border-b border-deep-blue/10 pb-3">
                <h3 className="font-display text-3xl font-bold text-deep-blue sm:text-4xl">
                  {category.title}
                </h3>
                {category.note && (
                  <p className="mt-1 font-body text-sm text-warm-gray">{category.note}</p>
                )}
              </div>
              <ul
                className={`grid grid-cols-2 gap-3 sm:gap-6 ${
                  category.items.length === 4
                    ? "lg:grid-cols-4"
                    : category.items.length === 2
                      ? "lg:max-w-4xl"
                      : "lg:grid-cols-3"
                }`}
              >
                {category.items.map((item) => (
                  <li
                    key={item.name}
                    className="card-surface group flex min-w-0 flex-col overflow-hidden transition-[transform,box-shadow] duration-300 hover:-translate-y-1 hover:shadow-lift"
                  >
                    <ImagePlaceholder
                      alt={item.imageAlt}
                      src={item.imageSrc}
                      srcSet={item.imageSrcSet}
                      sizes={
                        category.items.length === 4
                          ? "(min-width: 1024px) 270px, (min-width: 640px) 45vw, 46vw"
                          : "(min-width: 1024px) 370px, (min-width: 640px) 45vw, 46vw"
                      }
                      label={category.title}
                      className="rounded-none rounded-t-3xl"
                    />
                    <div className="flex flex-1 flex-col p-4 sm:p-6">
                      <div
                        className={`flex flex-col items-start gap-2 ${
                          category.items.length === 4 ? "" : "sm:flex-row sm:justify-between sm:gap-4"
                        }`}
                      >
                        <h4 className="font-body text-base font-bold leading-tight text-deep-blue sm:text-lg">
                          {item.name}
                        </h4>
                        <p className="shrink-0 rounded-full bg-light-lavender/60 px-3 py-1 font-body text-sm font-bold text-lavender">
                          {item.price}
                        </p>
                      </div>
                      <p className="mt-2 flex-1 font-body text-sm leading-relaxed text-warm-gray">
                        {item.description}
                      </p>
                      {quantities[item.name] ? (
                        <div className="mt-4 flex items-center justify-between gap-2 rounded-full bg-light-lavender/60 p-1">
                          <button
                            type="button"
                            className={stepperClass}
                            onClick={() => setItemQuantity(item.name, quantities[item.name] - 1)}
                            aria-label={`Remove one ${item.name}`}
                          >
                            <svg className="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                              <path d="M3 8h10" />
                            </svg>
                          </button>
                          <span className="whitespace-nowrap font-body text-sm font-bold text-deep-blue" aria-live="polite">
                            {quantities[item.name]}
                            <span className="sr-only sm:not-sr-only"> added</span>
                          </span>
                          <button
                            type="button"
                            className={stepperClass}
                            onClick={() => addItemToOrder(item.name)}
                            disabled={quantities[item.name] >= MAX_QUANTITY}
                            aria-label={`Add one more ${item.name}`}
                          >
                            <svg className="h-4 w-4" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
                              <path d="M3 8h10M8 3v10" />
                            </svg>
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addItemToOrder(item.name)}
                          className="mt-4 inline-flex min-h-11 items-center justify-center rounded-full border border-deep-blue/30 px-3 py-2 font-body text-sm font-bold text-deep-blue transition-colors hover:border-lavender hover:bg-light-lavender/40"
                          aria-label={`Add to order: ${item.name}`}
                        >
                          Add to order
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-5 rounded-3xl bg-deep-blue px-6 py-7 text-center text-white sm:flex-row sm:px-8 sm:text-left">
          <div>
            <p className="font-display text-2xl font-bold sm:text-3xl">Know what sounds good?</p>
            <p className="mt-1 text-sm text-white/80">Build your order below. We’ll confirm it within 6 hours.</p>
          </div>
          <Button href="#contact" variant="light" className="shrink-0">
            Order Now
          </Button>
        </div>
      </div>
    </section>
  );
}
