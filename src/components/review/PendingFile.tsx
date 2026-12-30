"use client";

import { createContext, useContext, useState } from "react";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import type { Design } from "./design";
import type { FindingType } from "@/types/upload";
import type { ExampleKind } from "@/service/uploadService";

type Pending = { design: Design; file: File | ExampleKind; filter?: FindingType } | null;
const PendingContext = createContext<[Pending, Dispatch<SetStateAction<Pending>>] | null>(null);

export function PendingFile({ children }: { children: ReactNode }) {
  const state = useState<Pending>(null);
  return <PendingContext.Provider value={state}>{children}</PendingContext.Provider>;
}

export function usePendingFile() {
  const value = useContext(PendingContext);
  if (!value) throw new Error("Missing file provider");
  return value;
}
