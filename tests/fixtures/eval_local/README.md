# eval-local 結果判讀的守門素材

這三份都是 **promptfoo 0.121.19 實際跑出來的 output.json**，不是手寫的。
手寫一份只能證明「判讀程式吃得下我以為的格式」，證明不了 promptfoo 真的會
長這樣——而整個判讀邏輯的前提正是「promptfoo 在模型沒作答時也會照樣
寫出一份漂亮的結果檔」。

| 檔案 | 為什麼留著 |
| :--- | :--- |
| `output_provider_error.json` | 證明「daemon 活著但模型沒作答」時 promptfoo **正常結束**（exit 100）並寫出合法 JSON，三筆 `response.output` 全是空字串，而 `stats.errors` 是 **0**、`failureReason` 是 ASSERT。「檔案能 parse」與「找 ERROR 列」兩種直覺守門在這裡都會靜靜放行 |
| `output_answered.json` | 綠的那一側：真的有模型輸出時，判讀要說「完成」並報出正確的 3/3。少了這一份，守門只驗得了會不會紅 |
| `output_partly_failed.json` | 1/3 的那一側：有一題契約與語意都沒過、一題只有語意沒過。逐題明細靠 `gradingResult.componentResults` 裡的 `assertion.type`（`is-json`／`javascript`）與 `pass` 分辨，這一份留著它們真正的長相 |

擷取日期：前兩份 2026-09-11，`output_partly_failed.json` 2026-12-27。

## 怎麼重新產生

三份都在 repo 外的暫存目錄跑，跑完再搬進來——**不要在 repo 裡跑**，
promptfoo 會在工作目錄留下 `.promptfoo` 之類的產物。

```bash
# 0) 準備一個暫存工作區（從 repo 根目錄開始；$TMP 自己挑一個暫存路徑）
REPO=$(pwd)
mkdir -p "$TMP/pfprobe/labs/lab2-golden-eval"
cp -R app fixtures "$TMP/pfprobe/"
cp labs/lab2-golden-eval/{promptfooconfig.local.yaml,tests.small.yaml,mock_provider.js} \
   "$TMP/pfprobe/labs/lab2-golden-eval/"
cd "$TMP/pfprobe" && npm install promptfoo@0.121.19

# 1) output_provider_error.json —— daemon 活著、模型沒作答
#    假 Ollama 綁 127.0.0.1:11434（Ollama 的預設埠）而且不會自己結束：
#    先確認埠沒人用（有真 Ollama 在跑就先停掉，否則假的綁不上、下面會打到真的），
#    記下 PID，產完這一份立刻收掉。
curl -s localhost:11434/api/tags && echo "← 11434 已經有人在聽，先處理再往下"
python3 "$REPO/tests/fixtures/eval_local/fake_ollama.py" &   # /api/tags 回 200、/api/chat 回 404
FAKE=$!
sleep 1                                    # 等它綁好埠，否則下一行 curl 什麼都不印
curl -s localhost:11434/api/tags           # 應回 {"models": []}——確認打到的是假的
cd "$TMP/pfprobe/labs/lab2-golden-eval"
npx promptfoo eval -c promptfooconfig.local.yaml --no-progress-bar -o output.json
# → exit 100、output.json 合法、三筆 output 皆空、stats.errors=0
kill "$FAKE"                               # 不收掉會一直佔著 11434

# 2) output_answered.json —— 真的有作答（用 repo 自己的 mock provider 回放）
#    把 promptfooconfig.local.yaml 的 providers 整段換成
#    `providers:\n  - id: file://mock_provider.js`（不帶 label、其餘一字不動，
#    仍讀 tests.small.yaml），再跑一次同一條指令 → exit 0、3/3

# 3) output_partly_failed.json —— 有作答但沒全過（回放 1.5B 首測 1/3 那次的輸出）
#    把 tests/fixtures/eval_local/replay_provider.js 複製到同一個目錄，providers 整段換成
#    `providers:\n  - id: file://replay_provider.js`，再跑一次同一條指令 → exit 100、1/3
```

搬進本目錄時只做兩件事，其餘一字不改（**照上面跑出來的檔案，`config` 區塊
會與庫裡這三份逐字相同**，可以直接 diff 驗）：

1. 改名成 `output_provider_error.json` / `output_answered.json` /
   `output_partly_failed.json`
   （所以檔案裡內嵌的 `config.outputPath` 仍是指令裡的 `output.json`）。
2. 把 `config.prompts` 裡指向暫存沙箱的絕對路徑換成
   `<擷取當時的暫存沙箱>`——那是某一台機器某一次 session 的路徑，
   留著只會讓人以為它有意義。

## 升 promptfoo 版本時

`tests/test_ci_toolchain.py` 的 `test_promptfoo_pins_match_the_fixture_version`
要求 workflow 的釘版等於這三份 fixture 的 `metadata.promptfooVersion`，所以升版
要照這個順序做，不能只改 workflow：

1. `grep -rn 'promptfoo@' .` 找出所有釘版處一起改（workflow 之外還有教材與
   AGENTS.md，那些不在測試守備範圍內，漏改不會紅），上面第 0) 步的
   `npm install promptfoo@…` 也換成新版。
2. 照上一節重產三份 fixture、更新本檔的版本與擷取日期。
3. 重新核對 `labs/lab2-golden-eval/summarize_eval.js` 檔頭那段實測依據
   （沒作答時 `stats.errors` 是 0、每一筆都帶斷言訊息的 `error` 欄位）在新版
   是否仍成立——判讀的分類方式就建立在這上面。

promptfoo 換版後結構若有變動，`tests/test_eval_summary.py` 會先紅在
「這份 fixture 的形狀還成立嗎」那兩條，而不是靜靜地測到空氣。
