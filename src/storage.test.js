import { readStored, writeStored } from './storage';

describe('guarded storage', () => {
  beforeEach(() => localStorage.clear());

  test('round-trips a value', () => {
    writeStored('k', 'v');
    expect(readStored('k')).toBe('v');
  });

  test('returns null for a key that was never set', () => {
    expect(readStored('missing')).toBeNull();
  });

  test('returns null instead of throwing when reading is denied', () => {
    const spy = jest.spyOn(Storage.prototype, 'getItem')
      .mockImplementation(() => { throw new Error('denied'); });
    expect(readStored('k')).toBeNull();
    spy.mockRestore();
  });

  test('swallows a denied write', () => {
    const spy = jest.spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => { throw new Error('denied'); });
    expect(() => writeStored('k', 'v')).not.toThrow();
    spy.mockRestore();
  });
});
