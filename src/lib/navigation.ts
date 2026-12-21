import {
  BotIcon,
  Building2Icon,
  HomeIcon,
  StethoscopeIcon,
  WorkflowIcon,
  type LucideIcon,
} from "lucide-react";

export type NavLink = {
  href: string;
  label: string;
  icon: LucideIcon;
};

export const NAV_LINKS: NavLink[] = [
  { href: "/", label: "Home", icon: HomeIcon },
  { href: "/specialists", label: "Find Specialists", icon: StethoscopeIcon },
  {
    href: "/clinics",
    label: "Clinics & Departments",
    icon: Building2Icon,
  },
  { href: "/how-it-works", label: "How It Works", icon: WorkflowIcon },
  { href: "/ai-assistant", label: "AI Health Assistant", icon: BotIcon },
];

export const X_PROFILE_URL = "https://x.com/caresync";

export function isNavLinkActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
