"use client";

import { useState } from "react";
import { apiFetch } from "../lib/client-api";
import { COMMITMENT_CATEGORY_LABELS } from "../lib/commitment-classification";
import type { CommitmentCategory, CommitmentDetail } from "../lib/types";
import { Modal } from "./modal";

export function CommitmentCategoryModal({ commitment, onClose, onSaved }: {
  commitment: CommitmentDetail;
  onClose: () => void;
  onSaved: (category: CommitmentCategory) => void;
}) {
  const [category, setCategory] = useState(commitment.category);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    try {
      const response = await apiFetch(`/api/commitments/${commitment.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ category }),
      });
      const body = await response.json() as { error?: string };
      if (!response.ok) throw new Error(body.error || "Não foi possível salvar a classe.");
      onSaved(category);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Não foi possível salvar a classe.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Modal open title={`Alterar classe da NE ${commitment.number}`} size="medium"
      subtitle="Escolha como este empenho deve aparecer nos filtros da Visão geral."
      onClose={() => { if (!saving) onClose(); }}>
      <form onSubmit={handleSubmit}>
        <div className="modal-body">
          {error && <div className="form-error" role="alert">{error}</div>}
          <label className="field">
            <span>Tipo de empenho</span>
            <select required value={category} disabled={saving}
              onChange={(event) => setCategory(event.target.value as CommitmentCategory)}>
              <option value="qr">{COMMITMENT_CATEGORY_LABELS.qr}</option>
              <option value="hortifruti">{COMMITMENT_CATEGORY_LABELS.hortifruti}</option>
            </select>
          </label>
        </div>
        <footer className="modal-footer">
          <button type="button" className="button button-secondary" disabled={saving} onClick={onClose}>Cancelar</button>
          <button type="submit" className="button button-primary" disabled={saving || category === commitment.category}>
            {saving ? "Salvando…" : "Salvar classe"}
          </button>
        </footer>
      </form>
    </Modal>
  );
}
