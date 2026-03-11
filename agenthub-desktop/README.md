# AgentHub Desktop

AgentHub Desktop Application - Built with Tauri 2.0

## Features

- Native desktop experience with minimal resource usage
- Command Bar (Cmd+Space) for quick access
- Skill Store for managing AI skills
- Real-time sync across devices
- Secure API key vault

## Prerequisites

- Node.js 18+
- pnpm 8+
- Rust 1.70+
- For macOS: Xcode Command Line Tools
- For Windows: Visual Studio Build Tools

## Installation

```bash
# Install dependencies
cd agenthub-desktop
pnpm install

# Run in development mode
pnpm tauri:dev

# Build for production
pnpm tauri:build
```

## Development

The desktop app uses Vite for the frontend. To run just the frontend:

```bash
pnpm dev
```

## Project Structure

```
agenthub-desktop/
├── src/                  # React frontend source
│   ├── components/       # UI components
│   ├── hooks/           # React hooks
│   └── lib/             # Utilities
├── src-tauri/           # Tauri Rust backend
│   ├── src/             # Rust source
│   ├── capabilities/    # Tauri capabilities
│   └── icons/           # App icons
├── package.json
└── vite.config.ts
```

## Tech Stack

- **Frontend**: React 18 + TypeScript + TailwindCSS
- **Desktop**: Tauri 2.0 (Rust)
- **Icons**: Lucide React

## License

MIT
