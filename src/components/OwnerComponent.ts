import { Component } from "../ecs/Component";

/**
 * Entity がどの国に所属しているかを示す Component。
 * 城・建物・兵士グループなど、所属国を持つ全 Entity に付ける。
 */
export class OwnerComponent extends Component {
  constructor(public nationId: number) {
    super();
  }
}
