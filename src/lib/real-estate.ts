import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabase } from "./supabase";

/** 不動産スプレッドシートの1行 */
export type RealEstateRow = {
  id: string;
  sort_order: number;
  name: string;
  tags: string[];
  address: string;
  contract_holder: string;
  contract_start: string | null;
  contract_end: string | null;
  internet: string;
  auto_lock: string;
  caretaker: string;
  mailbox: string;
  key_count: number | null;
  renewal_fee: string;
  notes: string;
  created_at: string;
  updated_at: string;
};

/** 物件の、ある月の収入と支出。月ごとに1行で残す。 */
export type MonthlyRevenue = {
  id: string;
  property_id: string;
  /** その月の1日（YYYY-MM-01） */
  month: string;
  income: number | null;
  cost: number | null;
  note: string;
};

/** 画面に渡す1行（選んだ月の金額を混ぜたもの） */
export type SheetRow = RealEstateRow & {
  monthly_income: number | null;
  monthly_cost: number | null;
};

/** 月の合計（過去の推移を出すのに使う） */
export type MonthTotal = { month: string; income: number; cost: number };

/** タグの選択肢（Notionの不動産データベースと同じ並び） */
export const REAL_ESTATE_TAGS = ["賃貸中", "自社所有", "解約", "テンプレート"] as const;
/** インターネットの選択肢 */
export const INTERNET_OPTIONS = ["契約なし", "備え付け", "契約あり"] as const;
/** 有無で答える列の選択肢 */
export const PRESENCE_OPTIONS = ["有", "無"] as const;

export function realEstateDb() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  // サービスロールキーはサーバー側だけで使う。NEXT_PUBLIC_ を付けてはいけない。
  if (url && key) return createClient(url, key, { auth: { persistSession: false } });
  const client = getSupabase();
  if (!client) throw new Error("不動産スプレッドシートにはSupabaseの接続設定が必要です。");
  return client;
}

/** 日本時間での「今月の1日」 */
export function currentMonth(): string {
  const tokyo = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
  }).format(new Date());
  return `${tokyo.slice(0, 7)}-01`;
}

/** "2026-12" や "2026-12-20" を、その月の1日にそろえる */
export function normalizeMonth(value: string | undefined | null): string {
  if (!value) return currentMonth();
  const match = /^(\d{4})-(\d{2})/.exec(value.trim());
  if (!match) return currentMonth();
  const month = Number(match[2]);
  if (month < 1 || month > 12) return currentMonth();
  return `${match[1]}-${match[2]}-01`;
}

/** 月を前後に動かす */
export function shiftMonth(month: string, diff: number): string {
  const [year, index] = month.split("-").map(Number);
  const moved = new Date(Date.UTC(year, index - 1 + diff, 1));
  return `${moved.getUTCFullYear()}-${String(moved.getUTCMonth() + 1).padStart(2, "0")}-01`;
}

/** 「2026年12月」の形にする */
export function monthLabel(month: string): string {
  const [year, index] = month.split("-");
  return `${year}年${Number(index)}月`;
}

/** 表示順（sort_order → 作成日）で全行を取得する */
export async function getRealEstateRows(): Promise<RealEstateRow[]> {
  const { data, error } = await realEstateDb()
    .from("real_estate_properties")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });
  if (error) throw new Error(error.message);
  return (data ?? []) as RealEstateRow[];
}

/** 選んだ月の収入・支出を物件ごとに取る */
export async function getMonthlyRevenue(month: string): Promise<MonthlyRevenue[]> {
  const { data, error } = await realEstateDb()
    .from("real_estate_monthly_revenue")
    .select("*")
    .eq("month", month);
  if (error) throw new Error(error.message);
  return (data ?? []) as MonthlyRevenue[];
}

/** 直近 count か月分の合計を、古い月から順に返す（入力が無い月は0） */
export async function getMonthTotals(from: string, count: number): Promise<MonthTotal[]> {
  const months: string[] = [];
  for (let i = count - 1; i >= 0; i -= 1) months.push(shiftMonth(from, -i));

  const { data, error } = await realEstateDb()
    .from("real_estate_monthly_revenue")
    .select("month,income,cost")
    .gte("month", months[0])
    .lte("month", months[months.length - 1]);
  if (error) throw new Error(error.message);

  const totals = new Map(months.map((month) => [month, { month, income: 0, cost: 0 }]));
  for (const record of (data ?? []) as { month: string; income: number | null; cost: number | null }[]) {
    const entry = totals.get(record.month);
    if (!entry) continue;
    entry.income += record.income ?? 0;
    entry.cost += record.cost ?? 0;
  }
  return months.map((month) => totals.get(month) as MonthTotal);
}

/** 物件に選んだ月の金額をくっつけて、表に出せる形にする */
export function mergeMonth(rows: RealEstateRow[], revenue: MonthlyRevenue[]): SheetRow[] {
  const byProperty = new Map(revenue.map((record) => [record.property_id, record]));
  return rows.map((row) => ({
    ...row,
    monthly_income: byProperty.get(row.id)?.income ?? null,
    monthly_cost: byProperty.get(row.id)?.cost ?? null,
  }));
}
