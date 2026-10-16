import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { profile } from "../test/fixtures";
import { renderPage } from "../test/render";
import { ParseStatusBanner } from "./ParseStatus";

describe("ParseStatusBanner", () => {
  it("explains failures with the server's reason and a retry", async () => {
    renderPage(<ParseStatusBanner profile={profile({ parseStatus: "FAILED", parseError: "No text in this PDF." })} />);
    expect(await screen.findByText(/No text in this PDF\./)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Try again/ })).toBeInTheDocument();
  });

  it("prompts for an upload when there is no resume", async () => {
    renderPage(<ParseStatusBanner profile={profile({ parseStatus: "NONE", resumeFile: null })} />);
    expect(await screen.findByRole("link", { name: "Upload resume" })).toHaveAttribute("href", "/settings/resume");
  });

  it("shows progress while parsing", async () => {
    renderPage(<ParseStatusBanner profile={profile({ parseStatus: "PENDING" })} />);
    expect(await screen.findByText(/Reading your resume/)).toBeInTheDocument();
  });
});
