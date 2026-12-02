import type { CommitmentCategory, DashboardCommitment, DashboardData } from "./types.ts";

export const COMMITMENT_CATEGORY_LABELS: Record<CommitmentCategory, string> = {
  qr: "Empenhos de QR",
  hortifruti: "Empenhos de Hortifruti",
};

export function isCommitmentCategory(value: unknown): value is CommitmentCategory {
  return value === "qr" || value === "hortifruti";
}

function supplierLabel(value: string): string {
  return value.normalize("NFC").trim().replace(/\s+/g, " ");
}

export function normalizeSupplier(value: string): string {
  return supplierLabel(value).toLocaleLowerCase("pt-BR");
}

export function getSupplierOptions(commitments: DashboardCommitment[]) {
  const suppliers = new Map<string, string>();
  for (const commitment of commitments) {
    const value = normalizeSupplier(commitment.supplier);
    if (value && !suppliers.has(value)) suppliers.set(value, supplierLabel(commitment.supplier));
  }
  return Array.from(suppliers, ([value, label]) => ({ value, label }))
    .sort((a, b) => a.label.localeCompare(b.label, "pt-BR"));
}

type CommitmentFilters = {
  query: string;
  status: "todas" | "ativa" | "encerrada" | "alerta";
  supplier: string;
  category: "todas" | CommitmentCategory;
};

export function filterCommitments(commitments: DashboardCommitment[], filters: CommitmentFilters) {
  const query = normalizeSupplier(filters.query);
  const supplier = normalizeSupplier(filters.supplier);
  return commitments.filter((commitment) => {
    const matchesSearch = !query || normalizeSupplier(commitment.number).includes(query)
      || normalizeSupplier(commitment.supplier).includes(query);
    const matchesStatus = filters.status === "todas"
      || commitment.status === filters.status
      || (filters.status === "alerta" && commitment.alertCount > 0);
    return matchesSearch && matchesStatus
      && (!supplier || normalizeSupplier(commitment.supplier) === supplier)
      && (filters.category === "todas" || commitment.category === filters.category);
  });
}

export function summarizeCommitments(commitments: DashboardCommitment[]): DashboardData["summary"] {
  return commitments.reduce((summary, commitment) => ({
    totalCents: summary.totalCents + commitment.totalCents,
    orderedCents: summary.orderedCents + commitment.orderedCents,
    balanceCents: summary.balanceCents + commitment.balanceCents,
    activeCount: summary.activeCount + (commitment.status === "ativa" ? 1 : 0),
    alertCount: summary.alertCount + commitment.alertCount,
  }), { totalCents: 0, orderedCents: 0, balanceCents: 0, activeCount: 0, alertCount: 0 });
}
