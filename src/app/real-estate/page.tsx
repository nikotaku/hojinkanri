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
  // 解約した物件は収支に含めない
  const live = rows.filter((r) => !(r.tags ?? []).includes("解約"));
  const sum = (pick: (row: (typeof live)[number]) => number | null) =>
    live.reduce((total, row) => total + (pick(row) ?? 0), 0);
  const income = sum((r) => r.monthly_income);
  const cost = sum((r) => r.monthly_cost);
  const yen = (value: number) => `${value.toLocaleString("ja-JP")}円`;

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

      {/* 解約を除いた物件の月額合計 */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-4">
          <div className="text-xs text-gray-500">月額収入の合計</div>
          <div className="text-xl font-semibold tabular-nums">{yen(income)}</div>
        </div>
        <div className="rounded-xl border bg-white p-4">
          <div className="text-xs text-gray-500">月額支出の合計</div>
          <div className="text-xl font-semibold tabular-nums">{yen(cost)}</div>
        </div>
        <div className="rounded-xl border bg-white p-4">
          <div className="text-xs text-gray-500">月間収支（年 {yen((income - cost) * 12)}）</div>
          <div
            className={`text-xl font-semibold tabular-nums ${
              income - cost < 0 ? "text-red-600" : income - cost > 0 ? "text-emerald-700" : ""
            }`}
          >
            {yen(income - cost)}
          </div>
        </div>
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
