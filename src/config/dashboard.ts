import type { PermissionId } from "@/lib/permissions";

export const MODULE_ICON_NAMES = ["recycle", "monitor", "battery", "vehicle", "droplet"] as const;
export type ModuleIconName = (typeof MODULE_ICON_NAMES)[number];

export const WASTE_MODULE_IDS = ["plastic-waste", "e-waste", "battery-waste", "elv", "used-oil"] as const;
export type WasteModuleId = (typeof WASTE_MODULE_IDS)[number];

export interface DashboardModule {
  id: WasteModuleId;
  title: string;
  description: string;
  icon: ModuleIconName;
  tone: "green" | "blue" | "amber" | "red" | "slate";
  available: boolean;
  href?: `/dashboard/${string}`;
  requiredPermission?: PermissionId;
}

export const DASHBOARD_MODULES: readonly DashboardModule[] = [
  {
    id: "plastic-waste",
    title: "Plastic Waste",
    description: "Choose PIBO, PWP, Paper, and other Plastic Waste registration types.",
    icon: "recycle",
    tone: "green",
    available: true,
    href: "/dashboard/plastic-waste/add-client",
    requiredPermission: "clients.manage",
  },
  {
    id: "e-waste",
    title: "E-Waste",
    description: "End-to-end management for electronic waste recycling and compliance.",
    icon: "monitor",
    tone: "blue",
    available: false,
  },
  {
    id: "battery-waste",
    title: "Battery Waste",
    description: "Compliance workflows for Battery Waste Management Rules.",
    icon: "battery",
    tone: "amber",
    available: false,
  },
  {
    id: "elv",
    title: "End of Life (ELV)",
    description: "Management of end-of-life vehicles and automotive waste.",
    icon: "vehicle",
    tone: "red",
    available: false,
  },
  {
    id: "used-oil",
    title: "Used Oil",
    description: "Management and recycling of used oil with clear compliance controls.",
    icon: "droplet",
    tone: "slate",
    available: false,
  },
] as const;
