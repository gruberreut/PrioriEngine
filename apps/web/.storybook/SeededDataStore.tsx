import { useState, type ReactNode } from "react";
import { QueryClientProvider, type QueryKey } from "@tanstack/react-query";
import { action } from "storybook/actions";
import { createQueryClient } from "../src/data/core/queryClient";

export interface SeededDataStoreProps {
  seed: [queryKey: QueryKey, data: unknown][];
  children: ReactNode;
}

function createSeededClient(seed: SeededDataStoreProps["seed"]) {
  const client = createQueryClient({ onTechnicalError: action("technical error") });
  for (const [queryKey, data] of seed) client.setQueryData(queryKey, data);
  return client;
}

export function SeededDataStore({ seed, children }: SeededDataStoreProps) {
  const [client] = useState(() => createSeededClient(seed));
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}
