import { Component } from "../ecs/Component";

/**
 * 国が保有するリソースを保持する Component。
 * NationEntity に付与する。
 */
export class ResourceComponent extends Component {
  constructor(
    public gold: number, // 軍資金
    public food: number, // 食料
    public population: number, // 人口
    public soldiers: number // 城の兵士数
  ) {
    super();
  }
}
