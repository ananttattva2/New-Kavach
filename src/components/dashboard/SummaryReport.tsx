"use client";

import { DownloadOutlined } from "@ant-design/icons";
import { Button, Card, Col, Row, Tag, Table, type TableColumnsType } from "antd";
import * as XLSX from "xlsx";
import {
  type ComponentDetailRow,
  type FinishedGoodRow,
  type PcrContentRow,
  type SupplierCtoRow,
  type SupplierDetailRow,
} from "@/config/product-compliance";

type Props = {
  companyName: string;
  plantName: string;
  financialYear: string;
  finishedGoodRows: FinishedGoodRow[];
  componentRows: ComponentDetailRow[];
  supplierRows: SupplierDetailRow[];
  pcrRows: PcrContentRow[];
  supplierCtoRows: SupplierCtoRow[];
};

type StatCard = {
  label: string;
  value: string | number;
  tone: "default" | "green" | "amber" | "red" | "blue";
};

const SUMMARY_REFERENCE_DATE = new Date().toISOString().slice(0, 10);

const toneClasses: Record<StatCard["tone"], string> = {
  default: "border-[#E2E8F0] bg-[#FAFCFA] text-[#1E293B] dark:border-[#334155] dark:bg-[#1E293B] dark:text-[#E2E8F0]",
  green: "border-[#C7D2FE] bg-[#EEF2FF] text-[#4f46e5] dark:border-[#4F46E5] dark:bg-[#334155] dark:text-[#A5B4FC]",
  amber: "border-[#F5D5A4] bg-[#FFF8E7] text-[#B54708] dark:border-[#5B4637] dark:bg-[#302820] dark:text-[#F0A276]",
  red: "border-[#F3B7B7] bg-[#FEF0F0] text-[#B42318] dark:border-[#5A3333] dark:bg-[#332323] dark:text-[#F1A0A0]",
  blue: "border-[#B7D7F0] bg-[#ECF6FE] text-[#1D4ED8] dark:border-[#33506A] dark:bg-[#1F3040] dark:text-[#9AC8F0]",
};

function countBy<T>(items: T[], predicate: (item: T) => boolean): number {
  return items.filter(predicate).length;
}

function buildSupplierIdentityMap(
  finishedGoodRows: FinishedGoodRow[],
  componentRows: ComponentDetailRow[],
  supplierRows: SupplierDetailRow[],
): Map<string, { supplierName: string; supplierStatus: "Registered" | "Unregistered"; eprCertificateNumber: string }> {
  const byComponent = new Map<string, { supplierName: string }>();
  for (const fg of finishedGoodRows) byComponent.set(fg.id, { supplierName: fg.supplierName ?? "" });
  for (const comp of componentRows) {
    if (!byComponent.has(comp.id)) byComponent.set(comp.id, { supplierName: "" });
  }
  const map = new Map<string, { supplierName: string; supplierStatus: "Registered" | "Unregistered"; eprCertificateNumber: string }>();
  for (const supplier of supplierRows) {
    map.set(supplier.id, {
      supplierName: byComponent.get(supplier.sourceComponentId)?.supplierName ?? "",
      supplierStatus: supplier.supplierStatus,
      eprCertificateNumber: supplier.eprCertificateNumber,
    });
  }
  return map;
}

export default function SummaryReport({
  companyName,
  plantName,
  financialYear,
  finishedGoodRows,
  componentRows,
  supplierRows,
  pcrRows,
  supplierCtoRows,
}: Props) {
  const supplierIdentity = buildSupplierIdentityMap(finishedGoodRows, componentRows, supplierRows);

  const registeredSuppliers = countBy(supplierRows, (s) => s.supplierStatus === "Registered");
  const unregisteredSuppliers = countBy(supplierRows, (s) => s.supplierStatus === "Unregistered");

  const foodGradeYes = countBy(supplierRows, (s) => s.foodGrade === "Yes");

  const ctoApproved = countBy(supplierCtoRows, (r) => r.registrationStatus === "Approved");
  const ctoInProgress = countBy(supplierCtoRows, (r) => r.registrationStatus === "In Progress");
  const ctoPending = countBy(supplierCtoRows, (r) => r.registrationStatus === "Pending");

  const ctoAvailable = countBy(supplierCtoRows, (r) => r.ctoAvailability === "Available");

  const ctoExpired = supplierCtoRows.filter((r) => {
    const date = r.ctoValidUpto.slice(0, 10);
    return /^\d{4}-\d{2}-\d{2}$/.test(date) && date < SUMMARY_REFERENCE_DATE;
  }).length;

  const stats: StatCard[] = [
    { label: "Finished Goods / SKUs", value: finishedGoodRows.length, tone: "blue" },
    { label: "Components", value: componentRows.length, tone: "default" },
    { label: "Total Suppliers", value: supplierRows.length, tone: "default" },
    { label: "Registered Suppliers", value: registeredSuppliers, tone: "green" },
    { label: "Unregistered Suppliers", value: unregisteredSuppliers, tone: "amber" },
    { label: "Food Grade Suppliers", value: foodGradeYes, tone: "green" },
    { label: "PCR Content Records", value: pcrRows.length, tone: "blue" },
    { label: "CTO Approved", value: ctoApproved, tone: "green" },
    { label: "CTO In Progress", value: ctoInProgress, tone: "amber" },
    { label: "CTO Pending", value: ctoPending, tone: "red" },
    { label: "CTO Available", value: ctoAvailable, tone: "green" },
    { label: "CTO Expired", value: ctoExpired, tone: "red" },
  ];

  const supplierSummaryRows = supplierRows.map((supplier) => {
    const identity = supplierIdentity.get(supplier.id) ?? { supplierName: "", supplierStatus: supplier.supplierStatus, eprCertificateNumber: supplier.eprCertificateNumber };
    const cto = supplierCtoRows.find((r) => r.sourceSupplierId === supplier.id);
    return {
      key: supplier.id,
      supplierName: identity.supplierName || "—",
      supplierStatus: identity.supplierStatus,
      registrationStatus: identity.supplierStatus === "Registered" ? "Approved" : cto?.registrationStatus ?? "—",
      ctoAvailability: cto?.ctoAvailability ?? "—",
      foodGrade: supplier.foodGrade,
      eprCertificateNumber: identity.supplierStatus === "Registered" ? supplier.eprCertificateNumber : "—",
    };
  });

  const columns: TableColumnsType<(typeof supplierSummaryRows)[number]> = [
    { title: "Supplier Name", dataIndex: "supplierName", key: "supplierName" },
    {
      title: "Supplier Status",
      dataIndex: "supplierStatus",
      key: "supplierStatus",
      render: (status: string) => <Tag color={status === "Registered" ? "geekblue" : "gold"}>{status}</Tag>,
    },
    {
      title: "Registration Status",
      dataIndex: "registrationStatus",
      key: "registrationStatus",
      render: (status: string) => {
        const color = status === "Approved" ? "geekblue" : status === "In Progress" ? "gold" : status === "Pending" ? "red" : "default";
        return <Tag color={color}>{status}</Tag>;
      },
    },
    {
      title: "CTO AV/NA",
      dataIndex: "ctoAvailability",
      key: "ctoAvailability",
      render: (value: string) => value === "Available" ? <Tag color="geekblue">Available</Tag> : value === "Not Available" ? <Tag color="red">Not Available</Tag> : "—",
    },
    {
      title: "Food Grade",
      dataIndex: "foodGrade",
      key: "foodGrade",
      render: (value: string) => <Tag color={value === "Yes" ? "geekblue" : "default"}>{value}</Tag>,
    },
    { title: "EPR Certificate No.", dataIndex: "eprCertificateNumber", key: "eprCertificateNumber", render: (value: string) => value || "—" },
  ];

  function exportSummary() {
    const header = [
      ["Summary Report"],
      ["Company", companyName],
      ["Plant", plantName],
      ["Financial Year", financialYear],
      [],
      ["Metric", "Value"],
      ...stats.map((s) => [s.label, s.value]),
      [],
      ["Supplier-wise Summary"],
      ["Supplier Name", "Supplier Status", "Registration Status", "CTO AV/NA", "Food Grade", "EPR Certificate No."],
      ...supplierSummaryRows.map((r) => [r.supplierName, r.supplierStatus, r.registrationStatus, r.ctoAvailability, r.foodGrade, r.eprCertificateNumber]),
    ];
    const worksheet = XLSX.utils.aoa_to_sheet(header);
    worksheet["!cols"] = [{ wch: 28 }, { wch: 18 }, { wch: 18 }, { wch: 14 }, { wch: 12 }, { wch: 22 }];
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, "Summary Report");
    XLSX.writeFile(workbook, "product-compliance-summary-report.xlsx");
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[#F0DDC9] bg-[#FFF9F2] px-4 py-3 dark:border-[#5B4637] dark:bg-[#302820]">
        <div className="min-w-0">
          <div className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#B54708] dark:text-[#F0A276]">Auto-generated summary</div>
          <p className="mt-1 text-[11px] text-[#7A6557] dark:text-[#C5B2A5]">Aggregates key metrics across all product compliance sections for this plant.</p>
        </div>
        <Button icon={<DownloadOutlined />} onClick={exportSummary}>Export Report</Button>
      </div>

      <Card size="small" className="!border-[#E2E8F0] dark:!border-[#334155]">
        <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3 lg:grid-cols-4">
          <div><dt className="text-[11px] uppercase tracking-wide text-[#667085] dark:text-[#94A3B8]">Company</dt><dd className="mt-0.5 font-semibold text-[#1E293B] dark:text-[#E2E8F0]">{companyName}</dd></div>
          <div><dt className="text-[11px] uppercase tracking-wide text-[#667085] dark:text-[#94A3B8]">Plant</dt><dd className="mt-0.5 font-semibold text-[#1E293B] dark:text-[#E2E8F0]">{plantName}</dd></div>
          <div><dt className="text-[11px] uppercase tracking-wide text-[#667085] dark:text-[#94A3B8]">Financial Year</dt><dd className="mt-0.5 font-semibold text-[#1E293B] dark:text-[#E2E8F0]">{financialYear}</dd></div>
        </dl>
      </Card>

      <Row gutter={[12, 12]}>
        {stats.map((stat) => (
          <Col key={stat.label} xs={12} sm={8} md={6} lg={4}>
            <div className={`rounded-xl border p-3 ${toneClasses[stat.tone]}`}>
              <div className="text-[11px] font-medium uppercase tracking-wide opacity-80">{stat.label}</div>
              <div className="mt-1 text-2xl font-bold">{stat.value}</div>
            </div>
          </Col>
        ))}
      </Row>

      <Card
        size="small"
        title={<span className="text-sm font-semibold text-[#334155] dark:text-[#E2E8F0]">Supplier-wise Summary</span>}
        className="!border-[#E2E8F0] dark:!border-[#334155]"
      >
        <Table
          rowKey="key"
          columns={columns}
          dataSource={supplierSummaryRows}
          size="small"
          pagination={{ pageSize: 10, showSizeChanger: true, pageSizeOptions: [10, 20, 50] }}
          scroll={{ x: 900 }}
          className="kavach-table"
        />
      </Card>
    </div>
  );
}
