'use client';

import React, { useState } from 'react';
import {
  DndContext,
  closestCorners,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
  useDraggable,
  useDroppable,
} from '@dnd-kit/core';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Task, TaskStatus } from '@/types/task';
import { getTasks, updateTask, deleteTask } from '@/lib/api';
import TaskModal from './TaskModal';

const statuses: TaskStatus[] = [
  'create',
  'todo',
  'in-progress',
  'in-review',
  'done',
];

const statusColors: Record<TaskStatus, string> = {
  create: 'bg-gray-200 text-gray-800',
  todo: 'bg-blue-100 text-blue-800',
  'in-progress': 'bg-yellow-100 text-yellow-800',
  'in-review': 'bg-purple-100 text-purple-800',
  done: 'bg-green-100 text-green-800',
};

export default function TaskBoard() {
  const queryClient = useQueryClient();
  const { data: tasks = [], isLoading } = useQuery<Task[]>({
    queryKey: ['tasks'],
    queryFn: getTasks,
  });

  const updateMutation = useMutation({
    mutationFn: (task: Task) => updateTask(task),
    onMutate: async (newTask) => {
      await queryClient.cancelQueries({ queryKey: ['tasks'] });
      const previous = queryClient.getQueryData<Task[]>(['tasks']);
      queryClient.setQueryData<Task[]>(['tasks'], (old = []) =>
        old.map((t) =>
          t.id === newTask.id ? { ...t, status: newTask.status } : t
        )
      );
      return { previous };
    },
    onError: (_err, _task, context: any) => {
      if (context?.previous)
        queryClient.setQueryData(['tasks'], context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteTask(id),
    onMutate: async (id) => {
      await queryClient.cancelQueries({ queryKey: ['tasks'] });
      const previous = queryClient.getQueryData<Task[]>(['tasks']);
      queryClient.setQueryData<Task[]>(['tasks'], (old = []) =>
        old.filter((t) => t.id !== id)
      );
      return { previous };
    },
    onError: (_err, _id, context: any) => {
      if (context?.previous)
        queryClient.setQueryData(['tasks'], context.previous);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['tasks'] }),
  });

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } })
  );
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);

  if (isLoading) return <div className="p-6">Loading...</div>;

  const grouped: Record<TaskStatus, Task[]> = {
    create: [],
    todo: [],
    'in-progress': [],
    'in-review': [],
    done: [],
  };
  tasks.forEach((t) => {
    if (grouped[t.status]) grouped[t.status].push(t);
  });

  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    if (!over) return;

    const taskId = active.id.toString();
    const targetStatus = over.id.toString() as TaskStatus;
    // const taskId = Number(active.id); // Convert active.id to a number
    // const targetStatus = over.id as TaskStatus; // over.id is a string and represents the column (status)

    // Guard: only accept known statuses
    if (!statuses.includes(targetStatus)) {
      console.warn('Dropped on unknown status:', targetStatus);
      return;
    }

    // const task = tasks.find((t) => t.id.toString() === taskId);
    const task = tasks.find((t) => t.id === taskId);

    if (!task) {
      console.warn('Dragged task not found in list:', taskId);
      return;
    }

    if (task.status === targetStatus) {
      // nothing to do
      return;
    }

    updateMutation.mutate({ ...task, status: targetStatus });
    console.log(
      `Moving task ${task.id} from ${task.status} to ${targetStatus}`
    );
  };

  return (
    <>
      <div className="flex gap-4 overflow-x-auto py-4 no-scrollbar">
        <DndContext
          sensors={sensors}
          collisionDetection={closestCorners}
          onDragEnd={handleDragEnd}
        >
          {statuses.map((status) => (
            <DroppableColumn
              key={status}
              status={status}
              tasks={grouped[status]}
              onDelete={(id) => deleteMutation.mutate(id)}
              onSelect={(task) => setSelectedTask(task)}
              updateMutation={updateMutation}
            />
          ))}
        </DndContext>
      </div>
      <TaskModal task={selectedTask} onClose={() => setSelectedTask(null)} />
    </>
  );
}

type ColumnProps = {
  status: TaskStatus;
  tasks: Task[];
  onDelete: (id: number) => void;
  onSelect: (task: Task) => void;
  updateMutation: any;
};

function DroppableColumn({
  status,
  tasks,
  onDelete,
  onSelect,
  updateMutation,
}: ColumnProps) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <div
      ref={setNodeRef}
      id={status}
      className={`min-w-[280px] flex-shrink-0 rounded p-4 transition-all border ${
        isOver ? 'bg-blue-50 border-blue-300' : 'bg-gray-100 border-transparent'
      }`}
    >
      <h2 className="font-bold mb-2 flex justify-between items-center">
        <span className="capitalize">{status.replace('-', ' ')}</span>
        <span className="text-xs bg-white px-2 py-1 rounded-full shadow">
          {tasks.length}
        </span>
      </h2>
      <div className="space-y-3">
        {tasks.map((task) => (
          <DraggableCard
            key={task.id}
            task={task}
            onDelete={() => onDelete(task.id)}
            onClick={() => onSelect(task)}
            updateMutation={updateMutation}
          />
        ))}
        {status === 'create' && (
          <div className="text-xs italic text-gray-600 mt-2">
            New tasks appear here
          </div>
        )}
      </div>
    </div>
  );
}

type CardProps = {
  task: Task;
  onDelete: () => void;
  onClick: () => void;
  updateMutation: any;
};

function DraggableCard({ task, onDelete, onClick, updateMutation }: CardProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } =
    useDraggable({
      id: task.id.toString(),
    });

  const style: React.CSSProperties = {
    transform: transform
      ? `translate3d(${transform.x}px, ${transform.y}px, 0)`
      : undefined,
    transition: isDragging ? 'none' : 'transform 200ms ease',
    zIndex: isDragging ? 50 : 1,
  };

  const statuses: TaskStatus[] = [
    'create',
    'todo',
    'in-progress',
    'in-review',
    'done',
  ];

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      style={style}
      onClick={onClick}
      className={`bg-white p-3 rounded shadow relative cursor-grab flex flex-col space-y-1 hover:shadow-lg ${
        isDragging ? 'ring-2 ring-blue-400 scale-105' : ''
      }`}
    >
      <div className="flex justify-between items-start gap-2">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span
              className={`px-2 py-1 rounded-full text-xs ${
                statusColors[task.status]
              }`}
            >
              {task.status.replace('-', ' ')}
            </span>
            <p className="font-semibold truncate">{task.title}</p>
          </div>
          {task.description && (
            <p className="text-xs text-gray-500">{task.description}</p>
          )}
        </div>
        <div className="flex flex-col items-end gap-2">
          <div className="w-6 h-6 bg-gray-300 rounded-full flex items-center justify-center text-[10px]">
            {task.title
              .split(' ')
              .map((w) => w[0])
              .slice(0, 2)
              .join('')
              .toUpperCase()}
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete();
            }}
            className="text-red-500 text-sm"
            aria-label="Delete task"
          >
            ✕
          </button>
        </div>
      </div>

      {/* click-based status navigation if desired */}
      <div className="flex gap-1 mt-2">
        <button
          onClick={(e) => {
            e.stopPropagation();
            const idx = statuses.indexOf(task.status);
            if (idx > 0)
              updateMutation.mutate({ ...task, status: statuses[idx - 1] });
          }}
          className="text-[10px] px-2 py-1 bg-gray-200 rounded"
        >
          ◀
        </button>
        <button
          onClick={(e) => {
            e.stopPropagation();
            const idx = statuses.indexOf(task.status);
            if (idx < statuses.length - 1)
              updateMutation.mutate({ ...task, status: statuses[idx + 1] });
          }}
          className="text-[10px] px-2 py-1 bg-green-200 rounded"
        >
          ▶
        </button>
      </div>

      <div className="mt-1 text-[10px] text-gray-400">
        {new Date(task.createAt).toLocaleDateString()}
      </div>
    </div>
  );
}
