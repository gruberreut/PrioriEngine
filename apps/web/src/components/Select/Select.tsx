import { useEffect, useId, useRef, useState } from "react";
import { Sheet } from "../Sheet/Sheet";
import { Skeleton } from "../Skeleton/Skeleton";
import { useIsWideContainer } from "./useIsWideContainer";
import styles from "./Select.module.css";

export interface SelectOption {
  label: string;
  value: string;
}

export interface SelectProps {
  options: SelectOption[];
  value: string | undefined;
  onChange: (value: string | undefined) => void;
  label: string;
  placeholder?: string;
  /**
   * The user must pick an option. The placeholder is then only a hint, not a choice that clears the value,
   * and the field shows `requiredMessage` once the user closes it without a pick or the form is checked
   * (`form.checkValidity()`).
   */
  required?: boolean;
  /** Defaults to "<label> is required". */
  requiredMessage?: string;
  /** Called with whether a required option is picked: on mount, then whenever that changes. */
  onValidityChange?: (isValid: boolean) => void;
  /** An error the form or the server found, such as a value it can't use. Shown in place of `requiredMessage`. */
  error?: string;
  disabled?: boolean;
  /** Renders skeleton rows in place of the option list. */
  loading?: boolean;
  /** Shown in place of the option list when there are no rows and `loading` is false. */
  emptyTitle?: string;
  emptyDescription?: string;
}

interface Row {
  value: string | undefined;
  label: string;
}

export function Select({
  options,
  value,
  onChange,
  label,
  placeholder,
  required = false,
  requiredMessage = `${label} is required`,
  onValidityChange,
  error,
  disabled = false,
  loading = false,
  emptyTitle = "Nothing to choose from",
  emptyDescription,
}: SelectProps) {
  const [open, setOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(0);
  const [isRequiredErrorRevealed, setIsRequiredErrorRevealed] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const listboxId = useId();
  const labelId = `${listboxId}-label`;
  const errorId = `${listboxId}-error`;
  const isDesktop = useIsWideContainer(containerRef);

  // Unless the field is required, a placeholder is also a real selectable row
  // (clearing the value), not just a hint shown while nothing is picked.
  const rows: Row[] =
    placeholder !== undefined && !required ? [{ value: undefined, label: placeholder }, ...options] : options;

  const selected = options.find((opt) => opt.value === value);
  const displayLabel = selected?.label ?? placeholder;

  const isValid = !required || selected !== undefined;
  const shownError = error ?? (isRequiredErrorRevealed && !isValid ? requiredMessage : undefined);

  const lastReportedValidity = useRef<boolean | null>(null);
  useEffect(() => {
    if (lastReportedValidity.current === isValid) return;
    lastReportedValidity.current = isValid;
    onValidityChange?.(isValid);
  }, [isValid, onValidityChange]);

  function openMenu() {
    if (disabled) return;
    const currentIndex = rows.findIndex((row) => row.value === value);
    setHighlightedIndex(currentIndex >= 0 ? currentIndex : 0);
    setOpen(true);
  }

  function closeMenu() {
    setOpen(false);
    triggerRef.current?.focus();
  }

  /** Closes the menu without a pick, which reveals a required field's error. */
  function dismissMenu({ returnFocus }: { returnFocus: boolean }) {
    setIsRequiredErrorRevealed(true);
    if (returnFocus) {
      closeMenu();
    } else {
      setOpen(false);
    }
  }

  function handleSelect(row: Row) {
    onChange(row.value);
    closeMenu();
  }

  // Desktop only - the mobile Sheet manages its own Escape/backdrop dismissal.
  useEffect(() => {
    if (!open || !isDesktop) return;

    function handlePointerDown(event: PointerEvent) {
      if (!containerRef.current?.contains(event.target as Node)) {
        dismissMenu({ returnFocus: false });
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      switch (event.key) {
        case "Escape":
          event.preventDefault();
          dismissMenu({ returnFocus: true });
          break;
        case "ArrowDown":
          event.preventDefault();
          setHighlightedIndex((i) => Math.min(i + 1, rows.length - 1));
          break;
        case "ArrowUp":
          event.preventDefault();
          setHighlightedIndex((i) => Math.max(i - 1, 0));
          break;
        case "Enter":
        case " ": {
          event.preventDefault();
          const row = rows[highlightedIndex];
          if (row) handleSelect(row);
          break;
        }
        case "Tab":
          dismissMenu({ returnFocus: false });
          break;
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, isDesktop, rows, highlightedIndex]);

  function renderOptionList(touch: boolean) {
    if (loading) {
      return (
        <div className={styles.skeletonList} aria-hidden="true">
          <Skeleton width="70%" height="12px" />
          <Skeleton width="45%" height="12px" />
          <Skeleton width="60%" height="12px" />
        </div>
      );
    }

    if (rows.length === 0) {
      return (
        <div className={styles.empty}>
          <div className={styles.emptyTitle}>{emptyTitle}</div>
          {emptyDescription && <div className={styles.emptyDescription}>{emptyDescription}</div>}
        </div>
      );
    }

    return (
      <ul className={styles.optionList} role="listbox" id={listboxId} aria-labelledby={labelId}>
        {rows.map((row, index) => {
          const isSelected = row.value === value;
          return (
            <li
              key={row.value ?? "__placeholder__"}
              id={`${listboxId}-option-${index}`}
              role="option"
              aria-selected={isSelected}
              className={[
                styles.option,
                touch ? styles.optionTouch : "",
                isSelected ? styles.optionSelected : "",
                !touch && index === highlightedIndex ? styles.optionHighlighted : "",
              ]
                .filter(Boolean)
                .join(" ")}
              onClick={() => handleSelect(row)}
              onMouseEnter={() => !touch && setHighlightedIndex(index)}
            >
              <span className={styles.optionLabel}>{row.label}</span>
              {isSelected && (
                <svg className={styles.check} width="14" height="14" viewBox="0 0 14 14" aria-hidden="true">
                  <path
                    d="M2.5 7.5L5.5 10.5L11.5 3.5"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              )}
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className={styles.container} ref={containerRef}>
      <span className={styles.label} id={labelId}>
        {label}
      </span>
      <button
        type="button"
        ref={triggerRef}
        className={[styles.trigger, shownError ? styles.triggerError : ""].filter(Boolean).join(" ")}
        disabled={disabled}
        onClick={() => (open ? dismissMenu({ returnFocus: true }) : openMenu())}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-labelledby={labelId}
        aria-invalid={shownError ? true : undefined}
        aria-describedby={shownError ? errorId : undefined}
        aria-controls={open ? listboxId : undefined}
        aria-activedescendant={
          open && isDesktop ? `${listboxId}-option-${highlightedIndex}` : undefined
        }
      >
        <span className={[styles.value, !selected ? styles.placeholder : ""].filter(Boolean).join(" ")}>
          {displayLabel}
        </span>
        <svg
          className={[styles.caret, open ? styles.caretOpen : ""].filter(Boolean).join(" ")}
          width="10"
          height="10"
          viewBox="0 0 10 10"
          aria-hidden="true"
        >
          <path
            d="M2 3.5L5 6.5L8 3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>
      {/* Lets the browser's form check (form.checkValidity()) reach this field, touched or not. */}
      <input
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        required={required}
        value={selected ? selected.value : ""}
        onChange={() => {}}
        onInvalid={(event) => {
          event.preventDefault();
          setIsRequiredErrorRevealed(true);
        }}
      />
      {shownError && (
        <span id={errorId} className={styles.error}>
          {shownError}
        </span>
      )}

      {open && isDesktop && <div className={styles.menu}>{renderOptionList(false)}</div>}

      {open && !isDesktop && (
        <Sheet open={open} onClose={() => dismissMenu({ returnFocus: true })} title={label}>
          {renderOptionList(true)}
        </Sheet>
      )}
    </div>
  );
}
