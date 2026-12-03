import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import type { RegionProposal } from "../api/types";
import { FindingForm } from "./FindingForm";

const initial = { status: "requiere_revision" as const, justification: "", evidence: "Texto del recuadro", confidence: 0.6, instructions: "" };

describe("FindingForm", () => {
  it("permite completar el hallazgo a mano y guardarlo sin usar la IA", async () => {
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(<FindingForm initial={initial} saveLabel="Guardar hallazgo" onSave={onSave} />);
    expect(screen.getByLabelText(/Texto de evidencia/)).toHaveValue("Texto del recuadro");
    await userEvent.selectOptions(screen.getByLabelText("Resultado"), "cumple");
    await userEvent.type(screen.getByLabelText(/Justificación/), "La cláusula quinta lo cubre.");
    await userEvent.click(screen.getByRole("button", { name: /Guardar hallazgo/ }));
    await waitFor(() => expect(onSave).toHaveBeenCalledTimes(1));
    expect(onSave.mock.calls[0][0]).toMatchObject({ status: "cumple", justification: "La cláusula quinta lo cubre.", evidence: "Texto del recuadro", instructions: "" });
  });

  it("no guarda sin justificación y lo dice", async () => {
    const onSave = vi.fn();
    render(<FindingForm initial={initial} saveLabel="Guardar hallazgo" onSave={onSave} />);
    await userEvent.click(screen.getByRole("button", { name: /Guardar hallazgo/ }));
    expect(await screen.findByRole("alert")).toHaveTextContent(/justificación/i);
    expect(onSave).not.toHaveBeenCalled();
  });

  it("la propuesta de la IA solo rellena el formulario: se puede editar antes de guardar", async () => {
    const proposal: RegionProposal = { status: "parcial", justification: "Cubre solo parte.", evidence_text: "texto de la IA", confidence: 0.8, has_text: true };
    const onSave = vi.fn().mockResolvedValue(undefined);
    render(
      <FindingForm initial={initial} saveLabel="Guardar hallazgo" onSave={onSave}>
        {(useProposal) => <button type="button" onClick={() => useProposal(proposal, "a fondo")}>Usar propuesta</button>}
      </FindingForm>,
    );
    await userEvent.click(screen.getByRole("button", { name: "Usar propuesta" }));
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByLabelText("Resultado")).toHaveValue("parcial");
    await userEvent.type(screen.getByLabelText(/Justificación/), " Ajustado a mano.");
    await userEvent.click(screen.getByRole("button", { name: /Guardar hallazgo/ }));
    await waitFor(() => expect(onSave).toHaveBeenCalled());
    expect(onSave.mock.calls[0][0]).toMatchObject({ status: "parcial", justification: "Cubre solo parte. Ajustado a mano.", instructions: "a fondo" });
  });

  it("en un hallazgo ya guardado el botón se activa solo al cambiar algo", async () => {
    render(<FindingForm initial={{ ...initial, justification: "Ya escrito" }} requireChange saveLabel="Guardar cambios" onSave={vi.fn()} />);
    const save = screen.getByRole("button", { name: /Guardar cambios/ });
    expect(save).toBeDisabled();
    await userEvent.type(screen.getByLabelText(/Justificación/), "!");
    expect(save).toBeEnabled();
  });
});
