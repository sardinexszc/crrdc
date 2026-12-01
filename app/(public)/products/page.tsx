"use client";

import { useState } from "react";
import Header from "../components/common/header";
import Footer from "../components/common/footer";
import ProductsHero from "../components/products/hero";
import Products from "../components/products/products";

export default function ProductsPage() {
    const [selectedCategory] = useState("all");

    return (
        <main className="flex min-h-screen flex-col bg-canvas">
            <Header />
            <ProductsHero />
            <Products selectedCategory={selectedCategory} />
            <Footer />
        </main>
    );
}
