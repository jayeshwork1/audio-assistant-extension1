export * from './audio';
export * from './providers';
export * from './settings';
export * from './transcription';
export * from './response-styles';

export interface User {
  id: string;
  email: string;
}

export interface AuthResponse {
  user: User;
  token: string;
}
