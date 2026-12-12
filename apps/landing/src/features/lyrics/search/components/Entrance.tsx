import type { ReactNode } from "react";

import { clsx } from "clsx";

import { entrance, stagger } from "../utils/motion";

export function Entrance({
  index,
  step,
  className,
  children,
}: {
  index: number;
  step?: number;
  className: string;
  children: ReactNode;
}) {
  return (
    <div className={clsx(entrance, className)} style={stagger(index, step)}>
      {children}
    </div>
  );
}
