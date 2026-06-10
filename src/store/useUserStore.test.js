import { describe, it, expect, beforeEach } from 'vitest';
import { useUserStore } from './useUserStore';

describe('useUserStore', () => {
  beforeEach(() => {
    // Clean up store before each test
    useUserStore.getState().clearStore();
  });

  it('sets and clears user data', () => {
    const store = useUserStore.getState();
    expect(store.userData).toBeNull();
    
    store.setUserData({ profile: { name: 'Test' } });
    expect(useUserStore.getState().userData).toEqual({ profile: { name: 'Test' } });
    
    useUserStore.getState().clearStore();
    expect(useUserStore.getState().userData).toBeNull();
  });

  it('updates current week view', () => {
    const store = useUserStore.getState();
    expect(store.currentWeekView).toBe(1);
    
    store.setCurrentWeekView(5);
    expect(useUserStore.getState().currentWeekView).toBe(5);
  });
});
