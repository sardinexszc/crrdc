import type { Metadata } from "next";
import { JetBrains_Mono, Manrope } from "next/font/google";
import { SITE_DESCRIPTION, SITE_FULL_NAME, SITE_NAME, SITE_URL } from "@/utils/seo/site";
import "./globals.css";

// Manrope: the default face everywhere (public site, login, portal, error pages).
// JetBrains Mono: small labels and numbering on the public site.
const manrope = Manrope({ variable: "--font-manrope", subsets: ["latin"], display: "swap" });
const jetbrainsMono = JetBrains_Mono({ variable: "--font-jetbrains-mono", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
    metadataBase: new URL(SITE_URL),
    title: {
        default: `${SITE_FULL_NAME} | ${SITE_NAME}`,
        template: `%s | ${SITE_NAME}`,
    },
    description: SITE_DESCRIPTION,
    applicationName: SITE_NAME,
    openGraph: {
        type: "website",
        siteName: `${SITE_NAME}, Central Luzon State University`,
        locale: "en_PH",
        title: `${SITE_FULL_NAME} | ${SITE_NAME}`,
        description: SITE_DESCRIPTION,
    },
    twitter: { card: "summary", title: `${SITE_FULL_NAME} | ${SITE_NAME}`, description: SITE_DESCRIPTION },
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
        <html lang="en" className={`${manrope.variable} ${jetbrainsMono.variable}`}>
            <body className="font-sans antialiased">
                {children}
            </body>
        </html>
    );
}
