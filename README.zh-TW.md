# Transfer Intent Gate｜Knolo 審查包 v0.2.0

**同樣通過 OTP，不代表同樣能放行。** 這是三筆獨立的合成轉帳案例，不連銀行、不接觸真實 OTP 或金流。獨立確認是測試資料中假設可信的輸入；本程式不負責取得或驗證真人確認。

| 案例 | 收款人 | 申請金額 | 獨立確認 | 判定 |
|---|---|---|---|---|
| SIM-01 | SIM-PAYEE-A | TWD 12,500.00 | 同收款人、TWD 12,500.00 | 放行 |
| SIM-02 | SIM-PAYEE-A | TWD 12,500.00 | 無（null） | 暫停：缺確認 |
| SIM-03 | SIM-PAYEE-A | TWD 12,500.00 | 同收款人、TWD 12,000.00 | 暫停：金額不符 |

金額在 JSON 以最小幣別單位（百分之一 TWD）整數儲存。每筆完整輸入、比較結果和政策來源都在 `evidence/decisions.json`。

## 直接核對這份附件

Node.js 22+；交付實測 Node.js 24.24.0。在解壓後的專案目錄執行：

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm test
npm run verify
```

最後一個指令使用附件既有的 pack 與三張收據，逐筆呼叫官方 CLI 的 `receipt verify` 和 `receipt cite`，也重核三筆判定與輸入資料。只需要單獨核對 SIM-03，可以執行：

```sh
npx --no-install knolo receipt verify evidence/SIM-03.receipt.json --pack evidence/transfer-policy.v5
npx --no-install knolo receipt cite evidence/SIM-03.receipt.json --pack evidence/transfer-policy.v5
```

## 從來源重建並重跑

```sh
npm run demo -- rerun
npm run verify -- rerun
```

請使用尚未存在的輸出目錄（例如 `rerun`）；程式不會覆寫原始交付證據。第一次 npm 安裝需網路，其餘在本機執行，不需帳號、模型或 Knolo Hub。套件版本以 lockfile 固定。收據識別碼可能在新一輪不同，應以同一輪的輸出互相比對。

## SIM-03 證據鏈

1. `evidence/SIM-03.search.json`：實際 MCP 請求、命中段落、收據 ID、映像狀態。
2. `evidence/SIM-03.receipt.json`：同一筆查詢，由 Knolo CLI 匯出。
3. `evidence/SIM-03.verify.json`：同收據對附件 pack 的完整 CLI stdout，`ok: true`、`integrity: record-and-replay`。
4. `evidence/SIM-03.cite.json`：完整 CLI stdout，`version: knolo-verified-answer-v1`。
5. `evidence/decisions.json`：比對收款人、金額、幣別後，轉帳結果為暫停。

三筆都用同一個評審問題 **“When should a transfer pause after a passed OTP?”**，原句不改直接交給 Knolo 查詢，沒有埋特定標籤，也不根據預期結果換查詢。三筆查同一份政策，控制了規則不變；改變的是確認資料。Knolo 使用字詞檢索，不靠模型自行判斷銀行付款。

**verify 的 `decision: allow` 是允許查詢／讀取知識規則，不是轉帳放行。** SIM-03 正是反例：查詢驗證成功，但因金額不同，轉帳仍然暫停。Knolo 收據證明查詢可重播、政策來源可追溯，不證明真人已同意。

檔案內含政策來源 `policy.md`、pack 本體 `evidence/transfer-policy.v5`、測試、程式與三組原始輸出。此審查版由 OpenAI 飯糰 Dot 協助編寫與測試；未投稿。
