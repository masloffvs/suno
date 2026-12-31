import { createLocale } from "./define-locale";
import { plural } from "./plural";

const system = {
  dialog: { close: "Close dialog" },
  drawer: { close: "Close details" },
  workspace: { close: (title: string) => `Close: ${title}` },
  inspector: {
    expand: "Expand panel",
    shrink: "Shrink panel",
    close: "Close panel",
  },
  sidebar: {
    label: "Navigation",
    title: "Sections",
    expand: "Expand menu",
    collapse: "Collapse menu",
  },
  theme: {
    label: "Dark theme",
    toLight: "Light theme",
    toDark: "Dark theme",
  },
  alert: {
    /** Read out before the text, since colour and icon are not heard. */
    info: "Note",
    success: "Done",
    warning: "Warning",
    danger: "Error",
    close: "Close message",
  },
  widgets: {
    move: (title: string) => `Move: ${title}`,
    resize: (title: string) => `Resize: ${title}`,
    /** Describes both handles. */
    help: "Drag, or use the arrow keys.",
    position: (column: number, row: number, width: number, height: number) =>
      `Column ${column}, row ${row}, size ${width} by ${height}`,
  },
  actions: { more: "More actions" },
  settings: {
    unsaved: "There are unsaved changes",
    save: "Save",
    saving: "Saving…",
    reset: "Discard",
    cancel: "Cancel",
    show: "Show",
    hide: "Hide",
    copy: "Copy",
    copied: "Copied",
    copyFailed: "Could not copy",
    typeToConfirm: (phrase: string) => `Type “${phrase}” to confirm`,
  },
  market: {
    filters: "Filters",
    findFilter: "Find a filter",
    reset: "Reset all",
    remove: (value: string) => `Remove filter: ${value}`,
    viewAll: (count: string) => `View all (${count})`,
    previous: "Scroll back",
    next: "Scroll forward",
    back: "Back",
  },
  report: {
    total: (value: string) => `Total: ${value}`,
    noData: "Nothing in this period",
  },
  storage: {
    used: "Used",
    free: "Free",
    parts: "What takes up space",
    disks: "Disks",
    other: "Everything else",
    ofTotal: (total: string) => `of ${total}`,
    freeOf: (free: string, total: string) => `${free} free of ${total}`,
  },
  accent: { label: "Accent colour" },
  menu: { busy: (label: string) => `${label}: in progress` },
  password: { show: "Show password", hide: "Hide password" },
  code: { label: "Six-digit code" },
  search: { clear: "Clear search" },
  table: { empty: "Nothing found" },
  selection: {
    count: (count: string) => `Selected: ${count}`,
    clear: "Clear selection",
  },
  pagination: {
    label: "Pages",
    range: (first: string, last: string, total: string) =>
      `${first}–${last} of ${total}`,
    size: "Rows per page",
    perPage: (size: string) => `${size} per page`,
    page: (page: string) => `Page ${page}`,
    previous: "Previous page",
    next: "Next page",
  },
  tree: { select: (name: string) => `Select ${name}` },
  card: { collapse: "Collapse card" },
  chart: { total: "total", other: "Other" },
  calendar: {
    /** Follow a number that is printed separately. */
    actions: (count: number) =>
      plural("en", count, { one: "action", other: "actions" }),
    days: (count: number) => plural("en", count, { one: "day", other: "days" }),
    best: "best streak",
    current: "current",
    less: "less",
    more: "more",
  },
  image: {
    failed: "Could not open the image",
    palettes: {
      gold: "Gold",
      graphite: "Graphite",
      ice: "Ice",
      mint: "Mint",
      sunset: "Sunset",
    },
    patterns: { bayer: "Bayer 4×4", checker: "Checkerboard", lines: "Lines" },
  },
  nodes: {
    canvas: "Canvas",
    add: "Add node",
    find: "Find a node",
    empty: "Nothing found",
    undo: "Undo",
    redo: "Redo",
    zoomIn: "Zoom in",
    zoomOut: "Zoom out",
    fit: "Show everything",
    map: "Minimap",
    remove: (title: string) => `Delete node: ${title}`,
    port: "Port",
    wire: "Wire",
    removeWire: "Delete wire",
    nodeHelp: "Enter selects the node, arrows move it, Delete removes it.",
    wireHelp: "Enter selects the wire, Delete removes it.",
    moved: (x: string, y: string) => `Node moved: ${x}, ${y}`,
  },
};
/** Every string the kit shows or reads out by itself. */
export type SystemMessages = typeof system;

export const en = createLocale("en", system, {});
