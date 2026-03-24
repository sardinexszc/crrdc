"use client";

import { useCallback, useEffect, useState } from "react";
import { Search, Filter, ShoppingCart, Star, Package, Droplets, Shield, Wrench, Apple, Sprout, UtensilsCrossed } from "lucide-react";
import { supabase } from "@/utils/supabase/client";
import { inventorySupabase } from "@/utils/supabase/inventory-client";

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
    { id: "seeds", name: "Seeds", icon: Sprout, color: "from-green-500 to-emerald-600" },
    { id: "rice", name: "Rice", icon: Droplets, color: "from-blue-500 to-cyan-600" },
    { id: "unhulled_rice", name: "Unhulled Rice", icon: Shield, color: "from-red-500 to-rose-600" },
    { id: "token", name: "Token", icon: Wrench, color: "from-orange-500 to-amber-600" },
    { id: "produce", name: "Produce", icon: Apple, color: "from-purple-500 to-violet-600" },
    { id: "seed_inventory", name: "Seed Inventory", icon: Sprout, color: "from-lime-500 to-green-600" },
    { id: "food_product", name: "Food Products", icon: UtensilsCrossed, color: "from-amber-500 to-orange-600" },
];

const productsCache = {
    data: null as Product[] | null,
    timestamp: 0,
    ttl: 5 * 60 * 1000,
};

const normalizeSeed = (s: Record<string, unknown>): Product => ({
    id: `seed_${s.id}`,
    name: s.name as string,
    description: s.category === "vegetable"
        ? (s.unit_label as string | null) ?? ""
        : [
            s.price_per_kg != null ? `₱${(s.price_per_kg as number).toLocaleString()}/kg` : null,
            s.price_per_half_cavan != null ? `₱${(s.price_per_half_cavan as number).toLocaleString()}/½ cavan` : null,
            s.price_per_cavan != null ? `₱${(s.price_per_cavan as number).toLocaleString()}/cavan` : null,
          ].filter(Boolean).join(" · "),
    category: "seed_inventory",
    price: s.category === "vegetable"
        ? (s.price_per_unit as number | null) ?? 0
        : (s.price_per_kg as number | null) ?? 0,
    stock: s.stock as number,
    image_url: "",
    is_active: true,
    created_at: s.created_at as string,
});

const normalizeFoodProduct = (p: Record<string, unknown>): Product => ({
    id: `food_${p.id}`,
    name: p.name as string,
    description: "",
    category: "food_product",
    price: p.price as number,
    stock: p.stock as number,
    image_url: "",
    is_active: true,
    created_at: p.created_at as string,
});

export default function Products({ selectedCategory }: ProductsProps) {
    const [products, setProducts] = useState<Product[]>([]);
    const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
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
            const now = Date.now();

            if (productsCache.data && (now - productsCache.timestamp) < productsCache.ttl) {
                setProducts(productsCache.data);
                setLoading(false);
                return;
            }

            const [productsRes, seedsRes, foodRes] = await Promise.all([
                supabase.from("products").select("*").eq("is_active", true).order("created_at", { ascending: false }),
                inventorySupabase.from("seeds").select("id,name,category,price_per_kg,price_per_half_cavan,price_per_cavan,price_per_unit,unit_label,stock,created_at").eq("is_for_sale", true).eq("is_active", true).order("name"),
                inventorySupabase.from("food_products").select("id,name,category,price,stock,created_at").eq("is_for_sale", true).eq("is_active", true).order("name"),
            ]);

            if (productsRes.error) throw productsRes.error;

            const normalizedSeeds: Product[] = (seedsRes.data || []).map(normalizeSeed);
            const normalizedFood: Product[] = (foodRes.data || []).map(normalizeFoodProduct);
            const combined: Product[] = [...(productsRes.data || []), ...normalizedSeeds, ...normalizedFood];

            productsCache.data = combined;
            productsCache.timestamp = now;
            setProducts(combined);
        } catch (error) {
            console.error("Error fetching products:", error);
            if (productsCache.data) {
                setProducts(productsCache.data);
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

    const getCategoryColor = (category: string) => {
        const colors: Record<string, string> = {
            seeds: "bg-green-100 text-green-700",
            rice: "bg-blue-100 text-blue-700",
            unhulled_rice: "bg-red-100 text-red-700",
            token: "bg-orange-100 text-orange-700",
            produce: "bg-purple-100 text-purple-700",
            seed_inventory: "bg-lime-100 text-lime-700",
            food_product: "bg-amber-100 text-amber-700",
        };
        return colors[category] ?? "bg-gray-100 text-gray-700";
    };

    const getCategoryDisplayName = (category: string) => {
        const names: Record<string, string> = {
            seeds: "Seeds",
            rice: "Rice",
            unhulled_rice: "Unhulled Rice",
            token: "Token",
            produce: "Produce",
            seed_inventory: "Seed Inventory",
            food_product: "Food Product",
        };
        return names[category] ?? category;
    };

    if (loading) {
        return (
            <section className="py-8 bg-gradient-to-b from-gray-50 to-white min-h-screen">
                <div className="container mx-auto px-6">
                    <div className="flex items-center justify-center py-20">
                        <div className="text-center">
                            <img
                                src="/images/logo.gif"
                                alt="Loading..."
                                className="w-25 h-25 sm:w-30 sm:h-30 mx-auto mb-4"
                            />
                            <p className="text-gray-600 font-medium">Loading products...</p>
                        </div>
                    </div>
                </div>
            </section>
        );
    }

    const paginatedProducts = getPaginatedProducts();

    return (
        <div className="bg-gradient-to-b from-gray-50 to-white min-h-screen">
            <div className="container mx-auto px-6">
                {/* Search, Filter & Categories */}
                <div className="bg-white/90 backdrop-blur-md border border-gray-200 rounded-3xl p-8 mb-8 shadow-xl mt-8">
                    <div className="flex flex-col lg:flex-row gap-4 mb-8">
                        <div className="flex-1 relative">
                            <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                            <input
                                type="text"
                                placeholder="Search products..."
                                value={searchTerm}
                                onChange={(e) => setSearchTerm(e.target.value)}
                                className="w-full pl-12 pr-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1e6508] focus:border-transparent bg-white/80 backdrop-blur-sm text-gray-700 placeholder-gray-500"
                            />
                        </div>

                        <div className="flex items-center gap-3">
                            <Filter className="w-5 h-5 text-gray-600" />
                            <select
                                value={sortBy}
                                onChange={(e) => setSortBy(e.target.value)}
                                className="px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#1e6508] text-sm bg-white/80 backdrop-blur-sm text-gray-700 min-w-[180px]"
                            >
                                <option value="name">Sort by Name</option>
                                <option value="price-low">Price: Low to High</option>
                                <option value="price-high">Price: High to Low</option>
                                <option value="newest">Newest First</option>
                            </select>
                        </div>
                    </div>

                    <div className="flex flex-wrap gap-3 justify-center">
                        <button
                            onClick={() => setLocalSelectedCategory("all")}
                            className={`px-6 py-3 rounded-full text-sm font-medium transition-all duration-300 flex items-center gap-2 shadow-lg hover:shadow-xl transform hover:scale-105 ${
                                localSelectedCategory === "all"
                                    ? "bg-gradient-to-r from-[#1e6508] to-[#2d7a0f] text-white shadow-xl"
                                    : "bg-white/90 backdrop-blur-sm text-gray-700 hover:bg-gray-50 border border-gray-200 hover:border-gray-300"
                            }`}
                        >
                            <Package className="w-4 h-4" />
                            All Products
                        </button>
                        {categories.map((category) => {
                            const Icon = category.icon;
                            const isSelected = localSelectedCategory === category.id;
                            return (
                                <button
                                    key={category.id}
                                    onClick={() => setLocalSelectedCategory(category.id)}
                                    className={`px-6 py-3 rounded-full text-sm font-medium transition-all duration-300 flex items-center gap-2 shadow-lg hover:shadow-xl transform hover:scale-105 ${
                                        isSelected
                                            ? `bg-gradient-to-r ${category.color} text-white shadow-xl`
                                            : "bg-white/90 backdrop-blur-sm text-gray-700 hover:bg-gray-50 border border-gray-200 hover:border-gray-300"
                                    }`}
                                >
                                    <Icon className="w-4 h-4" />
                                    {category.name}
                                </button>
                            );
                        })}
                    </div>
                </div>

                {/* Products Grid */}
                <section className="py-8">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 mb-8">
                        {paginatedProducts.map((product) => {
                            const isImageLoaded = loadedImages.has(product.id);
                            
                            return (
                                <div
                                    key={product.id}
                                    className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 group overflow-hidden border border-gray-200 hover:scale-105"
                                >
                                    <div className="relative h-40 bg-gray-100 overflow-hidden">
                                        {product.image_url ? (
                                            <>
                                                {!isImageLoaded && (
                                                    <div className="absolute inset-0 bg-gradient-to-r from-gray-200 via-gray-300 to-gray-200 animate-pulse">
                                                        <div className="w-full h-full flex items-center justify-center">
                                                            <div className="w-8 h-8 border-4 border-gray-400 border-t-transparent rounded-full animate-spin"></div>
                                                        </div>
                                                    </div>
                                                )}
                                                <img
                                                    src={product.image_url}
                                                    alt={product.name}
                                                    loading="lazy"
                                                    onLoad={() => handleImageLoad(product.id)}
                                                    className={`w-full h-full object-cover group-hover:scale-105 transition-all duration-300 ${
                                                        isImageLoaded ? 'opacity-100' : 'opacity-0'
                                                    }`}
                                                />
                                            </>
                                        ) : (
                                            <div className="w-full h-full bg-gradient-to-br from-[#1e6508] to-[#fbd502] flex items-center justify-center">
                                                <span className="text-white font-bold text-xl">
                                                    {product.name.charAt(0).toUpperCase()}
                                                </span>
                                            </div>
                                        )}

                                        <div className="absolute top-2 left-2 z-10">
                                            <span className={`px-2 py-1 rounded text-xs font-medium ${getCategoryColor(product.category)}`}>
                                                {getCategoryDisplayName(product.category)}
                                            </span>
                                        </div>

                                        <div className="absolute top-2 right-2 z-10">
                                            <span className={`px-2 py-1 rounded text-xs font-medium ${
                                                product.stock > 0 ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                                            }`}>
                                                {product.stock > 0 ? "In Stock" : "Out of Stock"}
                                            </span>
                                        </div>
                                    </div>

                                    <div className="p-3">
                                        <h3 className="text-sm font-medium text-gray-900 mb-2 line-clamp-2">
                                            {product.name}
                                        </h3>
                                        <p className="text-gray-500 text-xs mb-3 line-clamp-2">
                                            {product.description}
                                        </p>
                                        <div className="flex items-center justify-between mb-3">
                                            <div className="text-lg font-bold text-[#1e6508]">
                                                ₱{product.price.toLocaleString()}
                                            </div>
                                            <div className="flex items-center text-yellow-500">
                                                <Star className="w-3 h-3 fill-current" />
                                                <Star className="w-3 h-3 fill-current" />
                                                <Star className="w-3 h-3 fill-current" />
                                                <Star className="w-3 h-3 fill-current" />
                                                <Star className="w-3 h-3 fill-current" />
                                            </div>
                                        </div>
                                        <button className="w-full bg-[#1e6508] hover:bg-[#2a8f0c] text-white py-2 px-3 rounded-md text-sm font-medium transition-all duration-200 flex items-center justify-center gap-1">
                                            <ShoppingCart className="w-4 h-4" />
                                            Add to Cart
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Empty State */}
                    {filteredProducts.length === 0 && (
                        <div className="text-center py-12">
                            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                                <Search className="w-8 h-8 text-gray-400" />
                            </div>
                            <h3 className="text-lg font-medium text-gray-900 mb-2">No products found</h3>
                            <p className="text-gray-600">Try adjusting your search or filter criteria</p>
                        </div>
                    )}

                    {/* Pagination */}
                    {filteredProducts.length > itemsPerPage && (
                        <div className="flex justify-center mt-8">
                            <div className="bg-white/80 backdrop-blur-sm rounded-2xl p-4 shadow-lg">
                                <div className="flex items-center space-x-2">
                                    <button
                                        onClick={() => handlePageChange(currentPage - 1)}
                                        disabled={currentPage === 1}
                                        className="px-3 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                                    >
                                        Previous
                                    </button>

                                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                                        <button
                                            key={page}
                                            onClick={() => handlePageChange(page)}
                                            className={`px-3 py-2 rounded-md text-sm transition-all duration-200 ${
                                                page === currentPage
                                                    ? "bg-[#1e6508] text-white"
                                                    : "border border-gray-300 text-gray-700 hover:bg-gray-50"
                                            }`}
                                        >
                                            {page}
                                        </button>
                                    ))}

                                    <button
                                        onClick={() => handlePageChange(currentPage + 1)}
                                        disabled={currentPage === totalPages}
                                        className="px-3 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                                    >
                                        Next
                                    </button>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Results Info */}
                    <div className="text-center mt-6 text-gray-600 text-sm">
                        Showing {paginatedProducts.length} of {filteredProducts.length} products
                    </div>
                </section>
            </div>
        </div>
    );
}