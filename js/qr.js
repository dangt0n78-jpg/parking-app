// Bộ sinh mã QR chuẩn ISO/IEC 18004 (Mức sửa lỗi M, Phiên bản 1 - 6) thuần JavaScript

const GF_EXP = new Uint8Array(512);
const GF_LOG = new Uint8Array(256);

(function initGalois() {
  let x = 1;
  for (let i = 0; i < 255; i += 1) {
    GF_EXP[i] = x;
    GF_LOG[x] = i;
    x <<= 1;
    if (x & 0x100) x ^= 0x11d;
  }
  for (let i = 255; i < 512; i += 1) {
    GF_EXP[i] = GF_EXP[i - 255];
  }
})();

function gfMul(a, b) {
  if (a === 0 || b === 0) return 0;
  return GF_EXP[GF_LOG[a] + GF_LOG[b]];
}

function polyMul(p, q) {
  const res = new Uint8Array(p.length + q.length - 1);
  for (let i = 0; i < p.length; i += 1) {
    for (let j = 0; j < q.length; j += 1) {
      res[i + j] ^= gfMul(p[i], q[j]);
    }
  }
  return res;
}

function rsGeneratorPoly(ecCount) {
  let poly = new Uint8Array([1]);
  for (let i = 0; i < ecCount; i += 1) {
    poly = polyMul(poly, new Uint8Array([1, GF_EXP[i]]));
  }
  return poly;
}

function rsEncode(data, ecCount) {
  const gen = rsGeneratorPoly(ecCount);
  const res = new Uint8Array(data.length + ecCount);
  res.set(data, 0);
  for (let i = 0; i < data.length; i += 1) {
    const coef = res[i];
    if (coef !== 0) {
      for (let j = 0; j < gen.length; j += 1) {
        res[i + j] ^= gfMul(gen[j], coef);
      }
    }
  }
  return res.slice(data.length);
}

// Cấu hình EC Level M cho Phiên bản 1 đến 6
const VERSION_SPEC_M = [
  null,
  { size: 21, maxBytes: 14, dataCodewords: 16, blocks: 1, dataPerBlock: 16, ecPerBlock: 10, align: [] },
  { size: 25, maxBytes: 26, dataCodewords: 28, blocks: 1, dataPerBlock: 28, ecPerBlock: 16, align: [6, 18] },
  { size: 29, maxBytes: 42, dataCodewords: 44, blocks: 1, dataPerBlock: 44, ecPerBlock: 26, align: [6, 22] },
  { size: 33, maxBytes: 62, dataCodewords: 64, blocks: 2, dataPerBlock: 32, ecPerBlock: 18, align: [6, 26] },
  { size: 37, maxBytes: 84, dataCodewords: 86, blocks: 2, dataPerBlock: 43, ecPerBlock: 24, align: [6, 30] },
  { size: 41, maxBytes: 106, dataCodewords: 108, blocks: 4, dataPerBlock: 27, ecPerBlock: 16, align: [6, 34] }
];

function chooseVersion(byteLen) {
  for (let v = 1; v < VERSION_SPEC_M.length; v += 1) {
    if (byteLen <= VERSION_SPEC_M[v].maxBytes) return v;
  }
  return 6;
}

function encodeBytes(text) {
  const utf8 = new TextEncoder().encode(text);
  const version = chooseVersion(utf8.length);
  const spec = VERSION_SPEC_M[version];
  const bytes = utf8.slice(0, spec.maxBytes);

  const bits = [];
  const pushBits = (val, count) => {
    for (let i = count - 1; i >= 0; i -= 1) {
      bits.push((val >> i) & 1);
    }
  };

  // Chế độ Byte (0100) + Độ dài 8 bit
  pushBits(0b0100, 4);
  pushBits(bytes.length, 8);
  for (const b of bytes) pushBits(b, 8);

  const totalBits = spec.dataCodewords * 8;
  const termLen = Math.min(4, totalBits - bits.length);
  pushBits(0, termLen);
  while (bits.length % 8 !== 0) bits.push(0);

  const codewords = [];
  for (let i = 0; i < bits.length; i += 8) {
    let val = 0;
    for (let j = 0; j < 8; j += 1) val = (val << 1) | bits[i + j];
    codewords.push(val);
  }

  let padToggle = 0;
  while (codewords.length < spec.dataCodewords) {
    codewords.push(padToggle === 0 ? 0xec : 0x11);
    padToggle ^= 1;
  }

  // Chia khối và mã hóa Reed-Solomon
  const dataBlocks = [];
  const ecBlocks = [];
  for (let b = 0; b < spec.blocks; b += 1) {
    const start = b * spec.dataPerBlock;
    const slice = new Uint8Array(codewords.slice(start, start + spec.dataPerBlock));
    dataBlocks.push(slice);
    ecBlocks.push(rsEncode(slice, spec.ecPerBlock));
  }

  const interleaved = [];
  for (let i = 0; i < spec.dataPerBlock; i += 1) {
    for (let b = 0; b < spec.blocks; b += 1) interleaved.push(dataBlocks[b][i]);
  }
  for (let i = 0; i < spec.ecPerBlock; i += 1) {
    for (let b = 0; b < spec.blocks; b += 1) interleaved.push(ecBlocks[b][i]);
  }

  return { version, spec, stream: interleaved };
}

function createEmptyGrid(size) {
  return Array.from({ length: size }, () => new Int8Array(size).fill(-1));
}

function placeFinder(grid, reserved, r0, c0) {
  const size = grid.length;
  for (let r = -1; r <= 7; r += 1) {
    for (let c = -1; c <= 7; c += 1) {
      const rr = r0 + r;
      const cc = c0 + c;
      if (rr < 0 || rr >= size || cc < 0 || cc >= size) continue;
      const isDark =
        r >= 0 && r <= 6 && c >= 0 && c <= 6 &&
        (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
      grid[rr][cc] = isDark ? 1 : 0;
      reserved[rr][cc] = 1;
    }
  }
}

function placeAlignment(grid, reserved, centerR, centerC) {
  for (let r = -2; r <= 2; r += 1) {
    for (let c = -2; c <= 2; c += 1) {
      const rr = centerR + r;
      const cc = centerC + c;
      const isDark = Math.abs(r) === 2 || Math.abs(c) === 2 || (r === 0 && c === 0);
      grid[rr][cc] = isDark ? 1 : 0;
      reserved[rr][cc] = 1;
    }
  }
}

function formatBitsM(maskId) {
  // EC Level M = 00
  const data = (0b00 << 3) | (maskId & 0b111);
  let rem = data << 10;
  const poly = 0x537;
  for (let bit = 14; bit >= 10; bit -= 1) {
    if ((rem >> bit) & 1) rem ^= poly << (bit - 10);
  }
  return ((data << 10) | rem) ^ 0x5412;
}

function applyFormat(grid, reserved, maskId) {
  const size = grid.length;
  const bits = formatBitsM(maskId);

  for (let i = 0; i < 6; i += 1) {
    const bit = (bits >> (14 - i)) & 1;
    grid[8][i] = bit;
    reserved[8][i] = 1;
    grid[size - 1 - i][8] = bit;
    reserved[size - 1 - i][8] = 1;
  }

  const b6 = (bits >> 8) & 1;
  grid[8][7] = b6;
  reserved[8][7] = 1;
  grid[size - 7][8] = b6;
  reserved[size - 7][8] = 1;

  const b7 = (bits >> 7) & 1;
  grid[8][8] = b7;
  reserved[8][8] = 1;
  grid[8][size - 8] = b7;
  reserved[8][size - 8] = 1;

  const b8 = (bits >> 6) & 1;
  grid[7][8] = b8;
  reserved[7][8] = 1;
  grid[8][size - 7] = b8;
  reserved[8][size - 7] = 1;

  for (let i = 0; i < 6; i += 1) {
    const bit = (bits >> (5 - i)) & 1;
    grid[5 - i][8] = bit;
    reserved[5 - i][8] = 1;
    grid[8][size - 6 + i] = bit;
    reserved[8][size - 6 + i] = 1;
  }
}

function maskCondition(maskId, r, c) {
  switch (maskId) {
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

function penaltyScore(grid) {
  const n = grid.length;
  let score = 0;
  for (let r = 0; r < n; r += 1) {
    let run = 1;
    for (let c = 1; c < n; c += 1) {
      if (grid[r][c] === grid[r][c - 1]) {
        run += 1;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
      } else {
        run = 1;
      }
    }
  }
  for (let c = 0; c < n; c += 1) {
    let run = 1;
    for (let r = 1; r < n; r += 1) {
      if (grid[r][c] === grid[r - 1][c]) {
        run += 1;
        if (run === 5) score += 3;
        else if (run > 5) score += 1;
      } else {
        run = 1;
      }
    }
  }
  for (let r = 0; r < n - 1; r += 1) {
    for (let c = 0; c < n - 1; c += 1) {
      const s = grid[r][c] + grid[r][c + 1] + grid[r + 1][c] + grid[r + 1][c + 1];
      if (s === 0 || s === 4) score += 3;
    }
  }
  return score;
}

export function generateQrMatrix(text) {
  const { spec, stream } = encodeBytes(text);
  const size = spec.size;
  const base = createEmptyGrid(size);
  const reserved = createEmptyGrid(size).map((row) => row.fill(0));

  placeFinder(base, reserved, 0, 0);
  placeFinder(base, reserved, 0, size - 7);
  placeFinder(base, reserved, size - 7, 0);

  if (spec.align.length >= 2) {
    for (const r of spec.align) {
      for (const c of spec.align) {
        if ((r === 6 && c === 6) || (r === 6 && c === size - 7) || (r === size - 7 && c === 6)) continue;
        placeAlignment(base, reserved, r, c);
      }
    }
  }

  for (let i = 8; i < size - 8; i += 1) {
    const bit = i % 2 === 0 ? 1 : 0;
    base[6][i] = bit;
    reserved[6][i] = 1;
    base[i][6] = bit;
    reserved[i][6] = 1;
  }

  // Dark module
  base[size - 8][8] = 1;
  reserved[size - 8][8] = 1;

  // Chỗ dành cho thông tin định dạng
  applyFormat(base, reserved, 0);

  // Đặt bit dữ liệu theo đường zíc-zắc từ dưới lên
  const bitStream = [];
  for (const byte of stream) {
    for (let b = 7; b >= 0; b -= 1) bitStream.push((byte >> b) & 1);
  }

  let bitIdx = 0;
  let goingUp = true;
  for (let col = size - 1; col >= 1; col -= 2) {
    if (col === 6) col -= 1;
    for (let step = 0; step < size; step += 1) {
      const r = goingUp ? size - 1 - step : step;
      for (let dc = 0; dc < 2; dc += 1) {
        const c = col - dc;
        if (reserved[r][c] === 0) {
          base[r][c] = bitIdx < bitStream.length ? bitStream[bitIdx] : 0;
          bitIdx += 1;
        }
      }
    }
    goingUp = !goingUp;
  }

  // Chọn mặt nạ có điểm phạt thấp nhất
  let bestGrid = null;
  let bestScore = Infinity;
  for (let mask = 0; mask < 8; mask += 1) {
    const cand = base.map((row) => Int8Array.from(row));
    for (let r = 0; r < size; r += 1) {
      for (let c = 0; c < size; c += 1) {
        if (reserved[r][c] === 0 && maskCondition(mask, r, c)) {
          cand[r][c] ^= 1;
        }
      }
    }
    applyFormat(cand, reserved, mask);
    const sc = penaltyScore(cand);
    if (sc < bestScore) {
      bestScore = sc;
      bestGrid = cand;
    }
  }

  return bestGrid;
}

export function renderQrToCanvas(canvas, text, options = {}) {
  const { sizePx = 196, darkColor = '#111827', lightColor = '#FFFFFF', marginModules = 2 } = options;
  const matrix = generateQrMatrix(text);
  const count = matrix.length;
  const total = count + marginModules * 2;

  const dpr = window.devicePixelRatio || 1;
  canvas.width = sizePx * dpr;
  canvas.height = sizePx * dpr;
  canvas.style.width = `${sizePx}px`;
  canvas.style.height = `${sizePx}px`;

  const ctx = canvas.getContext('2d');
  ctx.fillStyle = lightColor;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const cell = canvas.width / total;
  ctx.fillStyle = darkColor;
  for (let r = 0; r < count; r += 1) {
    for (let c = 0; c < count; c += 1) {
      if (matrix[r][c] === 1) {
        const x = Math.floor((c + marginModules) * cell);
        const y = Math.floor((r + marginModules) * cell);
        const w = Math.ceil((c + marginModules + 1) * cell) - x;
        const h = Math.ceil((r + marginModules + 1) * cell) - y;
        ctx.fillRect(x, y, w, h);
      }
    }
  }
}
