"use client";

import { useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Search, Sprout, UtensilsCrossed, Tag, AlertTriangle } from "lucide-react";
import { inventorySupabase as supabase } from "@/utils/supabase/inventory-client";

interface Seed {
  id: string;
  name: string;
  category: string;
  price_per_kg: number | null;
  price_per_unit: number | null;
  unit_label: string | null;
  stock: number;
  is_for_sale: boolean;
}

interface FoodProduct {
  id: string;
  name: string;
  category: string;
  price: number;
  stock: number;
  is_for_sale: boolean;
}

const SEED_CATEGORY_LABELS: Record<string, string> = {
  white_aromatic: "White Aromatic",
  pigmented: "Pigmented",
  glutinous: "Glutinous",
  inbred: "Inbred",
  vegetable: "Vegetable",
};

const FOOD_CATEGORY_LABELS: Record<string, string> = {
  ready_to_eat_rice: "Ready-to-Eat Rice",
  instant_meal: "Instant Meal",
  snack: "Snack",
  baked_good: "Baked Good",
  beverage: "Beverage",
  snack_bar: "Snack Bar",
};

type Tab = "seeds" | "food";

export default function StockOverviewPage() {
  const searchParams = useSearchParams();
  const initialTab = searchParams.get("tab") === "food" ? "food" : "seeds";
  const [tab, setTab] = useState<Tab>(initialTab);
  const [seeds, setSeeds] = useState<Seed[]>([]);
  const [foodProducts, setFoodProducts] = useState<FoodProduct[]>([]);
  const [loading, setLoading] = useState(true);
  const [seedSearch, setSeedSearch] = useState("");
  const [foodSearch, setFoodSearch] = useState("");
  const [seedCategoryFilter, setSeedCategoryFilter] = useState("all");
  const [foodCategoryFilter, setFoodCategoryFilter] = useState("all");

  useEffect(() => {
    const fetchAll = async () => {
      setLoading(true);
      try {
        const [seedsRes, foodRes] = await Promise.all([
          supabase.from("seeds").select("id,name,category,price_per_kg,price_per_unit,unit_label,stock,is_for_sale").eq("is_active", true).order("category").order("name"),
          supabase.from("food_products").select("id,name,category,price,stock,is_for_sale").eq("is_active", true).order("category").order("name"),
        ]);
        setSeeds(seedsRes.data || []);
        setFoodProducts(foodRes.data || []);
      } finally {
        setLoading(false);
      }
    };
    fetchAll();
  }, []);

  const filteredSeeds = seeds.filter((s) => {
    const matchCat = seedCategoryFilter === "all" || s.category === seedCategoryFilter;
    const matchSearch = !seedSearch || s.name.toLowerCase().includes(seedSearch.toLowerCase());
    return matchCat && matchSearch;
  });

  const filteredFood = foodProducts.filter((p) => {
    const matchCat = foodCategoryFilter === "all" || p.category === foodCategoryFilter;
    const matchSearch = !foodSearch || p.name.toLowerCase().includes(foodSearch.toLowerCase());
    return matchCat && matchSearch;
  });

  const seedCategories = ["all", ...Array.from(new Set(seeds.map((s) => s.category)))];
  const foodCategories = ["all", ...Array.from(new Set(foodProducts.map((p) => p.category)))];

  const stockBadge = (stock: number) => {
    if (stock === 0) return <span className="px-2 py-0.5 bg-red-100 text-red-700 rounded-full text-xs font-medium">Out of Stock</span>;
    if (stock <= 10) return <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 rounded-full text-xs font-medium flex items-center gap-1"><AlertTriangle className="w-3 h-3" />{stock}</span>;
    return <span className="font-semibold text-gray-900">{stock}</span>;
  };

  if (loading) {
    return (
      <div className="flex flex-1 items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-[#1e6508] border-t-transparent mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Loading stock overview...</p>
        </div>
      </div>
    );
  }

  const seedLowStock = seeds.filter((s) => s.stock > 0 && s.stock <= 10).length;
  const seedOutOfStock = seeds.filter((s) => s.stock === 0).length;
  const foodLowStock = foodProducts.filter((p) => p.stock > 0 && p.stock <= 10).length;
  const foodOutOfStock = foodProducts.filter((p) => p.stock === 0).length;

  return (
    <main className="flex-1 overflow-y-auto p-6">
      {/* Header */}
      <div className="mb-6 animate-fade-in">
        <h1 className="text-2xl font-bold text-gray-900 bg-gradient-to-r from-gray-900 to-gray-700 bg-clip-text text-transparent">
          Stock Overview
        </h1>
        <p className="text-gray-600">Read-only view of current seed and food product inventory</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6 animate-fade-in">
        <div className="bg-green-50 rounded-xl p-4 border border-white shadow-sm">
          <p className="text-sm text-gray-500">Total Seeds</p>
          <p className="text-2xl font-bold text-green-700">{seeds.length}</p>
        </div>
        <div className="bg-amber-50 rounded-xl p-4 border border-white shadow-sm">
          <p className="text-sm text-gray-500">Total Food Products</p>
          <p className="text-2xl font-bold text-amber-700">{foodProducts.length}</p>
        </div>
        <div className="bg-yellow-50 rounded-xl p-4 border border-white shadow-sm">
          <p className="text-sm text-gray-500">Low Stock Items</p>
          <p className="text-2xl font-bold text-yellow-700">{seedLowStock + foodLowStock}</p>
        </div>
        <div className="bg-red-50 rounded-xl p-4 border border-white shadow-sm">
          <p className="text-sm text-gray-500">Out of Stock</p>
          <p className="text-2xl font-bold text-red-700">{seedOutOfStock + foodOutOfStock}</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 animate-fade-in">
        <button
          onClick={() => setTab("seeds")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium transition-all ${
            tab === "seeds"
              ? "bg-[#1e6508] text-white shadow-md"
              : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
          }`}
        >
          <Sprout className="w-4 h-4" />
          Seeds ({seeds.length})
        </button>
        <button
          onClick={() => setTab("food")}
          className={`flex items-center gap-2 px-5 py-2.5 rounded-lg font-medium transition-all ${
            tab === "food"
              ? "bg-[#1e6508] text-white shadow-md"
              : "bg-white text-gray-700 border border-gray-200 hover:bg-gray-50"
          }`}
        >
          <UtensilsCrossed className="w-4 h-4" />
          Food Products ({foodProducts.length})
        </button>
      </div>

      {/* Seeds Tab */}
      {tab === "seeds" && (
        <div className="animate-fade-in">
          {/* Filters */}
          <div className="bg-white rounded-xl shadow-sm p-4 mb-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search seeds..."
                  value={seedSearch}
                  onChange={(e) => setSeedSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                />
              </div>
              <div className="flex gap-2 flex-wrap">
                {seedCategories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setSeedCategoryFilter(cat)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-all capitalize ${
                      seedCategoryFilter === cat
                        ? "bg-[#1e6508] text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {cat === "all" ? "All" : SEED_CATEGORY_LABELS[cat] ?? cat.replace("_", " ")}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Seed Name</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Category</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Price</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Stock</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Sale Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredSeeds.map((seed) => (
                    <tr key={seed.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-gray-900">{seed.name}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-1 bg-green-100 text-green-700 rounded-full text-xs font-medium">
                          {SEED_CATEGORY_LABELS[seed.category] ?? seed.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 text-sm text-gray-700">
                        {seed.category === "vegetable"
                          ? seed.price_per_unit != null ? `₱${seed.price_per_unit.toLocaleString()} ${seed.unit_label ?? ""}` : "—"
                          : seed.price_per_kg != null ? `₱${seed.price_per_kg.toLocaleString()}/kg` : "—"}
                      </td>
                      <td className="px-4 py-3 text-center">{stockBadge(seed.stock)}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                          seed.is_for_sale ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                        }`}>
                          <Tag className="w-3 h-3" />
                          {seed.is_for_sale ? "For Sale" : "Not For Sale"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredSeeds.length === 0 && (
                <div className="text-center py-12 text-gray-400">
                  <Sprout className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No seeds found</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Food Products Tab */}
      {tab === "food" && (
        <div className="animate-fade-in">
          {/* Filters */}
          <div className="bg-white rounded-xl shadow-sm p-4 mb-4">
            <div className="flex flex-col md:flex-row gap-4">
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search food products..."
                  value={foodSearch}
                  onChange={(e) => setFoodSearch(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-gray-900"
                />
              </div>
              <div className="flex gap-2 flex-wrap">
                {foodCategories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setFoodCategoryFilter(cat)}
                    className={`px-3 py-2 rounded-lg text-sm font-medium transition-all ${
                      foodCategoryFilter === cat
                        ? "bg-[#1e6508] text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    {cat === "all" ? "All" : FOOD_CATEGORY_LABELS[cat] ?? cat.replace("_", " ")}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="bg-white rounded-xl shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b border-gray-200">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Product Name</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Category</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase">Price</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Stock</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-600 uppercase">Sale Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {filteredFood.map((product) => (
                    <tr key={product.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-3 font-medium text-gray-900">{product.name}</td>
                      <td className="px-4 py-3">
                        <span className="px-2 py-1 bg-amber-100 text-amber-700 rounded-full text-xs font-medium">
                          {FOOD_CATEGORY_LABELS[product.category] ?? product.category}
                        </span>
                      </td>
                      <td className="px-4 py-3 font-semibold text-gray-900">₱{product.price.toLocaleString()}</td>
                      <td className="px-4 py-3 text-center">{stockBadge(product.stock)}</td>
                      <td className="px-4 py-3 text-center">
                        <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                          product.is_for_sale ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-500"
                        }`}>
                          <Tag className="w-3 h-3" />
                          {product.is_for_sale ? "For Sale" : "Not For Sale"}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {filteredFood.length === 0 && (
                <div className="text-center py-12 text-gray-400">
                  <UtensilsCrossed className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No food products found</p>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
