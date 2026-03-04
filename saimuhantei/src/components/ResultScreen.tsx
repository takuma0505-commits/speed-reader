import React, { useState, useEffect } from 'react';
import { EvaluateResult } from '../domain/evaluate';
import { outputCopy } from '../domain/schema';

interface ResultScreenProps {
    result: EvaluateResult;
    onReset: () => void;
}

export const ResultScreen: React.FC<ResultScreenProps> = ({ result, onReset }) => {
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    if (result.isError) {
        return (
            <div className="glass-panel" style={{ opacity: mounted ? 1 : 0, transition: 'opacity 0.5s' }}>
                <h2 className="result-header">診断結果について</h2>
                <div className="error-card">
                    <p>{result.errorMessage}</p>
                </div>

                <div className="cta-section">
                    <h3>{outputCopy.cta.label}</h3>
                    <p>{outputCopy.cta.note}</p>
                    <button className="btn btn-accent" style={{ marginTop: '1rem' }} onClick={() => window.open("https://www.zin-law.com/04soudan.html", "_blank")}>
                        無料相談を予約する
                    </button>
                </div>

                <div className="form-controls" style={{ justifyContent: 'center' }}>
                    <button className="btn btn-secondary" onClick={onReset}>最初からやり直す</button>
                </div>
            </div>
        );
    }

    // Sort scores by descending percentage
    const entries = Object.entries(result.normalizedScores).sort((a, b) => b[1] - a[1]);

    return (
        <div className="glass-panel" style={{ opacity: mounted ? 1 : 0, transition: 'opacity 0.5s' }}>
            <h2 className="result-header">{outputCopy.headline}</h2>

            <div className="score-cards">
                {entries.map(([procKey, score], index) => {
                    const key = procKey as keyof typeof outputCopy.procedure_descriptions;
                    const reasons = result.reasons[key] || [];
                    const procLabel = outputCopy.procedure_descriptions[key].split('：')[0];
                    const procDesc = outputCopy.procedure_descriptions[key].split('：')[1];

                    return (
                        <div key={key} className={`score-card ${index === 0 ? 'rank-1' : index === 1 ? 'rank-2' : ''}`} data-zero={score === 0}>
                            <div className="score-title">
                                <span className="score-name">{procLabel}</span>
                                <span className="score-value">{score}%</span>
                            </div>
                            <p style={{ fontSize: '0.9rem' }}>{procDesc}</p>

                            {reasons.length > 0 && score > 0 && (
                                <ul className="reason-list">
                                    {reasons.slice(0, 3).map((r, i) => (
                                        <li key={i}>{r.text}</li>
                                    ))}
                                </ul>
                            )}
                        </div>
                    );
                })}
            </div>

            <div style={{ marginTop: '2rem', padding: '1rem', background: 'rgba(255,255,255,0.05)', borderRadius: '8px' }}>
                <h4 style={{ marginBottom: '0.5rem', fontSize: '0.9rem', color: '#9ca3af' }}>ご注意事項</h4>
                {outputCopy.disclaimer.map((text, i) => (
                    <p key={i} style={{ fontSize: '0.8rem', margin: 0, color: '#6b7280' }}>※ {text}</p>
                ))}
            </div>

            <div className="cta-section">
                <h3>{outputCopy.cta.label}</h3>
                <p>{outputCopy.cta.note}</p>
                <button className="btn btn-accent" style={{ marginTop: '1rem' }} onClick={() => window.open("https://www.zin-law.com/04soudan.html", "_blank")}>
                    弁護士に無料相談する
                </button>
            </div>

            <div className="form-controls" style={{ justifyContent: 'center' }}>
                <button className="btn btn-secondary" onClick={onReset}>診断をやり直す</button>
            </div>
        </div>
    );
};
