import type { ModuleIconName } from "@/config/dashboard";
import type { NavigationIcon } from "@/config/navigation";
import type { PlasticWasteEntityIcon } from "@/config/plastic-waste-entities";
import {
  LuShield,
  LuLayoutDashboard,
  LuUsers,
  LuFileSearch,
  LuLink2,
  LuSettings,
  LuRecycle,
  LuFactory,
  LuFileText,
  LuCog,
  LuGlassWater,
  LuShieldCheck,
  LuMonitor,
  LuBattery,
  LuCar,
  LuDroplet,
  LuChevronDown,
  LuChevronLeft,
  LuMenu,
  LuSun,
  LuMoon,
  LuBell,
  LuUser,
  LuLogOut,
  LuHouse,
  LuArrowRight,
  LuClock,
  LuX,
  LuCircleCheck,
  LuPencil,
  LuUndo2,
  LuTrash2,
} from "react-icons/lu";
import type { IconType } from "react-icons";

export type IconName =
  | ModuleIconName
  | NavigationIcon
  | PlasticWasteEntityIcon
  | "shield" | "chevron" | "collapse" | "menu" | "sun" | "moon" | "bell"
  | "user" | "logout" | "home" | "arrow" | "clock" | "close" | "check-circle"
  | "edit" | "undo" | "trash";

const ICONS: Record<IconName, IconType> = {
  shield: LuShield,
  dashboard: LuLayoutDashboard,
  clients: LuUsers,
  audit: LuFileSearch,
  connect: LuLink2,
  administration: LuSettings,
  recycle: LuRecycle,
  factory: LuFactory,
  paper: LuFileText,
  metal: LuCog,
  glass: LuGlassWater,
  sanitary: LuShieldCheck,
  monitor: LuMonitor,
  battery: LuBattery,
  vehicle: LuCar,
  droplet: LuDroplet,
  chevron: LuChevronDown,
  collapse: LuChevronLeft,
  menu: LuMenu,
  sun: LuSun,
  moon: LuMoon,
  bell: LuBell,
  user: LuUser,
  logout: LuLogOut,
  home: LuHouse,
  arrow: LuArrowRight,
  clock: LuClock,
  close: LuX,
  "check-circle": LuCircleCheck,
  edit: LuPencil,
  undo: LuUndo2,
  trash: LuTrash2,
};

export default function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  const Cmp = ICONS[name];
  return <Cmp aria-hidden="true" className={className} />;
}
