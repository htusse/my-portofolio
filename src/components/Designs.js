import React from "react";
import { workflowToneStyle } from "../data/workflows";
import { useT } from "../i18n";
import { useContent } from "../i18n/useContent";
import "./Designs.css";

const Designs = () => {
  const t = useT();
  const { designs } = useContent();

  return (
    <section id="designs" className="designs">
      <div className="container">
        <header className="masthead reveal">
          <div className="masthead-rule">
            <span className="masthead-label">{t('designs.label')}</span>
            <span className="masthead-note">{t('designs.count', { count: designs.length })}</span>
          </div>
          <h2 className="masthead-title">{t('designs.title')}</h2>
          <p className="masthead-lede">{t('designs.lede')}</p>
        </header>

        <div className="design-grid">
          {designs.map((design) => (
            <article
              key={design.id}
              className="design-card reveal"
              style={workflowToneStyle(design.tone)}
            >
              {/* A woven tile in the record's tone stands in for a cover image,
                  so a design with no export yet still has a face. */}
              <div className="design-cover" aria-hidden="true" />
              <div className="design-body">
                <p className="design-kind">{design.kind}</p>
                <h3 className="design-title">{design.title}</h3>
                <p className="design-summary">{design.summary}</p>
                <ul className="design-scope">
                  {design.scope.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
                <div className="design-chips">
                  {design.tools.map((tool) => (
                    <span key={tool} className="chip">{tool}</span>
                  ))}
                </div>
                {design.link && (
                  <a
                    className="design-link"
                    href={design.link}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {t('designs.open')}
                  </a>
                )}
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Designs;
