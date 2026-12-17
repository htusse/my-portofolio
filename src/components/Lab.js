import React from "react";
import { workflowToneStyle } from "../data/workflows";
import { useT } from "../i18n";
import { useContent } from "../i18n/useContent";
import Cover from "./Cover";
import "./Lab.css";

const pad = (n) => String(n).padStart(2, "0");

const STATUS_KEYS = {
  inProgress: 'lab.statusInProgress',
  prototype: 'lab.statusPrototype',
  live: 'lab.statusLive',
};

const Lab = () => {
  const t = useT();
  const { labApps } = useContent();

  return (
    <section id="lab" className="lab band-inv">
      <div className="container">
        <header className="masthead reveal">
          <div className="masthead-rule">
            <span className="masthead-label">{t('lab.label')}</span>
            <span className="masthead-note">{t('lab.count', { count: labApps.length })}</span>
          </div>
          <h2 className="masthead-title">{t('lab.title')}</h2>
          <p className="masthead-lede">{t('lab.lede')}</p>
        </header>

        <div className="lab-grid">
          {labApps.map((app, index) => (
            <article
              key={app.id}
              className="lab-card reveal"
              style={workflowToneStyle(app.tone)}
            >
              <div className="lab-cover">
                <Cover id={app.id} tile={app.id === 'vaya-x' ? 'ochre' : undefined} />
              </div>
              <div className="lab-head">
                <span className={`lab-status lab-status-${app.status}`}>
                  {t(STATUS_KEYS[app.status])}
                </span>
                <span className="lab-index" aria-hidden="true">{pad(index + 1)}</span>
              </div>
              <h3 className="lab-name">{app.name}</h3>
              <p className="lab-summary">{app.summary}</p>
              <div className="lab-chips">
                {app.stack.map((tech) => (
                  <span key={tech} className="chip">{tech}</span>
                ))}
              </div>
              <div className="lab-links">
                {app.links?.demo && (
                  <a href={app.links.demo} target="_blank" rel="noopener noreferrer">
                    {t('lab.try')}
                  </a>
                )}
                {app.links?.source && (
                  <a href={app.links.source} target="_blank" rel="noopener noreferrer">
                    {t('lab.source')}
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

export default Lab;
