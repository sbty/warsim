import { Component } from "../ecs/Component";

/**
 * 建物のレベルを保持する Component。
 * 最大レベルは CultureComponent.maxBuildingLevel で制限される。
 */
export class LevelComponent extends Component {
  constructor(
    public level: number = 1,
    public maxLevel: number = 5
  ) {
    super();
  }

  get canLevelUp(): boolean {
    return this.level < this.maxLevel;
  }
}
