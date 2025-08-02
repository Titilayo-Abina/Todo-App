import CreateTaskForm from './board/TaskForm';
import TaskBoard from './board/Board';

export default function Page() {
  return (
    <main className="p-6">
      <CreateTaskForm />
      <TaskBoard />
    </main>
  );
}
