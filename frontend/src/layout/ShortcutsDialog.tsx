import { Dialog } from "../components/Dialog";
import { NAV_ITEMS } from "./navigation";

const GLOBAL = [
  ["Ctrl / ⌘ + K", "Open the command palette"],
  ["?", "Show this list"],
  ["Esc", "Close dialogs and menus"],
] as const;

export function ShortcutsDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Dialog open={open} onClose={onClose} title="Keyboard shortcuts" size="sm">
      <dl className="shortcut-list">
        {GLOBAL.map(([keys, label]) => (
          <div key={keys}>
            <dt>
              <kbd>{keys}</kbd>
            </dt>
            <dd>{label}</dd>
          </div>
        ))}
        {NAV_ITEMS.filter((i) => i.shortcut).map((i) => (
          <div key={i.to}>
            <dt>
              {i.shortcut!.split(" ").map((k) => (
                <kbd key={k}>{k}</kbd>
              ))}
            </dt>
            <dd>{i.label}</dd>
          </div>
        ))}
      </dl>
    </Dialog>
  );
}
