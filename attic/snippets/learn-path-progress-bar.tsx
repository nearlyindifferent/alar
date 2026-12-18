// A32: the lesson HUD's plain "Path" progress bar, replaced by the level XP bar.
// From src/screens/Journey.tsx, src/anim/journeyMotion.ts and src/index.css.

const progressFraction =
  view === 'read'
    ? 0
    : questions.length > 0
      ? (qIdx + (picked !== null ? 1 : 0)) / questions.length
      : 0

<button type="button" className="quiz-x journey-exit" onClick={warming ? onClose : () => setView('path')}>
  {warming ? `Back to ${sub?.name ?? 'subject'}` : 'Path'}
</button>
<div className="journey-bar" role="progressbar" aria-valuenow={Math.round(progressFraction * 100)} aria-valuemin={0} aria-valuemax={100}>
  <span className="journey-bar-fill" style={{ transform: `scaleX(${progressFraction})` }}>
    <span className="journey-shine" aria-hidden />
  </span>
</div>

// The shine that swept the bar after each answer (answerMotion).
animate(root.querySelector('.journey-shine')!, [
  { transform: 'translateX(-100%) skewX(-25deg)', opacity: 0 },
  { opacity: .52, offset: .52 },
  { transform: 'translateX(840%) skewX(-25deg)', opacity: 0 },
], 820, 90, 'ease-in-out')

/* .journey-shine { display: block; width: 12%; height: 100%; background: #fff; opacity: 0; } */
