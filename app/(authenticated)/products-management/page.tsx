"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Search, Loader2 } from "lucide-react";
import { Dialog } from "@/components/ui/Dialog";
import { FormField } from "@/components/ui/FormField";
import { ui } from "@/components/ui/styles";
import PageHeader from "../components/common/page-header";
import { EmptyTable, RowActions, TableSkeleton, Thumb, chipClass, tdClass, thClass } from "../components/common/list-parts";
import { supabase } from "@/utils/supabase/client";

import Pagination from "@/components/ui/Pagination";
import { useToast } from "@/utils/hooks/use-toast";
import { ToastContainer } from "@/components/ui/ToastContainer";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";

interface Product {
  id: string;
  name: string;
  description: string;
  category: string;
  price: number;
  stock: number;
  image_url: string;
  is_active: boolean;
}

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  const [showConfirmDialog, setShowConfirmDialog] = useState(false);
  const [productToDelete, setProductToDelete] = useState<string | null>(null);
  const { toasts, showToast, removeToast } = useToast();

  const categories = ["all", "seeds", "rice", "unhulled_rice", "token", "produce"];

  const filterProducts = useCallback(() => {
    let filtered = products;

    if (selectedCategory !== "all") {
      filtered = filtered.filter((p) => p.category === selectedCategory);
    }

    if (searchTerm) {
      filtered = filtered.filter(
        (p) =>
          p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          p.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredProducts(filtered);
  }, [products, searchTerm, selectedCategory]);

  const [formData, setFormData] = useState({
    name: "",
    description: "",
    category: "",
    price: "",
    stock: "",
    image_url: "",
  });

  useEffect(() => {
    fetchProducts();
  }, []);

  useEffect(() => {
    filterProducts();
  }, [filterProducts]);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory]);

  const fetchProducts = async () => {
    try {
      const { data, error } = await supabase
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setProducts(data || []);
    } catch (error) {
      console.error("Error fetching products:", error);
    } finally {
      setLoading(false);
    }
  };

  // Get paginated products
  const getPaginatedProducts = () => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    const endIndex = startIndex + itemsPerPage;
    return filteredProducts.slice(startIndex, endIndex);
  };

  const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);

    try {
      if (editingProduct) {
        const { error } = await supabase
          .from("products")
          .update({
            name: formData.name,
            description: formData.description,
            category: formData.category,
            price: parseFloat(formData.price),
            stock: parseInt(formData.stock),
            image_url: formData.image_url,
          })
          .eq("id", editingProduct.id);

        if (error) throw error;
      } else {
        const { error } = await supabase.from("products").insert({
          name: formData.name,
          description: formData.description,
          category: formData.category,
          price: parseFloat(formData.price),
          stock: parseInt(formData.stock),
          image_url: formData.image_url,
          is_active: true,
        });

        if (error) throw error;
      }

      fetchProducts();
      closeModal();
      showToast("Product saved successfully!", "success");
    } catch (error) {
      console.error("Error saving product:", error);
      showToast("Error saving product", "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    setProductToDelete(id);
    setShowConfirmDialog(true);
  };

  const confirmDelete = async () => {
    if (!productToDelete) return;

    try {
      const { error } = await supabase.from("products").delete().eq("id", productToDelete);

      if (error) throw error;
      fetchProducts();
      showToast("Product deleted successfully!", "success");
    } catch (error) {
      console.error("Error deleting product:", error);
      showToast("Error deleting product", "error");
    } finally {
      setShowConfirmDialog(false);
      setProductToDelete(null);
    }
  };

  const openModal = (product?: Product) => {
    if (product) {
      setEditingProduct(product);
      setFormData({
        name: product.name,
        description: product.description || "",
        category: product.category,
        price: product.price.toString(),
        stock: product.stock.toString(),
        image_url: product.image_url || "",
      });
    } else {
      setEditingProduct(null);
      setFormData({
        name: "",
        description: "",
        category: "",
        price: "",
        stock: "",
        image_url: "",
      });
    }
    setShowModal(true);
  };

  const closeModal = () => {
    setShowModal(false);
    setEditingProduct(null);
  };

  const label = (cat: string) => cat.charAt(0).toUpperCase() + cat.slice(1);

  return (
    <>
      <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
        <div className="mx-auto max-w-7xl">
          <PageHeader
            title="Products Management"
            description="Manage your product inventory"
            actions={
              <button type="button" onClick={() => openModal()} className={ui.btnPrimary}>
                <Plus aria-hidden="true" className="h-4 w-4" />
                Add Product
              </button>
            }
          />

          <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <label htmlFor="product-admin-search" className="sr-only">Search products</label>
              <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
              <input id="product-admin-search" type="search" placeholder="Search products..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className={`${ui.input} pl-9`} />
            </div>
            <div role="group" aria-label="Filter by category" className="flex flex-wrap gap-2">
              {categories.map((cat) => (
                <button key={cat} type="button" aria-pressed={selectedCategory === cat} onClick={() => setSelectedCategory(cat)} className={chipClass(selectedCategory === cat)}>
                  {label(cat)} ({products.filter((p) => cat === "all" || p.category === cat).length})
                </button>
              ))}
            </div>
          </div>

          <div className={`${ui.card} overflow-hidden`}>
            {loading ? (
              <TableSkeleton />
            ) : filteredProducts.length === 0 ? (
              <EmptyTable>No products found</EmptyTable>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full text-sm">
                  <thead className="border-b border-ink/10 bg-white/55">
                    <tr>
                      <th scope="col" className={thClass}>Product</th>
                      <th scope="col" className={`${thClass} hidden md:table-cell`}>Category</th>
                      <th scope="col" className={thClass}>Price</th>
                      <th scope="col" className={`${thClass} hidden sm:table-cell`}>Stock</th>
                      <th scope="col" className={`${thClass} hidden md:table-cell`}>Status</th>
                      <th scope="col" className={thClass}><span className="sr-only">Actions</span></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-ink/[0.06]">
                    {getPaginatedProducts().map((product) => (
                      <tr key={product.id} className="transition-colors hover:bg-brand-50/40">
                        <td className={tdClass}>
                          <div className="flex items-center gap-3">
                            <Thumb src={product.image_url} label={product.name} />
                            <div className="min-w-0">
                              <p className="font-semibold text-ink">{product.name}</p>
                              <p className="max-w-xs truncate text-ink-muted">{product.description}</p>
                            </div>
                          </div>
                        </td>
                        <td className={`${tdClass} hidden md:table-cell`}>
                          <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-xs font-medium text-brand-900">{product.category}</span>
                        </td>
                        <td className={`${tdClass} font-semibold text-ink`}>₱{product.price.toLocaleString()}</td>
                        <td className={`${tdClass} hidden text-ink-muted sm:table-cell`}>{product.stock} units</td>
                        <td className={`${tdClass} hidden md:table-cell`}>
                          <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${product.is_active ? "bg-brand-100 text-brand-900" : "bg-ink/10 text-ink-muted"}`}>
                            {product.is_active ? "Active" : "Inactive"}
                          </span>
                        </td>
                        <td className={tdClass}>
                          <RowActions label={product.name} onEdit={() => openModal(product)} onDelete={() => handleDelete(product.id)} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {!loading && filteredProducts.length > 0 && (
            <Pagination currentPage={currentPage} totalPages={totalPages} onPageChange={setCurrentPage} itemsPerPage={itemsPerPage} totalItems={filteredProducts.length} />
          )}
        </div>
      </main>

      <Dialog open={showModal} onClose={closeModal} title={editingProduct ? "Edit Product" : "Add New Product"} size="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <FormField id="prd-name" label="Product Name" required>
            <input id="prd-name" type="text" required value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} className={ui.input} />
          </FormField>

          <FormField id="prd-description" label="Description">
            <textarea id="prd-description" rows={3} value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })} className={`${ui.input} h-auto py-2`} />
          </FormField>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <FormField id="prd-category" label="Category" required>
              <select id="prd-category" required value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })} className={ui.input}>
                <option value="">Select category</option>
                {categories.filter((c) => c !== "all").map((cat) => (
                  <option key={cat} value={cat}>{label(cat)}</option>
                ))}
              </select>
            </FormField>
            <FormField id="prd-price" label="Price (₱)" required>
              <input id="prd-price" type="number" inputMode="decimal" required min="0" step="0.01" value={formData.price} onChange={(e) => setFormData({ ...formData, price: e.target.value })} className={ui.input} />
            </FormField>
          </div>

          <FormField id="prd-stock" label="Stock" required>
            <input id="prd-stock" type="number" inputMode="numeric" required min="0" value={formData.stock} onChange={(e) => setFormData({ ...formData, stock: e.target.value })} className={ui.input} />
          </FormField>

          <FormField id="prd-image" label="Image URL">
            <input id="prd-image" type="url" value={formData.image_url} onChange={(e) => setFormData({ ...formData, image_url: e.target.value })} className={ui.input} />
          </FormField>

          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <button type="button" onClick={closeModal} className={ui.btnSecondary}>Cancel</button>
            <button type="submit" disabled={saving} aria-busy={saving} className={ui.btnPrimary}>
              {saving && <Loader2 aria-hidden="true" className="h-4 w-4 animate-spin" />}
              {editingProduct ? "Update Product" : "Add Product"}
            </button>
          </div>
        </form>
      </Dialog>

      <ToastContainer toasts={toasts} onClose={removeToast} />

      <ConfirmDialog
        isOpen={showConfirmDialog}
        title="Delete Product"
        message="Are you sure you want to delete this product? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        onConfirm={confirmDelete}
        onCancel={() => {
          setShowConfirmDialog(false);
          setProductToDelete(null);
        }}
        type="danger"
      />
    </>
  );
}
