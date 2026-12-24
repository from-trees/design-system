import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  ModalOverlay,
  Modal,
  Dialog as AriaDialog,
  Heading,
} from "react-aria-components";
import * as stylex from "@stylexjs/stylex";
import { color, metrics } from "./tokens.stylex";
import { Button } from "./Button";
import { useThemeStyles } from "./theme";
export type OverlayProps = {
  title: string;
  description?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  children: ReactNode;
  footer?: ReactNode;
  headerActions?: ReactNode;
  dismissible?: boolean;
};
export type DialogProps = OverlayProps & {
  size?: "default" | "tall" | "fullscreen" | "workflow";
};
export type SidePanelProps = OverlayProps & {
  workspace?: { expanded: boolean; render: (panel: ReactNode) => ReactNode };
  size?: "default" | "workflow" | "wide-workflow" | "fullscreen";
};
export type NavigableSidePanelProps = SidePanelProps & {
  pageKey: string;
  depth?: number;
  back?: { label: string; onPress: () => void };
};
const fadeIn = stylex.keyframes({ from: { opacity: 0 }, to: { opacity: 1 } });
const fadeOut = stylex.keyframes({ from: { opacity: 1 }, to: { opacity: 0 } });
const slideIn = stylex.keyframes({
  from: { transform: "translateX(100%)" },
  to: { transform: "translateX(0)" },
});
const slideOut = stylex.keyframes({
  from: { transform: "translateX(0)" },
  to: { transform: "translateX(100%)" },
});
const forwardPage = stylex.keyframes({
  from: { transform: "translateX(24px)", opacity: 0.65 },
  to: { transform: "translateX(0)", opacity: 1 },
});
const backPage = stylex.keyframes({
  from: { transform: "translateX(-24px)", opacity: 0.65 },
  to: { transform: "translateX(0)", opacity: 1 },
});
const narrow =
  "@media (max-width: 640px), (pointer: coarse) and (max-device-width: 640px), (pointer: coarse) and (max-device-height: 640px)";
const styles = stylex.create({
  overlay: {
    position: "fixed",
    inset: 0,
    height: "var(--visual-viewport-height, 100dvh)",
    zIndex: 200,
    // Unlike hidden, clip cannot scroll the backdrop on focus or scrollIntoView.
    overflow: "clip",
    backgroundColor: color.overlay,
    display: "flex",
    justifyContent: "center",
    alignItems: "center",
    padding: { default: 20, [narrow]: 12 },
    boxSizing: "border-box",
  },
  dialogOverlay: {
    animationName: {
      default: "none",
      "@media (prefers-reduced-motion: no-preference)": {
        ":is([data-entering])": fadeIn,
        ":is([data-exiting])": fadeOut,
      },
    },
    animationDuration: "140ms",
    animationTimingFunction: "ease-out",
  },
  fixedHeight: (height: string) => ({ height }),
  fullscreenOverlay: { padding: 0 },
  workflowOverlay: {
    padding: { default: 24, [narrow]: 12 },
  },
  workflow: {
    width: "min(1440px, 100%)",
    height: "100%",
  },
  fullscreen: {
    width: "100%",
    height: "100%",
    borderWidth: 0,
    borderRadius: 0,
  },
  drawerOverlay: { justifyContent: "flex-end", padding: 0 },
  modal: {
    display: "flex",
    flexDirection: "column",
    minHeight: 0,
    boxSizing: "border-box",
    width: "min(520px, 100%)",
    maxHeight: "100%",
    backgroundColor: color.surface,
    borderWidth: 1,
    borderStyle: "solid",
    borderColor: color.border,
    borderRadius: 12,
    boxShadow: "0 20px 80px #071a2030",
    overflow: "clip",
  },
  tall: { height: "min(804px, 100%)" },
  drawer: {
    width: "100%",
    maxWidth: { default: 480, [narrow]: "100%" },
    height: "100%",
    borderRadius: 0,
    borderTopWidth: 0,
    borderBottomWidth: 0,
    borderRightWidth: 0,
    borderLeftWidth: { default: 1, [narrow]: 0 },
  },
  workflowDrawer: {
    maxWidth: { default: 640, [narrow]: "100%" },
    animationName: {
      default: "none",
      ":is([data-entering])": slideIn,
      ":is([data-exiting])": slideOut,
    },
    animationDuration: {
      default: "220ms",
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
    animationTimingFunction: "cubic-bezier(0.2, 0, 0, 1)",
  },
  wideWorkflowDrawer: { maxWidth: { default: 1100, [narrow]: "100%" } },
  dialog: {
    width: "100%",
    minWidth: 0,
    boxSizing: "border-box",
    display: "flex",
    flexDirection: "column",
    minHeight: 0,
    outline: "none",
  },
  expandable: {
    transitionProperty: "max-width",
    transitionDuration: {
      default: "220ms",
      "@media (prefers-reduced-motion: reduce)": "0s",
    },
  },
  expanded: { maxWidth: "100%" },
  fillDialog: { height: "100%" },
  page: {
    display: "flex",
    flexDirection: "column",
    flexGrow: 1,
    minHeight: 0,
    animationName: {
      default: "none",
      "@media (prefers-reduced-motion: no-preference)": {
        ":is([data-transition=forward])": forwardPage,
        ":is([data-transition=back])": backPage,
      },
    },
    animationDuration: "180ms",
    animationTimingFunction: "cubic-bezier(0.2, 0, 0, 1)",
  },
  header: {
    minWidth: 0,
    boxSizing: "border-box",
    display: "flex",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: { default: 16, [narrow]: 8 },
    padding: { default: metrics.panelPadding, [narrow]: 12 },
    borderBottomWidth: 1,
    borderBottomStyle: "solid",
    borderBottomColor: color.border,
    flexShrink: 0,
  },
  heading: { minWidth: 0, overflowWrap: "anywhere" },
  headerActions: {
    display: "flex",
    flexWrap: "wrap",
    justifyContent: "flex-end",
    maxWidth: "70%",
    alignItems: "center",
    gap: 8,
    flexShrink: 0,
  },
  back: { marginBottom: 8 },
  title: {
    fontFamily: "inherit",
    fontStyle: "normal",
    lineHeight: 1.3,
    whiteSpace: "normal",
    fontSize: 18,
    letterSpacing: "-0.02em",
    fontWeight: 650,
    margin: 0,
  },
  description: {
    fontSize: 13,
    color: color.muted,
    marginTop: 5,
    marginBottom: 0,
  },
  body: {
    // Keep absolutely positioned accessible inputs inside the body scrollport.
    position: "relative",
    scrollbarGutter: "stable",
    minWidth: 0,
    boxSizing: "border-box",
    padding: { default: metrics.panelPadding, [narrow]: 12 },
    overflowY: "auto",
    overflowWrap: "anywhere",
    overscrollBehavior: "contain",
    minHeight: 0,
    flexGrow: 1,
  },
  footer: {
    minWidth: 0,
    boxSizing: "border-box",
    backgroundColor: color.surface,
    color: color.ink,
    margin: 0,
    padding: { default: metrics.panelPadding, [narrow]: 12 },
    borderTopWidth: 1,
    borderTopStyle: "solid",
    borderTopColor: color.border,
    display: "flex",
    justifyContent: "flex-end",
    gap: 8,
    flexShrink: 0,
    flexWrap: "wrap",
  },
});
function Overlay({
  title,
  description,
  open,
  onOpenChange,
  children,
  footer,
  headerActions,
  dismissible = true,
  side = false,
  tall = false,
  fullScreen = false,
  workflow = false,
  workflowPanel = false,
  wideWorkflowPanel = false,
  navigation,
  workspace,
}: OverlayProps & {
  workspace?: SidePanelProps["workspace"];
  side?: boolean;
  tall?: boolean;
  fullScreen?: boolean;
  workflow?: boolean;
  workflowPanel?: boolean;
  wideWorkflowPanel?: boolean;
  navigation?: Pick<NavigableSidePanelProps, "pageKey" | "depth" | "back">;
}) {
  const theme = useThemeStyles();
  // React Aria mounts the shell in a portal and retains it through exit.
  // Measure once per mount, including when the parent stays mounted between opens.
  const compact = !side && !tall && !fullScreen && !workflow;
  const [openingHeight, setOpeningHeight] = useState<number>();
  const measureShell = useCallback((shell: HTMLDivElement | null) => {
    setOpeningHeight(shell?.getBoundingClientRect().height);
  }, []);
  const [scaledHeight, setScaledHeight] = useState<number>();
  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    if (!open || !viewport) return;

    const resize = () => {
      // React Aria normalizes height by scale. At a scale below 1, the fixed
      // overlay uses layout CSS pixels and needs the longer, unscaled height.
      setScaledHeight(viewport.scale < 1 ? viewport.height : undefined);
    };

    resize();
    viewport.addEventListener("resize", resize);
    return () => viewport.removeEventListener("resize", resize);
  }, [open]);
  const descriptionId = useId();
  const titleRef = useRef<HTMLHeadingElement>(null);
  const pageRef = useRef<HTMLDivElement>(null);
  const previousPage = useRef<{ key: string; depth: number }>();
  const pageKey = navigation?.pageKey;
  const depth = navigation?.depth ?? (navigation?.back ? 1 : 0);
  useLayoutEffect(() => {
    const previous = previousPage.current;
    if (open && previous && previous.key !== pageKey && pageRef.current) {
      pageRef.current.dataset.transition =
        depth < previous.depth ? "back" : "forward";
      titleRef.current?.focus({ preventScroll: true });
    }
    previousPage.current =
      open && pageKey !== undefined ? { key: pageKey, depth } : undefined;
  }, [open, pageKey, depth]);

  const content = (
    <>
      <header {...stylex.props(styles.header)}>
        <div {...stylex.props(styles.heading)}>
          {navigation?.back && (
            <div {...stylex.props(styles.back)}>
              <Button
                variant="ghost"
                icon="previous"
                onPress={navigation.back.onPress}
              >
                {navigation.back.label}
              </Button>
            </div>
          )}
          <Heading
            slot="title"
            ref={titleRef}
            tabIndex={navigation ? -1 : undefined}
            {...stylex.props(styles.title)}
          >
            {title}
          </Heading>
          {description && (
            <p id={descriptionId} {...stylex.props(styles.description)}>
              {description}
            </p>
          )}
        </div>
        {(headerActions || dismissible) && (
          <div {...stylex.props(styles.headerActions)}>
            {headerActions}
            {dismissible && (
              <Button
                variant="ghost"
                icon="close"
                aria-label={`Close ${title}`}
                onPress={() => onOpenChange(false)}
              />
            )}
          </div>
        )}
      </header>
      <div
        role="region"
        aria-label={`${title} content`}
        tabIndex={0}
        {...stylex.props(styles.body)}
      >
        {children}
      </div>
      {footer && <footer {...stylex.props(styles.footer)}>{footer}</footer>}
    </>
  );
  return (
    <ModalOverlay
      data-ft-ui="overlay"
      isOpen={open}
      onOpenChange={onOpenChange}
      isDismissable={dismissible}
      isKeyboardDismissDisabled={!dismissible}
      {...stylex.props(
        theme,
        styles.overlay,
        !side && styles.dialogOverlay,
        side && styles.drawerOverlay,
        fullScreen && styles.fullscreenOverlay,
        workflow && styles.workflowOverlay,
        scaledHeight !== undefined && styles.fixedHeight(`${scaledHeight}px`),
      )}
    >
      <Modal
        ref={compact ? measureShell : undefined}
        {...stylex.props(
          styles.modal,
          compact &&
            !!openingHeight &&
            styles.fixedHeight(`${openingHeight}px`),
          tall && styles.tall,
          side && !fullScreen && styles.drawer,
          fullScreen && styles.fullscreen,
          workflow && styles.workflow,
          workflowPanel && styles.workflowDrawer,
          wideWorkflowPanel && styles.wideWorkflowDrawer,
          !!workspace && styles.expandable,
          workspace?.expanded && styles.expanded,
        )}
      >
        <AriaDialog
          aria-describedby={description ? descriptionId : undefined}
          {...stylex.props(
            styles.dialog,
            (!compact || !!openingHeight) && styles.fillDialog,
          )}
        >
          {navigation ? (
            <div ref={pageRef} key={pageKey} {...stylex.props(styles.page)}>
              {content}
            </div>
          ) : workspace ? (
            workspace.render(content)
          ) : (
            content
          )}
        </AriaDialog>
      </Modal>
    </ModalOverlay>
  );
}
export function Dialog({ size = "default", ...props }: DialogProps) {
  return (
    <Overlay
      {...props}
      tall={size === "tall"}
      fullScreen={size === "fullscreen"}
      workflow={size === "workflow"}
    />
  );
}
export function SidePanel({ size = "default", ...props }: SidePanelProps) {
  return (
    <Overlay
      {...props}
      side
      fullScreen={size === "fullscreen"}
      workflowPanel={size === "workflow" || size === "wide-workflow"}
      wideWorkflowPanel={size === "wide-workflow"}
    />
  );
}

export function NavigableSidePanel({
  size = "default",
  pageKey,
  depth,
  back,
  ...props
}: NavigableSidePanelProps) {
  return (
    <Overlay
      {...props}
      side
      fullScreen={size === "fullscreen"}
      workflowPanel={size === "workflow" || size === "wide-workflow"}
      wideWorkflowPanel={size === "wide-workflow"}
      navigation={{ pageKey, depth, back }}
    />
  );
}
