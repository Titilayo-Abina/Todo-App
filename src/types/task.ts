export type TaskStatus =  'create' |'todo' | 'in-progress' |  'in-review' |'done';


export interface Task {
    id: string;
    title: string;
    description?: string;
    status: TaskStatus;
    createAt: string;
}