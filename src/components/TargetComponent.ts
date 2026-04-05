import { Component } from "../ecs/Component";

/**
 * 建物・拠点が生産物を送る／攻撃する先の Entity ID を保持する Component。
 *
 * - 畑/商店/兵舎/住居 → 自国の城 or 自国の拠点
 * - 拠点             → 敵の城 or 敵の拠点
 */
export class TargetComponent extends Component {
  constructor(public targetEntityId: number) {
    super();
  }
}
