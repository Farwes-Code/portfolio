"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  type AnchorHTMLAttributes,
  type MouseEvent,
  type ReactNode,
} from "react";
import { gsap, prefersReducedMotion } from "@/lib/motion";
import { useLenis } from "./SmoothScroll";

const COLS = 14;
const ROWS = 8;

const TransitionContext = createContext<(href: string) => void>(() => {});
export const useTransitionNav = () => useContext(TransitionContext);

/** Pixel grid that assembles to cover the page, then dissolves on the new route. */
export function TransitionProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const gridRef = useRef<HTMLDivElement>(null);
  const busy = useRef(false);
  const pending = useRef(false);
  const lenisRef = useLenis();

  const cells = () => gridRef.current?.querySelectorAll<HTMLElement>("[data-cell]") ?? [];

  const navigate = useCallback(
    (href: string) => {
      const [path, hash] = href.split("#");
      if ((path === "" || path === pathname) && hash) {
        const el = document.getElementById(hash);
        if (el) lenisRef?.current?.scrollTo(el, { offset: -40, duration: 1.4 });
        history.replaceState(null, "", `#${hash}`);
        return;
      }
      if (path === pathname) return;
      if (busy.current) return;
      if (prefersReducedMotion()) {
        router.push(href);
        return;
      }
      busy.current = true;
      pending.current = true;
      gsap.set(gridRef.current, { visibility: "visible" });
      gsap.fromTo(
        cells(),
        { opacity: 0, scale: 0.6 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.28,
          ease: "power2.out",
          stagger: { amount: 0.45, from: "random" },
          onComplete: () => router.push(href),
        },
      );
    },
    [pathname, router, lenisRef],
  );

  // When the new route has rendered, dissolve the grid.
  useEffect(() => {
    if (!pending.current) return;
    pending.current = false;
    gsap.to(cells(), {
      opacity: 0,
      scale: 0.6,
      duration: 0.3,
      delay: 0.1,
      ease: "power2.in",
      stagger: { amount: 0.5, from: "random" },
      onComplete: () => {
        gsap.set(gridRef.current, { visibility: "hidden" });
        busy.current = false;
      },
    });
  }, [pathname]);

  return (
    <TransitionContext.Provider value={navigate}>
      {children}
      <div
        ref={gridRef}
        aria-hidden
        className="pointer-events-none fixed inset-0 z-[70] grid"
        style={{
          visibility: "hidden",
          gridTemplateColumns: `repeat(${COLS}, 1fr)`,
          gridTemplateRows: `repeat(${ROWS}, 1fr)`,
        }}
      >
        {Array.from({ length: COLS * ROWS }, (_, i) => (
          <div key={i} data-cell className="bg-zinc-900 opacity-0" style={{ margin: "-0.5px" }} />
        ))}
      </div>
    </TransitionContext.Provider>
  );
}

type Props = AnchorHTMLAttributes<HTMLAnchorElement> & {
  href: string;
  children: ReactNode;
  ref?: React.Ref<HTMLAnchorElement>;
  [key: `data-${string}`]: string | undefined;
};

/** Internal link that plays the pixel transition. External links render as plain anchors. */
export function TLink({ href, children, onClick, ...rest }: Props) {
  const navigate = useTransitionNav();
  const external = /^(https?:|mailto:|tel:)/.test(href) || href.endsWith(".pdf");
  if (external) {
    return (
      <a href={href} target={href.startsWith("mailto:") ? undefined : "_blank"} rel="noreferrer" onClick={onClick} {...rest}>
        {children}
      </a>
    );
  }
  const handle = (e: MouseEvent<HTMLAnchorElement>) => {
    onClick?.(e);
    if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    navigate(href);
  };
  return (
    <Link href={href} onClick={handle} {...rest}>
      {children}
    </Link>
  );
}
