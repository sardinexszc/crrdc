"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, ArrowUpDown, ShoppingCart, Star, Package, Wheat, Sprout, Ticket, Apple } from "lucide-react";
import { CardGridSkeleton, EmptyState, ErrorState } from "../common/states";
import { supabase } from "@/utils/supabase/client";

interface Product {
    id: string;
    name: string;
    description: string;
    category: string;
    price: number;
    stock: number;
    image_url: string;
    is_active: boolean;
    created_at: string;
}

interface ProductsProps {
    selectedCategory: string;
}

const categories = [
    { id: "rice", name: "Rice", icon: Wheat },
    { id: "unhulled_rice", name: "Unhulled Rice", icon: Sprout },
    { id: "token", name: "Token", icon: Ticket },
    { id: "produce", name: "Produce", icon: Apple },
];

const productsCache = {
    data: null as Product[] | null,
    timestamp: 0,
    ttl: 5 * 60 * 1000,
};

export default function Products({ selectedCategory }: ProductsProps) {
    const [products, setProducts] = useState<Product[]>([]);
    const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");
    const [sortBy, setSortBy] = useState("name");
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(20);
    const [localSelectedCategory, setLocalSelectedCategory] = useState(selectedCategory);
    const [loadedImages, setLoadedImages] = useState<Set<string>>(new Set());

    const filterProducts = useCallback(() => {
        let filtered = [...products];

        if (localSelectedCategory !== "all") {
            filtered = filtered.filter((p) => p.category === localSelectedCategory);
        }

        if (searchTerm) {
            filtered = filtered.filter(
                (p) =>
                    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    p.description?.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        const sorted = [...filtered].sort((a, b) => {
            switch (sortBy) {
                case "name":
                    return a.name.localeCompare(b.name);
                case "price-low":
                    return a.price - b.price;
                case "price-high":
                    return b.price - a.price;
                case "newest":
                    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
                default:
                    return 0;
            }
        });

        setFilteredProducts(sorted);
    }, [localSelectedCategory, products, searchTerm, sortBy]);

    // Handle responsive items per page
    useEffect(() => {
        const updateItemsPerPage = () => {
            if (window.innerWidth < 768) {
                setItemsPerPage(10); // Mobile
            } else {
                setItemsPerPage(20); // Desktop
            }
        };

        // Set initial value
        updateItemsPerPage();

        // Add event listener
        window.addEventListener('resize', updateItemsPerPage);

        // Cleanup
        return () => window.removeEventListener('resize', updateItemsPerPage);
    }, []);

    useEffect(() => {
        fetchProducts();
    }, []);

    useEffect(() => {
        filterProducts();
    }, [filterProducts]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, localSelectedCategory, sortBy, itemsPerPage]);

    const fetchProducts = async () => {
        try {
            setLoading(true);
            setLoadError(false);
            const now = Date.now();

            if (productsCache.data && (now - productsCache.timestamp) < productsCache.ttl) {
                setProducts(productsCache.data);
                setLoading(false);
                return;
            }

            const { data, error } = await supabase
                .from("products")
                .select("*")
                .eq("is_active", true)
                .order("created_at", { ascending: false });

            if (error) throw error;
            const combined: Product[] = data || [];

            productsCache.data = combined;
            productsCache.timestamp = now;
            setProducts(combined);
        } catch (error) {
            console.error("Error fetching products:", error);
            if (productsCache.data) {
                setProducts(productsCache.data);
            } else {
                setLoadError(true);
            }
        } finally {
            setLoading(false);
        }
    };

    const getPaginatedProducts = () => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        return filteredProducts.slice(startIndex, endIndex);
    };

    const handlePageChange = (page: number) => {
        setCurrentPage(page);
        setLoadedImages(new Set());
        window.scrollTo({ top: 0, behavior: 'smooth' });
    };

    const handleImageLoad = (productId: string) => {
        setLoadedImages(prev => new Set(prev).add(productId));
    };

    const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);

    const getCategoryDisplayName = (category: string) => {
        const names: Record<string, string> = {
            seeds: "Seeds",
            rice: "Rice",
            unhulled_rice: "Unhulled Rice",
            token: "Token",
            produce: "Produce",
        };
        return names[category] ?? category;
    };

    const paginatedProducts = getPaginatedProducts();
    const chipClass = (active: boolean) =>
        `inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-medium transition-colors ${
            active
                ? "border-brand-700 bg-brand-700 text-white"
                : "border-line bg-white text-ink hover:border-brand-700 hover:text-brand-800"
        }`;

    return (
        <section className="flex-1 py-12 md:py-16">
            <div className="mx-auto max-w-6xl px-5 lg:px-8">
                {/* Search, sort & categories */}
                <div className="mb-10 space-y-5">
                    <div className="flex flex-col gap-3 sm:flex-row">
                        <div className="relative flex-1">
                            <label htmlFor="product-search" className="sr-only">Search products</label>
                            <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-ink-muted" />
                            <input
                                id="product-search"
                                type="search"
                                placeholder="Search products..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="h-12 w-full rounded-lg border border-line bg-white pl-12 pr-4 text-ink placeholder:text-ink-muted/80 focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                            />
                        </div>

                        <div className="relative sm:w-56">
                            <label htmlFor="product-sort" className="sr-only">Sort products</label>
                            <ArrowUpDown aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted" />
                            <select
                                id="product-sort"
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                                className="h-12 w-full appearance-none rounded-lg border border-line bg-white pl-11 pr-4 text-sm text-ink focus:border-brand-700 focus:outline-none focus:ring-2 focus:ring-brand-700/30"
                            >
                                <option value="name">Sort by Name</option>
                                <option value="price-low">Price: Low to High</option>
                                <option value="price-high">Price: High to Low</option>
                                <option value="newest">Newest First</option>
                            </select>
                        </div>
                    </div>

                    <div role="group" aria-label="Filter products by category" className="flex flex-wrap gap-2">
                        <button
                            type="button"
                            aria-pressed={localSelectedCategory === "all"}
                            onClick={() => setLocalSelectedCategory("all")}
                            className={chipClass(localSelectedCategory === "all")}
                        >
                            <Package aria-hidden="true" className="h-4 w-4" />
                            All Products
                        </button>
                        {categories.map((category) => {
                            const Icon = category.icon;
                            const isSelected = localSelectedCategory === category.id;
                            return (
                                <button
                                    key={category.id}
                                    type="button"
                                    aria-pressed={isSelected}
                                    onClick={() => setLocalSelectedCategory(category.id)}
                                    className={chipClass(isSelected)}
                                >
                                    <Icon aria-hidden="true" className="h-4 w-4" />
                                    {category.name}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {loading ? (
                    <CardGridSkeleton count={8} />
                ) : loadError ? (
                    <ErrorState onRetry={fetchProducts} />
                ) : filteredProducts.length === 0 ? (
                    <EmptyState title="No products found">Try adjusting your search or filter criteria</EmptyState>
                ) : (
                    <>
                        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
                            {paginatedProducts.map((product) => {
                                const isImageLoaded = loadedImages.has(product.id);
                                const inStock = product.stock > 0;

                                return (
                                    <li
                                        key={product.id}
                                        className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-white transition-shadow hover:shadow-lg"
                                    >
                                        <div className="relative aspect-square overflow-hidden bg-brand-50">
                                            {product.image_url ? (
                                                <>
                                                    {!isImageLoaded && <div aria-hidden="true" className="absolute inset-0 animate-pulse bg-brand-100/70" />}
                                                    <img
                                                        src={product.image_url}
                                                        alt={product.name}
                                                        loading="lazy"
                                                        onLoad={() => handleImageLoad(product.id)}
                                                        className={`h-full w-full object-cover transition-opacity duration-300 ${isImageLoaded ? "opacity-100" : "opacity-0"}`}
                                                    />
                                                </>
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center bg-brand-800">
                                                    <span aria-hidden="true" className="font-serif text-4xl font-semibold text-white/30">
                                                        {product.name.charAt(0).toUpperCase()}
                                                    </span>
                                                </div>
                                            )}

                                            <span className="absolute left-2 top-2 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-brand-800">
                                                {getCategoryDisplayName(product.category)}
                                            </span>
                                        </div>

                                        <div className="flex flex-1 flex-col p-4">
                                            <h2 className="line-clamp-2 font-semibold text-ink">{product.name}</h2>
                                            <p className="mt-1 line-clamp-2 text-sm text-ink-muted">{product.description}</p>

                                            <div className="mt-3 flex items-center justify-between">
                                                <span className="font-serif text-xl font-semibold text-brand-800">
                                                    ₱{product.price.toLocaleString()}
                                                </span>
                                                <span className="flex text-gold-700" aria-hidden="true">
                                                    {Array.from({ length: 5 }).map((_, i) => (
                                                        <Star key={i} className="h-3 w-3 fill-current" />
                                                    ))}
                                                </span>
                                            </div>

                                            <p className={`mt-2 text-xs font-medium ${inStock ? "text-brand-700" : "text-red-700"}`}>
                                                {inStock ? "In Stock" : "Out of Stock"}
                                            </p>

                                            <button
                                                type="button"
                                                className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-lg bg-brand-700 text-sm font-semibold text-white transition-colors hover:bg-brand-800"
                                            >
                                                <ShoppingCart aria-hidden="true" className="h-4 w-4" />
                                                Add to Cart
                                            </button>
                                        </div>
                                    </li>
                                );
                            })}
                        </ul>

                        {filteredProducts.length > itemsPerPage && (
                            <nav aria-label="Product pages" className="mt-10 flex flex-wrap items-center justify-center gap-2">
                                <button
                                    type="button"
                                    onClick={() => handlePageChange(currentPage - 1)}
                                    disabled={currentPage === 1}
                                    className="h-10 rounded-lg border border-line bg-white px-4 text-sm font-medium text-ink hover:border-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    Previous
                                </button>
                                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                                    <button
                                        key={page}
                                        type="button"
                                        aria-current={page === currentPage ? "page" : undefined}
                                        onClick={() => handlePageChange(page)}
                                        className={`h-10 min-w-10 rounded-lg px-3 text-sm font-medium ${
                                            page === currentPage
                                                ? "bg-brand-700 text-white"
                                                : "border border-line bg-white text-ink hover:border-brand-700"
                                        }`}
                                    >
                                        {page}
                                    </button>
                                ))}
                                <button
                                    type="button"
                                    onClick={() => handlePageChange(currentPage + 1)}
                                    disabled={currentPage === totalPages}
                                    className="h-10 rounded-lg border border-line bg-white px-4 text-sm font-medium text-ink hover:border-brand-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    Next
                                </button>
                            </nav>
                        )}

                        <p className="mt-6 text-center text-sm text-ink-muted" aria-live="polite">
                            Showing {paginatedProducts.length} of {filteredProducts.length} products
                        </p>
                    </>
                )}
            </div>
        </section>
    );
}
