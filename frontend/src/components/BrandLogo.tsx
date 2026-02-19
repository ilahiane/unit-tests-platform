// frontend/src/components/BrandLogo.tsx
import React from "react";
import logoUrl from "../assets/logo-even.png";

type Props = {
  className?: string;
  size?: "sm" | "md" | "lg";
};

export default function BrandLogo({ className = "", size = "md" }: Props) {
  const h = size === "sm" ? "h-8" : size === "lg" ? "h-12" : "h-10";

  return (
    <img
      src={logoUrl}
      alt="AVEN Academy Lamzibri"
      className={`${h} w-auto drop-shadow-sm select-none ${className}`}
      draggable={false}
    />
  );
}
