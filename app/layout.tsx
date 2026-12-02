import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Manrope, Source_Serif_4 } from "next/font/google";
import "./globals.css";

const inter = Inter({ variable: "--font-inter", subsets: ["latin"], display: "swap" });
const sourceSerif = Source_Serif_4({
    variable: "--font-source-serif",
    subsets: ["latin"],
    display: "swap",
});
// Manrope: all text on the public site, the login page and the staff portal.
// JetBrains Mono: small labels and numbering on the public site.
// Inter: fallback face (all current pages use Manrope).
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"], display: "swap" });
const jetbrainsMono = JetBrains_Mono({ variable: "--font-jetbrains-mono", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
    title: "Crops and Resources Research and Development Center",
    description: "Official CRRDC Website",
    icons: {
        icon: "/images/crrdc_ico.ico",
    },
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en" className={`${inter.variable} ${sourceSerif.variable} ${manrope.variable} ${jetbrainsMono.variable}`}>
            <body className="font-sans antialiased">
                {children}
            </body>
        </html>
    );
}
