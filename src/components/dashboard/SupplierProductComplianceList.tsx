import Link from "next/link";
import Icon from "@/components/dashboard/Icon";

export interface SupplierProductComplianceRecord {
  registrationId: string;
  companyName: string;
  financialYear: string;
  plants: Array<{ id: string; name: string }>;
}

export default function SupplierProductComplianceList({
  records,
}: {
  records: SupplierProductComplianceRecord[];
}) {
  return (
    <main className="min-h-[calc(100dvh-72px)] px-3 py-6 sm:px-4 sm:py-8 xl:px-6 xl:py-9">
      <div className="mx-auto w-full max-w-[1780px]">
        <header>
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#4f46e5] dark:text-[#A5B4FC]">Plastic Waste</p>
          <h1 className="mt-1 text-2xl font-bold tracking-[-0.03em] text-[#1E293B] dark:text-[#EEF2FF] sm:text-[28px]">My Product Compliance</h1>
          <p className="mt-2 text-sm text-[#64748B] dark:text-[#94A3B8]">Open the plant records associated with your supplier account.</p>
        </header>

        {records.length ? (
          <section className="mt-6 grid gap-4 lg:grid-cols-2" aria-label="Assigned supplier product compliance records">
            {records.flatMap((record) => record.plants.map((plant) => (
              <Link
                key={`${record.registrationId}-${plant.id}`}
                href={`/dashboard/plastic-waste/audit/${encodeURIComponent(record.registrationId)}/onsite/${encodeURIComponent(plant.id)}`}
                className="kj-focus-ring group rounded-2xl bg-white p-5 shadow-[0_6px_24px_rgba(23,43,36,0.06)] transition hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(23,43,36,0.1)] dark:bg-[#1E293B]"
              >
                <div className="flex items-start justify-between gap-4">
                  <div className="flex min-w-0 items-start gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#EEF2FF] text-[#4F46E5] dark:bg-[#334155] dark:text-[#A5B4FC]">
                      <Icon name="factory" className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <h2 className="truncate text-base font-bold text-[#1E293B] group-hover:text-[#4f46e5] dark:text-[#EEF2FF] dark:group-hover:text-[#A5B4FC]">{plant.name}</h2>
                      <p className="mt-1 truncate text-sm text-[#475569] dark:text-[#CBD5E1]">{record.companyName}</p>
                      <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">Financial year {record.financialYear || "—"}</p>
                    </div>
                  </div>
                  <Icon name="arrow" className="mt-1 h-4 w-4 shrink-0 text-[#64748B] transition group-hover:translate-x-0.5 group-hover:text-[#4f46e5] dark:text-[#94A3B8]" />
                </div>
                <span className="mt-5 inline-flex rounded-full bg-[#EEF2FF] px-3 py-1.5 text-xs font-semibold text-[#4f46e5] dark:bg-[#1E293B] dark:text-[#C7D2FE]">Read-only product compliance</span>
              </Link>
            )))}
          </section>
        ) : (
          <section className="mt-6 rounded-2xl bg-white px-6 py-14 text-center shadow-[0_6px_24px_rgba(23,43,36,0.06)] dark:bg-[#1E293B]">
            <span className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-[#EEF2FF] text-[#4f46e5] dark:bg-[#334155] dark:text-[#A5B4FC]">
              <Icon name="clients" className="h-5 w-5" />
            </span>
            <h2 className="mt-4 text-base font-semibold text-[#1E293B] dark:text-[#E2E8F0]">No matching product records yet</h2>
            <p className="mt-1 text-sm text-[#667085] dark:text-[#94A3B8]">Your administrator can check that your supplier name matches the name used in Plastic Waste product records.</p>
          </section>
        )}
      </div>
    </main>
  );
}
