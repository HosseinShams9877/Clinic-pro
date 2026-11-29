import { act, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import type { ShareRecord } from "@/modules/panels/types/records";
import { AccountingLedger } from "./AccountingLedger";

vi.mock("@/components/panel/PanelDialog", () => ({
  PanelDialog: ({ title, children }: { title: string; children: React.ReactNode }) =>
    <div role="dialog" aria-label={title}>{children}</div>,
}));

const share: ShareRecord = {
  id: "share", doctor: "پزشک آزمایشی", total: 10_000, paid: 0, mode: "total",
  date: "2026-11-01", cases: [], payments: [],
};

function openPayment(submit: () => Promise<{ code?: string }>) {
  render(<AccountingLedger shares={[share]} search="" history={false} submit={submit} />);
  fireEvent.click(screen.getByRole("button", { name: "گردش حساب" }));
  fireEvent.click(screen.getByRole("button", { name: "ثبت پرداخت" }));
  const dialog = within(screen.getByRole("dialog"));
  const amount = dialog.getByRole("textbox", { name: "مبلغ (تومان)" });
  fireEvent.change(amount, { target: { value: "1000" } });
  return { amount, button: dialog.getByRole("button", { name: "تأیید پرداخت" }) };
}

describe("ledger payment dialog", () => {
  it("closes after one confirmed save and reports success in the ledger", async () => {
    let finish!: (value: { code?: string }) => void;
    const submit = vi.fn(() => new Promise<{ code?: string }>((resolve) => { finish = resolve; }));
    const { button } = openPayment(submit);
    fireEvent.click(button);
    expect(submit).toHaveBeenCalledTimes(1);
    expect(button).toBeDisabled();
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    await act(async () => finish({}));
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(screen.getByRole("status")).toHaveTextContent("اطلاعات پرداخت ثبت شد.");
  });

  it("keeps the dialog and draft available if the save fails", async () => {
    const submit = vi.fn().mockRejectedValueOnce(new Error("پرداخت ثبت نشد.")).mockResolvedValueOnce({});
    const { amount, button } = openPayment(submit);
    fireEvent.click(button);
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("پرداخت ثبت نشد."));
    expect(screen.getByRole("dialog")).toBeInTheDocument();
    expect(amount).toHaveValue("۱٬۰۰۰");
    fireEvent.click(button);
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(submit).toHaveBeenCalledTimes(2);
  });
});
