import { describe, it, expect, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {
  ThemeProvider,
  ThemeToggle,
  useTheme,
  generatePalette,
  paletteToCssVars,
  contrastRatio,
  hexToRgb,
  cx,
} from '@core/ui';
import { createConfig } from '@core/config';

describe('palette', () => {
  it('uses the base colour as shade 600 and produces a full scale', () => {
    const p = generatePalette('#1F6F5C');
    expect(p[600]).toBe('31 111 92');
    expect(Object.keys(p)).toHaveLength(11);
  });

  it('gets lighter toward 50 and darker toward 950', () => {
    const p = generatePalette('#2255cc');
    const sum = (s) => s.split(' ').reduce((a, b) => a + Number(b), 0);
    expect(sum(p[50])).toBeGreaterThan(sum(p[300]));
    expect(sum(p[300])).toBeGreaterThan(sum(p[600]));
    expect(sum(p[600])).toBeGreaterThan(sum(p[950]));
  });

  it('exposes CSS variables and parses short hex', () => {
    expect(paletteToCssVars('#fff')['--brand-600']).toBe('255 255 255');
    expect(hexToRgb('#0a0')).toEqual([0, 170, 0]);
    expect(() => hexToRgb('nope')).toThrow();
  });

  it('keeps white text readable on the default brand colour', () => {
    expect(contrastRatio('#1F6F5C', '#ffffff')).toBeGreaterThan(4.5);
  });
});

describe('cx', () => {
  it('joins strings, arrays and objects', () => {
    expect(cx('a', false, ['b', ['c']], { d: true, e: false }, null)).toBe('a b c d');
  });
});

describe('ThemeProvider', () => {
  beforeEach(() => {
    localStorage.clear();
    document.documentElement.className = '';
    document.documentElement.removeAttribute('style');
  });

  function Probe() {
    const { mode, resolved, setMode } = useTheme();
    return (
      <>
        <p>
          mode:{mode} resolved:{resolved}
        </p>
        <button onClick={() => setMode('dark')}>dark</button>
        <ThemeToggle />
      </>
    );
  }

  it('applies and persists the chosen theme and the brand palette', async () => {
    const config = createConfig({ brand: { primary: '#ff0000' }, theme: { default: 'light' } });
    render(
      <ThemeProvider config={config}>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByText(/mode:light/)).toBeInTheDocument();
    expect(document.documentElement.style.getPropertyValue('--brand-600')).toBe('255 0 0');
    await userEvent.click(screen.getByText('dark'));
    expect(document.documentElement).toHaveClass('dark');
    expect(localStorage.getItem(config.theme.storageKey)).toBe('dark');
  });

  it('toggles between light and dark with the toggle button', async () => {
    const config = createConfig({ theme: { default: 'light' } });
    render(
      <ThemeProvider config={config}>
        <ThemeToggle />
      </ThemeProvider>,
    );
    await userEvent.click(screen.getByRole('button', { name: /dark theme/i }));
    expect(document.documentElement).toHaveClass('dark');
    await userEvent.click(screen.getByRole('button', { name: /light theme/i }));
    expect(document.documentElement).not.toHaveClass('dark');
  });

  it('restores a saved choice and hides the toggle when switching is disabled', () => {
    localStorage.setItem('uwf-theme', 'dark');
    const config = createConfig({ theme: { allowToggle: false } });
    render(
      <ThemeProvider config={config}>
        <ThemeToggle />
        <Probe />
      </ThemeProvider>,
    );
    expect(document.documentElement).toHaveClass('dark');
    expect(screen.queryByRole('button', { name: /theme/i })).not.toBeInTheDocument();
  });

  it('forces light when dark mode is disabled', () => {
    localStorage.setItem('uwf-theme', 'dark');
    render(
      <ThemeProvider config={createConfig({ features: { darkMode: false } })}>
        <Probe />
      </ThemeProvider>,
    );
    expect(screen.getByText(/resolved:light/)).toBeInTheDocument();
  });

  it('throws a clear error outside a provider', () => {
    const spy = console.error;
    console.error = () => {};
    expect(() => render(<Probe />)).toThrow(/ThemeProvider/);
    console.error = spy;
  });
});
