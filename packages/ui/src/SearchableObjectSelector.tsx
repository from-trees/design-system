import { useMemo, useRef, useState, type ReactNode } from "react";
import {
  Autocomplete,
  Button,
  Input,
  Label,
  ListBox,
  ListBoxItem,
  ListLayout,
  Popover,
  SearchField,
  Select,
  SelectValue,
  Virtualizer,
} from "react-aria-components";
import * as stylex from "@stylexjs/stylex";
import { Icon } from "./Icon";
import { useParameterControl } from "./ParameterContext";
import { useThemeStyles } from "./theme";
import { color, metrics } from "./tokens.stylex";

export type SearchableObjectOption = {
  id: string;
  label: string;
  secondaryLabel?: string;
  metadata?: string;
  /** Additional searchable values. Pass each tag or other array entry separately. */
  searchValues?: readonly (string | number | boolean | null | undefined)[];
  /** Decorative image URL or a noninteractive custom preview such as a color swatch. */
  thumbnail?: ReactNode;
  disabled?: boolean;
};

export type SearchableObjectSelectorProps = {
  label?: string;
  value: string | null;
  onChange: (value: string) => void;
  options: readonly SearchableObjectOption[];
  /** Choices such as None or Built-in remain available during search. IDs must be unique across both lists. */
  specialOptions?: readonly SearchableObjectOption[];
  placeholder?: string;
  disabled?: boolean;
};

const styles = stylex.create({
  root: { display: "grid", gap: 6, minWidth: 0, width: "100%" },
  label: { fontSize: metrics.small, color: color.muted, fontWeight: 550 },
  trigger: {
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    width: "100%",
    gap: 8,
    minWidth: 0,
    minHeight: metrics.control,
    paddingBlock: 5,
    paddingInline: 8,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: color.border,
    borderRadius: metrics.radius,
    backgroundColor: { default: color.surface, ":hover": color.hovered },
    color: color.ink,
    fontFamily: "inherit",
    fontSize: metrics.font,
    textAlign: "start",
    cursor: "pointer",
    outline: { default: "none", ":focus-visible": `2px solid ${color.focus}` },
    outlineOffset: 2,
  },
  value: { flexGrow: 1, minWidth: 0 },
  controlIcon: { display: "flex", flexShrink: 0, color: color.muted },
  disabled: { opacity: 0.5, cursor: "not-allowed" },
  invalid: { borderColor: color.danger },
  popover: {
    boxSizing: "border-box",
    width: "max(25rem, var(--trigger-width))",
    maxWidth: "calc(100vw - 16px)",
    overflow: "hidden",
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: color.border,
    borderRadius: metrics.radius,
    backgroundColor: color.surface,
    color: color.ink,
    boxShadow: "0 12px 38px #132b2024",
    zIndex: 300,
  },
  popupContent: {
    display: "flex",
    flexDirection: "column",
    maxHeight: "inherit",
  },
  search: {
    display: "flex",
    flexShrink: 0,
    gap: 8,
    alignItems: "center",
    paddingInline: 10,
    borderBottomWidth: 1,
    borderBottomStyle: "solid",
    borderBottomColor: color.border,
  },
  input: {
    boxSizing: "border-box",
    minWidth: 0,
    width: "100%",
    minHeight: 44,
    paddingInline: 4,
    borderWidth: 0,
    fontFamily: "inherit",
    fontSize: 16,
    backgroundColor: color.surface,
    color: color.ink,
    outline: { default: "none", ":focus-visible": `2px solid ${color.focus}` },
    outlineOffset: -2,
  },
  list: {
    boxSizing: "border-box",
    display: "block",
    minHeight: 0,
    maxHeight: "22rem",
    overflowY: "auto",
    overscrollBehavior: "contain",
    outline: "none",
  },
  row: {
    boxSizing: "border-box",
    display: "flex",
    alignItems: "center",
    gap: 10,
    minWidth: 0,
    minHeight: 44,
    paddingBlock: 5,
    paddingInline: 10,
    cursor: "pointer",
    outline: "none",
    fontSize: metrics.font,
  },
  selected: { backgroundColor: color.subtle },
  focused: {
    backgroundColor: color.hovered,
    outline: `2px solid ${color.focus}`,
    outlineOffset: -2,
  },
  thumbnail: {
    width: 36,
    height: 36,
    flexShrink: 0,
    display: "grid",
    placeItems: "center",
    overflow: "hidden",
    borderRadius: 4,
    backgroundColor: color.subtle,
    color: color.muted,
  },
  thumbnailSmall: { width: 25, height: 25 },
  image: { width: "100%", height: "100%", objectFit: "contain" },
  text: {
    display: "grid",
    flexGrow: 1,
    gap: 2,
    minWidth: 0,
    overflowWrap: "anywhere",
  },
  ellipsis: {
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
    display: "block",
  },
  details: {
    minWidth: 0,
    color: color.ink,
    fontSize: metrics.small,
    display: "grid",
    gap: 1,
  },
  sectionStart: {
    borderBlockStartWidth: 1,
    borderBlockStartStyle: "solid",
    borderBlockStartColor: color.border,
  },
  empty: {
    paddingBlock: 10,
    paddingInline: 12,
    fontSize: metrics.small,
    color: color.muted,
  },
});

const noOptions: readonly SearchableObjectOption[] = [];
const virtualLayout = { estimatedRowSize: 48 };
function normalize(value: string) {
  return value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

function Thumbnail({
  source,
  small,
}: {
  source: SearchableObjectOption["thumbnail"];
  small?: boolean;
}) {
  const [failedUrl, setFailedUrl] = useState<string>();
  return (
    <span
      aria-hidden="true"
      {...stylex.props(styles.thumbnail, small && styles.thumbnailSmall)}
    >
      {typeof source === "string" ? (
        source && failedUrl !== source ? (
          <img
            {...stylex.props(styles.image)}
            src={source}
            alt=""
            loading="lazy"
            decoding="async"
            onError={() => setFailedUrl(source)}
          />
        ) : (
          <Icon name="view" size={16} />
        )
      ) : (
        (source ?? <Icon name="view" size={16} />)
      )}
    </span>
  );
}

function renderOption(
  option: SearchableObjectOption,
  special: boolean,
  startsSection: boolean,
) {
  return (
    <ListBoxItem
      id={option.id}
      textValue={option.label}
      aria-label={[option.label, option.secondaryLabel, option.metadata]
        .filter(Boolean)
        .join(" ")}
      className={({ isFocused, isHovered, isSelected, isDisabled }) =>
        stylex.props(
          styles.row,
          startsSection && styles.sectionStart,
          isSelected && styles.selected,
          (isFocused || isHovered) && styles.focused,
          isDisabled && styles.disabled,
        ).className ?? ""
      }
    >
      {({ isSelected }) => (
        <>
          {(!special || option.thumbnail != null) && (
            <Thumbnail source={option.thumbnail} />
          )}
          <div {...stylex.props(styles.text)}>
            <span>{option.label} </span>
            {(option.secondaryLabel || option.metadata) && (
              <div {...stylex.props(styles.details)}>
                {option.secondaryLabel && <div>{option.secondaryLabel} </div>}
                {option.metadata && <div>{option.metadata}</div>}
              </div>
            )}
          </div>
          {isSelected && (
            <span {...stylex.props(styles.controlIcon)}>
              <Icon name="check" />
            </span>
          )}
        </>
      )}
    </ListBoxItem>
  );
}

export function SearchableObjectSelector({
  label,
  value,
  onChange,
  options,
  specialOptions = noOptions,
  placeholder = "Select an item",
  disabled,
}: SearchableObjectSelectorProps) {
  const parameter = useParameterControl();
  const trigger = useRef<HTMLButtonElement>(null);
  const [portal, setPortal] = useState<Element>();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const theme = useThemeStyles();
  const { optionById, searchIndex, disabledKeys } = useMemo(() => {
    const allOptions = [...specialOptions, ...options];
    return {
      optionById: new Map(allOptions.map((option) => [option.id, option])),
      searchIndex: options.map((option) => ({
        option,
        text: [
          option.label,
          option.secondaryLabel,
          option.metadata,
          ...(option.searchValues ?? []),
        ]
          .filter((field) => field != null)
          .map((field) => normalize(String(field)))
          .join("\n"),
      })),
      disabledKeys: allOptions
        .filter((option) => option.disabled)
        .map((option) => option.id),
    };
  }, [options, specialOptions]);
  const current = value == null ? undefined : optionById.get(value);
  const terms = useMemo(
    () => normalize(query).trim().split(/\s+/).filter(Boolean),
    [query],
  );
  const results = useMemo(
    () =>
      terms.length
        ? searchIndex
            .filter(({ text }) => terms.every((term) => text.includes(term)))
            .map(({ option }) => option)
        : options,
    [options, searchIndex, terms],
  );
  const specialKeys = useMemo(
    () => new Set(specialOptions.map(({ id }) => id)),
    [specialOptions],
  );
  const unavailable = optionById.size === 0;
  const hasMatches = terms.length > 0 && results.length > 0;
  const orderedOptions = useMemo(
    () =>
      hasMatches
        ? [...results, ...specialOptions]
        : [...specialOptions, ...results],
    [hasMatches, results, specialOptions],
  );
  const sectionStartId =
    specialOptions.length && results.length
      ? hasMatches
        ? specialOptions[0].id
        : results[0].id
      : undefined;
  if (!parameter && !label)
    throw new Error("Standalone searchable object selectors require a label.");
  const list = (
    <ListBox
      items={orderedOptions}
      dependencies={[sectionStartId, specialKeys]}
      {...stylex.props(styles.list)}
      aria-label="Choices"
    >
      {(option) =>
        renderOption(
          option,
          specialKeys.has(option.id),
          option.id === sectionStartId,
        )
      }
    </ListBox>
  );
  function changeOpen(next: boolean) {
    setOpen(next);
    if (next) setPortal(trigger.current?.closest("dialog") ?? undefined);
    else setQuery("");
  }
  return (
    <Select
      selectedKey={value}
      onSelectionChange={(key) => {
        if (key != null) onChange(String(key));
      }}
      disabledKeys={disabledKeys}
      isDisabled={disabled || unavailable}
      isInvalid={parameter?.["aria-invalid"]}
      aria-labelledby={parameter?.["aria-labelledby"]}
      aria-describedby={parameter?.["aria-describedby"]}
      isOpen={open}
      onOpenChange={changeOpen}
      {...stylex.props(styles.root)}
    >
      {!parameter && <Label {...stylex.props(styles.label)}>{label}</Label>}
      <Button
        ref={trigger}
        id={parameter?.id}
        {...stylex.props(
          styles.trigger,
          (disabled || unavailable) && styles.disabled,
          parameter?.["aria-invalid"] && styles.invalid,
        )}
      >
        {current &&
          (!specialKeys.has(current.id) || current.thumbnail != null) && (
            <Thumbnail source={current.thumbnail} small />
          )}
        <SelectValue {...stylex.props(styles.value)}>
          {() => (
            <span title={current?.label} {...stylex.props(styles.ellipsis)}>
              {current?.label ??
                (unavailable ? "No items available" : placeholder)}
            </span>
          )}
        </SelectValue>
        <span {...stylex.props(styles.controlIcon)}>
          <Icon name="chevronDown" size={14} />
        </span>
      </Button>
      <Popover
        placement="bottom start"
        offset={5}
        UNSTABLE_portalContainer={portal}
        {...stylex.props(theme, styles.popover)}
      >
        <div
          {...stylex.props(styles.popupContent)}
          onKeyDownCapture={(event) => {
            // Escape dismisses the picker even when SearchField has text to clear.
            if (event.key === "Escape" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              event.stopPropagation();
              changeOpen(false);
            }
          }}
        >
          <Autocomplete inputValue={query} onInputChange={setQuery}>
            <SearchField
              aria-label={`Search ${label ?? "choices"}`}
              autoFocus
              {...stylex.props(styles.search)}
            >
              <span {...stylex.props(styles.controlIcon)}>
                <Icon name="search" />
              </span>
              <Input placeholder="Search…" {...stylex.props(styles.input)} />
            </SearchField>
            {options.length >= 100 ? (
              <Virtualizer layout={ListLayout} layoutOptions={virtualLayout}>
                {list}
              </Virtualizer>
            ) : (
              list
            )}
            {results.length === 0 && (
              <div role="status" {...stylex.props(styles.empty)}>
                {options.length === 0
                  ? "No items available"
                  : "No matching items"}
              </div>
            )}
          </Autocomplete>
        </div>
      </Popover>
    </Select>
  );
}
