import {defineConfig} from '@playwright/test'
export default defineConfig({testDir:'./tests/browser',workers:1,use:{baseURL:'http://127.0.0.1:4181/excluioumantem/',channel:process.platform==='win32'?'chrome':undefined},webServer:{command:'npm run dev -- --host 127.0.0.1 --port 4181 --strictPort',url:'http://127.0.0.1:4181/excluioumantem/',reuseExistingServer:false,timeout:60000}})


