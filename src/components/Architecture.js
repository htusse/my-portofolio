import React, { useId } from 'react';
import { architectureLayout } from '../architectureLayout';
import './Architecture.css';

/**
 * An architecture diagram.
 *
 * The SVG draws the connectors and nothing else — every piece of text is HTML
 * sitting on top of it. That is deliberate: nodes with a technology need to be
 * real buttons, and text needs the page's own type rather than a font stack
 * declared inside an SVG. It also means the SVG can be hidden from assistive
 * technology outright, with the nodes themselves carrying the content.
 */

// The accessible text for the whole figure. Generated rather than authored so
// it can never drift from the picture.
export const describeArchitecture = (architecture) => {
  const labelOf = new Map();
  architecture.layers.forEach((layer) =>
    layer.nodes.forEach((node) => labelOf.set(node.id, node.label))
  );

  const layers = architecture.layers
    .map((layer) => `${layer.label}: ${layer.nodes.map((n) => n.label).join(', ')}`)
    .join('. ');

  const edges = architecture.edges
    .map(([from, to, label]) =>
      `${labelOf.get(from)} to ${labelOf.get(to)}${label ? ` over ${label}` : ''}`
    )
    .join('; ');

  return `Architecture diagram. ${layers}. Connections: ${edges}.`;
};

const Architecture = ({ architecture, activeTechs = [], onSelectTech }) => {
  // useId produces ":r1:", which is a legal id but breaks url(#…) parsing.
  const markerId = `arch-arrow-${useId().replace(/:/g, '')}`;
  const { width, height, nodes, labels, edges } = architectureLayout(architecture);

  return (
    <figure className="arch" style={{ width, height }}>
      <svg
        className="arch-wires"
        width={width}
        height={height}
        viewBox={`0 0 ${width} ${height}`}
        aria-hidden="true"
        focusable="false"
      >
        <defs>
          <marker
            id={markerId}
            markerWidth="7"
            markerHeight="7"
            refX="6"
            refY="3.5"
            orient="auto"
          >
            <path className="arch-head" d="M0,0 L7,3.5 L0,7 z" />
          </marker>
        </defs>
        {edges.map((edge, index) => (
          <path
            key={`${index}-${edge.from}-${edge.to}`}
            className="arch-wire"
            d={edge.d}
            markerEnd={`url(#${markerId})`}
          />
        ))}
      </svg>

      {labels.map((label, index) => (
        <span
          key={`layer-${index}`}
          className="arch-layer"
          style={{ left: label.x, top: label.y }}
        >
          {label.text}
        </span>
      ))}

      {edges
        .filter((edge) => edge.label)
        .map((edge, index) => (
          <span
            key={`${index}-${edge.from}-${edge.to}-label`}
            className="arch-wire-label"
            style={{ left: edge.labelX, top: edge.labelY }}
          >
            {edge.label}
          </span>
        ))}

      {nodes.map((node) => {
        const style = { left: node.x, top: node.y, width: node.w, height: node.h };
        const active = Boolean(node.tech) && activeTechs.includes(node.tech);
        const className = [
          'arch-node',
          node.kind === 'external' ? 'is-external' : '',
          active ? 'is-active' : '',
        ]
          .filter(Boolean)
          .join(' ');

        if (!node.tech) {
          return (
            <div key={node.id} className={className} style={style}>
              {node.label}
            </div>
          );
        }

        return (
          <button
            key={node.id}
            type="button"
            className={className}
            style={style}
            onClick={() => onSelectTech(node.tech)}
            aria-pressed={active}
            title={active ? `Stop filtering by ${node.tech}` : `Filter by ${node.tech}`}
          >
            {node.label}
          </button>
        );
      })}

      <figcaption className="arch-caption">{describeArchitecture(architecture)}</figcaption>
    </figure>
  );
};

export default Architecture;
