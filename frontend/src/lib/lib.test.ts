import { describe, expect, it } from "vitest";
import { avatarColor, AVATAR_COLORS } from "./avatar";
import { validateResumeFile } from "./files";
import { formatBytes, formatDate, formatRelative, initials, percent, plural } from "./format";
import { addTags, splitTags } from "./tags";

describe("tags", () => {
  it("splits on commas and newlines and trims", () => {
    expect(splitTags(" React, Python\nGo ,, ")).toEqual(["React", "Python", "Go"]);
  });
  it("adds without case-insensitive duplicates, within limits", () => {
    expect(addTags(["React"], ["react", "Vue", "x".repeat(80)], 3, 10)).toEqual(["React", "Vue", "x".repeat(10)]);
    expect(addTags(["a", "b"], ["c", "d"], 3, 10)).toEqual(["a", "b", "c"]);
  });
});

describe("format", () => {
  it("formats dates defensively", () => {
    expect(formatDate(null)).toBe("");
    expect(formatDate("not a date")).toBe("");
    expect(formatDate("2026-10-16T10:00:00Z")).toMatch(/2026/);
  });
  it("formats relative times", () => {
    const now = Date.parse("2026-10-16T12:00:00Z");
    expect(formatRelative("2026-10-16T11:59:30Z", now)).toBe("just now");
    expect(formatRelative("2026-10-13T12:00:00Z", now)).toMatch(/3 days ago/);
  });
  it("formats numbers and names", () => {
    expect(formatBytes(512)).toBe("512 B");
    expect(formatBytes(2 * 1024 * 1024)).toBe("2.0 MB");
    expect(percent(0.876)).toBe("88%");
    expect(percent(1.7)).toBe("100%");
    expect(plural(1, "project")).toBe("1 project");
    expect(plural(3, "project")).toBe("3 projects");
    expect(initials("Ada King Lovelace")).toBe("AL");
    expect(initials("cher")).toBe("CH");
    expect(initials(null)).toBe("?");
  });
});

describe("avatar colours", () => {
  it("uses the chosen colour or a stable derived one", () => {
    expect(avatarColor("teal", "Ada")).toBe("teal");
    expect(avatarColor("hotpink", "Ada")).toBe(avatarColor(null, "Ada"));
    expect(AVATAR_COLORS).toContain(avatarColor(null, "Grace"));
  });
});

describe("resume file validation", () => {
  const file = (name: string, type: string, size: number) => new File([new Uint8Array(size)], name, { type });
  it("accepts PDFs even when the browser reports no MIME type", () => {
    expect(validateResumeFile(file("cv.pdf", "application/pdf", 100))).toBeNull();
    expect(validateResumeFile(file("cv.PDF", "", 100))).toBeNull();
  });
  it("rejects other files, empty files and big files", () => {
    expect(validateResumeFile(file("cv.docx", "application/msword", 100))).toMatch(/PDF/);
    expect(validateResumeFile(file("cv.pdf", "application/pdf", 0))).toMatch(/empty/);
    expect(validateResumeFile(file("cv.pdf", "application/pdf", 6 * 1024 * 1024))).toMatch(/too large/);
  });
});
