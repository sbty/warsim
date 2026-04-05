import { Component } from "../ecs/Component";

/**
 * NationEntity 専用の識別 Component。
 * 国の名前・色・プレイヤー/AI の区別を保持する。
 */
export class NationComponent extends Component {
  constructor(
    public nationId: number,
    public name: string,
    public color: string,
    public isPlayer: boolean,
    /** 国が生存しているか */
    public alive: boolean = true
  ) {
    super();
  }
}
