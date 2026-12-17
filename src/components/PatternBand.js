import React, { useId } from "react";
import "./PatternBand.css";

// A woven band between sections: a row of triangles with a small diamond in
// each, drawn as one repeating SVG tile. The three colours are CSS variables,
// so each variant follows the theme. Decoration only.
const PatternBand = ({ variant = "hero" }) => {
  const id = useId().replace(/:/g, "");

  return (
    <div className={`pattern-band pattern-band-${variant}`} aria-hidden="true">
      <div className="pattern-band-scale">
      <svg width="100%" height="56" focusable="false">
        <defs>
          <pattern id={id} width="56" height="56" patternUnits="userSpaceOnUse">
            <rect width="56" height="56" className="pattern-band-ground" />
            <path d="M-28 56L0 0L28 56Z M28 56L56 0L84 56Z" className="pattern-band-peak" />
            <path
              d="M0 28.5L8.5 37L0 45.5L-8.5 37Z M56 28.5L64.5 37L56 45.5L47.5 37Z"
              className="pattern-band-gem"
            />
          </pattern>
        </defs>
        <rect width="100%" height="56" fill={`url(#${id})`} />
      </svg>
      </div>
    </div>
  );
};

export default PatternBand;
