import { describe, it, expect, beforeEach } from 'vitest';
import { useUserStore } from './useUserStore';

describe('useUserStore', () => {
  beforeEach(() => {
    // Clean up store before each test
    useUserStore.getState().clearStore();
    useUserStore.getState().setTheme('dark');
  });

  it('manages theme and preserves it on clearStore', () => {
    const store = useUserStore.getState();
    expect(store.theme).toBe('dark');
    
    store.setTheme('light');
    expect(useUserStore.getState().theme).toBe('light');
    
    useUserStore.getState().clearStore();
    expect(useUserStore.getState().theme).toBe('light');
  });

  it('updates current week view', () => {
    const store = useUserStore.getState();
    expect(store.currentWeekView).toBe(1);
    
    store.setCurrentWeekView(5);
    expect(useUserStore.getState().currentWeekView).toBe(5);

    useUserStore.getState().clearStore();
    expect(useUserStore.getState().currentWeekView).toBe(1);
  });
});

