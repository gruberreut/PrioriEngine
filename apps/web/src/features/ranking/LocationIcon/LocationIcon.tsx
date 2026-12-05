import type { ComponentType } from "react";
import { Icon, type IconAssetProps } from "../../../components/Icon/Icon";
import { House } from "../../../assets/icons/House";
import { Handshake } from "../../../assets/icons/Handshake";
import { Globe } from "../../../assets/icons/Globe";
import { LOCATION_LABELS } from "./location";
import type { LocationRequirement } from "../../../types/task";

const ASSETS: Record<LocationRequirement, ComponentType<IconAssetProps>> = {
  home: House,
  "in-person": Handshake,
  anywhere: Globe,
};

export interface LocationIconProps {
  location: LocationRequirement;
  size?: number;
}

export function LocationIcon({ location, size = 16 }: LocationIconProps) {
  return (
    <Icon
      asset={ASSETS[location]}
      label={LOCATION_LABELS[location]}
      size={size}
    />
  );
}
