"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

/* ------------------------------------------------------------------ */
/* 型                                                                  */
/* ------------------------------------------------------------------ */

type Tone = "gbp" | "line" | "utm" | "warn";
type SectionKey = "gbp" | "line" | "utm";

interface Spec {
  head: string;
  body: string;
  pill?: { text: string; tone: Tone };
}

interface Shot {
  src: string;
  alt: string;
  caption: string;
  fullCaption: string;
}

interface Card {
  id: string;
  section: SectionKey;
  title: string;
  pill: { text: string; tone: Tone };
  intro?: string;
  shot?: Shot;
  diagram?: boolean;
  callout?: string;
  specs: Spec[];
  wide?: boolean;
  keywords: string;
}

interface CheckItem {
  id: string;
  title: string;
  desc: string;
}

/* ------------------------------------------------------------------ */
/* スタイル定義                                                        */
/* ------------------------------------------------------------------ */

const pillTone: Record<Tone, string> = {
  gbp: "border-blue-200 bg-blue-50 text-blue-700",
  line: "border-emerald-200 bg-emerald-50 text-emerald-700",
  utm: "border-violet-200 bg-violet-50 text-violet-700",
  warn: "border-amber-200 bg-amber-50 text-amber-700",
};

const sectionMeta: Record<
  SectionKey,
  { kicker: string; kickerTone: Tone; title: string }
> = {
  gbp: {
    kicker: "MEO / Google",
    kickerTone: "gbp",
    title: "Googleビジネスプロフィール 全設定項目",
  },
  line: {
    kicker: "CRM / 公式LINE",
    kickerTone: "line",
    title: "公式LINE × AI受付 全設定項目",
  },
  utm: {
    kicker: "計測・分析",
    kickerTone: "utm",
    title: "UTMパラメータ設計とアナリティクス連携",
  },
};

const TABS: { key: "all" | SectionKey | "check"; label: string }[] = [
  { key: "all", label: "すべて" },
  { key: "gbp", label: "📍 Googleビジネス" },
  { key: "line", label: "💬 公式LINE" },
  { key: "utm", label: "📊 UTM計測・導線" },
  { key: "check", label: "✅ チェックリスト" },
];

/* ------------------------------------------------------------------ */
/* 本文データ                                                          */
/* ------------------------------------------------------------------ */

const CARDS: Card[] = [
  /* ------------------------------ GBP ------------------------------ */
  {
    id: "gbp-home",
    section: "gbp",
    title: "1. 管理ホーム全体像（検索画面ダッシュボード）",
    pill: { text: "全体導線", tone: "gbp" },
    wide: true,
    intro:
      "Google検索で店舗名（「艶華」）を検索すると表示される管理パネル。ここにある11個のアイコンがそのまま日々の運用項目です。",
    shot: {
      src: "/consulting-guide/assets/gbp-home.png",
      alt: "Googleビジネスプロフィール管理ホーム",
      caption: "実画面：艶華のGBP管理ホーム",
      fullCaption: "Googleビジネスプロフィール管理ホーム（実画面）",
    },
    specs: [
      {
        head: "プロファイルの強度",
        pill: { text: "最優先", tone: "gbp" },
        body: "右上の円形ゲージを緑の満タンに近づけるのが初手。営業時間・説明・写真・リンクが埋まるほど検索面の露出が安定します。",
      },
      {
        head: "11個の管理メニュー",
        body: "「プロフィールを編集」「クチコミを読む」「写真」「投稿」「パフォーマンス」「広告掲載」「Google QR」「商品を編集」「サービスを編集」「予約」「レビューを依頼」。",
      },
    ],
    keywords:
      "GBP 管理画面 ホーム ダッシュボード クチコミ 投稿 写真 パフォーマンス QR 商品 サービス 予約",
  },
  {
    id: "gbp-overview",
    section: "gbp",
    title: "2. ビジネスの概要（名前・カテゴリ・説明・開業日）",
    pill: { text: "SEO/MEO基礎", tone: "gbp" },
    shot: {
      src: "/consulting-guide/assets/gbp-overview.png",
      alt: "GBPビジネス情報 概要",
      caption: "実画面：ビジネス情報「概要」",
      fullCaption: "ビジネス情報：概要タブ（実画面）",
    },
    specs: [
      {
        head: "ビジネス名",
        pill: { text: "規約注意", tone: "warn" },
        body: "HP・SNS・ポータルと**完全一致（NAP統一）**。「仙台 格安」等のキーワードを店名に足すと停止リスク大。",
      },
      {
        head: "ビジネスカテゴリ",
        body: "メインは「エステティック サロン」。検索順位に直結する最重要項目。必要に応じてサブカテゴリ（リラクゼーションサロン等）を追加。",
      },
      {
        head: "説明（最大750文字）",
        body: "最初の200文字に「エリア名（仙台・国分町/北四番丁）」「強み（完全個室・オイルトリートメント）」を自然に入れる。URLや電話番号の記載はNG。",
      },
      {
        head: "開業日",
        body: "未設定なら登録しておくと「営業年数」の信頼指標になり、新規店舗でも情報が整って見えます。",
      },
    ],
    keywords: "ビジネス名 カテゴリ 説明 開業日 NAP 概要 MEO",
  },
  {
    id: "gbp-contact",
    section: "gbp",
    title: "3. 連絡先・ウェブサイト・サービスリンク（UTM設置）",
    pill: { text: "計測の要", tone: "gbp" },
    shot: {
      src: "/consulting-guide/assets/gbp-contact.png",
      alt: "GBP連絡先とUTM設定",
      caption: "実画面：連絡先・UTMリンク設定",
      fullCaption: "ビジネス情報：連絡先タブ（UTMパラメータ設定済み実画面）",
    },
    specs: [
      {
        head: "電話番号（IVRy連携）",
        body: "店舗用のIVRy番号（050-1721-2589）を登録。HP・ポータルと番号を揃えることでNAP一致＆着信の自動一次対応が効く。",
      },
      {
        head: "チャット",
        body: "Google標準チャットが廃止/縮小傾向のため、問い合わせは**公式LINE・Web予約・電話**へ集約するのが正解。",
      },
      {
        head: "ウェブサイトURL（UTM付）",
        body: "素のURLではなく必ずUTM付きに設定し、自然検索とGBP経由を切り分ける。\n`https://enka-salon.jp/?utm_source=google&utm_medium=gbp&utm_campaign=profile_web`",
      },
      {
        head: "メニューまたはサービスへのリンク",
        body: "料金システムページへ直結＋専用UTMで「コース検討層」の流入を別計測。\n`https://enka-salon.jp/system?utm_source=google&utm_medium=gbp&utm_campaign=gbp_services`",
      },
      {
        head: "ソーシャルプロフィール",
        body: "公式X（`https://x.com/enka_sendai3`）を紐づけるとナレッジパネルにXアイコンが表示され指名検索が強化される。",
      },
    ],
    keywords:
      "電話番号 チャット ウェブサイト ソーシャル メニュー サービス リンク UTM",
  },
  {
    id: "gbp-booking",
    section: "gbp",
    title: "4. オンライン予約ツールへのリンク",
    pill: { text: "CV直結", tone: "gbp" },
    shot: {
      src: "/consulting-guide/assets/gbp-booking.png",
      alt: "GBPオンライン予約リンク",
      caption: "実画面：予約リンク設定",
      fullCaption: "オンライン予約ツールへのリンク設定（実画面）",
    },
    specs: [
      {
        head: "予約専用URLの独立計測",
        body: "トップページではなく直接 `/booking` に飛ばし、GBPの「予約」ボタン経由の予約数を純粋に測る。\n`https://enka-salon.jp/booking?utm_source=google&utm_medium=gbp&utm_campaign=profile_booking`",
      },
      {
        head: "コンサル時のチェック点",
        body: "大手ポータルや外部予約プロバイダのリンクが勝手に上書き表示されていないか確認し、自社Web予約を優先表示させる。",
      },
    ],
    keywords: "予約 オンライン予約 リンク profile_booking",
  },
  {
    id: "gbp-details",
    section: "gbp",
    title: "5. 所在地・営業時間・サービス・属性",
    pill: { text: "網羅設定", tone: "gbp" },
    specs: [
      {
        head: "ビジネス所在地 & マップピン",
        body: "住所表記（〒980-0802 宮城県仙台市青葉区二日町4 春日町）とマップ上の赤いピンの位置ズレを必ず目視確認。建物入口にピンを合わせる。",
      },
      {
        head: "営業時間・特別営業時間",
        body: "深夜跨ぎは「12:00–2:00」表記で統一。GW・お盆・年末年始（元日など）の特別営業時間を事前入力すると検索上の「営業時間の確認が必要です」警告が消え機会損失を防げる。",
      },
      {
        head: "商品・サービス登録",
        body: "「艶華コース80分」「100分」「オプション牡丹」などをサービス/商品に登録しておくと、メニュー名での検索ヒット率が上がる。",
      },
      {
        head: "その他・属性（決済/設備/客層）",
        body: "現金・カード・QR決済の対応状況、トイレ・Wi-Fi等の設備を埋める。Google自動更新（リサイクル等）が誤っていたら「OK」を押さず修正。",
      },
    ],
    keywords: "所在地 住所 ピン 営業時間 特別営業時間 属性 商品 サービス",
  },
  {
    id: "gbp-ops",
    section: "gbp",
    title: "6. 運用施策（投稿・写真・クチコミ・Q&A・QR）",
    pill: { text: "継続運用", tone: "gbp" },
    specs: [
      {
        head: "最新情報・特典投稿（週1回推奨）",
        body: "新人入店やおすすめコースを写真付きで投稿。ボタンリンクには必ず `utm_campaign=gbp_post` を付与。",
      },
      {
        head: "写真（内観・外観・施術イメージ）",
        body: "入口が分かりやすい外観写真＋清潔感のある完全個室の内観写真を入れるだけで来店前の不安が減りルート検索率が上がる。",
      },
      {
        head: "クチコミ獲得＆48時間以内返信",
        body: "「レビューを依頼」から短縮URLを発行し、Google QRとセットで来店後フォローに使う。返信時は「仙台」「オイルマッサージ」等を自然に盛り込む。",
      },
      {
        head: "Q&A（よくある質問の先回り）",
        body: "「駐車場はありますか？」「当日予約はできますか？」等をオーナー側から質問＋回答として登録しておくと離脱が減る。",
      },
    ],
    keywords: "投稿 写真 クチコミ レビュー Q&A Google QR",
  },
  {
    id: "gbp-performance",
    section: "gbp",
    title: "7. パフォーマンス分析の見方（コンサル時の診断軸）",
    pill: { text: "数値診断", tone: "gbp" },
    wide: true,
    shot: {
      src: "/consulting-guide/assets/gbp-performance.png",
      alt: "GBPパフォーマンス分析",
      caption: "実画面：GBPパフォーマンス（2026年7〜12月）",
      fullCaption:
        "GBPパフォーマンス画面（7〜12月実績：操作775回・閲覧2,641人）",
    },
    specs: [
      {
        head: "閲覧デバイス比率の読み方",
        body: "艶華の実績では**モバイル88%**（Google検索48%・Googleマップ40%）。つまり「スマホでパッと見て即予約・即ルート」の導線がすべて。",
      },
      {
        head: "検索語句の診断",
        body: "「マッサージ(270)」「メンズエステ(249)」「全力(216)」「エステ(78)」。一般語句で上位表示できているか vs 指名語句だけかをここで判定する。",
      },
      {
        head: "インタラクション（通話・予約・ルート・Web）",
        body: "月ごとの推移が落ちている場合（例：7月205→11月96）は、写真追加・投稿再開・クチコミ増加のテコ入れサイン。",
      },
    ],
    keywords: "パフォーマンス 閲覧数 インタラクション 検索語句 モバイル",
  },

  /* ------------------------------ LINE ----------------------------- */
  {
    id: "line-flow",
    section: "line",
    title: "1. 公式LINEの全体構成と「応答設定」（最重要）",
    pill: { text: "基盤設計", tone: "line" },
    wide: true,
    intro:
      "公式LINEで失敗する最大の原因は「応答設定」の噛み合わせミスです。**手動チャット＋Lハーネス＋艶華OSのAI一次受付**をすべて同時に動かすには、以下の配線にする必要があります。",
    diagram: true,
    callout:
      "**コンサル時の鉄則：** LINE Official Account Manager の「応答設定」で **チャット：オン / Webhook：オン** の両方を必ずONにする。BotモードにするとスマホのLINEアプリから手動返信できなくなります。",
    specs: [],
    keywords:
      "公式LINE 構成図 応答設定 チャット Webhook Messaging API Lハーネス",
  },
  {
    id: "line-api",
    section: "line",
    title: "2. Messaging API接続・メイン/サブ2回線運用",
    pill: { text: "連携設定", tone: "line" },
    shot: {
      src: "/consulting-guide/assets/line-settings.png",
      alt: "公式LINEの接続・AI受付設定",
      caption: "実画面：公式LINE接続・AI受付設定",
      fullCaption: "艶華OS：公式LINEの接続・AI受付設定画面（実画面）",
    },
    specs: [
      {
        head: "メイン（@136duunz）＆サブ（@423clcez）",
        body: "集客用のメインアカウントと、万が一の凍結・制限に備えたサブアカウントの2系統を同じ管理画面に統合。AIの回答ルールは共通化。",
      },
      {
        head: "チャネルID / チャネルシークレット",
        body: "LINE Developers（`developers.line.biz`）の「チャネル基本設定」から取得して登録。",
      },
      {
        head: "Webhook URL ＆ Lハーネス転送維持",
        body: "「Messaging API設定」でWebhook URLを登録し「Webhookの利用」をオン。既存のLハーネスを使っている場合は「HPで受信を開始」から繋ぐことで転送を維持できる。",
      },
      {
        head: "オーナー通知（個人LINE＋アプリ通知）",
        body: "AIがスタッフへ引き継いだ時・仮予約が入った時・送信エラー時は即座に個人LINEへ通知。",
      },
    ],
    keywords:
      "LINE Developers チャネルID チャネルシークレット Webhook メイン サブ Lハーネス 接続",
  },
  {
    id: "line-ai",
    section: "line",
    title: "3. AI一次受付・仮予約自動登録・引き継ぎ運用",
    pill: { text: "自動化コア", tone: "line" },
    shot: {
      src: "/consulting-guide/assets/line-inbox.png",
      alt: "LINE対応受信箱",
      caption: "実画面：LINE対応（AI一次対応・ステータス管理）",
      fullCaption: "艶華OS：LINE対応受信箱（実画面）",
    },
    specs: [
      {
        head: "待ち時間設定（10秒〜10分）",
        body: "スタッフが設定時間（艶華は**10秒**）以内に返信しない場合のみAIが受付として応答。見回り間隔10秒のため約20秒後にお客様へ届く。",
      },
      {
        head: "AIへ自動連携されるリアルタイム情報",
        body: "料金・コース・クーポン・キャンペーン・今日と明日の出勤・最短の空き枠・求人情報をシステムから毎回注入して回答。",
      },
      {
        head: "仮予約と自動停止の線引き",
        body: "5情報（日時・セラピスト・コース・名前・携帯番号）が揃うと**「仮予約」**へ自動登録（勝手な確定はしない）。変更・キャンセル・クレームは「確認して折り返します」と返してAI停止→スタッフ引き継ぎ。",
      },
      {
        head: "ステータス運用",
        body: "「自動で一次対応」「要確認」「返事待ち（経過分数表示）」「対応済み」で対応漏れを可視化。",
      },
    ],
    keywords:
      "LINE対応 AI受付 10秒 仮予約 引き継ぎ ステータス 返事待ち 対応済み",
  },
  {
    id: "line-manager",
    section: "line",
    title: "4. LINE Official Account Manager 側の必須設定項目一覧",
    pill: { text: "完全網羅", tone: "line" },
    wide: true,
    intro:
      "コンサル時にクライアントの公式LINE管理画面（`manager.line.biz`）を開いて上から順にチェックすべき全設定項目です。",
    specs: [
      {
        head: "① アカウント基本設定・認証ステータス",
        body: "**アカウント名**（20字以内・店舗名一致）、**ステータスメッセージ**（営業時間や一言強み）、**認証済みアカウント**申請可否（業種審査あり。通れば青バッジ＋LINE内検索露出＋請求書払い対応）。",
      },
      {
        head: "② プロフィール設定（LINE上のミニLP）",
        body: "背景画像・ボタン（「予約」「電話」「Webサイト」）・基本情報（住所・営業時間・URL）。URLにはすべてUTMを付与する。",
      },
      {
        head: "③ あいさつメッセージ（ブロック率を左右する1通目）",
        body: "友だち追加直後に届くメッセージ。「追加ありがとうございます＋当店の特徴＋初回特典クーポン＋そのままトークで空き確認できる案内」の3点セット。リンクには `utm_campaign=friend_coupon`。",
      },
      {
        head: "④ リッチメニュー（最重要CV導線）",
        body: "トーク画面下部に常時固定するメニュー。6分割または4分割で配置：\n①Web予約（`utm_campaign=rich_menu_booking`）／ ②本日の出勤（`/schedule`）／ ③料金システム（`/system`）／ ④クーポン（`/campaigns`）／ ⑤アクセス／ ⑥スタッフへ相談（テキスト発火「予約」）。",
      },
      {
        head: "⑤ 応答メッセージ（キーワード反応）",
        body: "リッチメニューの「クーポン」「予約」タップ時に即返答したい定型文を設定。ただしAI受付を併用する場合は競合しないキーワード設計にする。",
      },
      {
        head: "⑥ メッセージ配信・通数プラン・ステップ配信",
        body: "フリープランは月200通、ライトは5,000通（¥5,000）。HPからのAI返信も通数消費に含まれるため、一斉配信は月2〜4回の重要告知（新人入店・週末限定）に絞り、追加後1日・3日・7日の**ステップ配信**で自動教育する。",
      },
      {
        head: "⑦ クーポン・ショップカード（リピート施策）",
        body: "LINE内クーポン（抽選/全員）や来店ポイントのショップカードを設定すると、外部ポータルに頼らず公式LINE経由のリピート率を上げられる。",
      },
    ],
    keywords:
      "LINE Official Account Manager リッチメニュー あいさつメッセージ ステップ配信 クーポン ショップカード 応答メッセージ 認証済み",
  },

  /* ------------------------------ UTM ------------------------------ */
  {
    id: "utm-traffic",
    section: "utm",
    title: "1. 流入元分析の見方と自己アクセス除外",
    pill: { text: "効果測定", tone: "utm" },
    shot: {
      src: "/consulting-guide/assets/analytics-traffic.png",
      alt: "流入元分析画面",
      caption: "実画面：流入元分析（7/30/90日切替）",
      fullCaption: "アナリティクスダッシュボード：流入元分析（実画面）",
    },
    specs: [
      {
        head: "なぜUTMタグが必要か？",
        body: "LINEアプリ内ブラウザやQRコード、GBPの一部リンクはリファラが落ち「直接（direct）」に混ざる。UTMを貼ることで「LINEリッチメニュー経由」「GBP予約ボタン経由」を1件単位で切り分けられる。",
      },
      {
        head: "自己アクセス除外（管理ブラウザ自動除外）",
        body: "管理画面を開いたブラウザは自動で集計除外され、スタッフのテスト閲覧で数字が水増しされない設計。",
      },
    ],
    keywords: "流入元分析 アナリティクス 直接 direct 自己アクセス除外",
  },
  {
    id: "utm-tags",
    section: "utm",
    title: "2. 細分化UTMタグの設計ルール（52件保存）",
    pill: { text: "設計標準", tone: "utm" },
    shot: {
      src: "/consulting-guide/assets/analytics-tags.png",
      alt: "保存したUTMタグ一覧",
      caption: "実画面：保存したUTMタグ一覧",
      fullCaption: "保存したUTMタグ一覧（実画面）",
    },
    specs: [
      {
        head: "GBP用パラメータ命名規則",
        body: "`utm_source=google&utm_medium=gbp` で統一し、`utm_campaign` で `profile_web` / `gbp_services` / `profile_booking` / `gbp_post` / `gbp_review` を分ける。",
      },
      {
        head: "公式LINE用パラメータ命名規則",
        body: "`utm_source=line&utm_medium=official_account` で統一し、`utm_campaign` で `rich_menu_booking` / `rich_menu_top` / `friend_coupon` / `greeting` / `auto_reply` を分ける。",
      },
    ],
    keywords: "UTM タグ 保存 細分化 設置 ステータス",
  },
];

const GBP_CHECKS: CheckItem[] = [
  {
    id: "chk_gbp_nap",
    title: "ビジネス名・住所・電話番号のNAP統一",
    desc: "HP・ポータルと完全一致。店名へのキーワード詰め込みなし。",
  },
  {
    id: "chk_gbp_cat",
    title: "メイン/サブカテゴリの最適化",
    desc: "「エステティック サロン」等を正しく設定。",
  },
  {
    id: "chk_gbp_desc",
    title: "ビジネスの説明文（750字・前半200字に強み）",
    desc: "地域名・強み・個室などを自然に記載（URL不可）。",
  },
  {
    id: "chk_gbp_utm_web",
    title: "ウェブサイトURLにUTM設置",
    desc: "utm_source=google&utm_medium=gbp&utm_campaign=profile_web",
  },
  {
    id: "chk_gbp_utm_srv",
    title: "メニュー/サービスリンクにUTM設置",
    desc: "/system に gbp_services パラメータを付与。",
  },
  {
    id: "chk_gbp_utm_book",
    title: "予約ツールリンクにUTM設置",
    desc: "/booking に profile_booking パラメータを付与。",
  },
  {
    id: "chk_gbp_hours",
    title: "通常営業時間＆祝日特別営業時間の登録",
    desc: "深夜跨ぎ・年末年始・祝日の「確認が必要」を解消。",
  },
  {
    id: "chk_gbp_ops",
    title: "写真追加・週1投稿・クチコミ返信・Q&A",
    desc: "外観/内観写真、Google QRでのレビュー依頼導線。",
  },
];

const LINE_CHECKS: CheckItem[] = [
  {
    id: "chk_line_mode",
    title: "応答設定：チャット「オン」＋Webhook「オン」",
    desc: "Botモードにしない。スマホ返信とAI受付の両立。",
  },
  {
    id: "chk_line_api",
    title: "Messaging API（チャネルID/シークレット/Webhook）接続",
    desc: "Lハーネス併用時は転送維持ルートで接続確認済み。",
  },
  {
    id: "chk_line_ai",
    title: "AI一次受付・待ち時間（10秒〜）設定",
    desc: "出勤/空き枠/料金連携＋変更クレーム時はAI停止＆通知。",
  },
  {
    id: "chk_line_greet",
    title: "あいさつメッセージ（初回特典＋UTM）",
    desc: "friend_coupon 付きの導線で追加直後の離脱を防止。",
  },
  {
    id: "chk_line_rich",
    title: "リッチメニュー設計（予約・出勤・料金・クーポン）",
    desc: "rich_menu_booking 等のUTMリンクをボタンへ設定。",
  },
  {
    id: "chk_line_sub",
    title: "サブアカウント待機＆オーナー通知設定",
    desc: "BAN対策のサブ回線と個人LINE通知の疎通確認。",
  },
  {
    id: "chk_line_crm",
    title: "ステップ配信・クーポン/ショップカード設計",
    desc: "一斉配信の通数管理とリピート施策の自動化。",
  },
  {
    id: "chk_utm_excl",
    title: "流入元分析の自己アクセス除外確認",
    desc: "管理ブラウザ除外が有効で計測が歪まないこと。",
  },
];

const ALL_CHECKS = [...GBP_CHECKS, ...LINE_CHECKS];

/* ------------------------------------------------------------------ */
/* 小さな部品                                                          */
/* ------------------------------------------------------------------ */

/** `**強調**` と `` `コード` `` を解釈する簡易レンダラ。 */
function RichText({ text }: { text: string }) {
  return (
    <>
      {text.split("\n").map((line, lineIndex) => (
        <span key={lineIndex} className={lineIndex > 0 ? "mt-1 block" : "block"}>
          {line
            .split(/(\*\*[^*]+\*\*|`[^`]+`)/g)
            .filter((part) => part !== "")
            .map((part, i) => {
              if (part.startsWith("**") && part.endsWith("**")) {
                return (
                  <strong key={i} className="font-semibold text-gray-900">
                    {part.slice(2, -2)}
                  </strong>
                );
              }
              if (part.startsWith("`") && part.endsWith("`")) {
                return (
                  <code
                    key={i}
                    className="break-all rounded bg-gray-100 px-1.5 py-0.5 font-mono text-[0.9em] text-rose-700"
                  >
                    {part.slice(1, -1)}
                  </code>
                );
              }
              return <span key={i}>{part}</span>;
            })}
        </span>
      ))}
    </>
  );
}

function Pill({ text, tone }: { text: string; tone: Tone }) {
  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap rounded-full border px-2 py-0.5 text-[11px] font-semibold ${pillTone[tone]}`}
    >
      {text}
    </span>
  );
}

function LineFlowDiagram() {
  return (
    <div className="mt-4 overflow-x-auto rounded-xl border border-gray-200 bg-white p-3">
      <svg
        viewBox="0 0 720 190"
        role="img"
        aria-label="公式LINEと艶華OSの応答設定の構成図"
        className="mx-auto block h-auto w-full min-w-[600px]"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <marker
            id="cg-arrow"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="6"
            markerHeight="6"
            orient="auto-start-reverse"
          >
            <path d="M 0 1 L 10 5 L 0 9 z" fill="#5c606b" />
          </marker>
        </defs>

        <rect
          x="10"
          y="55"
          width="130"
          height="72"
          rx="10"
          fill="#ecf8f0"
          stroke="#1d6f42"
          strokeWidth="1.8"
        />
        <text
          x="75"
          y="85"
          textAnchor="middle"
          fontSize="13"
          fontWeight="700"
          fill="#1d6f42"
        >
          お客様
        </text>
        <text x="75" y="106" textAnchor="middle" fontSize="11" fill="#374151">
          公式LINEへ送信
        </text>

        <line
          x1="140"
          y1="91"
          x2="188"
          y2="91"
          stroke="#5c606b"
          strokeWidth="2"
          markerEnd="url(#cg-arrow)"
        />

        <rect
          x="192"
          y="34"
          width="175"
          height="114"
          rx="10"
          fill="#ffffff"
          stroke="#1d6f42"
          strokeWidth="2"
        />
        <text
          x="279"
          y="58"
          textAnchor="middle"
          fontSize="12.5"
          fontWeight="700"
          fill="#1a1b1f"
        >
          LINE Official Account
        </text>
        <text
          x="279"
          y="80"
          textAnchor="middle"
          fontSize="11"
          fontWeight="700"
          fill="#1d6f42"
        >
          チャット：オン
        </text>
        <text
          x="279"
          y="99"
          textAnchor="middle"
          fontSize="11"
          fontWeight="700"
          fill="#1d6f42"
        >
          Webhook：オン
        </text>
        <text x="279" y="118" textAnchor="middle" fontSize="10.5" fill="#5c606b">
          AI応答：オフ / 応答：任意
        </text>
        <text x="279" y="135" textAnchor="middle" fontSize="10" fill="#5c606b">
          あいさつ・リッチメニュー
        </text>

        <line
          x1="367"
          y1="68"
          x2="424"
          y2="45"
          stroke="#5c606b"
          strokeWidth="2"
          markerEnd="url(#cg-arrow)"
        />
        <line
          x1="367"
          y1="112"
          x2="424"
          y2="136"
          stroke="#5c606b"
          strokeWidth="2"
          markerEnd="url(#cg-arrow)"
        />

        <rect
          x="428"
          y="14"
          width="276"
          height="62"
          rx="10"
          fill="#fdf0f1"
          stroke="#b83b48"
          strokeWidth="1.8"
        />
        <text
          x="566"
          y="38"
          textAnchor="middle"
          fontSize="12.5"
          fontWeight="700"
          fill="#b83b48"
        >
          艶華OS（Webhook受信）
        </text>
        <text x="566" y="58" textAnchor="middle" fontSize="11" fill="#374151">
          10秒未返信でAI自動受付 → 仮予約登録
        </text>

        <rect
          x="428"
          y="106"
          width="276"
          height="62"
          rx="10"
          fill="#eef4ff"
          stroke="#1a56db"
          strokeWidth="1.8"
        />
        <text
          x="566"
          y="130"
          textAnchor="middle"
          fontSize="12.5"
          fontWeight="700"
          fill="#1a56db"
        >
          スマホアプリ / Lハーネス転送
        </text>
        <text x="566" y="150" textAnchor="middle" fontSize="11" fill="#374151">
          スタッフ手動返信・既存配信ツール維持
        </text>
      </svg>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* ページ本体                                                          */
/* ------------------------------------------------------------------ */

export default function ConsultingGuidePage() {
  const [tab, setTab] = useState<"all" | SectionKey | "check">("all");
  const [query, setQuery] = useState("");
  const [checked, setChecked] = useState<Record<string, boolean>>({});
  const [lightbox, setLightbox] = useState<{
    src: string;
    caption: string;
  } | null>(null);

  /* タブの記憶（セッション内のみ） */
  useEffect(() => {
    const saved = window.sessionStorage.getItem("cg_active_tab");
    if (
      saved === "all" ||
      saved === "gbp" ||
      saved === "line" ||
      saved === "utm" ||
      saved === "check"
    ) {
      setTab(saved);
    }
  }, []);

  /* チェックリストの読み込み */
  useEffect(() => {
    const next: Record<string, boolean> = {};
    for (const item of ALL_CHECKS) {
      next[item.id] = window.localStorage.getItem(item.id) === "1";
    }
    setChecked(next);
  }, []);

  const changeTab = useCallback((next: "all" | SectionKey | "check") => {
    setTab(next);
    window.sessionStorage.setItem("cg_active_tab", next);
  }, []);

  const toggleCheck = useCallback((id: string) => {
    setChecked((prev) => {
      const value = !prev[id];
      window.localStorage.setItem(id, value ? "1" : "0");
      return { ...prev, [id]: value };
    });
  }, []);

  const openLightbox = useCallback((src: string, caption: string) => {
    setLightbox({ src, caption });
  }, []);

  /* Esc でライトボックスを閉じる */
  useEffect(() => {
    if (!lightbox) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightbox(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox]);

  const normalizedQuery = query.trim().toLowerCase();

  const cardMatches = useCallback(
    (card: Card) => {
      if (!normalizedQuery) return true;
      const haystack = [
        card.title,
        card.pill.text,
        card.intro ?? "",
        card.callout ?? "",
        card.keywords,
        ...card.specs.flatMap((spec) => [spec.head, spec.body]),
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(normalizedQuery);
    },
    [normalizedQuery],
  );

  const checkMatches = useCallback(
    (item: CheckItem) => {
      if (!normalizedQuery) return true;
      return `${item.title} ${item.desc}`
        .toLowerCase()
        .includes(normalizedQuery);
    },
    [normalizedQuery],
  );

  const visibleSections = useMemo(() => {
    return (["gbp", "line", "utm"] as SectionKey[])
      .filter((section) => tab === "all" || tab === section)
      .map((section) => ({
        section,
        cards: CARDS.filter(
          (card) => card.section === section && cardMatches(card),
        ),
      }))
      .filter((group) => group.cards.length > 0);
  }, [tab, cardMatches]);

  const checklistVisible = tab === "all" || tab === "check";
  const gbpChecks = GBP_CHECKS.filter(checkMatches);
  const lineChecks = LINE_CHECKS.filter(checkMatches);
  const checklistCount = gbpChecks.length + lineChecks.length;
  const showChecklist = checklistVisible && checklistCount > 0;

  const doneCount = ALL_CHECKS.filter((item) => checked[item.id]).length;
  const progress = Math.round((doneCount / ALL_CHECKS.length) * 100);

  const nothingVisible =
    visibleSections.length === 0 && !showChecklist;

  return (
    <div>
      {/* ヒーロー */}
      <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:p-7">
        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-[11px] font-bold uppercase tracking-[0.08em] text-rose-700">
          Consulting Playbook · 艶華モデル
        </span>
        <h1 className="mt-3 text-xl font-bold leading-snug tracking-tight text-gray-900 sm:text-2xl lg:text-[26px]">
          Googleビジネスプロフィール × 公式LINE
          <br className="hidden sm:block" />
          全設定項目・施策解説ガイド
        </h1>
        <p className="mt-2 max-w-3xl text-[13.5px] leading-relaxed text-gray-600">
          「なぜこの設定にするか」「どこにUTMを貼るか」「何を間違えると機会損失になるか」を実画面スクショ付きで網羅。そのままクライアントへのコンサル資料・導入チェックに使えます。
        </p>
        <div className="mt-5 grid grid-cols-3 gap-2 sm:max-w-xl sm:gap-3">
          {[
            { label: "GBP 閲覧 (6か月)", value: "2,641人" },
            { label: "GBP 顧客操作", value: "775回" },
            { label: "AI一次受付待機", value: "10秒" },
          ].map((kpi) => (
            <div
              key={kpi.label}
              className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5"
            >
              <p className="text-[10.5px] font-medium leading-tight text-gray-500">
                {kpi.label}
              </p>
              <p className="mt-1 text-lg font-bold text-gray-900 sm:text-xl">
                {kpi.value}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* タブ・検索 */}
      <div className="sticky top-0 z-20 -mx-4 mt-4 border-b border-gray-200 bg-white/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <div className="flex flex-wrap gap-1.5">
          {TABS.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={tab === item.key}
              onClick={() => changeTab(item.key)}
              className={`rounded-full px-3 py-1.5 text-[13px] font-medium transition ${
                tab === item.key
                  ? "bg-gray-900 text-white shadow-sm"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
        <div className="mt-2.5 flex gap-2">
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="キーワード検索（例：UTM、クチコミ、Webhook、リッチメニュー、AI、営業時間）"
            aria-label="設定項目をキーワード検索"
            className="min-w-0 flex-1 rounded-lg border border-gray-300 bg-white px-3 py-2 text-[13px] text-gray-900 shadow-sm outline-none transition placeholder:text-gray-400 focus:border-brand-500 focus:ring-2 focus:ring-brand-100"
          />
          {query.length > 0 && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="shrink-0 rounded-lg border border-gray-300 bg-white px-3 py-2 text-[13px] font-medium text-gray-600 transition hover:bg-gray-50"
            >
              クリア
            </button>
          )}
        </div>
      </div>

      {/* セクション群 */}
      {visibleSections.map(({ section, cards }) => {
        const meta = sectionMeta[section];
        return (
          <section key={section} className="mt-7">
            <div className="flex flex-wrap items-center gap-2">
              <Pill text={meta.kicker} tone={meta.kickerTone} />
              <h2 className="text-base font-bold text-gray-900 sm:text-lg">
                {meta.title}
              </h2>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3.5 lg:grid-cols-2">
              {cards.map((card) => (
                <article
                  key={card.id}
                  className={`rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5 ${
                    card.wide ? "lg:col-span-2" : ""
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-[13.5px] font-bold leading-snug text-gray-900">
                      {card.title}
                    </h3>
                    <Pill text={card.pill.text} tone={card.pill.tone} />
                  </div>

                  {card.intro && (
                    <p className="mt-2 text-[13px] leading-relaxed text-gray-600">
                      <RichText text={card.intro} />
                    </p>
                  )}

                  {card.diagram && <LineFlowDiagram />}

                  {card.shot && (
                    <figure className="mt-3">
                      <button
                        type="button"
                        onClick={() =>
                          openLightbox(
                            card.shot!.src,
                            card.shot!.fullCaption,
                          )
                        }
                        aria-label={`${card.shot.caption}を拡大表示`}
                        className="block w-full overflow-hidden rounded-lg border border-gray-200 bg-gray-50 transition hover:border-brand-500 hover:shadow"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={card.shot.src}
                          alt={card.shot.alt}
                          loading="lazy"
                          className="block h-auto w-full"
                        />
                      </button>
                      <figcaption className="mt-1.5 flex flex-wrap items-center justify-between gap-1 text-[11px] text-gray-500">
                        <span>{card.shot.caption}</span>
                        <span className="text-brand-600">タップで拡大 🔍</span>
                      </figcaption>
                    </figure>
                  )}

                  {card.callout && (
                    <div className="mt-3 rounded-lg border border-rose-200 bg-rose-50 p-3 text-[12.5px] leading-relaxed text-rose-900">
                      <RichText text={card.callout} />
                    </div>
                  )}

                  {card.specs.length > 0 && (
                    <ul className="mt-4 space-y-2.5">
                      {card.specs.map((spec, index) => (
                        <li
                          key={spec.head}
                          className={
                            index > 0
                              ? "border-t border-gray-100 pt-2.5"
                              : undefined
                          }
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="text-[13px] font-semibold text-gray-800">
                              {spec.head}
                            </span>
                            {spec.pill && (
                              <Pill
                                text={spec.pill.text}
                                tone={spec.pill.tone}
                              />
                            )}
                          </div>
                          <p className="mt-1 text-[12.5px] leading-relaxed text-gray-600">
                            <RichText text={spec.body} />
                          </p>
                        </li>
                      ))}
                    </ul>
                  )}
                </article>
              ))}
            </div>
          </section>
        );
      })}

      {/* チェックリスト */}
      {showChecklist && (
        <section className="mt-7">
          <div className="flex flex-wrap items-center gap-2">
            <Pill text="実務用" tone="warn" />
            <h2 className="text-base font-bold text-gray-900 sm:text-lg">
              コンサル導入チェックリスト
            </h2>
          </div>

          <div className="mt-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between text-[13px] font-bold text-gray-700">
              <span>設定完了進捗（端末間で自動保存）</span>
              <span className="font-mono text-brand-700">
                {doneCount} / {ALL_CHECKS.length}
              </span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full rounded-full bg-brand-500 transition-[width] duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-3.5 lg:grid-cols-2">
            {[
              {
                key: "gbp",
                title: "📍 Googleビジネスプロフィール 確認項目",
                items: gbpChecks,
              },
              {
                key: "line",
                title: "💬 公式LINE・計測 確認項目",
                items: lineChecks,
              },
            ]
              .filter((group) => group.items.length > 0)
              .map((group) => (
                <article
                  key={group.key}
                  className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5"
                >
                  <h3 className="text-[13.5px] font-bold text-gray-900">
                    {group.title}
                  </h3>
                  <div className="mt-3 space-y-2">
                    {group.items.map((item) => {
                      const isDone = Boolean(checked[item.id]);
                      return (
                        <label
                          key={item.id}
                          className={`flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 transition ${
                            isDone
                              ? "border-emerald-200 bg-emerald-50/70"
                              : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50"
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={isDone}
                            onChange={() => toggleCheck(item.id)}
                            className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-600"
                          />
                          <span className="min-w-0">
                            <span
                              className={`block text-[12.5px] font-semibold leading-snug ${
                                isDone
                                  ? "text-gray-500 line-through"
                                  : "text-gray-800"
                              }`}
                            >
                              {item.title}
                            </span>
                            <span className="mt-0.5 block text-[11.5px] leading-relaxed text-gray-500">
                              {item.desc}
                            </span>
                          </span>
                        </label>
                      );
                    })}
                  </div>
                </article>
              ))}
          </div>
        </section>
      )}

      {/* 検索結果なし */}
      {nothingVisible && (
        <div className="mt-8 rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-[13px] text-gray-500">
          該当する設定項目が見つかりませんでした。別のキーワードでお試しください。
        </div>
      )}

      <p className="mt-8 text-[11px] leading-relaxed text-gray-400">
        ※ 実画面スクリーンショットは 2026年時点の管理画面に基づきます。UI改修時は該当項目名を読み替えてください。
      </p>

      {/* ライトボックス */}
      {lightbox && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightbox.caption}
          onClick={() => setLightbox(null)}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/85 p-4"
        >
          <button
            type="button"
            aria-label="閉じる"
            onClick={() => setLightbox(null)}
            className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-xl text-white transition hover:bg-white/20"
          >
            ×
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={lightbox.src}
            alt={lightbox.caption}
            className="max-h-[82vh] max-w-full rounded-lg object-contain shadow-2xl"
          />
          <p className="max-w-2xl text-center text-[12px] text-white/80">
            {lightbox.caption}
          </p>
        </div>
      )}
    </div>
  );
}
