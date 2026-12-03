import type { ThemeMode } from '../types/career';

/**
 * Shared Swiss telemetry chart axis & surface colors for light and dark modes.
 */
export function getSwissAxisPalette(theme: ThemeMode) {
  return {
    capStroke: theme === 'dark' ? '#F4F0E8' : '#24231F',
    neutralBarFill: theme === 'dark' ? '#2F2E2A' : '#D5CCB9',
    neutralHatchStroke: theme === 'dark' ? '#4C4A43' : '#ACA391',
    axisTextFill: theme === 'dark' ? '#9C968B' : '#77736B',
    gridStroke: theme === 'dark' ? '#3E3C37' : '#D5CCB9',
  };
}

/**
 * Shared Recharts Tooltip styling props matching CareerOS surface tokens with pointer-events disabled.
 */
export function getSwissTooltipProps(theme: ThemeMode) {
  return {
    wrapperStyle: { pointerEvents: 'none' as const, zIndex: 25 },
    contentStyle: {
      backgroundColor: theme === 'dark' ? '#151515' : '#FCFBF7',
      borderColor: theme === 'dark' ? '#3E3C37' : '#C9BDA8',
      borderRadius: '8px',
      fontSize: '12px',
      color: theme === 'dark' ? '#F4F0E8' : '#24231F',
    },
    itemStyle: {
      color: theme === 'dark' ? '#F4F0E8' : '#24231F',
      fontWeight: 500,
    },
    labelStyle: {
      color: theme === 'dark' ? '#9C968B' : '#77736B',
      fontWeight: 600,
    },
  };
}
