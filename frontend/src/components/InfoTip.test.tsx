import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { InfoTip } from "./InfoTip";

describe("InfoTip", () => {
  it("la ayuda está oculta, se abre con el botón y se cierra con Escape", async () => {
    render(<InfoTip label="Ayuda de prueba">Texto de ayuda</InfoTip>);
    expect(screen.queryByText("Texto de ayuda")).not.toBeInTheDocument();
    const btn = screen.getByRole("button", { name: "Ayuda de prueba" });
    await userEvent.click(btn);
    expect(btn).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByRole("tooltip")).toHaveTextContent("Texto de ayuda");
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByText("Texto de ayuda")).not.toBeInTheDocument();
    expect(btn).toHaveAttribute("aria-expanded", "false");
  });
});
