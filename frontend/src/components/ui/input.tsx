import * as React from "react";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className = "", ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={
          "w-full h-10 rounded-md border bg-white px-3 text-sm outline-none focus:ring-2 focus:ring-slate-300 " +
          className
        }
        {...props}
      />
    );
  }
);

Input.displayName = "Input";
