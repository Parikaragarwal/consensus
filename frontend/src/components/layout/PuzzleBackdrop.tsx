import { memo } from 'react'

const COLS = 8
const ROWS = 6
const TOTAL = ROWS * COLS

// SVG puzzle piece paths
const DRIFT_PIECES = [
  // Piece 1 - classic 4-tab puzzle
  'M10,0 L40,0 Q45,-10 50,0 L80,0 Q90,10 80,20 L80,50 Q90,55 80,60 L50,60 Q45,70 40,60 L10,60 Q0,55 10,50 L10,20 Q0,10 10,0 Z',
  // Piece 2 - tab on right only
  'M5,5 L35,5 L35,20 Q48,15 48,25 Q48,35 35,30 L35,55 L5,55 Q0,55 0,50 L0,10 Q0,5 5,5 Z',
  // Piece 3 - tab on top/bottom
  'M0,10 Q10,0 20,10 L40,10 L40,0 Q50,-5 60,0 L60,10 L80,10 L80,50 L60,50 L60,60 Q50,65 40,60 L40,50 L0,50 Z',
  // Piece 4 - irregular
  'M15,0 L65,0 Q70,0 70,5 L70,25 Q80,30 80,40 Q80,50 70,55 L70,70 L15,70 L15,55 Q5,50 5,40 Q5,30 15,25 L15,0 Z',
  // Piece 5 - compact
  'M8,0 L52,0 Q60,0 60,8 L60,40 Q70,45 70,55 Q70,65 60,70 L52,70 L8,70 Q0,70 0,62 L0,30 Q-10,25 -10,15 Q-10,5 0,0 Z',
]

const PIECE_COLORS = [
  '#D96B1E',
  '#D49A2A',
  '#8B5E3C',
  '#C4874A',
  '#635C51',
]

export function toggleTheme() {
  const html = document.documentElement
  const isDark = html.getAttribute('data-theme') === 'dark'

  // Apply will-change before flip
  document.querySelectorAll<HTMLElement>('.puzzle-tile').forEach(t => {
    t.style.willChange = 'transform'
  })

  html.setAttribute('data-theme', isDark ? 'light' : 'dark')

  // Clear will-change after transition
  setTimeout(() => {
    document.querySelectorAll<HTMLElement>('.puzzle-tile').forEach(t => {
      t.style.willChange = ''
    })
  }, 950)
}

// Expose globally for Navbar
if (typeof window !== 'undefined') {
  (window as Window & { __toggleTheme?: () => void }).__toggleTheme = toggleTheme
}

const PuzzleBackdrop = memo(
  () => {
    return (
      <div className="puzzle-backdrop">
        {/* 8×6 grid of flipping tiles */}
        <div className="puzzle-grid">
          {Array.from({ length: TOTAL }).map((_, i) => {
            const row = Math.floor(i / COLS)
            const col = i % COLS
            return (
              <div
                key={i}
                className="puzzle-tile"
                style={
                  {
                    '--row': row,
                    '--col': col,
                  } as React.CSSProperties
                }
              >
                <div className="front" />
                <div className="back" />
              </div>
            )
          })}
        </div>

        {/* 5 drifting puzzle pieces */}
        {DRIFT_PIECES.map((path, i) => (
          <svg
            key={i}
            className={`drift-piece drift-${i + 1}`}
            viewBox="0 0 80 80"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
            aria-hidden="true"
          >
            <path d={path} fill={PIECE_COLORS[i]} />
          </svg>
        ))}

        {/* Veil overlay */}
        <div
          style={{
            position: 'absolute',
            inset: 0,
            background: 'var(--bg-veil)',
            zIndex: 1,
            pointerEvents: 'none',
          }}
        />
      </div>
    )
  },
  () => true, // never re-render
)

PuzzleBackdrop.displayName = 'PuzzleBackdrop'

export default PuzzleBackdrop
