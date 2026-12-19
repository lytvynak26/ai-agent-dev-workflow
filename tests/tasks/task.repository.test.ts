import { describe, expect, it } from 'vitest';
import { TaskNotFoundError, TaskStore } from '../../src/tasks/task.repository.js';

describe('TaskRepository — tenant isolation', () => {
  it('never returns another organization task, even by id', () => {
    const store = new TaskStore();
    const a = store.forOrganization('org-a');
    const b = store.forOrganization('org-b');
    const task = a.insert('Replace the filter');

    expect(b.findById(task.id)).toBeUndefined();
    expect(b.list()).toEqual([]);
    expect(a.list()).toHaveLength(1);
  });

  it('refuses to update another organization task', () => {
    const store = new TaskStore();
    const task = store.forOrganization('org-a').insert('Check the pump');

    expect(() => store.forOrganization('org-b').update(task.id, { title: 'hijacked' })).toThrow(
      TaskNotFoundError,
    );
    expect(store.forOrganization('org-a').findById(task.id)?.title).toBe('Check the pump');
  });

  it('requires an organization', () => {
    expect(() => new TaskStore().forOrganization('')).toThrow();
  });

  it('hides soft-deleted tasks from active reads', () => {
    const repo = new TaskStore().forOrganization('org-a');
    const task = repo.insert('Old task');
    repo.update(task.id, { deletedAt: new Date() });

    expect(repo.findById(task.id)).toBeUndefined();
    expect(repo.list()).toEqual([]);
  });

  it('returns copies, so a caller cannot mutate the store', () => {
    const repo = new TaskStore().forOrganization('org-a');
    const task = repo.insert('Original');
    task.title = 'mutated';

    expect(repo.findById(task.id)?.title).toBe('Original');
  });

  it('restores a soft-deleted task', () => {
    const repo = new TaskStore().forOrganization('org-a');
    const task = repo.insert('Deleted by mistake');
    repo.update(task.id, { deletedAt: new Date() });

    const restored = repo.restore(task.id);

    expect(restored.deletedAt).toBeNull();
    expect(repo.findById(task.id)?.title).toBe('Deleted by mistake');
  });

  it('never restores another organization task', () => {
    const store = new TaskStore();
    const a = store.forOrganization('org-a');
    const task = a.insert('Private');
    a.update(task.id, { deletedAt: new Date() });

    expect(() => store.forOrganization('org-b').restore(task.id)).toThrow(TaskNotFoundError);
    expect(a.findById(task.id)).toBeUndefined();
  });

  it('refuses to restore a task that is not deleted', () => {
    const repo = new TaskStore().forOrganization('org-a');
    const task = repo.insert('Still active');

    expect(() => repo.restore(task.id)).toThrow(TaskNotFoundError);
  });
});
