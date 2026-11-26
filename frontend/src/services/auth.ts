import api from './api';

export type Setor = 'ADMIN' | 'GESTAO';

export type UserData = {
  id: string;
  username: string;
  nome: string;
  setor: Setor;
};

type LoginResponse = {
  user: UserData;
};

export type LoginCredentials = {
  username: string;
  password: string;
};

export const authService = {
  login: async (credentials: LoginCredentials): Promise<LoginResponse> => {
    const { data } = await api.post<LoginResponse>('/auth/login', credentials);
    return data;
  },

  logout: async (): Promise<void> => {
    await api.post('/auth/logout');
  },

  demoStatus: async (): Promise<boolean> => {
    const { data } = await api.get<{ enabled: boolean }>('/auth/demo');
    return data.enabled;
  },

  demoLogin: async (setor: Setor): Promise<LoginResponse> => {
    const { data } = await api.post<LoginResponse>('/auth/demo', { setor });
    return data;
  },
};
