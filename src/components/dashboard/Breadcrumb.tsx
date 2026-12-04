import Link from "next/link";
import Icon from "@/components/dashboard/Icon";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export default function Breadcrumb({ items }: { items: readonly BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-[#64748B] dark:text-[#94A3B8]">
      <Link href="/dashboard" className="kj-focus-ring inline-flex items-center gap-1.5 rounded-md font-medium text-[#4f46e5] hover:underline dark:text-[#A5B4FC]">
        <Icon name="home" className="h-4 w-4" /> Home
      </Link>
      {items.map((item) => (
        <span key={item.label} className="flex min-w-0 items-center gap-2">
          <Icon name="arrow" className="h-3 w-3 shrink-0 text-[#94A3B8]" />
          {item.href ? <Link href={item.href} className="kj-focus-ring truncate rounded-md hover:text-[#4f46e5] hover:underline">{item.label}</Link> : <span aria-current="page" className="truncate font-medium text-[#334155] dark:text-[#E2E8F0]">{item.label}</span>}
        </span>
      ))}
    </nav>
  );
}
