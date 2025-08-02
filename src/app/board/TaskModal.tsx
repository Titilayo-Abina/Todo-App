'use client';

import { Dialog } from '@headlessui/react';
import { Task, TaskStatus } from '@/types/task';
import { useEffect, useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateTask } from '@/lib/api';

type Props = {
  task: Task | null;
  onClose: () => void;
};

const statuses: TaskStatus[] = ['create', 'todo', 'in-progress', 'in-review', 'done'];

export default function TaskModal({ task, onClose }: Props) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('todo');
  const queryClient = useQueryClient();

  const mutation = useMutation({
    mutationFn: (updated: Task) => updateTask(updated),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      onClose();
    },
    onError: (err) => {
      console.error('Update task failed', err);
    },
  });

  useEffect(() => {
    if (task) {
      setTitle(task.title);
      setDescription(task.description || '');
      setStatus(task.status);
    }
  }, [task]);

  if (!task) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // avoid unnecessary mutation if nothing changed
    if (
      title === task.title &&
      description === (task.description || '') &&
      status === task.status
    ) {
      onClose();
      return;
    }

    mutation.mutate({
      ...task,
      title: title.trim(),
      description: description.trim(),
      status,
    });
  };

  return (
    <Dialog open={!!task} onClose={onClose} className="fixed inset-0 flex items-center justify-center z-50">
      <div className="fixed inset-0 bg-black/30" aria-hidden="true" />
      <Dialog.Panel className="bg-white rounded-lg p-6 shadow-lg w-full max-w-md relative">
        <Dialog.Title className="text-xl font-bold mb-4">Edit Task</Dialog.Title>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className="w-full border p-2 rounded"
              required
              disabled={mutation.isLoading}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full border p-2 rounded"
              disabled={mutation.isLoading}
            />
          </div>
          <div>
            <label className="block text-sm font-medium mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
              className="w-full border p-2 rounded"
              disabled={mutation.isLoading}
            >
              {statuses.map((s) => (
                <option key={s} value={s}>
                  {s.replace('-', ' ')}
                </option>
              ))}
            </select>
          </div>

          {mutation.isError && (
            <div className="text-sm text-red-600">
              Failed to save changes. Check console/network for details.
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 border rounded"
              disabled={mutation.isLoading}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-4 py-2 bg-blue-600 text-white rounded flex items-center gap-2"
              disabled={mutation.isLoading}
            >
              {mutation.isLoading ? 'Saving...' : 'Save'}
            </button>
          </div>
        </form>
      </Dialog.Panel>
    </Dialog>
  );
}
