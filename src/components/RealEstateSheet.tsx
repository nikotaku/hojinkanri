"use client";

import { useMemo, useRef, useState } from "react";
import type { RealEstateRow } from "@/lib/real-estate";
import {
  addRealEstateRow,
  deleteRealEstateRow,
  saveRealEstateCell,
  type EditableField,
} from "@/app/real-estate/actions";

type Props = {
  rows: RealEstateRow[];
  tagOptions: readonly string[];
  internetOptions: readonly string[];
  presenceOptions: readonly string[];
};

/** セルの見た目。枠を消して、触ったときだけ枠が出るようにする（表計算っぽさ） */
const cell =
  "w-full rounded-md border border-transparent bg-transparent px-2 py-1.5 text-sm text-gray-900 hover:border-gray-200 focus:border-brand-500 focus:bg-white focus:outline-none focus:ring-1 focus:ring-brand-500";

const columns: { key: string; label: string; width: string }[] = [
  { key: "name", label: "名前", width: "min-w-[200px]" },
  { key: "tags", label: "タグ", width: "min-w-[310px]" },
  { key: "address", label: "住所", width: "min-w-[260px]" },
  { key: "contract_holder", label: "契約名義人", width: "min-w-[120px]" },
  { key: "period", label: "契約期間", width: "min-w-[230px]" },
  { key: "internet", label: "インターネット", width: "min-w-[120px]" },
  { key: "auto_lock", label: "オートロック", width: "min-w-[90px]" },
  { key: "caretaker", label: "管理人の常駐", width: "min-w-[90px]" },
  { key: "mailbox", label: "郵便ポスト", width: "min-w-[170px]" },
  { key: "key_count", label: "鍵の本数", width: "min-w-[90px]" },
  { key: "renewal_fee", label: "更新事務手数料", width: "min-w-[150px]" },
  { key: "notes", label: "メモ", width: "min-w-[200px]" },
];

/**
 * 不動産の一覧を、Web上でそのまま編集できる表にする。
 * 1セルずつ、入力から離れた（または選び直した）時点で保存する。
 */
export function RealEstateSheet({ rows, tagOptions, internetOptions, presenceOptions }: Props) {
  const [data, setData] = useState(rows);
  const [busy, setBusy] = useState(0);
  const [savedAt, setSavedAt] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [keyword, setKeyword] = useState("");
  const [tagFilter, setTagFilter] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  // 画面に出している行の「いま」の値。setData は次の描画まで反映されないので、
  // 連続でタップされたときに古い値から次の値を組み立てないよう、ここから読む。
  const rowsRef = useRef(rows);
  // 保存は1件ずつ順番に流す。先に出した更新が後から届いて、新しい値を
  // 上書きしてしまうのを防ぐ。
  const queue = useRef<Promise<unknown>>(Promise.resolve());

  /** 画面の値を書き換える（rowsRef と state を必ず一緒に動かす） */
  function setRows(next: (current: RealEstateRow[]) => RealEstateRow[]) {
    rowsRef.current = next(rowsRef.current);
    setData(rowsRef.current);
  }

  const visible = useMemo(() => {
    const word = keyword.trim().toLowerCase();
    return data.filter((row) => {
      if (tagFilter && !(row.tags ?? []).includes(tagFilter)) return false;
      if (!word) return true;
      return [
        row.name,
        row.address,
        row.contract_holder,
        row.mailbox,
        row.renewal_fee,
        row.notes,
        (row.tags ?? []).join(" "),
      ]
        .join(" ")
        .toLowerCase()
        .includes(word);
    });
  }, [data, keyword, tagFilter]);

  /** 1セルを保存する。失敗したら、そのセルだけ元の値に戻す。 */
  function save(rowId: string, field: EditableField, value: string | string[]) {
    const previous = (rowsRef.current.find((r) => r.id === rowId) as unknown as Record<
      string,
      unknown
    >)?.[field];
    setRows((current) =>
      current.map((r) => (r.id === rowId ? { ...r, [field]: normalize(field, value) } : r)),
    );
    setBusy((n) => n + 1);
    setError("");
    const run = queue.current.then(async () => {
      try {
        await saveRealEstateCell(rowId, field, value);
        setSavedAt(Date.now());
      } catch (caught) {
        setRows((current) =>
          current.map((r) => (r.id === rowId ? { ...r, [field]: previous } : r)),
        );
        setError(caught instanceof Error ? caught.message : "保存できませんでした。");
      } finally {
        setBusy((n) => n - 1);
      }
    });
    queue.current = run;
    return run;
  }

  /** 文字入力は、変わっていなければ保存しない */
  function saveIfChanged(rowId: string, field: EditableField, value: string) {
    const row = rowsRef.current.find((r) => r.id === rowId);
    const current = (row as unknown as Record<string, unknown> | undefined)?.[field];
    const currentText = current == null ? "" : String(current);
    if (currentText === value) return;
    void save(rowId, field, value);
  }

  function toggleTag(rowId: string, tag: string) {
    const tags = rowsRef.current.find((r) => r.id === rowId)?.tags ?? [];
    void save(rowId, "tags", tags.includes(tag) ? tags.filter((t) => t !== tag) : [...tags, tag]);
  }

  async function addRow() {
    setAdding(true);
    setError("");
    try {
      const created = (await addRealEstateRow("")) as RealEstateRow;
      setRows((current) => [...current, created]);
      setKeyword("");
      setTagFilter(null);
      // 追加した行の「名前」にすぐ入力できるようにする
      window.requestAnimationFrame(() => {
        document.getElementById(`name-${created.id}`)?.focus();
      });
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "行を追加できませんでした。");
    } finally {
      setAdding(false);
    }
  }

  async function removeRow(row: RealEstateRow) {
    const label = row.name.trim() || "名前のない行";
    if (!window.confirm(`「${label}」を削除します。元に戻せません。よろしいですか？`)) return;
    setRows((current) => current.filter((r) => r.id !== row.id));
    setBusy((n) => n + 1);
    setError("");
    const run = queue.current.then(async () => {
      try {
        await deleteRealEstateRow(row.id);
        setSavedAt(Date.now());
      } catch (caught) {
        // 消した行を元の位置に戻す
        setRows((current) =>
          current.some((r) => r.id === row.id)
            ? current
            : [...current, row].sort(
                (a, b) =>
                  a.sort_order - b.sort_order || a.created_at.localeCompare(b.created_at),
              ),
        );
        setError(caught instanceof Error ? caught.message : "削除できませんでした。");
      } finally {
        setBusy((n) => n - 1);
      }
    });
    queue.current = run;
    await run;
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <input
          className="min-w-[180px] flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm"
          placeholder="物件名・住所・名義人で絞り込み"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
          aria-label="絞り込み"
        />
        <div className="flex flex-wrap gap-1.5">
          {tagOptions.map((tag) => (
            <button
              key={tag}
              type="button"
              onClick={() => setTagFilter(tagFilter === tag ? null : tag)}
              className={`rounded-full px-3 py-1.5 text-xs font-medium transition ${
                tagFilter === tag
                  ? "bg-brand-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {tag}
            </button>
          ))}
        </div>
        <span className="ml-auto text-xs text-gray-500" aria-live="polite">
          {busy > 0 ? "保存中…" : savedAt ? "保存しました ✓" : `${data.length}件`}
        </span>
      </div>

      {error && (
        <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>
      )}

      <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
        <table className="min-w-full border-collapse text-sm">
          <thead>
            <tr className="bg-gray-50 text-left text-xs font-semibold text-gray-600">
              {columns.map((column, index) => (
                <th
                  key={column.key}
                  className={`${column.width} whitespace-nowrap border-b border-gray-200 px-2 py-2 ${
                    index === 0 ? "sticky left-0 z-10 bg-gray-50" : ""
                  }`}
                >
                  {column.label}
                </th>
              ))}
              <th className="w-12 border-b border-gray-200 px-2 py-2" aria-label="操作" />
            </tr>
          </thead>
          <tbody>
            {visible.map((row) => (
              <tr key={row.id} className="border-b border-gray-100 last:border-b-0 hover:bg-gray-50/60">
                <td className="sticky left-0 z-10 bg-white px-1 py-1 align-top">
                  <input
                    id={`name-${row.id}`}
                    className={`${cell} font-medium`}
                    defaultValue={row.name}
                    placeholder="物件名"
                    aria-label="名前"
                    onBlur={(event) => saveIfChanged(row.id, "name", event.target.value)}
                  />
                </td>
                <td className="px-1 py-1 align-top">
                  <div className="flex flex-wrap gap-1 px-1 py-0.5">
                    {tagOptions.map((tag) => {
                      const on = (row.tags ?? []).includes(tag);
                      return (
                        <button
                          key={tag}
                          type="button"
                          onClick={() => toggleTag(row.id, tag)}
                          aria-pressed={on}
                          className={`rounded-full px-2.5 py-0.5 text-xs font-medium transition ${
                            on
                              ? "bg-brand-100 text-brand-700 ring-1 ring-brand-300"
                              : "bg-gray-100 text-gray-400 hover:bg-gray-200 hover:text-gray-600"
                          }`}
                        >
                          {tag}
                        </button>
                      );
                    })}
                  </div>
                </td>
                <td className="px-1 py-1 align-top">
                  <GrowingTextarea
                    label="住所"
                    placeholder="〒・住所"
                    defaultValue={row.address}
                    onCommit={(value) => saveIfChanged(row.id, "address", value)}
                  />
                </td>
                <td className="px-1 py-1 align-top">
                  <input
                    className={cell}
                    defaultValue={row.contract_holder}
                    aria-label="契約名義人"
                    onBlur={(event) => saveIfChanged(row.id, "contract_holder", event.target.value)}
                  />
                </td>
                <td className="px-1 py-1 align-top">
                  <div className="flex items-center gap-1">
                    <DateCell
                      label="契約開始日"
                      value={row.contract_start}
                      onPick={(value) => saveIfChanged(row.id, "contract_start", value)}
                    />
                    <span className="text-xs text-gray-400">〜</span>
                    <DateCell
                      label="契約終了日"
                      value={row.contract_end}
                      onPick={(value) => saveIfChanged(row.id, "contract_end", value)}
                    />
                  </div>
                </td>
                <td className="px-1 py-1 align-top">
                  <SelectCell
                    label="インターネット"
                    value={row.internet}
                    options={internetOptions}
                    onPick={(value) => save(row.id, "internet", value)}
                  />
                </td>
                <td className="px-1 py-1 align-top">
                  <SelectCell
                    label="オートロック"
                    value={row.auto_lock}
                    options={presenceOptions}
                    onPick={(value) => save(row.id, "auto_lock", value)}
                  />
                </td>
                <td className="px-1 py-1 align-top">
                  <SelectCell
                    label="管理人の常駐"
                    value={row.caretaker}
                    options={presenceOptions}
                    onPick={(value) => save(row.id, "caretaker", value)}
                  />
                </td>
                <td className="px-1 py-1 align-top">
                  <input
                    className={cell}
                    defaultValue={row.mailbox}
                    placeholder="右へ2回…"
                    aria-label="郵便ポスト"
                    onBlur={(event) => saveIfChanged(row.id, "mailbox", event.target.value)}
                  />
                </td>
                <td className="px-1 py-1 align-top">
                  <input
                    className={cell}
                    type="number"
                    min={0}
                    max={999}
                    inputMode="numeric"
                    defaultValue={row.key_count ?? ""}
                    aria-label="鍵の本数"
                    onBlur={(event) => saveIfChanged(row.id, "key_count", event.target.value)}
                  />
                </td>
                <td className="px-1 py-1 align-top">
                  <input
                    className={cell}
                    defaultValue={row.renewal_fee}
                    aria-label="更新事務手数料"
                    onBlur={(event) => saveIfChanged(row.id, "renewal_fee", event.target.value)}
                  />
                </td>
                <td className="px-1 py-1 align-top">
                  <GrowingTextarea
                    label="メモ"
                    defaultValue={row.notes}
                    onCommit={(value) => saveIfChanged(row.id, "notes", value)}
                  />
                </td>
                <td className="px-1 py-1 align-top">
                  <button
                    type="button"
                    onClick={() => void removeRow(row)}
                    aria-label={`${row.name || "この行"}を削除`}
                    className="rounded-md px-2 py-1 text-gray-300 transition hover:bg-red-50 hover:text-red-600"
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
            {visible.length === 0 && (
              <tr>
                <td colSpan={columns.length + 1} className="px-3 py-6 text-center text-sm text-gray-500">
                  {data.length === 0 ? "行がありません。" : "条件に合う行がありません。"}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <button
        type="button"
        onClick={() => void addRow()}
        disabled={adding}
        className="rounded-lg border border-dashed border-gray-300 px-4 py-2 text-sm font-medium text-gray-600 transition hover:border-brand-400 hover:text-brand-700 disabled:opacity-60"
      >
        {adding ? "追加中…" : "＋ 行を追加"}
      </button>
    </div>
  );
}

/**
 * 日付のセル。空のときは type="date" のままだと全行に mm/dd/yyyy が並んで
 * うるさいので、触るまでは普通の入力欄として出しておく。
 */
function DateCell({
  label,
  value,
  onPick,
}: {
  label: string;
  value: string | null;
  onPick: (value: string) => void;
}) {
  const [editing, setEditing] = useState(Boolean(value));
  return (
    <input
      type={editing ? "date" : "text"}
      aria-label={label}
      placeholder={label.replace("契約", "")}
      className={`${cell} min-w-0 flex-1`}
      defaultValue={value ?? ""}
      onFocus={() => setEditing(true)}
      onChange={(event) => onPick(event.target.value)}
      onBlur={(event) => {
        if (!event.target.value) setEditing(false);
      }}
    />
  );
}

/** 住所やメモ用。中身の高さに合わせて伸びる。 */
function GrowingTextarea({
  label,
  placeholder,
  defaultValue,
  onCommit,
}: {
  label: string;
  placeholder?: string;
  defaultValue: string;
  onCommit: (value: string) => void;
}) {
  const fit = (element: HTMLTextAreaElement | null) => {
    if (!element) return;
    element.style.height = "auto";
    element.style.height = `${Math.max(element.scrollHeight, 34)}px`;
  };
  return (
    <textarea
      ref={fit}
      aria-label={label}
      placeholder={placeholder}
      rows={1}
      className={`${cell} resize-none overflow-hidden`}
      defaultValue={defaultValue}
      onInput={(event) => fit(event.currentTarget)}
      onBlur={(event) => onCommit(event.target.value)}
    />
  );
}

/** 選択式のセル。未設定も選べる。 */
function SelectCell({
  label,
  value,
  options,
  onPick,
}: {
  label: string;
  value: string;
  options: readonly string[];
  onPick: (value: string) => void | Promise<void>;
}) {
  return (
    <select
      aria-label={label}
      className={`${cell} ${value ? "" : "text-gray-400"}`}
      value={value || ""}
      onChange={(event) => void onPick(event.target.value)}
    >
      <option value="">—</option>
      {options.map((option) => (
        <option key={option} value={option}>
          {option}
        </option>
      ))}
    </select>
  );
}

/** 画面側の行データを、保存した値と同じ形にそろえる */
function normalize(field: EditableField, value: string | string[]) {
  if (field === "tags") return value as string[];
  const text = typeof value === "string" ? value : "";
  if (field === "key_count") return text.trim() === "" ? null : Number(text);
  if (field === "contract_start" || field === "contract_end") return text.trim() || null;
  return text;
}
