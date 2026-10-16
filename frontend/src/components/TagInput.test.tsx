import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { useState } from "react";
import { describe, expect, it } from "vitest";
import { TagInput } from "./TagInput";

function Harness({ initial = [] as string[] }) {
  const [tags, setTags] = useState(initial);
  return (
    <>
      <label htmlFor="skills">Skills</label>
      <TagInput id="skills" value={tags} onChange={setTags} max={4} />
      <output>{tags.join("|")}</output>
    </>
  );
}

describe("TagInput", () => {
  it("adds tags on Enter and comma, ignoring duplicates", async () => {
    render(<Harness />);
    const input = screen.getByLabelText("Skills");
    await userEvent.type(input, "React{Enter}python,react,");
    expect(screen.getByRole("status")).toHaveTextContent("React|python");
  });

  it("splits pasted lists", async () => {
    render(<Harness />);
    await userEvent.click(screen.getByLabelText("Skills"));
    await userEvent.paste("Go, Rust, Zig");
    expect(screen.getByRole("status")).toHaveTextContent("Go|Rust|Zig");
  });

  it("removes with the button or Backspace and respects the maximum", async () => {
    render(<Harness initial={["A", "B", "C"]} />);
    await userEvent.click(screen.getByRole("button", { name: "Remove B" }));
    expect(screen.getByRole("status")).toHaveTextContent("A|C");
    const input = screen.getByLabelText("Skills");
    await userEvent.type(input, "{Backspace}");
    expect(screen.getByRole("status")).toHaveTextContent("A");
    await userEvent.type(input, "B{Enter}C{Enter}D{Enter}");
    expect(screen.getByRole("status")).toHaveTextContent("A|B|C|D");
    expect(input).toBeDisabled();
  });
});
