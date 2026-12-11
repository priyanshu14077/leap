// Unsplash photos (Unsplash License). Served through next/image, so visitors only talk to our origin.
// The query string must match images.remotePatterns in next.config.ts exactly.
const u = (id: string) => `https://images.unsplash.com/${id}?auto=format&fit=crop&q=80&w=2400`;

export const PHOTOS = {
  highlands: u("photo-1470071459604-3b5ec3a7fe05"),
  leaves: u("photo-1518173946687-a4c8892bbd9f"),
  greenHills: u("photo-1501854140801-50d01698950b"),
  forestPath: u("photo-1441974231531-c6227db76b6e"),
} as const;
