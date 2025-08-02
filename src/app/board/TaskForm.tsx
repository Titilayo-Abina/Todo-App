'use client';

import { useState } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createTask } from '@/lib/api';
import { TaskStatus } from '@/types/task';

export default function CreateTaskForm() {
  const queryClient = useQueryClient();
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [status, setStatus] = useState<TaskStatus>('todo');

  const createMutation = useMutation({
    mutationFn: (newTask: Omit<any, 'id'>) => createTask(newTask),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['tasks'] });
      setTitle('');
      setDescription('');
      setStatus('todo');
    },
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    createMutation.mutate({
      title: title.trim(),
      description: description.trim(),
      status, // could be 'create' if you want it in create column initially
      createAt: new Date().toISOString(),
    });
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="bg-white p-4 rounded shadow flex flex-wrap gap-3 max-w-full"
    >
      <input
        placeholder="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        className="border p-2 rounded flex-1 min-w-[160px]"
        required
      />
      <input
        placeholder="Description"
        value={description}
        onChange={(e) => setDescription(e.target.value)}
        className="border p-2 rounded flex-1 min-w-[160px]"
      />
      <select
        value={status}
        onChange={(e) => setStatus(e.target.value as TaskStatus)}
        className="border p-2 rounded"
      >
        <option value="create">Create</option>
        <option value="todo">To Do</option>
        <option value="in-progress">In Progress</option>
        <option value="in-review">In Review</option>
        <option value="done">Done</option>
      </select>
      <button
        type="submit"
        disabled={createMutation.isLoading}
        className="bg-blue-600 text-white px-4 py-2 rounded whitespace-nowrap"
      >
        {createMutation.isLoading ? 'Creating...' : 'Create Task'}
      </button>
    </form>
  );
}
