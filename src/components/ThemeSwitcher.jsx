import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FaCheck } from 'react-icons/fa';
import { useTheme } from '../ThemeContext';
import { useT } from '../i18n';
import { useContent } from '../i18n/useContent';
import './ThemeSwitcher.css';

/**
 * The header control for switching visual modes.
 *
 * A menu rather than a dialog: it is small and transient, so it deliberately
 * does not take a body scroll lock the way the palette and project modal do.
 *
 * Labels and hints come from useContent(), not the raw THEMES import, so a
 * theme's name follows the reader's language the same way project and
 * workflow copy does.
 */
// Tiny diagrams of each layout, drawn on a 26 x 18 board in currentColor.
const GLYPHS = {
  classic: [[2, 2, 22, 4], [2, 8, 6, 8], [10, 8, 6, 8], [18, 8, 6, 8]],
  bento: [[2, 2, 13, 8], [17, 2, 7, 3], [17, 7, 7, 3], [2, 12, 7, 4], [11, 12, 13, 4]],
  split: [[2, 2, 8, 14], [12, 2, 12, 4], [12, 8, 12, 4], [12, 14, 12, 2]],
  cinematic: [[2, 2, 22, 9], [2, 13, 6, 3], [10, 13, 6, 3], [18, 13, 6, 3]],
  editorial: [[2, 2, 14, 2.5], [2, 6, 10, 2.5], [18, 2, 6, 7], [2, 11, 22, 1], [2, 14, 16, 2]],
};

const LayoutGlyph = ({ id }) => (
  <svg className="layout-glyph" viewBox="0 0 26 18" width="26" height="18" aria-hidden="true">
    <rect x="0.5" y="0.5" width="25" height="17" rx="2.5" fill="none" stroke="currentColor" opacity="0.35" />
    {(GLYPHS[id] || GLYPHS.classic).map(([x, y, w, h], i) => (
      <rect key={i} x={x} y={y} width={w} height={h} rx="1" fill="currentColor" />
    ))}
  </svg>
);

function ThemeSwitcher() {
  const { theme, setTheme, layout, setLayout, layouts } = useTheme();
  const { themes } = useContent();
  const t = useT();
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef(null);
  const triggerRef = useRef(null);
  const itemRefs = useRef([]);

  // Named to avoid shadowing the `t` translate function above.
  const active = themes.find((entry) => entry.id === theme) || themes[0];
  const activeIndex = themes.findIndex((entry) => entry.id === theme);
  const activeLayout = layouts.find((entry) => entry.id === layout) || layouts[0];
  const itemCount = themes.length + layouts.length;
  const layoutLabel = (id) => t(`layout.${id}.label`);

  const close = useCallback((returnFocus = true) => {
    setOpen(false);
    if (returnFocus && triggerRef.current) triggerRef.current.focus();
  }, []);

  // Focus the active row when the menu opens, so the keyboard lands somewhere
  // meaningful rather than on the first item every time.
  useEffect(() => {
    if (!open) return;
    const target = itemRefs.current[activeIndex >= 0 ? activeIndex : 0];
    if (target) target.focus();
  }, [open, activeIndex]);

  useEffect(() => {
    if (!open) return undefined;

    const onPointerDown = (event) => {
      if (wrapperRef.current && !wrapperRef.current.contains(event.target)) {
        close(false);
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, [open, close]);

  const onMenuKeyDown = (event) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      close();
      return;
    }

    if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;

    event.preventDefault();
    const current = itemRefs.current.indexOf(document.activeElement);
    const step = event.key === 'ArrowDown' ? 1 : -1;
    const next = (current + step + itemCount) % itemCount;
    const target = itemRefs.current[next];
    if (target) target.focus();
  };

  return (
    <div className="theme-switcher" ref={wrapperRef}>
      <button
        ref={triggerRef}
        type="button"
        className="theme-trigger"
        aria-haspopup="true"
        aria-expanded={open}
        aria-label={t('a11y.theme', { label: `${active.label}, ${layoutLabel(activeLayout.id)}` })}
        onClick={() => setOpen((isOpen) => !isOpen)}
      >
        <span className="theme-chips" aria-hidden="true">
          {active.swatch.map((colour, index) => (
            <span key={index} className="theme-chip" style={{ background: colour }} />
          ))}
        </span>
        <span className="theme-trigger-text">{active.label}</span>
        {activeLayout.id !== 'classic' && (
          <span className="theme-trigger-layout" aria-hidden="true">
            <LayoutGlyph id={activeLayout.id} />
          </span>
        )}
      </button>

      {open && (
        <div
          className="theme-menu"
          role="menu"
          aria-label={t('theme.appearance')}
          onKeyDown={onMenuKeyDown}
        >
          <p className="theme-menu-title">{t('theme.appearance')}</p>
          <div className="theme-group">
            <p className="theme-group-label" aria-hidden="true">{t('theme.colour')}</p>
            {themes.map((option, index) => (
              <button
                key={option.id}
                ref={(node) => { itemRefs.current[index] = node; }}
                type="button"
                role="menuitemradio"
                aria-checked={option.id === theme}
                className={`theme-option ${option.id === theme ? 'is-active' : ''}`}
                onClick={() => {
                  setTheme(option.id);
                  close();
                }}
              >
                <span className="theme-chips" aria-hidden="true">
                  {option.swatch.map((colour, i) => (
                    <span key={i} className="theme-chip" style={{ background: colour }} />
                  ))}
                </span>
                <span className="theme-option-text">
                  <span className="theme-option-label">{option.label}</span>
                  <span className="theme-option-hint">{option.hint}</span>
                </span>
                <span className="theme-option-check" aria-hidden="true">
                  {option.id === theme ? <FaCheck /> : null}
                </span>
              </button>
            ))}
          </div>

          <div className="theme-group">
            <p className="theme-group-label" aria-hidden="true">{t('theme.layout')}</p>
            {layouts.map((option, index) => (
              <button
                key={option.id}
                ref={(node) => { itemRefs.current[themes.length + index] = node; }}
                type="button"
                role="menuitemradio"
                aria-checked={option.id === layout}
                className={`theme-option ${option.id === layout ? 'is-active' : ''}`}
                onClick={() => {
                  setLayout(option.id);
                  close();
                }}
              >
                <span className="theme-option-glyph">
                  <LayoutGlyph id={option.id} />
                </span>
                <span className="theme-option-text">
                  <span className="theme-option-label">{layoutLabel(option.id)}</span>
                  <span className="theme-option-hint">{t(`layout.${option.id}.hint`)}</span>
                </span>
                <span className="theme-option-check" aria-hidden="true">
                  {option.id === layout ? <FaCheck /> : null}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export default ThemeSwitcher;
