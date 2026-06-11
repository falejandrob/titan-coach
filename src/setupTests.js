import '@testing-library/jest-dom';
import React from 'react';
import { vi } from 'vitest';

vi.mock('framer-motion', () => {
  return {
    motion: {
      div: React.forwardRef(({ children, ...props }, ref) => {
        const { whileHover: _wh, whileTap: _wt, transition: _tr, ...domProps } = props;
        return React.createElement('div', { ref, ...domProps }, children);
      }),
      button: React.forwardRef(({ children, ...props }, ref) => {
        const { whileHover: _wh, whileTap: _wt, transition: _tr, ...domProps } = props;
        return React.createElement('button', { ref, ...domProps }, children);
      }),
      span: React.forwardRef(({ children, ...props }, ref) => {
        const { whileHover: _wh, whileTap: _wt, transition: _tr, ...domProps } = props;
        return React.createElement('span', { ref, ...domProps }, children);
      }),
      p: React.forwardRef(({ children, ...props }, ref) => {
        const { whileHover: _wh, whileTap: _wt, transition: _tr, ...domProps } = props;
        return React.createElement('p', { ref, ...domProps }, children);
      }),
      h1: React.forwardRef(({ children, ...props }, ref) => {
        const { whileHover: _wh, whileTap: _wt, transition: _tr, ...domProps } = props;
        return React.createElement('h1', { ref, ...domProps }, children);
      }),
    },
    AnimatePresence: ({ children }) => React.createElement(React.Fragment, null, children),
  };
});
