"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, ArrowUpDown, ShoppingCart, Star, Package, Wheat, Sprout, Ticket, Apple } from "lucide-react";
import { CardGridSkeleton, EmptyState, ErrorState } from "../common/states";
import { supabase } from "@/utils/supabase/client";

export interface Product {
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
    /** First list from the server page, so products are in the initial HTML. */
    initialProducts?: Product[];
    initialError?: boolean;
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

export default function Products({ selectedCategory, initialProducts, initialError = false }: ProductsProps) {
    const hasInitial = initialProducts !== undefined;
    const [products, setProducts] = useState<Product[]>(initialProducts ?? []);
    // Same default view as filterProducts (all categories, sorted by name), so the
    // server HTML and the first browser render match.
    const [filteredProducts, setFilteredProducts] = useState<Product[]>(() =>
        [...(initialProducts ?? [])].sort((a, b) => a.name.localeCompare(b.name))
    );
    const [loading, setLoading] = useState(!hasInitial);
    const [loadError, setLoadError] = useState(initialError);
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
        if (hasInitial) {
            if (!initialError) {
                productsCache.data = initialProducts ?? [];
                productsCache.timestamp = Date.now();
            }
            return;
        }
        fetchProducts();
        // Runs once on mount; later loads come from the retry button.
        // eslint-disable-next-line react-hooks/exhaustive-deps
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
                ? "border-moss-950 bg-moss-950 text-white"
                : "border-moss-950/10 bg-white/70 text-moss-950 backdrop-blur hover:bg-white"
        }`;

    return (
        <section className="flex-1 py-12 md:py-16">
            <div className="mx-auto max-w-6xl px-5 lg:px-8">
                {/* Search, sort & categories */}
                <div className="mb-10 space-y-5">
                    <div className="flex flex-col gap-3 sm:flex-row">
                        <div className="relative flex-1">
                            <label htmlFor="product-search" className="sr-only">Search products</label>
                            <Search aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-moss-700" />
                            <input
                                id="product-search"
                                type="search"
                                placeholder="Search products..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="h-12 w-full rounded-full border border-moss-950/10 bg-white/70 pl-12 pr-4 text-moss-950 placeholder:text-moss-700/60 focus:border-moss-700 focus:outline-none focus:ring-2 focus:ring-moss-700/20"
                            />
                        </div>

                        <div className="relative sm:w-56">
                            <label htmlFor="product-sort" className="sr-only">Sort products</label>
                            <ArrowUpDown aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-moss-700" />
                            <select
                                id="product-sort"
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                                className="h-12 w-full appearance-none rounded-full border border-moss-950/10 bg-white/70 pl-11 pr-4 text-sm text-moss-950 focus:border-moss-700 focus:outline-none focus:ring-2 focus:ring-moss-700/20"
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
                                        className="group flex flex-col overflow-hidden rounded-[1.75rem] glass transition-transform duration-300 hover:-translate-y-0.5"
                                    >
                                        <div className="relative aspect-square overflow-hidden bg-sage-100">
                                            {product.image_url ? (
                                                <>
                                                    {!isImageLoaded && <div aria-hidden="true" className="absolute inset-0 animate-pulse bg-sage-200/70" />}
                                                    <img
                                                        src={product.image_url}
                                                        alt={product.name}
                                                        loading="lazy"
                                                        onLoad={() => handleImageLoad(product.id)}
                                                        className={`h-full w-full object-cover transition-opacity duration-300 ${isImageLoaded ? "opacity-100" : "opacity-0"}`}
                                                    />
                                                </>
                                            ) : (
                                                <div className="flex h-full w-full items-center justify-center bg-moss-900">
                                                    <span aria-hidden="true" className="text-4xl font-semibold tracking-tight text-white/30">
                                                        {product.name.charAt(0).toUpperCase()}
                                                    </span>
                                                </div>
                                            )}

                                            <span className="absolute left-2 top-2 rounded-full border border-white/40 bg-white/25 backdrop-blur-md px-2.5 py-1 text-xs font-medium text-white">
                                                {getCategoryDisplayName(product.category)}
                                            </span>
                                        </div>

                                        <div className="flex flex-1 flex-col p-4">
                                            <h2 className="line-clamp-2 font-semibold text-moss-950">{product.name}</h2>
                                            <p className="mt-1 line-clamp-2 text-sm text-moss-700">{product.description}</p>

                                            <div className="mt-3 flex items-center justify-between">
                                                <span className="text-xl font-semibold tracking-tight text-moss-900">
                                                    ₱{product.price.toLocaleString("en-PH")}
                                                </span>
                                                <span className="flex text-moss-700" aria-hidden="true">
                                                    {Array.from({ length: 5 }).map((_, i) => (
                                                        <Star key={i} className="h-3 w-3 fill-current" />
                                                    ))}
                                                </span>
                                            </div>

                                            <p className={`mt-2 text-xs font-medium ${inStock ? "text-moss-700" : "text-red-700"}`}>
                                                {inStock ? "In Stock" : "Out of Stock"}
                                            </p>

                                            <button
                                                type="button"
                                                className="mt-4 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-full bg-moss-950 text-sm font-medium text-white transition-colors hover:bg-moss-900"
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
                                    className="h-10 rounded-full border border-moss-950/10 bg-white/70 px-4 text-sm font-medium text-moss-950 hover:border-moss-950/30 disabled:cursor-not-allowed disabled:opacity-50"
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
                                                ? "bg-moss-950 text-white"
                                                : "border border-moss-950/10 bg-white text-moss-950 hover:border-moss-950/30"
                                        }`}
                                    >
                                        {page}
                                    </button>
                                ))}
                                <button
                                    type="button"
                                    onClick={() => handlePageChange(currentPage + 1)}
                                    disabled={currentPage === totalPages}
                                    className="h-10 rounded-full border border-moss-950/10 bg-white/70 px-4 text-sm font-medium text-moss-950 hover:border-moss-950/30 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                    Next
                                </button>
                            </nav>
                        )}

                        <p className="mt-6 text-center text-sm text-moss-700" aria-live="polite">
                            Showing {paginatedProducts.length} of {filteredProducts.length} products
                        </p>
                    </>
                )}
            </div>
        </section>
    );
}
