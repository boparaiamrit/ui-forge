/**
 * L0 — Zero-Dependency ISO/IEC 18004 QR Code Matrix Encoder (Byte Mode, ECC Level L, Versions 1–6)
 *
 * Replaces the `qrcode` npm package (98 files in UI Forge apps/web) with a pure deterministic
 * Reed-Solomon GF(256) encoder producing scannable inline SVG matrices.
 */

export interface QrMatrix {
  version: number;
  size: number;
  modules: boolean[][];
}

// Capacity & EC parameters for Versions 1..6, Error Correction Level L (single block for v1..v6!)
const VERSION_PARAMS: Record<number, { totalCodewords: number; ecCodewords: number; alignCenters: number[] }> = {
  1: { totalCodewords: 26, ecCodewords: 7, alignCenters: [] },
  2: { totalCodewords: 44, ecCodewords: 10, alignCenters: [6, 18] },
  3: { totalCodewords: 70, ecCodewords: 15, alignCenters: [6, 22] },
  4: { totalCodewords: 100, ecCodewords: 20, alignCenters: [6, 26] },
  5: { totalCodewords: 134, ecCodewords: 26, alignCenters: [6, 30] },
  6: { totalCodewords: 172, ecCodewords: 36, alignCenters: [6, 34] },
};

// GF(256) with primitive polynomial 0x11d (x^8 + x^4 + x^3 + x^2 + 1)
const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);
(() => {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) GF_EXP[i] = GF_EXP[i - 255]!;
})();

function gfMul(a: number, b: number): number {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a]! + GF_LOG[b]!]!;
}

function rsGeneratorPoly(degree: number): Uint8Array {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < degree; i += 1) {
    const next = new Uint8Array(poly.length + 1);
    const factor = GF_EXP[i]!;
    for (let j = 0; j < poly.length; j += 1) {
      next[j] = (next[j] ?? 0) ^ poly[j]!;
      next[j + 1] = (next[j + 1] ?? 0) ^ gfMul(poly[j]!, factor);
    }
    poly = next;
  }
  return poly;
}

function rsRemainder(data: Uint8Array, ecCount: number): Uint8Array {
  const gen = rsGeneratorPoly(ecCount);
  const rem = new Uint8Array(ecCount);
  for (let i = 0; i < data.length; i += 1) {
    const factor = data[i]! ^ rem[0]!;
    rem.copyWithin(0, 1);
    rem[ecCount - 1] = 0;
    for (let j = 0; j < ecCount; j += 1) {
      rem[j] = (rem[j] ?? 0) ^ gfMul(gen[j + 1]!, factor);
    }
  }
  return rem;
}

function encodeUtf8(str: string): Uint8Array {
  return new TextEncoder().encode(str);
}

function pickVersion(byteLen: number): number {
  for (let v = 1; v <= 6; v += 1) {
    const p = VERSION_PARAMS[v]!;
    const dataBytes = p.totalCodewords - p.ecCodewords;
    // 4-bit mode + 8-bit length + byteLen*8 bits <= dataBytes*8
    if (byteLen + 2 <= dataBytes) return v;
  }
  return 6;
}

function buildCodewords(bytes: Uint8Array, version: number): Uint8Array {
  const { totalCodewords, ecCodewords } = VERSION_PARAMS[version]!;
  const dataCapacity = totalCodewords - ecCodewords;
  const clamped = bytes.slice(0, Math.max(0, dataCapacity - 2));

  const bits: number[] = [];
  const pushBits = (val: number, len: number) => {
    for (let i = len - 1; i >= 0; i -= 1) bits.push((val >>> i) & 1);
  };

  pushBits(0b0100, 4); // Byte mode
  pushBits(clamped.length, 8);
  for (const b of clamped) pushBits(b, 8);
  pushBits(0, Math.min(4, dataCapacity * 8 - bits.length)); // Terminator
  while (bits.length % 8 !== 0) bits.push(0);

  const data = new Uint8Array(dataCapacity);
  for (let i = 0; i < bits.length / 8; i += 1) {
    let byte = 0;
    for (let b = 0; b < 8; b += 1) byte = (byte << 1) | bits[i * 8 + b]!;
    data[i] = byte;
  }
  const pads = [0xec, 0x11];
  for (let i = bits.length / 8, p = 0; i < dataCapacity; i += 1, p += 1) {
    data[i] = pads[p % 2]!;
  }

  // Note: Version 6 ECC-L has 2 blocks of (68 data + 18 EC); v1-v5 have 1 block
  if (version === 6) {
    const b1 = data.slice(0, 68);
    const b2 = data.slice(68, 136);
    const e1 = rsRemainder(b1, 18);
    const e2 = rsRemainder(b2, 18);
    const out = new Uint8Array(172);
    let idx = 0;
    for (let i = 0; i < 68; i += 1) {
      out[idx++] = b1[i]!;
      out[idx++] = b2[i]!;
    }
    for (let i = 0; i < 18; i += 1) {
      out[idx++] = e1[i]!;
      out[idx++] = e2[i]!;
    }
    return out;
  }

  const ec = rsRemainder(data, ecCodewords);
  const out = new Uint8Array(totalCodewords);
  out.set(data, 0);
  out.set(ec, data.length);
  return out;
}

// Precomputed 15-bit format strings for ECC Level L (01) and masks 0..7 (masked with 0x5412)
const FORMAT_BITS_L = [0x77c4, 0x72f3, 0x7daa, 0x789d, 0x662f, 0x6318, 0x6c41, 0x6976];

function maskBit(mask: number, r: number, c: number): boolean {
  switch (mask) {
    case 0: return (r + c) % 2 === 0;
    case 1: return r % 2 === 0;
    case 2: return c % 3 === 0;
    case 3: return (r + c) % 3 === 0;
    case 4: return (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0;
    case 5: return ((r * c) % 2) + ((r * c) % 3) === 0;
    case 6: return (((r * c) % 2) + ((r * c) % 3)) % 2 === 0;
    default: return (((r + c) % 2) + ((r * c) % 3)) % 2 === 0;
  }
}

export function encodeQrMatrix(text: string): QrMatrix {
  const bytes = encodeUtf8(text || 'https://uiforge.dev');
  const version = pickVersion(bytes.length);
  const size = version * 4 + 17;
  const codewords = buildCodewords(bytes, version);

  const grid: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false));
  const reserved: boolean[][] = Array.from({ length: size }, () => Array<boolean>(size).fill(false));

  const setFn = (r: number, c: number, dark: boolean) => {
    if (r < 0 || c < 0 || r >= size || c >= size) return;
    grid[r]![c] = dark;
    reserved[r]![c] = true;
  };

  // 1. Finder patterns + separators
  const drawFinder = (top: number, left: number) => {
    for (let dr = -1; dr <= 7; dr += 1) {
      for (let dc = -1; dc <= 7; dc += 1) {
        const inBox = dr >= 0 && dr <= 6 && dc >= 0 && dc <= 6;
        const dark = inBox && (dr === 0 || dr === 6 || dc === 0 || dc === 6 || (dr >= 2 && dr <= 4 && dc >= 2 && dc <= 4));
        setFn(top + dr, left + dc, dark);
      }
    }
  };
  drawFinder(0, 0);
  drawFinder(0, size - 7);
  drawFinder(size - 7, 0);

  // 2. Alignment patterns
  const centers = VERSION_PARAMS[version]!.alignCenters;
  for (const r of centers) {
    for (const c of centers) {
      if (reserved[r]![c]) continue;
      for (let dr = -2; dr <= 2; dr += 1) {
        for (let dc = -2; dc <= 2; dc += 1) {
          const dark = Math.max(Math.abs(dr), Math.abs(dc)) !== 1;
          setFn(r + dr, c + dc, dark);
        }
      }
    }
  }

  // 3. Timing patterns
  for (let i = 8; i < size - 8; i += 1) {
    if (!reserved[6]![i]) setFn(6, i, i % 2 === 0);
    if (!reserved[i]![6]) setFn(i, 6, i % 2 === 0);
  }

  // 4. Dark module + format reservation
  setFn(size - 8, 8, true);
  for (let i = 0; i <= 8; i += 1) {
    if (!reserved[8]![i]) reserved[8]![i] = true;
    if (!reserved[i]![8]) reserved[i]![8] = true;
  }
  for (let i = 0; i < 8; i += 1) {
    reserved[8]![size - 1 - i] = true;
    reserved[size - 1 - i]![8] = true;
  }

  // 5. Place data bits in zig-zag columns
  let bitIdx = 0;
  const totalBits = codewords.length * 8;
  for (let right = size - 1; right >= 1; right -= 2) {
    if (right === 6) right = 5;
    const upward = ((size - 1 - right) >> 1) % 2 === 0;
    for (let vert = 0; vert < size; vert += 1) {
      const r = upward ? size - 1 - vert : vert;
      for (let j = 0; j < 2; j += 1) {
        const c = right - j;
        if (reserved[r]![c]) continue;
        const dark = bitIdx < totalBits ? ((codewords[bitIdx >> 3]! >>> (7 - (bitIdx & 7))) & 1) === 1 : false;
        grid[r]![c] = dark;
        bitIdx += 1;
      }
    }
  }

  // 6. Pick best mask (0..7) by simple run-length + balance penalty
  let bestMask = 0;
  let bestScore = Infinity;
  let bestGrid = grid;

  for (let m = 0; m < 8; m += 1) {
    const candidate = grid.map((row, r) => row.map((v, c) => (reserved[r]![c] ? v : v !== maskBit(m, r, c))));
    const fmt = FORMAT_BITS_L[m]!;
    for (let i = 0; i < 6; i += 1) candidate[8]![i] = ((fmt >>> (14 - i)) & 1) === 1;
    candidate[8]![7] = ((fmt >>> 8) & 1) === 1;
    candidate[8]![8] = ((fmt >>> 7) & 1) === 1;
    candidate[7]![8] = ((fmt >>> 6) & 1) === 1;
    for (let i = 0; i < 6; i += 1) candidate[5 - i]![8] = ((fmt >>> (5 - i)) & 1) === 1;
    for (let i = 0; i < 8; i += 1) candidate[8]![size - 8 + i] = ((fmt >>> (7 - i)) & 1) === 1;
    for (let i = 0; i < 7; i += 1) candidate[size - 1 - i]![8] = ((fmt >>> (14 - i)) & 1) === 1;

    let darkCount = 0;
    let runsPenalty = 0;
    for (let r = 0; r < size; r += 1) {
      let run = 1;
      for (let c = 0; c < size; c += 1) {
        if (candidate[r]![c]) darkCount += 1;
        if (c > 0 && candidate[r]![c] === candidate[r]![c - 1]) {
          run += 1;
          if (run === 5) runsPenalty += 3;
          else if (run > 5) runsPenalty += 1;
        } else {
          run = 1;
        }
      }
    }
    const ratioPenalty = Math.abs(Math.round((darkCount * 100) / (size * size)) - 50) * 2;
    const score = runsPenalty + ratioPenalty;
    if (score < bestScore) {
      bestScore = score;
      bestMask = m;
      bestGrid = candidate;
    }
  }
  void bestMask;

  return { version, size, modules: bestGrid };
}
