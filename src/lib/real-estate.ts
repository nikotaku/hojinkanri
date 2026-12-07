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
  /** 月額の収入（円） */
  monthly_income: number | null;
  /** 月額の支出（円） */
  monthly_cost: number | null;
  notes: string;
  created_at: string;
  updated_at: string;
};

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
