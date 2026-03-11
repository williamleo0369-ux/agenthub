// Skill Execution Engine
// 技能执行引擎 - 核心业务逻辑
// 路径: node/src/services/skillExecutor.ts

import { db } from '../db/postgres.js';
import { redis } from '../db/redis.js';
import crypto from 'crypto';

// 技能执行器接口
interface SkillExecutor {
  execute(input: SkillInput): Promise<SkillOutput>;
  validate(input: SkillInput): boolean;
}

interface SkillInput {
  skillId: string;
  userId: string;
  prompt: string;
  context?: Record<string, unknown>;
}

interface SkillOutput {
  success: boolean;
  result?: unknown;
  error?: string;
  tokens?: {
    prompt: number;
    completion: number;
  };
  duration: number;
}

// 技能注册表
const skillExecutors: Map<string, SkillExecutor> = new Map();

// 技能执行器基类
abstract class BaseSkillExecutor implements SkillExecutor {
  abstract skillId: string;

  abstract executeImpl(input: SkillInput): Promise<SkillOutput>;

  async execute(input: SkillInput): Promise<SkillOutput> {
    const startTime = Date.now();

    try {
      if (!this.validate(input)) {
        return {
          success: false,
          error: 'Invalid input',
          duration: Date.now() - startTime,
        };
      }

      // 记录使用开始
      await this.recordUsageStart(input);

      const result = await this.executeImpl(input);

      // 记录使用结束
      await this.recordUsageEnd(input, result);

      return result;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        duration: Date.now() - startTime,
      };
    }
  }

  validate(input: SkillInput): boolean {
    return !!(input.skillId && input.userId && input.prompt);
  }

  private async recordUsageStart(input: SkillInput): Promise<void> {
    const cacheKey = `skill_exec:${input.userId}:${input.skillId}`;
    await redis.setEx(cacheKey, 300, JSON.stringify({
      startTime: Date.now(),
      prompt: input.prompt,
    }));
  }

  private async recordUsageEnd(input: SkillInput, result: SkillOutput): Promise<void> {
    const cacheKey = `skill_exec:${input.userId}:${input.skillId}`;
    const cached = await redis.get(cacheKey);

    if (cached) {
      const data = JSON.parse(cached);
      const duration = Date.now() - data.startTime;

      // 保存到数据库
      await db.query(
        `INSERT INTO skill_usage (user_id, skill_id, prompt_tokens, completion_tokens, duration_ms)
         VALUES ($1, $2, $3, $4, $5)`,
        [
          input.userId,
          input.skillId,
          result.tokens?.prompt || 0,
          result.tokens?.completion || 0,
          duration,
        ]
      );

      await redis.del(cacheKey);
    }
  }
}

// 具体技能执行器实现

// 1. Web Search Skill
class WebSearchExecutor extends BaseSkillExecutor {
  skillId = 'search';

  async executeImpl(input: SkillInput): Promise<SkillOutput> {
    // 模拟网页搜索
    const query = input.prompt;

    // 这里应该调用真实的搜索 API
    const mockResults = [
      { title: `${query} - Result 1`, url: 'https://example.com/1', snippet: 'Search result description...' },
      { title: `${query} - Result 2`, url: 'https://example.com/2', snippet: 'Search result description...' },
      { title: `${query} - Result 3`, url: 'https://example.com/3', snippet: 'Search result description...' },
    ];

    return {
      success: true,
      result: {
        query,
        results: mockResults,
        total: mockResults.length,
      },
      tokens: {
        prompt: query.length,
        completion: JSON.stringify(mockResults).length,
      },
      duration: 0,
    };
  }
}

// 2. Stock Monitor Skill
class StockMonitorExecutor extends BaseSkillExecutor {
  skillId = 'stock';

  async executeImpl(input: SkillInput): Promise<SkillOutput> {
    // 解析股票代码
    const stockMatch = input.prompt.match(/([A-Z]{1,5})/);
    const symbol = stockMatch ? stockMatch[1] : 'AAPL';

    // 模拟股票数据
    const mockData = {
      symbol,
      price: (Math.random() * 100 + 100).toFixed(2),
      change: (Math.random() * 10 - 5).toFixed(2),
      changePercent: (Math.random() * 10 - 5).toFixed(2),
      volume: Math.floor(Math.random() * 10000000),
      timestamp: new Date().toISOString(),
    };

    return {
      success: true,
      result: mockData,
      tokens: {
        prompt: input.prompt.length,
        completion: JSON.stringify(mockData).length,
      },
      duration: 0,
    };
  }
}

// 3. Git Helper Skill
class GitHelperExecutor extends BaseSkillExecutor {
  skillId = 'git';

  async executeImpl(input: SkillInput): Promise<SkillOutput> {
    // 解析 Git 命令
    const prompt = input.prompt.toLowerCase();

    let result: unknown;

    if (prompt.includes('commit') || prompt.includes('message')) {
      // 自动生成 commit message
      result = {
        command: 'git commit -m',
        message: this.generateCommitMessage(input.context?.diff as string || ''),
        suggested: true,
      };
    } else if (prompt.includes('branch')) {
      result = {
        command: 'git branch -a',
        branches: ['main', 'develop', 'feature/new-feature'],
        current: 'main',
      };
    } else {
      result = {
        command: 'git status',
        status: 'clean',
        branch: 'main',
      };
    }

    return {
      success: true,
      result,
      tokens: {
        prompt: input.prompt.length,
        completion: JSON.stringify(result).length,
      },
      duration: 0,
    };
  }

  private generateCommitMessage(diff: string): string {
    // 简单的 commit message 生成逻辑
    const changes = diff.split('\n').filter((l) => l.startsWith('+') || l.startsWith('-'));
    const added = changes.filter((l) => l.startsWith('+')).length;
    const removed = changes.filter((l) => l.startsWith('-')).length;

    if (added > 10) {
      return 'feat: add multiple new features';
    } else if (removed > 5) {
      return 'refactor: simplify implementation';
    } else {
      return 'fix: resolve issue';
    }
  }
}

// 4. PDF Toolkit Skill
class PDFToolkitExecutor extends BaseSkillExecutor {
  skillId = 'pdf';

  async executeImpl(input: SkillInput): Promise<SkillOutput> {
    const prompt = input.prompt.toLowerCase();

    let result: unknown;

    if (prompt.includes('extract')) {
      result = {
        action: 'extract',
        pages: 10,
        text: 'Extracted text from PDF...',
      };
    } else if (prompt.includes('merge') || prompt.includes('combine')) {
      result = {
        action: 'merge',
        files: 3,
        output: 'merged.pdf',
      };
    } else if (prompt.includes('split')) {
      result = {
        action: 'split',
        pages: 10,
        outputFiles: ['page1-5.pdf', 'page6-10.pdf'],
      };
    } else {
      result = {
        action: 'info',
        pages: 10,
        size: '2.5MB',
        author: 'Unknown',
      };
    }

    return {
      success: true,
      result,
      tokens: {
        prompt: input.prompt.length,
        completion: JSON.stringify(result).length,
      },
      duration: 0,
    };
  }
}

// 5. Figma to Code Skill
class FigmaToCodeExecutor extends BaseSkillExecutor {
  skillId = 'figma';

  async executeImpl(input: SkillInput): Promise<SkillOutput> {
    // 解析 Figma URL
    const figmaUrlMatch = input.prompt.match(/figma\.com\/(file|design)\/([a-zA-Z0-9]+)/);

    if (!figmaUrlMatch) {
      return {
        success: false,
        error: 'Invalid Figma URL',
        duration: 0,
      };
    }

    const fileKey = figmaUrlMatch[2];

    // 模拟 Figma API 调用
    const mockCode = {
      html: `<div class="container">
  <header class="header">
    <h1>Title</h1>
  </header>
  <main class="content">
    <p>Content goes here</p>
  </main>
</div>`,
      css: `.container {
  max-width: 1200px;
  margin: 0 auto;
  padding: 20px;
}

.header {
  background: #fff;
  padding: 20px;
  box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}`,
      components: ['Button', 'Card', 'Header', 'Footer'],
      fileKey,
    };

    return {
      success: true,
      result: mockCode,
      tokens: {
        prompt: input.prompt.length,
        completion: JSON.stringify(mockCode).length,
      },
      duration: 0,
    };
  }
}

// 6. Terminal Executor
class TerminalExecutor extends BaseSkillExecutor {
  skillId = 'terminal';

  async executeImpl(input: SkillInput): Promise<SkillOutput> {
    // 注意: 生产环境中需要沙箱化执行
    const command = input.prompt;

    // 模拟执行
    const mockOutput = {
      command,
      stdout: `Output of: ${command}`,
      stderr: '',
      exitCode: 0,
    };

    return {
      success: true,
      result: mockOutput,
      tokens: {
        prompt: command.length,
        completion: mockOutput.stdout.length,
      },
      duration: 0,
    };
  }
}

// 7. File Manager Skill
class FileManagerExecutor extends BaseSkillExecutor {
  skillId = 'file';

  async executeImpl(input: SkillInput): Promise<SkillOutput> {
    const prompt = input.prompt.toLowerCase();

    let result: unknown;

    if (prompt.includes('list') || prompt.includes('ls')) {
      result = {
        action: 'list',
        path: '/workspace',
        files: [
          { name: 'src', type: 'directory' },
          { name: 'package.json', type: 'file', size: 1024 },
          { name: 'README.md', type: 'file', size: 2048 },
        ],
      };
    } else if (prompt.includes('read') || prompt.includes('cat')) {
      result = {
        action: 'read',
        path: '/workspace/README.md',
        content: '# AgentHub\n\nAI Agent Integration Platform',
        lines: 10,
      };
    } else if (prompt.includes('search') || prompt.includes('find')) {
      result = {
        action: 'search',
        pattern: input.prompt.replace(/.*search\s+/i, ''),
        matches: [
          { file: 'src/index.ts', line: 10, content: '...' },
          { file: 'src/app.ts', line: 20, content: '...' },
        ],
      };
    } else {
      result = {
        action: 'info',
        path: '/workspace',
        totalFiles: 42,
        totalSize: '10MB',
      };
    }

    return {
      success: true,
      result,
      tokens: {
        prompt: input.prompt.length,
        completion: JSON.stringify(result).length,
      },
      duration: 0,
    };
  }
}

// 注册所有执行器
function registerExecutors(): void {
  const executors = [
    new WebSearchExecutor(),
    new StockMonitorExecutor(),
    new GitHelperExecutor(),
    new PDFToolkitExecutor(),
    new FigmaToCodeExecutor(),
    new TerminalExecutor(),
    new FileManagerExecutor(),
  ];

  executors.forEach((executor) => {
    skillExecutors.set(executor.skillId, executor);
  });

  console.log(`✅ Registered ${executors.length} skill executors`);
}

// 获取执行器
export function getExecutor(skillId: string): SkillExecutor | undefined {
  return skillExecutors.get(skillId);
}

// 执行技能的主要入口
export async function executeSkill(input: SkillInput): Promise<SkillOutput> {
  const executor = getExecutor(input.skillId);

  if (!executor) {
    return {
      success: false,
      error: `Skill ${input.skillId} not found or not implemented`,
      duration: 0,
    };
  }

  return executor.execute(input);
}

// 意图识别 - 自动选择技能
export function identifyIntent(prompt: string): string[] {
  const lowerPrompt = prompt.toLowerCase();
  const skills: string[] = [];

  // 搜索相关
  if (lowerPrompt.includes('search') || lowerPrompt.includes('查找') || lowerPrompt.includes('搜索')) {
    skills.push('search');
  }

  // 股票相关
  if (lowerPrompt.includes('stock') || lowerPrompt.includes('股票') || lowerPrompt.includes('股价')) {
    skills.push('stock');
  }

  // Git 相关
  if (lowerPrompt.includes('git') || lowerPrompt.includes('commit') || lowerPrompt.includes('branch')) {
    skills.push('git');
  }

  // PDF 相关
  if (lowerPrompt.includes('pdf') || lowerPrompt.includes('文档')) {
    skills.push('pdf');
  }

  // Figma 相关
  if (lowerPrompt.includes('figma') || lowerPrompt.includes('设计')) {
    skills.push('figma');
  }

  // 终端相关
  if (lowerPrompt.includes('terminal') || lowerPrompt.includes('命令') || lowerPrompt.includes('shell')) {
    skills.push('terminal');
  }

  // 文件相关
  if (lowerPrompt.includes('file') || lowerPrompt.includes('文件') || lowerPrompt.includes('folder')) {
    skills.push('file');
  }

  return skills;
}

// 导出
export default {
  executeSkill,
  identifyIntent,
  registerExecutors,
  getExecutor,
};
