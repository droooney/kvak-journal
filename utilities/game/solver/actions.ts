import colors from 'colors/safe';
import { BiomeType } from 'types/animalGame';
import { Solver, SolverArea, SolverAreaBiomesPool, SolverUnfinishedObject } from 'utilities/game/solver/Solver';

export abstract class SolverAction {
  protected constructor(protected solver: Solver) {}

  abstract execute(): boolean;
  abstract revert(): void;
  abstract stringify(): string;

  formatActionName(name: string): string {
    return colors.blue(colors.bold(name));
  }
}

export class RemoveBiomeFromAreaAction extends SolverAction {
  constructor(
    solver: Solver,
    public area: SolverArea,
    public biome: BiomeType,
  ) {
    super(solver);
  }

  execute(): boolean {
    if (!this.area.biomesPool.has(this.biome)) {
      return false;
    }

    this.area.biomesPool.delete(this.biome);

    return true;
  }

  revert(): void {
    this.area.biomesPool.add(this.biome);
  }

  stringify(): string {
    return `${this.formatActionName('RemoveBiomeFromArea')}: ${this.solver.stringifyArea(this.area)} x ${this.biome}`;
  }
}

export class SetAreaBiomeAction extends SolverAction {
  readonly prevBiomesPool: SolverAreaBiomesPool;

  constructor(
    solver: Solver,
    public area: SolverArea,
    public biome: BiomeType,
  ) {
    super(solver);

    this.prevBiomesPool = area.biomesPool;
  }

  execute(): boolean {
    if (this.area.type) {
      return false;
    }

    this.area.type = this.biome;
    this.area.biomesPool = new Set([this.biome]);

    return true;
  }

  revert(): void {
    this.area.type = null;
    this.area.biomesPool = this.prevBiomesPool;
  }

  stringify(): string {
    return `${this.formatActionName('SetAreaBiome')}: ${this.solver.stringifyArea(this.area)} => ${this.biome}`;
  }
}

export class MergeAreasAction extends SolverAction {
  newArea: SolverArea | null = null;

  constructor(
    solver: Solver,
    public oldAreas: SolverArea[],
  ) {
    super(solver);
  }

  execute(): boolean {
    if (new Set(this.oldAreas).size < this.oldAreas.length || this.oldAreas.length === 1) {
      return false;
    }

    if (!this.newArea) {
      this.newArea = {
        type: null,
        cells: new Set(),
        biomesPool: new Set(this.solver.grid.biomesPool),
        objects: [],
        isInterconnected: false,
        isFinished: false,
        edgeCellsCount: 0,
        neighborAreas: new Set(),
        mergeableNeighborAreas: new Set(),
        mergeableAreas: new Set(),
      };

      let isImpossible = false;

      for (const oldArea of this.oldAreas) {
        if (
          oldArea.isFinished ||
          this.oldAreas.some(
            (area2) =>
              oldArea !== area2 &&
              ((oldArea.neighborAreas.has(area2) && !oldArea.mergeableNeighborAreas.has(area2)) ||
                !oldArea.mergeableAreas.has(area2)),
          )
        ) {
          isImpossible = true;
        }

        for (const biome of this.newArea.biomesPool) {
          if (!oldArea.biomesPool.has(biome)) {
            this.newArea.biomesPool.delete(biome);
          }
        }

        for (const cell of oldArea.cells) {
          this.newArea.cells.add(cell);

          if (cell.object) {
            this.newArea.objects.push(cell.object);
          }
        }

        for (const neighborArea of oldArea.neighborAreas) {
          if (!this.oldAreas.includes(neighborArea)) {
            this.newArea.neighborAreas.add(neighborArea);
          }
        }

        for (const mergeableArea of this.newArea.mergeableAreas) {
          if (!oldArea.mergeableAreas.has(mergeableArea)) {
            this.newArea.mergeableAreas.delete(mergeableArea);
          }
        }
      }

      for (const area of this.solver.areas) {
        if (!this.oldAreas.includes(area) && this.oldAreas.every((oldArea) => oldArea.mergeableAreas.has(area))) {
          this.newArea.mergeableAreas.add(area);
        }
      }

      for (const neighborArea of this.newArea.neighborAreas) {
        if (this.newArea.mergeableAreas.has(neighborArea)) {
          this.newArea.mergeableNeighborAreas.add(neighborArea);
        }
      }

      if (isImpossible) {
        this.newArea.biomesPool.clear();
      }

      this.newArea.type =
        this.newArea.biomesPool.size === 1 ? (this.newArea.biomesPool.values().next().value ?? null) : null;
    }

    for (const oldArea of this.oldAreas) {
      this.solver.areas.delete(oldArea);

      for (const cell of oldArea.cells) {
        cell.area = this.newArea;
      }

      for (const neighborArea of oldArea.neighborAreas) {
        if (!this.oldAreas.includes(neighborArea)) {
          neighborArea.neighborAreas.delete(oldArea);
        }
      }

      for (const neighborArea of oldArea.mergeableNeighborAreas) {
        if (!this.oldAreas.includes(neighborArea)) {
          neighborArea.mergeableNeighborAreas.delete(oldArea);
        }
      }

      for (const mergeableArea of oldArea.mergeableAreas) {
        if (!this.oldAreas.includes(mergeableArea)) {
          mergeableArea.mergeableAreas.delete(oldArea);
        }
      }
    }

    for (const neighborArea of this.newArea.neighborAreas) {
      neighborArea.neighborAreas.add(this.newArea);
    }

    for (const neighborArea of this.newArea.mergeableNeighborAreas) {
      neighborArea.mergeableNeighborAreas.add(this.newArea);
    }

    for (const mergeableArea of this.newArea.mergeableAreas) {
      mergeableArea.mergeableAreas.add(this.newArea);
    }

    this.solver.areas.add(this.newArea);

    this.newArea.isInterconnected = this.solver.isAreaInterconnected(this.newArea);
    this.newArea.edgeCellsCount = this.solver.getAreaEdgeCellsCount(this.newArea);

    // if (!this.newArea.isInterconnected && !this.solver.canAreaBeInterconnected(this.newArea)) {
    //   this.newArea.biomesPool.clear();
    // }

    return true;
  }

  revert(): void {
    if (!this.newArea) {
      return;
    }

    this.solver.areas.delete(this.newArea);

    for (const oldArea of this.oldAreas) {
      this.solver.areas.add(oldArea);

      for (const cell of oldArea.cells) {
        cell.area = oldArea;
      }

      for (const neighborArea of oldArea.neighborAreas) {
        neighborArea.neighborAreas.add(oldArea);
      }

      for (const neighborArea of oldArea.mergeableNeighborAreas) {
        neighborArea.mergeableNeighborAreas.add(oldArea);
      }

      for (const mergeableArea of oldArea.mergeableAreas) {
        mergeableArea.mergeableAreas.add(oldArea);
      }
    }

    for (const neighborArea of this.newArea.neighborAreas) {
      neighborArea.neighborAreas.delete(this.newArea);
    }

    for (const neighborArea of this.newArea.mergeableNeighborAreas) {
      neighborArea.mergeableNeighborAreas.delete(this.newArea);
    }

    for (const mergeableArea of this.newArea.mergeableAreas) {
      mergeableArea.mergeableAreas.delete(this.newArea);
    }
  }

  stringify(): string {
    return `${this.formatActionName('MergeAreas')}: ${this.oldAreas.map((area) => this.solver.stringifyArea(area)).join(' + ')} => ${this.newArea ? this.solver.stringifyArea(this.newArea) : '?'}`;
  }
}

export class SplitAreasAction extends SolverAction {
  constructor(
    solver: Solver,
    public area1: SolverArea,
    public area2: SolverArea,
  ) {
    super(solver);
  }

  execute(): boolean {
    if (!this.area1.mergeableAreas.has(this.area2) || !this.area2.mergeableAreas.has(this.area1)) {
      return false;
    }

    this.area1.mergeableNeighborAreas.delete(this.area2);
    this.area2.mergeableNeighborAreas.delete(this.area1);
    this.area1.mergeableAreas.delete(this.area2);
    this.area2.mergeableAreas.delete(this.area1);

    return true;
  }

  revert(): void {
    this.area1.mergeableAreas.add(this.area2);
    this.area2.mergeableAreas.add(this.area1);

    if (this.area1.neighborAreas.has(this.area2)) {
      this.area1.mergeableNeighborAreas.add(this.area2);
      this.area2.mergeableNeighborAreas.add(this.area1);
    }
  }

  stringify(): string {
    return `${this.formatActionName('SplitAreas')}: ${this.solver.stringifyArea(this.area1)} x ${this.solver.stringifyArea(this.area2)}`;
  }
}

export class FinishAreaAction extends SolverAction {
  readonly prevMergeableAreas: Set<SolverArea>;
  readonly prevMergeableNeighborAreas: Set<SolverArea>;

  constructor(
    solver: Solver,
    public area: SolverArea,
  ) {
    super(solver);

    this.prevMergeableAreas = new Set(area.mergeableAreas);
    this.prevMergeableNeighborAreas = new Set(area.mergeableNeighborAreas);
  }

  execute(): boolean {
    if (this.area.isFinished) {
      return false;
    }

    this.area.isFinished = true;

    for (const mergeableArea of this.area.mergeableAreas) {
      this.area.mergeableAreas.delete(mergeableArea);
      mergeableArea.mergeableAreas.delete(this.area);
    }

    for (const mergeableNeighborArea of this.area.mergeableNeighborAreas) {
      this.area.mergeableNeighborAreas.delete(mergeableNeighborArea);
      mergeableNeighborArea.mergeableNeighborAreas.delete(this.area);
    }

    return true;
  }

  revert(): void {
    this.area.isFinished = false;

    for (const mergeableArea of this.prevMergeableAreas) {
      this.area.mergeableAreas.add(mergeableArea);
      mergeableArea.mergeableAreas.add(this.area);
    }

    for (const mergeableNeighborArea of this.prevMergeableNeighborAreas) {
      this.area.mergeableNeighborAreas.add(mergeableNeighborArea);
      mergeableNeighborArea.mergeableNeighborAreas.add(this.area);
    }
  }

  stringify(): string {
    return `${this.formatActionName('FinishArea')}: ${this.solver.stringifyArea(this.area)}`;
  }
}

export class FinishObjectAction extends SolverAction {
  constructor(
    solver: Solver,
    public object: SolverUnfinishedObject,
  ) {
    super(solver);
  }

  execute(): boolean {
    if (!this.solver.allUnfinishedObjects.has(this.object)) {
      return false;
    }

    this.solver.allUnfinishedObjects.delete(this.object);

    return true;
  }

  revert(): void {
    this.solver.allUnfinishedObjects.add(this.object);
  }

  stringify(): string {
    return `${this.formatActionName('FinishObject')}: ${this.object.object}@${this.object.cell.coordinate}`;
  }
}
