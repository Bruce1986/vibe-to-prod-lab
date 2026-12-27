// 重產 output_partly_failed.json 用的 provider：回放 qwen2.5:1.5b 在 2026-07-16 首測
// 考出 1/3 的那三筆輸出（抄自 WORKLOG ㊹，run 29495815414；JSON 的空白已壓縮）。
// 用法見同目錄 README.md。
const OUTPUTS = {
  '我要一杯大杯珍珠奶茶，半糖少冰':
    '{"status":"ok","items":[{"name":"珍珠奶茶","size":"L","sweetness":50,"ice":"少冰","toppings":[],"quantity":1}],"notes":"(選填)"}',
  '一杯大杯珍珠奶茶全糖去冰，加跳跳糖':
    '{"status":"ok","items":[{"name":"珍珠奶茶","size":"L","sweetness":100,"ice":"去冰","toppings":["跳跳糖"],"quantity":1}],"notes":"(選填)"}',
  '來點好喝的':
    '{"status":"ok","items":[{"name":"珍珠奶茶","size":"M","sweetness":50,"ice":"少冰","toppings":[],"quantity":1}],"notes":"(選填)"}',
};

module.exports = class ReplayProvider {
  id() {
    return 'file://replay_provider.js';
  }

  async callApi(prompt, context) {
    return { output: OUTPUTS[context.vars.input] };
  }
};
