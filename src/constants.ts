export const BRAND = {
  name: "Kneaded with Love",
  tagline: "Homemade sourdough & baked goods",
  email: "hello@kneadedwithlove.com",
  phone: "(561) 750-0896",
  phoneTel: "5617500896",
  location: "West Boca Raton",
  pickupNote:
    "Pre-order only. Choose a pickup date at least 2 days in advance (order by 12pm Eastern). Exact pickup address sent after your order is confirmed.",
  cottageFoodNote:
    "Made in a cottage food operation that is not subject to Florida’s food safety regulations.",
  instagramHandle: "@kneadedwithlovefl",
  instagram: "https://instagram.com/kneadedwithlovefl",
  facebook: "https://www.facebook.com/profile.php?id=61593836247255",
  website: "https://kneadedwithlove.com",
  /** Order form notifications are sent here */
  orderEmail: "hello@kneadedwithlove.com",
} as const;

/**
 * Google Business Profile review links. Both are optional — while a value is
 * empty its button is hidden, so the Reviews section never links nowhere.
 *
 * The easiest way to fill these in is with the profile's Place ID:
 *   profileUrl:     https://search.google.com/local/reviews?placeid=PLACE_ID
 *   writeReviewUrl: https://search.google.com/local/writereview?placeid=PLACE_ID
 *
 * A share link from the Google Business Profile dashboard (`g.page/...`) works
 * for writeReviewUrl too.
 */
export const GOOGLE_REVIEWS: {
  profileUrl: string;
  writeReviewUrl: string;
} = {
  profileUrl:
    "https://search.google.com/local/reviews?placeid=ChIJL1mqIhEZ2YgRrq_Gwkx7Ni0",
  writeReviewUrl:
    "https://search.google.com/local/writereview?placeid=ChIJL1mqIhEZ2YgRrq_Gwkx7Ni0",
};

export const PAYMENT_METHOD_IDS = ["zelle", "venmo", "pickup"] as const;
export type PaymentMethodId = (typeof PAYMENT_METHOD_IDS)[number];

/**
 * Payment destinations shown on the order form.
 * Zelle uses zelleRecipient (kept on the original number). Venmo uses venmoUsername (no @).
 */
export const PAYMENT = {
  zelleName: BRAND.name,
  zelleRecipient: "(917) 671-7674",
  venmoUsername: "veronica-sabeh",
} as const;

export function paymentDestination(method: PaymentMethodId): string {
  if (method === "zelle") return PAYMENT.zelleRecipient;
  if (method === "venmo") {
    return PAYMENT.venmoUsername ? `@${PAYMENT.venmoUsername}` : BRAND.phone;
  }
  return "Pay at pickup";
}

export const PAYMENT_METHODS: ReadonlyArray<{
  id: PaymentMethodId;
  label: string;
  description: string;
}> = [
  {
    id: "zelle",
    label: "Zelle",
    description: `Send to ${PAYMENT.zelleRecipient} after we confirm your order.`,
  },
  {
    id: "venmo",
    label: "Venmo",
    description: PAYMENT.venmoUsername
      ? `Send to @${PAYMENT.venmoUsername} after we confirm your order.`
      : `Send to ${BRAND.phone} after we confirm your order.`,
  },
  {
    id: "pickup",
    label: "Pay at pickup",
    description: "Cash, Zelle, or Venmo when you pick up.",
  },
];

export const NAV_LINKS = [
  { href: "#menu", label: "Menu" },
  { href: "#order", label: "How to Order" },
  { href: "#about", label: "Our Story" },
  { href: "#testimonials", label: "Reviews" },
] as const;

/**
 * Brand logo. public/images/logo.png is the original (also the favicon). The
 * site shows a 240px copy of it, public/images/opt/logo-240.webp, since the
 * logo is never drawn larger than 112px.
 */
export const LOGO_SRC = `${import.meta.env.BASE_URL}images/opt/logo-240.webp`;

/** Product photos served from public/images */
export function productImageSrc(filename: string): string {
  return `${import.meta.env.BASE_URL}images/${filename}`;
}

/**
 * Smaller WebP copies of a photo in public/images/opt, named <name>-<width>.webp.
 * Regenerate them when a photo changes (see README, "Photos").
 */
export function productImageSrcSet(filename: string, widths: readonly number[] = [480, 800]): string {
  const stem = filename.replace(/\.[a-z]+$/i, "");
  return widths
    .map((width) => `${import.meta.env.BASE_URL}images/opt/${stem}-${width}.webp ${width}w`)
    .join(", ");
}
