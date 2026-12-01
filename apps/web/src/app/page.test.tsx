import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import HomePage from './page';

describe('HomePage', () => {
  it('renders TaskFlow foundation shell', () => {
    render(<HomePage />);
    expect(
      screen.getByRole('heading', { name: 'TaskFlow' }),
    ).toBeInTheDocument();
    expect(screen.getByText(/\/api\/\*/)).toBeInTheDocument();
  });
});
