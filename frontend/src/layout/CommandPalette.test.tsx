import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { renderPage } from "../test/render";
import { CommandPalette } from "./CommandPalette";

describe("CommandPalette", () => {
  it("filters commands and runs the active one with Enter", async () => {
    const onClose = vi.fn();
    const { router } = renderPage(<CommandPalette open onClose={onClose} />, { path: "/dashboard" });
    const input = await screen.findByRole("combobox");
    await userEvent.type(input, "privacy");
    expect(screen.getByRole("option", { name: /Settings: Privacy/ })).toHaveAttribute("aria-selected", "true");
    await userEvent.keyboard("{Enter}");
    expect(router.state.location.pathname).toBe("/settings/privacy");
    expect(onClose).toHaveBeenCalled();
  });

  it("moves through results with the arrow keys", async () => {
    renderPage(<CommandPalette open onClose={() => {}} />, { path: "/dashboard" });
    await screen.findByRole("combobox");
    const options = screen.getAllByRole("option");
    expect(options[0]).toHaveAttribute("aria-selected", "true");
    await userEvent.keyboard("{ArrowDown}");
    expect(screen.getAllByRole("option")[1]).toHaveAttribute("aria-selected", "true");
    await userEvent.keyboard("{ArrowUp}{ArrowUp}");
    expect(screen.getAllByRole("option").at(-1)).toHaveAttribute("aria-selected", "true");
  });
});
