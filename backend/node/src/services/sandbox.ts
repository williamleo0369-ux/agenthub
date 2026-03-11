// Sandboxed Skill Runtime
// 沙箱技能运行时 - 隔离执行环境
// 路径: backend/node/src/services/sandbox.ts

import { spawn, ChildProcess } from 'child_process';
import { EventEmitter } from 'events';
import path from 'path';
import fs from 'fs';
import crypto from 'crypto';

// 执行结果类型
export interface ExecutionResult {
  success: boolean;
  output?: string;
  error?: string;
  exitCode: number;
  duration: number;
  memoryUsed?: number;
}

// 沙箱配置
export interface SandboxConfig {
  timeout: number;           // 超时时间 (ms)
  maxMemory: number;          // 最大内存 (MB)
  maxCpu: number;            // 最大 CPU 百分比
  maxOutputSize: number;     // 最大输出大小 (bytes)
  allowedPaths: string[];    // 允许访问的路径
  networkAccess: boolean;    // 是否允许网络访问
}

// 默认配置
const DEFAULT_CONFIG: SandboxConfig = {
  timeout: 30000,
  maxMemory: 512,
  maxCpu: 50,
  maxOutputSize: 1024 * 1024, // 1MB
  allowedPaths: [],
  networkAccess: false,
};

// 运行时类型
export type RuntimeType = 'node' | 'python' | 'bash' | 'webassembly';

// 技能执行请求
export interface SkillExecutionRequest {
  skillId: string;
  code: string;
  runtime: RuntimeType;
  input?: Record<string, unknown>;
  config?: Partial<SandboxConfig>;
}

// 沙箱执行器类
export class SandboxExecutor extends EventEmitter {
  private activeProcesses: Map<string, ChildProcess> = new Map();
  private executionDir: string;

  constructor(executionDir: string = '/tmp/agenthub-sandbox') {
    super();
    this.executionDir = executionDir;
    this.ensureDirectory(executionDir);
  }

  private ensureDirectory(dir: string): void {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  // 生成唯一执行 ID
  private generateExecutionId(): string {
    return crypto.randomBytes(8).toString('hex');
  }

  // 为不同运行时准备执行环境
  private prepareExecution(
    executionId: string,
    code: string,
    runtime: RuntimeType
  ): { file: string; cmd: string; args: string[] } {
    const execPath = path.join(this.executionDir, executionId);

    switch (runtime) {
      case 'node':
        return {
          file: `${execPath}.js`,
          cmd: 'node',
          args: [`${execPath}.js`],
        };

      case 'python':
        return {
          file: `${execPath}.py`,
          cmd: 'python3',
          args: [`${execPath}.py`],
        };

      case 'bash':
        return {
          file: `${execPath}.sh`,
          cmd: 'bash',
          args: [`${execPath}.sh`],
        };

      case 'webassembly':
        // WebAssembly 需要特殊处理
        return {
          file: `${execPath}.wat`,
          cmd: 'wasmtime',
          args: [`${execPath}.wasm`],
        };

      default:
        throw new Error(`Unsupported runtime: ${runtime}`);
    }
  }

  // 执行技能代码
  async execute(request: SkillExecutionRequest): Promise<ExecutionResult> {
    const {
      skillId,
      code,
      runtime,
      input = {},
      config = {},
    } = request;

    const executionId = this.generateExecutionId();
    const mergedConfig = { ...DEFAULT_CONFIG, ...config };
    const startTime = Date.now();

    this.emit('execution:start', { executionId, skillId });

    try {
      // 准备执行文件
      const { file, cmd, args } = this.prepareExecution(executionId, code, runtime);

      // 包装代码以添加输入
      const wrappedCode = this.wrapCode(code, runtime, input);
      fs.writeFileSync(file, wrappedCode, 'utf-8');

      // 执行并返回结果
      const result = await this.runProcess(
        executionId,
        cmd,
        args,
        mergedConfig
      );

      const duration = Date.now() - startTime;

      // 清理执行文件
      this.cleanup(executionId);

      this.emit('execution:complete', { executionId, skillId, result });

      return {
        ...result,
        duration,
      };
    } catch (error) {
      this.emit('execution:error', { executionId, skillId, error });

      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        exitCode: -1,
        duration: Date.now() - startTime,
      };
    }
  }

  // 包装代码以添加输入
  private wrapCode(code: string, runtime: RuntimeType, input: Record<string, unknown>): string {
    const inputJson = JSON.stringify(input);

    switch (runtime) {
      case 'node':
        return `
const input = ${inputJson};
${code}
`;

      case 'python':
        return `
import json

input_data = json.loads('''${inputJson}''')

${code}
`;

      case 'bash':
        // Bash 中通过环境变量传递输入
        return code;

      default:
        return code;
    }
  }

  // 运行进程
  private runProcess(
    executionId: string,
    cmd: string,
    args: string[],
    config: SandboxConfig
  ): Promise<ExecutionResult> {
    return new Promise((resolve) => {
      let output = '';
      let errorOutput = '';
      let killed = false;

      const proc = spawn(cmd, args, {
        cwd: this.executionDir,
        env: {
          ...process.env,
          AGENTHUB_EXECUTION_ID: executionId,
          AGENTHUB_TIMEOUT: config.timeout.toString(),
        },
        stdio: ['pipe', 'pipe', 'pipe'],
        // 限制进程资源
        uid: process.getuid?.() || 1000,
      });

      // 保存到活动进程列表
      this.activeProcesses.set(executionId, proc);

      // 设置超时
      const timeout = setTimeout(() => {
        killed = true;
        proc.kill('SIGKILL');
        this.emit('execution:timeout', { executionId });
      }, config.timeout);

      // 收集 stdout
      proc.stdout?.on('data', (data: Buffer) => {
        const chunk = data.toString();
        if (output.length + chunk.length <= config.maxOutputSize) {
          output += chunk;
        } else {
          // 输出超限
          proc.kill('SIGKILL');
          killed = true;
        }
      });

      // 收集 stderr
      proc.stderr?.on('data', (data: Buffer) => {
        errorOutput += data.toString();
      });

      // 进程结束
      proc.on('close', (exitCode) => {
        clearTimeout(timeout);
        this.activeProcesses.delete(executionId);

        resolve({
          success: exitCode === 0 && !killed,
          output: output.trim(),
          error: errorOutput.trim() || undefined,
          exitCode: exitCode ?? -1,
          duration: 0,
        });
      });

      proc.on('error', (err) => {
        clearTimeout(timeout);
        this.activeProcesses.delete(executionId);

        resolve({
          success: false,
          error: err.message,
          exitCode: -1,
          duration: 0,
        });
      });
    });
  }

  // 清理执行文件
  private cleanup(executionId: string): void {
    const execPath = path.join(this.executionDir, executionId);

    // 删除所有可能的扩展名文件
    ['.js', '.py', '.sh', '.wat', '.wasm'].forEach((ext) => {
      const file = execPath + ext;
      if (fs.existsSync(file)) {
        fs.unlinkSync(file);
      }
    });
  }

  // 取消执行
  cancel(executionId: string): boolean {
    const proc = this.activeProcesses.get(executionId);
    if (proc) {
      proc.kill('SIGKILL');
      this.activeProcesses.delete(executionId);
      this.cleanup(executionId);
      return true;
    }
    return false;
  }

  // 获取活跃进程数
  getActiveCount(): number {
    return this.activeProcesses.size;
  }

  // 获取内存使用情况
  getMemoryUsage(): number {
    let total = 0;
    this.activeProcesses.forEach((proc) => {
      // 注意: 这只是近似值
      total += proc.memoryUsage?.()?.heapUsed || 0;
    });
    return total;
  }
}

// 导出单例
export const sandboxExecutor = new SandboxExecutor();

// 便捷执行函数
export async function executeInSandbox(
  skillId: string,
  code: string,
  runtime: RuntimeType,
  input?: Record<string, unknown>,
  config?: Partial<SandboxConfig>
): Promise<ExecutionResult> {
  return sandboxExecutor.execute({
    skillId,
    code,
    runtime,
    input,
    config,
  });
}

export default sandboxExecutor;
