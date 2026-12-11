"use client";

import Image from "next/image";
import Navbar from "@/components/Navbar";
import { Link, usePathname } from "@/i18n/navigation";
import type { NavCategory } from "@/lib/sanityCategories";
import type { NavDestination } from "@/lib/sanityDestinations";

type SiteHeaderProps = {
  categories?: NavCategory[];
  destinations?: NavDestination[];
};

export default function SiteHeader({ categories = [], destinations = [] }: SiteHeaderProps) {
  const pathname = usePathname();

  if (pathname === "/arrive-before-you-arrive") {
    return (
      <header className="sticky top-0 z-50 w-full bg-white">
        <div className="flex h-20 items-center justify-center xl:h-24">
          <Link href="/" className="inline-flex items-center" aria-label="Adventures Finder">
            <Image
              src="/images/logo-adventures-finder.webp"
              alt="Adventures Finder"
              width={580}
              height={307}
              priority
              className="h-[52px] w-auto sm:h-[60px] xl:h-[76px]"
            />
          </Link>
        </div>
      </header>
    );
  }

  return <Navbar categories={categories} destinations={destinations} />;
}
