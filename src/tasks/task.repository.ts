import { randomUUID } from 'node:crypto';
import type { Task } from './task.js';

/**
 * Tenant isolation lives here, in one place: every read and write goes through
 * `forOrganization(id)`. A caller cannot forget an organization filter, because
 * the unscoped store is never exposed.
 */
export class TaskStore {
  readonly #rows = new Map<string, Task>();

  forOrganization(organizationId: string): TaskRepository {
    if (!organizationId) throw new Error('organizationId is required');
    return new TaskRepository(this.#rows, organizationId);
  }
}

export class TaskRepository {
  constructor(
    private readonly rows: Map<string, Task>,
    private readonly organizationId: string,
  ) {}

  insert(title: string, now: Date = new Date()): Task {
    const task: Task = {
      id: randomUUID(),
      organizationId: this.organizationId,
      title,
      status: 'open',
      createdAt: now,
      deletedAt: null,
    };
    this.rows.set(task.id, task);
    return { ...task };
  }

  /** Active tasks of this organization only; soft-deleted rows are hidden. */
  findById(id: string): Task | undefined {
    const row = this.rows.get(id);
    if (!row || row.organizationId !== this.organizationId || row.deletedAt) return undefined;
    return { ...row };
  }

  list(): Task[] {
    return [...this.rows.values()]
      .filter((t) => t.organizationId === this.organizationId && !t.deletedAt)
      .map((t) => ({ ...t }));
  }

  /** Brings a soft-deleted task of this organization back. Anything else is "not found". */
  restore(id: string): Task {
    const row = this.rows.get(id);
    if (!row || row.organizationId !== this.organizationId || !row.deletedAt) throw new TaskNotFoundError(id);
    const next = { ...row, deletedAt: null };
    this.rows.set(id, next);
    return { ...next };
  }

  update(id: string, patch: Partial<Pick<Task, 'title' | 'status' | 'deletedAt'>>): Task {
    const current = this.findById(id);
    if (!current) throw new TaskNotFoundError(id);
    const next = { ...current, ...patch };
    this.rows.set(id, next);
    return { ...next };
  }
}

export class TaskNotFoundError extends Error {
  constructor(id: string) {
    super(`Task ${id} not found`);
  }
}
