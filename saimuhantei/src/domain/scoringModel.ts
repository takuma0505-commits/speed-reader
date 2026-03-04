export const procedures = [
  { key: "bankruptcy", label: "自己破産" },
  { key: "rehabilitation", label: "個人再生" },
  { key: "voluntary", label: "任意整理" }
] as const;

export type ProcedureKey = typeof procedures[number]["key"];

export const scoringModel = {
  base_points: { bankruptcy: 34, rehabilitation: 33, voluntary: 33 },
  gates: [
    {
      id: "G01_rehab_requires_stable_income",
      if: { income_stability: "none" },
      then: { set_zero: ["rehabilitation"] },
      reason: "個人再生は継続的な返済が前提のため、当面収入見込みがない場合は適合しにくい。"
    },
    {
      id: "G02_debt_over_50m_blocks_rehab",
      if_expr: "inputs.debt_total_excl_mortgage > 50000000",
      then: { set_zero: ["rehabilitation"] },
      reason: "個人再生は原則として住宅ローン等を除く債務総額5,000万円以下が目安。"
    }
  ],
  rules: [
    {
      id: "R01_no_income_push_bankruptcy",
      if: { income_stability: "none" },
      then: { add: { bankruptcy: 50, voluntary: -40 } },
      reason: "返済原資がない場合、任意整理・再生より自己破産が現実的になりやすい。"
    },
    {
      id: "R02_unstable_income_shift_to_bankruptcy",
      if: { income_stability: "unstable" },
      then: { add: { bankruptcy: 15, rehabilitation: -10, voluntary: -5 } },
      reason: "収入が不安定だと3〜5年の計画返済が崩れやすい。"
    },
    {
      id: "R03_keep_home_with_mortgage_favors_rehab",
      if_all: [
        { has_home: "yes" },
        { has_mortgage: "yes" },
        { want_keep_home: "strong" },
        { income_stability: "stable" }
      ],
      then: { add: { rehabilitation: 45, bankruptcy: -30 } },
      reason: "住宅ローン特則で自宅維持を狙えるため、条件が揃うと再生が有力。"
    },
    {
      id: "R04_home_without_mortgage_reduces_rehab_bonus",
      if_all: [
        { has_home: "yes" },
        { has_mortgage: "no" }
      ],
      then: { add: { rehabilitation: 8, bankruptcy: -8 } },
      reason: "ローンがない持ち家は、破産で失いやすい一方、再生のメリットは住宅ローン特則ほど強くない。"
    },
    {
      id: "R05_guarantor_or_exclude_creditor_push_voluntary",
      if_any: [
        { has_guarantor_debt: "yes" },
        { want_exclude_creditor: "yes" }
      ],
      then: { add: { voluntary: 35, bankruptcy: -15, rehabilitation: -15 } },
      reason: "破産・再生は債権者平等が原則で除外不可。保証人への請求回避ニーズがあると任意整理が相対的に有利。"
    },
    {
      id: "R06_large_priority_debt_favors_bankruptcy_but_warn",
      if: { large_priority_debt: "yes" },
      then: { add: { bankruptcy: 20, rehabilitation: -10, voluntary: -10 } },
      reason: "非免責債務が大きい場合、他の返済計画が立てにくく破産方向になりやすい（ただし別途支払は残る）。"
    },
    {
      id: "R07_non_discharge_risk_shifts_away_from_bankruptcy",
      if: { strong_non_discharge_risk: "yes" },
      then: { add: { bankruptcy: -25, rehabilitation: 12, voluntary: 8 } },
      reason: "免責不許可リスクや管財負担を嫌い、再生・任意整理を検討する動機になりやすい。"
    },
    {
      id: "R08_voluntary_feasibility_by_60mo_capacity",
      if_expr: "inputs.monthly_free_cashflow * 60 >= inputs.debt_total_excl_mortgage",
      then: { add: { voluntary: 25, bankruptcy: -10, rehabilitation: -5 } },
      reason: "将来利息カット前提でも、概ね5年以内完済の見込みが立つなら任意整理が適合しやすい。"
    },
    {
      id: "R09_voluntary_infeasible_if_60mo_far_short",
      if_expr: "inputs.monthly_free_cashflow * 60 < inputs.debt_total_excl_mortgage * 0.7",
      then: { add: { voluntary: -35, bankruptcy: 15, rehabilitation: 10 } },
      reason: "任意整理は元本が原則残るため、返済余力が薄いと成立しにくい。"
    },
    {
      id: "R10_rehab_requires_some_capacity",
      if_all: [
        { income_stability: "stable" }
      ],
      if_expr: "inputs.monthly_free_cashflow >= 30000",
      then: { add: { rehabilitation: 10 } },
      reason: "再生計画返済の最低限の体力がある場合、再生適合度が上がる。"
    }
  ],
  extended_rules: [
    {
      id: "E01_hard_creditors_reduce_voluntary",
      if: { hard_creditors_present: "high" },
      then: { add: { voluntary: -18, rehabilitation: 8, bankruptcy: 6 } },
      reason: "任意整理が硬い業者比率が高いほど任意整理の成立難度が上がる。"
    },
    {
      id: "E02_cards_main_favors_voluntary",
      if: { creditor_mix: "cards_main" },
      then: { add: { voluntary: 10 } },
      reason: "カード中心は任意整理でまとまりやすい傾向がある。"
    },
    {
      id: "E03_need_gazette_avoid_shifts_to_voluntary",
      if: { need_gazette_avoid: "yes" },
      then: { add: { voluntary: 12, bankruptcy: -8, rehabilitation: -6 } },
      reason: "官報掲載を避けたいニーズが強いと、相対的に任意整理が選ばれやすい。"
    },
    {
      id: "E04_weekday_blocked_penalize_court_procedures",
      if: { weekday_daytime_blocked: "yes" },
      then: { add: { voluntary: 10, bankruptcy: -8, rehabilitation: -8 } },
      reason: "管財/再生委員面談など平日日中拘束のリスクがあるため。"
    },
    {
      id: "E05_doc_prep_hard_penalize_rehab",
      if: { doc_prep_tolerance: "hard" },
      then: { add: { rehabilitation: -15, voluntary: 6 } },
      reason: "再生は資料・家計のチェックが重く、準備負担がネックになりやすい。"
    },
    {
      id: "E06_job_license_restriction_penalize_bankruptcy",
      if: { job_license_restriction_risk: "yes" },
      then: { add: { bankruptcy: -25, rehabilitation: 10, voluntary: 10 } },
      reason: "資格制限が致命的なら破産は避けられやすい。"
    },
    {
      id: "E07_retirement_large_penalize_bankruptcy",
      if: { retirement_benefit_large: "yes" },
      then: { add: { bankruptcy: -10, rehabilitation: 6, voluntary: 4 } },
      reason: "退職金見込の財産評価が重く、破産回避の動機になりやすい。"
    },
    {
      id: "E08_underloan_penalize_rehab_if_keep_home",
      if_all: [
        { mortgage_balance_vs_value: "under" },
        { want_keep_home: "strong" }
      ],
      then: { add: { rehabilitation: -15, voluntary: 10 } },
      reason: "アンダーローンだと再生の弁済額が跳ねやすく、任意整理が現実的になることがある。"
    }
  ],
  post_processing: {
    floor_at: 0,
    normalize_to_percent: true,
    max_reasons_per_procedure: 6,
    explain_rules_used_only: true
  }
};
