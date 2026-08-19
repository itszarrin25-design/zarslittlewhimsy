"use client";
import type {ReactNode} from "react";
import {useRouter} from "next/navigation";

type HistoryBackButtonProps = {
  fallback: string;
  label?: string;
  className?: string;
  children?: ReactNode;
};

export default function HistoryBackButton({
  fallback,
  label = "Back",
  className = "text-link",
  children,
}: HistoryBackButtonProps) {
  const router = useRouter();

  return (
    <button
      type="button"
      className={`history-back ${className}`}
      onClick={() => {
        if (typeof window !== "undefined" && window.history.length > 1) {
          router.back();
        } else {
          router.push(fallback);
        }
      }}
    >
      {children ?? <>← {label}</>}
    </button>
  );
}
