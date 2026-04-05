import { Component } from "../ecs/Component";

export class MovementComponent extends Component {
  /** タイル座標（小数可：補間用） */
  currentCol: number;
  currentRow: number;

  constructor(
    public fromCol: number,
    public fromRow: number,
    public targetCol: number,
    public targetRow: number,
    public destinationEntityId: number,
    public speed: number = 2.0,
    public arrived: boolean = false
  ) {
    super();
    this.currentCol = fromCol;
    this.currentRow = fromRow;
  }
}
