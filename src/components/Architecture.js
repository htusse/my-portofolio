import React, { useEffect, useId, useMemo, useState } from 'react';
import { architectureLayout } from '../architectureLayout';
import './Architecture.css';

/**
 * An architecture diagram.
 *
 * The SVG draws the connectors and nothing else — every piece of text is HTML
 * sitting on top of it. That is deliberate: text needs the page's own type
 * rather than a font stack declared inside an SVG. It also means the SVG can
 * be hidden from assistive technology outright, with the nodes themselves
 * carrying the content.
 */

// The accessible text for the whole figure. Generated rather than authored so
// it can never drift from the picture. External nodes are marked inline —
// the dashed border is a purely visual convention otherwise, with no way for
// a screen-reader user to learn it applies to a given node.
const nameOf = (node) => (node.kind === 'external' ? `${node.label} (third-party)` : node.label);

export const describeArchitecture = (architecture) => {
  const labelOf = new Map();
  architecture.layers.forEach((layer) =>
    layer.nodes.forEach((node) => labelOf.set(node.id, nameOf(node)))
  );

  const layers = architecture.layers
    .map((layer) => `${layer.label}: ${layer.nodes.map(nameOf).join(', ')}`)
    .join('. ');

  const edges = architecture.edges
    .map(([from, to, label]) =>
      `${labelOf.get(from)} to ${labelOf.get(to)}${label ? ` over ${label}` : ''}`
    )
    .join('; ');

  return `Architecture diagram. ${layers}. Connections: ${edges}.`;
};

const Architecture = ({ architecture }) => {
  // useId produces ":r1:", which is a legal id but breaks url(#…) parsing.
  const markerId = `arch-arrow-${useId().replace(/:/g, '')}`;
  const { width, height, nodes, labels, edges } = architectureLayout(architecture);

  const [hovered, setHovered] = useState(null);
  const [pinned, setPinned] = useState(null);

  // A pin outranks the pointer, so the highlight survives moving away from the
  // node that set it.
  const engaged = pinned ?? hovered;

  // Direct neighbours in both directions. One hop only: two hops lights most of
  // a small graph and stops meaning anything.
  const neighbours = useMemo(() => {
    if (!engaged) return null;
    const set = new Set([engaged]);
    edges.forEach((edge) => {
      if (edge.from === engaged) set.add(edge.to);
      if (edge.to === engaged) set.add(edge.from);
    });
    return set;
  }, [engaged, edges]);

  // Only attached while something is pinned, so at every other moment Escape
  // reaches the project modal's own document-level handler untouched and
  // closes the modal as usual.
  //
  // This diagram renders inside that modal (see Projects.js), whose Escape
  // handler is also a bubble-phase document listener with no stopPropagation
  // of its own — so if both fired, Escape would always close the whole modal
  // and a pinned node could never be released on its own. Registering here in
  // the capture phase (the trailing `true`) makes this listener run before
  // the modal's, and stopPropagation stops it from running at all. Do not
  // drop either half of that — losing the capture flag or the stopPropagation
  // silently regresses to "Escape always closes the modal".
  useEffect(() => {
    if (!pinned) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setPinned(null);
      }
    };
    document.addEventListener('keydown', onKey, true);
    return () => document.removeEventListener('keydown', onKey, true);
  }, [pinned]);

  // null neighbours means nothing is engaged and everything renders plain.
  const state = (id) => {
    if (!neighbours) return '';
    if (id === engaged) return 'is-engaged';
    return neighbours.has(id) ? 'is-lit' : 'is-dimmed';
  };

  const edgeState = (edge) => {
    if (!neighbours) return '';
    return edge.from === engaged || edge.to === engaged ? 'is-lit' : 'is-dimmed';
  };

  return (
    <figure className="arch" style={{ width }}>
      <div className="arch-stage" style={{ width, height }}>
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
              className={['arch-wire', edgeState(edge)].filter(Boolean).join(' ')}
              d={edge.d}
              style={{ '--i': index }}
              markerEnd={`url(#${markerId})`}
            />
          ))}
        </svg>

        {labels.map((label, index) => (
          <span
            key={`layer-${index}`}
            className="arch-layer"
            aria-hidden="true"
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
              className={['arch-wire-label', edgeState(edge)].filter(Boolean).join(' ')}
              aria-hidden="true"
              style={{ left: edge.labelX, top: edge.labelY }}
            >
              {edge.label}
            </span>
          ))}

        {nodes.map((node) => (
          <button
            key={node.id}
            type="button"
            data-node={node.id}
            className={[
              'arch-node',
              node.kind === 'external' ? 'is-external' : '',
              state(node.id),
            ].filter(Boolean).join(' ')}
            style={{ left: node.x, top: node.y, width: node.w, height: node.h, '--i': node.layer }}
            onMouseEnter={() => setHovered(node.id)}
            onMouseLeave={() => setHovered(null)}
            onFocus={() => setHovered(node.id)}
            onBlur={() => setHovered(null)}
            onClick={() => setPinned((current) => (current === node.id ? null : node.id))}
            aria-pressed={pinned === node.id}
            title={`Highlight what ${node.label} connects to`}
          >
            {node.label}
          </button>
        ))}
      </div>

      {nodes.some((node) => node.kind === 'external') && (
        <p className="arch-legend">Dashed — third-party service</p>
      )}

      <figcaption className="arch-caption">{describeArchitecture(architecture)}</figcaption>
    </figure>
  );
};

export default Architecture;
