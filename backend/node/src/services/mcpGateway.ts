// MCP Gateway - Model Context Protocol Integration
// MCP 网关 - Anthropic Model Context Protocol 实现
// 路径: backend/node/src/services/mcpGateway.ts

import { EventEmitter } from 'events';
import { db } from '../db/postgres.js';
import { redis } from '../db/redis.js';

// MCP 协议类型定义
export interface MCPRequest {
  jsonrpc: '2.0';
  id: string | number;
  method: string;
  params?: Record<string, unknown>;
}

export interface MCPResponse {
  jsonrpc: '2.0';
  id: string | number;
  result?: unknown;
  error?: {
    code: number;
    message: string;
    data?: unknown;
  };
}

// MCP 方法
export type MCPMethod =
  | 'initialize'
  | 'tools/list'
  | 'tools/call'
  | 'resources/list'
  | 'resources/read'
  | 'prompts/list'
  | 'prompts/get';

// MCP 工具定义
export interface MCPTool {
  name: string;
  description: string;
  inputSchema: {
    type: string;
    properties: Record<string, unknown>;
    required?: string[];
  };
}

// MCP 资源定义
export interface MCPResource {
  uri: string;
  name: string;
  description?: string;
  mimeType?: string;
}

// MCP 提示词定义
export interface MCPPrompt {
  name: string;
  description: string;
  arguments?: Array<{
    name: string;
    description?: string;
    required: boolean;
  }>;
}

// MCP 客户端连接
interface MCPClientConnection {
  id: string;
  capabilities: {
    tools?: boolean;
    resources?: boolean;
    prompts?: boolean;
  };
  initialized: boolean;
}

// MCP 网关类
export class MCPGateway extends EventEmitter {
  private clients: Map<string, MCPClientConnection> = new Map();
  private tools: Map<string, MCPTool> = new Map();
  private resources: Map<string, MCPResource> = new Map();
  private prompts: Map<string, MCPPrompt> = new Map();

  constructor() {
    super();
    this.initializeDefaultTools();
    this.initializeDefaultResources();
    this.initializeDefaultPrompts();
  }

  // 初始化默认工具
  private initializeDefaultTools(): void {
    const defaultTools: MCPTool[] = [
      {
        name: 'web_search',
        description: 'Search the web for information',
        inputSchema: {
          type: 'object',
          properties: {
            query: { type: 'string', description: 'Search query' },
            num_results: { type: 'number', description: 'Number of results', default: 5 },
          },
          required: ['query'],
        },
      },
      {
        name: 'stock_price',
        description: 'Get current stock price',
        inputSchema: {
          type: 'object',
          properties: {
            symbol: { type: 'string', description: 'Stock symbol (e.g., AAPL)' },
          },
          required: ['symbol'],
        },
      },
      {
        name: 'git_commit',
        description: 'Generate git commit message',
        inputSchema: {
          type: 'object',
          properties: {
            diff: { type: 'string', description: 'Git diff output' },
          },
          required: ['diff'],
        },
      },
      {
        name: 'pdf_extract',
        description: 'Extract text from PDF',
        inputSchema: {
          type: 'object',
          properties: {
            file_path: { type: 'string', description: 'Path to PDF file' },
            pages: { type: 'array', items: { type: 'number' }, description: 'Pages to extract' },
          },
          required: ['file_path'],
        },
      },
      {
        name: 'figma_export',
        description: 'Export Figma design to code',
        inputSchema: {
          type: 'object',
          properties: {
            file_url: { type: 'string', description: 'Figma file URL' },
            format: { type: 'string', enum: ['html', 'react', 'vue'], default: 'html' },
          },
          required: ['file_url'],
        },
      },
      {
        name: 'terminal_exec',
        description: 'Execute terminal command',
        inputSchema: {
          type: 'object',
          properties: {
            command: { type: 'string', description: 'Command to execute' },
            cwd: { type: 'string', description: 'Working directory' },
          },
          required: ['command'],
        },
      },
      {
        name: 'file_read',
        description: 'Read file contents',
        inputSchema: {
          type: 'object',
          properties: {
            path: { type: 'string', description: 'File path' },
            encoding: { type: 'string', default: 'utf-8' },
          },
          required: ['path'],
        },
      },
      {
        name: 'file_write',
        description: 'Write content to file',
        inputSchema: {
          type: 'object',
          properties: {
            path: { type: 'string', description: 'File path' },
            content: { type: 'string', description: 'Content to write' },
          },
          required: ['path', 'content'],
        },
      },
    ];

    defaultTools.forEach((tool) => {
      this.tools.set(tool.name, tool);
    });
  }

  // 初始化默认资源
  private initializeDefaultResources(): void {
    const defaultResources: MCPResource[] = [
      {
        uri: 'agenthub://skills',
        name: 'Available Skills',
        description: 'List of all available AI skills',
        mimeType: 'application/json',
      },
      {
        uri: 'agenthub://user/skills',
        name: 'User Installed Skills',
        description: 'Skills installed by the current user',
        mimeType: 'application/json',
      },
      {
        uri: 'agenthub://config',
        name: 'AgentHub Configuration',
        description: 'Current AgentHub configuration',
        mimeType: 'application/json',
      },
    ];

    defaultResources.forEach((resource) => {
      this.resources.set(resource.uri, resource);
    });
  }

  // 初始化默认提示词
  private initializeDefaultPrompts(): void {
    const defaultPrompts: MCPPrompt[] = [
      {
        name: 'code_review',
        description: 'Generate a code review prompt',
        arguments: [
          { name: 'language', description: 'Programming language', required: false },
          { name: 'focus', description: 'Review focus areas', required: false },
        ],
      },
      {
        name: 'write_tests',
        description: 'Generate test cases',
        arguments: [
          { name: 'framework', description: 'Testing framework', required: true },
        ],
      },
      {
        name: 'explain_error',
        description: 'Explain an error message',
        arguments: [
          { name: 'error', description: 'Error message', required: true },
        ],
      },
    ];

    defaultPrompts.forEach((prompt) => {
      this.prompts.set(prompt.name, prompt);
    });
  }

  // 创建客户端连接
  createClient(id: string, capabilities: MCPClientConnection['capabilities']): void {
    this.clients.set(id, {
      id,
      capabilities,
      initialized: false,
    });
    this.emit('client:connected', { id, capabilities });
  }

  // 移除客户端连接
  removeClient(id: string): void {
    this.clients.delete(id);
    this.emit('client:disconnected', { id });
  }

  // 处理 MCP 请求
  async handleRequest(request: MCPRequest, clientId: string): Promise<MCPResponse> {
    const { jsonrpc, id, method, params } = request;

    try {
      // 客户端必须先初始化
      if (method !== 'initialize') {
        const client = this.clients.get(clientId);
        if (!client?.initialized) {
          return this.errorResponse(id, -32001, 'Client not initialized');
        }
      }

      // 处理方法
      let result: unknown;

      switch (method) {
        case 'initialize':
          result = await this.handleInitialize(clientId, params);
          break;

        case 'tools/list':
          result = await this.handleToolsList(params);
          break;

        case 'tools/call':
          result = await this.handleToolsCall(params);
          break;

        case 'resources/list':
          result = await this.handleResourcesList(params);
          break;

        case 'resources/read':
          result = await this.handleResourcesRead(params);
          break;

        case 'prompts/list':
          result = await this.handlePromptsList(params);
          break;

        case 'prompts/get':
          result = await this.handlePromptsGet(params);
          break;

        default:
          return this.errorResponse(id, -32601, `Method not found: ${method}`);
      }

      return {
        jsonrpc: '2.0',
        id,
        result,
      };
    } catch (error) {
      this.emit('request:error', { method, error });
      return this.errorResponse(
        id,
        -32000,
        error instanceof Error ? error.message : 'Internal error'
      );
    }
  }

  // 处理初始化
  private async handleInitialize(clientId: string, params?: Record<string, unknown>): Promise<unknown> {
    const client = this.clients.get(clientId);
    if (client) {
      client.initialized = true;
      if (params?.capabilities) {
        client.capabilities = params.capabilities as MCPClientConnection['capabilities'];
      }
    }

    this.emit('client:initialized', { clientId });

    return {
      protocolVersion: '2024-11-05',
      capabilities: {
        tools: { listChanged: true },
        resources: { subscribe: true, listChanged: true },
        prompts: { listChanged: true },
      },
      serverInfo: {
        name: 'AgentHub MCP Gateway',
        version: '1.0.0',
      },
    };
  }

  // 处理工具列表
  private async handleToolsList(params?: Record<string, unknown>): Promise<unknown> {
    const tools = Array.from(this.tools.values());
    return { tools };
  }

  // 处理工具调用
  private async handleToolsCall(params?: Record<string, unknown>): Promise<unknown> {
    const { name, arguments: args } = params as { name: string; arguments: Record<string, unknown> };

    const tool = this.tools.get(name);
    if (!tool) {
      throw new Error(`Tool not found: ${name}`);
    }

    this.emit('tool:call', { name, arguments: args });

    // 根据工具名称执行相应的逻辑
    const result = await this.executeTool(name, args);

    return {
      content: [
        {
          type: 'text',
          text: JSON.stringify(result),
        },
      ],
    };
  }

  // 执行工具
  private async executeTool(name: string, args: Record<string, unknown>): Promise<unknown> {
    switch (name) {
      case 'web_search':
        return { results: ['Search result 1', 'Search result 2'], query: args.query };

      case 'stock_price':
        return { symbol: args.symbol, price: 150.25, change: 2.5 };

      case 'git_commit':
        return { message: 'feat: add new feature', suggested: true };

      case 'pdf_extract':
        return { text: 'Extracted PDF text...', pages: 10 };

      case 'figma_export':
        return { html: '<div>...</div>', css: '.container {}', components: [] };

      case 'terminal_exec':
        return { stdout: 'Command output', exitCode: 0 };

      case 'file_read':
        return { content: 'File content...', path: args.path };

      case 'file_write':
        return { success: true, path: args.path };

      default:
        return { error: 'Tool not implemented' };
    }
  }

  // 处理资源列表
  private async handleResourcesList(params?: Record<string, unknown>): Promise<unknown> {
    const resources = Array.from(this.resources.values());
    return { resources };
  }

  // 处理资源读取
  private async handleResourcesRead(params?: Record<string, unknown>): Promise<unknown> {
    const { uri } = params as { uri: string };

    const resource = this.resources.get(uri);
    if (!resource) {
      throw new Error(`Resource not found: ${uri}`);
    }

    // 根据 URI 返回不同内容
    let content: string;

    switch (uri) {
      case 'agenthub://skills':
        const skills = await db.query('SELECT * FROM skills LIMIT 50');
        content = JSON.stringify(skills.rows);
        break;

      case 'agenthub://user/skills':
        content = JSON.stringify({ message: 'User skills from context' });
        break;

      case 'agenthub://config':
        content = JSON.stringify({
          version: '1.0.0',
          features: ['skills', 'sync', 'mcp'],
        });
        break;

      default:
        content = '';
    }

    return {
      contents: [
        {
          uri,
          mimeType: resource.mimeType,
          text: content,
        },
      ],
    };
  }

  // 处理提示词列表
  private async handlePromptsList(params?: Record<string, unknown>): Promise<unknown> {
    const prompts = Array.from(this.prompts.values());
    return { prompts };
  }

  // 处理提示词获取
  private async handlePromptsGet(params?: Record<string, unknown>): Promise<unknown> {
    const { name, arguments: args } = params as { name: string; arguments?: Record<string, unknown> };

    const prompt = this.prompts.get(name);
    if (!prompt) {
      throw new Error(`Prompt not found: ${name}`);
    }

    // 生成提示词内容
    let content = '';

    switch (name) {
      case 'code_review':
        content = `Please review the following ${args?.language || 'code'} with focus on: ${args?.focus || 'best practices'}`;
        break;

      case 'write_tests':
        content = `Write test cases using ${args?.framework || 'Jest'} for the following code`;
        break;

      case 'explain_error':
        content = `Explain the following error message:\n${args?.error || ''}`;
        break;

      default:
        content = '';
    }

    return {
      messages: [
        {
          role: 'user',
          content: {
            type: 'text',
            text: content,
          },
        },
      ],
    };
  }

  // 注册新工具
  registerTool(tool: MCPTool): void {
    this.tools.set(tool.name, tool);
    this.emit('tool:registered', tool);
  }

  // 注册新资源
  registerResource(resource: MCPResource): void {
    this.resources.set(resource.uri, resource);
    this.emit('resource:registered', resource);
  }

  // 注册新提示词
  registerPrompt(prompt: MCPPrompt): void {
    this.prompts.set(prompt.name, prompt);
    this.emit('prompt:registered', prompt);
  }

  // 错误响应
  private errorResponse(
    id: string | number,
    code: number,
    message: string
  ): MCPResponse {
    return {
      jsonrpc: '2.0',
      id,
      error: {
        code,
        message,
      },
    };
  }
}

// 导出单例
export const mcpGateway = new MCPGateway();

export default mcpGateway;
