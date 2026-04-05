import { Component } from "../ecs/Component";

/**
 * TileEntity に付与する Component。
 * そのタイルを支配している国の情報を保持する。
 *
 * - ownerIds が空配列   → 誰も支配していない（ニュートラル）
 * - ownerIds.length === 1 → 1カ国が支配
 * - ownerIds.length >= 2  → 複数国が重複（ニュートラル表示）
 */
export class TerritoryComponent extends Component {
  constructor(
    /** このタイルの建築可能範囲に含まれる国の ID 一覧 */
    public ownerIds: number[] = []
  ) {
    super();
  }

  /** 単独支配しているか */
  get isSoleClaimed(): boolean {
    return this.ownerIds.length === 1;
  }

  /** 支配国 ID（単独支配のときのみ意味を持つ） */
  get soleOwnerId(): number {
    return this.ownerIds[0] ?? -1;
  }

  /** 重複支配（ニュートラル）か */
  get isContested(): boolean {
    return this.ownerIds.length >= 2;
  }

  /** リセット */
  clear(): void {
    this.ownerIds = [];
  }

  addOwner(nationId: number): void {
    if (!this.ownerIds.includes(nationId)) {
      this.ownerIds.push(nationId);
    }
  }
}
