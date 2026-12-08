/** 4-character room codes without look-alike characters (no 0/O, 1/I/L). */
export const CODE_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export const isRoomCode = (code: string): boolean => new RegExp(`^[${CODE_ALPHABET}]{4}$`).test(code);

export function newRoomCode(rand: () => number = Math.random): string {
  let code = '';
  for (let i = 0; i < 4; i += 1) code += CODE_ALPHABET[Math.floor(rand() * CODE_ALPHABET.length)];
  return code;
}

/** Channel names on Ably for a room. */
export const stateChannel = (code: string) => `game:${code}`;
export const inputChannel = (code: string) => `game:${code}:input`;
