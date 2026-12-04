"use client";

import Link from "next/link";
import { Card } from "antd";
import {
  ArrowRightOutlined,
  ClockCircleOutlined,
  FireOutlined,
} from "@ant-design/icons";
import { useRouter } from "next/navigation";
import type { DashboardModule } from "@/config/dashboard";
import Icon from "@/components/dashboard/Icon";

const TONE_CLASSES: Record<DashboardModule["tone"], { icon: string; titleHover: string; action: string }> = {
  green: {
    icon: "bg-[#EEF2FF] text-[#4F46E5] dark:bg-[#334155] dark:text-[#A5B4FC]",
    titleHover: "group-hover:text-[#4F46E5] dark:group-hover:text-[#A5B4FC]",
    action: "text-[#4F46E5] hover:text-[#4338ca] dark:text-[#A5B4FC] dark:hover:text-[#C7D2FE]",
  },
  blue: {
    icon: "bg-[#DBEAFE] text-[#2563EB] dark:bg-[#263A57] dark:text-[#91B9FF]",
    titleHover: "group-hover:text-[#2563EB] dark:group-hover:text-[#91B9FF]",
    action: "text-[#2563EB] hover:text-[#1D4ED8] dark:text-[#91B9FF] dark:hover:text-[#B3CDFF]",
  },
  amber: {
    icon: "bg-[#FEF3C7] text-[#D99000] dark:bg-[#493D22] dark:text-[#F6CE67]",
    titleHover: "group-hover:text-[#B77900] dark:group-hover:text-[#F6CE67]",
    action: "text-[#B77900] hover:text-[#946200] dark:text-[#F6CE67] dark:hover:text-[#FFE19A]",
  },
  red: {
    icon: "bg-[#FEE2E2] text-[#EF4444] dark:bg-[#4B2D30] dark:text-[#F6A0A0]",
    titleHover: "group-hover:text-[#DC2626] dark:group-hover:text-[#F6A0A0]",
    action: "text-[#DC2626] hover:text-[#B91C1C] dark:text-[#F6A0A0] dark:hover:text-[#FFC0C0]",
  },
  slate: {
    icon: "bg-[#E5E7EB] text-[#475569] dark:bg-[#343D49] dark:text-[#C0CAD8]",
    titleHover: "group-hover:text-[#475569] dark:group-hover:text-[#C0CAD8]",
    action: "text-[#475569] hover:text-[#334155] dark:text-[#C0CAD8] dark:hover:text-[#E0E6EF]",
  },
};

export default function ModuleCard({ module, actionLabel = "Choose Entity" }: { module: DashboardModule; actionLabel?: string }) {
  const router = useRouter();
  const href = module.available ? module.href : undefined;
  const tone = TONE_CLASSES[module.tone];

  return (
    <Card
      variant="outlined"
      hoverable={Boolean(href)}
      role={href ? "link" : undefined}
      tabIndex={href ? 0 : undefined}
      aria-label={href ? `Open ${module.title}` : undefined}
      onClick={() => { if (href) router.push(href); }}
      onKeyDown={(event) => {
        if (href && (event.key === "Enter" || event.key === " ")) {
          event.preventDefault();
          router.push(href);
        }
      }}
      styles={{ body: { height: "100%", padding: 0 } }}
      data-tone={module.tone}
      className={`kavach-module-card group h-full min-h-[230px] overflow-hidden !rounded-xl !bg-white shadow-[0_7px_22px_rgba(23,43,36,0.055)] transition-all duration-200 dark:!bg-[#1e293b] ${module.available ? "cursor-pointer" : "cursor-default"}`}
    >
      <div className="flex min-h-[230px] flex-col p-5 sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-lg transition-transform duration-200 ${tone.icon} ${href ? "group-hover:scale-105" : ""}`}>
            <Icon name={module.icon} className="h-[19px] w-[19px]" />
          </span>
          {module.available ? (
            <span className="rounded-full border border-[#C7D2FE] bg-[#EEF2FF] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.08em] text-[#4f46e5] dark:border-[#4F46E5] dark:bg-[#334155] dark:text-[#A5B4FC]">Active</span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-[#F97316] px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.04em] text-white shadow-sm">
              <FireOutlined className="text-[9px]" /> Upcoming
            </span>
          )}
        </div>

        <h2 className={`mt-4 text-lg font-bold tracking-[-0.025em] text-[#1E293B] transition-colors duration-200 dark:text-[#EEF2FF] ${href ? tone.titleHover : ""}`}>
          {module.title}
        </h2>
        <p className="mt-1.5 flex-1 text-[13px] leading-5 text-[#64748B] dark:text-[#94A3B8]">{module.description}</p>

        <div className="mt-4 border-t border-[#F1F5F9] pt-3.5 dark:border-[#334155]">
          {module.available && module.href ? (
            <Link
              href={module.href}
              onClick={(event) => event.stopPropagation()}
              className={`kj-focus-ring inline-flex items-center gap-1.5 rounded-md text-xs font-semibold transition-colors ${tone.action}`}
            >
              {actionLabel}
              <ArrowRightOutlined className="text-[10px] transition-transform duration-200 group-hover:translate-x-1" />
            </Link>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#94A3B8] dark:text-[#94A3B8]">
              <ClockCircleOutlined className="text-[11px]" /> Launching Soon
            </span>
          )}
        </div>
      </div>
    </Card>
  );
}
