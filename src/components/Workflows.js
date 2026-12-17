import React, { useCallback, useState } from "react";
import DetailModal, { DetailBlock, neighbours } from "./DetailModal";
import { useT } from "../i18n";
import { useContent } from "../i18n/useContent";
import "./Workflows.css";

const pad = (n) => String(n).padStart(2, "0");

const Workflows = () => {
  const t = useT();
  const { workflows } = useContent();
  const [openId, setOpenId] = useState(null);
  const [tab, setTab] = useState("pipeline");

  const open = useCallback((workflow) => {
    setOpenId(workflow.id);
    setTab("pipeline");
  }, []);
  const close = useCallback(() => setOpenId(null), []);

  const index = workflows.findIndex((workflow) => workflow.id === openId);
  const selected = workflows[index];

  return (
  <section id="workflows" className="workflows">
    <div className="container">
      <header className="masthead reveal">
        <div className="masthead-rule">
          <span className="masthead-label">{t('workflows.label')}</span>
        </div>
        <h2 className="masthead-title">{t('workflows.title')}</h2>
      </header>

      <div className="workflow-list">
        {workflows.map((workflow, index) => (
          <article key={workflow.id} className="workflow reveal">
            <div className="workflow-head">
              <span className="workflow-index" aria-hidden="true">
                {pad(index + 1)}
              </span>
              <span className="workflow-cadence">{workflow.cadence}</span>
            </div>

            <h3 className="workflow-name">
              <button type="button" className="title-link" onClick={() => open(workflow)}>
                {workflow.name}
              </button>
            </h3>
            <p className="workflow-problem">{workflow.problem}</p>

            <ol className="pipeline" aria-label={t('workflows.pipeline')}>
              {workflow.stages.map((stage, stageIndex) => (
                <li className="stage" key={stage.label}>
                  <span className="stage-num" aria-hidden="true">
                    {pad(stageIndex + 1)}
                  </span>
                  <span className="stage-label">{stage.label}</span>
                </li>
              ))}
            </ol>

            <dl className="workflow-facts">
              {workflow.facts.slice(1, 5).map((fact) => (
                <div className="workflow-fact" key={fact.key}>
                  <dt>{fact.key}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>

          </article>
        ))}
      </div>
    </div>

    {selected && (
      <DetailModal
        title={selected.name}
        eyebrow={`${pad(index + 1)} · ${selected.type}`}
        meta={selected.cadence}
        description={selected.problem}
        tabs={[
          { key: "pipeline", label: t('workflows.pipeline') },
          { key: "notes", label: t('workflows.notes') },
        ]}
        activeTab={tab}
        onTab={setTab}
        onClose={close}
        media={
          tab === "notes" ? (
            <div className="note-cards">
              <p className="media-label">{t('workflows.notes')}</p>
              <ol>
                {selected.notes.map((note, i) => (
                  <li key={note} className="note-card">
                    <span className="note-num" aria-hidden="true">{pad(i + 1)}</span>
                    <span>{note}</span>
                  </li>
                ))}
              </ol>
            </div>
          ) : (
            <div className="flow-cover">
              <ol className="flow-steps">
                {selected.stages.map((stage, i) => (
                  <li key={stage.label}>
                    <span aria-hidden="true">{pad(i + 1)}</span>
                    {stage.label}
                  </li>
                ))}
              </ol>
            </div>
          )
        }
        {...neighbours(workflows, index, (workflow) => workflow.name, open)}
      >
        <DetailBlock title={t('workflows.pipeline')}>
          <ol className="detail-steps">
            {selected.stages.map((stage, i) => (
              <li key={stage.label}>
                <span className="detail-step-num" aria-hidden="true">{pad(i + 1)}</span>
                <div>
                  <p className="detail-step-label">{stage.label}</p>
                  <p className="detail-step-text">{stage.detail}</p>
                </div>
              </li>
            ))}
          </ol>
        </DetailBlock>
        <DetailBlock title={t('workflows.notes')} items={selected.notes} />
        <DetailBlock title={t('workflows.atAGlance')}>
          <dl className="detail-facts">
            {selected.facts.map((fact) => (
              <div key={fact.key}>
                <dt>{fact.key}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </DetailBlock>
        <DetailBlock title={t('workflows.builtWith')} chips={selected.stack} />
      </DetailModal>
    )}
  </section>
  );
};

export default Workflows;
