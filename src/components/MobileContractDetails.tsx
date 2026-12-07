"use client";

import { useState, useTransition } from "react";
import {
  createMobileContractDetailAction,
  deleteMobileContractDetailAction,
  updateMobileContractDetailAction,
} from "@/app/actions";
import type { MobileContractDetail } from "@/lib/types";
import type { MobileContractField } from "@/lib/data";
import { formatPostalCode } from "@/lib/postal";

/**
 * 横幅のクラス。Tailwind は書かれた文字列をそのまま探すので、
 * `lg:col-span-${n}` のような組み立て方はできない。
 */
function spanClass(span: 2 | 3 | 4 | undefined, wide: boolean): string {
  if (span === 4) return "lg:col-span-4";
  if (span === 3) return "lg:col-span-3";
  if (span === 2 || wide) return "lg:col-span-2";
  return "";
}

function ContractInput({
  companyId,
  detailId,
  field,
  label,
  placeholder,
  value,
  type = "text",
  wide = false,
  span,
  format,
  maxLength,
  onError,
}: {
  companyId: string;
  detailId: string;
  field: MobileContractField;
  label: string;
  placeholder?: string;
  value: string | number | null;
  type?: "text" | "date" | "number";
  wide?: boolean;
  /** 横幅（lg 以上で何列ぶん使うか）。wide より細かく指定したいとき用 */
  span?: 2 | 3 | 4;
  /** 保存の前に入力を整える（郵便番号を 123-4567 の形にするなど） */
  format?: (value: string) => string;
  /**
   * 入力できる文字数。保存側にも上限があるので、黙って切り詰められないよう
   * ここで止める。
   */
  maxLength?: number;
  onError: (message: string | null) => void;
}) {
  const initial = value == null ? "" : String(value);
  const [current, setCurrent] = useState(initial);
  const [saved, setSaved] = useState(initial);
  const [pending, startTransition] = useTransition();

  const save = () => {
    const next = format ? format(current.trim()) : current.trim();
    if (next !== current) setCurrent(next);
    if (next === saved) return;
    onError(null);
    startTransition(async () => {
      try {
        await updateMobileContractDetailAction(
          companyId,
          detailId,
          field,
          next,
        );
        setSaved(next);
      } catch {
        setCurrent(saved);
        onError("保存できませんでした。もう一度入力してください。");
      }
    });
  };

  return (
    <label className={`block min-w-0 ${spanClass(span, wide)}`}>
      <span className="mb-1 block text-[10px] font-medium text-gray-500">
        {label}
      </span>
      <input
        type={type}
        min={type === "number" ? 0 : undefined}
        step={type === "number" ? 1 : undefined}
        inputMode={type === "number" ? "numeric" : undefined}
        maxLength={type === "text" ? (maxLength ?? 120) : undefined}
        value={current}
        placeholder={placeholder}
        disabled={pending}
        onChange={(event) => setCurrent(event.target.value)}
        onBlur={save}
        onKeyDown={(event) => {
          if (event.key === "Enter") event.currentTarget.blur();
        }}
        className="w-full rounded-md border border-gray-200 bg-white px-2 py-1.5 text-xs text-gray-700 outline-none transition placeholder:text-gray-400 focus:border-brand-400 focus:ring-1 focus:ring-brand-300 disabled:opacity-60"
      />
    </label>
  );
}

/** モバイル回線の契約端末を、端末ごとに追加・編集する */
export function MobileContractDetails({
  companyId,
  service,
  details,
}: {
  companyId: string;
  service: string;
  details: MobileContractDetail[];
}) {
  const [rows, setRows] = useState(details);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const addRow = () => {
    setError(null);
    startTransition(async () => {
      try {
        const detail = await createMobileContractDetailAction(
          companyId,
          service,
        );
        setRows((current) => [...current, detail]);
      } catch {
        setError("端末を追加できませんでした。もう一度お試しください。");
      }
    });
  };

  const removeRow = (id: string) => {
    if (!window.confirm("この契約端末の記録を削除しますか？")) return;
    const previous = rows;
    setRows((current) => current.filter((row) => row.id !== id));
    setError(null);
    startTransition(async () => {
      try {
        await deleteMobileContractDetailAction(companyId, id);
      } catch {
        setRows(previous);
        setError("削除できませんでした。もう一度お試しください。");
      }
    });
  };

  return (
    <section className="rounded-md border border-gray-200 bg-white p-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[11px] font-semibold text-gray-700">
          契約端末{rows.length > 0 ? `（${rows.length}台）` : ""}
        </p>
        <button
          type="button"
          disabled={pending}
          onClick={addRow}
          className="rounded-md px-2 py-1 text-[11px] font-medium text-brand-600 transition hover:bg-brand-50 disabled:opacity-50"
        >
          + 端末を追加
        </button>
      </div>

      {rows.length === 0 ? (
        <p className="py-2 text-center text-[10px] text-gray-400">
          契約した端末を追加してください
        </p>
      ) : (
        <div className="mt-1.5 space-y-2">
          {rows.map((detail, index) => (
            <div
              key={detail.id}
              className="rounded-md border border-gray-100 bg-gray-50/70 p-2"
            >
              <div className="mb-1.5 flex items-center justify-between">
                <p className="text-[10px] font-semibold text-gray-500">
                  端末 {index + 1}
                </p>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => removeRow(detail.id)}
                  aria-label={`端末 ${index + 1} の記録を削除`}
                  className="rounded px-1.5 py-0.5 text-[10px] text-red-500 transition hover:bg-red-50 disabled:opacity-50"
                >
                  削除
                </button>
              </div>
              <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-6">
                <ContractInput
                  companyId={companyId}
                  detailId={detail.id}
                  field="device_model"
                  label="契約機種名"
                  placeholder="例：iPhone 16 Pro"
                  value={detail.device_model}
                  wide
                  onError={setError}
                />
                <ContractInput
                  companyId={companyId}
                  detailId={detail.id}
                  field="sale_price"
                  label="売却価格（円）"
                  placeholder="例：98000"
                  value={detail.sale_price}
                  type="number"
                  onError={setError}
                />
                <ContractInput
                  companyId={companyId}
                  detailId={detail.id}
                  field="sale_destination"
                  label="売却先"
                  placeholder="例：買取店名"
                  value={detail.sale_destination}
                  onError={setError}
                />
                <ContractInput
                  companyId={companyId}
                  detailId={detail.id}
                  field="contract_person"
                  label="契約担当者"
                  value={detail.contract_person}
                  onError={setError}
                />
                <ContractInput
                  companyId={companyId}
                  detailId={detail.id}
                  field="contracted_on"
                  label="契約日"
                  value={detail.contracted_on}
                  type="date"
                  onError={setError}
                />
              </div>

              {/* 端末の送り先 */}
              <div className="mt-1.5 grid grid-cols-1 gap-1.5 border-t border-gray-200 pt-1.5 sm:grid-cols-2 lg:grid-cols-6">
                <ContractInput
                  companyId={companyId}
                  detailId={detail.id}
                  field="assigned_postal_code"
                  label="払い当て郵便番号"
                  placeholder="例：150-0031"
                  value={detail.assigned_postal_code}
                  format={formatPostalCode}
                  onError={setError}
                />
                <ContractInput
                  companyId={companyId}
                  detailId={detail.id}
                  field="assigned_address"
                  label="払い当て住所"
                  placeholder="例：東京都渋谷区桜丘町4-14 ○○ビル301"
                  value={detail.assigned_address}
                  maxLength={200}
                  span={3}
                  onError={setError}
                />
                <ContractInput
                  companyId={companyId}
                  detailId={detail.id}
                  field="recipient_name"
                  label="受取人"
                  placeholder="例：山田 太郎"
                  value={detail.recipient_name}
                  span={2}
                  onError={setError}
                />
              </div>
            </div>
          ))}
        </div>
      )}

      {error && (
        <p role="alert" className="mt-1.5 text-[10px] text-red-600">
          {error}
        </p>
      )}
    </section>
  );
}
