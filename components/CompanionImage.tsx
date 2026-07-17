import { CompanionTemplate } from "@/data/companions";
import { cn } from "@/lib/utils";

export function CompanionImage({
  companion,
  className,
}: {
  companion: Pick<
    CompanionTemplate,
    "name" | "species" | "image" | "imagePosition" | "imageFilter"
  >;
  className?: string;
}) {
  const atlas = companion.image.includes("cosmic-pets-atlas");
  return (
    <div
      className={cn(
        "relative overflow-hidden bg-gradient-to-br from-brand-purple/25 to-brand-cosmic",
        className,
      )}
    >
      {atlas ? (
        <div
          role="img"
          aria-label={`${companion.name}, ${companion.species}`}
          className="absolute inset-0 bg-no-repeat"
          style={{
            backgroundImage: `url(${companion.image})`,
            backgroundSize: "400% 300%",
            backgroundPosition: companion.imagePosition,
            filter: companion.imageFilter,
          }}
        />
      ) : (
        <img
          src={companion.image}
          alt={`${companion.name}, ${companion.species}`}
          style={{ filter: companion.imageFilter }}
          className="h-full w-full object-cover"
        />
      )}
      <div className="absolute inset-0 bg-gradient-to-t from-brand-cosmic/70 via-transparent to-transparent" />
    </div>
  );
}
