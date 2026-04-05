import { Component } from "../ecs/Component";

/**
 * 国の文化レベルを管理する Component。
 * NationEntity に付与する。
 *
 * 文化レベル = 将軍数 + 内政官数
 * 施設最大レベルは CultureSystem が文化レベルから計算する。
 */
export class CultureComponent extends Component {
  constructor(
    public generals: number = 1, // 将軍数
    public officials: number = 1, // 内政官数
    public cultureLevel: number = 2, // 文化レベル（初期=将軍+内政官=2）
    public maxBuildingLevel: number = 2 // 施設最大レベル
  ) {
    super();
  }
}
