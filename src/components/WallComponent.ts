import { Component } from "../ecs/Component";

/**
 * 城・拠点が持つ城壁 HP。
 * 攻撃を受けたとき、兵士数より先に城壁 HP が削られる。
 */
export class WallComponent extends Component {
  constructor(
    public hp: number,
    public maxHp: number
  ) {
    super();
  }

  get ratio(): number {
    return this.maxHp > 0 ? this.hp / this.maxHp : 0;
  }
}
