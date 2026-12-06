import path from 'path';
import dotenv from 'dotenv';

dotenv.config({ path: path.resolve(__dirname, '..', '.env'), quiet: true });

const trimSlash = (url: string) => url.replace(/\/+$/, '');

export const env = {
  /** URL of the web UI under test. */
  baseURL: trimSlash(process.env.BASE_URL || 'http://localhost:5173'),
  /** URL of the backend API. Same as BASE_URL for apps served from one origin. */
  apiURL: trimSlash(process.env.API_URL || 'http://localhost:8082'),
  webServerCommand: process.env.WEB_SERVER_COMMAND || '',
};
