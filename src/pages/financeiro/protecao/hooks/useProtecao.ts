import { useMemo, useState } from "react";
import { useRegistros } from "@/hooks/useRegistros";
import { arredondar } from "@/lib/dinheiro";
import type { ImportantDocument, InsurancePolicy, WarrantyProduct } from "../types";
import { DOC_CATEGORY_ICONS, FREQ_TO_MONTHLY, INSURANCE_TYPE_ICONS, INSURANCE_TYPE_LABELS } from "../types";
import { getDocStatus, getInsuranceStatus, getWarrantyStatus } from "../status";

export function useProtecao() {
  const { itens: warranties } = useRegistros<WarrantyProduct>("garantia");
  const { itens: insurance } = useRegistros<InsurancePolicy>("seguro");
  const { itens: documents } = useRegistros<ImportantDocument>("documento");
  const [warrantyFilter, setWarrantyFilter] = useState("all");
  const [docFilter, setDocFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  const totalMonthlyInsurance = useMemo(() =>
    insurance.reduce((s, p) => s + arredondar(p.premiumAmount / (FREQ_TO_MONTHLY[p.premiumFrequency] || 1)), 0),
  [insurance]);

  const totalCoverage = useMemo(() =>
    insurance.reduce((s, p) => s + p.coverageAmount, 0),
  [insurance]);

  const missingInsurance = useMemo(() => {
    const existing = new Set(insurance.map(i => i.type));
    const recommended: InsurancePolicy["type"][] = ["vida", "saude", "residencial"];
    return recommended.filter(t => !existing.has(t));
  }, [insurance]);

  const filteredWarranties = useMemo(() => {
    let list = warranties;
    if (warrantyFilter !== "all") {
      if (warrantyFilter === "active") list = list.filter(w => getWarrantyStatus(w).status === "active");
      else if (warrantyFilter === "expiring") list = list.filter(w => getWarrantyStatus(w).status === "expiring");
      else if (warrantyFilter === "expired") list = list.filter(w => getWarrantyStatus(w).status === "expired");
      else list = list.filter(w => w.category === warrantyFilter);
    }
    if (searchTerm) list = list.filter(w => w.name.toLowerCase().includes(searchTerm.toLowerCase()));
    return list;
  }, [warranties, warrantyFilter, searchTerm]);

  const filteredDocs = useMemo(() => {
    let list = documents;
    if (docFilter !== "all") list = list.filter(d => d.category === docFilter);
    if (searchTerm) list = list.filter(d => d.name.toLowerCase().includes(searchTerm.toLowerCase()));
    return list;
  }, [documents, docFilter, searchTerm]);

  const expiringAlerts = useMemo(() => {
    const alerts: { type: string; name: string; daysLeft: number; icon: string }[] = [];
    warranties.forEach(w => {
      const st = getWarrantyStatus(w);
      if (st.status === "expiring") alerts.push({ type: "Garantia", name: w.name, daysLeft: st.daysLeft, icon: "🛡️" });
    });
    insurance.forEach(p => {
      const st = getInsuranceStatus(p);
      if (st.status === "expiring" || st.status === "attention") alerts.push({ type: "Seguro", name: `${INSURANCE_TYPE_LABELS[p.type]} - ${p.insurer}`, daysLeft: st.daysLeft, icon: INSURANCE_TYPE_ICONS[p.type] });
    });
    documents.forEach(d => {
      const st = getDocStatus(d);
      if (st && (st.status === "expiring" || st.status === "attention")) alerts.push({ type: "Documento", name: d.name, daysLeft: st.daysLeft, icon: DOC_CATEGORY_ICONS[d.category] });
    });
    return alerts.sort((a, b) => a.daysLeft - b.daysLeft);
  }, [warranties, insurance, documents]);

  return {
    warranties, insurance, documents,
    warrantyFilter, setWarrantyFilter, docFilter, setDocFilter, searchTerm, setSearchTerm,
    totalMonthlyInsurance, totalCoverage, missingInsurance,
    filteredWarranties, filteredDocs, expiringAlerts,
  };
}
