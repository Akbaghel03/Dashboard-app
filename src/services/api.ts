import { User, Comment } from '../types';

const BASE_URL = 'https://jsonplaceholder.typicode.com';

export const apiService = {
  async fetchUsers(): Promise<User[]> {
    const response = await fetch(`${BASE_URL}/users`);
    if (!response.ok) throw new Error('Failed to fetch users');
    return response.json();
  },

  async fetchComments(): Promise<Comment[]> {
    const response = await fetch(`${BASE_URL}/comments`);
    if (!response.ok) throw new Error('Failed to fetch comments');
    return response.json();
  },
};