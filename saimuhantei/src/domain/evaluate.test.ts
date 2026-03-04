import { describe, it, expect } from 'vitest';
import { evaluate } from './evaluate';
import { scoringModel } from './scoringModel';

describe('evaluate scoring module', () => {

    it('ベーススコアからの初期値確認(足切りなし、加減算なし)', () => {
        // 完全に空または影響しない入力を与える
        const inputs = {
            income_stability: "stable",
            has_home: "no",
            has_guarantor_debt: "no",
            want_exclude_creditor: "no",
            large_priority_debt: "no",
            strong_non_discharge_risk: "no",
            monthly_free_cashflow: 0,
            debt_total_excl_mortgage: 1000000
        };

        const res = evaluate(inputs);
        expect(res.isError).toBe(false);
        // R09 が発動するため(0 < 70万): bank+15, rehab+10, vol-35
        expect(res.scores.bankruptcy).toBe(49);
        expect(res.scores.rehabilitation).toBe(43);
        expect(res.scores.voluntary).toBe(0);
    });

    it('G01: 収入なしの場合の個人再生足切り', () => {
        const inputs = {
            income_stability: "none",
            monthly_free_cashflow: 0,
            debt_total_excl_mortgage: 1000000
        };
        const res = evaluate(inputs);
        expect(res.scores.rehabilitation).toBe(0); // 足切り適用

        // R01: bankruptcy +50, voluntary -40
        // base: b=34, v=33
        // b = 34 + 50 + 15(R09) = 99
        // v = 33 - 40 - 35(R09) < 0 -> 0
        expect(res.scores.bankruptcy).toBeGreaterThan(50);
        expect(res.scores.voluntary).toBe(0);

        // recheck reasons mapping
        expect(res.reasons.rehabilitation[0].text).toContain("継続的な返済が前提のため");
    });

    it('G02: 借入過多(5000万超)での個人再生足切り', () => {
        const inputs = {
            income_stability: "stable",
            debt_total_excl_mortgage: 60000000,
            monthly_free_cashflow: 100000
        };
        const res = evaluate(inputs);
        expect(res.scores.rehabilitation).toBe(0); // G02適用
    });

    it('R03: 住宅ローン特則狙いの個人再生ボーナス', () => {
        const inputs = {
            has_home: "yes",
            has_mortgage: "yes",
            want_keep_home: "strong",
            income_stability: "stable",
            debt_total_excl_mortgage: 5000000,
            monthly_free_cashflow: 100000 // 10万 * 60 = 600万 >= 500万 => R08 発動
        };
        const res = evaluate(inputs);

        // base_rehab = 33
        // R03_rehab = +45 => 78
        // R10_rehab (>=30000) = +10 => 88
        // R08_rehab = -5 => 83
        expect(res.scores.rehabilitation).toBe(83);

        // base_bank = 34
        // R03_bank = -30 => 4
        // R08_bank = -10 => -6 -> 0
        expect(res.scores.bankruptcy).toBe(0);

        // base_vol = 33
        // R08_vol = +25 => 58
        expect(res.scores.voluntary).toBe(58);
    });

    it('合計スコアゼロの場合の例外処理', () => {
        // 全手続が0になるようにモックのgateを追加して強制的にテスト
        const originalGates = [...scoringModel.gates];
        scoringModel.gates = [{
            id: "MOCK_ALL_ZERO_GATE",
            if: { income_stability: "test_zero" },
            then: { set_zero: ["bankruptcy", "rehabilitation", "voluntary"] },
            reason: "Mock"
        }];

        const inputs = { income_stability: "test_zero" };

        const res = evaluate(inputs);

        scoringModel.gates = originalGates;

        expect(res.scores.bankruptcy).toBe(0);
        expect(res.scores.rehabilitation).toBe(0);
        expect(res.scores.voluntary).toBe(0);
        expect(res.isError).toBe(true);
        expect(res.errorMessage).toBeTruthy();
    });

    it('正規化(%)が100%になること', () => {
        const inputs = {
            income_stability: "stable",
            has_home: "no",
            has_guarantor_debt: "no",
            want_exclude_creditor: "no",
            large_priority_debt: "no",
            strong_non_discharge_risk: "no",
            monthly_free_cashflow: 50000,
            debt_total_excl_mortgage: 2000000
        };
        const res = evaluate(inputs);
        const sum = res.normalizedScores.bankruptcy + res.normalizedScores.rehabilitation + res.normalizedScores.voluntary;
        expect(sum).toBe(100);
    });
});
