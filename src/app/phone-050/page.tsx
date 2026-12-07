import { CONTRACT_KINDS, get050Data, type ContractKind, type Phone050 } from "@/lib/phone-050";
import { createPhone050, createIvryApplication, updateIvryApplication, updatePhone050, updatePhoneContractAction } from "./actions";
import { PageHeader } from "@/components/PageHeader";
import { Phone050ServiceTags } from "@/components/Phone050ServiceTags";
import { ACCOUNT_SERVICES, BILLING_SERVICES, MOBILE_SERVICES, OTHER_SERVICES, TAXI_SERVICES } from "@/lib/types";

export const dynamic="force-dynamic";
const numberLabels:Record<string,string>={available:"未使用",applying:"申込中",active:"利用中",suspended:"停止中",cancelled:"解約済"};
const applicationLabels:Record<string,string>={draft:"下書き",submitted:"申込済",reviewing:"審査中",approved:"承認",rejected:"否決",activated:"開通済",cancelled:"取消"};
const numberOptions=Object.entries(numberLabels);
const applicationOptions=Object.entries(applicationLabels);
const field="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900";
const btn="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700";
const yen=(v:number|null)=>v==null?"未登録":`${Number(v).toLocaleString("ja-JP")}円`;
/** 契約期間を「2025/06/26 〜 2027/06/30」の形にする */
function periodText(p:Phone050){
  const f=(d:string|null)=>d?d.replace(/-/g,"/"):"";
  if(!p.contract_start&&!p.contract_end)return "未登録";
  return `${f(p.contract_start)||"—"} 〜 ${f(p.contract_end)||"—"}`;
}

export default async function ContractsPage(){
  const {phones,applications,companies}=await get050Data();
  const names=new Map(companies.map(c=>[c.id,c.name]));
  const counts={total:phones.length,free:phones.filter(p=>p.status==="available").length,applying:phones.filter(p=>p.status==="applying").length,active:phones.filter(p=>p.status==="active").length};
  // 解約済み以外の月額を足した、いまかかっている金額
  const monthlyTotal=phones.filter(p=>p.status!=="cancelled").reduce((sum,p)=>sum+(p.monthly_cost==null?0:Number(p.monthly_cost)),0);
  // 候補タグ：すでに他の番号で使っているものを先に出し、入力補完にはアプリが扱うサービス名も並べる。
  const usedTags=[...new Set(phones.flatMap(p=>p.service_tags??[]))].sort((a,b)=>a.localeCompare(b,"ja"));
  const quickTags=[...new Set(["アイブリー",...usedTags])];
  const tagOptions=[...new Set([...quickTags,...TAXI_SERVICES,...MOBILE_SERVICES,...BILLING_SERVICES,...OTHER_SERVICES,...ACCOUNT_SERVICES])];
  const byKind=(kind:ContractKind)=>phones.filter(p=>(p.kind??"050")===kind);

  return <div className="space-y-7">
    <PageHeader title="契約管理" description="050番号・携帯番号・SIMの契約先と契約期間・月額をまとめて管理" />

    <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
      {([["登録数",String(counts.total)],["未使用",String(counts.free)],["申込中",String(counts.applying)],["利用中",String(counts.active)],["月額合計",`${monthlyTotal.toLocaleString("ja-JP")}円`]] as const).map(([label,count])=>
        <div key={label} className="rounded-xl border bg-white p-4"><div className="text-xs text-gray-500">{label}</div><div className="text-2xl font-semibold tabular-nums">{count}</div></div>)}
    </div>

    <details className="rounded-xl border bg-white p-5" open={phones.length===0}>
      <summary className="cursor-pointer font-semibold">＋ 契約を登録</summary>
      <form action={createPhone050} className="mt-4 grid gap-3 md:grid-cols-2">
        <label className="text-sm">種別（必須）
          <select className={field} name="kind" defaultValue="050" required>
            {CONTRACT_KINDS.map(k=><option key={k.kind} value={k.kind}>{k.label}</option>)}
          </select>
        </label>
        <label className="text-sm">番号・識別（必須）
          <input className={field} name="phone_number" placeholder="05012345678 / 09012345678 / ICCID" required />
          <span className="mt-1 block text-xs text-gray-500">050は050+8桁、携帯は070・080・090+8桁。SIMは自由に入力できます。</span>
        </label>
        <label className="text-sm">購入先・通信事業者<input className={field} name="provider" placeholder="購入先" /></label>
        <label className="text-sm">購入日<input className={field} name="purchased_on" type="date" /></label>
        <label className="text-sm">契約開始日<input className={field} name="contract_start" type="date" /></label>
        <label className="text-sm">契約終了日<input className={field} name="contract_end" type="date" /></label>
        <label className="text-sm">月額費用（円）<input className={field} name="monthly_cost" type="number" min="0" step="0.01" /></label>
        <label className="text-sm">契約法人<select className={field} name="contract_company_id"><option value="">未設定</option>{companies.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label className="text-sm md:col-span-2">メモ<textarea className={field} name="notes" rows={2}/></label>
        <button className={btn}>登録する</button>
      </form>
    </details>

    {CONTRACT_KINDS.map(kindDef=>{
      const list=byKind(kindDef.kind);
      const kindTotal=list.filter(p=>p.status!=="cancelled").reduce((sum,p)=>sum+(p.monthly_cost==null?0:Number(p.monthly_cost)),0);
      return <section key={kindDef.kind} className="rounded-xl border bg-white p-5">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">{kindDef.heading}</h2>
          <p className="text-sm text-gray-500 tabular-nums">{list.length}件／月額 {kindTotal.toLocaleString("ja-JP")}円</p>
        </div>
        {list.length===0?<p className="text-sm text-gray-500">登録はありません。上の「＋ 契約を登録」から追加できます。</p>:
        <div className="space-y-3">{list.map(p=>{
          const related=applications.filter(a=>a.phone_id===p.id);
          return <details key={p.id} className="group rounded-lg border p-3">
            <summary className="cursor-pointer">
              <span className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold">{p.phone_number}</span>
                <span className="text-sm text-gray-600">{numberLabels[p.status]||p.status}｜{p.contract_company_id?names.get(p.contract_company_id)||"法人不明":"法人未設定"}｜{yen(p.monthly_cost)}／月</span>
              </span>
              <span className="mt-1 block text-xs text-gray-500 tabular-nums">契約期間：{periodText(p)}</span>
              {(p.service_tags??[]).length>0&&<span className="mt-1.5 flex flex-wrap gap-1.5 group-open:hidden">{(p.service_tags??[]).map(tag=><span key={tag} className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">{tag}</span>)}</span>}
            </summary>
            <div className="mt-4 space-y-4">
              <Phone050ServiceTags phoneId={p.id} tags={p.service_tags??[]} suggestions={quickTags} allOptions={tagOptions} />
              <p className="text-sm text-gray-600">購入先：{p.provider||"未登録"} ／ 購入日：{p.purchased_on||"未登録"}</p>

              {/* 契約期間と月額のメモ */}
              <form action={updatePhoneContractAction} className="grid gap-3 rounded-lg bg-gray-50 p-3 sm:grid-cols-4">
                <input type="hidden" name="id" value={p.id}/>
                <label className="text-xs">契約開始日<input className={field} type="date" name="contract_start" defaultValue={p.contract_start??""}/></label>
                <label className="text-xs">契約終了日<input className={field} type="date" name="contract_end" defaultValue={p.contract_end??""}/></label>
                <label className="text-xs">月額費用（円）<input className={field} type="number" min="0" step="0.01" name="monthly_cost" defaultValue={p.monthly_cost==null?"":String(p.monthly_cost)}/></label>
                <div className="flex items-end"><button className={btn}>契約情報を保存</button></div>
              </form>

              {p.notes&&<p className="whitespace-pre-wrap text-sm">{p.notes}</p>}
              <form action={updatePhone050} className="flex flex-wrap items-end gap-2"><input name="id" type="hidden" value={p.id}/><label className="text-xs">状態<select name="status" defaultValue={p.status} className={field}>{numberOptions.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><button className={btn}>変更</button></form>

              {kindDef.kind==="050"&&<>
                <h3 className="font-medium">アイブリー申込履歴</h3>
                {related.length===0?<p className="text-sm text-gray-500">申込履歴なし</p>:related.map(a=><div key={a.id} className="rounded-lg bg-gray-50 p-3 text-sm">
                  <p>申込日：{a.application_date} ／ 法人：{a.company_id?names.get(a.company_id)||"法人不明":"未設定"} ／ 状態：{applicationLabels[a.status]||a.status}</p>
                  <p>アイブリーアカウント：{a.ivry_account||"未登録"} ／ 受付番号：{a.application_reference||"未登録"}</p>
                  {a.ivry_management_url&&<a href={a.ivry_management_url} target="_blank" rel="noopener noreferrer" className="text-brand-600 underline">アイブリー管理画面</a>}
                  {a.notes&&<p className="whitespace-pre-wrap">{a.notes}</p>}
                  <form action={updateIvryApplication} className="mt-2 flex flex-wrap items-end gap-2"><input type="hidden" name="id" value={a.id}/><input type="hidden" name="phone_id" value={p.id}/><label>申込状態<select name="status" className={field} defaultValue={a.status}>{applicationOptions.map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><button className={btn}>更新</button></form>
                </div>)}
                <details className="rounded-lg border p-3"><summary className="cursor-pointer text-sm font-medium">＋ この番号をアイブリー申込に紐付け</summary>
                  <form action={createIvryApplication} className="mt-3 grid gap-3 md:grid-cols-2"><input type="hidden" name="phone_id" value={p.id}/>
                    <label className="text-sm">申込法人<select name="company_id" className={field} defaultValue={p.contract_company_id||""}><option value="">未設定</option>{companies.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
                    <label className="text-sm">申込日<input name="application_date" type="date" className={field} defaultValue={new Date().toISOString().slice(0,10)}/></label>
                    <label className="text-sm">アイブリーのアカウント識別名<input name="ivry_account" className={field}/></label>
                    <label className="text-sm">受付番号<input name="application_reference" className={field}/></label>
                    <label className="text-sm md:col-span-2">アイブリー管理画面URL<input name="ivry_management_url" type="url" className={field} placeholder="https://..." /></label>
                    <label className="text-sm md:col-span-2">申込メモ<textarea name="notes" className={field} rows={2}/></label><button className={btn}>申込を登録</button>
                  </form>
                </details>
              </>}
            </div>
          </details>;
        })}</div>}
      </section>;
    })}
  </div>;
}
