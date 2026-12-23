import { readEnv } from "@/lib/env";

interface PhotoContext {
  params: Promise<{ name: string }>;
}

/** Hosts' photos live behind the API. Serving them here lets the app resize them like any other. */
export async function GET(_: Request, { params }: PhotoContext): Promise<Response> {
  const { name } = await params;
  if (!/^[0-9a-f]{32}\.jpg$/.test(name)) return new Response(null, { status: 404 });
  const photo = await fetch(new URL(`/v1/photos/${name}`, readEnv().API_URL));
  if (!photo.ok) return new Response(null, { status: photo.status === 404 ? 404 : 502 });
  return new Response(photo.body, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
