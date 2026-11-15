import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import App from '../../../App';

describe('Stages 1 & 2: Star-Tree Visualizer, Step/Backstep & Win Conditions', () => {
  it('supports stepping forward and backstepping in Stage 1 (Greedy Trap), unlocking LLM Math at step 3', () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('launch-mission-btn'));

    const stepBtn = screen.getByTestId('greedy-step-btn');
    const backBtn = screen.getByTestId('greedy-back-btn');

    expect(backBtn).toBeDisabled();

    fireEvent.click(stepBtn); // Step 1: "nothing"
    expect(screen.getByTestId('live-transmission-banner')).toHaveTextContent('nothing');

    fireEvent.click(stepBtn); // Step 2: "nothing at"
    expect(screen.getByTestId('live-transmission-banner')).toHaveTextContent('nothing at');

    // Backstep to Step 1
    fireEvent.click(backBtn);
    expect(screen.getByTestId('live-transmission-banner')).not.toHaveTextContent('nothing at');

    // Step forward to 2 and 3
    fireEvent.click(stepBtn); // Step 2
    fireEvent.click(stepBtn); // Step 3: "nothing at all."

    expect(screen.getByTestId('live-transmission-banner')).toHaveTextContent('nothing at all.');
    expect(screen.getByTestId('math-drawer-1')).toBeVisible();
  });

  it('steps forward and backsteps in Stage 2 (Beam Search) with k >= 2 to discover "a glowing nebula." and keeps Stage 1 isolated at k=1 (Review Focus #5)', () => {
    render(<App />);
    fireEvent.click(screen.getByTestId('nav-tab-2'));

    const kSlider = screen.getByTestId('beam-width-slider');
    const stepBtn = screen.getByTestId('beam-step-btn');
    const backBtn = screen.getByTestId('beam-back-btn');

    fireEvent.change(kSlider, { target: { value: '3' } });

    fireEvent.click(stepBtn); // Step 1
    fireEvent.click(stepBtn); // Step 2
    expect(screen.getByTestId('live-transmission-banner')).toHaveTextContent('a glowing');

    fireEvent.click(backBtn); // Back to Step 1
    expect(screen.getByTestId('live-transmission-banner')).not.toHaveTextContent('glowing');

    fireEvent.click(stepBtn); // Step 2
    fireEvent.click(stepBtn); // Step 3
    expect(screen.getByTestId('live-transmission-banner')).toHaveTextContent('a glowing nebula.');
    expect(screen.getByTestId('math-drawer-2')).toBeVisible();

    // Switch back to Stage 1: must still render k=1 greedy path, not k=3
    fireEvent.click(screen.getByTestId('nav-tab-1'));
    expect(screen.getByTestId('active-k-readout')).toHaveTextContent('k = 1');
  });
});
