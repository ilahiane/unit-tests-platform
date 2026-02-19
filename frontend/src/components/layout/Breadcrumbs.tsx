import React from "react";
import { useLocation } from "react-router-dom";

export default function Breadcrumbs() {
  const loc = useLocation();
  const parts = loc.pathname.split("/").filter(Boolean);
  return (
    <div className="text-xs text-slate-500">
      {parts.map((p, i) => (
        <span key={i}>
          {i > 0 ? " / " : ""}
          {p}
        </span>
      ))}
    </div>
  );
}
