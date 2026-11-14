import { differenceInDays, differenceInMonths, parseISO, addMonths, addDays } from "date-fns";
import { toast } from "@/hooks/use-toast";
import type { ImportantDocument, InsurancePolicy, WarrantyProduct } from "./types";

export function getWarrantyEnd(w: WarrantyProduct) {
  const purchase = parseISO(w.purchaseDate);
  const legal = addDays(purchase, w.legalWarrantyDays);
  const manufacturer = addMonths(purchase, w.manufacturerWarrantyMonths);
  const extended = w.extendedWarrantyMonths > 0 ? addMonths(manufacturer, w.extendedWarrantyMonths) : manufacturer;
  const dates = [legal, manufacturer];
  if (w.extendedWarrantyMonths > 0) dates.push(extended);
  return dates.reduce((a, b) => (a > b ? a : b), legal);
}

export function getWarrantyStatus(w: WarrantyProduct) {
  const end = getWarrantyEnd(w);
  const daysLeft = differenceInDays(end, new Date());
  if (daysLeft < 0) return { status: "expired" as const, daysLeft, label: "Expirada", color: "text-destructive" };
  if (daysLeft <= 30) return { status: "expiring" as const, daysLeft, label: `Vence em ${daysLeft}d`, color: "text-warning" };
  const monthsLeft = differenceInMonths(end, new Date());
  return { status: "active" as const, daysLeft, label: `${monthsLeft} meses restantes`, color: "text-primary" };
}

export function getInsuranceStatus(p: InsurancePolicy) {
  const end = parseISO(p.endDate);
  const daysLeft = differenceInDays(end, new Date());
  if (daysLeft < 0) return { status: "expired" as const, daysLeft, label: "Vencido" };
  if (daysLeft <= 30) return { status: "expiring" as const, daysLeft, label: `Vence em ${daysLeft}d` };
  if (daysLeft <= 90) return { status: "attention" as const, daysLeft, label: `Vence em ${daysLeft}d` };
  return { status: "active" as const, daysLeft, label: "Ativo" };
}

export function getDocStatus(d: ImportantDocument) {
  if (!d.expiryDate) return null;
  const end = parseISO(d.expiryDate);
  const daysLeft = differenceInDays(end, new Date());
  if (daysLeft < 0) return { status: "expired" as const, daysLeft, label: "Vencido" };
  if (daysLeft <= 30) return { status: "expiring" as const, daysLeft, label: `Vence em ${daysLeft}d` };
  if (daysLeft <= 90) return { status: "attention" as const, daysLeft, label: `Vence em ${daysLeft}d` };
  return { status: "active" as const, daysLeft, label: `Válido — ${daysLeft}d` };
}

export const falhouAoSalvar = (e: Error) =>
  toast({ title: "Não foi possível salvar", description: e.message, variant: "destructive" });
