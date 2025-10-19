"use client";

import { useState, useEffect } from "react";
import Header from "../components/common/header";
import Footer from "../components/common/footer";
import ProductsHero from "../components/products/hero";
import Products from "../components/products/products";

export default function ProductsPage() {
    const [loading, setLoading] = useState(true);
    const [selectedCategory, setSelectedCategory] = useState("all");

    useEffect(() => {
        const timer = setTimeout(() => setLoading(false), 1500);
        return () => clearTimeout(timer);
    }, []);

    if (loading) {
        return (
            <div className="fixed inset-0 flex items-center justify-center hero-gradient z-50">
                <img
                    src="/images/logo.gif"
                    alt="Loading..."
                    className="w-32 h-32 sm:w-40 sm:h-40"
                />
            </div>
        );
    }

    return (
        <main className="min-h-screen flex flex-col">
            <Header />
            <ProductsHero />
            <Products selectedCategory={selectedCategory} />
            <Footer />
        </main>
    );
}
