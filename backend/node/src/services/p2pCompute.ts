// P2P Compute Distribution Service
// P2P 算力分发服务 - 局域网设备调度
// 路径: backend/node/src/services/p2pCompute.ts

import { EventEmitter } from 'events';
import { Server as SocketServer } from 'socket.io';
import { createServer, Server } from 'http';
import os from 'os';
import crypto from 'crypto';
import { redis } from '../db/redis.js';

// 设备信息
export interface PeerInfo {
  id: string;
  name: string;
  address: string;
  port: number;
  capabilities: {
    maxCpu: number;
    maxMemory: number;
    availableMemory: number;
    status: 'online' | 'offline' | 'busy';
  };
  lastSeen: number;
}

// 计算任务
export interface ComputeTask {
  id: string;
  type: 'skill_execution' | 'data_processing' | 'ai_inference';
  priority: 'low' | 'normal' | 'high';
  payload: {
    skillId?: string;
    code?: string;
    input?: Record<string, unknown>;
    runtime?: string;
  };
  status: 'pending' | 'assigned' | 'running' | 'completed' | 'failed' | 'cancelled';
  assignedTo?: string;
  result?: unknown;
  error?: string;
  createdAt: number;
  startedAt?: number;
  completedAt?: number;
}

// 任务结果
export interface TaskResult {
  taskId: string;
  success: boolean;
  result?: unknown;
  error?: string;
  duration: number;
  workerId: string;
}

// P2P 计算服务类
export class P2PComputeService extends EventEmitter {
  private io: SocketServer | null = null;
  private httpServer: Server | null = null;
  private peers: Map<string, PeerInfo> = new Map();
  private tasks: Map<string, ComputeTask> = new Map();
  private localPeerId: string;
  private localPeerInfo: PeerInfo;
  private discoveryPort: number = 4280;

  constructor() {
    super();
    this.localPeerId = this.generatePeerId();
    this.localPeerInfo = this.createLocalPeerInfo();
  }

  // 生成设备 ID
  private generatePeerId(): string {
    const networkInterfaces = os.networkInterfaces();
    for (const name of Object.keys(networkInterfaces)) {
      const iface = networkInterfaces[name];
      if (iface) {
        for (const info of iface) {
          if (info.mac && info.mac !== '00:00:00:00:00:00') {
            return crypto.createHash('sha256').update(info.mac).digest('hex').substring(0, 16);
          }
        }
      }
    }
    return crypto.randomBytes(8).toString('hex');
  }

  // 创建本地设备信息
  private createLocalPeerInfo(): PeerInfo {
    const cpus = os.cpus();
    const totalMemory = os.totalmem();
    const freeMemory = os.freemem();

    return {
      id: this.localPeerId,
      name: os.hostname(),
      address: this.getLocalIPAddress(),
      port: this.discoveryPort,
      capabilities: {
        maxCpu: cpus.length,
        maxMemory: Math.floor(totalMemory / (1024 * 1024)),
        availableMemory: Math.floor(freeMemory / (1024 * 1024)),
        status: 'online',
      },
      lastSeen: Date.now(),
    };
  }

  // 获取本地 IP 地址
  private getLocalIPAddress(): string {
    const networkInterfaces = os.networkInterfaces();
    for (const name of Object.keys(networkInterfaces)) {
      const iface = networkInterfaces[name];
      if (iface) {
        for (const info of iface) {
          if (info.family === 'IPv4' && !info.internal) {
            return info.address;
          }
        }
      }
    }
    return '127.0.0.1';
  }

  // 启动 P2P 服务
  async start(port: number = 4280): Promise<void> {
    this.discoveryPort = port;

    // 创建 HTTP 服务器
    this.httpServer = createServer();

    // 创建 Socket.IO 服务器
    this.io = new SocketServer(this.httpServer, {
      cors: {
        origin: '*',
        methods: ['GET', 'POST'],
      },
      path: '/p2p',
    });

    // 设置 Socket.IO 事件处理
    this.setupSocketHandlers();

    // 启动 HTTP 服务器
    await new Promise<void>((resolve) => {
      this.httpServer!.listen(port, () => {
        console.log(`📡 P2P Compute Service started on port ${port}`);
        resolve();
      });
    });

    // 注册到 Redis 进行跨机器发现
    await this.registerToDiscovery();

    // 开始广播自己
    this.startBroadcast();
  }

  // 设置 Socket 处理程序
  private setupSocketHandlers(): void {
    if (!this.io) return;

    this.io.on('connection', (socket) => {
      console.log(`🔗 New P2P connection: ${socket.id}`);

      // 设备连接
      socket.on('peer:register', (peerInfo: PeerInfo) => {
        this.handlePeerRegister(socket.id, peerInfo);
      });

      // 设备断开
      socket.on('disconnect', () => {
        this.handlePeerDisconnect(socket.id);
      });

      // 任务请求
      socket.on('task:request', (task: ComputeTask) => {
        this.handleTaskRequest(socket.id, task);
      });

      // 任务结果
      socket.on('task:result', (result: TaskResult) => {
        this.handleTaskResult(result);
      });

      // 心跳
      socket.on('peer:heartbeat', (peerId: string) => {
        this.handleHeartbeat(peerId);
      });

      // 资源更新
      socket.on('resource:update', (data: { peerId: string; capabilities: PeerInfo['capabilities'] }) => {
        this.handleResourceUpdate(data);
      });
    });
  }

  // 处理设备注册
  private handlePeerRegister(socketId: string, peerInfo: PeerInfo): void {
    peerInfo.lastSeen = Date.now();
    peerInfo.capabilities.status = 'online';
    this.peers.set(peerInfo.id, peerInfo);

    // 通知其他设备
    this.io?.emit('peer:new', peerInfo);

    this.emit('peer:registered', peerInfo);
    console.log(`✅ Peer registered: ${peerInfo.name} (${peerInfo.address})`);
  }

  // 处理设备断开
  private handlePeerDisconnect(socketId: string): void {
    // 找到断开的设备
    for (const [id, peer] of this.peers.entries()) {
      // 通过 socketId 映射 (实际实现需要保存映射)
      peer.capabilities.status = 'offline';
      this.emit('peer:disconnected', peer);
    }
  }

  // 处理任务请求
  private handleTaskRequest(peerId: string, task: ComputeTask): void {
    this.tasks.set(task.id, task);
    this.emit('task:received', task);

    // 寻找最佳设备
    const bestPeer = this.findBestPeer(task);

    if (bestPeer) {
      this.assignTask(task.id, bestPeer.id);
    } else {
      // 本地执行
      this.assignTask(task.id, this.localPeerId);
    }
  }

  // 处理任务结果
  private handleTaskResult(result: TaskResult): void {
    const task = this.tasks.get(result.taskId);

    if (task) {
      task.status = result.success ? 'completed' : 'failed';
      task.result = result.result;
      task.error = result.error;
      task.completedAt = Date.now();

      if (result.success) {
        this.emit('task:completed', { task, result });
      } else {
        this.emit('task:failed', { task, error: result.error });
      }
    }
  }

  // 处理心跳
  private handleHeartbeat(peerId: string): void {
    const peer = this.peers.get(peerId);
    if (peer) {
      peer.lastSeen = Date.now();
    }
  }

  // 处理资源更新
  private handleResourceUpdate(data: { peerId: string; capabilities: PeerInfo['capabilities'] }): void {
    const peer = this.peers.get(data.peerId);
    if (peer) {
      peer.capabilities = data.capabilities;
    }
  }

  // 寻找最佳设备
  private findBestPeer(task: ComputeTask): PeerInfo | null {
    const availablePeers = Array.from(this.peers.values())
      .filter((p) => p.capabilities.status === 'online')
      .filter((p) => p.id !== this.localPeerId);

    if (availablePeers.length === 0) {
      return null;
    }

    // 根据任务优先级选择
    if (task.priority === 'high') {
      // 高优先级：选择负载最低的
      return availablePeers.sort(
        (a, b) => a.capabilities.availableMemory - b.capabilities.availableMemory
      )[0];
    }

    // 正常/低优先级：随机选择可用设备
    return availablePeers[Math.floor(Math.random() * availablePeers.length)];
  }

  // 分配任务
  private async assignTask(taskId: string, peerId: string): Promise<void> {
    const task = this.tasks.get(taskId);
    if (!task) return;

    task.status = 'assigned';
    task.assignedTo = peerId;

    if (peerId === this.localPeerId) {
      // 本地执行
      this.executeLocally(task);
    } else {
      // 发送给远程设备
      const peer = this.peers.get(peerId);
      if (peer) {
        this.io?.emit('task:execute', { peerId, task });
      }
    }
  }

  // 本地执行任务
  private async executeLocally(task: ComputeTask): Promise<void> {
    task.status = 'running';
    task.startedAt = Date.now();

    this.emit('task:started', task);

    try {
      // 模拟任务执行
      await new Promise((resolve) => setTimeout(resolve, 1000));

      const result: TaskResult = {
        taskId: task.id,
        success: true,
        result: { message: 'Task executed locally' },
        duration: Date.now() - task.startedAt!,
        workerId: this.localPeerId,
      };

      this.handleTaskResult(result);
    } catch (error) {
      this.handleTaskResult({
        taskId: task.id,
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        duration: 0,
        workerId: this.localPeerId,
      });
    }
  }

  // 注册到发现服务 (Redis)
  private async registerToDiscovery(): Promise<void> {
    const key = `p2p:peer:${this.localPeerId}`;
    await redis.set(key, JSON.stringify(this.localPeerInfo), {
      EX: 60, // 60秒过期，需要心跳维持
    });
  }

  // 开始广播
  private startBroadcast(): void {
    // 定期更新资源状态
    setInterval(() => {
      this.updateLocalResources();
      this.registerToDiscovery();
    }, 10000);

    // 定期检查设备状态
    setInterval(() => {
      this.checkPeersStatus();
    }, 30000);
  }

  // 更新本地资源
  private updateLocalResources(): void {
    const cpus = os.cpus();
    const freeMemory = os.freemem();

    this.localPeerInfo.capabilities.availableMemory = Math.floor(freeMemory / (1024 * 1024));
    this.localPeerInfo.lastSeen = Date.now();

    // 广播资源更新
    this.io?.emit('resource:update', {
      peerId: this.localPeerId,
      capabilities: this.localPeerInfo.capabilities,
    });
  }

  // 检查设备状态
  private checkPeersStatus(): void {
    const now = Date.now();

    for (const [id, peer] of this.peers.entries()) {
      if (now - peer.lastSeen > 60000) {
        // 超过60秒没有响应，标记为离线
        peer.capabilities.status = 'offline';
        this.emit('peer:timeout', peer);
      }
    }
  }

  // 提交任务
  async submitTask(task: Omit<ComputeTask, 'id' | 'status' | 'createdAt'>): Promise<string> {
    const fullTask: ComputeTask = {
      ...task,
      id: crypto.randomBytes(8).toString('hex'),
      status: 'pending',
      createdAt: Date.now(),
    };

    this.tasks.set(fullTask.id, fullTask);
    this.handleTaskRequest(this.localPeerId, fullTask);

    return fullTask.id;
  }

  // 获取任务状态
  getTaskStatus(taskId: string): ComputeTask | undefined {
    return this.tasks.get(taskId);
  }

  // 获取所有设备
  getPeers(): PeerInfo[] {
    return Array.from(this.peers.values());
  }

  // 获取本地设备信息
  getLocalPeerInfo(): PeerInfo {
    return this.localPeerInfo;
  }

  // 停止服务
  async stop(): Promise<void> {
    // 移除 Redis 注册
    await redis.del(`p2p:peer:${this.localPeerId}`);

    // 关闭服务器
    if (this.httpServer) {
      await new Promise<void>((resolve) => {
        this.httpServer!.close(() => resolve());
      });
    }

    if (this.io) {
      this.io.close();
    }

    console.log('🛑 P2P Compute Service stopped');
  }
}

// 导出单例
export const p2pComputeService = new P2PComputeService();

export default p2pComputeService;
