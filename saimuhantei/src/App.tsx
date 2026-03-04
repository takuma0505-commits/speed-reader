import { useState, useEffect, useCallback } from 'react';
import { WizardForm, InputData } from './components/WizardForm';
import { ResultScreen } from './components/ResultScreen';
import { evaluate, EvaluateResult } from './domain/evaluate';
import { appMeta } from './domain/schema';

function App() {
  const [data, setData] = useState<InputData>({});
  const [result, setResult] = useState<EvaluateResult | null>(null);

  // Load from local storage on mount
  useEffect(() => {
    const saved = localStorage.getItem('saimuhantei_draft');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setData(parsed);
      } catch (e) {
        console.error("Failed to parse saved draft", e);
      }
    }
  }, []);

  const handleSave = useCallback((newData: InputData) => {
    setData(newData);
    localStorage.setItem('saimuhantei_draft', JSON.stringify(newData));
  }, []);

  const handleSubmit = (finalData: InputData) => {
    handleSave(finalData);
    const res = evaluate(finalData);
    setResult(res);
  };

  const handleReset = () => {
    if (confirm("入力データをすべて消去して最初からやり直しますか？")) {
      setData({});
      setResult(null);
      localStorage.removeItem('saimuhantei_draft');
    }
  };

  return (
    <div>
      <h1 style={{ textAlign: 'center', marginBottom: '2rem' }}>{appMeta.name}</h1>

      {!result ? (
        <WizardForm
          initialData={data}
          onSave={handleSave}
          onSubmit={handleSubmit}
        />
      ) : (
        <ResultScreen
          result={result}
          onReset={handleReset}
        />
      )}
    </div>
  );
}

export default App;
