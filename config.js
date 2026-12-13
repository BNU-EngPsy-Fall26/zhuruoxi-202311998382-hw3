// 作业三 · 配置（公开信息，可提交）。只放项目码；下载密钥、任何 API key 都不写进前端。
window.CONFIG = {
  LAB: 'https://attention-lab-production.up.railway.app',  // 课程大模型代理所在的服务器
  PROJECT: 'AXQZ96',      // 课程下发的 6 位项目码
  VERSION: 'v2',          // 版本标签：v1 初测后改提示词，改为 'v2' 复测，日志按版本分开
  TEMPERATURE: 0.3,       // 知识题建议 0.2–0.5，越低越稳定
  MAX_TOKENS: 1200,       // 单次回答上限（≤ 2000）
  KEEP_TURNS: 6,          // 多轮对话只把最近几轮发给模型（记忆窗口）
};
