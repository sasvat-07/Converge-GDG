import { X } from "lucide-react";
import { useState, type ClipboardEvent, type KeyboardEvent } from "react";
import { addTags, splitTags } from "../lib/tags";

interface TagInputProps {
  id: string;
  value: string[];
  onChange: (tags: string[]) => void;
  placeholder?: string;
  max?: number;
  maxLength?: number;
  describedBy?: string;
  invalid?: boolean;
  suggestions?: string[];
}

export function TagInput({
  id,
  value,
  onChange,
  placeholder = "Type and press Enter",
  max = 30,
  maxLength = 60,
  describedBy,
  invalid,
  suggestions,
}: TagInputProps) {
  const [draft, setDraft] = useState("");
  const listId = suggestions?.length ? `${id}-suggestions` : undefined;

  const commit = (text: string) => {
    const tags = splitTags(text);
    if (tags.length) onChange(addTags(value, tags, max, maxLength));
    setDraft("");
  };

  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
    if ((event.key === "Enter" || event.key === ",") && draft.trim()) {
      event.preventDefault();
      commit(draft);
    } else if (event.key === "Backspace" && !draft && value.length) {
      onChange(value.slice(0, -1));
    }
  };

  const onPaste = (event: ClipboardEvent<HTMLInputElement>) => {
    const text = event.clipboardData.getData("text");
    if (/[,\n]/.test(text)) {
      event.preventDefault();
      commit(draft + text);
    }
  };

  return (
    <div className={`tag-input-container${invalid ? " is-invalid" : ""}`}>
      {value.map((tag, index) => (
        <span key={`${tag}-${index}`} className="tag">
          {tag}
          <button type="button" onClick={() => onChange(value.filter((_, i) => i !== index))} aria-label={`Remove ${tag}`}>
            <X size={12} />
          </button>
        </span>
      ))}
      <input
        id={id}
        value={draft}
        onChange={(e) => setDraft(e.target.value)}
        onKeyDown={onKeyDown}
        onPaste={onPaste}
        onBlur={() => draft.trim() && commit(draft)}
        placeholder={value.length ? "" : placeholder}
        aria-describedby={describedBy}
        aria-invalid={invalid || undefined}
        list={listId}
        disabled={value.length >= max}
      />
      {listId && (
        <datalist id={listId}>
          {suggestions!.map((s) => (
            <option key={s} value={s} />
          ))}
        </datalist>
      )}
    </div>
  );
}
