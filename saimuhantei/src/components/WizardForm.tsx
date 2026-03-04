import React, { useState, useEffect } from 'react';
import { inputsSchema, InputSchemaField } from '../domain/schema';

export type InputData = Record<string, string | number>;

interface WizardFormProps {
    initialData: InputData;
    onSubmit: (data: InputData) => void;
    onSave: (data: InputData) => void;
}

export const WizardForm: React.FC<WizardFormProps> = ({ initialData, onSubmit, onSave }) => {
    const [data, setData] = useState<InputData>(initialData);
    const [currentIndex, setCurrentIndex] = useState(0);

    // Re-calculate visible fields whenever data changes
    const visibleFields = inputsSchema.filter(field => {
        if (!field.visibility_condition) return true;
        const condPairs = Object.entries(field.visibility_condition.if || {});
        return condPairs.every(([k, v]) => data[k] === v);
    });

    const currentField = visibleFields[currentIndex];
    const isLastField = currentIndex === visibleFields.length - 1;

    // Save to parent/localStorage whenever data changes
    useEffect(() => {
        onSave(data);
    }, [data, onSave]);

    if (!currentField) return null;

    const handleNext = () => {
        if (validateField(currentField, data[currentField.id])) {
            if (isLastField) {
                onSubmit(data);
            } else {
                setCurrentIndex(prev => prev + 1);
            }
        }
    };

    const handlePrev = () => {
        if (currentIndex > 0) setCurrentIndex(prev => prev - 1);
    };

    const validateField = (field: InputSchemaField, value: any) => {
        if (field.required && (value === undefined || value === '')) {
            alert("必須項目です。回答を選択・入力してください。");
            return false;
        }
        if (field.type === 'number') {
            const num = Number(value);
            if (isNaN(num)) return false;
            if (field.min !== undefined && num < field.min) {
                alert(`${field.min}以上の数値を入力してください。`);
                return false;
            }
            if (field.max !== undefined && num > field.max) {
                alert(`${field.max}以下の数値を入力してください。`);
                return false;
            }
        }
        return true;
    };

    const progressPercent = ((currentIndex) / visibleFields.length) * 100;

    return (
        <div className="glass-panel" key={currentField.id}>
            <div className="progress-container">
                <div className="progress-bar" style={{ width: `${progressPercent}%` }} />
            </div>

            <div className="form-group">
                <label className="form-label">{currentField.label}</label>
                {currentField.help && <span className="form-help">{currentField.help}</span>}

                {currentField.type === 'single_select' && currentField.options && (
                    <div className="options-grid">
                        {currentField.options.map(opt => (
                            <label
                                key={opt.value}
                                className={`option-card ${data[currentField.id] === opt.value ? 'selected' : ''}`}
                            >
                                <input
                                    type="radio"
                                    name={currentField.id}
                                    value={opt.value}
                                    checked={data[currentField.id] === opt.value}
                                    onChange={(e) => setData({ ...data, [currentField.id]: e.target.value })}
                                />
                                <span>{opt.label}</span>
                            </label>
                        ))}
                    </div>
                )}

                {currentField.type === 'number' && (
                    <div className="input-wrapper">
                        <input
                            type="number"
                            className="input-field"
                            value={data[currentField.id] !== undefined ? data[currentField.id] : ''}
                            min={currentField.min}
                            max={currentField.max}
                            onChange={(e) => setData({ ...data, [currentField.id]: e.target.value ? Number(e.target.value) : '' })}
                            onKeyDown={(e) => { if (e.key === 'Enter') handleNext(); }}
                        />
                        {currentField.unit && <span className="input-unit">{currentField.unit}</span>}
                    </div>
                )}
            </div>

            <div className="form-controls">
                <button
                    className="btn btn-secondary"
                    onClick={handlePrev}
                    disabled={currentIndex === 0}
                >
                    戻る
                </button>
                <button
                    className="btn btn-primary"
                    onClick={handleNext}
                >
                    {isLastField ? '結果を見る' : '次へ'}
                </button>
            </div>
        </div>
    );
};
