"use client";

import { useState, useEffect } from "react";
import { Search, Filter, ShoppingCart, Star, Eye, Package, Droplets, Shield, Wrench, Apple, Sprout } from "lucide-react";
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
    {
        id: "seeds",
        name: "Seeds",
        icon: Sprout,
        color: "from-green-500 to-emerald-600",
    },
    {
        id: "fertilizer",
        name: "Fertilizer",
        icon: Droplets,
        color: "from-blue-500 to-cyan-600",
    },
    {
        id: "pesticide",
        name: "Pesticides",
        icon: Shield,
        color: "from-red-500 to-rose-600",
    },
    {
        id: "equipment",
        name: "Equipment",
        icon: Wrench,
        color: "from-orange-500 to-amber-600",
    },
    {
        id: "produce",
        name: "Produce",
        icon: Apple,
        color: "from-purple-500 to-violet-600",
    },
];

// Cache for products data
const productsCache = {
    data: null as Product[] | null,
    timestamp: 0,
    ttl: 5 * 60 * 1000, // 5 minutes cache
};

export default function Products({ selectedCategory }: ProductsProps) {
    const [products, setProducts] = useState<Product[]>([]);
    const [filteredProducts, setFilteredProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState("");
    const [sortBy, setSortBy] = useState("name");
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage] = useState(20);
    const [localSelectedCategory, setLocalSelectedCategory] = useState(selectedCategory);

    useEffect(() => {
        fetchProducts();
    }, []);

    useEffect(() => {
        filterProducts();
    }, [searchTerm, localSelectedCategory, products, sortBy]);

    useEffect(() => {
        setCurrentPage(1);
    }, [searchTerm, localSelectedCategory, sortBy]);

    const fetchProducts = async () => {
        try {
            // Check if we have valid cached data
            const now = Date.now();
            if (productsCache.data && (now - productsCache.timestamp) < productsCache.ttl) {
                console.log("Using cached products data");
                setProducts(productsCache.data);
                setLoading(false);
                return;
            }

            console.log("Fetching fresh products data from Supabase");
            const { data, error } = await supabase
                .from("products")
                .select("*")
                .eq("is_active", true)
                .order("created_at", { ascending: false });

            if (error) throw error;

            const productsData = data || [];

            // Update cache
            productsCache.data = productsData;
            productsCache.timestamp = now;

            setProducts(productsData);
        } catch (error) {
            console.error("Error fetching products:", error);
            // If there's an error but we have cached data, use it
            if (productsCache.data) {
                console.log("Using cached data due to error");
                setProducts(productsCache.data);
            }
        } finally {
            setLoading(false);
        }
    };

    const filterProducts = () => {
        // Always create a new array to avoid mutation issues
        let filtered = [...products];

        // Filter by category
        if (localSelectedCategory !== "all") {
            filtered = filtered.filter((p) => p.category === localSelectedCategory);
        }

        // Filter by search term
        if (searchTerm) {
            filtered = filtered.filter(
                (p) =>
                    p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                    p.description?.toLowerCase().includes(searchTerm.toLowerCase())
            );
        }

        // Sort products - creating a new sorted array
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
    };

    const getPaginatedProducts = () => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        return filteredProducts.slice(startIndex, endIndex);
    };

    const totalPages = Math.ceil(filteredProducts.length / itemsPerPage);

    const getCategoryColor = (category: string) => {
        const colors = {
            seeds: "bg-green-100 text-green-700",
            fertilizer: "bg-blue-100 text-blue-700",
            pesticide: "bg-red-100 text-red-700",
            equipment: "bg-orange-100 text-orange-700",
            produce: "bg-purple-100 text-purple-700",
        };
        return colors[category as keyof typeof colors] || "bg-gray-100 text-gray-700";
    };

    if (loading) {
        return (
            <section id="products-list" className="py-8 bg-white">
                <div className="container mx-auto px-6">
                    <div className="flex items-center justify-center py-20">
                        <div className="text-center">
                            <img
                                src="/images/logo.gif"
                                alt="Loading..."
                                className="w-25 h-25 sm:w-30 sm:h-30 mx-auto mb-4"
                            />
                        </div>
                    </div>
                </div>
            </section>
        );
    }

    return (
        <div className="bg-gradient-to-b from-gray-50 to-white">
            <div className="container mx-auto px-6">
                {/* Search, Filter & Categories */}
                <div className="bg-white/90 backdrop-blur-md border border-gray-200 rounded-3xl p-8 mb-8 shadow-xl mt-8">
                    {/* Search and Filter Bar */}
                    <div className="flex flex-col lg:flex-row gap-4 mb-8">
                        {/* Search */}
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

                        {/* Sort */}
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

                    {/* Categories */}
                    <div>
                
                        <div className="flex flex-wrap gap-3 justify-center">
                            <button
                                onClick={() => setLocalSelectedCategory("all")}
                                className={`px-6 py-3 rounded-full text-sm font-medium transition-all duration-300 flex items-center gap-2 shadow-lg hover:shadow-xl transform hover:scale-105 ${localSelectedCategory === "all"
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
                                        className={`px-6 py-3 rounded-full text-sm font-medium transition-all duration-300 flex items-center gap-2 shadow-lg hover:shadow-xl transform hover:scale-105 ${isSelected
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
                </div>

                {/* Products Grid */}
                <section id="products-list" className="py-8">
                    <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 mb-8">
                        {getPaginatedProducts().map((product) => (
                            <div
                                key={product.id}
                                className="bg-white/90 backdrop-blur-sm rounded-2xl shadow-lg hover:shadow-xl transition-all duration-300 group overflow-hidden border border-gray-200 hover:scale-105"
                            >
                                {/* Product Image */}
                                <div className="relative h-40 bg-gray-100 overflow-hidden">
                                    {product.image_url ? (
                                        <img
                                            src={product.image_url}
                                            alt={product.name}
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                                        />
                                    ) : (
                                        <div className="w-full h-full bg-gradient-to-br from-[#1e6508] to-[#fbd502] flex items-center justify-center">
                                            <span className="text-white font-bold text-xl">
                                                {product.name.charAt(0).toUpperCase()}
                                            </span>
                                        </div>
                                    )}

                                    {/* Category Badge */}
                                    <div className="absolute top-2 left-2">
                                        <span className={`px-2 py-1 rounded text-xs font-medium ${getCategoryColor(product.category)}`}>
                                            {product.category}
                                        </span>
                                    </div>

                                    {/* Stock Badge */}
                                    <div className="absolute top-2 right-2">
                                        <span className={`px-2 py-1 rounded text-xs font-medium ${product.stock > 0 ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700"
                                            }`}>
                                            {product.stock > 0 ? "In Stock" : "Out of Stock"}
                                        </span>
                                    </div>
                                </div>

                                {/* Product Info */}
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
                        ))}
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
                                        onClick={() => setCurrentPage(currentPage - 1)}
                                        disabled={currentPage === 1}
                                        className="px-3 py-2 border border-gray-300 text-gray-700 rounded-md hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                                    >
                                        Previous
                                    </button>

                                    {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                                        <button
                                            key={page}
                                            onClick={() => setCurrentPage(page)}
                                            className={`px-3 py-2 rounded-md text-sm transition-all duration-200 ${page === currentPage
                                                ? "bg-[#1e6508] text-white"
                                                : "border border-gray-300 text-gray-700 hover:bg-gray-50"
                                                }`}
                                        >
                                            {page}
                                        </button>
                                    ))}

                                    <button
                                        onClick={() => setCurrentPage(currentPage + 1)}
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
                        Showing {getPaginatedProducts().length} of {filteredProducts.length} products
                    </div>
                </section>
            </div>
        </div>
    );
}