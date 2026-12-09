import api from './api';
import type { UserT } from '../types';

export type NewUser = {
  username: string;
  password: string;
  nome: string;
  setor: UserT['setor'];
  email?: string;
  departamento?: string;
  cargo?: string;
};

export const getUsers = async (params: { nome: string }) => {
  const response = await api.get<UserT[]>('/users', { params });
  return response.data;
};

/** Só administradores criam contas */
export const createUser = async (data: NewUser) => {
  const response = await api.post<UserT>('/auth/register', data);
  return response.data;
};

export const updateUser = async (id: string, data: Partial<UserT>) => {
  const response = await api.put<UserT>(`/users/${id}`, data);
  return response.data;
};

export const deleteUser = async (id: string) => {
  const response = await api.delete(`/users/${id}`);
  return response.data;
};
