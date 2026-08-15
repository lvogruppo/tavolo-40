import { useEffect } from "react";

export function usePageMeta(pathname: string) {
  useEffect(() => {
    const href = `${window.location.origin}${pathname}`;
    let canonical = document.querySelector('link[rel="canonical"]') as HTMLLinkElement | null;
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.rel = "canonical";
      document.head.appendChild(canonical);
    }
    canonical.href = href;
  }, [pathname]);
}
