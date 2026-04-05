import { System } from "../ecs/System";
import { World } from "../ecs/World";
import { MovementComponent } from "../components/MovementComponent";
import { PositionComponent } from "../components/PositionComponent";
import { SoldierGroupComponent } from "../components/SoldierGroupComponent";
import { SOLDIER_ATTRITION_RATE, ARRIVAL_THRESHOLD, SYSTEM_PRIORITY } from "../constants";

export class MovementSystem extends System {
  readonly priority = SYSTEM_PRIORITY.MOVEMENT;

  update(world: World, delta: number): void {
    const groups = world.query(MovementComponent, PositionComponent, SoldierGroupComponent);

    for (const entity of groups) {
      const mv = entity.getComponent(MovementComponent);
      const pos = entity.getComponent(PositionComponent);
      const sg = entity.getComponent(SoldierGroupComponent);

      if (mv.arrived) continue;

      // ── 移動 ──────────────────────────────────────────
      const dcol = mv.targetCol - mv.currentCol;
      const drow = mv.targetRow - mv.currentRow;
      const dist = Math.sqrt(dcol * dcol + drow * drow);

      if (dist <= ARRIVAL_THRESHOLD) {
        mv.currentCol = mv.targetCol;
        mv.currentRow = mv.targetRow;
        pos.col = Math.round(mv.targetCol);
        pos.row = Math.round(mv.targetRow);
        mv.arrived = true;
      } else {
        const step = mv.speed * delta;
        const ratio = Math.min(step / dist, 1.0);
        mv.currentCol += dcol * ratio;
        mv.currentRow += drow * ratio;
        pos.col = Math.round(mv.currentCol);
        pos.row = Math.round(mv.currentRow);
      }

      // ── 移動中の消耗 ──────────────────────────────────
      if (!mv.arrived) {
        sg.soldiers -= SOLDIER_ATTRITION_RATE * delta;
        if (sg.soldiers < 1) {
          world.destroyEntity(entity.id);
        }
      }
    }
  }
}
