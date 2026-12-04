import { render, screen } from '@testing-library/react';
import { describe, it, expect } from 'vitest';
import App from './App';

describe('App', () => {
  it('renders hello world', () => {
    // Render the component
    render(<App />);
    
    // Find the heading element
    const headingElement = screen.getByText(/Hello World/i);
    
    // Assert that the element exists in the document
    expect(headingElement).toBeDefined();
  });
});