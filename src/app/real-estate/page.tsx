import { PageHeader } from "@/components/PageHeader";
import { RealEstateSheet } from "@/components/RealEstateSheet";
import {
  getRealEstateRows,
  INTERNET_OPTIONS,
  PRESENCE_OPTIONS,
  REAL_ESTATE_TAGS,
} from "@/lib/real-estate";

export const dynamic = "force-dynamic";

export default async function RealEstatePage() {
  const rows = await getRealEstateRows();
  const counts = {
    total: rows.length,
    renting: rows.filter((r) => (r.tags ?? []).includes("賃貸中")).length,
    owned: rows.filter((r) => (r.tags ?? []).includes("自社所有")).length,
    cancelled: rows.filter((r) => (r.tags ?? []).includes("解約")).length,
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="不動産スプレッドシート"
        description="物件・契約・設備をこの画面でそのまま編集できます（セルから離れると自動保存）"
      />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        {(
          [
            ["全行", counts.total],
            ["賃貸中", counts.renting],
            ["自社所有", counts.owned],
            ["解約", counts.cancelled],
          ] as const
        ).map(([label, count]) => (
          <div key={label} className="rounded-xl border bg-white p-4">
            <div className="text-xs text-gray-500">{label}</div>
            <div className="text-2xl font-semibold">{count}</div>
          </div>
        ))}
      </div>

      <RealEstateSheet
        rows={rows}
        tagOptions={REAL_ESTATE_TAGS}
        internetOptions={INTERNET_OPTIONS}
        presenceOptions={PRESENCE_OPTIONS}
      />
    </div>
  );
}
