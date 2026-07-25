import { corsOptionsFor, resolvePort } from './main';

describe('resolvePort', () => {
  it('uses 3001 when PORT is missing or empty', () => {
    expect(resolvePort(undefined)).toBe(3001);
    expect(resolvePort('')).toBe(3001);
  });

  it.each(['0', '-1', '65536', 'not-a-port', '3001.5'])(
    'rejects invalid PORT value %s',
    (value) => {
      expect(() => resolvePort(value)).toThrow(
        `Invalid PORT value "${value}". Expected an integer between 1 and 65535.`,
      );
    },
  );
});

describe('corsOptionsFor', () => {
  it('enables CORS only for a development origin', () => {
    expect(corsOptionsFor('development', 'http://localhost:3000')).toEqual({
      origin: 'http://localhost:3000',
    });
    expect(corsOptionsFor('production', 'https://quest.example')).toBeUndefined();
    expect(corsOptionsFor('development', '')).toBeUndefined();
    expect(corsOptionsFor('development', undefined)).toBeUndefined();
  });
});
