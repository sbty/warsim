/**
 * 全 Component の基底クラス。
 * Component は純粋なデータのみを持つ。ロジックは System が担う。
 */
export abstract class Component {
  /** Component の種別を識別するための静的キー（サブクラスで上書き） */
  static readonly componentType: string;
}

/** Component のコンストラクタ型エイリアス */
export type ComponentConstructor<T extends Component = Component> = new (...args: never[]) => T;
