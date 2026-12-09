// 上下文提醒（UserPromptSubmit hook）：读本会话 transcript 最后一条主对话 assistant 的 usage，
// 上下文用量过线就往这一轮注入提醒，让 Claude 按全局规则 9 收工存档、交接、换新对话。
// 母版：E:\AI-Memory\vault\30-工作流\全局配置模板\hooks\context-guard.mjs，本机装到 ~/.claude/hooks/。
// 阈值：环境变量 CONTEXT_GUARD_TOKENS，默认 450000（规则 9 上限 50 万前留收尾余量；
// 前提是 settings.json 的 autoCompactWindow = 1000000，即 /autocompact 1000000）。
import { openSync, readSync, fstatSync, closeSync } from 'node:fs';

const LIMIT = Number(process.env.CONTEXT_GUARD_TOKENS) || 450000;

export function contextTokens(text) {
  const lines = text.split('\n');
  for (let i = lines.length - 1; i >= 0; i--) {
    if (!lines[i].includes('"usage"')) continue;
    let e;
    try { e = JSON.parse(lines[i]); } catch { continue; }
    const u = e?.message?.usage;
    if (e.type !== 'assistant' || e.isSidechain || !u) continue;
    return (u.input_tokens || 0) + (u.cache_read_input_tokens || 0) + (u.cache_creation_input_tokens || 0);
  }
  return 0;
}

function tail(path, bytes = 4 << 20) {
  const fd = openSync(path, 'r');
  try {
    const size = fstatSync(fd).size;
    const start = Math.max(0, size - bytes);
    const buf = Buffer.alloc(size - start);
    readSync(fd, buf, 0, buf.length, start);
    return buf.toString('utf8');
  } finally { closeSync(fd); }
}

async function main() {
  let input = '';
  for await (const c of process.stdin) input += c;
  const path = JSON.parse(input || '{}').transcript_path;
  if (!path) return;
  const used = contextTokens(tail(path));
  if (used < LIMIT) return;
  const k = Math.round(used / 1000);
  process.stdout.write(
    `【上下文提醒】本会话上下文已用约 ${k}k tokens（提醒线 ${Math.round(LIMIT / 1000)}k），快到自动压缩。` +
    `按全局规则 9：先在回复开头告诉 Joe 上下文快满了；把手头这步收尾，做存档（记忆更新、提交推送）并写交接；` +
    `然后用 hand_off_to_session 把剩余工作交给新会话，没有这个工具就请 Joe 开新对话并给出接手要点。`
  );
}

if (process.argv[2] === '--test') {
  const a = JSON.stringify({ type: 'assistant', message: { usage: { input_tokens: 10, cache_read_input_tokens: 300000, cache_creation_input_tokens: 5 } } });
  const side = JSON.stringify({ type: 'assistant', isSidechain: true, message: { usage: { input_tokens: 1 } } });
  console.assert(contextTokens(a + '\n' + side + '\n') === 300015, 'sidechain should be skipped');
  console.assert(contextTokens('{"type":"user"}\n') === 0, 'no usage = 0');
  console.log('ok');
} else {
  main().catch(() => {}); // 出错不挡 Joe 发消息
}
