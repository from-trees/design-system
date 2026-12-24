import { Fragment } from "react";
import { MenuControls, type MenuControlGroup } from "./MenuControls";
import { layout, gap } from "./utilities";
import {
  MenuTrigger,
  DialogTrigger,
  Dialog,
  Menu,
  MenuItem,
  Popover,
  Separator,
  Text,
  Button as AriaButton,
} from "react-aria-components";
import * as stylex from "@stylexjs/stylex";
import { color, metrics } from "./tokens.stylex";
import { Icon, type IconName } from "./Icon";
import { Button } from "./Button";
import { useThemeStyles } from "./theme";
export type Action = {
  id: string;
  label: string;
  icon?: IconName;
  onAction: () => void;
  disabled?: boolean;
  destructive?: boolean;
  separatorBefore?: boolean;
};
const touch = "@media (pointer: coarse)";
const styles = stylex.create({
  split: { display: "inline-flex", alignItems: "stretch" },
  defaultAction: {
    borderStartEndRadius: 0,
    borderEndEndRadius: 0,
    whiteSpace: "nowrap",
  },
  disclosure: {
    borderStartStartRadius: 0,
    borderEndStartRadius: 0,
    borderInlineStartColor: color.border,
  },
  unavailable: { opacity: 0.5, cursor: "not-allowed" },
  primary: {
    backgroundColor: { default: color.accent, ":hover": color.accentHover },
    color: color.onAccent,
    borderColor: "transparent",
  },
  labeledTrigger: { width: "auto", paddingInline: 10, gap: 6 },
  helpTrigger: { width: "auto", minWidth: metrics.control, paddingInline: 6 },
  triggerContents: { display: "flex", alignItems: "center", gap: 4 },
  trigger: {
    boxSizing: "border-box",
    margin: 0,
    textTransform: "none",
    fontFamily: "inherit",
    fontSize: "inherit",
    fontWeight: 550,
    lineHeight: 1.3,
    display: "inline-flex",
    alignItems: "center",
    justifyContent: "center",
    minHeight: { default: metrics.control, [touch]: 44 },
    minWidth: { default: null, [touch]: 44 },
    width: { default: metrics.control, [touch]: 44 },
    padding: 0,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: color.border,
    borderRadius: metrics.radius,
    color: color.ink,
    backgroundColor: { default: color.surface, ":hover": color.hovered },
    cursor: "pointer",
    outline: { default: "none", ":focus-visible": `2px solid ${color.focus}` },
    outlineOffset: 3,
  },
  popover: {
    backgroundColor: color.surface,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: color.border,
    borderRadius: 9,
    boxShadow: "0 12px 38px #132b2024",
    minWidth: 210,
    maxWidth: "calc(100vw - 24px)",
    maxHeight: "min(420px, var(--available-height))",
    overflow: "auto",
    padding: 5,
    zIndex: 100,
  },
  menu: { outline: "none" },
  item: {
    display: "flex",
    alignItems: "center",
    gap: 10,
    minHeight: 36,
    paddingBlock: 8,
    paddingInline: 10,
    borderRadius: 5,
    outline: "none",
    cursor: "pointer",
    fontSize: metrics.font,
  },
  focused: { backgroundColor: color.hovered },
  disabled: { opacity: 0.45, cursor: "not-allowed" },
  danger: { color: color.danger },
  separator: {
    height: 1,
    borderWidth: 0,
    backgroundColor: color.border,
    marginBlock: 5,
  },
  controlsPopover: { minWidth: "min(300px, calc(100vw - 24px))" },
  controlDialog: { outline: "none" },
  actionButton: {
    width: "100%",
    justifyContent: "flex-start",
    borderWidth: 0,
    fontWeight: 400,
  },
  group: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" },
});
export function MenuButton({
  defaultActionId,
  includeDefaultInMenu = false,
  splitStatus,
  busy = false,
  isDisabled = false,
  variant,
  label = "Actions",
  icon = "more",
  text,
  actions,
  controlGroups = [],
}: {
  /** Show this action directly and reserve the menu for alternatives. */
  defaultActionId?: string;
  /** Include the direct command in workflows that require a complete menu. */
  includeDefaultInMenu?: boolean;
  /** Replace only the direct action with a disabled status, keeping the menu active. */
  splitStatus?: string;
  busy?: boolean;
  isDisabled?: boolean;
  variant?: "primary" | "secondary";
  label?: string;
  icon?: IconName | null;
  text?: string;
  actions: readonly Action[];
  controlGroups?: readonly MenuControlGroup[];
}) {
  const theme = useThemeStyles();
  const direct = splitStatus
    ? { label: splitStatus, disabled: true, onAction: undefined }
    : actions.find((action) => action.id === defaultActionId);
  const locked = busy || isDisabled;
  const alternatives =
    direct && !splitStatus && !includeDefaultInMenu
      ? actions.filter((a) => a.id !== defaultActionId)
      : actions;
  const trigger = (
    <AriaButton
      aria-label={label}
      isDisabled={locked}
      {...stylex.props(
        locked && styles.unavailable,
        styles.trigger,
        variant === "primary" && styles.primary,
        !!direct && styles.disclosure,
        !direct && !!text && styles.labeledTrigger,
        !text && icon === "help" && styles.helpTrigger,
      )}
    >
      <span title={label} {...stylex.props(styles.triggerContents)}>
        {!direct && icon && <Icon name={icon} size={18} />}
        {!direct && text && <span>{text}</span>}
        {(direct || text || (icon && icon !== "more")) && (
          <Icon name="chevronDown" size={12} />
        )}
      </span>
    </AriaButton>
  );
  // Interactive controls need normal Tab/radio-group navigation, not nested
  // widgets inside ARIA menuitems. Action-only menus keep their existing model.
  const menu = controlGroups.length ? (
    <DialogTrigger>
      {trigger}
      <Popover
        placement="bottom end"
        offset={6}
        {...stylex.props(theme, styles.popover, styles.controlsPopover)}
      >
        <Dialog aria-label={label} {...stylex.props(styles.controlDialog)}>
          {({ close }) => (
            <>
              <div
                role="group"
                aria-label={`${label} actions`}
                {...stylex.props(layout.stack, gap.none)}
              >
                {alternatives.map((action) => (
                  <Fragment key={action.id}>
                    {action.separatorBefore && (
                      <Separator {...stylex.props(styles.separator)} />
                    )}
                    <AriaButton
                      isDisabled={locked || action.disabled}
                      onPress={() => {
                        close();
                        action.onAction();
                      }}
                      {...stylex.props(
                        styles.trigger,
                        styles.item,
                        styles.actionButton,
                        action.destructive && styles.danger,
                        action.disabled && styles.disabled,
                      )}
                    >
                      {action.icon && <Icon name={action.icon} />}{" "}
                      {action.label}
                    </AriaButton>
                  </Fragment>
                ))}
              </div>
              {controlGroups.map((group) => (
                <MenuControls key={group.id} group={group} />
              ))}
            </>
          )}
        </Dialog>
      </Popover>
    </DialogTrigger>
  ) : (
    <MenuTrigger>
      {trigger}
      <Popover
        placement="bottom end"
        offset={6}
        {...stylex.props(theme, styles.popover)}
      >
        <Menu
          aria-label={label}
          disabledKeys={alternatives
            .filter((a) => locked || a.disabled)
            .map((a) => a.id)}
          {...stylex.props(styles.menu)}
        >
          {alternatives.map((action) => (
            <Fragment key={action.id}>
              {action.separatorBefore && (
                <Separator {...stylex.props(styles.separator)} />
              )}
              <MenuItem
                id={action.id}
                textValue={action.label}
                onAction={action.onAction}
                className={({ isFocused, isDisabled }) =>
                  stylex.props(
                    styles.item,
                    isFocused && styles.focused,
                    isDisabled && styles.disabled,
                    action.destructive && styles.danger,
                  ).className ?? ""
                }
              >
                {action.icon && <Icon name={action.icon} />}
                <Text slot="label">{action.label}</Text>
              </MenuItem>
            </Fragment>
          ))}
        </Menu>
      </Popover>
    </MenuTrigger>
  );
  if (!direct) return menu;
  if (!alternatives.length && !controlGroups.length)
    return (
      <Button
        variant={variant}
        busy={busy}
        isDisabled={locked || direct.disabled}
        onPress={direct.onAction}
      >
        {direct.label}
      </Button>
    );
  return (
    <div
      role="group"
      aria-label={label}
      aria-busy={busy || undefined}
      {...stylex.props(styles.split)}
    >
      <AriaButton
        isDisabled={locked || direct.disabled}
        onPress={direct.onAction}
        {...stylex.props(
          styles.trigger,
          styles.labeledTrigger,
          variant === "primary" && styles.primary,
          styles.defaultAction,
          (locked || direct.disabled) && styles.unavailable,
        )}
      >
        {direct.label}
        {busy && <span aria-hidden="true">…</span>}
      </AriaButton>
      {menu}
    </div>
  );
}
export function ActionGroup({
  actions,
  primaryId,
  label = "More actions",
}: {
  actions: readonly Action[];
  primaryId?: string;
  label?: string;
}) {
  const primary = actions.find((a) => a.id === primaryId);
  const overflow = actions.filter((a) => a.id !== primary?.id);
  return (
    <div {...stylex.props(styles.group)}>
      {actions.length <= 2 ? (
        actions.map((a) => (
          <Button
            key={a.id}
            icon={a.icon}
            onPress={a.onAction}
            isDisabled={a.disabled}
            variant={
              a.destructive
                ? "danger"
                : a.id === primaryId
                  ? "primary"
                  : "secondary"
            }
          >
            {a.label}
          </Button>
        ))
      ) : (
        <>
          {primary && (
            <Button
              icon={primary.icon}
              onPress={primary.onAction}
              isDisabled={primary.disabled}
              variant="primary"
            >
              {primary.label}
            </Button>
          )}
          <MenuButton label={label} actions={overflow} />
        </>
      )}
    </div>
  );
}
