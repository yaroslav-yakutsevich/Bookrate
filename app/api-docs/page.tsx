import type { Metadata } from "next";
import { SwaggerViewer } from "./swagger-viewer";

export const metadata: Metadata = { title: "API documentation" };

export default function ApiDocsPage() {
  return <SwaggerViewer />;
}
