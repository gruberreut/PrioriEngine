import type { Decorator } from "@storybook/react-vite";
import { SeededDataStore, type SeededDataStoreProps } from "./SeededDataStore";

// For stories of pages that read the client data store
// (documentation/techDesign/client-data-store/lld.md § 10). Each story gets its
// own client, filled from its `dataStore.seed` parameter, so it needs no API.

export interface DataStoreParameters {
  dataStore: Pick<SeededDataStoreProps, "seed">;
}

export const withDataStore: Decorator = (Story, { parameters }) => (
  <SeededDataStore seed={(parameters as DataStoreParameters).dataStore.seed}>
    <Story />
  </SeededDataStore>
);
