import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { renderPage } from "../../test/render";
import { TeamBuilder } from "./TeamBuilder";

describe("TeamBuilder", () => {
  it("re-ranks the sample students when the kind and skills change, and recolours the field", async () => {
    const user = userEvent.setup();
    renderPage(<TeamBuilder />, { signedIn: false });

    const section = await screen.findByRole("region", { name: /pick a kind/i });
    expect(section).toHaveAttribute("data-chapter", "research");
    const list = () => within(screen.getByRole("list", { name: /sample students/i })).getAllByRole("listitem");
    expect(list()).toHaveLength(4);

    await user.click(screen.getByRole("radio", { name: /open source/i }));
    expect(section).toHaveAttribute("data-chapter", "open_source");
    expect(screen.getByRole("checkbox", { name: "Docker" })).toBeChecked();

    // Keyboard: toggle a skill with Space.
    screen.getByRole("checkbox", { name: "Flutter" }).focus();
    await user.keyboard(" ");
    expect(screen.getByRole("checkbox", { name: "Flutter" })).toBeChecked();
    expect(within(list()[0]).getByText(/Farhan Ali|Rohan Das/)).toBeInTheDocument();
  });

  it("limits the choice to five skills", async () => {
    const user = userEvent.setup();
    renderPage(<TeamBuilder />, { signedIn: false });
    await user.click(await screen.findByRole("checkbox", { name: "React" }));
    await user.click(screen.getByRole("checkbox", { name: "Docker" }));
    expect(screen.getByRole("checkbox", { name: "Figma" })).toBeDisabled();
  });
});
