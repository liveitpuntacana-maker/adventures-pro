import "server-only";
import { get } from "node:https";
import sharp from "sharp";
import { revalidateTag, unstable_cache } from "next/cache";
import { accountId, appId, handle, redirectUri, type Feed, type Post } from "./config";
import { markRevoked, readConnection, saveConnection } from "./storage";

const graph = "https://graph.facebook.com/v27.0/";
const feedTag = "af-instagram-feed";
type Media = {
  media_type: Post["kind"];
  media_url?: string;
  thumbnail_url?: string;
  permalink: string;
  timestamp: string;
  alt_text?: string;
};

export class AccessDenied extends Error {}

// Meta requires a GET with the app secret. Keep the URL out of Next's fetch logs and cache.
function exchange(code: string): Promise<string> {
  const query = new URLSearchParams({
    client_id: appId, client_secret: process.env.INSTAGRAM_APP_SECRET!.trim(),
    code, redirect_uri: redirectUri,
  });
  return new Promise((resolve, reject) => {
    const fail = () => reject(new Error("Meta exchange failed"));
    get(graph + "oauth/access_token?" + query, { signal: AbortSignal.timeout(9000) }, res => {
      let body = "";
      res.setEncoding("utf8");
      res.on("data", chunk => { body += chunk; });
      res.on("error", fail);
      res.on("end", () => {
        try {
          const token = JSON.parse(body).access_token;
          if (res.statusCode === 200 && typeof token === "string" && token) resolve(token);
          else fail();
        } catch { fail(); }
      });
    }).on("error", fail);
  });
}

async function query(token: string, id: string, fields: string) {
  const res = await fetch(graph + id + "?fields=" + encodeURIComponent(fields), {
    headers: { Authorization: "Bearer " + token },
    signal: AbortSignal.timeout(9000), cache: "no-store", redirect: "error",
  });
  const result = await res.json();
  if (res.status === 401 || result.error?.code === 190) throw new AccessDenied();
  if (!res.ok || result.error) throw new Error("Instagram query failed");
  return result;
}

async function preview(media: Media): Promise<Post> {
  const link = new URL(media.permalink);
  if (link.protocol !== "https:" || !["instagram.com", "www.instagram.com"].includes(link.hostname)
      || link.username || link.password || link.port || !/^\/(?:[\w.]+\/)?(?:p|reels?|tv)\/[\w-]+\/?$/.test(link.pathname)) {
    throw new Error("Invalid post link");
  }
  const src = new URL((media.media_type === "VIDEO" ? media.thumbnail_url : media.media_url) || "");
  if (src.protocol !== "https:" || src.port || src.username || src.password ||
      !/\.(cdninstagram\.com|fbcdn\.net)$/.test(src.hostname)) throw new Error("Invalid image host");

  const res = await fetch(src, { cache: "no-store", redirect: "error", signal: AbortSignal.timeout(7000) });
  if (!res.ok || !res.body || !/^image\/(jpeg|webp|png|avif)/i.test(res.headers.get("content-type") || "")) {
    throw new Error("Missing preview");
  }
  const chunks: Uint8Array[] = [];
  let size = 0;
  const reader = res.body.getReader();
  while (true) {
    const { done, value: chunk } = await reader.read();
    if (done) break;
    size += chunk.length;
    if (size > 8_000_000) {
      await reader.cancel();
      throw new Error("Oversized preview");
    }
    chunks.push(chunk);
  }
  const image = await sharp(Buffer.concat(chunks), { limitInputPixels: 25_000_000 })
    .rotate().resize(480, 600, { fit: "cover" }).webp({ quality: 75 }).toBuffer();
  return {
    href: link.origin + link.pathname, kind: media.media_type,
    image: "data:image/webp;base64," + image.toString("base64"),
    alt: media.alt_text?.trim().slice(0, 180) || "",
  };
}

async function snapshot(token: string): Promise<Feed> {
  const fields = "id,username,followers_count,media.limit(8){media_type,media_url,thumbnail_url,permalink,timestamp,alt_text}";
  const profile = await query(token, accountId, fields);
  if (profile.id !== accountId || profile.username !== handle) throw new AccessDenied();
  if (!Array.isArray(profile.media?.data)) throw new Error("Missing Instagram media");
  const media: Media[] = profile.media.data.slice(0, 8);
  media.sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp));
  const posts: Post[] = [];
  // Limit concurrent decodes, skip individual broken covers, and never fetch video files.
  for (let i = 0; i < media.length; i += 3) {
    const batch = await Promise.allSettled(media.slice(i, i + 3).map(preview));
    for (const item of batch) if (item.status === "fulfilled") posts.push(item.value);
  }
  if (media.length && !posts.length) throw new Error("No usable covers");
  return { updated: Date.now(), followers: profile.followers_count, posts };
}

export async function connect(code: string) {
  const token = await exchange(code);
  const feed = await snapshot(token);
  const { client_business_id: businessId } = await query(token, "me", "client_business_id");
  if (!businessId) throw new AccessDenied();
  await saveConnection(token, businessId);
  revalidateTag(feedTag, { expire: 0 });
  return feed.posts.length;
}

// This project uses the original App Router cache. Cache only the public result,
// without passing a token as a cache key or querying the CMS for each visitor.
export const cachedFeed = unstable_cache(async () => {
  const connection = await readConnection();
  if (!connection) return null;
  try {
    return await snapshot(connection.token);
  } catch (error) {
    if (error instanceof AccessDenied) {
      await markRevoked(connection.rev);
      return null;
    }
    throw error;
  }
}, [feedTag, accountId], { revalidate: 21600, tags: [feedTag] });
