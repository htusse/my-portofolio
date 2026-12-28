import React, { useCallback, useState } from "react";
import { FaArrowRight } from "react-icons/fa";
import { useT } from "../i18n";
import { useContent } from "../i18n/useContent";
import Cover from "./Cover";
import DetailModal, { DetailBlock, neighbours } from "./DetailModal";
import "./Lab.css";

const pad = (n) => String(n).padStart(2, "0");

const STATUS_KEYS = {
  inProgress: 'lab.statusInProgress',
  prototype: 'lab.statusPrototype',
  live: 'lab.statusLive',
};

const tileFor = (app) => (app.id === 'vaya-x' ? 'ochre' : undefined);

const Lab = () => {
  const t = useT();
  const { labApps } = useContent();
  const [openId, setOpenId] = useState(null);
  const [tab, setTab] = useState("preview");

  const open = useCallback((app) => {
    setOpenId(app.id);
    setTab("preview");
  }, []);
  const close = useCallback(() => setOpenId(null), []);

  const index = labApps.findIndex((app) => app.id === openId);
  const selected = labApps[index];
  const hasLog = selected?.log?.length > 0;

  const links = (app, className) => (
    <>
      {app.links?.demo && (
        <a className={className[0]} href={app.links.demo} target="_blank" rel="noopener noreferrer">
          {t('lab.try')}
          {className[2] && <FaArrowRight aria-hidden="true" />}
        </a>
      )}
      {app.links?.source && (
        <a className={className[1]} href={app.links.source} target="_blank" rel="noopener noreferrer">
          {t('lab.source')}
          {className[2] && <FaArrowRight aria-hidden="true" />}
        </a>
      )}
    </>
  );

  return (
    <section id="lab" className="lab band-inv">
      <div className="container">
        <header className="masthead reveal">
          <div className="masthead-rule">
            <span className="masthead-label">{t('lab.label')}</span>
            <span className="masthead-note">{t('lab.note')}</span>
          </div>
          <h2 className="masthead-title">{t('lab.title')}</h2>
          <p className="masthead-lede">{t('lab.lede')}</p>
        </header>

        <div className="lab-grid">
          {labApps.map((app, i) => (
            <article key={app.id} className="lab-card reveal">
              <button
                type="button"
                className="lab-cover"
                onClick={() => open(app)}
                aria-label={t('lab.viewDetails', { title: app.name })}
              >
                <Cover id={app.id} tile={tileFor(app)} />
              </button>
              <div className="lab-body">
                <div className="lab-head">
                  <span className={`lab-status lab-status-${app.status}`}>
                    {t(STATUS_KEYS[app.status])}
                  </span>
                  <span className="lab-index" aria-hidden="true">{pad(i + 1)}</span>
                </div>
                <h3 className="lab-name">
                  <button type="button" className="title-link" onClick={() => open(app)}>
                    {app.name}
                  </button>
                </h3>
                <p className="lab-summary">{app.summary}</p>
                <p className="lab-stack">{app.stack.join(' · ')}</p>
                <div className="lab-links">
                  {links(app, ['card-link', 'card-link', true])}
                </div>
              </div>
            </article>
          ))}
          <div className="slot-card" aria-hidden="true">
            <span className="slot-plus">+</span>
            <span className="slot-title">{t('lab.nextTitle')}</span>
            <span className="slot-note">{t('lab.nextNote')}</span>
          </div>
        </div>
      </div>

      {selected && (
        <DetailModal
          title={selected.name}
          eyebrow={`${t('lab.eyebrow')} · ${t(STATUS_KEYS[selected.status])}`}
          meta={selected.started ? t('lab.started', { year: selected.started }) : ''}
          description={selected.description}
          tabs={
            hasLog
              ? [
                  { key: "preview", label: t('lab.tabPreview') },
                  { key: "log", label: t('lab.buildLog') },
                ]
              : []
          }
          activeTab={tab}
          onTab={setTab}
          onClose={close}
          media={
            tab === "log" && hasLog ? (
              <div className="build-log">
                <p className="media-label">{t('lab.buildLog')}</p>
                <ol className="log-list">
                  {selected.log.map((entry) => (
                    <li key={entry.date + entry.text} className="log-entry">
                      <span className="log-date">{entry.date}</span>
                      <span>{entry.text}</span>
                    </li>
                  ))}
                </ol>
              </div>
            ) : (
              <div className="modal-cover">
                <Cover id={selected.id} tile={tileFor(selected)} />
              </div>
            )
          }
          actions={
            (selected.links?.demo || selected.links?.source) &&
            links(selected, ['btn btn-primary', 'btn btn-ghost', false])
          }
          {...neighbours(labApps, index, (app) => app.name, open)}
        >
          {selected.features.length > 0 && <DetailBlock title={t('lab.features')} items={selected.features} />}
          {selected.fullStack.length > 0 && <DetailBlock title={t('lab.stack')} chips={selected.fullStack} />}
        </DetailModal>
      )}
    </section>
  );
};

export default Lab;
