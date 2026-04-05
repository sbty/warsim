import { System } from "../ecs/System";
import { World } from "../ecs/World";
import { MovementComponent } from "../components/MovementComponent";
import { SoldierGroupComponent } from "../components/SoldierGroupComponent";
import { OwnerComponent } from "../components/OwnerComponent";
import { WallComponent } from "../components/WallComponent";
import { ResourceComponent } from "../components/ResourceComponent";
import { NationComponent } from "../components/NationComponent";
import { BuildingComponent } from "../components/BuildingComponent";
import { PositionComponent } from "../components/PositionComponent";
import { RenderComponent } from "../components/RenderComponent";
import { COMBAT_WALL_DPS, COMBAT_SOLDIER_DPS, SYSTEM_PRIORITY } from "../constants";
import { BuildingType } from "../constants";

export class CombatSystem extends System {
  readonly priority = SYSTEM_PRIORITY.COMBAT;

  update(world: World, delta: number): void {
    // 到達済みグループのみ処理
    const arrivedGroups = world
      .query(MovementComponent, SoldierGroupComponent, OwnerComponent)
      .filter((e) => e.getComponent(MovementComponent).arrived);

    for (const attacker of arrivedGroups) {
      const mv = attacker.getComponent(MovementComponent);
      const sg = attacker.getComponent(SoldierGroupComponent);
      const attackerOwner = attacker.getComponent(OwnerComponent);

      const destination = world.getEntity(mv.destinationEntityId);
      if (!destination) {
        // 目的地が消滅済み → 兵士を国に還元して削除
        this._mergeBackSoldiers(world, sg, attackerOwner.nationId);
        world.destroyEntity(attacker.id);
        continue;
      }

      const destOwner = destination.getComponent(OwnerComponent);

      // 味方が既に制圧済み
      if (destOwner && destOwner.nationId === attackerOwner.nationId) {
        this._mergeBackSoldiers(world, sg, attackerOwner.nationId);
        world.destroyEntity(attacker.id);
        continue;
      }

      const wall = destination.getComponent(WallComponent);

      if (wall && wall.hp > 0) {
        // フェーズ1：城壁を削る
        const damage = COMBAT_WALL_DPS * sg.soldiers * delta;
        wall.hp = Math.max(0, wall.hp - damage);
      } else {
        // フェーズ2：兵士同士の戦闘
        const defenderNationId = destOwner?.nationId ?? -1;
        const defenderResource = this._getNationResource(world, defenderNationId);

        if (defenderResource && defenderResource.soldiers > 0) {
          const attackerLoss = COMBAT_SOLDIER_DPS * defenderResource.soldiers * delta;
          const defenderLoss = COMBAT_SOLDIER_DPS * sg.soldiers * delta;

          sg.soldiers -= attackerLoss;
          defenderResource.soldiers -= defenderLoss;

          if (defenderResource.soldiers < 1) defenderResource.soldiers = 0;

          if (sg.soldiers < 1 && defenderResource.soldiers <= 0) {
            // 両者消滅
            world.destroyEntity(attacker.id);
            continue;
          }
          if (sg.soldiers < 1) {
            world.destroyEntity(attacker.id);
            continue;
          }
        } else {
          // 守備兵ゼロ → 占領
          this._occupy(world, attacker.id, destination, sg, attackerOwner);
          world.destroyEntity(attacker.id);
        }
      }
    }

    // グループ同士の衝突判定
    this._resolveGroupCollisions(world, delta);
  }

  // ─────────────────────────────────────────────────────
  // 占領処理
  // ─────────────────────────────────────────────────────
  private _occupy(
    world: World,
    attackerId: number,
    destination: NonNullable<ReturnType<World["getEntity"]>>,
    sg: SoldierGroupComponent,
    attackerOwner: OwnerComponent
  ): void {
    const buildingComp = destination.tryGetComponent(BuildingComponent);
    const isOutpost = buildingComp?.buildingType === BuildingType.Outpost;
    const isCastle = !buildingComp && destination.getComponent(WallComponent);

    if (isOutpost) {
      // 拠点 → 更地に戻す
      world.destroyEntity(destination.id);
    } else if (isCastle) {
      // 城陥落 → 国滅亡
      const destOwner = destination.getComponent(OwnerComponent);
      if (destOwner) {
        this._destroyNation(world, destOwner.nationId);
      }
    }

    // 残存兵士を攻撃側の国に還元
    this._mergeBackSoldiers(world, sg, attackerOwner.nationId);
  }

  // ─────────────────────────────────────────────────────
  // 国滅亡処理
  // ─────────────────────────────────────────────────────
  private _destroyNation(world: World, loserNationId: number): void {
    // NationComponent の alive を false に
    const nations = world.query(NationComponent);
    for (const n of nations) {
      const nc = n.getComponent(NationComponent);
      if (nc.nationId === loserNationId) {
        nc.alive = false;
        break;
      }
    }

    // 敗者の建物・城を全削除
    const ownedEntities = world.query(OwnerComponent);
    const toDestroy: number[] = [];
    for (const e of ownedEntities) {
      if (e.getComponent(OwnerComponent).nationId === loserNationId) {
        toDestroy.push(e.id);
      }
    }
    for (const id of toDestroy) {
      world.destroyEntity(id);
    }

    // 敗者の兵士グループを全削除
    const soldierGroups = world.query(SoldierGroupComponent, OwnerComponent);
    const groupsToDestroy: number[] = [];
    for (const sg of soldierGroups) {
      if (sg.getComponent(OwnerComponent).nationId === loserNationId) {
        groupsToDestroy.push(sg.id);
      }
    }
    for (const id of groupsToDestroy) {
      world.destroyEntity(id);
    }

    console.log(`[CombatSystem] 国滅亡: nationId=${loserNationId}`);
  }

  // ─────────────────────────────────────────────────────
  // グループ同士の衝突
  // ─────────────────────────────────────────────────────
  private _resolveGroupCollisions(world: World, delta: number): void {
    const groups = world.query(SoldierGroupComponent, OwnerComponent, PositionComponent);
    const toDestroy: number[] = [];

    for (let i = 0; i < groups.length; i++) {
      for (let j = i + 1; j < groups.length; j++) {
        const a = groups[i];
        const b = groups[j];

        if (toDestroy.includes(a.id) || toDestroy.includes(b.id)) continue;

        const aOwner = a.getComponent(OwnerComponent);
        const bOwner = b.getComponent(OwnerComponent);
        if (aOwner.nationId === bOwner.nationId) continue;

        const aPos = a.getComponent(PositionComponent);
        const bPos = b.getComponent(PositionComponent);
        if (aPos.col !== bPos.col || aPos.row !== bPos.row) continue;

        const aSg = a.getComponent(SoldierGroupComponent);
        const bSg = b.getComponent(SoldierGroupComponent);

        const aLoss = COMBAT_SOLDIER_DPS * bSg.soldiers * delta;
        const bLoss = COMBAT_SOLDIER_DPS * aSg.soldiers * delta;

        aSg.soldiers -= aLoss;
        bSg.soldiers -= bLoss;

        if (aSg.soldiers < 1) toDestroy.push(a.id);
        if (bSg.soldiers < 1) toDestroy.push(b.id);
      }
    }

    for (const id of toDestroy) {
      world.destroyEntity(id);
    }
  }

  // ─────────────────────────────────────────────────────
  // ユーティリティ
  // ─────────────────────────────────────────────────────
  private _getNationResource(world: World, nationId: number): ResourceComponent | null {
    const nations = world.query(NationComponent, ResourceComponent);
    for (const n of nations) {
      if (n.getComponent(NationComponent).nationId === nationId) {
        return n.getComponent(ResourceComponent);
      }
    }
    return null;
  }

  private _mergeBackSoldiers(world: World, sg: SoldierGroupComponent, nationId: number): void {
    const res = this._getNationResource(world, nationId);
    if (res) {
      res.soldiers += Math.floor(sg.soldiers);
    }
  }
}
