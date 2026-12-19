/**
 * BilTAG Design System — Typed Theme & Rarity Helpers
 * - Can be spread into Tailwind v3 `theme.extend` if needed
 * - Provides typed rarity metadata (labels, classes, hex colors) for UI & 3D components
 */

export type RarityKey = 'common' | 'rare' | 'epic' | 'legendary';

export interface RarityMeta {
  key: RarityKey;
  labelTr: string;
  labelEn: string;
  color: string;
  textColor: string;
  className: string;
}

export const RARITY_META: Record<RarityKey, RarityMeta> = {
  common: {
    key: 'common',
    labelTr: 'Sıradan',
    labelEn: 'Common',
    color: '#94A3B8',
    textColor: '#CBD5E1',
    className: 'rarity-common',
  },
  rare: {
    key: 'rare',
    labelTr: 'Nadir',
    labelEn: 'Rare',
    color: '#38BDF8',
    textColor: '#7DD3FC',
    className: 'rarity-rare',
  },
  epic: {
    key: 'epic',
    labelTr: 'Epik',
    labelEn: 'Epic',
    color: '#A855F7',
    textColor: '#D8B4FE',
    className: 'rarity-epic',
  },
  legendary: {
    key: 'legendary',
    labelTr: 'Efsanevi',
    labelEn: 'Legendary',
    color: '#F59E0B',
    textColor: '#FDE68A',
    className: 'rarity-legendary',
  },
};

export const MOTION_TOKENS = {
  duration: {
    fast: 0.15,
    normal: 0.25,
    slow: 0.4,
    cinematic: 0.65,
  },
  ease: {
    out: [0.16, 1, 0.3, 1] as const,
    inOut: [0.4, 0, 0.2, 1] as const,
    spring: [0.34, 1.56, 0.64, 1] as const,
  },
} as const;

/**
 * Optional Tailwind v3 `theme.extend` preset.
 * For Tailwind v4, import `src/styles/theme.css` directly instead.
 */
export const biltagTailwindTheme = {
  fontFamily: {
    heading: ['Space Grotesk', 'ui-sans-serif', 'system-ui', 'sans-serif'],
    body: ['DM Sans', 'ui-sans-serif', 'system-ui', 'sans-serif'],
    sans: ['DM Sans', 'ui-sans-serif', 'system-ui', 'sans-serif'],
    mono: ['JetBrains Mono', 'ui-monospace', 'SFMono-Regular', 'monospace'],
  },
  colors: {
    bg: 'var(--color-bg)',
    'bg-subtle': 'var(--color-bg-subtle)',
    surface: 'var(--color-surface)',
    'surface-elevated': 'var(--color-surface-elevated)',
    'surface-interactive': 'var(--color-surface-interactive)',
    hud: 'var(--color-hud-bg)',
    'hud-strong': 'var(--color-hud-bg-strong)',
    border: 'var(--color-border)',
    'border-strong': 'var(--color-border-strong)',
    'border-hud': 'var(--color-border-hud)',
    text: 'var(--color-text)',
    'text-secondary': 'var(--color-text-secondary)',
    'text-muted': 'var(--color-text-muted)',
    primary: {
      DEFAULT: 'var(--color-primary)',
      hover: 'var(--color-primary-hover)',
      active: 'var(--color-primary-active)',
      soft: 'var(--color-primary-soft)',
    },
    success: 'var(--color-success)',
    warning: 'var(--color-warning)',
    danger: 'var(--color-danger)',
    info: 'var(--color-info)',
    coin: 'var(--color-coin)',
    token: 'var(--color-token)',
    power: 'var(--color-power)',
    streak: 'var(--color-streak)',
    rarity: {
      common: 'var(--rarity-common)',
      rare: 'var(--rarity-rare)',
      epic: 'var(--rarity-epic)',
      legendary: 'var(--rarity-legendary)',
    },
  },
  boxShadow: {
    hud: 'var(--shadow-hud)',
    card: 'var(--shadow-card)',
    modal: 'var(--shadow-modal)',
  },
} as const;
