import { useState, useEffect, useRef } from 'react';
import {
  Cpu,
  Zap,
  Cloud,
  Shield,
  Command,
  Store,
  Layers,
  Smartphone,
  Key,
  Globe,
  Server,
  Code,
  CheckCircle,
  ArrowRight,
  Github,
  Twitter,
  Download,
  ChevronRight,
  Box,
  Workflow,
  Link2,
  Palette,
  Gauge,
  RefreshCw,
  Lock,
  Monitor,
  Terminal,
  FileSearch,
  Mail,
  GitBranch,
  Search,
  X,
  Play,
  Loader2,
  Sparkles,
  Database,
  FileText,
  Calendar,
  MessageSquare,
  Music,
  Image,
  Video,
  CreditCard,
  Settings,
  Users,
  BarChart3,
  Bot,
  Wand2,
  Eye,
  Pause,
  Check,
  AlertCircle,
  Folder,
  Terminal as TerminalIcon,
  FileJson,
  Regex,
  Table,
  Send,
  Slack,
  Youtube,
  TrendingUp,
  DollarSign,
  Calculator,
  PieChart,
  Newspaper,
  Book,
  Figma,
  PenTool,
  Scan,
  Mic,
  Film,
  QrCode,
  Layout,
  Palette as PaletteIcon,
  FolderOpen,
  Clock,
  Wifi,
  type LucideIcon,
  Languages,
  Globe2,
  Server as ServerIcon,
  Star,
  Heart,
  Filter,
  User,
  LogIn,
  LogOut,
  Menu,
  XCircle,
  HelpCircle,
  CreditCard as PricingIcon,
  MapPin,
  ChevronDown,
  ExternalLink,
  ThumbsUp,
  Eye as ViewIcon
} from 'lucide-react';

// Network icon helper
const Network = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <circle cx="12" cy="5" r="3" />
    <circle cx="5" cy="19" r="3" />
    <circle cx="19" cy="19" r="3" />
    <line x1="12" y1="8" x2="5" y2="16" />
    <line x1="12" y1="8" x2="19" y2="16" />
  </svg>
);

// Briefcase icon helper
const Briefcase = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
    <rect x="2" y="7" width="20" height="14" rx="2" />
    <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />
  </svg>
);

// Related auth types mapping
const relatedAuthTypes: Record<string, string[]> = {
  git: ['git', 'pr', 'terminal'],
  email: ['email', 'slack', 'calendar'],
  notion: ['notion', 'calendar'],
  stock: ['stock', 'crypto', 'kpi'],
  figma: ['figma', 'image'],
};

// Enhanced Types
interface Skill {
  id: string;
  name: string;
  nameEn: string;
  description: string;
  icon: LucideIcon;
  category: 'dev' | 'office' | 'research' | 'business' | 'design';
  requiresAuth: boolean;
  role: string[];
  status: 'idle' | 'waking' | 'active';
  memory: string;
  rating: number;
  downloads: number;
  isFavorite: boolean;
  version: string;
  author: string;
}

interface Command {
  id: string;
  label: string;
  icon: React.ReactNode;
  category: string;
}

interface LogEntry {
  id: number;
  message: string;
  type: 'info' | 'success' | 'error' | 'processing';
  timestamp: number;
}

interface User {
  id: string;
  name: string;
  email: string;
  avatar: string;
  plan: 'free' | 'pro' | 'enterprise';
}

// 40 Skills Data with enhanced info
const allSkillsData: Skill[] = [
  // 开发与代码工程 (8 skills)
  { id: 'git', name: 'Git助手', nameEn: 'Git-Commit', description: '自动分析代码差异并撰写Commit Message', icon: GitBranch, category: 'dev', requiresAuth: true, role: ['developer'], status: 'idle', memory: '0MB', rating: 4.8, downloads: 12500, isFavorite: false, version: '1.2.0', author: 'AgentHub Team' },
  { id: 'review', name: '代码审查', nameEn: 'Code-Reviewer', description: '按照指定风格指南审计代码漏洞', icon: Search, category: 'dev', requiresAuth: false, role: ['developer'], status: 'idle', memory: '0MB', rating: 4.6, downloads: 8200, isFavorite: false, version: '1.0.5', author: 'AgentHub Team' },
  { id: 'terminal', name: '终端执行', nameEn: 'Terminal-Executor', description: '安全受控地执行本地终端命令', icon: TerminalIcon, category: 'dev', requiresAuth: true, role: ['developer'], status: 'idle', memory: '0MB', rating: 4.9, downloads: 15800, isFavorite: false, version: '2.1.0', author: 'AgentHub Team' },
  { id: 'pr', name: 'PR自动化', nameEn: 'PR-Automator', description: '自动创建GitHub Pull Request', icon: GitBranch, category: 'dev', requiresAuth: true, role: ['developer'], status: 'idle', memory: '0MB', rating: 4.7, downloads: 9400, isFavorite: false, version: '1.3.2', author: 'AgentHub Team' },
  { id: 'test', name: '测试运行', nameEn: 'Test-Runner', description: '自动识别项目测试框架并运行测试', icon: CheckCircle, category: 'dev', requiresAuth: false, role: ['developer'], status: 'idle', memory: '0MB', rating: 4.5, downloads: 7600, isFavorite: false, version: '1.1.0', author: 'AgentHub Team' },
  { id: 'env', name: '环境配置', nameEn: 'Environment-Setup', description: '自动安装项目所需的语言环境', icon: Settings, category: 'dev', requiresAuth: false, role: ['developer'], status: 'idle', memory: '0MB', rating: 4.4, downloads: 11000, isFavorite: false, version: '1.4.1', author: 'AgentHub Team' },
  { id: 'doc', name: '文档生成', nameEn: 'Doc-Generator', description: '扫描代码逻辑并自动生成API文档', icon: FileText, category: 'dev', requiresAuth: false, role: ['developer'], status: 'idle', memory: '0MB', rating: 4.3, downloads: 6800, isFavorite: false, version: '1.0.8', author: 'AgentHub Team' },
  { id: 'sql', name: 'SQL专家', nameEn: 'SQL-Expert', description: '连接数据库，将自然语言转为查询', icon: Database, category: 'dev', requiresAuth: true, role: ['developer', 'business'], status: 'idle', memory: '0MB', rating: 4.8, downloads: 13200, isFavorite: false, version: '2.0.0', author: 'AgentHub Team' },

  // 自动化办公与文档 (8 skills)
  { id: 'pdf', name: 'PDF工具箱', nameEn: 'PDF-Toolkit', description: '提取PDF文本、表格，支持合并拆分', icon: FileText, category: 'office', requiresAuth: false, role: ['office', 'business'], status: 'idle', memory: '0MB', rating: 4.6, downloads: 18900, isFavorite: false, version: '1.5.0', author: 'AgentHub Team' },
  { id: 'excel', name: 'Excel分析', nameEn: 'XLSX-Analyzer', description: '处理Excel公式，数据透视并生成结论', icon: Table, category: 'office', requiresAuth: false, role: ['office', 'business'], status: 'idle', memory: '0MB', rating: 4.7, downloads: 22100, isFavorite: false, version: '2.1.0', author: 'AgentHub Team' },
  { id: 'word', name: 'Word编辑', nameEn: 'Docx-Editor', description: '自动撰写Word文档，支持修订模式', icon: FileText, category: 'office', requiresAuth: false, role: ['office'], status: 'idle', memory: '0MB', rating: 4.5, downloads: 14500, isFavorite: false, version: '1.3.0', author: 'AgentHub Team' },
  { id: 'ppt', name: 'PPT制作', nameEn: 'PPT-Architect', description: '根据大纲自动生成PowerPoint页面', icon: Layout, category: 'office', requiresAuth: false, role: ['office'], status: 'idle', memory: '0MB', rating: 4.8, downloads: 19800, isFavorite: false, version: '1.8.0', author: 'AgentHub Team' },
  { id: 'email', name: '邮件管理', nameEn: 'Email-Manager', description: '接入Gmail/Outlook，自动分类摘要', icon: Mail, category: 'office', requiresAuth: true, role: ['office'], status: 'idle', memory: '0MB', rating: 4.4, downloads: 11200, isFavorite: false, version: '1.2.0', author: 'AgentHub Team' },
  { id: 'notion', name: 'Notion同步', nameEn: 'Notion-Sync', description: '读写Notion页面，同步知识库', icon: Database, category: 'office', requiresAuth: true, role: ['office', 'research'], status: 'idle', memory: '0MB', rating: 4.7, downloads: 16700, isFavorite: false, version: '1.6.0', author: 'AgentHub Team' },
  { id: 'slack', name: 'Slack机器人', nameEn: 'Slack-Bot', description: '监控群聊信息并AI总结推送', icon: MessageSquare, category: 'office', requiresAuth: true, role: ['office'], status: 'idle', memory: '0MB', rating: 4.3, downloads: 8900, isFavorite: false, version: '1.1.0', author: 'AgentHub Team' },
  { id: 'calendar', name: '日历同步', nameEn: 'Calendar-Sync', description: '自动扫描日程冲突并重新排程', icon: Calendar, category: 'office', requiresAuth: true, role: ['office'], status: 'idle', memory: '0MB', rating: 4.5, downloads: 13400, isFavorite: false, version: '1.4.0', author: 'AgentHub Team' },

  // 实时信息与研究 (8 skills)
  { id: 'search', name: '网页搜索', nameEn: 'Brave-Search', description: '隐私优先的实时网页搜索', icon: Search, category: 'research', requiresAuth: false, role: ['research', 'business'], status: 'idle', memory: '0MB', rating: 4.9, downloads: 28500, isFavorite: false, version: '2.0.0', author: 'AgentHub Team' },
  { id: 'crawl', name: '网页爬虫', nameEn: 'Firecrawl', description: '自动爬取网页并转换为Markdown', icon: Globe, category: 'research', requiresAuth: false, role: ['research', 'business'], status: 'idle', memory: '0MB', rating: 4.6, downloads: 15200, isFavorite: false, version: '1.7.0', author: 'AgentHub Team' },
  { id: 'graph', name: '知识图谱', nameEn: 'Knowledge-Graph', description: '构建思维导图和实体关联图', icon: Network, category: 'research', requiresAuth: false, role: ['research'], status: 'idle', memory: '0MB', rating: 4.7, downloads: 9800, isFavorite: false, version: '1.2.0', author: 'AgentHub Team' },
  { id: 'arxiv', name: '论文探索', nameEn: 'Arxiv-Explorer', description: '搜索并总结最新科研论文', icon: Book, category: 'research', requiresAuth: false, role: ['research'], status: 'idle', memory: '0MB', rating: 4.8, downloads: 7400, isFavorite: false, version: '1.0.0', author: 'AgentHub Team' },
  { id: 'news', name: '新闻聚合', nameEn: 'News-Aggregator', description: '针对关键词监控全球新闻动态', icon: Newspaper, category: 'research', requiresAuth: false, role: ['research', 'business'], status: 'idle', memory: '0MB', rating: 4.5, downloads: 11600, isFavorite: false, version: '1.3.0', author: 'AgentHub Team' },
  { id: 'translate', name: '翻译助手', nameEn: 'Text-Refiner', description: '多语言润色、翻译及风格迁移', icon: Languages, category: 'research', requiresAuth: false, role: ['office', 'research'], status: 'idle', memory: '0MB', rating: 4.9, downloads: 24300, isFavorite: false, version: '2.2.0', author: 'AgentHub Team' },
  { id: 'weather', name: '天气数据', nameEn: 'Weather-API', description: '获取全球城市天气信息', icon: Cloud, category: 'research', requiresAuth: false, role: ['research'], status: 'idle', memory: '0MB', rating: 4.4, downloads: 8700, isFavorite: false, version: '1.1.0', author: 'AgentHub Team' },
  { id: 'wiki', name: '维基百科', nameEn: 'Wikipedia', description: '快速查询维基百科内容', icon: Book, category: 'research', requiresAuth: false, role: ['research'], status: 'idle', memory: '0MB', rating: 4.6, downloads: 10200, isFavorite: false, version: '1.0.5', author: 'AgentHub Team' },

  // 商业与量化分析 (8 skills)
  { id: 'stock', name: '股票监控', nameEn: 'Stock-Monitor', description: '获取实时股市和加密货币数据', icon: TrendingUp, category: 'business', requiresAuth: true, role: ['business'], status: 'idle', memory: '0MB', rating: 4.8, downloads: 19800, isFavorite: false, version: '2.1.0', author: 'AgentHub Team' },
  { id: 'crypto', name: '加密监控', nameEn: 'Crypto-Whale-Tracker', description: '监控区块链大额转账异动', icon: DollarSign, category: 'business', requiresAuth: true, role: ['business'], status: 'idle', memory: '0MB', rating: 4.7, downloads: 14500, isFavorite: false, version: '1.5.0', author: 'AgentHub Team' },
  { id: 'finance', name: '财务建模', nameEn: 'Financial-Modeling', description: '自动构建DCF现金流折现模型', icon: Calculator, category: 'business', requiresAuth: false, role: ['business'], status: 'idle', memory: '0MB', rating: 4.6, downloads: 9200, isFavorite: false, version: '1.2.0', author: 'AgentHub Team' },
  { id: 'competitor', name: '竞品分析', nameEn: 'Competitor-Analyzer', description: '抓取竞品官网输出差异化报告', icon: Search, category: 'business', requiresAuth: false, role: ['business'], status: 'idle', memory: '0MB', rating: 4.5, downloads: 12800, isFavorite: false, version: '1.4.0', author: 'AgentHub Team' },
  { id: 'sentiment', name: '情感分析', nameEn: 'Consumer-Insight', description: '分析社交媒体评论提取用户痛点', icon: MessageSquare, category: 'business', requiresAuth: false, role: ['business'], status: 'idle', memory: '0MB', rating: 4.4, downloads: 8100, isFavorite: false, version: '1.1.0', author: 'AgentHub Team' },
  { id: 'ad', name: '广告文案', nameEn: 'Ad-Copy-Generator', description: '针对社媒平台生成高转化营销文案', icon: PenTool, category: 'business', requiresAuth: false, role: ['business'], status: 'idle', memory: '0MB', rating: 4.7, downloads: 16500, isFavorite: false, version: '1.8.0', author: 'AgentHub Team' },
  { id: 'seo', name: 'SEO分析', nameEn: 'SEO-Analyzer', description: '分析网站SEO状况并给出建议', icon: TrendingUp, category: 'business', requiresAuth: false, role: ['business'], status: 'idle', memory: '0MB', rating: 4.6, downloads: 13900, isFavorite: false, version: '1.3.0', author: 'AgentHub Team' },
  { id: 'kpi', name: 'KPI仪表盘', nameEn: 'KPI-Dashboard', description: '聚合多数据源生成KPI看板', icon: PieChart, category: 'business', requiresAuth: true, role: ['business'], status: 'idle', memory: '0MB', rating: 4.8, downloads: 11200, isFavorite: false, version: '1.6.0', author: 'AgentHub Team' },

  // UI/UX与多媒体 (8 skills)
  { id: 'figma', name: 'Figma转代码', nameEn: 'Figma-to-Code', description: '将Figma设计稿直接转换为代码', icon: Figma, category: 'design', requiresAuth: true, role: ['design'], status: 'idle', memory: '0MB', rating: 4.9, downloads: 22400, isFavorite: false, version: '2.0.0', author: 'AgentHub Team' },
  { id: 'remotion', name: '视频生成', nameEn: 'Remotion-Video', description: '通过编写代码自动生成短视频', icon: Video, category: 'design', requiresAuth: false, role: ['design'], status: 'idle', memory: '0MB', rating: 4.5, downloads: 7800, isFavorite: false, version: '1.2.0', author: 'AgentHub Team' },
  { id: 'canvas', name: 'Canvas设计', nameEn: 'Canvas-Designer', description: '使用Canvas API生成信息图', icon: PenTool, category: 'design', requiresAuth: false, role: ['design'], status: 'idle', memory: '0MB', rating: 4.4, downloads: 6500, isFavorite: false, version: '1.0.0', author: 'AgentHub Team' },
  { id: 'image', name: '图片生成', nameEn: 'Image-Generator', description: '调用DALL-E接口生成高质量配图', icon: Image, category: 'design', requiresAuth: true, role: ['design', 'business'], status: 'idle', memory: '0MB', rating: 4.9, downloads: 31200, isFavorite: false, version: '2.3.0', author: 'AgentHub Team' },
  { id: 'svg', name: 'SVG图标', nameEn: 'SVG-Icon-Master', description: '自动绘制符合UI规范的SVG图标', icon: PenTool, category: 'design', requiresAuth: false, role: ['design'], status: 'idle', memory: '0MB', rating: 4.6, downloads: 9400, isFavorite: false, version: '1.4.0', author: 'AgentHub Team' },
  { id: 'ocr', name: 'OCR识别', nameEn: 'Image-OCR', description: '从图片中提取文字和内容', icon: Scan, category: 'design', requiresAuth: false, role: ['office', 'design'], status: 'idle', memory: '0MB', rating: 4.7, downloads: 18700, isFavorite: false, version: '1.5.0', author: 'AgentHub Team' },
  { id: 'audio', name: '语音转文字', nameEn: 'Audio-to-Text', description: '将音频文件转录为文本', icon: Mic, category: 'design', requiresAuth: false, role: ['office', 'design'], status: 'idle', memory: '0MB', rating: 4.6, downloads: 14300, isFavorite: false, version: '1.3.0', author: 'AgentHub Team' },
  { id: 'qrcode', name: '二维码生成', nameEn: 'QR-Code-Gen', description: '快速生成各种样式的二维码', icon: QrCode, category: 'design', requiresAuth: false, role: ['office', 'business'], status: 'idle', memory: '0MB', rating: 4.3, downloads: 9600, isFavorite: false, version: '1.0.0', author: 'AgentHub Team' },
];

// Navigation Component
const Navigation = ({ onOpenLogin, onOpenSettings, isLoggedIn, user }: {
  onOpenLogin: () => void;
  onOpenSettings: () => void;
  isLoggedIn: boolean;
  user: User | null;
}) => {
  const [scrolled, setScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 50);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navItems = [
    { label: '演示', href: '#demo' },
    { label: '技能宇宙', href: '#ecosystem' },
    { label: '技能商店', href: '#store' },
    { label: '定价', href: '#pricing' },
    { label: 'FAQ', href: '#faq' },
    { label: '路线图', href: '#roadmap' },
  ];

  return (
    <nav className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
      scrolled ? 'glass py-3' : 'bg-transparent py-5'
    }`}>
      <div className="container mx-auto px-6 flex items-center justify-between">
        <a href="#" className="flex items-center space-x-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-neon-purple to-neon-cyan flex items-center justify-center">
            <Cpu className="w-6 h-6 text-white" />
          </div>
          <span className="text-xl font-bold text-white">AgentHub</span>
        </a>

        <div className="hidden md:flex items-center space-x-8">
          {navItems.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="text-gray-300 hover:text-white transition-colors duration-200"
            >
              {item.label}
            </a>
          ))}
        </div>

        <div className="hidden md:flex items-center space-x-4">
          {isLoggedIn && user ? (
            <>
              <button
                onClick={onOpenSettings}
                className="p-2 text-gray-300 hover:text-white transition-colors"
              >
                <Settings className="w-5 h-5" />
              </button>
              <div className="flex items-center space-x-3">
                <div className="w-8 h-8 rounded-full bg-gradient-to-r from-neon-purple to-neon-cyan flex items-center justify-center text-white font-medium text-sm">
                  {user.name.charAt(0)}
                </div>
                <span className="text-white text-sm">{user.name}</span>
                <span className="px-2 py-0.5 bg-neon-purple/30 rounded text-xs text-neon-purple capitalize">{user.plan}</span>
              </div>
            </>
          ) : (
            <>
              <button
                onClick={onOpenLogin}
                className="text-gray-300 hover:text-white transition-colors"
              >
                登录
              </button>
              <button
                onClick={onOpenLogin}
                className="px-5 py-2.5 bg-gradient-to-r from-neon-purple to-neon-cyan rounded-lg text-white font-medium hover:opacity-90 transition-opacity glow-purple"
              >
                开始使用
              </button>
            </>
          )}
        </div>

        <button
          className="md:hidden text-white"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
        >
          <div className="w-6 h-6 flex flex-col justify-center space-y-1.5">
            <span className={`block h-0.5 bg-white transition-transform ${mobileMenuOpen ? 'rotate-45 translate-y-2' : ''}`}></span>
            <span className={`block h-0.5 bg-white transition-opacity ${mobileMenuOpen ? 'opacity-0' : ''}`}></span>
            <span className={`block h-0.5 bg-white transition-transform ${mobileMenuOpen ? '-rotate-45 -translate-y-2' : ''}`}></span>
          </div>
        </button>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden glass absolute top-full left-0 right-0 p-6 space-y-4">
          {navItems.map((item) => (
            <a
              key={item.label}
              href={item.href}
              className="block text-gray-300 hover:text-white transition-colors"
              onClick={() => setMobileMenuOpen(false)}
            >
              {item.label}
            </a>
          ))}
          <button
            onClick={onOpenLogin}
            className="w-full px-5 py-2.5 bg-gradient-to-r from-neon-purple to-neon-cyan rounded-lg text-white font-medium"
          >
            开始使用
          </button>
        </div>
      )}
    </nav>
  );
};

// Command Bar Component
const CommandBar = ({ isOpen, onClose, onExecute }: {
  isOpen: boolean;
  onClose: () => void;
  onExecute: (cmd: string) => void;
}) => {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Skill[]>([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const commands = [
    { id: 'search', label: '搜索技能', icon: <Search className="w-4 h-4" />, action: () => handleSearch() },
    { id: 'stock', label: '查特斯拉股价', icon: <TrendingUp className="w-4 h-4" />, action: () => onExecute('查特斯拉股价并分析') },
    { id: 'git', label: '提交代码', icon: <GitBranch className="w-4 h-4" />, action: () => onExecute('帮我提交代码') },
    { id: 'ppt', label: '制作PPT', icon: <Layout className="w-4 h-4" />, action: () => onExecute('生成季度汇报PPT') },
    { id: 'translate', label: '翻译文本', icon: <Languages className="w-4 h-4" />, action: () => onExecute('翻译这段英文') },
  ];

  useEffect(() => {
    if (isOpen && inputRef.current) {
      inputRef.current.focus();
    }
  }, [isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        if (!isOpen) {
          // This would open the command bar from parent
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  const handleSearch = () => {
    if (query.trim()) {
      const filtered = allSkillsData.filter(s =>
        s.name.toLowerCase().includes(query.toLowerCase()) ||
        s.nameEn.toLowerCase().includes(query.toLowerCase()) ||
        s.description.includes(query)
      );
      setResults(filtered.slice(0, 5));
    } else {
      setResults([]);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex(prev => Math.min(prev + 1, results.length - 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex(prev => Math.max(prev - 1, 0));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (results[selectedIndex]) {
        onExecute(`使用${results[selectedIndex].name}技能`);
      } else if (query.trim()) {
        onExecute(query);
      }
      onClose();
    } else if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-24">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative w-full max-w-2xl mx-4 glass rounded-2xl overflow-hidden animate-fade-in">
        <div className="flex items-center px-4 py-3 border-b border-white/10">
          <Search className="w-5 h-5 text-gray-400 mr-3" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => { setQuery(e.target.value); handleSearch(); }}
            onKeyDown={handleKeyDown}
            placeholder="输入命令或搜索技能..."
            className="flex-1 bg-transparent text-white placeholder-gray-500 outline-none text-lg"
          />
          <kbd className="px-2 py-1 bg-surface-light rounded text-xs text-gray-400">ESC</kbd>
        </div>

        <div className="max-h-96 overflow-y-auto">
          {results.length > 0 ? (
            <div className="p-2">
              <div className="text-xs text-gray-500 px-3 py-2">搜索结果</div>
              {results.map((skill, index) => (
                <button
                  key={skill.id}
                  onClick={() => { onExecute(`使用${skill.name}`); onClose(); }}
                  className={`w-full flex items-center space-x-3 px-3 py-2 rounded-lg transition-colors ${
                    index === selectedIndex ? 'bg-neon-purple/20 text-white' : 'text-gray-300 hover:bg-white/5'
                  }`}
                >
                  <div className="w-8 h-8 rounded-lg bg-neon-purple/20 flex items-center justify-center text-neon-purple">
                    <skill.icon className="w-4 h-4" />
                  </div>
                  <div className="flex-1 text-left">
                    <div className="text-sm font-medium">{skill.name}</div>
                    <div className="text-xs text-gray-500">{skill.description}</div>
                  </div>
                  <div className="flex items-center space-x-1 text-gray-500">
                    <Star className="w-3 h-3 text-yellow-500" />
                    <span className="text-xs">{skill.rating}</span>
                  </div>
                </button>
              ))}
            </div>
          ) : (
            <div className="p-2">
              <div className="text-xs text-gray-500 px-3 py-2">快捷命令</div>
              {commands.map((cmd) => (
                <button
                  key={cmd.id}
                  onClick={() => { cmd.action(); onClose(); }}
                  className="w-full flex items-center space-x-3 px-3 py-2 rounded-lg text-gray-300 hover:bg-white/5 transition-colors"
                >
                  <div className="w-8 h-8 rounded-lg bg-surface-light flex items-center justify-center text-gray-400">
                    {cmd.icon}
                  </div>
                  <span className="text-sm">{cmd.label}</span>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="px-4 py-2 border-t border-white/10 flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center space-x-4">
            <span><kbd className="px-1.5 py-0.5 bg-surface-light rounded">↑↓</kbd> 导航</span>
            <span><kbd className="px-1.5 py-0.5 bg-surface-light rounded">Enter</kbd> 执行</span>
          </div>
          <span>按 <kbd className="px-1.5 py-0.5 bg-surface-light rounded">Cmd+K</kbd> 打开命令栏</span>
        </div>
      </div>
    </div>
  );
};

// Skill Detail Modal
const SkillDetailModal = ({ skill, onClose, onToggleFavorite }: {
  skill: Skill;
  onClose: () => void;
  onToggleFavorite: (id: string) => void;
}) => {
  const [activeTab, setActiveTab] = useState<'overview' | 'code' | 'dependencies'>('overview');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative glass rounded-2xl max-w-2xl w-full mx-4 max-h-[90vh] overflow-hidden animate-fade-in">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white z-10"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="p-6 border-b border-white/10">
          <div className="flex items-start space-x-4">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-neon-purple to-neon-cyan flex items-center justify-center text-white">
              <skill.icon className="w-8 h-8" />
            </div>
            <div className="flex-1">
              <div className="flex items-center space-x-3">
                <h3 className="text-xl font-bold text-white">{skill.name}</h3>
                <span className="px-2 py-0.5 bg-surface-light rounded text-xs text-gray-400">v{skill.version}</span>
              </div>
              <p className="text-gray-400 text-sm mt-1">{skill.description}</p>
              <div className="flex items-center space-x-4 mt-3">
                <div className="flex items-center space-x-1">
                  <Star className="w-4 h-4 text-yellow-500" />
                  <span className="text-white text-sm">{skill.rating}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <Download className="w-4 h-4 text-gray-400" />
                  <span className="text-gray-400 text-sm">{skill.downloads.toLocaleString()}</span>
                </div>
                <div className="flex items-center space-x-1">
                  <User className="w-4 h-4 text-gray-400" />
                  <span className="text-gray-400 text-sm">{skill.author}</span>
                </div>
              </div>
            </div>
            <button
              onClick={() => onToggleFavorite(skill.id)}
              className="p-2 hover:bg-white/10 rounded-lg transition-colors"
            >
              <Heart
                className={`w-6 h-6 ${skill.isFavorite ? 'text-red-500 fill-red-500' : 'text-gray-400'}`}
              />
            </button>
          </div>
        </div>

        <div className="flex border-b border-white/10">
          {(['overview', 'code', 'dependencies'] as const).map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-3 text-sm font-medium transition-colors ${
                activeTab === tab
                  ? 'text-neon-purple border-b-2 border-neon-purple'
                  : 'text-gray-400 hover:text-white'
              }`}
            >
              {tab === 'overview' ? '概述' : tab === 'code' ? '代码示例' : '依赖'}
            </button>
          ))}
        </div>

        <div className="p-6 max-h-64 overflow-y-auto">
          {activeTab === 'overview' && (
            <div className="space-y-4">
              <div>
                <h4 className="text-white font-medium mb-2">功能特性</h4>
                <ul className="space-y-2 text-gray-400 text-sm">
                  <li className="flex items-center space-x-2">
                    <CheckCircle className="w-4 h-4 text-neon-green" />
                    <span>自动识别用户意图并执行</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <CheckCircle className="w-4 h-4 text-neon-green" />
                    <span>支持自定义配置和参数</span>
                  </li>
                  <li className="flex items-center space-x-2">
                    <CheckCircle className="w-4 h-4 text-neon-green" />
                    <span>实时进度反馈和错误处理</span>
                  </li>
                </ul>
              </div>
              <div>
                <h4 className="text-white font-medium mb-2">使用场景</h4>
                <p className="text-gray-400 text-sm">
                  适用于{skill.role.map(r => {
                    const map: Record<string, string> = { developer: '开发者', office: '办公', business: '商业分析', research: '研究', design: '设计' };
                    return map[r];
                  }).join('、')}场景
                </p>
              </div>
            </div>
          )}
          {activeTab === 'code' && (
            <div className="font-mono text-sm">
              <div className="bg-surface-light rounded-lg p-4 text-gray-300">
                <div className="text-gray-500"># 使用示例</div>
                <div className="mt-2">const agent = new AgentHub();</div>
                <div className="mt-1 text-neon-purple">await agent.use('{skill.id}', {'{'}input: "..."{'}'});</div>
              </div>
            </div>
          )}
          {activeTab === 'dependencies' && (
            <div className="space-y-2 text-sm">
              <div className="flex items-center justify-between py-2 px-3 bg-surface-light rounded">
                <span className="text-gray-300">Node.js</span>
                <span className="text-neon-green">&gt;= 18.0.0</span>
              </div>
              <div className="flex items-center justify-between py-2 px-3 bg-surface-light rounded">
                <span className="text-gray-300">@agenthub/core</span>
                <span className="text-neon-green">^2.0.0</span>
              </div>
              {skill.requiresAuth && (
                <div className="flex items-center justify-between py-2 px-3 bg-surface-light rounded">
                  <span className="text-gray-300">API Key</span>
                  <span className="text-neon-amber">Required</span>
                </div>
              )}
            </div>
          )}
        </div>

        <div className="p-6 border-t border-white/10 flex items-center space-x-4">
          <button className="flex-1 py-3 bg-gradient-to-r from-neon-purple to-neon-cyan rounded-xl text-white font-medium hover:opacity-90 transition-opacity">
            安装技能
          </button>
          <button className="px-4 py-3 glass rounded-xl text-gray-300 hover:bg-white/10 transition-colors">
            <ExternalLink className="w-5 h-5" />
          </button>
        </div>
      </div>
    </div>
  );
};

// Login/Register Modal
const AuthModal = ({ isOpen, onClose, onLogin }: {
  isOpen: boolean;
  onClose: () => void;
  onLogin: (user: User) => void;
}) => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setTimeout(() => {
      onLogin({
        id: '1',
        name: name || email.split('@')[0],
        email,
        avatar: '',
        plan: 'free'
      });
      setIsLoading(false);
      onClose();
    }, 1000);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative glass rounded-2xl p-8 max-w-md w-full mx-4 animate-fade-in">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-400 hover:text-white"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="text-center mb-6">
          <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-neon-purple to-neon-cyan flex items-center justify-center">
            <User className="w-8 h-8 text-white" />
          </div>
          <h3 className="text-2xl font-bold text-white mb-2">
            {isLogin ? '欢迎回来' : '创建账户'}
          </h3>
          <p className="text-gray-400 text-sm">
            {isLogin ? '登录您的AgentHub账户' : '开始使用AI Agent集成平台'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <div>
              <label className="text-gray-400 text-sm mb-2 block">姓名</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="您的姓名"
                className="w-full px-4 py-3 bg-surface-light rounded-xl text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-neon-purple"
              />
            </div>
          )}
          <div>
            <label className="text-gray-400 text-sm mb-2 block">邮箱</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="w-full px-4 py-3 bg-surface-light rounded-xl text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-neon-purple"
            />
          </div>
          <div>
            <label className="text-gray-400 text-sm mb-2 block">密码</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-4 py-3 bg-surface-light rounded-xl text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-neon-purple"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading || !email || !password}
            className="w-full py-3 bg-gradient-to-r from-neon-purple to-neon-cyan rounded-xl text-white font-medium flex items-center justify-center space-x-2 disabled:opacity-50"
          >
            {isLoading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                <span>处理中...</span>
              </>
            ) : (
              <>
                <LogIn className="w-5 h-5" />
                <span>{isLogin ? '登录' : '注册'}</span>
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => setIsLogin(!isLogin)}
            className="text-gray-400 hover:text-white text-sm"
          >
            {isLogin ? '还没有账户？' : '已有账户？'}{' '}
            <span className="text-neon-purple">{isLogin ? '立即注册' : '立即登录'}</span>
          </button>
        </div>

        <div className="mt-6 pt-6 border-t border-white/10">
          <div className="text-center text-gray-500 text-xs mb-4">其他登录方式</div>
          <div className="flex justify-center space-x-4">
            <button className="w-12 h-12 glass rounded-xl flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-colors">
              <Github className="w-5 h-5" />
            </button>
            <button className="w-12 h-12 glass rounded-xl flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-colors">
              <Twitter className="w-5 h-5" />
            </button>
            <button className="w-12 h-12 glass rounded-xl flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-colors">
              <Globe className="w-5 h-5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// Settings Panel
const SettingsPanel = ({ isOpen, onClose, user, onLogout }: {
  isOpen: boolean;
  onClose: () => void;
  user: User | null;
  onLogout: () => void;
}) => {
  const [notifications, setNotifications] = useState(true);
  const [compactMode, setCompactMode] = useState(false);
  const [betaFeatures, setBetaFeatures] = useState(false);
  const [apiKey, setApiKey] = useState('');

  if (!isOpen || !user) return null;

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose}></div>
      <div className="relative w-full max-w-md glass h-full overflow-y-auto animate-slide-in-right">
        <div className="p-6 border-b border-white/10 flex items-center justify-between">
          <h3 className="text-xl font-bold text-white">设置</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Profile Section */}
          <div className="flex items-center space-x-4">
            <div className="w-16 h-16 rounded-full bg-gradient-to-r from-neon-purple to-neon-cyan flex items-center justify-center text-white font-bold text-xl">
              {user.name.charAt(0)}
            </div>
            <div>
              <div className="text-white font-medium">{user.name}</div>
              <div className="text-gray-400 text-sm">{user.email}</div>
              <span className="px-2 py-0.5 bg-neon-purple/30 rounded text-xs text-neon-purple capitalize">{user.plan}</span>
            </div>
          </div>

          {/* API Key Section */}
          <div>
            <label className="text-white font-medium mb-2 block">API Key</label>
            <div className="flex space-x-2">
              <input
                type="password"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                placeholder="sk-..."
                className="flex-1 px-4 py-2 bg-surface-light rounded-xl text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-neon-purple"
              />
              <button className="px-4 py-2 glass rounded-xl text-gray-300 hover:bg-white/10">
                <Eye className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Toggles */}
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-white">通知</div>
                <div className="text-gray-400 text-xs">接收推送通知</div>
              </div>
              <button
                onClick={() => setNotifications(!notifications)}
                className={`w-12 h-6 rounded-full transition-colors ${notifications ? 'bg-neon-purple' : 'bg-surface-light'}`}
              >
                <div className={`w-5 h-5 rounded-full bg-white transform transition-transform ${notifications ? 'translate-x-6' : 'translate-x-0.5'}`} />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="text-white">简洁模式</div>
                <div className="text-gray-400 text-xs">减少界面元素</div>
              </div>
              <button
                onClick={() => setCompactMode(!compactMode)}
                className={`w-12 h-6 rounded-full transition-colors ${compactMode ? 'bg-neon-purple' : 'bg-surface-light'}`}
              >
                <div className={`w-5 h-5 rounded-full bg-white transform transition-transform ${compactMode ? 'translate-x-6' : 'translate-x-0.5'}`} />
              </button>
            </div>

            <div className="flex items-center justify-between">
              <div>
                <div className="text-white">Beta功能</div>
                <div className="text-gray-400 text-xs">体验最新功能</div>
              </div>
              <button
                onClick={() => setBetaFeatures(!betaFeatures)}
                className={`w-12 h-6 rounded-full transition-colors ${betaFeatures ? 'bg-neon-purple' : 'bg-surface-light'}`}
              >
                <div className={`w-5 h-5 rounded-full bg-white transform transition-transform ${betaFeatures ? 'translate-x-6' : 'translate-x-0.5'}`} />
              </button>
            </div>
          </div>

          {/* Logout */}
          <button
            onClick={() => { onLogout(); onClose(); }}
            className="w-full py-3 glass rounded-xl text-red-400 hover:bg-red-500/10 transition-colors flex items-center justify-center space-x-2"
          >
            <LogOut className="w-5 h-5" />
            <span>退出登录</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// FAQ Section
const FAQSection = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const faqs = [
    {
      question: 'AgentHub支持哪些平台？',
      answer: '目前支持macOS、Windows和Linux系统。我们正在开发移动端应用，预计2026年Q2推出。'
    },
    {
      question: '技能是如何保证安全的？',
      answer: '所有技能都在隔离的沙箱环境中运行，采用最小权限原则。技能只能访问用户明确授权的资源。'
    },
    {
      question: '如何自定义技能？',
      answer: '您可以通过编写JavaScript或Python脚本来创建自定义技能。详细的开发文档可在开发者文档中查看。'
    },
    {
      question: '免费版和付费版有什么区别？',
      answer: '免费版每月可使用1000次技能调用，付费版无限制并支持更多高级功能和优先客服支持。'
    },
    {
      question: '数据是如何加密的？',
      answer: '我们使用AES-256加密所有传输和存储的数据，并采用端到端加密确保您的隐私安全。'
    },
    {
      question: '支持团队协作吗？',
      answer: '是的，付费版本支持团队协作功能，包括共享技能库、团队使用统计和协作工作流。'
    }
  ];

  return (
    <section id="faq" className="py-24 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-neon-purple/5 to-transparent"></div>
      <div className="container mx-auto px-6 relative z-10">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-white mb-4">
            常见<span className="gradient-text">问题</span>
          </h2>
          <p className="text-gray-400 max-w-2xl mx-auto">
            关于AgentHub的常见问题解答
          </p>
        </div>

        <div className="max-w-2xl mx-auto space-y-4">
          {faqs.map((faq, index) => (
            <div
              key={index}
              className="glass rounded-xl overflow-hidden"
            >
              <button
                onClick={() => setOpenIndex(openIndex === index ? null : index)}
                className="w-full flex items-center justify-between p-4 text-left"
              >
                <span className="text-white font-medium">{faq.question}</span>
                <ChevronDown className={`w-5 h-5 text-gray-400 transition-transform ${openIndex === index ? 'rotate-180' : ''}`} />
              </button>
              {openIndex === index && (
                <div className="px-4 pb-4 text-gray-400 text-sm animate-fade-in">
                  {faq.answer}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

// Pricing Section
const PricingSection = () => {
  const plans = [
    {
      name: '免费版',
      price: '¥0',
      period: '/月',
      description: '适合个人试用',
      features: [
        '每月1000次技能调用',
        '基础40+技能',
        '社区支持',
        '单设备使用'
      ],
      color: 'from-gray-500 to-gray-600',
      popular: false
    },
    {
      name: '专业版',
      price: '¥99',
      period: '/月',
      description: '适合个人开发者',
      features: [
        '无限技能调用',
        '全部40+技能',
        '优先客服支持',
        '多设备同步',
        '自定义技能',
        'API访问'
      ],
      color: 'from-neon-purple to-neon-cyan',
      popular: true
    },
    {
      name: '企业版',
      price: '¥399',
      period: '/月',
      description: '适合团队和企业',
      features: [
        '专业版全部功能',
        '团队协作',
        '私有部署',
        '专属客户经理',
        'SLA保障',
        '定制开发'
      ],
      color: 'from-neon-amber to-neon-purple',
      popular: false
    }
  ];

  return (
    <section id="pricing" className="py-24 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-neon-cyan/5 to-transparent"></div>
      <div className="container mx-auto px-6 relative z-10">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-white mb-4">
            透明<span className="gradient-text">定价</span>
          </h2>
          <p className="text-gray-400 max-w-2xl mx-auto">
            选择适合您的计划，开始使用AI Agent集成平台
          </p>
        </div>

        <div className="grid md:grid-cols-3 gap-8 max-w-5xl mx-auto">
          {plans.map((plan, index) => (
            <div
              key={index}
              className={`glass rounded-2xl p-8 relative ${
                plan.popular ? 'ring-2 ring-neon-purple scale-105' : ''
              }`}
            >
              {plan.popular && (
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 bg-gradient-to-r from-neon-purple to-neon-cyan rounded-full text-white text-xs font-medium">
                  最受欢迎
                </div>
              )}
              <div className={`w-14 h-14 mx-auto mb-6 rounded-2xl bg-gradient-to-br ${plan.color} flex items-center justify-center text-white`}>
                <PricingIcon className="w-7 h-7" />
              </div>
              <h3 className="text-xl font-bold text-white text-center mb-2">{plan.name}</h3>
              <div className="text-center mb-4">
                <span className="text-4xl font-bold text-white">{plan.price}</span>
                <span className="text-gray-400 text-sm">{plan.period}</span>
              </div>
              <p className="text-gray-400 text-sm text-center mb-6">{plan.description}</p>

              <ul className="space-y-3 mb-8">
                {plan.features.map((feature, i) => (
                  <li key={i} className="flex items-center space-x-2 text-sm text-gray-300">
                    <CheckCircle className="w-4 h-4 text-neon-green flex-shrink-0" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              <button className={`w-full py-3 rounded-xl font-medium transition-all ${
                plan.popular
                  ? 'bg-gradient-to-r from-neon-purple to-neon-cyan text-white hover:opacity-90'
                  : 'glass text-white hover:bg-white/10'
              }`}>
                立即开始
              </button>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

// Roadmap Section
const RoadmapSection = () => {
  const phases = [
    {
      phase: 'Phase 1',
      name: 'MVP发布',
      status: 'completed',
      items: [
        '基础聊天界面',
        '5个核心技能',
        '命令栏快捷启动',
        '技能商店预览'
      ]
    },
    {
      phase: 'Phase 2',
      name: '自动化引擎',
      status: 'in_progress',
      items: [
        'JIT技能静默安装',
        '40+技能完整上线',
        '统一凭证保险库',
        '基础数据分析'
      ]
    },
    {
      phase: 'Phase 3',
      name: '生态系统',
      status: 'planned',
      items: [
        '开发者平台',
        '自定义技能上传',
        '技能评分系统',
        '社区市场'
      ]
    },
    {
      phase: 'Phase 4',
      name: '跨平台协同',
      status: 'planned',
      items: [
        '多设备同步',
        'P2P算力共享',
        '移动端支持',
        '企业级部署'
      ]
    }
  ];

  const statusColors: Record<string, string> = {
    completed: 'bg-neon-green',
    in_progress: 'bg-neon-purple animate-pulse',
    planned: 'bg-gray-500'
  };

  return (
    <section id="roadmap" className="py-24 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-neon-purple/5 to-transparent"></div>
      <div className="container mx-auto px-6 relative z-10">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-white mb-4">
            产品<span className="gradient-text">路线图</span>
          </h2>
          <p className="text-gray-400 max-w-2xl mx-auto">
            了解AgentHub的未来发展规划
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {phases.map((phase, index) => (
            <div key={index} className="glass rounded-2xl p-6">
              <div className="flex items-center justify-between mb-4">
                <span className="text-neon-purple text-sm font-medium">{phase.phase}</span>
                <div className={`w-3 h-3 rounded-full ${statusColors[phase.status]}`} />
              </div>
              <h3 className="text-lg font-bold text-white mb-4">{phase.name}</h3>
              <ul className="space-y-2">
                {phase.items.map((item, i) => (
                  <li key={i} className="flex items-start space-x-2 text-sm text-gray-400">
                    {phase.status === 'completed' ? (
                      <CheckCircle className="w-4 h-4 text-neon-green flex-shrink-0 mt-0.5" />
                    ) : phase.status === 'in_progress' ? (
                      <Loader2 className="w-4 h-4 text-neon-purple animate-spin flex-shrink-0 mt-0.5" />
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-gray-500 flex-shrink-0 mt-0.5" />
                    )}
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

// Skill Ecosystem Component with enhancements
const SkillEcosystem = ({ onOpenDetail }: { onOpenDetail: (skill: Skill) => void }) => {
  const [selectedRole, setSelectedRole] = useState<string>('all');
  const [skills, setSkills] = useState<Skill[]>(allSkillsData);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authType, setAuthType] = useState<string>('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [authToken, setAuthToken] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'rating' | 'downloads' | 'name'>('rating');

  const roles = [
    { id: 'all', label: '全部技能', icon: <Box className="w-4 h-4" />, color: 'from-neon-purple to-neon-cyan' },
    { id: 'developer', label: '开发者模式', icon: <Code className="w-4 h-4" />, color: 'from-cyan-500 to-blue-500' },
    { id: 'office', label: '办公自动化', icon: <Briefcase className="w-4 h-4" />, color: 'from-emerald-500 to-green-500' },
    { id: 'business', label: '商业分析', icon: <BarChart3 className="w-4 h-4" />, color: 'from-amber-500 to-orange-500' },
    { id: 'research', label: '研究调研', icon: <Search className="w-4 h-4" />, color: 'from-purple-500 to-pink-500' },
    { id: 'design', label: '设计创意', icon: <PenTool className="w-4 h-4" />, color: 'from-pink-500 to-rose-500' },
  ];

  const filteredSkills = skills
    .filter(s => selectedRole === 'all' || s.role.includes(selectedRole))
    .filter(s => searchQuery === '' || s.name.includes(searchQuery) || s.nameEn.includes(searchQuery))
    .sort((a, b) => {
      if (sortBy === 'rating') return b.rating - a.rating;
      if (sortBy === 'downloads') return b.downloads - a.downloads;
      return a.name.localeCompare(b.name);
    });

  const wakeUpSkill = (skillId: string) => {
    setSkills(prev => prev.map(s =>
      s.id === skillId ? { ...s, status: 'waking' } : s
    ));

    setTimeout(() => {
      setSkills(prev => prev.map(s =>
        s.id === skillId ? { ...s, status: 'active', memory: '12MB' } : s
      ));
    }, 800);
  };

  const sleepSkill = (skillId: string) => {
    setTimeout(() => {
      setSkills(prev => prev.map(s =>
        s.id === skillId && s.status === 'active' ? { ...s, status: 'idle', memory: '0MB' } : s
      ));
    }, 5000);
  };

  const openAuthModal = (skill: Skill) => {
    setAuthType(skill.id);
    setShowAuthModal(true);
  };

  const handleAuth = () => {
    setIsAuthenticating(true);
    setTimeout(() => {
      setIsAuthenticating(false);
      setShowAuthModal(false);
      setAuthToken('••••••••••••ABCD');
    }, 1500);
  };

  const toggleFavorite = (skillId: string) => {
    setSkills(prev => prev.map(s =>
      s.id === skillId ? { ...s, isFavorite: !s.isFavorite } : s
    ));
  };

  const getSkillStatusIcon = (skill: Skill) => {
    if (skill.status === 'active') return <CheckCircle className="w-3 h-3 text-neon-green" />;
    if (skill.status === 'waking') return <Loader2 className="w-3 h-3 text-neon-amber animate-spin" />;
    return <span className="w-2 h-2 bg-gray-500 rounded-full" />;
  };

  const getCategoryColor = (category: string) => {
    const colors: Record<string, string> = {
      dev: 'neon-cyan',
      office: 'neon-green',
      research: 'neon-purple',
      business: 'neon-amber',
      design: 'pink-500'
    };
    return colors[category] || 'neon-purple';
  };

  return (
    <section id="ecosystem" className="py-24 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-neon-purple/5 to-transparent"></div>

      <div className="container mx-auto px-6 relative z-10">
        <div className="text-center mb-12">
          <h2 className="text-4xl font-bold text-white mb-4">
            40+技能<span className="gradient-text">技能宇宙</span>
          </h2>
          <p className="text-gray-400 max-w-2xl mx-auto mb-8">
            按角色预设技能包，悬停技能卡片体验JIT静默唤醒
          </p>

          {/* Search and Filter */}
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mb-8">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="搜索技能..."
                className="pl-10 pr-4 py-2.5 glass rounded-xl text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-neon-purple w-64"
              />
            </div>
            <div className="flex items-center space-x-2">
              <Filter className="w-5 h-5 text-gray-400" />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'rating' | 'downloads' | 'name')}
                className="px-4 py-2.5 glass rounded-xl text-white outline-none focus:ring-2 focus:ring-neon-purple"
              >
                <option value="rating">评分最高</option>
                <option value="downloads">下载最多</option>
                <option value="name">名称排序</option>
              </select>
            </div>
          </div>

          {/* Role Selector */}
          <div className="flex flex-wrap justify-center gap-3">
            {roles.map((role) => (
              <button
                key={role.id}
                onClick={() => setSelectedRole(role.id)}
                className={`px-5 py-2.5 rounded-xl font-medium transition-all duration-300 flex items-center space-x-2 ${
                  selectedRole === role.id
                    ? `bg-gradient-to-r ${role.color} text-white glow-purple`
                    : 'glass text-gray-300 hover:bg-white/10'
                }`}
              >
                {role.icon}
                <span>{role.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Skills Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filteredSkills.map((skill) => (
            <div
              key={skill.id}
              onClick={() => onOpenDetail(skill)}
              onMouseEnter={() => skill.status === 'idle' && wakeUpSkill(skill.id)}
              onMouseLeave={() => skill.status === 'active' && sleepSkill(skill.id)}
              className={`glass rounded-xl p-4 transition-all duration-300 cursor-pointer group ${
                skill.status === 'active' ? 'ring-2 ring-neon-green/50 scale-[1.02]' :
                skill.status === 'waking' ? 'ring-2 ring-neon-amber/50' :
                'hover:scale-[1.01] hover:shadow-lg hover:shadow-neon-purple/20'
              }`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className={`w-10 h-10 rounded-lg flex items-center justify-center bg-${getCategoryColor(skill.category)}/20 text-${getCategoryColor(skill.category)}`}>
                  <skill.icon className="w-5 h-5" />
                </div>
                <div className="flex items-center space-x-1">
                  <button
                    onClick={(e) => { e.stopPropagation(); toggleFavorite(skill.id); }}
                    className="p-1 hover:bg-white/10 rounded transition-colors"
                  >
                    <Heart className={`w-3 h-3 ${skill.isFavorite ? 'text-red-500 fill-red-500' : 'text-gray-400'}`} />
                  </button>
                  {skill.requiresAuth && !authToken && (
                    <button
                      onClick={(e) => { e.stopPropagation(); openAuthModal(skill); }}
                      className="p-1 hover:bg-white/10 rounded"
                    >
                      <Lock className="w-3 h-3 text-neon-amber" />
                    </button>
                  )}
                  {getSkillStatusIcon(skill)}
                </div>
              </div>

              <h3 className="text-white font-medium text-sm mb-1">{skill.name}</h3>
              <p className="text-gray-500 text-xs mb-2 line-clamp-2">{skill.description}</p>

              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center space-x-2">
                  <span className="text-gray-600 capitalize">{skill.category}</span>
                  <div className="flex items-center space-x-0.5">
                    <Star className="w-2.5 h-2.5 text-yellow-500" />
                    <span className="text-gray-400">{skill.rating}</span>
                  </div>
                </div>
                <span className={`${skill.status === 'active' ? 'text-neon-green' : 'text-gray-600'}`}>
                  {skill.memory}
                </span>
              </div>
            </div>
          ))}
        </div>

        {/* Feature Highlights */}
        <div className="mt-16 grid md:grid-cols-3 gap-6">
          <div className="glass rounded-xl p-6 text-center hover:scale-105 transition-transform">
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-neon-purple to-neon-cyan flex items-center justify-center">
              <Box className="w-7 h-7 text-white" />
            </div>
            <h3 className="text-white font-semibold mb-2">技能包化</h3>
            <p className="text-gray-400 text-sm">选择角色模式，一键预装所需技能组合</p>
          </div>
          <div className="glass rounded-xl p-6 text-center hover:scale-105 transition-transform">
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-neon-cyan to-neon-green flex items-center justify-center">
              <Zap className="w-7 h-7 text-white" />
            </div>
            <h3 className="text-white font-semibold mb-2">JIT静默唤醒</h3>
            <p className="text-gray-400 text-sm">技能平时休眠，仅在使用时即时加载</p>
          </div>
          <div className="glass rounded-xl p-6 text-center hover:scale-105 transition-transform">
            <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-neon-amber to-neon-purple flex items-center justify-center">
              <Key className="w-7 h-7 text-white" />
            </div>
            <h3 className="text-white font-semibold mb-2">统一鉴权</h3>
            <p className="text-gray-400 text-sm">一次配置API Key，所有技能通用</p>
          </div>
        </div>
      </div>

      {/* Auth Modal */}
      {showAuthModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowAuthModal(false)}></div>
          <div className="relative glass rounded-2xl p-8 max-w-md w-full mx-4 animate-fade-in">
            <button
              onClick={() => setShowAuthModal(false)}
              className="absolute top-4 right-4 text-gray-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center mb-6">
              <div className="w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-neon-amber to-neon-purple flex items-center justify-center">
                <Key className="w-8 h-8 text-white" />
              </div>
              <h3 className="text-xl font-bold text-white mb-2">统一凭证保险库</h3>
              <p className="text-gray-400 text-sm">配置一次API Key，所有技能通用</p>
            </div>

            <div className="space-y-4">
              <div>
                <label className="text-gray-400 text-sm mb-2 block">API Token</label>
                <input
                  type="password"
                  value={authToken || ''}
                  onChange={(e) => setAuthToken(e.target.value)}
                  placeholder="输入您的API Token"
                  className="w-full px-4 py-3 bg-surface-light rounded-xl text-white placeholder-gray-500 outline-none focus:ring-2 focus:ring-neon-purple"
                />
              </div>

              <button
                onClick={handleAuth}
                disabled={isAuthenticating || !authToken}
                className="w-full py-3 bg-gradient-to-r from-neon-purple to-neon-cyan rounded-xl text-white font-medium flex items-center justify-center space-x-2 disabled:opacity-50"
              >
                {isAuthenticating ? (
                  <>
                    <Loader2 className="w-5 h-5 animate-spin" />
                    <span>配置中...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-5 h-5" />
                    <span>确认配置</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

// Terminal Logs Component
const TerminalLogs = ({ logs, isRunning }: { logs: LogEntry[], isRunning: boolean }) => {
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [logs]);

  return (
    <div className="glass rounded-xl overflow-hidden h-48">
      <div className="flex items-center justify-between px-4 py-2 bg-surface-light/50 border-b border-white/10">
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 rounded-full bg-red-500"></div>
          <div className="w-3 h-3 rounded-full bg-yellow-500"></div>
          <div className="w-3 h-3 rounded-full bg-green-500"></div>
        </div>
        <span className="text-xs text-gray-500 font-mono">Terminal</span>
      </div>
      <div ref={scrollRef} className="p-3 h-36 overflow-y-auto font-mono text-xs space-y-1">
        {logs.map((log) => (
          <div key={log.id} className={`flex items-start space-x-2 ${
            log.type === 'error' ? 'text-red-400' :
            log.type === 'success' ? 'text-neon-green' :
            log.type === 'processing' ? 'text-neon-purple' :
            'text-gray-400'
          }`}>
            <span className="text-gray-600">[{new Date(log.timestamp).toLocaleTimeString()}]</span>
            <span>{log.type === 'processing' ? '⚡' : log.type === 'success' ? '✓' : log.type === 'error' ? '✗' : '›'}</span>
            <span>{log.message}</span>
          </div>
        ))}
        {isRunning && (
          <div className="flex items-center space-x-2 text-neon-purple">
            <span>_</span>
          </div>
        )}
      </div>
    </div>
  );
};

// Execution Pipeline Component
const ExecutionPipeline = ({ currentStep, isRunning }: { currentStep: number; isRunning: boolean }) => {
  const steps = [
    { id: 1, label: '意图解析', icon: <Sparkles className="w-4 h-4" /> },
    { id: 2, label: '技能匹配', icon: <Search className="w-4 h-4" /> },
    { id: 3, label: '数据处理', icon: <Database className="w-4 h-4" /> },
    { id: 4, label: '生成结果', icon: <Wand2 className="w-4 h-4" /> },
  ];

  return (
    <div className="glass rounded-xl p-4">
      <div className="flex items-center justify-between">
        {steps.map((step, index) => (
          <div key={step.id} className="flex items-center">
            <div className={`flex items-center space-x-2 ${
              currentStep >= step.id ? 'text-neon-purple' : 'text-gray-600'
            }`}>
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center transition-all ${
                currentStep === step.id ? 'bg-neon-purple/30 ring-2 ring-neon-purple' :
                currentStep > step.id ? 'bg-neon-green/30' :
                'bg-surface-light'
              }`}>
                {currentStep > step.id ? (
                  <CheckCircle className="w-4 h-4 text-neon-green" />
                ) : currentStep === step.id && isRunning ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <span className="text-xs">{step.icon}</span>
                )}
              </div>
              <span className={`text-sm ${currentStep >= step.id ? 'text-white' : 'text-gray-500'}`}>
                {step.label}
              </span>
            </div>
            {index < steps.length - 1 && (
              <div className={`w-8 h-0.5 mx-2 ${
                currentStep > step.id ? 'bg-neon-green' : 'bg-surface-light'
              }`}></div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

// Interactive Demo Section
const InteractiveDemo = ({ commandBarOpen }: { commandBarOpen: boolean }) => {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [result, setResult] = useState<string | null>(null);
  const [inputValue, setInputValue] = useState('');

  const executeCommand = (cmd: string) => {
    setIsRunning(true);
    setCurrentStep(1);
    setResult(null);

    const addLog = (message: string, type: LogEntry['type']) => {
      setLogs(prev => [...prev, {
        id: Date.now() + Math.random(),
        message,
        type,
        timestamp: Date.now()
      }]);
    };

    const steps = [
      { delay: 500, message: '正在解析用户意图...', step: 1 },
      { delay: 1200, message: '匹配到「股票分析」技能', step: 2 },
      { delay: 2000, message: '正在获取特斯拉股票数据...', step: 3 },
      { delay: 3000, message: '数据处理完成，开始生成分析报告...', step: 4 },
      { delay: 3800, message: '执行完成！', step: 4, type: 'success' },
    ];

    steps.forEach(({ delay, message, step, type = 'processing' }) => {
      setTimeout(() => {
        addLog(message, type as LogEntry['type']);
        if (step) setCurrentStep(step);

        if (type === 'success') {
          setIsRunning(false);
          setResult(`特斯拉 (TSLA)
当前价格: $248.50
涨跌: +2.3%

分析摘要:
- 今日走势强劲，买盘积极
- 成本分析: 低
- 风险评估: 中
- 建议: 适量增持`);
        }
      }, delay);
    });
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (inputValue.trim()) {
      executeCommand(inputValue);
    }
  };

  return (
    <section id="demo" className="py-24 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-neon-purple/5 to-transparent"></div>

      <div className="container mx-auto px-6 relative z-10">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-white mb-4">
            体验<span className="gradient-text">AgentHub</span>
          </h2>
          <p className="text-gray-400 max-w-2xl mx-auto">
            在下方输入框输入命令，体验完整的AI Agent执行流程
          </p>
        </div>

        <div className="max-w-4xl mx-auto space-y-6">
          <div className="glass rounded-2xl p-1">
            <form onSubmit={handleSubmit} className="flex items-center px-4 py-3">
              <Search className="w-5 h-5 text-neon-purple mr-3" />
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                placeholder="输入命令..."
                className="flex-1 bg-transparent text-white placeholder-gray-500 outline-none text-lg"
              />
              <button
                type="submit"
                disabled={isRunning}
                className="px-4 py-1.5 bg-gradient-to-r from-neon-purple to-neon-cyan rounded-lg text-white text-sm disabled:opacity-50"
              >
                {isRunning ? '执行中...' : '执行'}
              </button>
            </form>
          </div>

          <ExecutionPipeline currentStep={currentStep} isRunning={isRunning} />

          <div className="grid lg:grid-cols-2 gap-6">
            <div>
              <h3 className="text-white font-semibold mb-3 flex items-center space-x-2">
                <Terminal className="w-4 h-4 text-neon-purple" />
                <span>执行日志</span>
              </h3>
              <TerminalLogs logs={logs} isRunning={isRunning} />
            </div>

            <div>
              <h3 className="text-white font-semibold mb-3 flex items-center space-x-2">
                <BarChart3 className="w-4 h-4 text-neon-green" />
                <span>执行结果</span>
              </h3>
              <div className="glass rounded-xl h-48 p-4">
                {result ? (
                  <div className="space-y-3 animate-fade-in">
                    <div className="flex items-center space-x-2 text-neon-green">
                      <CheckCircle className="w-5 h-5" />
                      <span className="font-medium">分析完成</span>
                    </div>
                    <pre className="text-gray-300 text-sm whitespace-pre-wrap">{result}</pre>
                  </div>
                ) : (
                  <div className="h-full flex items-center justify-center text-gray-500">
                    <div className="text-center">
                      <Bot className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p>等待执行命令...</p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

// Technical Architecture Section
const Architecture = () => {
  const layers = [
    {
      name: '前端层 (UI)',
      icon: <Monitor className="w-6 h-6" />,
      tech: 'Tauri 2.0 + React',
      description: '桌面UI框架，体积缩小90%，性能更高',
      color: 'from-neon-purple to-neon-cyan'
    },
    {
      name: '逻辑层 (Runtime)',
      icon: <Cpu className="w-6 h-6" />,
      tech: 'Rust',
      description: '负责底层文件监控、进程管理与加密同步',
      color: 'from-neon-cyan to-neon-green'
    },
    {
      name: '技能层 (Skill)',
      icon: <Code className="w-6 h-6" />,
      tech: 'Python / TypeScript',
      description: '通过沙箱运行的技能执行环境',
      color: 'from-neon-green to-neon-amber'
    },
    {
      name: '协议层 (Protocol)',
      icon: <Link2 className="w-6 h-6" />,
      tech: 'MCP',
      description: 'Model Context Protocol统一协议层',
      color: 'from-neon-amber to-neon-purple'
    }
  ];

  const flow = [
    { step: 1, label: 'User Prompt', icon: <Command className="w-4 h-4" /> },
    { step: 2, label: 'Intent Parser', icon: <Zap className="w-4 h-4" /> },
    { step: 3, label: 'Skill Manager', icon: <Layers className="w-4 h-4" /> },
    { step: 4, label: 'Silent Installer', icon: <Download className="w-4 h-4" /> },
    { step: 5, label: 'Execution', icon: <CheckCircle className="w-4 h-4" /> },
    { step: 6, label: 'UI Feedback', icon: <Monitor className="w-4 h-4" /> },
  ];

  return (
    <section id="architecture" className="py-24 relative overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-neon-purple/5 to-transparent"></div>

      <div className="container mx-auto px-6 relative z-10">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-white mb-4">
            技术<span className="gradient-text">架构</span>
          </h2>
          <p className="text-gray-400 max-w-2xl mx-auto">
            现代化的技术栈，确保高性能、高安全性和优秀的用户体验
          </p>
        </div>

        <div className="grid md:grid-cols-4 gap-6 mb-16">
          {layers.map((layer, index) => (
            <div
              key={index}
              className="glass rounded-2xl p-6 text-center group hover:scale-105 transition-transform"
            >
              <div className={`w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br ${layer.color} flex items-center justify-center text-white`}>
                {layer.icon}
              </div>
              <h3 className="text-lg font-semibold text-white mb-1">{layer.name}</h3>
              <p className="text-neon-purple text-sm font-mono mb-2">{layer.tech}</p>
              <p className="text-gray-400 text-xs">{layer.description}</p>
            </div>
          ))}
        </div>

        <div className="glass rounded-2xl p-8">
          <div className="text-center mb-8">
            <h3 className="text-xl font-semibold text-white mb-2">模块逻辑流程</h3>
            <p className="text-gray-400 text-sm">从用户输入到结果返回的完整执行链路</p>
          </div>

          <div className="flex flex-wrap md:flex-nowrap items-center justify-center gap-4">
            {flow.map((item, index) => (
              <div key={index} className="flex items-center">
                <div className="glass rounded-xl px-4 py-3 flex items-center space-x-3 hover:bg-white/10 transition-colors cursor-pointer">
                  <div className="w-8 h-8 rounded-lg bg-neon-purple/30 flex items-center justify-center text-neon-purple">
                    {item.icon}
                  </div>
                  <div>
                    <div className="text-xs text-gray-500">Step {item.step}</div>
                    <div className="text-white text-sm font-medium">{item.label}</div>
                  </div>
                </div>
                {index < flow.length - 1 && (
                  <ChevronRight className="w-5 h-5 text-gray-600 mx-2 hidden md:block" />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};

// Footer Section
const Footer = () => {
  const footerLinks = {
    product: {
      title: '产品',
      links: ['功能特性', '技术架构', '使用文档', '更新日志']
    },
    developer: {
      title: '开发者',
      links: ['快速开始', 'API参考', 'Skill开发', 'GitHub']
    },
    company: {
      title: '公司',
      links: ['关于我们', '博客', 'careers', '联系我们']
    },
    legal: {
      title: '法律',
      links: ['隐私政策', '服务条款', '开源许可']
    }
  };

  return (
    <footer className="py-16 border-t border-white/10">
      <div className="container mx-auto px-6">
        <div className="grid md:grid-cols-2 lg:grid-cols-6 gap-8 mb-12">
          <div className="lg:col-span-2">
            <div className="flex items-center space-x-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-neon-purple to-neon-cyan flex items-center justify-center">
                <Cpu className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold text-white">AgentHub</span>
            </div>
            <p className="text-gray-400 text-sm mb-6">
              下一代AI Agent集成平台，消除技术壁垒，让AI工具像系统原生应用一样流畅。
            </p>
            <div className="flex items-center space-x-4">
              <a
                href="https://github.com"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 glass rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <Github className="w-5 h-5" />
              </a>
              <a
                href="https://twitter.com"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 glass rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <Twitter className="w-5 h-5" />
              </a>
              <a
                href="https://agenthub.com"
                target="_blank"
                rel="noopener noreferrer"
                className="w-10 h-10 glass rounded-lg flex items-center justify-center text-gray-400 hover:text-white hover:bg-white/10 transition-colors"
              >
                <Globe className="w-5 h-5" />
              </a>
            </div>
          </div>

          {Object.values(footerLinks).map((group, index) => (
            <div key={index}>
              <h4 className="text-white font-semibold mb-4">{group.title}</h4>
              <ul className="space-y-2">
                {group.links.map((link, i) => (
                  <li key={i}>
                    <a href="#" className="text-gray-400 hover:text-white transition-colors text-sm">
                      {link}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between">
          <p className="text-gray-500 text-sm">
            &copy; 2026 AgentHub. All rights reserved.
          </p>
          <div className="flex items-center space-x-2 mt-4 md:mt-0">
            <Lock className="w-4 h-4 text-gray-500" />
            <span className="text-gray-500 text-sm">E2E加密保护您的数据</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

// Main App Component
function App() {
  const [commandBarOpen, setCommandBarOpen] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [selectedSkill, setSelectedSkill] = useState<Skill | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [user, setUser] = useState<User | null>(null);

  // Global keyboard shortcut for command bar
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setCommandBarOpen(true);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const handleLogin = (loggedInUser: User) => {
    setIsLoggedIn(true);
    setUser(loggedInUser);
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
    setUser(null);
  };

  const handleExecute = (cmd: string) => {
    console.log('Executing command:', cmd);
  };

  const handleToggleFavorite = (skillId: string) => {
    if (selectedSkill && selectedSkill.id === skillId) {
      setSelectedSkill(prev => prev ? { ...prev, isFavorite: !prev.isFavorite } : null);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation
        onOpenLogin={() => setShowLoginModal(true)}
        onOpenSettings={() => setShowSettings(true)}
        isLoggedIn={isLoggedIn}
        user={user}
      />

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center overflow-hidden pt-20">
        <div className="absolute inset-0 animated-gradient grid-pattern noise-overlay"></div>
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-neon-purple/20 rounded-full blur-3xl animate-pulse-slow"></div>
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-neon-cyan/20 rounded-full blur-3xl animate-pulse-slow"></div>

        <div className="relative z-10 container mx-auto px-6 text-center">
          <div className="inline-flex items-center space-x-2 glass px-4 py-2 rounded-full mb-8">
            <span className="w-2 h-2 bg-neon-green rounded-full animate-pulse"></span>
            <span className="text-sm text-gray-300">v1.0.0 Alpha 现已发布</span>
          </div>

          <h1 className="text-5xl md:text-7xl font-bold text-white mb-6 leading-tight">
            下一代<span className="gradient-text"> AI Agent</span>
            <br />集成平台
          </h1>

          <p className="text-xl text-gray-400 mb-10 max-w-2xl mx-auto leading-relaxed">
            消除AI工具与用户之间的"技术壁垒"。让Agent像系统原生应用一样流畅运行，
            零配置、零门槛、全自动。
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center space-y-4 sm:space-y-0 sm:space-x-4 mb-16">
            <button
              onClick={() => window.open('https://github.com/agenthub/releases', '_blank')}
              className="px-8 py-4 bg-gradient-to-r from-neon-purple to-neon-cyan rounded-xl text-white font-semibold text-lg hover:opacity-90 transition-opacity glow-purple flex items-center space-x-2"
            >
              <Download className="w-5 h-5" />
              <span>立即下载</span>
            </button>
            <button
              onClick={() => setCommandBarOpen(true)}
              className="px-8 py-4 glass rounded-xl text-white font-semibold text-lg hover:bg-white/10 transition-colors flex items-center space-x-2"
            >
              <Command className="w-5 h-5" />
              <span>试用命令栏</span>
              <kbd className="ml-2 px-2 py-0.5 bg-surface-light rounded text-xs">⌘K</kbd>
            </button>
          </div>
        </div>
      </section>

      <InteractiveDemo commandBarOpen={commandBarOpen} />
      <SkillEcosystem onOpenDetail={setSelectedSkill} />
      <PricingSection />
      <FAQSection />
      <RoadmapSection />
      <Architecture />
      <Footer />

      {/* Command Bar */}
      <CommandBar
        isOpen={commandBarOpen}
        onClose={() => setCommandBarOpen(false)}
        onExecute={handleExecute}
      />

      {/* Login Modal */}
      <AuthModal
        isOpen={showLoginModal}
        onClose={() => setShowLoginModal(false)}
        onLogin={handleLogin}
      />

      {/* Settings Panel */}
      <SettingsPanel
        isOpen={showSettings}
        onClose={() => setShowSettings(false)}
        user={user}
        onLogout={handleLogout}
      />

      {/* Skill Detail Modal */}
      {selectedSkill && (
        <SkillDetailModal
          skill={selectedSkill}
          onClose={() => setSelectedSkill(null)}
          onToggleFavorite={handleToggleFavorite}
        />
      )}
    </div>
  );
}

export default App;
