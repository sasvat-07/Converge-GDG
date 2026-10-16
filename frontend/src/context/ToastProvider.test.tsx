import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { useToast } from "./toast";
import { ToastProvider } from "./ToastProvider";

function Trigger() {
  const { addToast } = useToast();
  return (
    <>
      <button onClick={() => addToast("Saved", "success")}>ok</button>
      <button onClick={() => addToast("It broke", "error")}>fail</button>
    </>
  );
}

describe("ToastProvider", () => {
  it("announces errors assertively and confirmations politely", async () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    await userEvent.click(screen.getByText("ok"));
    await userEvent.click(screen.getByText("fail"));
    expect(screen.getByRole("status")).toHaveTextContent("Saved");
    expect(screen.getByRole("alert")).toHaveTextContent("It broke");
    await userEvent.click(screen.getAllByRole("button", { name: "Dismiss notification" })[0]);
    expect(screen.queryByText("It broke")).not.toBeInTheDocument();
  });

  it("expires toasts but keeps errors longer", () => {
    vi.useFakeTimers();
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    act(() => {
      screen.getByText("ok").click();
      screen.getByText("fail").click();
    });
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.queryByText("Saved")).not.toBeInTheDocument();
    expect(screen.getByText("It broke")).toBeInTheDocument();
    act(() => vi.advanceTimersByTime(5000));
    expect(screen.queryByText("It broke")).not.toBeInTheDocument();
    vi.useRealTimers();
  });
});
