import { useState, useEffect } from 'react'
import { Palette, X, Copy, Check, Sun, Moon, RotateCcw } from 'lucide-react'
import { toggleTheme } from '../layout/PuzzleBackdrop'

interface ThemePreset {
  name: string
  label: string
  lightAccent: string
  darkAccent: string
  lightGold: string
  darkGold: string
  lightText?: string
  darkText?: string
}

const PRESETS: ThemePreset[] = [
  {
    name: 'saffron-crimson',
    label: 'Warm Saffron (Day) / Crimson (Night)',
    lightAccent: '#D97706', // warm golden saffron
    darkAccent: '#E11D48',  // royal crimson (user's favorite dark mode)
    lightGold: '#EAB308',
    darkGold: '#F59E0B',
    lightText: '#1C1917',
    darkText: '#F8FAFC',
  },
  {
    name: 'pure-crimson',
    label: 'All Crimson & Rose',
    lightAccent: '#BE123C',
    darkAccent: '#E11D48',
    lightGold: '#D97706',
    darkGold: '#F59E0B',
    lightText: '#1C1917',
    darkText: '#F8FAFC',
  },
  {
    name: 'golden-solarium',
    label: 'Pure Solarium Gold',
    lightAccent: '#CA8A04',
    darkAccent: '#F59E0B',
    lightGold: '#EAB308',
    darkGold: '#FBBF24',
    lightText: '#1C1917',
    darkText: '#F8FAFC',
  },
  {
    name: 'celestial-indigo',
    label: 'Celestial Indigo / Sapphire',
    lightAccent: '#4338CA',
    darkAccent: '#6366F1',
    lightGold: '#D97706',
    darkGold: '#F59E0B',
    lightText: '#0F172A',
    darkText: '#F8FAFC',
  },
  {
    name: 'botanical-emerald',
    label: 'Botanical Emerald & Mint',
    lightAccent: '#059669',
    darkAccent: '#10B981',
    lightGold: '#D97706',
    darkGold: '#F59E0B',
    lightText: '#14261C',
    darkText: '#F0FDF4',
  },
]

export default function ThemeStudio() {
  const [isOpen, setIsOpen] = useState(false)
  const [isDark, setIsDark] = useState(false)
  const [activePreset, setActivePreset] = useState('saffron-crimson')
  const [copied, setCopied] = useState(false)

  // Live customizable state
  const [customAccent, setCustomAccent] = useState('#D97706')
  const [veilOpacity, setVeilOpacity] = useState(54) // in percent
  const [customText, setCustomText] = useState('#1C1917')

  useEffect(() => {
    const observer = new MutationObserver(() => {
      const dark = document.documentElement.getAttribute('data-theme') === 'dark'
      setIsDark(dark)
    })
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] })
    setIsDark(document.documentElement.getAttribute('data-theme') === 'dark')
    return () => observer.disconnect()
  }, [])

  // Apply preset
  const applyPreset = (preset: ThemePreset) => {
    setActivePreset(preset.name)
    const root = document.documentElement
    const dark = root.getAttribute('data-theme') === 'dark'
    const accent = dark ? preset.darkAccent : preset.lightAccent
    const gold = dark ? preset.darkGold : preset.lightGold
    const text = dark ? (preset.darkText || '#F8FAFC') : (preset.lightText || '#1C1917')

    setCustomAccent(accent)
    setCustomText(text)

    root.style.setProperty('--accent-primary', accent)
    root.style.setProperty('--accent-gold', gold)
    root.style.setProperty('--accent-soft', `${accent}1A`)
    root.style.setProperty('--border-hairline', `${accent}2A`)
    root.style.setProperty('--text-primary', text)
  }

  // Handle custom accent color picker
  const handleAccentChange = (color: string) => {
    setCustomAccent(color)
    setActivePreset('custom')
    const root = document.documentElement
    root.style.setProperty('--accent-primary', color)
    root.style.setProperty('--accent-soft', `${color}1A`)
    root.style.setProperty('--border-hairline', `${color}2A`)
  }

  // Handle custom text color picker
  const handleTextChange = (color: string) => {
    setCustomText(color)
    setActivePreset('custom')
    document.documentElement.style.setProperty('--text-primary', color)
  }

  // Handle background mist opacity slider
  const handleVeilChange = (opacityPct: number) => {
    setVeilOpacity(opacityPct)
    const root = document.documentElement
    const dark = root.getAttribute('data-theme') === 'dark'
    const alpha = (opacityPct / 100).toFixed(2)
    const veil = dark ? `rgba(11, 14, 23, ${alpha})` : `rgba(251, 249, 245, ${alpha})`
    root.style.setProperty('--bg-veil', veil)
  }

  // Reset to original CSS defaults
  const handleReset = () => {
    const root = document.documentElement
    root.style.removeProperty('--accent-primary')
    root.style.removeProperty('--accent-gold')
    root.style.removeProperty('--accent-soft')
    root.style.removeProperty('--border-hairline')
    root.style.removeProperty('--text-primary')
    root.style.removeProperty('--bg-veil')
    setVeilOpacity(54)
    setActivePreset('saffron-crimson')
    const dark = root.getAttribute('data-theme') === 'dark'
    setCustomAccent(dark ? '#E11D48' : '#D97706')
    setCustomText(dark ? '#F8FAFC' : '#1C1917')
  }

  // Copy CSS to clipboard
  const handleCopyCSS = () => {
    const root = document.documentElement
    const style = getComputedStyle(root)
    const css = `/* Consensus Active Color Tokens (${isDark ? 'Dark Mode' : 'Light Mode'}) */
--accent-primary: ${style.getPropertyValue('--accent-primary').trim()};
--accent-soft: ${style.getPropertyValue('--accent-soft').trim()};
--accent-gold: ${style.getPropertyValue('--accent-gold').trim()};
--text-primary: ${style.getPropertyValue('--text-primary').trim()};
--bg-veil: ${style.getPropertyValue('--bg-veil').trim()};`

    navigator.clipboard.writeText(css)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  return (
    <div className="fixed bottom-5 left-5 z-50 select-none">
      {!isOpen ? (
        <button
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 px-3.5 py-2 rounded-full shadow-xl backdrop-blur-md border text-xs font-semibold hover:scale-105 active:scale-95 transition-all duration-200"
          style={{
            background: 'var(--surface-elevated)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
            boxShadow: '0 8px 24px rgba(0,0,0,0.12)',
          }}
          title="Open Theme Studio to live customize colors and contrast"
        >
          <span
            className="w-2.5 h-2.5 rounded-full shrink-0 shadow-sm animate-pulse"
            style={{ background: 'var(--accent-primary)' }}
          />
          <Palette size={14} className="text-amber-500" />
          <span>Theme Studio (Live Color Lab)</span>
        </button>
      ) : (
        <div
          className="w-80 sm:w-96 rounded-2xl shadow-2xl backdrop-blur-xl border p-5 flex flex-col gap-4 text-xs animate-slide-up"
          style={{
            background: 'var(--surface-elevated)',
            borderColor: 'var(--border-hairline)',
            color: 'var(--text-primary)',
            boxShadow: '0 16px 40px rgba(0,0,0,0.22)',
          }}
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b pb-3" style={{ borderColor: 'var(--border-hairline)' }}>
            <div className="flex items-center gap-2">
              <Palette size={16} style={{ color: 'var(--accent-primary)' }} />
              <div>
                <h4 className="font-bold text-sm" style={{ color: 'var(--text-primary)' }}>
                  Theme Studio
                </h4>
                <p className="text-[10px]" style={{ color: 'var(--text-secondary)' }}>
                  Live adjust buttons, text, and landscape transparency
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={toggleTheme}
                className="p-1.5 rounded-lg border hover:opacity-80 transition-opacity"
                style={{ borderColor: 'var(--border-hairline)' }}
                title="Toggle Light / Dark mode"
              >
                {isDark ? <Sun size={13} className="text-amber-400" /> : <Moon size={13} />}
              </button>
              <button
                onClick={() => setIsOpen(false)}
                className="p-1.5 rounded-lg text-stone-400 hover:text-stone-700 dark:hover:text-stone-200"
              >
                <X size={15} />
              </button>
            </div>
          </div>

          {/* Preset Buttons */}
          <div className="flex flex-col gap-1.5">
            <span className="font-semibold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-secondary)' }}>
              Color Palettes
            </span>
            <div className="grid grid-cols-1 gap-1.5 max-h-36 overflow-y-auto pr-1">
              {PRESETS.map(p => {
                const isSelected = activePreset === p.name
                const previewColor = isDark ? p.darkAccent : p.lightAccent
                return (
                  <button
                    key={p.name}
                    onClick={() => applyPreset(p)}
                    className="flex items-center justify-between px-3 py-2 rounded-xl border text-left transition-all"
                    style={{
                      background: isSelected ? 'var(--accent-soft)' : 'var(--surface-card)',
                      borderColor: isSelected ? 'var(--accent-primary)' : 'var(--border-hairline)',
                    }}
                  >
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 shadow-sm border border-white/40"
                        style={{ backgroundColor: previewColor }}
                      />
                      <span className="font-medium text-xs truncate" style={{ color: 'var(--text-primary)' }}>
                        {p.label}
                      </span>
                    </div>
                    {isSelected && (
                      <span className="text-[10px] font-bold" style={{ color: 'var(--accent-primary)' }}>
                        Active
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          </div>

          {/* Fine Tuning Controls */}
          <div className="flex flex-col gap-3 pt-2 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
            <span className="font-semibold uppercase tracking-wider text-[10px]" style={{ color: 'var(--text-secondary)' }}>
              Live Color & Contrast Adjusters
            </span>

            {/* Primary Accent Color Picker */}
            <div className="flex items-center justify-between">
              <span className="text-[11px]" style={{ color: 'var(--text-primary)' }}>
                Primary Accent (Buttons & Cards)
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={customAccent}
                  onChange={e => handleAccentChange(e.target.value)}
                  className="w-7 h-7 rounded-lg cursor-pointer border-0 bg-transparent p-0"
                />
                <span className="font-mono text-[10px] uppercase font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {customAccent}
                </span>
              </div>
            </div>

            {/* Background Mist / Landscape Transparency Slider */}
            <div className="flex flex-col gap-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span style={{ color: 'var(--text-primary)' }}>Landscape Visibility</span>
                <span className="font-mono text-[10px] tabular" style={{ color: 'var(--text-secondary)' }}>
                  {100 - veilOpacity}% Clear ({veilOpacity}% Mist)
                </span>
              </div>
              <input
                type="range"
                min="20"
                max="85"
                value={veilOpacity}
                onChange={e => handleVeilChange(parseInt(e.target.value, 10))}
                className="w-full accent-amber-500 cursor-pointer"
              />
              <div className="flex justify-between text-[9px]" style={{ color: 'var(--text-secondary)' }}>
                <span>Vivid Landscape</span>
                <span>Subtle Mist</span>
              </div>
            </div>

            {/* Text Primary Tone */}
            <div className="flex items-center justify-between">
              <span className="text-[11px]" style={{ color: 'var(--text-primary)' }}>
                Text Ink Tone
              </span>
              <div className="flex items-center gap-2">
                <input
                  type="color"
                  value={customText}
                  onChange={e => handleTextChange(e.target.value)}
                  className="w-7 h-7 rounded-lg cursor-pointer border-0 bg-transparent p-0"
                />
                <span className="font-mono text-[10px] uppercase font-semibold" style={{ color: 'var(--text-secondary)' }}>
                  {customText}
                </span>
              </div>
            </div>
          </div>

          {/* Action Footer */}
          <div className="flex items-center justify-between pt-3 border-t" style={{ borderColor: 'var(--border-hairline)' }}>
            <button
              onClick={handleReset}
              className="flex items-center gap-1.5 text-stone-400 hover:text-stone-700 dark:hover:text-stone-200 transition-colors"
            >
              <RotateCcw size={12} />
              <span>Reset</span>
            </button>

            <button
              onClick={handleCopyCSS}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold text-white transition-transform active:scale-95 shadow-sm"
              style={{ background: 'var(--accent-primary)' }}
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              <span>{copied ? 'CSS Copied!' : 'Copy Tokens'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
