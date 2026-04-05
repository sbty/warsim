import { Component } from "../ecs/Component";
import { BuildingType } from "../constants";

/**
 * BuildingEntity の種別を示す Component。
 * 畑・商店・兵舎・住居・拠点すべてに付与する。
 */
export class BuildingComponent extends Component {
  constructor(public buildingType: BuildingType) {
    super();
  }
}
