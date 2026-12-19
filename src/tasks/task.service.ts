import { canTransition, type Task, type TaskStatus } from './task.js';
import type { TaskRepository } from './task.repository.js';

export class InvalidTransitionError extends Error {
  constructor(from: TaskStatus, to: TaskStatus) {
    super(`Cannot move a task from "${from}" to "${to}"`);
  }
}

export class TaskService {
  constructor(private readonly repo: TaskRepository) {}

  create(title: string): Task {
    const clean = title.trim();
    if (clean.length === 0) throw new Error('Title must not be empty');
    if (clean.length > 200) throw new Error('Title must be at most 200 characters');
    return this.repo.insert(clean);
  }

  changeStatus(id: string, to: TaskStatus): Task {
    const task = this.repo.update(id, {});
    if (!canTransition(task.status, to)) throw new InvalidTransitionError(task.status, to);
    return this.repo.update(id, { status: to });
  }

  /** Soft delete: the row stays, active reads stop seeing it. */
  remove(id: string, now: Date = new Date()): void {
    this.repo.update(id, { deletedAt: now });
  }

  /** Undo of `remove`: the task returns with the status it had. */
  restore(id: string): Task {
    return this.repo.restore(id);
  }
}
