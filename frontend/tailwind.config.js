/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        mqx: {
          950: '#050B18',
          900: '#0D1B2E',
          800: '#162032',
          700: '#1E2D40',
          600: '#2D4060',
          500: '#7B9BB8',
          400: '#9BB8D4',
          cyan: '#00D4FF',
          'cyan-light': '#66E8FF',
          blue: '#0066FF',
          'blue-light': '#3399FF',
          success: '#00E676',
          warning: '#FFB300',
          danger: '#FF3D57',
          purple: '#7B2FBE',
        },
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'slide-in':   'slideIn 0.4s cubic-bezier(0.16, 1, 0.3, 1)',
        'fade-in':    'fadeIn 0.5s cubic-bezier(0.16, 1, 0.3, 1)',
        'scale-in':   'scaleIn 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)',
        'glow':       'glow 2s ease-in-out infinite alternate',
        'float':      'float1 6s ease-in-out infinite',
      },
      keyframes: {
        slideIn:  { from: { transform: 'translateX(-20px)', opacity: '0' }, to: { transform: 'translateX(0)', opacity: '1' } },
        fadeIn:   { from: { opacity: '0', transform: 'translateY(12px)' }, to: { opacity: '1', transform: 'translateY(0)' } },
        scaleIn:  { from: { opacity: '0', transform: 'scale(0.9)' }, to: { opacity: '1', transform: 'scale(1)' } },
        glow:     { from: { boxShadow: '0 0 10px rgba(0,212,255,0.3)' }, to: { boxShadow: '0 0 30px rgba(0,212,255,0.8)' } },
        float1:   { '0%, 100%': { transform: 'translateY(0px)' }, '50%': { transform: 'translateY(-20px)' } },
      },
      backdropBlur: { xs: '2px', xl: '24px' },
      boxShadow: {
        'cyan':  '0 0 30px rgba(0, 212, 255, 0.3)',
        'blue':  '0 0 30px rgba(0, 102, 255, 0.3)',
        'card':  '0 20px 60px rgba(0, 0, 0, 0.4)',
        'neon':  '0 0 20px rgba(0, 212, 255, 0.5), 0 0 40px rgba(0, 212, 255, 0.2)',
      },
    },
  },
  plugins: [],
}
