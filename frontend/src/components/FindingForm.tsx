import { Save, Trash2, X } from "lucide-react";
import { useId, useState, type FormEvent, type ReactNode } from "react";
import { STATUS_LABELS, type FindingStatus, type FindingValues, type RegionProposal } from "../api/types";
import { AiBadge } from "./AiBadge";
import { InfoTip } from "./InfoTip";

const CERTAINTY: [string, number][] = [
  ["Alta", 0.9],
  ["Media", 0.6],
  ["Baja", 0.3],
];
const certaintyOf = (c: number) => (c >= 0.75 ? 0.9 : c >= 0.5 ? 0.6 : 0.3);

interface Props {
  initial: FindingValues;
  saveLabel: string;
  saving?: boolean;
  /** Si es true el formulario solo se puede guardar tras cambiar algo (hallazgos ya guardados). */
  requireChange?: boolean;
  /** El texto actual lo generó la IA (se rotula con la insignia «IA» hasta que la persona lo cambie). */
  aiOrigin?: boolean;
  onSave: (values: FindingValues) => void | Promise<unknown>;
  onCancel?: () => void;
  onDelete?: () => void;
  /** Contenido opcional (el asistente de IA); recibe la función que carga la propuesta de la IA en el formulario. */
  children?: (useProposal: (p: RegionProposal, instructions: string) => void) => ReactNode;
}

/** Formulario manual del hallazgo: la persona completa o corrige estado, justificación y evidencia y guarda.
 *  La IA es opcional: su propuesta solo rellena los campos, que se revisan y se guardan con el mismo botón. */
export function FindingForm({ initial, saveLabel, saving = false, requireChange = false, aiOrigin = false, onSave, onCancel, onDelete, children }: Props) {
  const [v, setV] = useState<FindingValues>({ ...initial, confidence: certaintyOf(initial.confidence) });
  const [fromAi, setFromAi] = useState(false);
  const [error, setError] = useState("");
  const uid = useId();
  const dirty = v.status !== initial.status || v.justification !== initial.justification || v.evidence !== initial.evidence || v.confidence !== certaintyOf(initial.confidence);
  const set = (patch: Partial<FindingValues>) => setV((cur) => ({ ...cur, ...patch }));

  const useProposal = (p: RegionProposal, instructions: string) => {
    setV((cur) => ({
      status: p.status,
      justification: p.justification,
      evidence: p.evidence_text ?? cur.evidence,
      confidence: certaintyOf(p.confidence),
      instructions,
    }));
    setFromAi(true);
    setError("");
  };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!v.justification.trim()) return setError("Escribe una justificación: explica por qué este texto cumple o no el criterio.");
    setError("");
    await onSave({ ...v, justification: v.justification.trim(), evidence: v.evidence.trim() });
  };

  return (
    <form className="finding-form" onSubmit={submit}>
      <label className="field">
        Resultado
        <select value={v.status} onChange={(e) => set({ status: e.target.value as FindingStatus })}>
          {(Object.keys(STATUS_LABELS) as FindingStatus[]).map((s) => (
            <option key={s} value={s}>
              {STATUS_LABELS[s]}
            </option>
          ))}
        </select>
      </label>
      <div className="field">
        <span className="label-line">
          <label htmlFor={`${uid}-just`}>Justificación</label>
          {fromAi ? <AiBadge>Propuesta de la IA</AiBadge> : aiOrigin && v.justification === initial.justification && <AiBadge />}
          <InfoTip label="Ayuda sobre la justificación">Explica en tus palabras por qué el texto cumple o no el criterio. Es lo que verá quien revise el papel de trabajo.</InfoTip>
        </span>
        <textarea id={`${uid}-just`} rows={4} maxLength={4000} value={v.justification} onChange={(e) => set({ justification: e.target.value })} placeholder="Ej.: la cláusula quinta fija el plazo en diez días." />
      </div>
      <div className="field">
        <span className="label-line">
          <label htmlFor={`${uid}-evid`}>Texto de evidencia</label>
          <InfoTip label="Ayuda sobre la evidencia">Es el texto del contrato que respalda el resultado. Se llena solo con lo que hay dentro del recuadro y puedes editarlo.</InfoTip>
        </span>
        <textarea id={`${uid}-evid`} rows={4} maxLength={8000} value={v.evidence} onChange={(e) => set({ evidence: e.target.value })} placeholder="(sin texto en el recuadro)" />
      </div>
      <div className="field">
        <span className="label-line">
          <label htmlFor={`${uid}-cert`}>Nivel de certeza</label>
          <InfoTip label="Ayuda sobre la certeza">Qué tan seguro estás del resultado. Con certeza Baja conviene que otra persona lo revise.</InfoTip>
        </span>
        <select id={`${uid}-cert`} value={v.confidence} onChange={(e) => set({ confidence: Number(e.target.value) })}>
          {CERTAINTY.map(([name, value]) => (
            <option key={name} value={value}>
              {name}
            </option>
          ))}
        </select>
      </div>

      {children?.(useProposal)}

      {error && <p className="form-msg error" role="alert">{error}</p>}
      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={saving || (requireChange && !dirty && !fromAi)}>
          <Save size={16} /> {saving ? "Guardando…" : saveLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-secondary" onClick={onCancel}>
            <X size={16} /> Cancelar
          </button>
        )}
        {onDelete && (
          <button type="button" className="btn btn-danger" onClick={onDelete}>
            <Trash2 size={16} /> Eliminar
          </button>
        )}
      </div>
    </form>
  );
}
