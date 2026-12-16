function formatCategory(value) {
  return value.replace(/_/g, ' ').replace(/\b\w/g, char => char.toUpperCase());
}

export default function PredictionResult({ result, busy, error }) {
  return (
    <section className="panel result-panel" aria-labelledby="result-heading">
      <h2 id="result-heading">Classification result</h2>
      <div className="result-content" aria-live="polite" aria-busy={busy}>
        {error ? (
          <div className="error" role="alert"><strong>Unable to classify</strong><p>{error}</p></div>
        ) : busy ? (
          <div className="empty"><span className="spinner" aria-hidden="true" /><p>Waiting for the model response…</p></div>
        ) : result ? (
          <>
            <span className="eyebrow">Predicted category</span>
            <div className="category">{formatCategory(result.category)}</div>
            <span className="raw-label">API label: <code>{result.category}</code></span>
            <div className="score-line">
              <span>Model score</span>
              <strong>{Math.min(result.score * 100, 100).toFixed(2)}%</strong>
            </div>
            <progress value={Math.min(result.score, 1)} max={1}
              aria-label="Raw model score" />
            <p className="muted note">Raw fastText score, not a calibrated probability of correctness.</p>
          </>
        ) : (
          <div className="empty">
            <span className="empty-icon" aria-hidden="true">↳</span>
            <strong>No prediction yet</strong>
            <p>Enter a ticket and select Classify ticket to see its category and model score.</p>
          </div>
        )}
      </div>
    </section>
  );
}
