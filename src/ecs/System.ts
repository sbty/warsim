import { World } from "./World";

/**
 * 全 System の基底クラス。
 * update() をフレームごとに呼ばれる（一時停止中は呼ばれないものもある）。
 */
export abstract class System {
  /** 更新優先度。数値が小さいほど先に実行される */
  abstract readonly priority: number;

  /**
   * @param world   ECS の中心。Entity/Component へのアクセスに使う
   * @param delta   前フレームからの経過時間（秒）
   */
  abstract update(world: World, delta: number): void;

  /** System 初期化（World への登録時に一度だけ呼ばれる） */
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  init(_world: World): void {
    /* デフォルトは何もしない */
  }
}
