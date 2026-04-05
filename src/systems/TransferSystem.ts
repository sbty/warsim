import { System } from "../ecs/System";
import { World } from "../ecs/World";
import { OwnerComponent } from "../components/OwnerComponent";
import { BuildingComponent } from "../components/BuildingComponent";
import { BuildingType } from "../constants";
import { TargetComponent } from "../components/TargetComponent";
import { PositionComponent } from "../components/PositionComponent";
import { RenderComponent } from "../components/RenderComponent";
import { NationComponent } from "../components/NationComponent";
import { ResourceComponent } from "../components/ResourceComponent";
import { SoldierGroupComponent } from "../components/SoldierGroupComponent";
import { MovementComponent } from "../components/MovementComponent";
import {
  TRANSFER_INTERVAL,
  TRANSFER_RATIO,
  TRANSFER_MIN_SOLDIERS,
  SOLDIER_MOVE_SPEED,
  SYSTEM_PRIORITY,
} from "../constants";

export class TransferSystem extends System {
  readonly priority = SYSTEM_PRIORITY.TRANSFER;

  private _timer = 0;

  update(world: World, delta: number): void {
    this._timer += delta;
    if (this._timer < TRANSFER_INTERVAL) return;
    this._timer = 0;

    const outposts = world.query(
      BuildingComponent,
      OwnerComponent,
      TargetComponent,
      PositionComponent
    );

    for (const base of outposts) {
      const building = base.getComponent(BuildingComponent);
      if (building.buildingType !== BuildingType.Outpost) continue;

      const owner = base.getComponent(OwnerComponent);
      const target = base.getComponent(TargetComponent);

      if (target.targetEntityId === -1) continue;

      const destination = world.getEntity(target.targetEntityId);
      if (!destination) continue;

      // 目的地が既に味方なら派遣しない
      const destOwner = destination.getComponent(OwnerComponent);
      if (destOwner && destOwner.nationId === owner.nationId) continue;

      // 国のリソースから兵士を取得
      const nationRes = this._getNationResource(world, owner.nationId);
      if (!nationRes || nationRes.soldiers < TRANSFER_MIN_SOLDIERS) continue;

      const sendCount = Math.floor(nationRes.soldiers * TRANSFER_RATIO);
      if (sendCount < TRANSFER_MIN_SOLDIERS) continue;

      nationRes.soldiers -= sendCount;

      const srcPos = base.getComponent(PositionComponent);
      const dstPos = destination.getComponent(PositionComponent);
      if (!dstPos) continue;

      this._spawnSoldierGroup(
        world,
        owner.nationId,
        sendCount,
        srcPos.col,
        srcPos.row,
        dstPos.col,
        dstPos.row,
        target.targetEntityId
      );
    }
  }

  private _spawnSoldierGroup(
    world: World,
    nationId: number,
    soldiers: number,
    fromCol: number,
    fromRow: number,
    toCol: number,
    toRow: number,
    destinationEntityId: number
  ): void {
    const color = this._getNationColor(world, nationId);
    const entity = world.createEntity();

    entity.addComponent(new PositionComponent(fromCol, fromRow));
    entity.addComponent(new OwnerComponent(nationId));
    entity.addComponent(new SoldierGroupComponent(soldiers));
    entity.addComponent(
      new MovementComponent(fromCol, fromRow, toCol, toRow, destinationEntityId, SOLDIER_MOVE_SPEED)
    );
    entity.addComponent(new RenderComponent(color, "⚔️"));

    console.log(
      `[TransferSystem] 派遣 nationId=${nationId} soldiers=${soldiers} (${fromCol},${fromRow})→(${toCol},${toRow})`
    );
  }

  private _getNationResource(world: World, nationId: number): ResourceComponent | null {
    const nations = world.query(NationComponent, ResourceComponent);
    for (const n of nations) {
      if (n.getComponent(NationComponent).nationId === nationId) {
        return n.getComponent(ResourceComponent);
      }
    }
    return null;
  }

  private _getNationColor(world: World, nationId: number): string {
    const nations = world.query(NationComponent);
    for (const n of nations) {
      const nc = n.getComponent(NationComponent);
      if (nc.nationId === nationId) return nc.color;
    }
    return "#ffffff";
  }
}
