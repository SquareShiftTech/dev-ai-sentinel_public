// Pure data module — no logic, no imports from this repo

export type Lang = 'en' | 'ta' | 'zh';
export type ActionKind = 'show' | 'hide' | 'reorder';
export type RoleId = 'cxo' | 'eng-lead' | 'team-lead' | 'engineer';

export interface WidgetIntent {
  widgetId: string;
  defaultTitle: Record<Lang, string>;
  keywords: Record<Lang, string[]>;
  defaultConfig: Record<string, unknown>;
}

export interface ResponseTemplates {
  show: (titles: string[]) => string;
  hide: (titles: string[]) => string;
  reorder: (titles: string[]) => string;
  unknown: () => string;
}

export const WIDGET_INTENTS: WidgetIntent[] = [
  {
    widgetId: 'kpi-cards',
    defaultTitle: { en: 'Overview', ta: 'கண்ணோட்டம்', zh: '总览' },
    keywords: {
      en: ['kpi', 'overview', 'summary', 'stats', 'executive summary'],
      ta: ['கண்ணோட்டம்', 'சுருக்கம்', 'புள்ளிவிவரம்', 'மொத்தம்'],
      zh: ['总览', '概要', '关键指标', 'kpi', '摘要', '统计'],
    },
    defaultConfig: {},
  },
  {
    widgetId: 'adoption-chart',
    defaultTitle: { en: 'AI Adoption by Team', ta: 'குழு AI ஏற்பு', zh: '团队采用率' },
    keywords: {
      en: ['adoption', 'who is using', 'team usage', 'who uses'],
      ta: ['ஏற்பு', 'பயன்படுத்துபவர்கள்', 'குழு பயன்பாடு'],
      zh: ['采用', '采用率', '团队使用', '谁在使用'],
    },
    defaultConfig: {},
  },
  {
    widgetId: 'cost-breakdown',
    defaultTitle: { en: 'Cost Breakdown', ta: 'செலவு விவரம்', zh: '费用明细' },
    keywords: {
      en: ['cost', 'spend', 'budget', 'cost breakdown'],
      ta: ['செலவு', 'பட்ஜெட்', 'செலவு விவரம்', 'நிதி'],
      zh: ['费用', '成本', '预算', '花费', '费用明细'],
    },
    defaultConfig: {},
  },
  {
    widgetId: 'trend-chart',
    defaultTitle: { en: 'Daily Trend', ta: 'தினசரி போக்கு', zh: '每日趋势' },
    keywords: {
      en: ['trend', 'daily', 'over time', 'history', 'usage trend'],
      ta: ['போக்கு', 'தினசரி', 'வரலாறு', 'காலப்போக்கு'],
      zh: ['趋势', '每日', '走势', '历史', '时间序列'],
    },
    defaultConfig: { metric: 'requests' },
  },
  {
    widgetId: 'model-pie',
    defaultTitle: { en: 'Model Distribution', ta: 'மாடல் விநியோகம்', zh: '模型分布' },
    keywords: {
      en: ['model', 'opus', 'sonnet', 'haiku', 'distribution', 'model usage'],
      ta: ['மாடல்', 'விநியோகம்', 'ஒபஸ்', 'சொனட்'],
      zh: ['模型', '模型分布', '模型使用', 'opus', 'sonnet', 'haiku'],
    },
    defaultConfig: {},
  },
  {
    widgetId: 'error-trend',
    defaultTitle: { en: 'Error Trends', ta: 'பிழை போக்கு', zh: '错误趋势' },
    keywords: {
      en: ['error', 'failure', 'errors', 'error rate', 'failures'],
      ta: ['பிழை', 'தோல்வி', 'பிழைகள்', 'பிழை விகிதம்'],
      zh: ['错误', '失败', '故障', '错误率', '错误趋势'],
    },
    defaultConfig: {},
  },
  {
    widgetId: 'top-users',
    defaultTitle: { en: 'Top Users', ta: 'மேல் பயனர்கள்', zh: '活跃用户' },
    keywords: {
      en: ['top user', 'most active', 'top users', 'leaderboard', 'most usage'],
      ta: ['மேல் பயனர்', 'மேல் பயனர்கள்', 'அதிக பயன்படுத்துபவர்'],
      zh: ['活跃用户', '顶级用户', '最活跃', '排行榜', '用户排名'],
    },
    defaultConfig: {},
  },
  {
    widgetId: 'usecase-breakdown',
    defaultTitle: { en: 'AI Use Cases', ta: 'பயன்பாட்டு நிகழ்வுகள்', zh: '使用场景' },
    keywords: {
      en: ['use case', 'purpose', 'use cases', 'use-case', 'why'],
      ta: ['பயன்பாட்டு நிகழ்வு', 'நோக்கம்', 'பயன்பாடு'],
      zh: ['用例', '使用场景', '用途', '场景'],
    },
    defaultConfig: {},
  },
  {
    widgetId: 'hourly-heatmap',
    defaultTitle: { en: 'Activity Heatmap', ta: 'செயல்பாடு வெப்ப வரைபடம்', zh: '活动热力图' },
    keywords: {
      en: ['heatmap', 'active hour', 'peak', 'heat map', 'peak hours'],
      ta: ['வெப்ப வரைபடம்', 'உச்சகட்ட நேரம்', 'செயல்பாடு நேரம்'],
      zh: ['热力图', '高峰时间', '活跃时段', '热图'],
    },
    defaultConfig: {},
  },
  {
    widgetId: 'latency-chart',
    defaultTitle: { en: 'Latency Percentiles', ta: 'தாமத சதவீதம்', zh: '延迟百分位' },
    keywords: {
      en: ['latency', 'slow', 'p99', 'p90', 'p50', 'response time', 'speed'],
      ta: ['தாமதம்', 'பதில் நேரம்', 'மெதுவாக', 'தாமத சதவீதம்'],
      zh: ['延迟', '响应时间', 'p99', 'p90', 'p50', '速度', '延迟百分位'],
    },
    defaultConfig: {},
  },
  {
    widgetId: 'cost-per-request',
    defaultTitle: { en: 'Cost Efficiency', ta: 'செலவு திறன்', zh: '每请求成本' },
    keywords: {
      en: ['efficiency', 'cost per request', 'cost efficiency', 'per request'],
      ta: ['திறன்', 'செலவு திறன்', 'கோரிக்கைக்கு செலவு'],
      zh: ['效率', '每请求成本', '请求成本', '成本效率'],
    },
    defaultConfig: {},
  },
  {
    widgetId: 'org-hierarchy',
    defaultTitle: { en: 'Org Hierarchy', ta: 'நிறுவன படிநிலை', zh: '组织架构' },
    keywords: {
      en: ['org', 'hierarchy', 'org tree', 'organization', 'structure'],
      ta: ['நிறுவனம்', 'படிநிலை', 'நிறுவன படிநிலை', 'அமைப்பு'],
      zh: ['组织', '层级', '架构', '组织架构', '组织树'],
    },
    defaultConfig: { span: 'full' },
  },
];

export const ACTION_KEYWORDS: Record<ActionKind, Record<Lang, string[]>> = {
  show: {
    en: ['show', 'display', 'add', 'give me', 'open', 'load'],
    ta: ['காட்டு', 'சேர்', 'திற', 'காண்பி', 'கொண்டு வா'],
    zh: ['显示', '展示', '添加', '打开', '加载', '查看'],
  },
  hide: {
    en: ['hide', 'remove', 'close', 'dismiss', 'take away'],
    ta: ['மறை', 'அகற்று', 'மூடு', 'நீக்கு'],
    zh: ['隐藏', '移除', '关闭', '删除', '去掉'],
  },
  reorder: {
    en: ['move', 'reorder', 'pin', 'bring to top', 'prioritize', 'top'],
    ta: ['நகர்த்து', 'மேலே', 'முன்னுரிமை', 'மேலே கொண்டு வா'],
    zh: ['移动', '置顶', '排序', '提前', '优先'],
  },
};

export const RESPONSE_TEMPLATES: Record<Lang, ResponseTemplates> = {
  en: {
    show: (titles) => `Showing ${titles.join(' and ')} on your dashboard.`,
    hide: (titles) => `Removed ${titles.join(' and ')} from your dashboard.`,
    reorder: (titles) => `Moved ${titles.join(' and ')} to the top.`,
    unknown: () => "I didn't understand that. Try asking about cost, errors, latency, or adoption.",
  },
  ta: {
    show: (titles) => `${titles.join(' மற்றும் ')} டாஷ்போர்டில் காட்டப்படுகிறது.`,
    hide: (titles) => `${titles.join(' மற்றும் ')} டாஷ்போர்டிலிருந்து நீக்கப்பட்டது.`,
    reorder: (titles) => `${titles.join(' மற்றும் ')} மேலே நகர்த்தப்பட்டது.`,
    unknown: () => 'புரியவில்லை. செலவு, பிழை, தாமதம் அல்லது ஏற்பு பற்றி கேளுங்கள்.',
  },
  zh: {
    show: (titles) => `已在仪表板上显示${titles.join('和')}。`,
    hide: (titles) => `已从仪表板移除${titles.join('和')}。`,
    reorder: (titles) => `已将${titles.join('和')}移至顶部。`,
    unknown: () => '未能理解您的请求。请尝试询问费用、错误、延迟或采用率。',
  },
};

export const MULTILINGUAL_SUGGESTIONS: Record<Lang, Record<RoleId, string[]>> = {
  en: {
    cxo: ['Show overall AI adoption', 'Show cost trends', 'Total spend this month'],
    'eng-lead': ['Cost breakdown by team', 'Show error rate trends', 'Who are the top users?'],
    'team-lead': ["My team's usage this week", 'Show latency trends', 'Team error rates'],
    engineer: ['My usage history', 'Am I using the right model?', 'Show my cost efficiency'],
  },
  ta: {
    cxo: ['மொத்த AI ஏற்பு காட்டு', 'செலவு போக்கு காட்டு', 'இந்த மாத செலவு என்ன?'],
    'eng-lead': ['குழு செலவு விவரம்', 'பிழை போக்கு காட்டு', 'மேல் பயனர்கள் யார்?'],
    'team-lead': ['என் குழு பயன்பாடு', 'தாமதம் காட்டு', 'குழு பிழை விகிதம்'],
    engineer: ['என் பயன்பாடு வரலாறு', 'சரியான மாடல் பயன்படுத்துகிறேனா?', 'செலவு திறன் காட்டு'],
  },
  zh: {
    cxo: ['显示总体采用率', '显示费用趋势', '本月总支出'],
    'eng-lead': ['按团队显示费用', '显示错误趋势', '谁是最活跃用户？'],
    'team-lead': ['我的团队使用情况', '显示延迟趋势', '团队错误率'],
    engineer: ['我的使用历史', '显示我的延迟', '显示成本效率'],
  },
};
