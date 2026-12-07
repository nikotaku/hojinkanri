import "server-only";
import { createClient } from "@supabase/supabase-js";
import { getSupabase } from "./supabase";

export type NumberStatus = "available" | "applying" | "active" | "suspended" | "cancelled";
/** 契約の種別 */
export type ContractKind = "050" | "携帯" | "SIM";

/** 種別ごとの見え方と、番号欄の入力ルール */
export const CONTRACT_KINDS: {
  kind: ContractKind;
  label: string;
  heading: string;
  numberLabel: string;
  placeholder: string;
  /** 番号の形。SIMは識別子なので形を決めない */
  pattern?: RegExp;
  patternHint?: string;
}[] = [
  {
    kind: "050",
    label: "050番号",
    heading: "050番号",
    numberLabel: "050番号",
    placeholder: "05012345678",
    pattern: /^050\d{8}$/,
    patternHint: "050番号は11桁の数字で入力してください。",
  },
  {
    kind: "携帯",
    label: "携帯番号",
    heading: "現在契約してる携帯番号",
    numberLabel: "携帯番号",
    placeholder: "09012345678",
    pattern: /^0[789]0\d{8}$/,
    patternHint: "携帯番号は070・080・090で始まる11桁の数字で入力してください。",
  },
  {
    kind: "SIM",
    label: "SIM",
    heading: "現在契約しているSIM",
    numberLabel: "SIMの識別（ICCID・回線名など）",
    placeholder: "8981100000000000000",
  },
];

export const CONTRACT_KIND_VALUES = CONTRACT_KINDS.map((k) => k.kind);
export type ApplicationStatus = "draft" | "submitted" | "reviewing" | "approved" | "rejected" | "activated" | "cancelled";

export type Phone050 = {
  id: string;
  /** 契約の種別（050 / 携帯 / SIM） */
  kind: ContractKind;
  /** 契約期間 */
  contract_start: string | null;
  contract_end: string | null;
  phone_number: string; provider: string | null;
  purchased_on: string | null; monthly_cost: number | null;
  contract_company_id: string | null; status: NumberStatus;
  /** この番号を使ったサービス名のタグ */
  service_tags: string[] | null;
  notes: string | null; created_at: string; updated_at: string;
};
export type IvryApplication = {
  id: string; phone_id: string; company_id: string | null;
  application_date: string; status: ApplicationStatus;
  ivry_account: string | null; ivry_management_url: string | null;
  application_reference: string | null; activated_on: string | null;
  notes: string | null; created_at: string;
};

function db() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  // Service-role keys are only used on the server; never use NEXT_PUBLIC_ for them.
  if (url && key) return createClient(url, key, { auth: { persistSession: false } });
  const client = getSupabase();
  if (!client) throw new Error("契約管理にはSupabaseの接続設定が必要です。");
  return client;
}
export async function get050Data() {
  const client = db();
  const [phones, apps, companies] = await Promise.all([
    client.from("phone_050_numbers").select("*").order("created_at", { ascending: false }),
    client.from("phone_050_ivry_applications").select("*").order("created_at", { ascending: false }),
    client.from("companies").select("id,name").order("name"),
  ]);
  if (phones.error) throw new Error(phones.error.message);
  if (apps.error) throw new Error(apps.error.message);
  if (companies.error) throw new Error(companies.error.message);
  return {
    phones: (phones.data ?? []) as Phone050[],
    applications: (apps.data ?? []) as IvryApplication[],
    companies: (companies.data ?? []) as {id:string;name:string}[],
  };
}
export function phoneDb() { return db(); }
