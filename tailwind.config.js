/** Tailwind theme mapped onto src/styles/tokens.css variables. */
const v = (name) => `var(--${name})`

/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        app: v('surface-app'),
        s1: v('surface-1'),
        s2: v('surface-2'),
        s3: v('surface-3'),
        line: v('border'),
        'line-strong': v('border-strong'),
        t1: v('text-1'),
        t2: v('text-2'),
        t3: v('text-3'),
        accent: v('accent'),
        'accent-hover': v('accent-hover'),
        'accent-soft': v('accent-soft'),
        'accent-contrast': v('accent-contrast'),
        success: v('success'),
        'success-soft': v('success-soft'),
        warning: v('warning'),
        'warning-soft': v('warning-soft'),
        danger: v('danger'),
        'danger-soft': v('danger-soft'),
        info: v('info'),
        'info-soft': v('info-soft'),
        shutdown: v('shutdown'),
        'shutdown-soft': v('shutdown-soft'),
      },
      fontFamily: { sans: [v('font-sans')] },
      fontSize: {
        xs: [v('text-xs'), v('leading-normal')],
        sm: [v('text-sm'), v('leading-normal')],
        base: [v('text-base'), v('leading-normal')],
        lg: [v('text-lg'), v('leading-tight')],
        xl: [v('text-xl'), v('leading-tight')],
        '2xl': [v('text-2xl'), v('leading-tight')],
      },
      spacing: {
        1: v('space-1'), 2: v('space-2'), 3: v('space-3'), 4: v('space-4'),
        6: v('space-6'), 8: v('space-8'), 12: v('space-12'),
        'c-sm': v('control-sm'), 'c-md': v('control-md'), 'c-lg': v('control-lg'),
        nav: v('nav-width'),
      },
      borderRadius: { sm: v('radius-sm'), md: v('radius-md'), DEFAULT: v('radius-md'), lg: v('radius-md') },
      boxShadow: { e1: v('shadow-1'), e2: v('shadow-2'), e3: v('shadow-3') },
      maxWidth: { page: v('page-max') },
      transitionDuration: { DEFAULT: v('motion') },
      transitionTimingFunction: { DEFAULT: v('ease') },
    },
  },
  plugins: [],
}
