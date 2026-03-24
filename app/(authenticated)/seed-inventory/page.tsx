"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Edit2, Trash2, Search, Package, TrendingUp, TrendingDown, Tag } from "lucide-react";
import { inventorySupabase as supabase } from "@/utils/supabase/inventory-client";
import Pagination from "@/components/ui/Pagination";
import { useToast } from "@/utils/hooks/use-toast";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

interface Seed {
  id: string;
  name: string;
  category: string;
  price_per_kg: number | null;
  price_per_half_cavan: number | null;
  price_per_cavan: number | null;
  price_per_unit: number | null;
  unit_label: string | null;
  stock: number;
  is_for_sale: boolean;
  is_active: boolean;
}

type StockAction = "add" | "reduce";

const CATEGORIES = [
  { value: "all", label: "All" },
  { value: "white_aromatic", label: "White Aromatic" },
  { value: "pigmented", label: "Pigmented" },
  { value: "glutinous", label: "Glutinous" },
  { value: "inbred", label: "Inbred" },
  { value: "vegetable", label: "Vegetable" },
];

const isVegetable = (cat: string) => cat === "vegetable";

const formatPrice = (seed: Seed) => {
  if (isVegetable(seed.category)) {
    return seed.price_per_unit != null
      ? `₱${seed.price_per_unit.toLocaleString()} ${seed.unit_label || ""}`
      : "—";
  }
  return seed.price_per_kg != null ? `₱${seed.price_per_kg.toLocaleString()}/kg` : "—";
};

const emptyForm = () => ({
  name: "",
  category: "white_aromatic",
  price_per_kg: "",
  price_per_half_cavan: "",
  price_per_cavan: "",
  price_per_unit: "",
  unit_label: "",
  stock: "0",
  is_for_sale: true,
});

export default function SeedInventoryPage() {
  const [seeds, setSeeds] = useState<Seed[]>([]);
  const [filtered, setFiltered] = useState<Seed[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingSeed, setEditingSeed] = useState<Seed | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 15;
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [seedToDelete, setSeedToDelete] = useState<string | null>(null);
  const [showStockModal, setShowStockModal] = useState(false);
  const [stockSeed, setStockSeed] = useState<Seed | null>(null);
  const [stockAction, setStockAction] = useState<StockAction>("add");
  const [stockAmount, setStockAmount] = useState("1");
  const { toasts, showToast, removeToast } = useToast();

  const [formData, setFormData] = useState(emptyForm());

  const filterSeeds = useCallback(() => {
    let result = seeds;
    if (selectedCategory !== "all") {
      result = result.filter((s) => s.category === selectedCategory);
    }
    if (searchTerm) {
      const lower = searchTerm.toLowerCase();
      result = result.filter((s) => s.name.toLowerCase().includes(lower));
    }
    setFiltered(result);
  }, [seeds, searchTerm, selectedCategory]);

  useEffect(() => { fetchSeeds(); }, []);
  useEffect(() => { filterSeeds(); }, [filterSeeds]);
  useEffect(() => { setCurrentPage(1); }, [searchTerm, selectedCategory]);

  const fetchSeeds = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("seeds")
        .select("*")
        .eq("is_active", true)
        .order("category")
        .order("name");
      if (error) throw error;
      setSeeds(data || []);
    } catch {
      showToast("Error loading seeds", "error");
    } finally {
      setLoading(false);
    }
  };

  const paginated = () => {
    const start = (currentPage - 1) * itemsPerPage;
    return filtered.slice(start, start + itemsPerPage);
  };

  const totalPages = Math.ceil(filtered.length / itemsPerPage);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const veg = isVegetable(formData.category);
    const payload = {
      name: formData.name.trim(),
      category: formData.category,
      price_per_kg: veg ? null : parseFloat(formData.price_per_kg) || null,
      price_per_half_cavan: veg ? null : parseFloat(formData.price_per_half_cavan) || null,
      price_per_cavan: veg ? null : parseFloat(formData.price_per_cavan) || null,
      price_per_unit: veg ? parseFloat(formData.price_per_unit) || null : null,
      unit_label: veg ? formData.unit_label.trim() || null : null,
      stock: parseInt(formData.stock) || 0,
      is_for_sale: formData.is_for_sale,
    };

    try {
      if (editingSeed) {
        const { error } = await supabase.from("seeds").update(payload).eq("id", editingSeed.id);
        if (error) throw error;
        showToast("Seed updated successfully!", "success");
      } else {
        const { error } = await supabase.from("seeds").insert({ ...payload, is_active: true });
        if (error) throw error;
        showToast("Seed added successfully!", "success");
      }
      fetchSeeds();
      closeModal();
    } catch {
      showToast("Error saving seed", "error");
    }
  };

  const handleDelete = (id: string) => {
    setSeedToDelete(id);
    setShowConfirmDialog(true);
  };

  const confirmDelete = async () => {
    if (!seedToDelete) return;
    try {
      const { error } = await supabase.from("seeds").update({ is_active: false }).eq("id", seedToDelete);
      if (error) throw error;
      showToast("Seed removed successfully!", "success");
      fetchSeeds();
    } catch {
      showToast("Error removing seed", "error");
    } finally {
      setShowConfirmDialog(false);
      setSeedToDelete(null);
    }
  };

  const handleToggleForSale = async (seed: Seed) => {
    try {
      const { error } = await supabase
        .from("seeds")
        .update({ is_for_sale: !seed.is_for_sale })
        .eq("id", seed.id);
      if (error) throw error;
      showToast(`Marked as ${!seed.is_for_sale ? "For Sale" : "Not For Sale"}`, "success");
      fetchSeeds();
    } catch {
      showToast("Error updating sale status", "error");
    }
  };

  const openStockModal = (seed: Seed, action: StockAction) => {
    setStockSeed(seed);
    setStockAction(action);
    setStockAmount("1");
    setShowStockModal(true);
  };

  const handleStockAdjust = async () => {
    if (!stockSeed) return;
    const amount = parseInt(stockAmount);
    if (isNaN(amount) || amount <= 0) {
      showToast("Enter a valid amount", "error");
      return;
    }
    const newStock = stockAction === "add"
      ? stockSeed.stock + amount
      : Math.max(0, stockSeed.stock - amount);
    try {
      const { error } = await supabase.from("seeds").update({ stock: newStock }).eq("id", stockSeed.id);
      if (error) throw error;
      showToast(`Stock ${stockAction === "add" ? "added" : "reduced"} successfully!`, "success");
      fetchSeeds();
      setShowStockModal(false);
    } catch {
      showToast("Error adjusting stock", "error");
    }
  };

  const openModal = (seed?: Seed) => {
    if (seed) {
      setEditingSeed(seed);
      const veg = isVegetable(seed.category);
      setFormData({
        name: seed.name,
        category: seed.category,
        price_per_kg: veg ? "" : (seed.price_per_kg?.toString() || ""),
        price_per_half_cavan: veg ? "" : (seed.price_per_half_cavan?.toString() || ""),
        price_per_cavan: veg ? "" : (seed.price_per_cavan?.toString() || ""),
        price_per_unit: veg ? (seed.price_per_unit?.toString() || "") : "",
        unit_label: veg ? (seed.unit_label || "") : "",
        stock: seed.stock.toString(),
        is_for_sale: seed.is_for_sale,
      });
    } else {
      setEditingSeed(null);
      setFormData(emptyForm());
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingSeed(null);
  };

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-[#1e6508] border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading seed inventory...</p>
        </div>
      </div>
    );
  }

  const forSaleCount = seeds.filter((s) => s.is_for_sale).length;
  const outOfStock = seeds.filter((s) => s.stock === 0).length;

  return (
    <>
      <main className="flex-1 overflow-y-auto p-6">
        {/* Header */}
        <div className="flex items-center justify-between mb-6 animate-fade-in">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
              Seed Inventory
            </h1>
            <p className="text-gray-600">Manage seed stock, pricing, and sale status</p>
          </div>
          <button
            onClick={() => openModal()}
            className="flex items-center gap-2 px-4 py-2 bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] text-white rounded-lg hover:shadow-lg transition-all duration-200 hover:scale-105 group"
          >
            <Plus className="w-5 h-5 group-hover:rotate-90 transition-transform duration-200" />
            Add Seed
          </button>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 animate-fade-in">
          {[
            { label: "Total Seeds", value: seeds.length, color: "text-blue-600", bg: "bg-blue-50" },
            { label: "For Sale", value: forSaleCount, color: "text-green-600", bg: "bg-green-50" },
            { label: "Not For Sale", value: seeds.length - forSaleCount, color: "text-gray-600", bg: "bg-gray-50" },
            { label: "Out of Stock", value: outOfStock, color: "text-red-600", bg: "bg-red-50" },
          ].map((stat) => (
            <div key={stat.label} className={`${stat.bg} rounded-xl p-4 border border-white shadow-sm`}>
              <p className="text-sm text-gray-500">{stat.label}</p>
              <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-white rounded-xl shadow-sm p-4 mb-6 animate-fade-in">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                placeholder="Search seeds..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
              />
            </div>
            <div className="flex gap-2 flex-wrap">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  onClick={() => setSelectedCategory(cat.value)}
                  className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                    selectedCategory === cat.value
                      ? "bg-[#1e6508] text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {cat.label} ({cat.value === "all" ? seeds.length : seeds.filter((s) => s.category === cat.value).length})
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl shadow-sm overflow-hidden animate-fade-in">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Seed Name</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Category</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Price</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Stock</th>
                  <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">For Sale</th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {paginated().map((seed, index) => (
                  <tr
                    key={seed.id}
                    className="hover:bg-gray-50 transition-colors animate-fade-in"
                    style={{ animationDelay: `${index * 30}ms` }}
                  >
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#1e6508] to-[#2a8f0c] flex items-center justify-center">
                          <span className="text-white text-xs font-bold">{seed.name.charAt(0)}</span>
                        </div>
                        <span className="font-medium text-gray-900">{seed.name}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium capitalize">
                        {seed.category.replace("_", " ")}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-700">{formatPrice(seed)}</td>
                    <td className="px-4 py-3 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <span className={`font-semibold ${seed.stock === 0 ? "text-red-600" : "text-gray-900"}`}>
                          {seed.stock}
                        </span>
                        <div className="flex gap-1">
                          <button
                            onClick={() => openStockModal(seed, "add")}
                            className="p-1 text-green-600 hover:bg-green-50 rounded transition-colors"
                            title="Add Stock"
                          >
                            <TrendingUp className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => openStockModal(seed, "reduce")}
                            className="p-1 text-orange-600 hover:bg-orange-50 rounded transition-colors"
                            title="Reduce Stock"
                          >
                            <TrendingDown className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-center">
                      <button
                        onClick={() => handleToggleForSale(seed)}
                        className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium transition-all hover:scale-105 ${
                          seed.is_for_sale
                            ? "bg-green-100 text-green-700 hover:bg-green-200"
                            : "bg-gray-100 text-gray-500 hover:bg-gray-200"
                        }`}
                      >
                        <Tag className="w-3 h-3" />
                        {seed.is_for_sale ? "For Sale" : "Not For Sale"}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => openModal(seed)}
                          className="text-blue-600 hover:text-blue-800 transition-colors"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => handleDelete(seed.id)}
                          className="text-red-600 hover:text-red-800 transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filtered.length === 0 && (
              <div className="text-center py-12 text-gray-400">
                <Package className="w-12 h-12 mx-auto mb-2 opacity-50" />
                <p>No seeds found</p>
              </div>
            )}
          </div>
        </div>

        {filtered.length > 0 && (
          <Pagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
            itemsPerPage={itemsPerPage}
            totalItems={filtered.length}
          />
        )}
      </main>

      {/* Add / Edit Modal */}
      {showModal && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in"
          onClick={(e) => { if (e.target === e.currentTarget) closeModal(); }}
        >
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b px-6 py-4 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">
                {editingSeed ? "Edit Seed" : "Add New Seed"}
              </h3>
              <button onClick={closeModal} className="text-gray-500 hover:text-gray-700 text-2xl leading-none">×</button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Seed Name</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                <select
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                >
                  {CATEGORIES.filter((c) => c.value !== "all").map((c) => (
                    <option key={c.value} value={c.value}>{c.label}</option>
                  ))}
                </select>
              </div>

              {isVegetable(formData.category) ? (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Price per Unit (₱)</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={formData.price_per_unit}
                      onChange={(e) => setFormData({ ...formData, price_per_unit: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Unit Label (e.g. per sachet (4g))</label>
                    <input
                      type="text"
                      value={formData.unit_label}
                      onChange={(e) => setFormData({ ...formData, unit_label: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                    />
                  </div>
                </>
              ) : (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">₱/kg</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={formData.price_per_kg}
                      onChange={(e) => setFormData({ ...formData, price_per_kg: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">₱/½ cavan</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={formData.price_per_half_cavan}
                      onChange={(e) => setFormData({ ...formData, price_per_half_cavan: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">₱/cavan</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      required
                      value={formData.price_per_cavan}
                      onChange={(e) => setFormData({ ...formData, price_per_cavan: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                    />
                  </div>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Initial Stock</label>
                <input
                  type="number"
                  min="0"
                  value={formData.stock}
                  onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                />
              </div>

              <div className="flex items-center gap-3">
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.is_for_sale}
                    onChange={(e) => setFormData({ ...formData, is_for_sale: e.target.checked })}
                    className="sr-only peer"
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-checked:bg-[#1e6508] rounded-full transition-colors after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:after:translate-x-full"></div>
                </label>
                <span className="text-sm font-medium text-gray-700">For Sale (visible in public shop)</span>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={closeModal}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-gradient-to-r from-[#1e6508] to-[#2a8f0c] text-white rounded-lg hover:shadow-lg transition-all"
                >
                  {editingSeed ? "Update Seed" : "Add Seed"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Stock Adjustment Modal */}
      {showStockModal && stockSeed && (
        <div
          className="fixed inset-0 bg-black/30 backdrop-blur-sm z-50 flex items-center justify-center p-4"
          onClick={(e) => { if (e.target === e.currentTarget) setShowStockModal(false); }}
        >
          <div className="bg-white rounded-xl shadow-2xl max-w-sm w-full p-6">
            <h3 className="text-lg font-bold text-gray-900 mb-1">
              {stockAction === "add" ? "Add Stock" : "Reduce Stock"}
            </h3>
            <p className="text-sm text-gray-500 mb-4">
              {stockSeed.name} — Current stock: <span className="font-semibold text-gray-900">{stockSeed.stock}</span>
            </p>
            <div className="flex gap-2 mb-4">
              {(["add", "reduce"] as StockAction[]).map((a) => (
                <button
                  key={a}
                  onClick={() => setStockAction(a)}
                  className={`flex-1 py-2 rounded-lg text-sm font-medium transition-all ${
                    stockAction === a
                      ? a === "add" ? "bg-green-600 text-white" : "bg-orange-500 text-white"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
                >
                  {a === "add" ? "Add" : "Reduce"}
                </button>
              ))}
            </div>
            <input
              type="number"
              min="1"
              value={stockAmount}
              onChange={(e) => setStockAmount(e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900 mb-4"
              placeholder="Amount"
            />
            <div className="flex gap-3">
              <button
                onClick={() => setShowStockModal(false)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
                onClick={handleStockAdjust}
                className={`flex-1 px-4 py-2 text-white rounded-lg transition-all ${
                  stockAction === "add" ? "bg-green-600 hover:bg-green-700" : "bg-orange-500 hover:bg-orange-600"
                }`}
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}

      <ConfirmDialog
        isOpen={showConfirmDialog}
        title="Remove Seed"
        message="Are you sure you want to remove this seed? This action cannot be undone."
        confirmText="Remove"
        type="danger"
        onConfirm={confirmDelete}
        onCancel={() => { setShowConfirmDialog(false); setSeedToDelete(null); }}
      />
      <ToastContainer toasts={toasts} removeToast={removeToast} />
    </>
  );
}
