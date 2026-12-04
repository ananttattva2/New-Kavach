import Link from "next/link";
import Icon from "@/components/dashboard/Icon";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

export default function Breadcrumb({ items }: { items: readonly BreadcrumbItem[] }) {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-sm text-[#5E7066] dark:text-[#9FB1A7]">
      <Link href="/dashboard" className="kj-focus-ring inline-flex items-center gap-1.5 rounded-md font-medium text-[#276749] hover:underline dark:text-[#87C9A5]">
        <Icon name="home" className="h-4 w-4" /> Home
      </Link>
      {items.map((item) => (
        <span key={item.label} className="flex min-w-0 items-center gap-2">
          <Icon name="arrow" className="h-3 w-3 shrink-0 text-[#9CAD9F]" />
          {item.href ? <Link href={item.href} className="kj-focus-ring truncate rounded-md hover:text-[#276749] hover:underline">{item.label}</Link> : <span aria-current="page" className="truncate font-medium text-[#31463C] dark:text-[#D9E4DE]">{item.label}</span>}
        </span>
      ))}
    </nav>
  );
}
