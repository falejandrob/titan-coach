import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, vi } from 'vitest';
import { BentoCard } from './BentoCard';

describe('BentoCard Component', () => {
  it('renders children correctly', () => {
    render(
      <BentoCard>
        <span data-testid="child-element">Hello Bento</span>
      </BentoCard>
    );
    expect(screen.getByTestId('child-element')).toBeInTheDocument();
    expect(screen.getByText('Hello Bento')).toBeInTheDocument();
  });

  it('forwards custom className and standard HTML props correctly', () => {
    const handleClick = vi.fn();
    const { container } = render(
      <BentoCard
        className="custom-class"
        onClick={handleClick}
        style={{ color: 'red' }}
        id="bento-1"
      >
        Content
      </BentoCard>
    );

    const element = container.firstChild;
    expect(element).toHaveClass('custom-class');
    expect(element).toHaveAttribute('id', 'bento-1');
    expect(element).toHaveStyle({ color: 'rgb(255, 0, 0)' });

    fireEvent.click(element);
    expect(handleClick).toHaveBeenCalledTimes(1);
  });

  it('verifies conditional hover styling is present by default or when hover is true', () => {
    const { container: containerDefault } = render(
      <BentoCard>Default Hover</BentoCard>
    );
    expect(containerDefault.firstChild).toHaveClass('hover:scale-[1.01]');

    const { container: containerTrue } = render(
      <BentoCard hover={true}>Hover True</BentoCard>
    );
    expect(containerTrue.firstChild).toHaveClass('hover:scale-[1.01]');
  });

  it('verifies conditional hover styling is absent when hover is false', () => {
    const { container } = render(
      <BentoCard hover={false}>No Hover</BentoCard>
    );
    expect(container.firstChild).not.toHaveClass('hover:scale-[1.01]');
  });
});
