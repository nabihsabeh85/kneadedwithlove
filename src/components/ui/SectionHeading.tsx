type SectionHeadingProps = {
  title: string;
  subtitle?: string;
  align?: "left" | "center";
  headingId?: string;
};

export function SectionHeading({
  title,
  subtitle,
  align = "center",
  headingId,
}: SectionHeadingProps) {
  const alignClass = align === "center" ? "text-center mx-auto" : "text-left";

  return (
    <div className={`mb-10 max-w-2xl sm:mb-12 ${alignClass}`}>
      <h2
        id={headingId}
        className="font-display text-4xl font-bold leading-none tracking-[-0.025em] text-deep-blue sm:text-5xl lg:text-6xl"
      >
        {title}
      </h2>
      {subtitle && (
        <p className="mt-4 font-body text-base leading-relaxed text-warm-gray sm:text-lg">
          {subtitle}
        </p>
      )}
    </div>
  );
}
