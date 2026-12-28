/* Браузер и адрес для тестов. CHROME=путь к своему Chrome, URL0=адрес уже запущенной игры */
import fs from 'fs'; import os from 'os'; import path from 'path';
import { chromium, webkit } from 'playwright';
const known = ['/usr/bin/google-chrome', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'];
/* свой Chrome, если есть, иначе браузер из `npx playwright install chromium` */
const executablePath = process.env.CHROME || known.find(f => fs.existsSync(f));
export const launch = () => process.env.WEBKIT ? webkit.launch() : chromium.launch(executablePath ? { executablePath } : {});
export const URL0 = process.env.URL0 || 'http://127.0.0.1:8123/';
export const OUT = process.env.OUT || path.join(os.tmpdir(), 'linkup'); fs.mkdirSync(OUT, { recursive: true });
