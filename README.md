# 拍攝天氣

給拍攝工作用的台灣天氣 App：直接回答「哪一區、幾點到幾點會下雨、把握多高」。

手機開啟 <https://minkaishiu-netizen.github.io/shoot-weather/>，選「加入主畫面」。

- `core.js`：降雨判斷與問句解析（純邏輯）
- `app.js`：抓資料與畫面
- `places.js`：縣市與行政區座標
- 測試：`node --test`

資料來源：[Open-Meteo](https://open-meteo.com/)（CC BY 4.0，免費版限非商業用途），可選用中央氣象署開放資料。
