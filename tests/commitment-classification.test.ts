import assert from "node:assert/strict";
import test from "node:test";
import {
  filterCommitments,
  getSupplierOptions,
  isCommitmentCategory,
  normalizeSupplier,
  summarizeCommitments,
} from "../lib/commitment-classification.ts";
import type { DashboardCommitment } from "../lib/types.ts";

function commitment(
  id: string,
  overrides: Partial<DashboardCommitment> = {},
): DashboardCommitment {
  return {
    id,
    number: id,
    supplier: "Rede Terra",
    category: "hortifruti",
    issueDate: "2026-12-01",
    status: "ativa",
    totalCents: 10000,
    orderedCents: 6000,
    balanceCents: 4000,
    orderCount: 1,
    itemCount: 3,
    alertCount: 0,
    ...overrides,
  };
}

const commitments = [
  commitment("400179"),
  commitment("400187", {
    supplier: " REDE   TERRA ", category: "qr", totalCents: 20000,
    orderedCents: 25000, balanceCents: -5000, alertCount: 2,
  }),
  commitment("400188", {
    supplier: "Rede Terra Alimentos", category: "qr", totalCents: 30000,
    orderedCents: 10000, balanceCents: 20000, alertCount: 1,
  }),
  commitment("400190", {
    supplier: "Alfa", status: "encerrada", totalCents: 5000,
    orderedCents: 5000, balanceCents: 0,
  }),
  commitment("400200", {
    supplier: "Beta", category: "qr", status: "suspensa", totalCents: 8000,
    orderedCents: 1000, balanceCents: 7000,
  }),
];

const allFilters = {
  query: "",
  status: "todas",
  supplier: "",
  category: "todas",
} as const;

function ids(rows: DashboardCommitment[]) {
  return rows.map((row) => row.id);
}

test("accepts only the two supported commitment categories", () => {
  assert.equal(isCommitmentCategory("qr"), true);
  assert.equal(isCommitmentCategory("hortifruti"), true);
  for (const invalid of ["QR", "Hortifruti", "todas", "outros", "", null, undefined, 1, {}, ["qr"]]) {
    assert.equal(isCommitmentCategory(invalid), false);
  }
});

test("supplier normalization handles casing, whitespace and Unicode without merging distinct names", () => {
  assert.equal(normalizeSupplier("  REDE \t TERRA  "), "rede terra");
  assert.equal(normalizeSupplier(" Cafe\u0301\n Brasil "), "café brasil");
  assert.notEqual(normalizeSupplier("Rede Terra"), normalizeSupplier("Rede Terra Alimentos"));
  assert.notEqual(normalizeSupplier("Café Brasil"), normalizeSupplier("Cafe Brasil"));
});

test("supplier choices consolidate spelling variants and keep different businesses selectable", () => {
  const options = getSupplierOptions([
    commitment("z", { supplier: "Zeta" }),
    commitment("c1", { supplier: "  Café   Brasil " }),
    commitment("c2", { supplier: "CAFE\u0301 BRASIL", category: "qr" }),
    ...commitments,
  ]);
  assert.deepEqual(options.map((option) => option.value), [
    "alfa", "beta", "café brasil", "rede terra", "rede terra alimentos", "zeta",
  ]);
  for (const option of options) {
    assert.equal(normalizeSupplier(option.label), option.value);
    assert.equal(option.label, option.label.trim().replace(/\s+/g, " "));
  }
  assert.deepEqual(getSupplierOptions([]), []);
});

test("one supplier can have both categories and exact company filters exclude names containing it", () => {
  const supplier = normalizeSupplier("Rede Terra");
  assert.deepEqual(ids(filterCommitments(commitments, { ...allFilters, supplier })), ["400179", "400187"]);
  assert.deepEqual(ids(filterCommitments(commitments, { ...allFilters, supplier, category: "qr" })), ["400187"]);
  assert.deepEqual(ids(filterCommitments(commitments, { ...allFilters, supplier, category: "hortifruti" })), ["400179"]);
  assert.deepEqual(ids(filterCommitments(commitments, {
    ...allFilters, supplier: normalizeSupplier("Rede Terra Alimentos"),
  })), ["400188"]);
});

test("category selection includes the matching commitments across different companies", () => {
  assert.deepEqual(ids(filterCommitments(commitments, { ...allFilters, category: "qr" })), ["400187", "400188", "400200"]);
  assert.deepEqual(ids(filterCommitments(commitments, { ...allFilters, category: "hortifruti" })), ["400179", "400190"]);
  assert.deepEqual(ids(filterCommitments(commitments, allFilters)), ids(commitments));
});

test("query, status, supplier and category combine instead of replacing each other", () => {
  assert.deepEqual(ids(filterCommitments(commitments, {
    query: " 40018 ", status: "alerta", supplier: "rede terra", category: "qr",
  })), ["400187"]);
  assert.deepEqual(ids(filterCommitments(commitments, { ...allFilters, query: " aLFa " })), ["400190"]);
  assert.deepEqual(ids(filterCommitments(commitments, { ...allFilters, status: "ativa" })), ["400179", "400187", "400188"]);
  assert.deepEqual(ids(filterCommitments(commitments, { ...allFilters, status: "encerrada" })), ["400190"]);
  assert.deepEqual(ids(filterCommitments(commitments, { ...allFilters, status: "alerta" })), ["400187", "400188"]);
  assert.deepEqual(filterCommitments(commitments, {
    ...allFilters, status: "encerrada", supplier: "rede terra", category: "qr",
  }), []);
  assert.deepEqual(filterCommitments([], allFilters), []);
});

test("financial summaries use only matching commitments and retain negative balances", () => {
  const supplierRows = filterCommitments(commitments, { ...allFilters, supplier: "rede terra" });
  assert.deepEqual(summarizeCommitments(supplierRows), {
    totalCents: 30000, orderedCents: 31000, balanceCents: -1000,
    activeCount: 2, alertCount: 2,
  });
  assert.deepEqual(summarizeCommitments(commitments), {
    totalCents: 73000, orderedCents: 47000, balanceCents: 26000,
    activeCount: 3, alertCount: 3,
  });
  assert.deepEqual(summarizeCommitments([]), {
    totalCents: 0, orderedCents: 0, balanceCents: 0, activeCount: 0, alertCount: 0,
  });
});

test("filtering and generating options leave stored supplier names and commitment amounts unchanged", () => {
  const snapshot = structuredClone(commitments);
  getSupplierOptions(commitments);
  summarizeCommitments(filterCommitments(commitments, { ...allFilters, category: "qr" }));
  assert.deepEqual(commitments, snapshot);
});
