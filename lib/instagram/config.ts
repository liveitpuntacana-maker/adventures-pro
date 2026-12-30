export const handle = "adventuresfinder1";
export const accountId = "17841457581282895";
export const appId = "3754546724705447";
export const configId = "1510959264321421";
export const origin = "https://www.adventuresfinder.com";
export const redirectUri = origin + "/api/instagram/callback";

export type Post = {
  href: string;
  image: string;
  kind: "IMAGE" | "VIDEO" | "CAROUSEL_ALBUM";
  alt: string;
};

export type Feed = {
  updated: number;
  followers?: number;
  posts: Post[];
};
