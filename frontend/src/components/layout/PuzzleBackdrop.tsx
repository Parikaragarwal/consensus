import { memo, useState, useEffect } from 'react'

const COLS = 8
const ROWS = 6
const TOTAL = ROWS * COLS

// 3 Bottom-Right Corner Tiles for the Unfinished Corner effect
const UNFINISHED_INDICES = new Set([39, 46, 47]) // Row 4 Col 7, Row 5 Col 6, Row 5 Col 7

// Authentic die-cut SVG puzzle piece paths with distinct male tabs and female sockets
const DIE_CUT_PIECES = [
  // Piece 1: Tab Top, Socket Right, Tab Bottom, Socket Left
  'M 18 18 H 36 C 39 8, 49 8, 52 18 H 70 V 36 C 60 39, 60 49, 70 52 V 70 H 52 C 49 80, 39 80, 36 70 H 18 V 52 C 8 49, 8 39, 18 36 Z',
  // Piece 2: Socket Top, Tab Right, Socket Bottom, Tab Left
  'M 18 18 H 36 C 39 28, 49 28, 52 18 H 70 V 36 C 80 39, 80 49, 70 52 V 70 H 52 C 49 60, 39 60, 36 70 H 18 V 52 C 28 49, 28 39, 18 36 Z',
  // Piece 3: Tab Top, Tab Right, Socket Bottom, Socket Left
  'M 18 18 H 36 C 39 8, 49 8, 52 18 H 70 V 36 C 80 39, 80 49, 70 52 V 70 H 52 C 49 60, 39 60, 36 70 H 18 V 52 C 8 49, 8 39, 18 36 Z',
  // Piece 4: Corner Die-Cut: Straight Top, Straight Right, Tab Bottom, Socket Left
  'M 18 18 H 70 V 70 H 52 C 49 80, 39 80, 36 70 H 18 V 52 C 8 49, 8 39, 18 36 Z',
  // Piece 5: Straight Left, Tab Top, Tab Right, Tab Bottom
  'M 18 18 H 36 C 39 8, 49 8, 52 18 H 70 V 36 C 80 39, 80 49, 70 52 V 70 H 52 C 49 80, 39 80, 36 70 H 18 Z',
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

const PuzzleBackdrop = memo(() => {
  const [scrolled, setScrolled] = useState(false)
  const [pieceSpins, setPieceSpins] = useState<number[]>([0, 0, 0, 0, 0])
  const isHome = typeof window !== 'undefined' && (window.location.pathname === '/' || window.location.pathname === '')

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 30) {
        if (!scrolled) setScrolled(true)
      } else {
        if (scrolled) setScrolled(false)
      }
    }
    window.addEventListener('scroll', handleScroll, { passive: true })
    handleScroll()
    return () => window.removeEventListener('scroll', handleScroll)
  }, [scrolled])

  const handlePieceClick = (index: number) => {
    setPieceSpins(prev => {
      const next = [...prev]
      next[index] += 360
      return next
    })
  }

  return (
    <div className="puzzle-backdrop" aria-hidden="true">
      {/* 8×6 grid of flipping puzzle tiles */}
      <div className="puzzle-grid">
        {Array.from({ length: TOTAL }).map((_, i) => {
          const row = Math.floor(i / COLS)
          const col = i % COLS
          const isUnfinished = isHome && !scrolled && UNFINISHED_INDICES.has(i)

          return (
            <div key={i} className="relative w-full h-full">
              {/* Subtle dashed outline under unfinished corner slots */}
              {isHome && UNFINISHED_INDICES.has(i) && (
                <div
                  className="absolute inset-1 rounded-sm border-2 border-dashed pointer-events-none opacity-40 transition-opacity duration-500"
                  style={{
                    borderColor: 'var(--border-hairline)',
                    opacity: scrolled ? 0 : 0.45,
                  }}
                />
              )}

              <div
                className={`puzzle-tile ${isUnfinished ? 'unfinished-corner-tile' : ''}`}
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
            </div>
          )
        })}
      </div>

      {/* Authentic Interlocking Jigsaw Cut Seams */}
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

      {/* Floating Die-Cut Jigsaw Silhouettes (360° click/hover physics with 1px bevel) */}
      {DIE_CUT_PIECES.map((path, i) => (
        <div
          key={i}
          onClick={() => handlePieceClick(i)}
          className={`drift-piece drift-${i + 1}`}
          style={{
            transform: `rotate(${pieceSpins[i]}deg)`,
            transition: 'transform 0.85s cubic-bezier(0.34, 1.56, 0.64, 1)',
          }}
          title="Drifting jigsaw piece — click or hover to rotate 360°"
        >
          <svg
            viewBox="0 0 88 88"
            className="w-full h-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.18)]"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* 1px Highlight stroke */}
            <path
              d={path}
              fill="none"
              stroke="rgba(255, 255, 255, 0.45)"
              strokeWidth="1"
              transform="translate(-0.5, -0.5)"
            />
            {/* Main silhouette with calibrated 0.18 opacity */}
            <path
              d={path}
              fill="currentColor"
              className={
                i % 2 === 0
                  ? 'text-rose-600/20 dark:text-rose-400/20'
                  : 'text-amber-500/20 dark:text-amber-400/20'
              }
              stroke="currentColor"
              strokeWidth="1.2"
            />
            {/* 1px Shadow bevel */}
            <path
              d={path}
              fill="none"
              stroke="rgba(0, 0, 0, 0.25)"
              strokeWidth="1"
              transform="translate(0.5, 0.5)"
            />
          </svg>
        </div>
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
})

PuzzleBackdrop.displayName = 'PuzzleBackdrop'

export default PuzzleBackdrop
