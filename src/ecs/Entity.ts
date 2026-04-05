import { Component, ComponentConstructor } from "./Component";

let _nextId = 0;

/**
 * Entity は ID と Component の集合体。
 * ロジックを持たず、Component を付け外しするだけ。
 */
export class Entity {
  readonly id: number;
  private readonly _components = new Map<string, Component>();

  constructor() {
    this.id = _nextId++;
  }

  // -------------------------------------------------------
  // Component の追加 / 取得 / 削除 / 有無
  // -------------------------------------------------------

  addComponent<T extends Component>(component: T): this {
    const key = component.constructor.name;
    this._components.set(key, component);
    return this;
  }

  getComponent<T extends Component>(ctor: ComponentConstructor<T>): T {
    const comp = this._components.get(ctor.name);
    if (comp === undefined) {
      throw new Error(`Entity(${this.id}) does not have component: ${ctor.name}`);
    }
    return comp as T;
  }

  tryGetComponent<T extends Component>(ctor: ComponentConstructor<T>): T | undefined {
    return this._components.get(ctor.name) as T | undefined;
  }

  hasComponent<T extends Component>(ctor: ComponentConstructor<T>): boolean {
    return this._components.has(ctor.name);
  }

  removeComponent<T extends Component>(ctor: ComponentConstructor<T>): this {
    this._components.delete(ctor.name);
    return this;
  }
}
