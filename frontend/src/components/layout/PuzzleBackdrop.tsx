import { memo } from 'react'

const COLS = 8
const ROWS = 6
const TOTAL = ROWS * COLS

// Authentic SVG puzzle piece paths (classic interlocking tabs & sockets)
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

// Generate authentic interlocking jigsaw puzzle cut paths
function generateJigsawPaths() {
  const vPaths: string[] = []
  const hPaths: string[] = []

  // Vertical boundaries (7 lines dividing 8 columns)
  for (let col = 1; col < COLS; col++) {
    const x = col * 100
    let d = `M ${x} 0 `
    for (let row = 0; row < ROWS; row++) {
      const y = row * 100
      const dir = (col + row) % 2 === 0 ? 1 : -1
      const tabDepth = 11 * dir
      const neckDepth = 3 * dir
      d += `L ${x} ${y + 36} `
      d += `C ${x - neckDepth} ${y + 38}, ${x + tabDepth} ${y + 40}, ${x + tabDepth} ${y + 50} `
      d += `C ${x + tabDepth} ${y + 60}, ${x - neckDepth} ${y + 62}, ${x} ${y + 64} `
      d += `L ${x} ${y + 100} `
    }
    vPaths.push(d)
  }

  // Horizontal boundaries (5 lines dividing 6 rows)
  for (let row = 1; row < ROWS; row++) {
    const y = row * 100
    let d = `M 0 ${y} `
    for (let col = 0; col < COLS; col++) {
      const x = col * 100
      const dir = (col + row) % 2 === 0 ? 1 : -1
      const tabDepth = 11 * dir
      const neckDepth = 3 * dir
      d += `L ${x + 36} ${y} `
      d += `C ${x + 38} ${y - neckDepth}, ${x + 40} ${y + tabDepth}, ${x + 50} ${y + tabDepth} `
      d += `C ${x + 60} ${y + tabDepth}, ${x + 62} ${y - neckDepth}, ${x + 64} ${y} `
      d += `L ${x + 100} ${y} `
    }
    hPaths.push(d)
  }

  return { vPaths, hPaths }
}

const { vPaths: JIGSAW_V_PATHS, hPaths: JIGSAW_H_PATHS } = generateJigsawPaths()

export function toggleTheme() {
  const html = document.documentElement
  const isDark = html.getAttribute('data-theme') === 'dark'
  const nextTheme = isDark ? 'light' : 'dark'

  document.querySelectorAll<HTMLElement>('.puzzle-tile').forEach(t => {
    t.style.willChange = 'transform'
  })

  html.setAttribute('data-theme', nextTheme)
  if (nextTheme === 'dark') {
    html.classList.add('dark')
  } else {
    html.classList.remove('dark')
  }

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
        {/* 8×6 grid of flipping puzzle tiles displaying the panoramic vista */}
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

        {/* Authentic Interlocking Jigsaw Cut Seams (Dual Emboss: Shadow + Highlight) */}
        <svg className="puzzle-overlay-svg" viewBox="0 0 800 600" preserveAspectRatio="none">
          {/* Subtle bottom-right shadow pass */}
          <g className="jigsaw-cut-shadow">
            {JIGSAW_V_PATHS.map((d, idx) => (
              <path key={`vs-${idx}`} d={d} />
            ))}
            {JIGSAW_H_PATHS.map((d, idx) => (
              <path key={`hs-${idx}`} d={d} />
            ))}
          </g>

          {/* Subtle top-left highlight pass */}
          <g className="jigsaw-cut-highlight">
            {JIGSAW_V_PATHS.map((d, idx) => (
              <path key={`vh-${idx}`} d={d} />
            ))}
            {JIGSAW_H_PATHS.map((d, idx) => (
              <path key={`hh-${idx}`} d={d} />
            ))}
          </g>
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
              className={
                i % 2 === 0
                  ? 'text-rose-600/25 dark:text-rose-400/30'
                  : 'text-amber-500/25 dark:text-amber-400/30'
              }
              stroke="currentColor"
              strokeWidth="1.2"
            />
          </svg>
        ))}

        {/* Atmospheric Mist Veil Overlay (Calibrated transparency to let landscape show through) */}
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
