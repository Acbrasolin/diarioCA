import axios, { AxiosError } from 'axios';
import { ApiError } from '../types';
import { getAuthToken } from './storage';

const DEFAULT_TIMEOUT_MS = 15000;

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '') ||
  'http://10.0.2.2:8000/api';

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: DEFAULT_TIMEOUT_MS,
  headers: {
    Accept: 'application/json',
    'Content-Type': 'application/json',
  },
});

api.interceptors.request.use(async (config) => {
  const token = await getAuthToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error: AxiosError<{ message?: string; errors?: Record<string, string[]> }>) => {
    const status = error.response?.status;

    if (status === 401 && unauthorizedHandler) {
      unauthorizedHandler();
    }

    let message = 'Não foi possível concluir a requisição. Tente novamente.';
    if (error.code === 'ECONNABORTED') {
      message = 'Tempo de resposta esgotado. Verifique sua conexão.';
    } else if (!error.response) {
      message = 'Sem conexão com o servidor. Verifique a URL da API e sua rede.';
    } else if (error.response.data?.message) {
      message = error.response.data.message;
    }

    const normalized: ApiError = {
      message,
      status,
      fieldErrors: error.response?.data?.errors,
    };

    return Promise.reject(normalized);
  },
);
