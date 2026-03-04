export const appMeta = {
    name: "債務整理適合度診断",
    version: "0.1.0",
    mode: "mvp",
};

export type InputType = "number" | "single_select";

export interface Option {
    value: string;
    label: string;
}

export interface InputSchemaField {
    id: string;
    label: string;
    type: InputType;
    unit?: string;
    min?: number;
    max?: number;
    required: boolean;
    help?: string;
    options?: Option[];
    visibility_condition?: {
        if: Record<string, string>;
    };
}

export const inputsSchema: InputSchemaField[] = [
    {
        id: "debt_total_excl_mortgage",
        label: "借金総額（住宅ローン除く）",
        type: "number",
        unit: "円",
        min: 0,
        max: 200000000,
        required: true,
        help: "カードローン、消費者金融、クレジット残債、事業性借入など。住宅ローンは除外。"
    },
    {
        id: "monthly_free_cashflow",
        label: "毎月の返済余力（生活費を除いて現実に返済に回せる金額）",
        type: "number",
        unit: "円/月",
        min: 0,
        max: 2000000,
        required: true,
        help: "家賃/食費/光熱費等の生活費を引いた後に、無理なく返済に充てられる額。"
    },
    {
        id: "income_stability",
        label: "収入の状況",
        type: "single_select",
        required: true,
        options: [
            { value: "stable", label: "安定している（継続収入が見込める）" },
            { value: "unstable", label: "不安定（変動が大きい/途切れやすい）" },
            { value: "none", label: "収入がない/当面見込めない" }
        ]
    },
    {
        id: "has_home",
        label: "持ち家（不動産）がありますか？",
        type: "single_select",
        required: true,
        options: [
            { value: "yes", label: "ある" },
            { value: "no", label: "ない" }
        ]
    },
    {
        id: "has_mortgage",
        label: "住宅ローン残債はありますか？",
        type: "single_select",
        required: true,
        options: [
            { value: "yes", label: "ある" },
            { value: "no", label: "ない" }
        ],
        visibility_condition: { if: { has_home: "yes" } }
    },
    {
        id: "want_keep_home",
        label: "自宅を手放したくない希望は強いですか？",
        type: "single_select",
        required: true,
        options: [
            { value: "strong", label: "強い（どうしても残したい）" },
            { value: "medium", label: "できれば残したい" },
            { value: "low", label: "こだわりはない" }
        ],
        visibility_condition: { if: { has_home: "yes" } }
    },
    {
        id: "has_guarantor_debt",
        label: "保証人付きの借金（奨学金・車・事業借入など）がありますか？",
        type: "single_select",
        required: true,
        options: [
            { value: "yes", label: "ある" },
            { value: "no", label: "ない" }
        ]
    },
    {
        id: "want_exclude_creditor",
        label: "特定の債権者だけは除外して支払いを続けたいですか？（親族・保証人付きだけ守りたい等）",
        type: "single_select",
        required: true,
        options: [
            { value: "yes", label: "はい" },
            { value: "no", label: "いいえ" }
        ]
    },
    {
        id: "large_priority_debt",
        label: "税金・養育費など、免除されにくい/優先的に支払う必要がある滞納が大きいですか？",
        type: "single_select",
        required: true,
        options: [
            { value: "yes", label: "はい" },
            { value: "no", label: "いいえ" }
        ]
    },
    {
        id: "strong_non_discharge_risk",
        label: "ギャンブル・浪費・偏頗弁済など、破産で問題視されやすい事情が強いですか？",
        type: "single_select",
        required: true,
        options: [
            { value: "yes", label: "はい" },
            { value: "no", label: "いいえ" }
        ],
        help: "自己申告の目安。詳細は面談で確認が必要です。"
    },
    // ----- Extended Inputs -----
    {
        id: "creditor_mix",
        label: "主な債権者の種類（最も近いもの）",
        type: "single_select",
        required: false,
        options: [
            { value: "cards_main", label: "クレジットカード会社が中心" },
            { value: "consumer_main", label: "消費者金融が中心" },
            { value: "bank_cardloan_main", label: "銀行カードローンが中心" },
            { value: "mixed", label: "混在している/よく分からない" }
        ]
    },
    {
        id: "hard_creditors_present",
        label: "アイフル/レイク等、任意整理が硬いと言われる業者の比率は高いですか？",
        type: "single_select",
        required: false,
        options: [
            { value: "high", label: "高い" },
            { value: "some", label: "少しある" },
            { value: "none", label: "ほぼない/分からない" }
        ]
    },
    {
        id: "need_gazette_avoid",
        label: "官報掲載を避けたいですか？",
        type: "single_select",
        required: false,
        options: [
            { value: "yes", label: "はい" },
            { value: "no", label: "いいえ" }
        ]
    },
    {
        id: "weekday_daytime_blocked",
        label: "平日日中は絶対に動けない（休めない）事情がありますか？",
        type: "single_select",
        required: false,
        options: [
            { value: "yes", label: "はい" },
            { value: "no", label: "いいえ" }
        ]
    },
    {
        id: "doc_prep_tolerance",
        label: "通帳・家計表など資料準備の負担に耐えられますか？",
        type: "single_select",
        required: false,
        options: [
            { value: "ok", label: "耐えられる" },
            { value: "hard", label: "かなり難しい" }
        ]
    },
    {
        id: "job_license_restriction_risk",
        label: "破産手続中の資格制限が致命的になり得る職種ですか？（例：保険外交員、警備員、宅建士等）",
        type: "single_select",
        required: false,
        options: [
            { value: "yes", label: "はい/その可能性がある" },
            { value: "no", label: "いいえ/分からない" }
        ]
    },
    {
        id: "retirement_benefit_large",
        label: "退職金見込額が大きい（or 公務員/大企業で高額になりやすい）ですか？",
        type: "single_select",
        required: false,
        options: [
            { value: "yes", label: "はい" },
            { value: "no", label: "いいえ/分からない" }
        ]
    },
    {
        id: "mortgage_balance_vs_value",
        label: "自宅はアンダーローン（価値＞残債）ですか？",
        type: "single_select",
        required: false,
        options: [
            { value: "under", label: "アンダーローンの可能性が高い" },
            { value: "over", label: "オーバーローンの可能性が高い" },
            { value: "unknown", label: "分からない" }
        ],
        visibility_condition: { if: { has_home: "yes", has_mortgage: "yes" } }
    }
];

export const outputCopy = {
    headline: "診断結果（目安）",
    disclaimer: [
        "本ツールの結果は一般的な目安（適合度）であり、法的な確定判断ではありません。",
        "収入・財産・債権者構成・裁判所運用等の個別事情により結論が変わることがあります。",
        "正確な方針決定には、弁護士による個別の事情確認が必要です。"
    ],
    cta: {
        label: "状況に合わせた最適な手続を相談する",
        note: "入力内容をもとに、手続の見通し・必要書類・費用感を整理できます。"
    },
    procedure_descriptions: {
        bankruptcy: "自己破産：返済義務の免除（免責）を目指す手続。財産処分や資格制限などが問題になることがあります。",
        rehabilitation: "個人再生：借金を大幅に減額し、原則3年（最長5年）で分割返済。住宅ローン特則で自宅維持を狙える場合があります。",
        voluntary: "任意整理：裁判所を使わず利息カット等を交渉し分割返済。元本は原則残り、債権者によって難度が変わります。"
    }
};
