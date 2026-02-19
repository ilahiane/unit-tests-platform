import * as React from "react";
import { Input } from "../ui/input";
import { Button } from "../ui/button";

export function DataTableToolbar({
  value,
  onChange,
  onReset,
  rightSlot,
  placeholder = "Rechercher...",
}: {
  value: string;
  onChange: (v: string) => void;
  onReset?: () => void;
  rightSlot?: React.ReactNode;
  placeholder?: string;
}) {
  return (
    <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
      <div className="flex items-center gap-2 w-full md:w-auto">
        <div className="w-full md:w-80">
          <Input value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
        </div>
        {onReset && (
          <Button variant="outline" onClick={onReset}>
            Reset
          </Button>
        )}
      </div>
      {rightSlot && <div className="flex items-center justify-end gap-2">{rightSlot}</div>}
    </div>
  );
}
