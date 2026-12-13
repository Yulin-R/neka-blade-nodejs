// 开发预览入口。先启动源码监测，再加载模型，语法错误修复后也能自动恢复。
export function startPreview(config) {
  const status = document.getElementById('sync-status');
  const currentUrl = new URL(location.href);
  const sources = new Set([
    currentUrl.pathname,
    new URL('./preview-loader.js', import.meta.url).pathname,
    new URL('./model-preview.js', import.meta.url).pathname,
    new URL('./model-preview.css', import.meta.url).pathname,
    ...Object.values(config.sources || {}).map((file) => new URL(file, currentUrl).pathname),
  ]);
  let controller;
  let previous;
  let checking = false;
  let autoRefresh = currentUrl.searchParams.get('watch') !== '0';

  function setStatus(message, state = 'ready') {
    status.textContent = message;
    status.dataset.state = state;
  }

  async function readDependencyGraph() {
    const pending = [...sources];
    const contents = new Map();
    while (pending.length) {
      const batch = pending.splice(0, pending.length).filter((file) => !contents.has(file));
      await Promise.all(
        batch.map(async (file) => {
          const response = await fetch(file, { cache: 'no-store' });
          const text = await response.text();
          contents.set(file, `${response.status}:${text}`);
          if (!response.ok) {
            return;
          }
          // 只读取本地模块、样式和HTML；不会执行任何抓取到的文本。
          const imports = [
            ...text.matchAll(/(?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s*)['"]([^'"\n]+)['"]/g),
          ];
          const resources = file.endsWith('.html')
            ? [...text.matchAll(/(?:src|href)=["']([^"']+\.(?:js|css))["']/g)]
            : [];
          for (const match of [...imports, ...resources]) {
            if (!match[1].startsWith('.') && !match[1].startsWith('/')) {
              continue;
            }
            const target = new URL(match[1], new URL(file, location.origin));
            if (target.origin === location.origin && !contents.has(target.pathname)) {
              pending.push(target.pathname);
            }
          }
        }),
      );
    }
    return contents;
  }

  function sameGraph(first, second) {
    return (
      first.size === second.size && [...first].every(([file, text]) => second.get(file) === text)
    );
  }

  async function checkSources() {
    if (checking || !autoRefresh || document.hidden) {
      return;
    }
    checking = true;
    try {
      const next = await readDependencyGraph();
      if (previous && !sameGraph(previous, next)) {
        controller?.saveState();
        setStatus('源码已更新，正在重新加载…', 'updating');
        location.reload();
        return;
      }
      previous = next;
      if (!document.getElementById('preview-error')) {
        setStatus(`自动同步已开启 · ${next.size} 个源文件`);
      }
    } catch {
      setStatus('本地服务暂不可用，恢复后会继续检测', 'error');
    } finally {
      checking = false;
    }
  }

  document.getElementById('refresh-source').addEventListener('click', () => {
    controller?.saveState();
    location.reload();
  });
  document.getElementById('watch-source').checked = autoRefresh;
  document.getElementById('watch-source').addEventListener('change', (event) => {
    autoRefresh = event.target.checked;
    const url = new URL(location.href);
    url.searchParams.set('watch', autoRefresh ? '1' : '0');
    history.replaceState(null, '', url);
    setStatus(autoRefresh ? '正在检查源码…' : '自动同步已暂停');
    if (autoRefresh) {
      void checkSources();
    }
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) {
      void checkSources();
    }
  });
  const baseline = readDependencyGraph()
    .then((graph) => {
      previous = graph;
    })
    .catch(() => {});
  const interval = setInterval(checkSources, 2000);
  window.addEventListener('pagehide', () => clearInterval(interval), { once: true });

  void (async () => {
    try {
      const [{ mountPreview }, leaf] = await Promise.all([
        import('./model-preview.js'),
        config.load ? config.load() : Promise.resolve({}),
      ]);
      controller = mountPreview({ ...config, ...leaf });
      await baseline;
      if (autoRefresh) {
        await checkSources();
      } else {
        setStatus('自动同步已暂停');
      }
    } catch (error) {
      const message = document.createElement('p');
      message.id = 'preview-error';
      message.className = 'error-panel';
      message.textContent = `模型加载失败：${error.message}。保存修复后的源文件，页面会自动重试。`;
      document.getElementById('preview-app').replaceChildren(message);
      setStatus('等待源码修复', 'error');
    }
  })();
}
