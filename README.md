# NYC Pigeon Plush Quest — 醜萌絨毛鴿・紐約大冒險

可愛醜萌（Jellycat × Snoboll 絨毛娃娃風格）的紐約鴿子地鐵大冒險！支援 **Intel Mac**、**Apple Silicon Mac** 與 **Windows 網頁瀏覽器**，內建 **雙人同機合作 (2P Co-op)**、**10 座紐約開放探索街區**、**6 把玩法完全不同的武器**與 **3 欄位存檔系統**。

## 遊戲特色
- **全角色醜萌絨毛風格**：呆萌大小眼、半睜眼皮、毛茸茸雜毛與垂墜燈芯絨腳、手持巨型武器的揮舞／投擲／噴火實時動作。
- **10 座紐約地鐵站點**：
  1. `A` 披薩街（Bleecker St.）— 🍕 披薩貼紙
  2. `B` 中央公園（Central Park）— 🥨 捲餅貼紙
  3. `J` 唐人街（Chinatown）— 🥟 小籠包貼紙
  4. `6` 大都會博物館（The Met）— 🏛️ 博物館貼紙
  5. `F` 布魯克林大橋（Brooklyn Bridge）— 🌉 布魯克林貼紙
  6. `N` 時代廣場（Times Square）— 🚕 小黃貼紙
  7. `L` 蘇活甜點街（SoHo Bakery）— 🧁 杯子蛋糕貼紙
  8. `7` 中央車站（Grand Central）— 🕰️ 金鐘貼紙
  9. `D` 帝國大廈（Empire State）— 🏙️ 雲端貼紙
  10. `1` 自由碼頭（Battery Park）— 🔑 **New York City Key**（最終大獎）
- **雙人同機合作**：1P (`WASD` + `Space` + `Shift` + `F`) 與 2P (`方向鍵` + `Enter` + `右Shift` + `L`)，支援 `V` 擊掌共享血量、`C` 合體大絕、倒地黃金圈救援與雙人協力踏板。
- **跨平台遊玩（Mac & Windows 網頁版）**：純 HTML5 + TypeScript + Three.js WebGL 製作，無需安裝任何外掛，在 Windows Chrome / Edge / Firefox 或 macOS Chrome / Safari 皆可直接暢玩；也支援 `.json` 存檔匯出匯入，Mac 與 Windows 進度可互通！

## 本機啟動方式
```bash
npm install
npm run dev
```
打開瀏覽器前往 `http://127.0.0.1:5173/` 即可遊玩。

## 打包網頁版（供 Windows / 朋友免安裝遊玩）
```bash
npm run build
```
編譯完成的靜態網頁位於 `dist/` 資料夾，可直接部署到 Vercel、Netlify 或 GitHub Pages，在任何 Windows / Mac 電腦打開網址就能直接玩！
