import React, { useCallback, useState } from "react";
import { FaArrowRight } from "react-icons/fa";
import { DESIGN_SYSTEM } from "../data/designs";
import { useT } from "../i18n";
import { useContent } from "../i18n/useContent";
import Cover from "./Cover";
import DetailModal, { DetailBlock, neighbours } from "./DetailModal";
import "./Designs.css";

const Designs = () => {
  const t = useT();
  const { designs } = useContent();
  const [openId, setOpenId] = useState(null);
  const [tab, setTab] = useState("frames");

  const open = useCallback((design) => {
    setOpenId(design.id);
    setTab("frames");
  }, []);
  const close = useCallback(() => setOpenId(null), []);

  const index = designs.findIndex((design) => design.id === openId);
  const selected = designs[index];

  return (
    <section id="designs" className="designs">
      <div className="container">
        <header className="masthead reveal">
          <div className="masthead-rule">
            <span className="masthead-label">{t('designs.label')}</span>
            <span className="masthead-note">{t('designs.note')}</span>
          </div>
          <h2 className="masthead-title">{t('designs.title')}</h2>
          <p className="masthead-lede">{t('designs.lede')}</p>
        </header>

        <div className="design-grid">
          {designs.map((design) => (
            <article key={design.id} className="design-card reveal">
              <button
                type="button"
                className="design-cover"
                onClick={() => open(design)}
                aria-label={t('designs.viewDetails', { title: design.title })}
              >
                <Cover id={design.id} />
              </button>
              <div className="design-body">
                <p className="design-kind">{design.kind}</p>
                <h3 className="design-title">
                  <button type="button" className="title-link" onClick={() => open(design)}>
                    {design.title}
                  </button>
                </h3>
                <p className="design-scope">{design.scope.join(' · ')}</p>
                <button type="button" className="card-link" onClick={() => open(design)}>
                  {t('designs.view')}
                  <FaArrowRight aria-hidden="true" />
                </button>
              </div>
            </article>
          ))}
          <div className="slot-card" aria-hidden="true">
            <span className="slot-plus">+</span>
            <span className="slot-title">{t('designs.nextTitle')}</span>
            <span className="slot-note">{t('designs.nextNote')}</span>
          </div>
        </div>
      </div>

      {selected && (
        <DetailModal
          title={selected.title}
          eyebrow={`${t('designs.eyebrow')} · ${selected.kind.split(' · ').pop()}`}
          meta={selected.surfaces}
          description={selected.summary}
          tabs={
            selected.system
              ? [
                  { key: "frames", label: t('designs.tabFrames') },
                  { key: "system", label: t('designs.tabSystem') },
                ]
              : []
          }
          activeTab={tab}
          onTab={setTab}
          onClose={close}
          media={
            tab === "system" && selected.system ? (
              <div className="design-system">
                <p className="media-label">{t('designs.colour')}</p>
                <ul className="swatch-grid">
                  {DESIGN_SYSTEM.colours.map(([name, token]) => (
                    <li key={token} className="swatch">
                      <span
                        className="swatch-chip"
                        style={{ background: `var(--cover-${token})` }}
                      />
                      <span className="swatch-name">{name}</span>
                    </li>
                  ))}
                </ul>
                <p className="media-label">{t('designs.type')}</p>
                <div className="type-samples">
                  <p className="type-display">Bricolage Grotesque — {t('designs.typeHeadings')}</p>
                  <p className="type-body">Geist — {t('designs.typeBody')}</p>
                  <p className="type-mono">Geist Mono — {t('designs.typeLabels')}</p>
                </div>
              </div>
            ) : (
              <>
                <div className="modal-cover">
                  <Cover id={selected.id} />
                </div>
                <ul className="frame-strip">
                  {selected.frames.map((frame) => (
                    <li
                      key={frame.label}
                      className={`frame-${frame.tile}`}
                      style={{ background: `var(--cover-${frame.tile})` }}
                    >
                      {frame.label}
                    </li>
                  ))}
                </ul>
              </>
            )
          }
          actions={
            selected.link && (
              <a
                className="btn btn-primary"
                href={selected.link}
                target="_blank"
                rel="noopener noreferrer"
              >
                {t('designs.open')}
              </a>
            )
          }
          {...neighbours(designs, index, (design) => design.title, open)}
        >
          {selected.inside.length > 0 && <DetailBlock title={t('designs.inside')} items={selected.inside} />}
          {selected.tools.length > 0 && <DetailBlock title={t('designs.tools')} chips={selected.tools} />}
        </DetailModal>
      )}
    </section>
  );
};

export default Designs;
