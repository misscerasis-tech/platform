import type { Customer, OrderRecord, WorkspaceData } from "./types";

export interface CustomerMetrics {
  paidOrders: OrderRecord[];
  pendingOrders: OrderRecord[];
  inventoryQty: number;
  averagePaidUnitPrice: number;
  paidQuarterQty: number;
  paidQuarterAmount: number;
  paidYearQty: number;
  paidYearAmount: number;
  quarterly: Array<{ quarter: string; quantity: number; amount: number }>;
  yearly: Array<{ year: string; quantity: number; amount: number }>;
}

const baseDate = new Date("2026-07-17T09:00:00+08:00");

export function getCustomerMetrics(customer: Customer, workspace: WorkspaceData, now = baseDate): CustomerMetrics {
  const orders = workspace.orders.filter((order) => order.customerId === customer.id);
  const paidOrders = orders.filter((order) => order.status === "Paid" || order.status === "Shipped");
  const pendingOrders = orders.filter((order) => order.status === "Confirmed");
  const inventoryQty = workspace.inventory
    .filter((item) => item.customerId === customer.id)
    .reduce((sum, item) => sum + item.quantity, 0);

  const currentYear = now.getFullYear();
  const currentQuarter = quarterOf(now);
  const currentYearPaid = paidOrders.filter((order) => new Date(order.paidAt ?? order.orderDate).getFullYear() === currentYear);
  const currentQuarterPaid = currentYearPaid.filter((order) => quarterOf(new Date(order.paidAt ?? order.orderDate)) === currentQuarter);
  const paidQty = paidOrders.reduce((sum, order) => sum + order.quantity, 0);
  const paidAmount = paidOrders.reduce((sum, order) => sum + order.amount, 0);

  return {
    paidOrders,
    pendingOrders,
    inventoryQty,
    averagePaidUnitPrice: paidQty ? paidAmount / paidQty : 0,
    paidQuarterQty: currentQuarterPaid.reduce((sum, order) => sum + order.quantity, 0),
    paidQuarterAmount: currentQuarterPaid.reduce((sum, order) => sum + order.amount, 0),
    paidYearQty: currentYearPaid.reduce((sum, order) => sum + order.quantity, 0),
    paidYearAmount: currentYearPaid.reduce((sum, order) => sum + order.amount, 0),
    quarterly: buildQuarterly(paidOrders),
    yearly: buildYearly(paidOrders)
  };
}

export function formatCurrency(amount: number, currency = "USD") {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: 0
  }).format(amount);
}

function buildQuarterly(orders: OrderRecord[]) {
  const map = new Map<string, { quarter: string; quantity: number; amount: number }>();

  for (const order of orders) {
    const date = new Date(order.paidAt ?? order.orderDate);
    const key = `${date.getFullYear()} Q${quarterOf(date)}`;
    const current = map.get(key) ?? { quarter: key, quantity: 0, amount: 0 };
    current.quantity += order.quantity;
    current.amount += order.amount;
    map.set(key, current);
  }

  return [...map.values()].sort((a, b) => b.quarter.localeCompare(a.quarter));
}

function buildYearly(orders: OrderRecord[]) {
  const map = new Map<string, { year: string; quantity: number; amount: number }>();

  for (const order of orders) {
    const date = new Date(order.paidAt ?? order.orderDate);
    const key = String(date.getFullYear());
    const current = map.get(key) ?? { year: key, quantity: 0, amount: 0 };
    current.quantity += order.quantity;
    current.amount += order.amount;
    map.set(key, current);
  }

  return [...map.values()].sort((a, b) => b.year.localeCompare(a.year));
}

function quarterOf(date: Date) {
  return Math.floor(date.getMonth() / 3) + 1;
}

