import { Component } from "../ecs/Component";

/**
 * 城・拠点が持つ建築可能範囲（タイル数）。
 * この範囲内のタイルに一般建物を建てられる。
 */
export class RangeComponent extends Component {
  constructor(public range: number) {
    super();
  }
}
