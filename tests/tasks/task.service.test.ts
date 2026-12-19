import { describe, expect, it } from 'vitest';
import { TaskStore } from '../../src/tasks/task.repository.js';
import { InvalidTransitionError, TaskService } from '../../src/tasks/task.service.js';

const service = () => new TaskService(new TaskStore().forOrganization('org-a'));

describe('TaskService', () => {
  it('creates an open task with a trimmed title', () => {
    const task = service().create('  Inspect the boiler  ');
    expect(task.title).toBe('Inspect the boiler');
    expect(task.status).toBe('open');
  });

  it('rejects an empty or too long title', () => {
    expect(() => service().create('   ')).toThrow();
    expect(() => service().create('x'.repeat(201))).toThrow();
  });

  it('follows the allowed transitions', () => {
    const s = service();
    const task = s.create('Fix the door');
    expect(s.changeStatus(task.id, 'in_progress').status).toBe('in_progress');
    expect(s.changeStatus(task.id, 'done').status).toBe('done');
  });

  it('refuses a transition out of a final state', () => {
    const s = service();
    const task = s.create('Fix the door');
    s.changeStatus(task.id, 'cancelled');
    expect(() => s.changeStatus(task.id, 'open')).toThrow(InvalidTransitionError);
  });

  it('soft-deletes a task', () => {
    const repo = new TaskStore().forOrganization('org-a');
    const s = new TaskService(repo);
    const task = s.create('Temporary');
    s.remove(task.id);
    expect(repo.list()).toEqual([]);
  });

  it('restores a removed task with its status', () => {
    const repo = new TaskStore().forOrganization('org-a');
    const s = new TaskService(repo);
    const task = s.create('Temporary');
    s.changeStatus(task.id, 'in_progress');
    s.remove(task.id);

    const restored = s.restore(task.id);

    expect(restored.status).toBe('in_progress');
    expect(repo.list()).toHaveLength(1);
  });
});
