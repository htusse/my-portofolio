import React, { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { FaTimes, FaArrowLeft, FaArrowRight } from "react-icons/fa";
import { useT } from "../i18n";
import { setScrollLock } from "../scrollLock";
import useFocusTrap from "../useFocusTrap";

// The detail view a design, lab app or workflow opens into. Same shell as the
// project modal in Projects.js — media on the left behind a pair of tabs, the
// write-up on the right, previous / next along the bottom — so all four kinds
// of record read as one family. The styles live in Projects.css.
const DetailModal = ({
  label,
  eyebrow,
  title,
  meta,
  description,
  tabs = [],
  activeTab,
  onTab,
  media,
  actions,
  prev,
  next,
  onClose,
  children,
}) => {
  const t = useT();
  const dialogRef = useRef(null);
  useFocusTrap(dialogRef, true);

  useEffect(() => {
    setScrollLock("detail", true);
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => {
      setScrollLock("detail", false);
      document.removeEventListener("keydown", onKey);
    };
  }, [onClose]);

  return createPortal(
    <div className="project-modal-overlay" onClick={onClose}>
      <div
        ref={dialogRef}
        className="project-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={label || title}
      >
        <div className="modal-topbar">
          <button type="button" className="modal-back" onClick={onClose}>
            <FaArrowLeft aria-hidden="true" />
            {t("detail.back")}
          </button>
        </div>
        <button className="modal-close-btn" onClick={onClose} aria-label={t("a11y.close")}>
          <FaTimes />
        </button>

        <div className="modal-content">
          <div className="modal-image-section">
            {tabs.length > 1 && (
              <div className="media-tabs">
                {tabs.map((tab) => (
                  <button
                    key={tab.key}
                    type="button"
                    className={`media-tab ${activeTab === tab.key ? "is-active" : ""}`}
                    aria-pressed={activeTab === tab.key}
                    onClick={() => onTab(tab.key)}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}
            {media}
          </div>

          <div className="modal-details-section">
            <div className="modal-header">
              <p className="modal-type">{eyebrow}</p>
              <h2 className="modal-title">{title}</h2>
              {meta && <p className="modal-period">{meta}</p>}
            </div>

            {description && <p className="modal-description">{description}</p>}

            {children}

            {actions && <div className="modal-actions">{actions}</div>}

            {(prev || next) && (
              <div className="modal-pager">
                {prev ? (
                  <button type="button" onClick={prev.onClick}>
                    <FaArrowLeft aria-hidden="true" />
                    <span className="pager-name">{prev.label}</span>
                    <span className="pager-generic">{t("detail.previous")}</span>
                  </button>
                ) : (
                  <span />
                )}
                {next && (
                  <button type="button" onClick={next.onClick}>
                    <span className="pager-name">{next.label}</span>
                    <span className="pager-generic">{t("detail.next")}</span>
                    <FaArrowRight aria-hidden="true" />
                  </button>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
};

// A labelled block inside the write-up: a ruled heading over a dash list, a
// chip row, or whatever children it is given.
export const DetailBlock = ({ title, items, chips, children }) => (
  <div className="modal-block">
    <h4 className="modal-block-title">{title}</h4>
    {items && (
      <ul className="modal-benefits">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    )}
    {chips && (
      <div className="chip-row">
        {chips.map((chip) => (
          <span key={chip} className="chip">
            {chip}
          </span>
        ))}
      </div>
    )}
    {children}
  </div>
);

// Wraps an index so previous / next walk a list and wrap at both ends.
export const neighbours = (list, index, labelOf, open) => {
  if (index < 0 || list.length < 2) return {};
  const at = (step) => list[(index + step + list.length) % list.length];
  return {
    prev: { label: labelOf(at(-1)), onClick: () => open(at(-1)) },
    next: { label: labelOf(at(1)), onClick: () => open(at(1)) },
  };
};

export default DetailModal;
