import type { ComponentType } from "react";
import { Icon, type IconAssetProps } from "../Icon/Icon";
import styles from "./ActionButton.module.css";

export interface ActionButtonProps {
  iconAsset: ComponentType<IconAssetProps>;
  /** Names the button, also when it isn't shown. */
  label: string;
  color?: string;
  showLabel?: boolean;
  disabled?: boolean;
  onClick?: () => void;
}

export function ActionButton({ iconAsset, label, color, showLabel = false, disabled = false, onClick }: ActionButtonProps) {
  return (
    <button
      type="button"
      className={`${styles.actionButton} ${showLabel ? styles.withLabel : ""}`}
      style={color && !disabled ? { backgroundColor: color, borderColor: color } : undefined}
      aria-label={label}
      disabled={disabled}
      onClick={(e) => {
        e.stopPropagation();
        onClick?.();
      }}
    >
      <span className={styles.actionIcon}>
        <Icon asset={iconAsset} label={label} size={24} />
      </span>
      {showLabel && <span className={styles.actionLabel}>{label}</span>}
    </button>
  );
}
