import React, { useEffect, useState } from 'react';
import { FaLinkedin, FaGithub, FaEnvelope, FaArrowDown, FaArrowRight, FaExpand } from 'react-icons/fa';
import { projects, toneStyle } from '../data/projects';
import { useSite, scrollToSection } from '../SiteContext';
import CopyEmail from './CopyEmail';
import './Hero.css';

// Projects carry a human-readable period ("August 2025 - September 2025",
// "2024"). The index only needs the year the work wrapped up.
const endYear = (period = '') => {
  const years = period.match(/\d{4}/g);
  return years ? years[years.length - 1] : '';
};

const indexEntries = [...projects]
  .sort((a, b) => Number(endYear(b.period)) - Number(endYear(a.period)))
  // Five rows plus the preview: enough to show range without the panel
  // towering over the nameplate column beside it.
  .slice(0, 5);

const getInitials = (title = '') => {
  const words = title.split(' ').map((w) => w.replace(/[^a-zA-Z0-9]/g, '')).filter(Boolean);
  if (words.length === 0) return 'HT';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

/** Local time where I am — useful context for anyone hiring across timezones. */
const useLocalTime = () => {
  const format = () =>
    new Intl.DateTimeFormat('en-GB', {
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Africa/Johannesburg',
    }).format(new Date());

  const [time, setTime] = useState(format);

  useEffect(() => {
    const id = setInterval(() => setTime(format()), 30000);
    return () => clearInterval(id);
  }, []);

  return time;
};

const Hero = () => {
  const { openProject } = useSite();
  const [activeIndex, setActiveIndex] = useState(0);
  const [failed, setFailed] = useState({});
  const time = useLocalTime();

  const active = indexEntries[activeIndex];
  const image = active?.images?.[0];
  const showImage = image && !failed[image];

  return (
    <section className="hero">
      <div className="container">
        <div className="hero-grid">
          <div className="hero-lead">
            <p className="eyebrow hero-eyebrow">
              Full Stack Engineer <span aria-hidden="true">—</span> Pretoria, South Africa
              <span className="hero-clock" aria-label={`Local time ${time}`}>
                <span className="hero-clock-dot" aria-hidden="true" />
                {time}
              </span>
            </p>

            <h1 className="hero-name">Herve Tusse</h1>

            <p className="hero-lede">
              I build web and mobile applications end to end — React and React Native
              front ends, the Node.js services and APIs behind them, and the Linux
              deployments that keep them running.
            </p>

            <div className="hero-actions">
              <button className="btn btn-primary" onClick={() => scrollToSection('projects')}>
                View the work
                <FaArrowDown />
              </button>
              <a href="/Herve_Tusse_Resume.pdf" className="btn btn-ghost" download>
                Download CV
              </a>
            </div>

            <div className="hero-contact">
              <span className="hero-contact-pair">
                <a href="mailto:hervetusse@gmail.com" className="hero-contact-item">
                  <FaEnvelope aria-hidden="true" />
                  hervetusse@gmail.com
                </a>
                <CopyEmail />
              </span>
              <a
                href="https://www.linkedin.com/in/herve-tusse-8a2479177/"
                className="hero-contact-item"
                target="_blank"
                rel="noopener noreferrer"
              >
                <FaLinkedin aria-hidden="true" />
                LinkedIn
              </a>
              <a
                href="https://github.com/htusse"
                className="hero-contact-item"
                target="_blank"
                rel="noopener noreferrer"
              >
                <FaGithub aria-hidden="true" />
                GitHub
              </a>
            </div>
          </div>

          {/* The index doubles as a browser: pointing at a row previews that
              project, and choosing one opens it. */}
          <aside className="hero-index" aria-label="Recent work">
            <button
              type="button"
              className="index-preview"
              style={toneStyle(active?.category)}
              onClick={() => active && openProject(active)}
              aria-label={`Open ${active?.title}`}
            >
              <span className="index-preview-frame">
                {showImage ? (
                  <img
                    key={image}
                    src={image}
                    alt=""
                    className="index-preview-img"
                    onError={() => setFailed((f) => ({ ...f, [image]: true }))}
                  />
                ) : (
                  <span className="index-preview-fallback">{getInitials(active?.title)}</span>
                )}
              </span>

              <span className="index-preview-bar">
                <span className="index-preview-title">{active?.title}</span>
                <span className="index-preview-open">
                  <FaExpand aria-hidden="true" />
                </span>
              </span>
            </button>

            <div className="index-head">
              <span className="index-head-label">Recent work</span>
              <span className="index-head-note">{projects.length} total</span>
            </div>

            <ol className="index-list">
              {indexEntries.map((project, index) => (
                <li key={project.title} style={{ '--i': index }}>
                  <button
                    type="button"
                    className={`index-row ${index === activeIndex ? 'is-active' : ''}`}
                    style={toneStyle(project.category)}
                    onMouseEnter={() => setActiveIndex(index)}
                    onFocus={() => setActiveIndex(index)}
                    onClick={() => openProject(project)}
                  >
                    <span className="index-year">{endYear(project.period)}</span>
                    <span className="index-title">{project.title}</span>
                    <span className="index-stack">{project.technologies[0]}</span>
                  </button>
                </li>
              ))}
            </ol>

            <button className="index-more" onClick={() => scrollToSection('projects')}>
              See every project
              <FaArrowRight aria-hidden="true" />
            </button>
          </aside>
        </div>
      </div>
    </section>
  );
};

export default Hero;
