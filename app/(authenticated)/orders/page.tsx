"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, Eye, Download, Mail, Phone } from "lucide-react";
import { supabase } from "@/utils/supabase/client";

import Pagination from "@/components/ui/Pagination";
import { Dialog } from "@/components/ui/Dialog";
import { ui } from "@/components/ui/styles";
import PageHeader from "../components/common/page-header";
import { EmptyTable, TableSkeleton, chipClass, tdClass, thClass } from "../components/common/list-parts";

interface Order {
  id: string;
  order_number: string;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  total_amount: number;
  status: string;
  notes: string;
  created_at: string;
}

export default function OrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [filteredOrders, setFilteredOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [viewOrder, setViewOrder] = useState<Order | null>(null);

  const statuses = ["all", "pending", "processing", "shipped", "completed", "cancelled"];

  const filterOrders = useCallback(() => {
    let filtered = orders;

    if (selectedStatus !== "all") {
      filtered = filtered.filter((o) => o.status === selectedStatus);
    }

    if (searchTerm) {
      filtered = filtered.filter(
        (o) =>
          o.order_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
          o.customer_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          o.customer_email.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredOrders(filtered);
  }, [orders, searchTerm, selectedStatus]);

  useEffect(() => {
    fetchOrders();
  }, []);

  useEffect(() => {
    filterOrders();
  }, [filterOrders]);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedStatus]);

  const fetchOrders = async () => {
    try {
      const { data, error } = await supabase
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setOrders(data || []);
    } catch (error) {
      console.error("Error fetching orders:", error);
    } finally {
      setLoading(false);
    }
  };

  // Get paginated orders
  const getPaginatedOrders = () => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredOrders.slice(startIndex, endIndex);
  };

  const totalPages = Math.ceil(filteredOrders.length / itemsPerPage);

  // Same badge palette as the other portal pages.
  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case "completed":
        return "bg-brand-100 text-brand-900";
      case "pending":
        return "bg-amber-100 text-amber-900";
      case "processing":
        return "bg-sky-100 text-sky-900";
      case "shipped":
        return "bg-violet-100 text-violet-900";
      case "cancelled":
        return "bg-red-100 text-red-800";
      default:
        return "bg-ink/10 text-ink-muted";
    }
  };

  // Quote every field (names can contain commas) and prefix values that a
  // spreadsheet would run as a formula.
  const csvCell = (value: unknown) => {
    let text = String(value ?? "");
    if (/^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return `"${text.replace(/"/g, '""')}"`;
  };

  const handleExport = () => {
    const csv = [
      ["Order Number", "Customer", "Email", "Total", "Status", "Date"].map(csvCell).join(","),
      ...filteredOrders.map((order) =>
        [
          order.order_number,
          order.customer_name,
          order.customer_email,
          order.total_amount,
          order.status,
          new Date(order.created_at).toLocaleDateString(),
        ]
          .map(csvCell)
          .join(",")
      ),
    ].join("\n");

    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `orders-${new Date().toISOString().split("T")[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) {
    return (
      <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8">
        <div className="glass mx-auto max-w-7xl overflow-hidden rounded-[1.75rem]">
          <TableSkeleton />
        </div>
      </main>
    );
  }

  const stats = {
    total: orders.length,
    pending: orders.filter((o) => o.status === "pending").length,
    completed: orders.filter((o) => o.status === "completed").length,
    revenue: orders
      .filter((o) => o.status === "completed")
      .reduce((sum, o) => sum + Number(o.total_amount), 0),
  };

  return (
    <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <PageHeader
          title="Orders"
          description="Track and manage customer orders"
          actions={
            <button type="button" onClick={handleExport} className={ui.btnPrimary}>
              <Download aria-hidden="true" className="h-4 w-4" />
              Export Orders
            </button>
          }
        />

        {/* Stats */}
        <dl className="mb-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {[
            { label: "Total Orders", value: stats.total },
            { label: "Pending", value: stats.pending },
            { label: "Completed", value: stats.completed },
            { label: "Revenue", value: `₱${stats.revenue.toLocaleString()}` },
          ].map((stat, index) => (
            <div
              key={stat.label}
              className={`portal-rise flex flex-col rounded-[1.75rem] p-5 ${index === 0 ? "glass-dark" : "glass"}`}
              style={{ animationDelay: `${index * 60}ms` }}
            >
              <dt className={`text-sm ${index === 0 ? "text-white/70" : "text-ink-muted"}`}>{stat.label}</dt>
              <dd className={`order-first text-3xl font-semibold tabular-nums tracking-tight ${index === 0 ? "text-white" : "text-ink"}`}>{stat.value}</dd>
            </div>
          ))}
        </dl>

        {/* Filters */}
        <div className="glass mb-6 flex flex-col gap-4 rounded-[1.75rem] p-4 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search aria-hidden="true" className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
            <label htmlFor="orders-search" className="sr-only">Search orders</label>
            <input
              id="orders-search"
              type="text"
              placeholder="Search orders..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className={`${ui.input} pl-10`}
            />
          </div>
          <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
            {statuses.map((status) => (
              <button
                key={status}
                type="button"
                aria-pressed={selectedStatus === status}
                onClick={() => setSelectedStatus(status)}
                className={chipClass(selectedStatus === status)}
              >
                {status.charAt(0).toUpperCase() + status.slice(1)} (
                {status === "all" ? orders.length : orders.filter((o) => o.status === status).length})
              </button>
            ))}
          </div>
        </div>

        {/* Orders table */}
        {/* Small screens: one card per order */}
        <ul className="space-y-3 md:hidden">
          {getPaginatedOrders().map((order) => (
            <li key={order.id}>
              <button
                type="button"
                onClick={() => setViewOrder(order)}
                className="glass flex w-full flex-col gap-3 rounded-[1.5rem] p-4 text-left transition-colors hover:bg-white/80"
              >
                <span className="flex items-start justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block font-semibold text-ink">{order.order_number}</span>
                    <span className="block truncate text-sm text-ink-muted">{order.customer_name}</span>
                  </span>
                  <span className={`shrink-0 rounded-full px-3 py-1 text-xs font-medium capitalize ${getStatusColor(order.status)}`}>{order.status}</span>
                </span>
                <span className="flex items-center justify-between text-sm">
                  <span className="font-display text-lg font-semibold tabular-nums text-ink">₱{Number(order.total_amount).toLocaleString()}</span>
                  <span className="text-ink-muted">{new Date(order.created_at).toLocaleDateString()}</span>
                </span>
              </button>
            </li>
          ))}
          {filteredOrders.length === 0 && (
            <li className="glass rounded-[1.5rem]">
              <EmptyTable>No orders found</EmptyTable>
            </li>
          )}
        </ul>

        {/* Medium screens and up: table */}
        <div className="glass hidden overflow-x-auto rounded-[1.75rem] md:block">
          <table className="w-full min-w-[48rem] text-sm">
            <thead className="border-b border-ink/10 bg-white/40">
              <tr>
                <th className={thClass}>Order ID</th>
                <th className={thClass}>Customer</th>
                <th className={thClass}>Contact</th>
                <th className={thClass}>Total</th>
                <th className={thClass}>Status</th>
                <th className={thClass}>Date</th>
                <th className={`${thClass} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/[0.06]">
              {getPaginatedOrders().map((order) => (
                <tr key={order.id} className="transition-colors hover:bg-white/50">
                  <td className={`${tdClass} font-semibold text-ink`}>{order.order_number}</td>
                  <td className={`${tdClass} font-medium text-ink`}>{order.customer_name}</td>
                  <td className={tdClass}>
                    <p className="text-ink">{order.customer_email}</p>
                    <p className="text-ink-muted">{order.customer_phone}</p>
                  </td>
                  <td className={`${tdClass} font-semibold tabular-nums text-ink`}>₱{Number(order.total_amount).toLocaleString()}</td>
                  <td className={tdClass}>
                    <span className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${getStatusColor(order.status)}`}>{order.status}</span>
                  </td>
                  <td className={`${tdClass} text-ink-muted`}>{new Date(order.created_at).toLocaleDateString()}</td>
                  <td className={`${tdClass} text-right`}>
                    <button
                      type="button"
                      onClick={() => setViewOrder(order)}
                      aria-label={`View order ${order.order_number}`}
                      title="View order"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-full text-ink-muted transition-colors hover:bg-white hover:text-brand-800"
                    >
                      <Eye aria-hidden="true" className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {filteredOrders.length === 0 && <EmptyTable>No orders found</EmptyTable>}
        </div>

        {filteredOrders.length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            itemsPerPage={itemsPerPage}
            totalItems={filteredOrders.length}
          />
        )}
      </div>

      <Dialog
        open={!!viewOrder}
        onClose={() => setViewOrder(null)}
        title={viewOrder ? `Order ${viewOrder.order_number}` : "Order"}
        description={viewOrder ? new Date(viewOrder.created_at).toLocaleString() : undefined}
      >
        {viewOrder && (
          <div className="space-y-5">
            <div className="flex items-center justify-between rounded-2xl bg-white/60 p-4">
              <span>
                <span className="block text-xs text-ink-muted">Total</span>
                <span className="font-display text-2xl font-semibold tabular-nums text-ink">₱{Number(viewOrder.total_amount).toLocaleString()}</span>
              </span>
              <span className={`rounded-full px-3 py-1 text-xs font-medium capitalize ${getStatusColor(viewOrder.status)}`}>{viewOrder.status}</span>
            </div>

            <dl className="space-y-3 text-sm">
              <div>
                <dt className="text-xs text-ink-muted">Customer</dt>
                <dd className="font-medium text-ink">{viewOrder.customer_name}</dd>
              </div>
              <div className="flex flex-wrap gap-x-6 gap-y-3">
                {viewOrder.customer_email && (
                  <div>
                    <dt className="text-xs text-ink-muted">Email</dt>
                    <dd>
                      <a href={`mailto:${viewOrder.customer_email}`} className="inline-flex items-center gap-1.5 text-brand-800 hover:underline">
                        <Mail aria-hidden="true" className="h-3.5 w-3.5" />
                        {viewOrder.customer_email}
                      </a>
                    </dd>
                  </div>
                )}
                {viewOrder.customer_phone && (
                  <div>
                    <dt className="text-xs text-ink-muted">Phone</dt>
                    <dd>
                      <a href={`tel:${viewOrder.customer_phone.replace(/[^+\d]/g, "")}`} className="inline-flex items-center gap-1.5 text-brand-800 hover:underline">
                        <Phone aria-hidden="true" className="h-3.5 w-3.5" />
                        {viewOrder.customer_phone}
                      </a>
                    </dd>
                  </div>
                )}
              </div>
              <div>
                <dt className="text-xs text-ink-muted">Notes</dt>
                <dd className="whitespace-pre-line text-ink">{viewOrder.notes || "No notes"}</dd>
              </div>
            </dl>
          </div>
        )}
      </Dialog>
    </main>
  );
}