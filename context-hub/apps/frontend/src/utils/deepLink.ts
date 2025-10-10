import { CLIENT_LINK_CONFIGS, generateMCPConfigJson, generateCursorMCPInstallLink, generateCursorMCPInstallAlternatives, generateCursorAnysphereInstallLink, generateCursorHttpMcpConfigJson, generateClaudeCodeHttpAddCommand, generateGeminiCliHttpAddCommand, generateCodexCliNpxCommand, generateCursorInstallUrl, generateCursorAnysphereHttpInstallLink } from '../config/clientLinks';

interface ClientLinkConfig {
  id: string;
  name: string;
  deepLink: string;
  fallbackUrl: string;
  instructions: string;
  supportedPlatforms: string[];
}

export interface ConnectionResult {
  success: boolean;
  action: 'deeplink' | 'clipboard' | 'dialog' | 'error';
  message: string;
  config?: ClientLinkConfig;
  clipboardData?: string;
}

export const detectPlatform = (): 'windows' | 'macos' | 'linux' | 'unknown' => {
  const userAgent = navigator.userAgent.toLowerCase();
  const platform = navigator.platform?.toLowerCase() || '';
  
  // Check multiple indicators for better accuracy
  if (userAgent.includes('mac') || platform.includes('mac') || userAgent.includes('darwin')) {
    return 'macos';
  }
  if (userAgent.includes('win') || platform.includes('win')) {
    return 'windows';
  }
  if (userAgent.includes('linux') || platform.includes('linux') || userAgent.includes('x11')) {
    return 'linux';
  }
  
  return 'unknown';
};

export const isDeepLinkSupported = (config: ClientLinkConfig): boolean => {
  const platform = detectPlatform();
  
  if (platform === 'unknown') return false;
  
  return config.supportedPlatforms.includes(platform);
};

export const attemptDeepLink = (url: string): Promise<boolean> => {
  return new Promise((resolve) => {
    console.log(`🔗 Attempting deep link: ${url}`);
    console.log(`🌐 User Agent: ${navigator.userAgent}`);
    console.log(`💻 Platform: ${navigator.platform}`);

    // For cursor:// protocol, try multiple approaches
    if (url.startsWith('cursor://')) {
      let didBlur = false;
      let resolved = false;
      let fallbackTimer: NodeJS.Timeout | null = null;

      const cleanup = (link?: HTMLAnchorElement) => {
        if (fallbackTimer) clearTimeout(fallbackTimer);
        window.removeEventListener('blur', onBlur);
        window.removeEventListener('focus', onFocus);
        if (link && link.parentNode) {
          try { document.body.removeChild(link); } catch {}
        }
      };

      const onBlur = () => {
        didBlur = true;
        console.log('🔸 Window blurred (likely external app prompt shown)');
      };
      const onFocus = () => {
        if (!resolved && didBlur) {
          resolved = true;
          console.log('🔹 Window focused again (user confirmed open)');
          cleanup();
          resolve(true);
        }
      };

      try {
        console.log('🖱️ Attempting clickable link for:', url);
        const link = document.createElement('a');
        link.href = url;
        link.style.display = 'none';
        link.target = '_blank';
        document.body.appendChild(link);

        window.addEventListener('blur', onBlur);
        window.addEventListener('focus', onFocus);

        // Fallback: if no blur/focus happens, treat as not confirmed after 6s
        fallbackTimer = setTimeout(() => {
          if (!resolved) {
            resolved = true;
            console.log('⏰ No blur/focus detected; resolving after timeout');
            cleanup(link);
            resolve(false); // not confirmed
          }
        }, 6000);

        link.click();

        // Clean up dangling link shortly after click
        setTimeout(() => cleanup(link), 200);
        return;
      } catch (error) {
        console.error('Failed to open cursor:// link with clickable link:', error);
        // Try fallback methods
        Promise.all([
          tryWindowLocationHref(url),
          tryWindowOpen(url)
        ]).then(results => {
          // Fallback methods cannot confirm user action; return false
          resolve(false);
        });
        return;
      }
    }
    
    // For other protocols, use iframe method
    const iframe = document.createElement('iframe');
    iframe.style.display = 'none';
    document.body.appendChild(iframe);
    
    // Set up timeout to detect if deep link failed
    const timeout = setTimeout(() => {
      try {
        document.body.removeChild(iframe);
      } catch (e) {
        // Iframe might already be removed
      }
      resolve(false);
    }, 2000);
    
    // Try to navigate to deep link
    try {
      iframe.src = url;
      
      // If we get here without error, assume success
      setTimeout(() => {
        clearTimeout(timeout);
        try {
          document.body.removeChild(iframe);
        } catch (e) {
          // Iframe might already be removed
        }
        resolve(true);
      }, 1000);
    } catch (error) {
      clearTimeout(timeout);
      try {
        document.body.removeChild(iframe);
      } catch (e) {
        // Iframe might already be removed
      }
      resolve(false);
    }
  });
};

// Helper function to try opening with window.location.href
const tryWindowLocationHref = (url: string): Promise<boolean> => {
  return new Promise((resolve) => {
    try {
      console.log('Attempting window.location.href for:', url);
      window.location.href = url;
      // If we get here without error, assume success
      setTimeout(() => resolve(true), 1000);
    } catch (error) {
      console.error('Failed to open with window.location.href:', error);
      resolve(false);
    }
  });
};

// Helper function to try opening with window.open
const tryWindowOpen = (url: string): Promise<boolean> => {
  return new Promise((resolve) => {
    try {
      const newWindow = window.open(url, '_blank');
      if (newWindow) {
        // Close the window after a short delay
        setTimeout(() => {
          try {
            newWindow.close();
          } catch (e) {
            // Window might already be closed
          }
        }, 1000);
        resolve(true);
      } else {
        resolve(false);
      }
    } catch (error) {
      console.error('Failed to open with window.open:', error);
      resolve(false);
    }
  });
};



export const copyToClipboard = async (text: string): Promise<boolean> => {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    } else {
      // Fallback for older browsers
      const textArea = document.createElement('textarea');
      textArea.value = text;
      textArea.style.position = 'fixed';
      textArea.style.left = '-999999px';
      textArea.style.top = '-999999px';
      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();
      
      const result = document.execCommand('copy');
      document.body.removeChild(textArea);
      return result;
    }
  } catch (error) {
    console.error('Failed to copy to clipboard:', error);
    return false;
  }
};

export const handleClientConnection = async (
  clientId: string,
  options?: { workspaceId?: string }
): Promise<ConnectionResult> => {
  console.log(`=== handleClientConnection called with clientId: ${clientId} ===`);
  console.log('Available CLIENT_LINK_CONFIGS:', CLIENT_LINK_CONFIGS);
  
  const config = CLIENT_LINK_CONFIGS.find(c => c.id === clientId);
  console.log(`Found config for ${clientId}:`, config);
  
  if (!config) {
    console.error(`No configuration found for clientId: ${clientId}`);
    return {
      success: false,
      action: 'error',
      message: 'Client configuration not found'
    };
  }
  
  // Special handling for Cursor - 현재 탭에서 단일 컨펌으로 실행
  if (clientId === 'cursor') {
    if (!options?.workspaceId) {
      return {
        success: false,
        action: 'error',
        message: '워크스페이스가 선택되지 않았습니다. 상단에서 워크스페이스를 선택한 뒤 다시 시도하세요.',
        config
      };
    }
    console.log('Processing Cursor connection...');
    try {
      // HTTP Transport용 Cursor 설정(JSON)으로 클립보드 복사
      const mcpConfig = generateCursorHttpMcpConfigJson(options.workspaceId);
      console.log('Generated MCP config for clipboard:', mcpConfig);
      const copySuccess = await copyToClipboard(mcpConfig);
      console.log('Clipboard copy result:', copySuccess);
      // 현재 탭에서 단일 딥링크만 실행하여 OS 레벨 컨펌 한 번만 유도
      // anysphere cursor-deeplink (HTTP + headers 포함)로 직접 설치 화면을 띄움
      const installLink = generateCursorAnysphereHttpInstallLink(options.workspaceId);
      try {
        console.log('Opening Cursor deep link in current tab:', installLink);
        window.location.href = installLink;
      } catch (e) {
        console.warn('Failed to open Cursor deep link via location.href:', e);
        // 딥링크 실행 실패 시에도 설정 복사 성공이면 안내만 반환
      }

      return {
        success: true,
        action: 'deeplink',
        message: `Cursor IDE가 열렸습니다! 🎉`,
        config,
        clipboardData: copySuccess ? mcpConfig : undefined
      };
    } catch (error) {
      console.error('Failed to connect to Cursor:', error);
      // Try clipboard fallback
      const mcpConfig = generateMCPConfigJson();
      const copySuccess = await copyToClipboard(mcpConfig);
      
      if (copySuccess) {
        return {
          success: true,
          action: 'clipboard',
          message: 'MCP 설정이 클립보드에 복사되었습니다. Cursor MCP 설정에서 수동으로 추가해주세요.',
          config
        };
      } else {
        return {
          success: false,
          action: 'error',
          message: 'Cursor MCP 서버 추가에 실패했습니다. 수동으로 설정해주세요.',
          config
        };
      }
    }
  }
  
  // Special handling for Claude Desktop - copy setup guide to clipboard
  if (clientId === 'claude-desktop') {
    console.log('Processing Claude Desktop connection...');
    try {
      const setupGuide = `Claude Desktop MCP 설정 가이드:

1. Claude Desktop 설정 파일 위치:
   - macOS: ~/Library/Application Support/Claude/claude_desktop_config.json
   - Windows: %APPDATA%\\Claude\\claude_desktop_config.json

2. 설정 파일에 다음 내용 추가:
{
  "mcpServers": {
    "context-hub": {
      "command": "docker",
      "args": [
        "run", "--pull=always", "-i", "--rm",
        "-e", "FASTAPI_BASE_URL=${window.location.origin.replace(':3000', ':8000')}",
        "hackjap/context-hub-mcp:latest"
      ]
    }
  }
}

3. Claude Desktop 재시작 후 사용 가능합니다.`;

      const copySuccess = await copyToClipboard(setupGuide);
      
      if (copySuccess) {
        return {
          success: true,
          action: 'clipboard',
          message: 'Claude Desktop 설정 가이드가 클립보드에 복사되었습니다! 📋',
          config,
          clipboardData: setupGuide
        };
      } else {
        return {
          success: false,
          action: 'error',
          message: 'Claude Desktop 설정 가이드 복사에 실패했습니다.',
          config
        };
      }
    } catch (error) {
      console.error('Failed to setup Claude Desktop:', error);
      return {
        success: false,
        action: 'error',
        message: 'Claude Desktop 설정에 실패했습니다.',
        config
      };
    }
  }
  
  // Special handling for Claude Code - copy MCP setup command to clipboard
  if (clientId === 'claude-code') {
    if (!options?.workspaceId) {
      return {
        success: false,
        action: 'error',
        message: '워크스페이스가 선택되지 않았습니다. 상단에서 워크스페이스를 선택한 뒤 다시 시도하세요.',
        config
      };
    }
    console.log('Processing Claude Code connection...');
    try {
      // Claude Code MCP 서버 추가 커맨드 (HTTP Transport)
      const mcpCommand = generateClaudeCodeHttpAddCommand(options.workspaceId);

      const copySuccess = await copyToClipboard(mcpCommand);
      
      if (copySuccess) {
        return {
          success: true,
          action: 'clipboard',
          message: 'Claude Code MCP 추가 커맨드가 클립보드에 복사되었습니다!',
          config,
          clipboardData: mcpCommand
        };
      } else {
        return {
          success: false,
          action: 'error',
          message: 'Claude Code 커맨드 복사에 실패했습니다.',
          config
        };
      }
    } catch (error) {
      console.error('Failed to setup Claude Code:', error);
      return {
        success: false,
        action: 'error',
        message: 'Claude Code 설정에 실패했습니다.',
        config
      };
    }
  }
  
  // Special handling for Gemini CLI - copy MCP setup command to clipboard
  if (clientId === 'gemini-cli') {
    if (!options?.workspaceId) {
      return {
        success: false,
        action: 'error',
        message: '워크스페이스가 선택되지 않았습니다. 상단에서 워크스페이스를 선택한 뒤 다시 시도하세요.',
        config
      };
    }
    console.log('Processing Gemini CLI connection...');
    try {
      // Gemini CLI HTTP Transport 추가 커맨드
      const mcpCommand = generateGeminiCliHttpAddCommand(options.workspaceId);

      const copySuccess = await copyToClipboard(mcpCommand);
      
      if (copySuccess) {
        return {
          success: true,
          action: 'clipboard',
          message: 'Gemini CLI MCP 설치 커맨드가 클립보드에 복사되었습니다!',
          config,
          clipboardData: mcpCommand
        };
      } else {
        return {
          success: false,
          action: 'error',
          message: 'Gemini CLI 커맨드 복사에 실패했습니다.',
          config
        };
      }
    } catch (error) {
      console.error('Failed to setup Gemini CLI:', error);
      return {
        success: false,
        action: 'error',
        message: 'Gemini CLI 설정에 실패했습니다.',
        config
      };
    }
  }
  
  // Special handling for Codex CLI - copy MCP setup command to clipboard
  if (clientId === 'codex-cli') {
    if (!options?.workspaceId) {
      return {
        success: false,
        action: 'error',
        message: '워크스페이스가 선택되지 않았습니다. 상단에서 워크스페이스를 선택한 뒤 다시 시도하세요.',
        config
      };
    }
    console.log('Processing Codex CLI connection...');
    try {
      // Codex CLI npx 방식 추가 커맨드 (workspace-id 전달)
      const mcpCommand = generateCodexCliNpxCommand(options.workspaceId);

      const copySuccess = await copyToClipboard(mcpCommand);
      
      if (copySuccess) {
        return {
          success: true,
          action: 'clipboard',
          message: 'Codex CLI MCP 설치 커맨드가 클립보드에 복사되었습니다!',
          config,
          clipboardData: mcpCommand
        };
      } else {
        return {
          success: false,
          action: 'error',
          message: 'Codex CLI 커맨드 복사에 실패했습니다.',
          config
        };
      }
    } catch (error) {
      console.error('Failed to setup Codex CLI:', error);
      return {
        success: false,
        action: 'error',
        message: 'Codex CLI 설정에 실패했습니다.',
        config
      };
    }
  }

  // For other clients, check if deep link is supported on this platform
  if (isDeepLinkSupported(config)) {
    try {
      // Try deep link first
      const deepLinkSuccess = await attemptDeepLink(config.deepLink);
      
      if (deepLinkSuccess) {
        return {
          success: true,
          action: 'deeplink',
          message: `Opening ${config.name}...`,
          config
        };
      }
    } catch (error) {
      console.warn('Deep link failed:', error);
    }
  }
  
  // Fallback to clipboard copy
  const copyText = `${config.instructions}\n\nDeep Link: ${config.deepLink}\n\nManual Setup URL: ${config.fallbackUrl || 'N/A'}`;
  const copySuccess = await copyToClipboard(copyText);
  
  if (copySuccess) {
    return {
      success: true,
      action: 'clipboard',
      message: `Connection instructions copied to clipboard for ${config.name}`,
      config
    };
  } else {
    return {
      success: false,
      action: 'error',
      message: `Failed to connect to ${config.name}. Please check browser permissions.`,
      config
    };
  }
};
