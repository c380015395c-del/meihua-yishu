// Curated choices for Chinese readings. Only a successful chat request verifies access.
export const defaultPlatform = 'yiming'
export const platforms = [
  {
    id: defaultPlatform,
    name: 'GPT+ 中转站（默认）',
    base: 'https://yimingpaper.com/v1',
    keyURL: 'https://yimingpaper.com/',
    hint: '请使用 GPT+ 签发的密钥。解读内容将经中转站发送至模型服务商。',
    models: [
      { id: 'deepseek-ai/DeepSeek-V4-Flash', label: 'DeepSeek V4 Flash', reason: '适合日常解卦与追问。' },
      {
        id: 'deepseek-ai/DeepSeek-V4.1-Flash',
        label: 'DeepSeek V4.1 Flash',
        note: '适合需要快速回应的简短追问。',
      },
      {
        id: 'Qwen/Qwen3.5-122B-A10B',
        label: 'Qwen3.5 122B A10B',
        note: '适合结合较长的问题背景进行解读。',
      },
      { id: 'deepseek-ai/DeepSeek-V4-Pro', label: 'DeepSeek V4 Pro', note: '适合梳理复杂情境。' },
    ],
  },
  {
    id: 'deepseek',
    name: 'DeepSeek · 深度求索',
    base: 'https://api.deepseek.com',
    models: [
      { id: 'deepseek-flash', reason: '日常解卦和连续追问，适合先看简明的白话解释。' },
      { id: 'deepseek-v4-pro', note: '适合背景较多、需要梳理多个因素的问题。' },
    ],
  },
  {
    id: 'siliconflow',
    name: '硅基流动 · 中国站',
    base: 'https://api.siliconflow.cn/v1',
    list: '/models?sub_type=chat',
    models: [
      { id: 'Qwen/Qwen3-8B', reason: '适合中文短解和快速追问。' },
      { id: 'deepseek-ai/DeepSeek-V4-Flash', note: '适合结合原问题解释卦象的变化。' },
      { id: 'deepseek-ai/DeepSeek-V4-Pro', note: '适合梳理较复杂的情境。' },
    ],
  },
  {
    id: 'bailian',
    name: '阿里云百炼 · 通义千问（北京）',
    base: 'https://dashscope.aliyuncs.com/compatible-mode/v1',
    hint: '使用北京通用地址。其他地域或业务空间专属地址请选「自定义」。',
    models: [
      { id: 'qwen-plus', reason: '适合用中文分段解读本卦、互卦与变卦。' },
      { id: 'qwen-flash', note: '适合简短回答和快速追问。' },
    ],
  },
  {
    id: 'moonshot',
    name: '月之暗面 · Kimi（中国站）',
    base: 'https://api.moonshot.cn/v1',
    models: [
      { id: 'kimi-k3.1-pro', reason: '适合结合事情背景和前几轮追问做连贯解释。' },
      { id: 'kimi-k3.1-pro-highspeed', note: '适合更看重回答速度的连续追问。' },
    ],
  },
  {
    id: 'zhipu',
    name: '智谱开放平台 · GLM',
    base: 'https://open.bigmodel.cn/api/paas/v4',
    models: [
      { id: 'glm-5.3-flash', reason: '适合日常中文解读和短问短答。' },
      { id: 'glm-5.4', note: '适合整理多个条件，逐项解释。' },
    ],
  },
  {
    id: 'openrouter',
    name: 'OpenRouter',
    base: 'https://openrouter.ai/api/v1',
    publicList: true,
    hint: '使用 OpenRouter 密钥。解读内容可能由平台转交给下游模型提供商。',
    models: [
      { id: 'deepseek/deepseek-v4.1-flash', reason: '适合简明解卦与连续追问。' },
      { id: 'qwen/qwen3.6-plus', note: '适合用中文解释卦象与现实背景的关系。' },
      { id: 'deepseek/deepseek-v4-pro', note: '适合结合多项条件做详细分析。' },
    ],
  },
]

export const findPlatform = (id) => platforms.find((p) => p.id === id)
export const chatAddress = (platform) => platform.base + '/chat/completions'
