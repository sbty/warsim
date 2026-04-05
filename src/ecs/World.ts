import { Entity } from "./Entity";
import { Component, ComponentConstructor } from "./Component";
import { System } from "./System";

/**
 * World は ECS のコアコンテナ。
 * Entity の生成/破棄・System の登録と実行順管理を担う。
 */
export class World {
  private readonly _entities = new Map<number, Entity>();
  private readonly _systems: System[] = [];

  // -------------------------------------------------------
  // Entity 管理
  // -------------------------------------------------------

  createEntity(): Entity {
    const entity = new Entity();
    this._entities.set(entity.id, entity);
    return entity;
  }

  destroyEntity(entityOrId: Entity | number): void {
    const id = typeof entityOrId === "number" ? entityOrId : entityOrId.id;
    this._entities.delete(id);
  }

  getEntity(id: number): Entity | undefined {
    return this._entities.get(id);
  }

  /**
   * 指定した Component を全て持つ Entity を返す。
   * 毎フレーム呼ばれる可能性があるため、将来的にキャッシュ最適化可能な設計にしておく。
   */
  // オーバーロードシグネチャ（引数の数だけ定義）
  query(): Entity[];
  query<A extends Component>(a: ComponentConstructor<A>): Entity[];
  query<A extends Component, B extends Component>(
    a: ComponentConstructor<A>,
    b: ComponentConstructor<B>
  ): Entity[];
  query<A extends Component, B extends Component, C extends Component>(
    a: ComponentConstructor<A>,
    b: ComponentConstructor<B>,
    c: ComponentConstructor<C>
  ): Entity[];
  query<A extends Component, B extends Component, C extends Component, D extends Component>(
    a: ComponentConstructor<A>,
    b: ComponentConstructor<B>,
    c: ComponentConstructor<C>,
    d: ComponentConstructor<D>
  ): Entity[];
  query<
    A extends Component,
    B extends Component,
    C extends Component,
    D extends Component,
    E extends Component,
  >(
    a: ComponentConstructor<A>,
    b: ComponentConstructor<B>,
    c: ComponentConstructor<C>,
    d: ComponentConstructor<D>,
    e: ComponentConstructor<E>
  ): Entity[];
  query<T extends Component>(...ctors: ComponentConstructor<T>[]): Entity[] {
    const result: Entity[] = [];
    for (const entity of this._entities.values()) {
      if (ctors.every((c) => entity.hasComponent(c))) {
        result.push(entity);
      }
    }
    return result;
  }

  get entities(): IterableIterator<Entity> {
    return this._entities.values();
  }

  get entityCount(): number {
    return this._entities.size;
  }

  // -------------------------------------------------------
  // System 管理
  // -------------------------------------------------------

  addSystem(system: System): this {
    this._systems.push(system);
    // priority 昇順で実行されるようにソート
    this._systems.sort((a, b) => a.priority - b.priority);
    system.init(this);
    return this;
  }

  /**
   * 全 System の update を呼び出す。
   * @param delta 前フレームからの経過秒数
   * @param paused 一時停止中かどうか（GameStateSystem だけが true でも動く）
   */
  update(delta: number, paused = false): void {
    for (const system of this._systems) {
      // GameStateSystem（priority=0）は一時停止中でも動かす
      if (paused && system.priority > 0) continue;
      system.update(this, delta);
    }
  }
}
