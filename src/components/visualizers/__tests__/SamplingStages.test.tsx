import { render, screen, fireEvent, act } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import App from '../../../App';

describe('Stages 3 & 4: Temperature & Top-P Nucleus Sampling', () => {
  it('fires a flying probe from the button, locks and reloads the button during flight, and locks directly onto a bar when clicked', () => {
    vi.useFakeTimers();
    try {
      render(<App />);
      fireEvent.click(screen.getByTestId('nav-tab-3'));

      const tempSlider = screen.getByTestId('temperature-slider-3');
      fireEvent.change(tempSlider, { target: { value: '1.5' } });
      expect(screen.getByTestId('sampling-callout-bubble')).toHaveAttribute(
        'data-target-token',
        'leviathan'
      );

      const fireBtn = screen.getByTestId('fire-probe-btn-3');
      expect(fireBtn).not.toBeDisabled();

      vi.spyOn(fireBtn, 'getBoundingClientRect').mockReturnValue({
        left: 40,
        right: 340,
        top: 200,
        bottom: 240,
        width: 300,
        height: 40,
        x: 40,
        y: 200,
        toJSON: () => ({}),
      });

      // Click Fire Sample Probe: should launch flying probe from right-hand side of button & lock/reload button
      fireEvent.click(fireBtn);
      expect(fireBtn).toBeDisabled();
      expect(screen.getByTestId('probe-reload-fill-3')).toBeInTheDocument();
      const flyingBadge = screen.getByTestId('flying-probe-badge');
      expect(flyingBadge).toBeInTheDocument();
      expect(flyingBadge.getAttribute('data-start-x')).toBe('250');
      expect(screen.queryByTestId('landed-probe-badge')).not.toBeInTheDocument();
      // While probe is in the air, the default slider callout disappears rather than flashing back on
      expect(screen.queryByTestId('sampling-callout-bubble')).not.toBeInTheDocument();

      // Complete flight & reload (450ms)
      act(() => {
        vi.advanceTimersByTime(460);
      });

      expect(fireBtn).not.toBeDisabled();
      expect(screen.queryByTestId('flying-probe-badge')).not.toBeInTheDocument();
      expect(screen.getByTestId('landed-probe-badge')).toBeInTheDocument();
      expect(screen.getByTestId('sample-history-3').textContent?.length).toBeGreaterThan(0);
      expect(screen.getByTestId('sampling-callout-bubble').textContent).not.toMatch(/\{|\}/);

      // Direct click on a creative bar ("cathedral") should immediately lock onto it without flight/reload lock
      fireEvent.click(screen.getByTestId('token-bar-cathedral'));
      expect(fireBtn).not.toBeDisabled();
      expect(screen.queryByTestId('flying-probe-badge')).not.toBeInTheDocument();
      expect(screen.getByTestId('landed-probe-badge')).toBeInTheDocument();
      expect(screen.getByTestId('sampling-callout-bubble')).toHaveAttribute(
        'data-target-token',
        'cathedral'
      );
      expect(screen.getByTestId('math-drawer-3')).toBeVisible();

      // Moving temperature slider to 0.2 switches callout back to Frozen on "nebula"
      fireEvent.change(tempSlider, { target: { value: '0.2' } });
      expect(screen.getByTestId('sampling-callout-bubble')).toHaveAttribute(
        'data-target-token',
        'nebula'
      );
    } finally {
      vi.useRealTimers();
    }
  });

  it('unlocks Stage 4 when T >= 1.3 and Top-P cuts off garbage tail ("banana", "404_error") while keeping creative tokens', () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('nav-tab-4'));

    const tempSlider = screen.getByTestId('temperature-slider-4');
    const topPSlider = screen.getByTestId('top-p-slider-4');

    fireEvent.change(tempSlider, { target: { value: '1.5' } });
    fireEvent.change(topPSlider, { target: { value: '0.85' } });

    expect(screen.getByTestId('token-bar-banana')).toHaveAttribute('data-in-nucleus', 'false');
    expect(screen.getByTestId('token-bar-404_error')).toHaveAttribute('data-in-nucleus', 'false');
    expect(screen.getByTestId('token-bar-cathedral')).toHaveAttribute('data-in-nucleus', 'true');
    expect(screen.getByTestId('sampling-callout-bubble')).toHaveAttribute(
      'data-target-token',
      'cathedral'
    );
    expect(screen.getByTestId('sampling-callout-bubble').textContent).not.toMatch(/\{|\}/);
    expect(screen.getByTestId('math-drawer-4')).toBeVisible();

    // Switching language to HU translates the callout text immediately
    fireEvent.click(screen.getByTestId('lang-toggle-btn'));
    expect(screen.getByTestId('sampling-callout-bubble')).toHaveTextContent(/OPTIMÁLIS ZÓNA/i);
  });
});

