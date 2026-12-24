/**
 * 2026.12.24 상품 썸네일에서 배경을 지우고 옷만 오려낸다 (메인 키워드 매거진용)
 * - 쇼핑 썸네일은 크기·여백·배경색이 제각각이라, 옷 윤곽 기준으로 다시 잘라야 크기가 고르게 보인다
 * - 가장자리에서 시작해 배경색과 비슷한 픽셀만 지우므로 옷 안쪽의 같은 색은 남는다
 */
export interface Cutout {
  src: string;
  aspect: number; // 가로 / 세로
  clean: boolean; // 배경 제거 성공 여부. false면 사진 원본 그대로
  worn: boolean; // 살색이 많아 사람이 입고 찍은 사진으로 보이는지
}

const TOLERANCE = 16;

const loadImage = (thumbnail: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    // 원본 호스트는 CORS를 허용하지 않아 픽셀을 읽을 수 없으므로 같은 출처의 최적화 경로를 거친다
    img.src = `/_next/image?url=${encodeURIComponent(thumbnail)}&w=640&q=75`;
  });

const crop = (
  source: HTMLCanvasElement,
  x: number,
  y: number,
  w: number,
  h: number
) => {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  canvas.getContext('2d')!.drawImage(source, x, y, w, h, 0, 0, w, h);
  return canvas.toDataURL('image/webp', 0.9);
};

const cut = (img: HTMLImageElement): Cutout => {
  const w = img.naturalWidth;
  const h = img.naturalHeight;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(img, 0, 0);
  const original: Cutout = {
    src: crop(canvas, 0, 0, w, h),
    aspect: w / h,
    clean: false,
    worn: false,
  };

  const image = ctx.getImageData(0, 0, w, h);
  const px = image.data;

  // 가장자리 픽셀의 중앙값을 배경색으로 본다
  const edge: number[] = [];
  for (let x = 0; x < w; x += 3) edge.push(x, (h - 1) * w + x);
  for (let y = 0; y < h; y += 3) edge.push(y * w, y * w + w - 1);
  const bg = [0, 1, 2].map(c => {
    const values = edge.map(i => px[i * 4 + c]).sort((a, b) => a - b);
    return values[values.length >> 1];
  });
  const isBg = (i: number) =>
    Math.abs(px[i * 4] - bg[0]) < TOLERANCE &&
    Math.abs(px[i * 4 + 1] - bg[1]) < TOLERANCE &&
    Math.abs(px[i * 4 + 2] - bg[2]) < TOLERANCE;

  // 가장자리의 85% 이상이 같은 색이어야 단색 배경으로 인정
  if (edge.filter(isBg).length / edge.length < 0.85) return original;

  const removed = new Uint8Array(w * h);
  // 시작 픽셀과 이어진 픽셀을 지우고, 새로 지운 픽셀을 돌려준다
  const erase = (stack: number[], test: (i: number) => boolean) => {
    const erased: number[] = [];
    while (stack.length) {
      const i = stack.pop()!;
      const x = i % w;
      const visit = (n: number) => {
        if (!removed[n] && test(n)) {
          removed[n] = 1;
          erased.push(n);
          stack.push(n);
        }
      };
      if (x > 0) visit(i - 1);
      if (x < w - 1) visit(i + 1);
      if (i >= w) visit(i - w);
      if (i < w * (h - 1)) visit(i + w);
    }
    return erased;
  };
  const start = edge.filter(isBg);
  start.forEach(i => (removed[i] = 1));
  erase(start, isBg);

  // 팔과 몸통 사이처럼 옷에 둘러싸여 남은 배경도 지운다. 작은 조각은 흰 로고일 수 있어 남긴다
  const isExactBg = (i: number) =>
    [0, 1, 2].every(c => Math.abs(px[i * 4 + c] - bg[c]) < 4);
  const seen = new Uint8Array(w * h);
  for (let start = 0; start < w * h; start++) {
    if (removed[start] || seen[start] || !isExactBg(start)) continue;
    const island = [start];
    seen[start] = 1;
    for (let k = 0; k < island.length; k++) {
      const i = island[k];
      const x = i % w;
      [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w].forEach(n => {
        if (n < 0 || n >= w * h) return;
        if (removed[n] || seen[n] || !isExactBg(n)) return;
        seen[n] = 1;
        island.push(n);
      });
    }
    if (island.length > w * h * 0.002) island.forEach(i => (removed[i] = 1));
  }

  // 어두운 옷은 배경과 이어진 밝은 회색이 바닥 그림자이므로 지운다.
  // 많이 지워지면 흰 소매 같은 옷의 일부일 수 있어 되돌린다
  const light = (i: number) => (px[i * 4] + px[i * 4 + 1] + px[i * 4 + 2]) / 3;
  const isGray = (i: number) => {
    const rgb = [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]];
    return light(i) > 120 && Math.max(...rgb) - Math.min(...rgb) < 20;
  };
  const erasedPixels: number[] = [];
  const garment: number[] = [];
  removed.forEach((gone, i) => (gone ? erasedPixels : garment).push(i));
  const darkCount = garment.filter(i => light(i) < 90).length;
  if (darkCount > garment.length * 0.6) {
    const shadow = erase(erasedPixels, isGray);
    if (shadow.length > garment.length * 0.25) {
      shadow.forEach(i => (removed[i] = 0));
    }
  }

  let minX = w;
  let maxX = 0;
  let minY = h;
  let maxY = 0;
  let kept = 0;
  let outline = 0;
  let skin = 0;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (removed[i]) {
        px[i * 4 + 3] = 0;
        continue;
      }
      kept++;
      const [r, g, b] = [px[i * 4], px[i * 4 + 1], px[i * 4 + 2]];
      if (r > 110 && r - g > 18 && r - g < 90 && g > b && r - b > 35) skin++;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;
      // 배경과 맞닿은 테두리 1px은 반투명으로 계단 현상 완화
      if (
        (x > 0 && removed[i - 1]) ||
        (x < w - 1 && removed[i + 1]) ||
        (y > 0 && removed[i - w]) ||
        (y < h - 1 && removed[i + w])
      ) {
        px[i * 4 + 3] = 110;
        outline++;
      }
    }
  }

  // 옷까지 지워졌거나(흰 옷·흰 배경) 거의 지워지지 않았으면 원본 사용
  const boxW = maxX - minX + 1;
  const boxH = maxY - minY + 1;
  const fill = kept / (boxW * boxH);
  if (kept / (w * h) < 0.12 || fill < 0.35 || fill > 0.97) return original;
  // 흰 옷이 배경과 함께 파먹히면 윤곽이 너덜해진다 (실측: 정상 3.4~6.7, 파먹힘 10 이상)
  if (outline / Math.sqrt(kept) > 7) return original;

  ctx.putImageData(image, 0, 0);
  return {
    src: crop(canvas, minX, minY, boxW, boxH),
    aspect: boxW / boxH,
    clean: true,
    worn: skin / kept > 0.06,
  };
};

/** 옷만 깔끔하게 오려지는 첫 사진 → 사람이 입은 사진 → 원본 순으로 고른다 */
export const loadCutout = async (
  thumbnails: string[]
): Promise<(Cutout & { index: number }) | null> => {
  let worn: (Cutout & { index: number }) | null = null;
  let original: (Cutout & { index: number }) | null = null;

  for (const [index, thumbnail] of thumbnails.entries()) {
    try {
      const result = { ...cut(await loadImage(thumbnail)), index };
      // 가로로 긴 윤곽은 신발·가방일 때가 많아 뒤로 미룬다
      const usable = result.clean && result.aspect < 1.2;
      if (usable && !result.worn) return result;
      if (usable) worn ??= result;
      else original ??= result;
    } catch {
      // 만료된 썸네일은 건너뛰고 다음 후보로
    }
  }

  return worn ?? original;
};
