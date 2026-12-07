"use server";
import { revalidatePath } from "next/cache";
import { realEstateDb } from "@/lib/real-estate";

/** 文字として保存する列 */
const TEXT_FIELDS = [
  "name",
  "address",
  "contract_holder",
  "internet",
  "auto_lock",
  "caretaker",
  "mailbox",
  "renewal_fee",
  "notes",
] as const;
/** 日付として保存する列 */
const DATE_FIELDS = ["contract_start", "contract_end"] as const;
type TextField = (typeof TEXT_FIELDS)[number];
type DateField = (typeof DATE_FIELDS)[number];
export type EditableField = TextField | DateField | "key_count" | "tags";

/**
 * サーバーアクションの結果。本番ビルドの Next.js は投げた例外の文面を
 * 伏せてしまうので、入力の不備などは例外にせず、この形で返して画面に出す。
 */
export type SaveResult = { ok: true } | { ok: false; error: string };
const failed = (caught: unknown): SaveResult => ({
  ok: false,
  error: caught instanceof Error ? caught.message : "保存できませんでした。",
});

const isTextField = (f: string): f is TextField =>
  (TEXT_FIELDS as readonly string[]).includes(f);
const isDateField = (f: string): f is DateField =>
  (DATE_FIELDS as readonly string[]).includes(f);

/**
 * セル1つを保存する。スプレッドシートと同じ感覚で、入力から離れた
 * タイミングでその列だけを更新する。
 */
export async function saveRealEstateCell(
  id: string,
  field: EditableField,
  value: string | string[],
): Promise<SaveResult> {
  try {
    return await writeCell(id, field, value);
  } catch (caught) {
    return failed(caught);
  }
}

async function writeCell(
  id: string,
  field: EditableField,
  value: string | string[],
): Promise<SaveResult> {
  if (!id) throw new Error("行が不正です。");

  const patch: Record<string, unknown> = { updated_at: new Date().toISOString() };

  if (field === "tags") {
    if (!Array.isArray(value)) throw new Error("タグが不正です。");
    const tags: string[] = [];
    for (const raw of value) {
      if (typeof raw !== "string") continue;
      const tag = raw.trim().slice(0, 40);
      if (!tag || tags.includes(tag)) continue;
      tags.push(tag);
    }
    if (tags.length > 20) throw new Error("タグは20個までにしてください。");
    patch.tags = tags;
  } else if (field === "key_count") {
    if (typeof value !== "string") throw new Error("鍵の本数が不正です。");
    const text = value.trim();
    if (!text) {
      patch.key_count = null;
    } else {
      const count = Number(text);
      if (!Number.isInteger(count) || count < 0 || count > 999)
        throw new Error("鍵の本数は0〜999の整数で入力してください。");
      patch.key_count = count;
    }
  } else if (isDateField(field)) {
    if (typeof value !== "string") throw new Error("日付が不正です。");
    const text = value.trim();
    if (text && !/^\d{4}-\d{2}-\d{2}$/.test(text))
      throw new Error("日付はYYYY-MM-DDで入力してください。");
    patch[field] = text || null;
  } else if (isTextField(field)) {
    if (typeof value !== "string") throw new Error("値が不正です。");
    patch[field] = value.slice(0, 2000);
  } else {
    throw new Error("編集できない列です。");
  }

  const { error } = await realEstateDb()
    .from("real_estate_properties")
    .update(patch)
    .eq("id", id);
  if (error) throw new Error(error.message);
  revalidatePath("/real-estate");
  return { ok: true };
}

/** 行を1つ追加して、追加した行を返す（末尾に並ぶ） */
export async function addRealEstateRow(
  name: string,
): Promise<{ ok: true; row: unknown } | { ok: false; error: string }> {
  try {
    return { ok: true, row: await insertRow(name) };
  } catch (caught) {
    return { ok: false, error: caught instanceof Error ? caught.message : "行を追加できませんでした。" };
  }
}

async function insertRow(name: string) {
  const db = realEstateDb();
  const { data: last, error: lastError } = await db
    .from("real_estate_properties")
    .select("sort_order")
    .order("sort_order", { ascending: false })
    .limit(1);
  if (lastError) throw new Error(lastError.message);
  const sortOrder = (last?.[0]?.sort_order ?? 0) + 10;

  const { data, error } = await db
    .from("real_estate_properties")
    .insert({ name: name.trim().slice(0, 200), sort_order: sortOrder })
    .select("*")
    .single();
  if (error) throw new Error(error.message);
  revalidatePath("/real-estate");
  return data;
}

/** 行を削除する */
export async function deleteRealEstateRow(id: string): Promise<SaveResult> {
  try {
    if (!id) throw new Error("行が不正です。");
    const { error } = await realEstateDb()
      .from("real_estate_properties")
      .delete()
      .eq("id", id);
    if (error) throw new Error(error.message);
    revalidatePath("/real-estate");
    return { ok: true };
  } catch (caught) {
    return { ok: false, error: caught instanceof Error ? caught.message : "削除できませんでした。" };
  }
}

/** 「120,000」「120000円」のような入力を円の数値にする */
function toYen(value: string): number | null {
  const text = value.replace(/[,，\s円]/g, "").trim();
  if (!text) return null;
  const yen = Number(text);
  if (!Number.isInteger(yen) || yen < 0 || yen > 1_000_000_000)
    throw new Error("金額は0円以上の整数（10億円まで）で入力してください。");
  return yen;
}

/**
 * その物件の、その月の収入または支出を保存する。
 * 月ごとに1行なので、過去の月を直しても今月の数字は変わらない。
 */
export async function saveMonthlyRevenue(
  propertyId: string,
  month: string,
  field: "income" | "cost",
  value: string,
): Promise<SaveResult> {
  try {
    if (!propertyId) throw new Error("物件が不正です。");
    if (!/^\d{4}-\d{2}-01$/.test(month)) throw new Error("月が不正です。");
    if (field !== "income" && field !== "cost") throw new Error("列が不正です。");
    const yen = toYen(value);

    const db = realEstateDb();

    if (yen !== null) {
      // 別のタブや端末から同じ物件・同じ月を同時に保存しても落ちないよう、
      // 先に読まずに upsert する。渡した列だけが更新される。
      const { error } = await db
        .from("real_estate_monthly_revenue")
        .upsert(
          { property_id: propertyId, month, [field]: yen, updated_at: new Date().toISOString() },
          { onConflict: "property_id,month" },
        );
      if (error) throw new Error(error.message);
      revalidatePath("/real-estate");
      return { ok: true };
    }

    // 空にするときだけ、その月の行を見てから決める。
    const { data: existing, error: readError } = await db
      .from("real_estate_monthly_revenue")
      .select("id,income,cost")
      .eq("property_id", propertyId)
      .eq("month", month)
      .maybeSingle();
    if (readError) throw new Error(readError.message);

    if (existing) {
      const next = { ...existing, [field]: null };
      if (next.income === null && next.cost === null) {
        // 両方空になったら、その月の行は残さない
        const { error } = await db
          .from("real_estate_monthly_revenue")
          .delete()
          .eq("id", existing.id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await db
          .from("real_estate_monthly_revenue")
          .update({ [field]: null, updated_at: new Date().toISOString() })
          .eq("id", existing.id);
        if (error) throw new Error(error.message);
      }
    }
    revalidatePath("/real-estate");
    return { ok: true };
  } catch (caught) {
    return failed(caught);
  }
}
