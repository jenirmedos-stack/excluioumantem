import { defineConfig, loadEnv } from 'vite'
import { localRoom } from './dev/local.mjs'
export default defineConfig(({mode}) => ({
  base: '/excluioumantem/',
  plugins: loadEnv(mode, '.', 'VITE_').VITE_SUPABASE_URL ? [] : [localRoom()]
}))
