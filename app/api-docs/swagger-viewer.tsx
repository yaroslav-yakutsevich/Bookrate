"use client";

import Script from "next/script";
import { useEffect, useState } from "react";

declare global {
  interface Window {
    SwaggerUIBundle?: (config: Record<string, unknown>) => void;
  }
}

/** Swagger UI is loaded from /public/swagger-ui (package swagger-ui-dist), so it works offline. */
export function SwaggerViewer() {
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!ready || !window.SwaggerUIBundle) return;
    window.SwaggerUIBundle({
      url: "/api/openapi.json",
      dom_id: "#swagger-ui",
      deepLinking: true,
      persistAuthorization: true,
      tryItOutEnabled: true,
    });
  }, [ready]);

  return (
    <div className="swagger-host bg-white text-black">
      {/* eslint-disable-next-line @next/next/no-css-tags -- vendor stylesheet, only needed (and mounted) on this page */}
      <link rel="stylesheet" href="/swagger-ui/swagger-ui.css" />
      <Script src="/swagger-ui/swagger-ui-bundle.js" strategy="afterInteractive" onReady={() => setReady(true)} />
      <div id="swagger-ui" className="mx-auto max-w-6xl" />
    </div>
  );
}
