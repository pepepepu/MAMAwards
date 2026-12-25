import { Star } from "./Glyphs.tsx";
import { WORDMARK, YEAR } from "./brandOutlines.ts";

interface OutlineProps {
  className: string;
  source: typeof WORDMARK | typeof YEAR;
}

function Outline({ className, source }: OutlineProps) {
  return (
    <svg
      className={className}
      viewBox={`0 0 ${source.width} ${source.height}`}
      aria-hidden="true"
      focusable="false"
    >
      {source.letters.map((letter, index) => (
        <path key={index} d={letter} />
      ))}
    </svg>
  );
}

export function BrandMark() {
  return (
    <span className="brand" role="img" aria-label="MAMAwards 2026">
      <Outline className="brand-name" source={WORDMARK} />
      <span className="brand-axis" aria-hidden="true">
        <Star className="brand-star" />
      </span>
      <Outline className="brand-year" source={YEAR} />
    </span>
  );
}
