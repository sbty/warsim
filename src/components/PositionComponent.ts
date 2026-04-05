import { Component } from "../ecs/Component";

/** タイルグリッド上の座標を保持する Component */
export class PositionComponent extends Component {
  constructor(
    public col: number, // タイル列インデックス
    public row: number // タイル行インデックス
  ) {
    super();
  }
}
