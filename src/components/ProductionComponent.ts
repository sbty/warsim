import { Component } from "../ecs/Component";

/** 生産物の種別 */
export type ProductionKind =
  | "gold" // 軍資金
  | "food" // 食料
  | "soldiers" // 兵士
  | "population" // 人口
  | "none"; // 拠点（生産なし）

/**
 * 建物の生産情報を保持する Component。
 * ProductionSystem が参照して定期的にリソースを生産する。
 */
export class ProductionComponent extends Component {
  /**
   * @param kind      生産物の種別
   * @param amount    1回あたりの生産量（レベルで変動）
   * @param interval  生産間隔（秒）
   * @param timer     内部タイマー（経過秒）
   */
  constructor(
    public kind: ProductionKind,
    public amount: number,
    public interval: number,
    public timer: number = 0
  ) {
    super();
  }
}
