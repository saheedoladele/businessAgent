/** Small horizontal meter for a 0-100 fit score. */
export function FitMeter({ score }: { score: number | null }) {
  if (score === null) return <span className="hint">Not scored</span>;
  const tone = score >= 80 ? "high" : score >= 60 ? "mid" : "low";
  return (
    <span className={`fit fit-${tone}`} title={`Fit score ${score} of 100`}>
      <span className="fit-track">
        <span className="fit-fill" style={{ width: `${score}%` }} />
      </span>
      <span className="fit-n">{score}</span>
    </span>
  );
}
