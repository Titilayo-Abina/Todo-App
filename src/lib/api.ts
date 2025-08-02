import axios from 'axios'; //Delivery guy
import { Task } from '@/types/task';

const API_URL = 'http://localhost:4000/tasks';

// Fetch task
export const getTasks = async (): Promise<Task[]> => {
  const res = await axios.get(API_URL);
  return res.data;
};

//create task

export const createTask = async (task: Omit<Task, 'id'>): Promise<Task> => {
  const res = await axios.post( API_URL, task);
  return res.data;
};

//update a task

export const updateTask = async (task: Task): Promise<Task> => {
  const res = await axios.put(`${API_URL}/${task.id}`, task);
  return res.data;
};

// export const updateTask = async (id: string | number, updatedData: Task) => {
//   await axios.put(`${API_URL}/${id}`, updatedData);
// };


// delete task
export const deleteTask = async (id: number): Promise<void> => {
  await axios.delete(`${API_URL}/${id}`);
};
