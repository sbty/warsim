import { Component } from "../ecs/Component";
import { TileType } from "../constants";

/** タイルの地形種別を保持する Component */
export class TileTypeComponent extends Component {
  constructor(public tileType: TileType) {
    super();
  }
}
