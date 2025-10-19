import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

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
        <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
            <head>
                <link
                    rel="stylesheet"
                    href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.5.0/css/all.min.css"
                    integrity="sha512-bxK1oPq1s4T/7YQMgUdXclxEqmNslLxMEsxWZC82tq0gft4lqSeQzOyFbS5K8PYXAgKZdk2gQvmU9SOykbDsLQ=="
                    crossOrigin="anonymous"
                    referrerPolicy="no-referrer"
                />
            </head>
            <body className="font-sans antialiased">
                {children}
            </body>
        </html>
    );
}
