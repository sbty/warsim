import { Component } from "../ecs/Component";

export class SoldierGroupComponent extends Component {
  constructor(
    public soldiers: number,
    public isAttacking: boolean = false
  ) {
    super();
  }
}
