import { Component } from "../ecs/Component";

/**
 * 拠点専用 Component。
 * この範囲内（タイル数）には別の拠点を建てられない。
 */
export class ExclusionRangeComponent extends Component {
  constructor(public exclusionRange: number) {
    super();
  }
}
