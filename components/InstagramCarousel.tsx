"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Layers, Play } from "lucide-react";
import type { AppLocale } from "@/i18n/routing";
import { handle, type Feed } from "@/lib/instagram/config";

const copy = {
  en: { title: "Our latest adventures", followers: "followers", previous: "Previous posts", next: "Next posts", open: "View on Instagram" },
  es: { title: "Nuestras últimas aventuras", followers: "seguidores", previous: "Publicaciones anteriores", next: "Siguientes publicaciones", open: "Ver en Instagram" },
  "fr-ca": { title: "Nos dernières aventures", followers: "abonnés", previous: "Publications précédentes", next: "Publications suivantes", open: "Voir sur Instagram" },
};

export default function InstagramCarousel({ locale }: { locale: AppLocale }) {
  const anchor = useRef<HTMLDivElement>(null);
  const rail = useRef<HTMLDivElement>(null);
  const [feed, setFeed] = useState<Pick<Feed, "posts" | "followers"> | null>(null);
  const [position, setPosition] = useState({ start: 0, visible: 4 });
  const t = copy[locale];

  useEffect(() => {
    const target = anchor.current;
    if (!target) return;
    const controller = new AbortController();
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      fetch("/api/instagram/feed", { signal: controller.signal })
        .then(res => res.status === 200 ? res.json() : null)
        .then(data => { if (data?.posts?.length) setFeed(data); })
        .catch(() => {});
    }, { rootMargin: "800px 0px" });
    observer.observe(target);
    return () => { observer.disconnect(); controller.abort(); };
  }, []);

  useEffect(() => {
    const el = rail.current;
    if (!el || !feed) return;
    function update() {
      if (!el) return;
      const gap = parseFloat(getComputedStyle(el).columnGap);
      const step = el.firstElementChild!.getBoundingClientRect().width + gap;
      const visible = Math.min(feed!.posts.length, Math.round((el.clientWidth + gap) / step));
      const start = Math.max(0, Math.min(feed!.posts.length - visible, Math.round(el.scrollLeft / step)));
      setPosition(prev => prev.start === start && prev.visible === visible ? prev : { start, visible });
    }
    const observer = new ResizeObserver(update);
    observer.observe(el);
    el.addEventListener("scroll", update, { passive: true });
    return () => { observer.disconnect(); el.removeEventListener("scroll", update); };
  }, [feed]);

  function move(direction: number) {
    const el = rail.current;
    if (!el) return;
    const gap = parseFloat(getComputedStyle(el).columnGap);
    el.scrollBy({ left: direction * (el.clientWidth + gap) });
  }

  const count = feed?.posts.length ?? 0;
  const { start, visible } = position;
  const arrow = "grid size-11 place-items-center rounded-full border border-slate-300 bg-white text-[#0a192f] transition enabled:cursor-pointer enabled:hover:border-orange-500 enabled:hover:bg-orange-100 disabled:opacity-35";

  return (
    <div id="instagram" ref={anchor} className="scroll-mt-24">
      {feed && (
        <section aria-labelledby="instagram-title" className="bg-slate-50 py-10 text-[#0a192f] md:py-16">
          <div className="mx-auto max-w-7xl px-6 md:px-10 lg:px-12">
            <div className="mb-6 flex flex-wrap items-center justify-between gap-4 md:mb-8">
              <h2 id="instagram-title" className="text-2xl font-semibold tracking-tight md:text-3xl">{t.title}</h2>
              <a href={"https://www.instagram.com/" + handle + "/"} target="_blank" rel="noopener noreferrer"
                className="group flex items-center gap-3 rounded-xl">
                <span className="grid size-11 place-items-center rounded-[14px] bg-linear-to-tr from-amber-400 via-pink-600 to-purple-700 text-white">
                  <svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                    <rect x="2.5" y="2.5" width="19" height="19" rx="5.5" />
                    <circle cx="12" cy="12" r="4.5" /><circle cx="17.6" cy="6.5" r="1.2" fill="currentColor" stroke="none" />
                  </svg>
                </span>
                <span className="flex flex-col">
                  <span className="font-semibold group-hover:underline">@{handle}</span>
                  {feed.followers != null && <span className="text-sm text-slate-600">{feed.followers.toLocaleString(locale)} {t.followers}</span>}
                </span>
                <ArrowUpRight aria-hidden size={19} />
              </a>
            </div>
            <div id="instagram-posts" ref={rail}
              className="flex snap-x snap-mandatory gap-3 overflow-x-auto overscroll-x-contain motion-safe:scroll-smooth [scrollbar-width:none] md:gap-4 [&::-webkit-scrollbar]:hidden">
              {feed.posts.map((post, index) => (
                <a key={post.href} href={post.href} target="_blank" rel="noopener noreferrer"
                  aria-label={t.open + " · " + (index + 1) + (post.alt ? " · " + post.alt : "")}
                  className="group relative aspect-[4/5] w-[calc(50%_-_6px)] shrink-0 snap-start overflow-hidden rounded-2xl bg-slate-200 focus-visible:outline-4 focus-visible:-outline-offset-4 focus-visible:outline-orange-500 md:w-[calc((100%_-_32px)/3)] lg:w-[calc(25%_-_12px)]">
                  {/* Server-generated WebP thumbnails are already resized and embedded in the cached response. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={post.image} alt="" width={480} height={600} decoding="async" loading="lazy"
                    className="size-full object-cover motion-safe:transition-transform motion-safe:duration-500 motion-safe:group-hover:scale-105" />
                  <span className="absolute right-2 top-2 grid size-8 place-items-center rounded-full bg-black/55 text-white md:right-3 md:top-3">
                    {post.kind === "VIDEO" ? <Play size={14} fill="currentColor" /> :
                      post.kind === "CAROUSEL_ALBUM" ? <Layers size={16} /> : <ArrowUpRight size={17} />}
                  </span>
                </a>
              ))}
            </div>
            {count > visible && (
              <div className="mt-5 flex items-center justify-center gap-5">
                <button type="button" className={arrow} aria-label={t.previous} aria-controls="instagram-posts" disabled={start === 0} onClick={() => move(-1)}><ChevronLeft size={22} /></button>
                <div className="h-1 w-24 overflow-hidden rounded-full bg-slate-200" aria-hidden>
                  <div className="h-full rounded-full bg-orange-500 motion-safe:transition-transform"
                    style={{ width: (100 * visible / count) + "%", transform: "translateX(" + (100 * start / visible) + "%)" }} />
                </div>
                <button type="button" className={arrow} aria-label={t.next} aria-controls="instagram-posts" disabled={start + visible >= count} onClick={() => move(1)}><ChevronRight size={22} /></button>
              </div>
            )}
          </div>
        </section>
      )}
    </div>
  );
}
