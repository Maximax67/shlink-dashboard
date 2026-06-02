import type { Config } from '@react-router/dev/config';

export default {
  basename: process.env.VITE_SHLINK_DASHBOARD_BASE_PATH ?? '/',
  future: {
    v8_middleware: true,
  },
} satisfies Config;
