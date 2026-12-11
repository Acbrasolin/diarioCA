import { AxiosError, create } from 'axios';
import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { ApiError } from '../types';
import { getAuthToken } from './storage';

const DEFAULT_TIMEOUT_MS = 15000;

function resolveApiBaseUrl(): string {
  const configured = process.env.EXPO_PUBLIC_API_URL?.replace(/\/+$/, '');
  if (configured) {
    return configured;
  }

  // Em desenvolvimento, usa o mesmo host do servidor do Expo
  // (localhost no navegador, IP da máquina no Expo Go/celular,
  // 10.0.2.2 no emulador Android).
  const devHost = Constants.expoConfig?.hostUri?.split(':')[0];
  if (devHost) {
    return `http://${devHost}:8000/api`;
  }

  return Platform.OS === 'android'
    ? 'http://10.0.2.2:8000/api'
    : 'http://localhost:8000/api';
}

export const API_BASE_URL = resolveApiBaseUrl();

type UnauthorizedHandler = () => void;
let unauthorizedHandler: UnauthorizedHandler | null = null;

export function setUnauthorizedHandler(handler: UnauthorizedHandler | null): void {
  unauthorizedHandler = handler;
}

export const api = create({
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
