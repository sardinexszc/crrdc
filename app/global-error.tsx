"use client";

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html>
      <body>
        <div className="min-h-screen w-full bg-gray-50 flex items-center justify-center p-6">
          <div className="text-center">
            <h1 className="text-5xl md:text-7xl lg:text-8xl font-extrabold tracking-tight text-gray-900">
              Page Maintenance
            </h1>
            <p className="mt-4 text-gray-600 text-base md:text-lg">
              This page is temporarily unavailable.
            </p>
            <button
              onClick={reset}
              className="mt-8 px-5 py-2 rounded-lg bg-gray-900 text-white hover:bg-gray-800"
            >
              Try Again
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}
