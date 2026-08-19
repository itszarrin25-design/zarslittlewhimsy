"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { usePathname, useRouter } from "next/navigation";

type SceneTheme =
  | "home"
  | "shop"
  | "custom"
  | "about"
  | "account"
  | "basket"
  | "track";

type Phase = "idle" | "cover" | "reveal";

function themeFor(path: string): SceneTheme {
  if (path.startsWith("/shop")) return "shop";
  if (path.startsWith("/custom")) return "custom";
  if (path.startsWith("/about")) return "about";
  if (path.startsWith("/account")) return "account";
  if (path.startsWith("/basket") || path.startsWith("/checkout")) return "basket";
  if (path.startsWith("/track")) return "track";
  return "home";
}

const burstPositions: CSSProperties[] = [
  { "--burst-x": "18%", "--burst-y": "27%", "--burst-scale": ".86", "--burst-delay": "40ms" } as CSSProperties,
  { "--burst-x": "72%", "--burst-y": "23%", "--burst-scale": "1.08", "--burst-delay": "130ms" } as CSSProperties,
  { "--burst-x": "38%", "--burst-y": "72%", "--burst-scale": ".78", "--burst-delay": "190ms" } as CSSProperties,
  { "--burst-x": "82%", "--burst-y": "68%", "--burst-scale": ".92", "--burst-delay": "80ms" } as CSSProperties,
];

const twinklePositions: CSSProperties[] = [
  { "--tw-x": "9%", "--tw-y": "61%", "--tw-delay": "80ms" } as CSSProperties,
  { "--tw-x": "27%", "--tw-y": "14%", "--tw-delay": "170ms" } as CSSProperties,
  { "--tw-x": "49%", "--tw-y": "42%", "--tw-delay": "20ms" } as CSSProperties,
  { "--tw-x": "61%", "--tw-y": "80%", "--tw-delay": "220ms" } as CSSProperties,
  { "--tw-x": "91%", "--tw-y": "37%", "--tw-delay": "120ms" } as CSSProperties,
  { "--tw-x": "14%", "--tw-y": "83%", "--tw-delay": "250ms" } as CSSProperties,
  { "--tw-x": "67%", "--tw-y": "12%", "--tw-delay": "55ms" } as CSSProperties,
  { "--tw-x": "84%", "--tw-y": "86%", "--tw-delay": "160ms" } as CSSProperties,
];

export default function PageTransition() {
  const pathname = usePathname();
  const router = useRouter();

  const firstRender = useRef(true);
  const pendingNavigation = useRef(false);
  const navigationTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const finishTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [phase, setPhase] = useState<Phase>("idle");
  const [theme, setTheme] = useState<SceneTheme>("home");
  const [runId, setRunId] = useState(0);

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }

      const target = event.target as HTMLElement | null;
      const anchor = target?.closest("a") as HTMLAnchorElement | null;

      if (
        !anchor ||
        anchor.target === "_blank" ||
        anchor.hasAttribute("download") ||
        anchor.dataset.noPageTransition === "true"
      ) {
        return;
      }

      let url: URL;
      try {
        url = new URL(anchor.href, window.location.href);
      } catch {
        return;
      }

      if (
        url.origin !== window.location.origin ||
        url.pathname.startsWith("/workshop") ||
        pathname.startsWith("/workshop") ||
        (url.pathname === pathname && url.search === window.location.search) ||
        (url.hash && url.pathname === pathname)
      ) {
        return;
      }

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        return;
      }

      event.preventDefault();

      setTheme(themeFor(url.pathname));
      setRunId((value) => value + 1);
      setPhase("cover");
      pendingNavigation.current = true;

      if (navigationTimer.current) clearTimeout(navigationTimer.current);
      navigationTimer.current = setTimeout(() => {
        router.push(`${url.pathname}${url.search}${url.hash}`);
      }, 590);
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [pathname, router]);

  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }

    if (!pendingNavigation.current) return;

    pendingNavigation.current = false;

    requestAnimationFrame(() => {
      requestAnimationFrame(() => setPhase("reveal"));
    });

    if (finishTimer.current) clearTimeout(finishTimer.current);
    finishTimer.current = setTimeout(() => setPhase("idle"), 760);
  }, [pathname]);

  useEffect(
    () => () => {
      if (navigationTimer.current) clearTimeout(navigationTimer.current);
      if (finishTimer.current) clearTimeout(finishTimer.current);
    },
    [],
  );

  return (
    <div
      key={runId}
      className={`zlw-magic-scene zlw-magic-${theme} ${
        phase === "cover"
          ? "is-covering"
          : phase === "reveal"
            ? "is-revealing"
            : ""
      }`}
      aria-hidden="true"
    >
      <div className="zlw-magic-wash" />
      <div className="zlw-magic-glow glow-left" />
      <div className="zlw-magic-glow glow-right" />
      <div className="zlw-magic-glow glow-center" />

      <div className="zlw-magic-mist mist-a" />
      <div className="zlw-magic-mist mist-b" />
      <div className="zlw-magic-mist mist-c" />

      <div className="zlw-magic-flash" />

      <div className="zlw-magic-bursts">
        {burstPositions.map((burstStyle, burstIndex) => (
          <span
            key={`burst-${burstIndex}`}
            className="zlw-spark-burst"
            style={burstStyle}
          >
            {Array.from({ length: 8 }, (_, sparkIndex) => (
              <i
                key={sparkIndex}
                style={
                  {
                    "--spark-angle": `${sparkIndex * 45}deg`,
                    "--spark-delay": `${sparkIndex * 18}ms`,
                  } as CSSProperties
                }
              />
            ))}
          </span>
        ))}
      </div>

      <div className="zlw-magic-twinkles">
        {twinklePositions.map((twinkleStyle, index) => (
          <span key={index} style={twinkleStyle} />
        ))}
      </div>
    </div>
  );
}
