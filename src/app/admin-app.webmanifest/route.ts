import { adminManifestJson } from "@/lib/manifest";

export function GET() {
  return new Response(JSON.stringify(adminManifestJson()), {
    headers: { "Content-Type": "application/manifest+json; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
