import React from "react";
import { COVER_ART, coverFor } from "../data/covers";
import "./Cover.css";

// A drawn cover for a project, design or lab app: a woven tile with a small
// diagram of the product on it. Purely decorative — whatever wraps it carries
// the accessible name.
const Cover = ({ id, art, tile, className = "" }) => {
  const cover = coverFor(id);
  const shapes = COVER_ART[art || cover.art] || COVER_ART.site;
  const ground = tile || cover.tile;

  return (
    <span
      className={`cover ${className}`}
      style={{ "--cover-tile": `var(--tile-${ground}, var(--cover-${ground}))` }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 300 170" className="cover-art" focusable="false">
        {shapes.map((shape, index) => {
          if (shape[0] === "e") {
            const [, x, y, d, colour, opacity] = shape;
            return (
              <circle
                key={index}
                cx={x + d / 2}
                cy={y + d / 2}
                r={d / 2}
                fill={`var(--cover-${colour})`}
                opacity={opacity}
              />
            );
          }
          const [, x, y, w, h, colour, radius, opacity] = shape;
          return (
            <rect
              key={index}
              x={x}
              y={y}
              width={w}
              height={h}
              rx={radius || 0}
              fill={`var(--cover-${colour})`}
              opacity={opacity}
            />
          );
        })}
      </svg>
    </span>
  );
};

export default Cover;
