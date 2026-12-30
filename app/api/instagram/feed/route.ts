import { cachedFeed } from "@/lib/instagram/sync";

export const maxDuration = 60;

export async function GET() {
  try {
    const feed = await cachedFeed();
    if (feed?.posts.length && Date.now() - feed.updated < 24 * 60 * 60 * 1000) {
      return Response.json({ posts: feed.posts, followers: feed.followers }, {
        headers: { "Cache-Control": "public, max-age=60, s-maxage=300, stale-while-revalidate=60" },
      });
    }
  } catch {
    // A temporary storage outage must not break the homepage.
  }
  return new Response(null, { status: 204, headers: { "Cache-Control": "public, max-age=0, s-maxage=30" } });
}
