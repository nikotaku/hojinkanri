import Link from "next/link";
import { PageHeader } from "@/components/PageHeader";
import { RealEstateSheet } from "@/components/RealEstateSheet";
import {
  currentMonth,
  getMonthTotals,
  getMonthlyRevenue,
  getRealEstateRows,
  mergeMonth,
  monthLabel,
  normalizeMonth,
  shiftMonth,
  INTERNET_OPTIONS,
  PRESENCE_OPTIONS,
  REAL_ESTATE_TAGS,
} from "@/lib/real-estate";

export const dynamic = "force-dynamic";

const yen = (value: number) => `${value.toLocaleString("ja-JP")}円`;

export default async function RealEstatePage({
  searchParams,
}: {
  searchParams?: { month?: string };
}) {
  const month = normalizeMonth(searchParams?.month);
  const [properties, revenue, history] = await Promise.all([
    getRealEstateRows(),
    getMonthlyRevenue(month),
    getMonthTotals(month, 12),
  ]);
  const rows = mergeMonth(properties, revenue);

  const counts = {
    total: rows.length,
    renting: rows.filter((r) => (r.tags ?? []).includes("賃貸中")).length,
    owned: rows.filter((r) => (r.tags ?? []).includes("自社所有")).length,
    cancelled: rows.filter((r) => (r.tags ?? []).includes("解約")).length,
  };

  // その月に記録された金額をそのまま足す。解約した物件も、実際にお金が
  // 動いた月の数字は残す（タグを変えても過去の集計が動かないようにする）。
  const income = rows.reduce((total, row) => total + (row.monthly_income ?? 0), 0);
  const cost = rows.reduce((total, row) => total + (row.monthly_cost ?? 0), 0);

  const thisMonth = currentMonth();
  const filled = history.filter((entry) => entry.income !== 0 || entry.cost !== 0);
  const yearIncome = history.reduce((total, entry) => total + entry.income, 0);
  const yearCost = history.reduce((total, entry) => total + entry.cost, 0);
  const peak = Math.max(1, ...history.map((entry) => Math.max(entry.income, entry.cost)));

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

      {/* 月の切り替え。金額はこの月に対して記録される。 */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border bg-white p-3">
        <Link
          href={`/real-estate?month=${shiftMonth(month, -1).slice(0, 7)}`}
          className="rounded-lg border px-3 py-1.5 text-sm hover:bg-gray-50"
          aria-label="前の月"
        >
          ← 前の月
        </Link>
        <span className="px-1 text-base font-semibold">{monthLabel(month)}</span>
        <Link
          href={`/real-estate?month=${shiftMonth(month, 1).slice(0, 7)}`}
          className="rounded-lg border px-3 py-1.5 text-sm hover:bg-gray-50"
          aria-label="次の月"
        >
          次の月 →
        </Link>
        {month !== thisMonth && (
          <Link
            href="/real-estate"
            className="rounded-lg bg-brand-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-brand-700"
          >
            今月に戻る
          </Link>
        )}
        <span className="ml-auto text-xs text-gray-500">
          収入・支出はこの月の記録として残ります
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-xl border bg-white p-4">
          <div className="text-xs text-gray-500">{monthLabel(month)}の収入</div>
          <div className="text-xl font-semibold tabular-nums">{yen(income)}</div>
        </div>
        <div className="rounded-xl border bg-white p-4">
          <div className="text-xs text-gray-500">{monthLabel(month)}の支出</div>
          <div className="text-xl font-semibold tabular-nums">{yen(cost)}</div>
        </div>
        <div className="rounded-xl border bg-white p-4">
          <div className="text-xs text-gray-500">{monthLabel(month)}の収支</div>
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
        month={month}
        tagOptions={REAL_ESTATE_TAGS}
        internetOptions={INTERNET_OPTIONS}
        presenceOptions={PRESENCE_OPTIONS}
      />

      {/* 過去の推移。入力した月はすべてここに残る。 */}
      <section className="rounded-xl border bg-white p-4 sm:p-5">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">過去12か月の収支</h2>
          <p className="text-sm text-gray-500 tabular-nums">
            合計 収入 {yen(yearIncome)} ／ 支出 {yen(yearCost)} ／ 収支{" "}
            <span className={yearIncome - yearCost < 0 ? "text-red-600" : "text-emerald-700"}>
              {yen(yearIncome - yearCost)}
            </span>
          </p>
        </div>

        {filled.length === 0 ? (
          <p className="text-sm text-gray-500">
            まだ記録がありません。月を選んで、上の表に収入・支出を入れると、その月の記録として残ります。
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-gray-500">
                  <th className="py-1 pr-3 font-medium">月</th>
                  <th className="py-1 pr-3 text-right font-medium">収入</th>
                  <th className="py-1 pr-3 text-right font-medium">支出</th>
                  <th className="py-1 pr-3 text-right font-medium">収支</th>
                  <th className="w-1/3 py-1 font-medium">割合</th>
                </tr>
              </thead>
              <tbody>
                {history.map((entry) => {
                  const balance = entry.income - entry.cost;
                  const empty = entry.income === 0 && entry.cost === 0;
                  return (
                    <tr
                      key={entry.month}
                      className={`border-t border-gray-100 ${
                        entry.month === month ? "bg-brand-50/60" : ""
                      }`}
                    >
                      <td className="whitespace-nowrap py-1.5 pr-3">
                        <Link
                          href={`/real-estate?month=${entry.month.slice(0, 7)}`}
                          className="hover:text-brand-700 hover:underline"
                        >
                          {monthLabel(entry.month)}
                        </Link>
                      </td>
                      <td className="py-1.5 pr-3 text-right tabular-nums text-gray-700">
                        {empty ? "—" : entry.income.toLocaleString("ja-JP")}
                      </td>
                      <td className="py-1.5 pr-3 text-right tabular-nums text-gray-700">
                        {empty ? "—" : entry.cost.toLocaleString("ja-JP")}
                      </td>
                      <td
                        className={`py-1.5 pr-3 text-right tabular-nums ${
                          empty
                            ? "text-gray-300"
                            : balance < 0
                              ? "text-red-600"
                              : balance > 0
                                ? "text-emerald-700"
                                : "text-gray-500"
                        }`}
                      >
                        {empty ? "—" : balance.toLocaleString("ja-JP")}
                      </td>
                      <td className="py-1.5">
                        <span className="flex h-3 items-center gap-0.5" aria-hidden>
                          <span
                            className="h-2 rounded-sm bg-emerald-500/70"
                            style={{ width: `${(entry.income / peak) * 50}%` }}
                          />
                          <span
                            className="h-2 rounded-sm bg-red-400/70"
                            style={{ width: `${(entry.cost / peak) * 50}%` }}
                          />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
