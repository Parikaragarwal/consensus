import { memo } from 'react'

const COLS = 8
const ROWS = 6
const TOTAL = ROWS * COLS

// Authentic SVG puzzle piece paths (classic tabs & sockets)
const DRIFT_PIECES = [
  // Piece 1 - 4-tab interlocking piece
  'M15,5 H35 C38,-5 47,-5 50,5 H70 V25 C80,28 80,37 70,40 V60 H50 C47,70 38,70 35,60 H15 V40 C5,37 5,28 15,25 Z',
  // Piece 2 - corner piece with right & bottom tabs
  'M5,5 H45 C48,-3 57,-3 60,5 H75 V75 H55 C52,83 43,83 40,75 H5 Z',
  // Piece 3 - single tab with socket
  'M10,10 H50 C54,2 62,2 66,10 H75 V45 C83,48 83,57 75,60 V75 H40 C37,67 29,67 26,75 H10 Z',
  // Piece 4 - dual opposing tabs
  'M12,8 H42 C45,0 55,0 58,8 H72 V38 C80,41 80,51 72,54 V72 H42 C39,80 29,80 26,72 H12 V42 C4,39 4,29 12,26 Z',
  // Piece 5 - compact tab
  'M8,8 H38 C41,1 49,1 52,8 H64 V34 C71,37 71,45 64,48 V64 H34 C31,71 23,71 20,64 H8 Z',
  // Piece 6 - delicate interlocking segment
  'M10,10 H40 C43,2 53,2 56,10 H70 V40 C78,43 78,53 70,56 V70 H40 C37,78 27,78 24,70 H10 V40 C2,37 2,27 10,24 Z',
]

export function toggleTheme() {
  const html = document.documentElement
  const isDark = html.getAttribute('data-theme') === 'dark'

  document.querySelectorAll<HTMLElement>('.puzzle-tile').forEach(t => {
    t.style.willChange = 'transform'
  })

  html.setAttribute('data-theme', isDark ? 'light' : 'dark')

  setTimeout(() => {
    document.querySelectorAll<HTMLElement>('.puzzle-tile').forEach(t => {
      t.style.willChange = ''
    })
  }, 950)
}

if (typeof window !== 'undefined') {
  (window as Window & { __toggleTheme?: () => void }).__toggleTheme = toggleTheme
}

const PuzzleBackdrop = memo(
  () => {
    return (
      <div className="puzzle-backdrop" aria-hidden="true">
        {/* 8×6 grid of flipping puzzle tiles */}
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

        {/* Faint Authentic Jigsaw Grid Seam Lines */}
        <svg className="puzzle-overlay-svg" viewBox="0 0 800 600" preserveAspectRatio="none">
          {/* Vertical undulating puzzle seams */}
          {Array.from({ length: 7 }).map((_, col) => {
            const x = (col + 1) * 100
            return (
              <path
                key={`v-${col}`}
                d={`M ${x} 0 
                    C ${x + 6} 40, ${x - 6} 60, ${x} 100 
                    C ${x + 12} 130, ${x + 12} 170, ${x} 200 
                    C ${x - 6} 240, ${x + 6} 260, ${x} 300 
                    C ${x - 12} 330, ${x - 12} 370, ${x} 400 
                    C ${x + 6} 440, ${x - 6} 460, ${x} 500 
                    C ${x + 12} 530, ${x + 12} 570, ${x} 600`}
              />
            )
          })}
          {/* Horizontal undulating puzzle seams */}
          {Array.from({ length: 5 }).map((_, row) => {
            const y = (row + 1) * 100
            return (
              <path
                key={`h-${row}`}
                d={`M 0 ${y} 
                    C 40 ${y - 6}, 60 ${y + 6}, 100 ${y} 
                    C 130 ${y + 12}, 170 ${y + 12}, 200 ${y} 
                    C 240 ${y - 6}, 260 ${y + 6}, 300 ${y} 
                    C 330 ${y - 12}, 370 ${y - 12}, 400 ${y} 
                    C 440 ${y + 6}, 460 ${y - 6}, 500 ${y} 
                    C 530 ${y + 12}, 570 ${y + 12}, 600 ${y} 
                    C 640 ${y - 6}, 660 ${y + 6}, 700 ${y} 
                    C 730 ${y - 12}, 770 ${y - 12}, 800 ${y}`}
              />
            )
          })}
        </svg>

        {/* Floating Interactive Translucent Puzzle Pieces (360 Spin on Hover) */}
        {DRIFT_PIECES.map((path, i) => (
          <svg
            key={i}
            className={`drift-piece drift-${i + 1}`}
            viewBox="0 0 85 85"
            xmlns="http://www.w3.org/2000/svg"
          >
            <title>Interactive puzzle fragment — hover to spin</title>
            <path
              d={path}
              fill="currentColor"
              className="text-indigo-600/20 dark:text-indigo-400/25 transition-colors"
              stroke="currentColor"
              strokeWidth="1.2"
            />
          </svg>
        ))}

        {/* Atmospheric Mist Veil Overlay */}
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
  () => true,
)

PuzzleBackdrop.displayName = 'PuzzleBackdrop'

export default PuzzleBackdrop
