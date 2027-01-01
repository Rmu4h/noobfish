/** 48-bit FNV-style hash of a position: pieces, side to move, castling and en passant, without move counters. */
export function bookHash(fen) {
  const key = fen.split(" ").slice(0, 4).join(" ");
  let a = 0x811c9dc5;
  let b = 0x9e3779b9;
  for (let i = 0; i < key.length; i++) {
    const c = key.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193);
    b = Math.imul(b ^ c, 0x85ebca6b);
    b ^= b >>> 15;
  }
  a = Math.imul(a ^ (a >>> 16), 0xc2b2ae35);
  b = Math.imul(b ^ (b >>> 13), 0x27d4eb2f);
  return (a >>> 0) * 0x10000 + ((b ^ (b >>> 16)) & 0xffff);
}
