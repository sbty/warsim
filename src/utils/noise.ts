/**
 * シンプルな 2D Value Noise（外部ライブラリなし）
 *
 * - 格子点にランダム値を割り当て、双線形補間で滑らかにする
 * - マップ生成に使う程度の品質で十分
 */
export class ValueNoise2D {
  private readonly _perm: Float32Array;
  private readonly _size: number;

  constructor(seed: number, size = 256) {
    this._size = size;
    this._perm = new Float32Array(size);

    // LCG で乱数列を生成して格子点に割り当て
    let s = seed | 0;
    for (let i = 0; i < size; i++) {
      s = (Math.imul(s, 1664525) + 1013904223) | 0;
      this._perm[i] = (s >>> 0) / 0xffffffff; // 0〜1
    }
  }

  /** 座標 (x, y) でのノイズ値（0〜1）を返す */
  sample(x: number, y: number): number {
    const size = this._size;
    const xi = Math.floor(x) & (size - 1);
    const yi = Math.floor(y) & (size - 1);
    const xf = x - Math.floor(x);
    const yf = y - Math.floor(y);

    const v00 = this._perm[(xi + yi * 57) & (size - 1)] ?? 0;
    const v10 = this._perm[(xi + 1 + yi * 57) & (size - 1)] ?? 0;
    const v01 = this._perm[(xi + (yi + 1) * 57) & (size - 1)] ?? 0;
    const v11 = this._perm[(xi + 1 + (yi + 1) * 57) & (size - 1)] ?? 0;

    // スムーステップで補間
    const ux = xf * xf * (3 - 2 * xf);
    const uy = yf * yf * (3 - 2 * yf);

    return v00 * (1 - ux) * (1 - uy) + v10 * ux * (1 - uy) + v01 * (1 - ux) * uy + v11 * ux * uy;
  }

  /** オクターブ合成（より自然な地形向け） */
  octave(x: number, y: number, octaves: number, persistence: number): number {
    let value = 0;
    let amplitude = 1;
    let frequency = 1;
    let max = 0;

    for (let i = 0; i < octaves; i++) {
      value += this.sample(x * frequency, y * frequency) * amplitude;
      max += amplitude;
      amplitude *= persistence;
      frequency *= 2;
    }

    return value / max;
  }
}
