import React, { useState, useEffect, useCallback, useRef } from "react";
import { createPortal } from "react-dom";
import {
  FaGithub,
  FaChevronLeft,
  FaChevronRight,
  FaApple,
  FaGooglePlay,
  FaGlobe,
  FaTimes,
  FaArrowRight,
  FaArrowLeft,
  FaSearch,
  FaPlus,
  FaCheck,
} from "react-icons/fa";
import {
  categories,
  toneStyle,
  selectProjects,
  techIndex,
  periodEnd,
} from "../data/projects";
import { useSite, SORTS, scrollToSection } from "../SiteContext";
import useFocusTrap from "../useFocusTrap";
import { useI18n } from "../i18n";
import { useContent } from "../i18n/useContent";
import { formatPeriod } from "../i18n/format";
import Architecture from "./Architecture";
import useMediaQuery from "../useMediaQuery";
import Cover from "./Cover";
import "./Projects.css";

const ALL_TECHS = techIndex();
const HOME_LIMIT = 6;

// Helper function to get initials from project title
const getInitials = (title) => {
  if (!title) return "HT";
  // Ignore separators like "-" and "&" so "Jaride - Multi-Service" gives "JM"
  const words = title
    .split(" ")
    .map((word) => word.replace(/[^a-zA-Z0-9]/g, ""))
    .filter((word) => word.length > 0);
  if (words.length === 0) return "HT";
  if (words.length === 1) return words[0].substring(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
};

// Placeholder component for projects without images
const ProjectPlaceholder = ({ title, className = "" }) => (
  <div className={`project-placeholder ${className}`}>
    <span className="placeholder-initials">{getInitials(title)}</span>
  </div>
);

// Full-size image inside the detail modal, with the same placeholder fallback
const ModalImage = ({ src, alt, title }) => {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    setFailed(false);
  }, [src]);

  if (failed) {
    return <ProjectPlaceholder title={title} className="modal-placeholder" />;
  }

  return (
    <img src={src} alt={alt} className="modal-main-image" onError={() => setFailed(true)} />
  );
};

const pad = (n) => String(n).padStart(2, "0");

// Stack names are the site's cross-reference: click one anywhere and the grid
// narrows to the work it was used on. Selected chips read as selected.
const TechChip = ({ tech, onSelect, active, t }) => (
  <button
    type="button"
    className={`chip chip-btn ${active ? "is-active" : ""}`}
    onClick={() => onSelect(tech)}
    aria-pressed={active}
    title={t(active ? 'a11y.stopFilteringByTech' : 'a11y.filterByTech', { tech })}
  >
    {tech}
  </button>
);

const Projects = () => {
  const {
    selectedProject,
    projectTab,
    setProjectTab,
    openProject,
    closeProject,
    query,
    setQuery,
    categoryFilter,
    setCategoryFilter,
    techFilters,
    toggleTech,
    sort,
    setSort,
    hasFilters,
    clearFilters,
  } = useSite();
  const { lang, t } = useI18n();
  const { projects, architectures } = useContent();

  const [currentImageIndex, setCurrentImageIndex] = useState(-1);
  const [stackOpen, setStackOpen] = useState(false);
  // The landing view shows six cards; "See all" opens the full catalogue with
  // its search, sort and stack controls. Searching or picking a technology
  // from anywhere else on the site opens it too, so a filter set elsewhere
  // never lands on a grid that hides its results.
  const [showAll, setShowAll] = useState(false);
  const modalRef = useRef(null);
  useFocusTrap(modalRef, Boolean(selectedProject));
  const expanded = showAll || query.trim() !== "" || techFilters.length > 0;

  // The record for whatever is open, and the tab it should be showing. A
  // project with no architecture can never land on the diagram tab. The tab
  // itself lives only in SiteContext — a local mirror here used to drift out
  // of sync with it (see Projects.test.js for the bug that produced).
  const selectedArchitecture = selectedProject
    ? architectures[selectedProject.id]
    : undefined;
  // Phones show the cover and the architecture one after the other instead
  // of behind tabs. Same breakpoint as the full-screen project view.
  const compactView = useMediaQuery("(max-width: 780px)");
  const activeTab = selectedArchitecture && !compactView ? projectTab : "shots";

  const filteredProjects = selectProjects(
    { query, category: categoryFilter, techs: techFilters, sort },
    projects,
    lang
  );

  // Counts shown against each category reflect the filters already applied, so
  // a reader can see which options still lead somewhere before clicking.
  const categoryCounts = categories.reduce((acc, category) => {
    acc[category.key] = selectProjects(
      { query, category: category.key, techs: techFilters, sort },
      projects,
      lang
    ).length;
    return acc;
  }, {});

  const visibleProjects = expanded ? filteredProjects : filteredProjects.slice(0, HOME_LIMIT);
  const hiddenCount = filteredProjects.length - visibleProjects.length;

  // Previous / next in the modal walk everything, newest first, and wrap.
  const ordered = [...projects].sort((a, b) => periodEnd(b) - periodEnd(a));
  const selectedIndex = selectedProject
    ? ordered.findIndex((project) => project.id === selectedProject.id)
    : -1;
  const neighbour = (step) =>
    selectedIndex < 0 ? null : ordered[(selectedIndex + step + ordered.length) % ordered.length];

  const featuredProjects = projects.filter((project) => project.featured);
  const featured = featuredProjects[0];

  const openProjectModal = (project) => {
    setCurrentImageIndex(-1);
    openProject(project);
  };

  const closeProjectModal = useCallback(() => {
    setCurrentImageIndex(-1);
    closeProject();
  }, [closeProject]);

  const navigateImage = useCallback(
    (direction) => {
      const total = selectedProject?.images?.length;
      if (!total) return;
      // The cover sits before the first screenshot in the cycle.
      setCurrentImageIndex((prev) => {
        const slots = total + 1;
        const at = prev + 1;
        const next = direction === "next" ? (at + 1) % slots : (at - 1 + slots) % slots;
        return next - 1;
      });
    },
    [selectedProject]
  );

  // Keyboard navigation for modal
  useEffect(() => {
    if (!selectedProject) return undefined;

    const handleKeyPress = (e) => {
      if (e.key === "Escape") closeProjectModal();
      if (activeTab !== "shots") return;
      if (e.key === "ArrowLeft") navigateImage("prev");
      if (e.key === "ArrowRight") navigateImage("next");
    };

    document.addEventListener("keydown", handleKeyPress);
    return () => document.removeEventListener("keydown", handleKeyPress);
  }, [selectedProject, closeProjectModal, navigateImage, activeTab]);

  // The modal covers the grid, so filtering from inside it has to dismiss the
  // modal — otherwise the reader changes a filter and sees nothing happen.
  const toggleTechFromModal = (tech) => {
    toggleTech(tech);
    closeProjectModal();
    requestAnimationFrame(() => scrollToSection("projects-filter"));
  };

  const renderProjectLinks = (links) => {
    if (!links) return null;

    const items = [
      { key: "website", href: links.website, icon: <FaGlobe />, label: t('projects.linkWebsite') },
      { key: "appStore", href: links.appStore, icon: <FaApple />, label: t('projects.linkAppStore') },
      { key: "playStore", href: links.playStore, icon: <FaGooglePlay />, label: t('projects.linkPlayStore') },
      { key: "github", href: links.github, icon: <FaGithub />, label: t('projects.linkSource') },
    ].filter((item) => item.href);

    if (items.length === 0) return null;

    return (
      <div className="project-links">
        {items.map((item) => (
          <a
            key={item.key}
            href={item.href}
            target="_blank"
            rel="noopener noreferrer"
            className="project-link"
          >
            {item.icon}
            <span>{item.label}</span>
          </a>
        ))}
      </div>
    );
  };

  return (
    <section id="projects" className="projects band-inv">
      <div className="container">
        {/* Featured spread */}
        {featured && (
          <div className="featured reveal">
            <article className="featured-spread" style={toneStyle(featured.category)}>
              <button
                className="featured-media"
                onClick={() => openProjectModal(featured)}
                aria-label={t('projects.viewDetails', { title: featured.title })}
              >
                <Cover id={featured.id} />
              </button>

              <div className="featured-body">
                <p className="featured-type">
                  <span className="featured-flag">{t('projects.featured')}</span>
                  {featured.type}
                  {architectures[featured.id] && (
                    <span className="card-arch-flag">{t('projects.architecture')}</span>
                  )}
                </p>
                <h3 className="featured-title">{featured.title}</h3>
                <p className="featured-period">{formatPeriod(featured, lang, t)}</p>

                <p className="featured-description">{featured.description}</p>

                {/* Two highlights and six chips, not everything: the row is as
                    tall as this column, and an exhaustive list here forced the
                    screenshot to sit in a frame half full of white. The rest is
                    a click away under "Full details". */}
                <ul className="featured-benefits">
                  {featured.benefits.slice(0, 2).map((benefit, index) => (
                    <li key={index}>{benefit}</li>
                  ))}
                </ul>

                <div className="chip-row">
                  {featured.technologies.slice(0, 6).map((tech) => (
                    <TechChip
                      key={tech}
                      tech={tech}
                      onSelect={toggleTech}
                      active={techFilters.includes(tech)}
                      t={t}
                    />
                  ))}
                  {featured.technologies.length > 6 && (
                    <span className="chip chip-more">
                      +{featured.technologies.length - 6}
                    </span>
                  )}
                </div>

                <div className="featured-footer">
                  {featured.links?.website && (
                    <a
                      href={featured.links.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-solid"
                    >
                      {t('projects.visitLive')}
                    </a>
                  )}
                  <button
                    className="btn btn-ghost"
                    onClick={() => openProjectModal(featured)}
                  >
                    {t('projects.fullDetails')}
                    <FaArrowRight />
                  </button>
                </div>
              </div>
            </article>
          </div>
        )}

        <header className="masthead reveal">
          <div className="masthead-rule">
            <span className="masthead-label">{t('projects.label')}</span>
            <span className="masthead-note">{t('projects.count', { count: projects.length })}</span>
          </div>
          <h2 className="masthead-title">{t('projects.title')}</h2>
        </header>

        {/* Filter panel */}
        <div className={`filters reveal ${expanded ? "is-open" : ""}`} id="projects-filter">
          {expanded && (
          <div className="filters-top">
            <div className="search-field">
              <FaSearch aria-hidden="true" />
              <input
                type="search"
                className="search-input"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('projects.searchPlaceholder')}
                aria-label={t('a11y.searchProjects')}
              />
              {query && (
                <button
                  type="button"
                  className="search-clear"
                  onClick={() => setQuery("")}
                  aria-label={t('a11y.clearSearch')}
                >
                  <FaTimes />
                </button>
              )}
            </div>

            <div className="sort-control">
              <span className="filters-label" id="sort-label">{t('projects.sort')}</span>
              <div className="sort-options" role="group" aria-labelledby="sort-label">
                {SORTS.map((option) => (
                  <button
                    key={option.key}
                    type="button"
                    className={`sort-btn ${sort === option.key ? "active" : ""}`}
                    onClick={() => setSort(option.key)}
                    aria-pressed={sort === option.key}
                  >
                    {t(option.labelKey)}
                  </button>
                ))}
              </div>
            </div>
          </div>
          )}

          <div className="filters-row">
            <span className="filters-label">{t('projects.type')}</span>
            <div className="filter-list">
              {categories.map((category) => {
                const count = categoryCounts[category.key];
                return (
                  <button
                    key={category.key}
                    className={`filter-btn ${categoryFilter === category.key ? "active" : ""}`}
                    style={toneStyle(category.key)}
                    onClick={() => setCategoryFilter(category.key)}
                    disabled={count === 0 && categoryFilter !== category.key}
                  >
                    {t(category.labelKey)}
                    <span className="filter-count">{count}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {expanded && (
          <div className="filters-row">
            <span className="filters-label">{t('projects.stack')}</span>
            <div className="stack-area">
              <div className="stack-selected">
                {techFilters.map((tech) => (
                  <span className="tech-pill" key={tech}>
                    <span className="tech-pill-label">{tech}</span>
                    <button
                      type="button"
                      className="tech-pill-clear"
                      onClick={() => toggleTech(tech)}
                      aria-label={t('a11y.stopFilteringByTech', { tech })}
                    >
                      <FaTimes />
                    </button>
                  </span>
                ))}

                <button
                  type="button"
                  className={`stack-toggle ${stackOpen ? "is-open" : ""}`}
                  onClick={() => setStackOpen((open) => !open)}
                  aria-expanded={stackOpen}
                >
                  {stackOpen ? <FaTimes /> : <FaPlus />}
                  {stackOpen
                    ? t('projects.stackClose')
                    : techFilters.length > 0
                    ? t('projects.stackAddAnother')
                    : t('projects.stackChoose')}
                </button>
              </div>

              {stackOpen && (
                <div className="stack-picker">
                  {ALL_TECHS.map(({ name, count }) => {
                    const active = techFilters.includes(name);
                    return (
                      <button
                        key={name}
                        type="button"
                        className={`stack-option ${active ? "is-active" : ""}`}
                        onClick={() => toggleTech(name)}
                        aria-pressed={active}
                      >
                        <span className="stack-option-check" aria-hidden="true">
                          {active && <FaCheck />}
                        </span>
                        <span className="stack-option-name">{name}</span>
                        <span className="stack-option-count">{count}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
          )}

          <div className="filters-foot">
            <span className="filters-count" aria-live="polite">
              {t('projects.resultCount', {
                count: filteredProjects.length,
                display: pad(filteredProjects.length),
              })}
            </span>
            {hasFilters && (
              <button type="button" className="filters-clear" onClick={clearFilters}>
                <FaTimes aria-hidden="true" />
                {t('projects.clearAll')}
              </button>
            )}
          </div>
        </div>

        {/* All projects */}
        {filteredProjects.length === 0 && (
          <div className="projects-empty">
            <p className="projects-empty-title">{t('projects.empty')}</p>
            <p className="projects-empty-hint">
              {techFilters.length > 1
                ? t('projects.emptyHintTech')
                : t('projects.emptyHintSearch')}
            </p>
            <button type="button" className="btn btn-ghost" onClick={clearFilters}>
              {t('projects.clearAllFilters')}
            </button>
          </div>
        )}

        <div className="projects-grid">
          {visibleProjects.map((project, index) => (
            <article
              key={project.id}
              className="project-card reveal"
              style={{ ...toneStyle(project.category), '--i': index % 6 }}
            >
              <button
                className="card-media"
                onClick={() => openProjectModal(project)}
                aria-label={t('projects.viewDetails', { title: project.title })}
              >
                <Cover id={project.id} />
              </button>

              <div className="card-body">
                <p className="card-type">
                  {t(`projects.kind.${project.category}`)}
                  {architectures[project.id] && (
                    <span className="card-arch-flag">{t('projects.architecture')}</span>
                  )}
                </p>
                <h3 className="card-title">{project.title}</h3>
                <p className="card-period">{formatPeriod(project, lang, t)}</p>

                <p className="card-description">{project.description}</p>

                <p className="card-stack">{project.technologies.slice(0, 3).join(' · ')}</p>

                <div className="chip-row card-chips">
                  {project.technologies.slice(0, 3).map((tech) => (
                    <TechChip
                      key={tech}
                      tech={tech}
                      onSelect={toggleTech}
                      active={techFilters.includes(tech)}
                      t={t}
                    />
                  ))}
                  {project.technologies.length > 3 && (
                    <span className="chip chip-more">
                      +{project.technologies.length - 3}
                    </span>
                  )}
                </div>

                <div className="card-footer">
                  {renderProjectLinks(project.links)}
                  <button
                    className="card-details"
                    onClick={() => openProjectModal(project)}
                  >
                    {t('projects.caseStudy')}
                    <FaArrowRight />
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>

        {(hiddenCount > 0 || showAll) && (
          <div className="projects-more">
            <button
              type="button"
              className="btn btn-ghost"
              onClick={() => setShowAll((open) => !open)}
              aria-expanded={expanded}
            >
              {expanded
                ? t('projects.showFewer')
                : t('projects.seeAll', {
                    count: hasFilters ? filteredProjects.length : projects.length,
                  })}
              {!expanded && <FaArrowRight />}
            </button>
          </div>
        )}

        {/* Project detail modal.
            Rendered through a portal: the enclosing .container establishes a
            stacking context, which would otherwise trap the overlay beneath
            the fixed site header */}
        {selectedProject &&
          createPortal(
            <div className="project-modal-overlay" onClick={closeProjectModal}>
              <div
                ref={modalRef}
                className="project-modal"
                style={toneStyle(selectedProject.category)}
                onClick={(e) => e.stopPropagation()}
                role="dialog"
                aria-modal="true"
                aria-label={selectedProject.title}
              >
                <div className="modal-topbar">
                  <button type="button" className="modal-back" onClick={closeProjectModal}>
                    <FaArrowLeft aria-hidden="true" />
                    {t('detail.back')}
                  </button>
                </div>
                <button
                  className="modal-close-btn"
                  onClick={closeProjectModal}
                  aria-label={t('a11y.close')}
                >
                  <FaTimes />
                </button>

                <div className={`modal-content ${activeTab === "arch" ? "is-arch" : ""}`}>
                  <div className="modal-image-section">
                    {selectedArchitecture && !compactView && (
                      <div className="media-tabs" aria-label={t('a11y.projectMedia')}>
                        <button
                          type="button"
                          className={`media-tab ${activeTab === "shots" ? "is-active" : ""}`}
                          aria-pressed={activeTab === "shots"}
                          onClick={() => setProjectTab("shots")}
                        >
                          {t('projects.screenshots')}
                        </button>
                        <button
                          type="button"
                          className={`media-tab ${activeTab === "arch" ? "is-active" : ""}`}
                          aria-pressed={activeTab === "arch"}
                          onClick={() => setProjectTab("arch")}
                        >
                          {t('projects.architecture')}
                        </button>
                      </div>
                    )}

                    {activeTab === "arch" ? (
                      <div className="arch-frame">
                        <Architecture architecture={selectedArchitecture} />
                      </div>
                    ) : (
                      <>
                        {/* The drawn cover leads, as in the design; the real
                            screenshots sit underneath as a strip and replace
                            it when one is chosen. -1 means the cover. */}
                        <div className="modal-stage">
                          {currentImageIndex < 0 || !selectedProject.images?.length ? (
                            <Cover id={selectedProject.id} />
                          ) : (
                            <ModalImage
                              src={selectedProject.images[currentImageIndex]}
                              alt={t('a11y.imageAlt', {
                                title: selectedProject.title,
                                index: currentImageIndex + 1,
                                total: selectedProject.images.length,
                              })}
                              title={selectedProject.title}
                            />
                          )}

                          {selectedProject.images?.length > 0 && (
                            <>
                              <button
                                className="modal-nav-btn prev"
                                onClick={() => navigateImage("prev")}
                                aria-label={t('a11y.prevImage')}
                              >
                                <FaChevronLeft />
                              </button>
                              <button
                                className="modal-nav-btn next"
                                onClick={() => navigateImage("next")}
                                aria-label={t('a11y.nextImage')}
                              >
                                <FaChevronRight />
                              </button>
                              {currentImageIndex >= 0 && (
                                <span className="modal-image-counter">
                                  {pad(currentImageIndex + 1)} / {pad(selectedProject.images.length)}
                                </span>
                              )}
                            </>
                          )}
                        </div>

                        {selectedProject.images?.length > 0 && (
                          <div className="modal-thumbnails">
                            {selectedProject.images.map((img, idx) => (
                              <button
                                key={img}
                                className={`modal-thumbnail ${currentImageIndex === idx ? "active" : ""}`}
                                onClick={() => setCurrentImageIndex(idx)}
                                aria-label={t('a11y.showImage', { index: idx + 1 })}
                              >
                                <img
                                  src={img}
                                  alt=""
                                  onError={(e) => {
                                    e.target.style.display = "none";
                                  }}
                                />
                              </button>
                            ))}
                          </div>
                        )}

                        {/* On phones the architecture follows the cover as
                            stacked lanes instead of hiding behind a tab. */}
                        {selectedArchitecture && compactView && (
                          <section className="modal-arch-inline" aria-label={t('projects.architecture')}>
                            <p className="media-label">{t('projects.architecture')}</p>
                            <Architecture architecture={selectedArchitecture} compact />
                          </section>
                        )}
                      </>
                    )}
                  </div>

                  <div className="modal-details-section">
                    <div className="modal-header">
                      <p className="modal-type">{selectedProject.type}</p>
                      <h2 className="modal-title">{selectedProject.title}</h2>
                      <p className="modal-period">{formatPeriod(selectedProject, lang, t)}</p>
                    </div>

                    <p className="modal-description">{selectedProject.description}</p>

                    {selectedProject.benefits?.length > 0 && (
                      <div className="modal-block">
                        <h4 className="modal-block-title">{t('projects.highlights')}</h4>
                        <ul className="modal-benefits">
                          {selectedProject.benefits.map((benefit, idx) => (
                            <li key={idx}>{benefit}</li>
                          ))}
                        </ul>
                      </div>
                    )}

                    <div className="modal-block">
                      <h4 className="modal-block-title">{t('projects.builtWith')}</h4>
                      <div className="chip-row">
                        {selectedProject.technologies.map((tech) => (
                          <TechChip
                            key={tech}
                            tech={tech}
                            onSelect={toggleTechFromModal}
                            active={techFilters.includes(tech)}
                            t={t}
                          />
                        ))}
                      </div>
                    </div>

                    {renderProjectLinks(selectedProject.links)}

                    <div className="modal-pager">
                      <button type="button" onClick={() => openProjectModal(neighbour(-1))}>
                        <FaArrowLeft aria-hidden="true" />
                        <span className="pager-name">{neighbour(-1)?.title}</span>
                        <span className="pager-generic">{t('detail.previous')}</span>
                      </button>
                      <button type="button" onClick={() => openProjectModal(neighbour(1))}>
                        <span className="pager-name">{neighbour(1)?.title}</span>
                        <span className="pager-generic">{t('detail.next')}</span>
                        <FaArrowRight aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>,
            document.body
          )}
      </div>
    </section>
  );
};

export default Projects;
