import { FolderGit2, Moon, Search } from "lucide-react";
import { useId, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useExplore } from "../api/queries";
import { useSession } from "../auth/session";
import { usePreferences } from "../context/preferences";
import { useDebouncedValue } from "../lib/hooks";
import { Dialog } from "../components/Dialog";
import { NAV_ITEMS } from "./navigation";

interface Command {
  id: string;
  label: string;
  hint?: string;
  icon: React.ComponentType<{ size?: number }>;
  run: () => void;
}

const SETTINGS_TABS = [
  ["profile", "Settings: Profile"],
  ["resume", "Settings: Resume & skills"],
  ["appearance", "Settings: Appearance"],
  ["notifications", "Settings: Notifications"],
  ["privacy", "Settings: Privacy"],
  ["data", "Settings: Data & account"],
] as const;

/**
 * Ctrl/⌘ + K: jump to any page, setting or public project, or run a quick action (UX-15).
 * Mounted only while open, so every opening starts with an empty query.
 */
export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const navigate = useNavigate();
  const { isAdmin } = useSession();
  const { toggleTheme } = usePreferences();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listId = useId();
  const debounced = useDebouncedValue(query.trim(), 250);
  const projects = useExplore({ q: debounced || undefined, size: 5 });

  const commands = useMemo<Command[]>(() => {
    const go = (to: string) => () => {
      onClose();
      navigate(to);
    };
    const base: Command[] = [
      ...NAV_ITEMS.filter((i) => !i.adminOnly || isAdmin).map((i) => ({
        id: `nav:${i.to}`,
        label: i.label,
        hint: i.shortcut,
        icon: i.icon,
        run: go(i.to),
      })),
      ...SETTINGS_TABS.map(([tab, label]) => ({
        id: `settings:${tab}`,
        label,
        icon: NAV_ITEMS.find((i) => i.to === "/settings")!.icon,
        run: go(`/settings/${tab}`),
      })),
      {
        id: "action:theme",
        label: "Toggle dark mode",
        icon: Moon,
        run: () => {
          toggleTheme();
          onClose();
        },
      },
    ];
    const needle = query.trim().toLowerCase();
    const matching = needle ? base.filter((c) => c.label.toLowerCase().includes(needle)) : base;
    const projectCommands: Command[] =
      debounced && projects.data
        ? projects.data.content.map((p) => ({
            id: `project:${p.id}`,
            label: p.title,
            hint: "Project",
            icon: FolderGit2,
            run: go(`/projects/${p.id}`),
          }))
        : [];
    return [...matching, ...projectCommands];
  }, [query, debounced, projects.data, isAdmin, navigate, onClose, toggleTheme]);

  const safeActive = Math.min(active, Math.max(commands.length - 1, 0));

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setActive((a) => (a + 1) % Math.max(commands.length, 1));
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      setActive((a) => (a - 1 + commands.length) % Math.max(commands.length, 1));
    } else if (event.key === "Enter") {
      event.preventDefault();
      commands[safeActive]?.run();
    }
  };

  return (
    <Dialog open={open} onClose={onClose} title="Go to…" size="md" initialFocusRef={inputRef}>
      <div className="palette">
        <div className="search-bar palette-search">
          <Search aria-hidden="true" />
          <input
            ref={inputRef}
            role="combobox"
            aria-expanded="true"
            aria-controls={listId}
            aria-activedescendant={commands[safeActive] ? `${listId}-${safeActive}` : undefined}
            aria-label="Search pages, settings and projects"
            placeholder="Search pages, settings and projects…"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setActive(0);
            }}
            onKeyDown={onKeyDown}
          />
        </div>
        <ul id={listId} role="listbox" className="palette-list" aria-label="Results">
          {commands.length === 0 && <li className="palette-empty">No matches</li>}
          {commands.map((c, i) => {
            const Icon = c.icon;
            return (
              <li
                key={c.id}
                id={`${listId}-${i}`}
                role="option"
                aria-selected={i === safeActive}
                className={`palette-item${i === safeActive ? " is-active" : ""}`}
                onMouseEnter={() => setActive(i)}
                onClick={() => c.run()}
              >
                <Icon size={16} />
                <span>{c.label}</span>
                {c.hint && <kbd>{c.hint}</kbd>}
              </li>
            );
          })}
        </ul>
      </div>
    </Dialog>
  );
}
