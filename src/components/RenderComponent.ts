import { Component } from "../ecs/Component";

/** 描画に使う情報を保持する Component */
export class RenderComponent extends Component {
  /**
   * @param color      塗りつぶし色（CSS カラー文字列）
   * @param iconText   アイコン代わりのテキスト（絵文字・記号など。空文字でなし）
   * @param visible    描画するかどうか
   */
  constructor(
    public color: string,
    public iconText: string = "",
    public visible: boolean = true
  ) {
    super();
  }
}
