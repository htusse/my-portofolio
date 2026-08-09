import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  FaSearch,
  FaArrowRight,
  FaRegFolderOpen,
  FaBolt,
  FaLayerGroup,
  FaEnvelope,
  FaGithub,
  FaLinkedin,
  FaArrowDown,
  FaRegCopy,
  FaCircleNotch,
} from "react-icons/fa";
import { projects, projectMatchesTech } from "../data/projects";
import { architectureFor } from "../data/architectures";
import { workflows } from "../data/workflows";
import { skillCategories } from "../data/skills";
import { useSite, scrollToSection } from "../SiteContext";
import { useTheme } from "../ThemeContext";
import "./CommandPalette.css";

const isMac = () =>
  typeof navigator !== "undefined" && /Mac|iPhone|iPad/.test(navigator.platform || "");

// Subsequence match: "rnat" finds "React Native". Cheap, no dependency, and it
// behaves the way people expect an editor's quick-open to behave.
const fuzzyScore = (haystack, needle) => {
  if (!needle) return 0;
  const h = haystack.toLowerCase();
  const n = needle.toLowerCase();

  const direct = h.indexOf(n);
  if (direct !== -1) return 1000 - direct;

  let score = 0;
  let hi = 0;
  let streak = 0;
  for (let ni = 0; ni < n.length; ni += 1) {
    const found = h.indexOf(n[ni], hi);
    if (found === -1) return -1;
    streak = found === hi ? streak + 1 : 0;
    score += 10 + streak * 5 - Math.min(found - hi, 10);
    hi = found + 1;
  }
  return score;
};

const CommandPalette = ({ open, onClose }) => {
  const { openProject, filterByTech, clearFilters } = useSite();
  const { setTheme, themes } = useTheme();
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [copied, setCopied] = useState(false);
  const inputRef = useRef(null);
  const listRef = useRef(null);

  const copyEmail = useCallback(async () => {
    try {
      await navigator.clipboard.writeText("hervetusse@gmail.com");
      setCopied(true);
      setTimeout(() => setCopied(false), 1600);
    } catch {
      window.location.href = "mailto:hervetusse@gmail.com";
    }
  }, []);

  // Every addressable thing on the site, flattened into one list.
  const commands = useMemo(() => {
    const go = (id) => () => scrollToSection(id);

    const sections = [
      { id: "go-home", group: "Go to", label: "Home", icon: <FaArrowRight />, run: go("home") },
      { id: "go-work", group: "Go to", label: "Work", icon: <FaArrowRight />, run: go("projects") },
      {
        id: "go-workflows",
        group: "Go to",
        label: "Automation",
        icon: <FaArrowRight />,
        run: go("workflows"),
      },
      { id: "go-skills", group: "Go to", label: "Skills", icon: <FaArrowRight />, run: go("skills") },
      { id: "go-contact", group: "Go to", label: "Contact", icon: <FaArrowRight />, run: go("contact") },
    ];

    const projectItems = projects.map((project) => ({
      id: `project-${project.title}`,
      group: "Projects",
      label: project.title,
      hint: project.type,
      keywords: project.technologies.join(" "),
      icon: <FaRegFolderOpen />,
      run: () => openProject(project),
    }));

    const architectureCommands = projects
      .filter((project) => architectureFor(project.id))
      .map((project) => ({
        id: `architecture-${project.id}`,
        group: "Projects",
        label: `Architecture — ${project.title}`,
        hint: "System diagram",
        icon: <FaArrowRight />,
        run: () => openProject(project, "arch"),
      }));

    const workflowItems = workflows.map((workflow) => ({
      id: `workflow-${workflow.id}`,
      group: "Automation",
      label: workflow.name,
      hint: workflow.cadence,
      keywords: workflow.stack.join(" "),
      icon: <FaBolt />,
      run: go("workflows"),
    }));

    // De-duplicated stack names, each one a filter.
    const seen = new Set();
    const techItems = [];
    [
      ...projects.flatMap((p) => p.technologies),
      ...skillCategories.flatMap((c) => c.skills.map((s) => s.name)),
    ].forEach((tech) => {
      const key = tech.toLowerCase();
      if (seen.has(key)) return;
      seen.add(key);
      const count = projects.filter((p) => projectMatchesTech(p, tech)).length;
      if (count === 0) return;
      techItems.push({
        id: `tech-${key}`,
        group: "Filter by tech",
        label: tech,
        hint: `${count} project${count === 1 ? "" : "s"}`,
        icon: <FaLayerGroup />,
        run: () => filterByTech(tech),
      });
    });

    const actions = [
      {
        id: "action-cv",
        group: "Actions",
        label: "Download CV",
        icon: <FaArrowDown />,
        run: () => {
          const a = document.createElement("a");
          a.href = "/Herve_Tusse_Resume.pdf";
          a.download = "";
          a.click();
        },
      },
      {
        id: "action-copy",
        group: "Actions",
        label: "Copy email address",
        hint: "hervetusse@gmail.com",
        icon: <FaRegCopy />,
        run: copyEmail,
        keepOpen: true,
      },
      {
        id: "action-email",
        group: "Actions",
        label: "Send an email",
        icon: <FaEnvelope />,
        run: () => {
          window.location.href = "mailto:hervetusse@gmail.com";
        },
      },
      {
        id: "action-linkedin",
        group: "Actions",
        label: "Open LinkedIn",
        icon: <FaLinkedin />,
        run: () =>
          window.open(
            "https://www.linkedin.com/in/herve-tusse-8a2479177/",
            "_blank",
            "noopener"
          ),
      },
      {
        id: "action-github",
        group: "Actions",
        label: "Open GitHub",
        icon: <FaGithub />,
        run: () => window.open("https://github.com/htusse", "_blank", "noopener"),
      },
      {
        id: "action-clear",
        group: "Actions",
        label: "Clear project filters",
        icon: <FaLayerGroup />,
        run: clearFilters,
      },
    ];

    // One command per visual mode. Grouped under "Appearance" so they only
    // surface on a query and never crowd the resting shortlist.
    const themeItems = themes.map((theme) => ({
      id: `theme-${theme.id}`,
      group: "Appearance",
      label: `Theme: ${theme.label}`,
      hint: theme.hint,
      keywords: `theme appearance colour color mode ${theme.id}`,
      icon: <FaCircleNotch />,
      run: () => setTheme(theme.id),
    }));

    return [
      ...sections,
      ...projectItems,
      ...architectureCommands,
      ...workflowItems,
      ...techItems,
      ...themeItems,
      ...actions,
    ];
  }, [openProject, filterByTech, clearFilters, copyEmail, setTheme, themes]);

  const results = useMemo(() => {
    if (!query.trim()) {
      // Resting state: a useful shortlist rather than all 90-odd commands.
      return commands.filter(
        (c) => c.group === "Go to" || c.group === "Actions"
      );
    }

    const scored = commands
      .map((command) => {
        const haystack = `${command.label} ${command.hint || ""} ${command.keywords || ""}`;
        const score = Math.max(
          fuzzyScore(command.label, query) * 2,
          fuzzyScore(haystack, query)
        );
        return { command, score };
      })
      .filter((entry) => entry.score > 0);

    // Subsequence matching is generous — the letters of "secret" appear in
    // order inside plenty of unrelated titles. When the query is a real
    // substring of something, only show those; fall back to fuzzy otherwise.
    const direct = scored.filter((entry) => entry.score >= 1000);
    const pool = direct.length > 0 ? direct : scored;

    return pool
      .sort((a, b) => b.score - a.score)
      .slice(0, 24)
      .map((entry) => entry.command);
  }, [commands, query]);

  // Results are rendered under group headings, but arrow keys move through the
  // flat list, so the two orders have to agree.
  const groups = useMemo(() => {
    const order = [];
    const byGroup = new Map();
    results.forEach((command, index) => {
      if (!byGroup.has(command.group)) {
        byGroup.set(command.group, []);
        order.push(command.group);
      }
      byGroup.get(command.group).push({ command, index });
    });
    return order.map((name) => ({ name, items: byGroup.get(name) }));
  }, [results]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActiveIndex(0);
      // Wait for the element to exist before focusing it.
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  useEffect(() => {
    listRef.current
      ?.querySelector('[data-active="true"]')
      ?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, results]);

  const runCommand = useCallback(
    (command) => {
      if (!command) return;
      command.run();
      if (!command.keepOpen) onClose();
    },
    [onClose]
  );

  const handleKeyDown = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((i) => (results.length ? (i + 1) % results.length : 0));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((i) => (results.length ? (i - 1 + results.length) % results.length : 0));
    } else if (e.key === "Enter") {
      e.preventDefault();
      runCommand(results[activeIndex]);
    } else if (e.key === "Escape") {
      e.preventDefault();
      onClose();
    }
  };

  if (!open) return null;

  return createPortal(
    <div className="palette-overlay" onMouseDown={onClose}>
      <div
        className="palette"
        role="dialog"
        aria-modal="true"
        aria-label="Search and commands"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="palette-input-row">
          <FaSearch className="palette-input-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            className="palette-input"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Search projects, workflows, technologies…"
            aria-label="Search projects, workflows, technologies"
            autoComplete="off"
            spellCheck="false"
          />
          <kbd className="palette-esc">Esc</kbd>
        </div>

        <div className="palette-results" ref={listRef}>
          {results.length === 0 && (
            <p className="palette-empty">
              Nothing matches &ldquo;{query}&rdquo;. Try a technology, a client name, or
              &ldquo;automation&rdquo;.
            </p>
          )}

          {groups.map((group) => (
            <div className="palette-group" key={group.name}>
              <p className="palette-group-name">{group.name}</p>
              {group.items.map(({ command, index }) => (
                <button
                  key={command.id}
                  type="button"
                  className="palette-item"
                  data-active={index === activeIndex}
                  onMouseMove={() => setActiveIndex(index)}
                  onClick={() => runCommand(command)}
                >
                  <span className="palette-item-icon" aria-hidden="true">
                    {command.icon}
                  </span>
                  <span className="palette-item-label">{command.label}</span>
                  {command.hint && <span className="palette-item-hint">{command.hint}</span>}
                </button>
              ))}
            </div>
          ))}
        </div>

        <div className="palette-footer">
          <span className="palette-legend">
            <kbd>↑</kbd>
            <kbd>↓</kbd> navigate
          </span>
          <span className="palette-legend">
            <kbd>↵</kbd> select
          </span>
          <span className="palette-legend">
            <kbd>{isMac() ? "⌘" : "Ctrl"}</kbd>
            <kbd>K</kbd> toggle
          </span>
          {copied && <span className="palette-copied">Email copied</span>}
        </div>
      </div>
    </div>,
    document.body
  );
};

export default CommandPalette;
