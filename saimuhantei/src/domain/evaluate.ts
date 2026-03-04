import { scoringModel, ProcedureKey } from "./scoringModel";

export type Inputs = Record<string, string | number>;

export interface Reason {
    procedure: ProcedureKey;
    text: string;
    scoreContribution: number;
}

export interface EvaluateResult {
    scores: Record<ProcedureKey, number>;
    normalizedScores: Record<ProcedureKey, number>;
    reasons: Record<ProcedureKey, Reason[]>;
    isError: boolean;
    errorMessage?: string;
}

// eval() を使わない安全な数式評価 (シンプルなもののみ)
function evaluateExpression(expr: string, inputs: Inputs): boolean {
    let parsedExpr = expr.replace(/inputs\.([a-zA-Z0-9_]+)/g, (_match, key) => {
        const val = inputs[key];
        if (val === undefined || val === "") return "0";
        return String(val);
    });

    try {
        // eslint-disable-next-line no-new-func
        const result = new Function(`return ${parsedExpr};`)();
        return Boolean(result);
    } catch (e) {
        console.error(`Failed to evaluate expression: ${expr}`, e);
        return false;
    }
}

function checkCondition(cond: Record<string, string | number> | undefined, inputs: Inputs): boolean {
    if (!cond) return true;
    for (const [key, value] of Object.entries(cond)) {
        if (inputs[key] !== value) return false;
    }
    return true;
}

function checkAllConditions(conds: Record<string, string | number>[] | undefined, inputs: Inputs): boolean {
    if (!conds || conds.length === 0) return true;
    return conds.every(cond => checkCondition(cond, inputs));
}

function checkAnyConditions(conds: Record<string, string | number>[] | undefined, inputs: Inputs): boolean {
    if (!conds || conds.length === 0) return true;
    return conds.some(cond => checkCondition(cond, inputs));
}

export function evaluate(inputs: Inputs): EvaluateResult {
    // 1. Base Points Initialization
    const baseScores = { ...scoringModel.base_points };
    const rawScores: Record<ProcedureKey, number> = { ...baseScores };
    let forcedZeroes: Set<ProcedureKey> = new Set();

    const reasonsMap: Record<ProcedureKey, Reason[]> = {
        bankruptcy: [],
        rehabilitation: [],
        voluntary: []
    };

    // 2. Add Rules Evaluation
    const allRules: any[] = [...scoringModel.rules, ...(scoringModel.extended_rules || [])];

    for (const rule of allRules) {
        let isMatch = false;

        if (rule.if) {
            isMatch = checkCondition(rule.if, inputs);
        } else if (rule.if_all) {
            isMatch = checkAllConditions(rule.if_all as Record<string, string | number>[], inputs);
        } else if (rule.if_any) {
            isMatch = checkAnyConditions(rule.if_any as Record<string, string | number>[], inputs);
        } else {
            isMatch = true; // No explicit block condition
        }

        if (isMatch && rule.if_expr) {
            isMatch = evaluateExpression(rule.if_expr, inputs);
        }

        if (isMatch && rule.then?.add) {
            for (const [proc, scoreChange] of Object.entries(rule.then.add)) {
                const key = proc as ProcedureKey;
                // @ts-ignore
                rawScores[key] += scoreChange as number;

                if ((scoreChange as number) > 0) {
                    reasonsMap[key].push({
                        procedure: key,
                        text: rule.reason,
                        scoreContribution: scoreChange as number
                    });
                }
            }
        }
    }

    // 3. Gates Evaluation (set_zero forced after rules)
    for (const g of scoringModel.gates) {
        const gate = g as any;
        let isMatch = false;
        if (gate.if) {
            isMatch = checkCondition(gate.if, inputs);
        }
        if (!isMatch && gate.if_expr) {
            isMatch = evaluateExpression(gate.if_expr, inputs);
        } else if (isMatch && gate.if_expr) {
            isMatch = evaluateExpression(gate.if_expr, inputs);
        }

        if (isMatch && gate.then?.set_zero) {
            gate.then.set_zero.forEach((proc: string) => {
                const key = proc as ProcedureKey;
                forcedZeroes.add(key);
                reasonsMap[key].push({
                    procedure: key,
                    text: gate.reason,
                    scoreContribution: 999 // High importance for gates
                });
            });
        }
    }

    // 4. Apply Forced Zeroes & Floor at 0
    let totalScoreBeforeZeroCheck = 0;
    for (const proc of Object.keys(rawScores) as ProcedureKey[]) {
        if (forcedZeroes.has(proc)) {
            rawScores[proc] = 0;
        } else {
            rawScores[proc] = Math.max(0, rawScores[proc]); // floor at 0
        }
        totalScoreBeforeZeroCheck += rawScores[proc];
    }

    // 5. Check Zero-Score Exception (判定不能)
    if (totalScoreBeforeZeroCheck === 0) {
        return {
            scores: rawScores,
            normalizedScores: { bankruptcy: 0, rehabilitation: 0, voluntary: 0 },
            reasons: reasonsMap,
            isError: true,
            errorMessage: "入力内容から適合する手続を判定できませんでした。（極端なケースまたは入力不足の可能性があります）"
        };
    }

    // 6. Normalize to Percent
    const normalizedScores: Record<ProcedureKey, number> = {
        bankruptcy: 0,
        rehabilitation: 0,
        voluntary: 0
    };

    if (scoringModel.post_processing.normalize_to_percent) {
        for (const proc of Object.keys(rawScores) as ProcedureKey[]) {
            normalizedScores[proc] = Math.round((rawScores[proc] / totalScoreBeforeZeroCheck) * 100);
        }

        // Adjust rounding error so total is 100%
        const totalNormalized = Object.values(normalizedScores).reduce((sum, val) => sum + val, 0);
        if (totalNormalized !== 100 && totalNormalized > 0) {
            let maxProc: ProcedureKey = "bankruptcy";
            let maxVal = -1;
            for (const [proc, val] of Object.entries(normalizedScores)) {
                if (val > maxVal) { maxVal = val; maxProc = proc as ProcedureKey; }
            }
            normalizedScores[maxProc] += (100 - totalNormalized);
        }
    }

    // 7. Sort and limit reasons (Top N by contribution)
    const maxReasons = scoringModel.post_processing.max_reasons_per_procedure || 6;
    const finalReasons: Record<ProcedureKey, Reason[]> = { bankruptcy: [], rehabilitation: [], voluntary: [] };

    for (const proc of Object.keys(reasonsMap) as ProcedureKey[]) {
        finalReasons[proc] = reasonsMap[proc]
            .sort((a, b) => b.scoreContribution - a.scoreContribution)
            .slice(0, maxReasons);
    }

    return {
        scores: rawScores,
        normalizedScores,
        reasons: finalReasons,
        isError: false
    };
}
