Deno.serve(async (request) => {
  const url = new URL(request.url);
  
  // 检查主机名是否是 duckduckgo.com 或其子域名
  // 如果是，保持原样（例如 external-content.duckduckgo.com）
  // 如果不是，替换为 duckduckgo.com
  let targetHostname = (url.hostname === 'duckduckgo.com' || url.hostname.endsWith('.duckduckgo.com'))
    ? url.hostname
    : 'duckduckgo.com';

  // 检查是否是图标或代理图片路径，如果是则路由到 external-content.duckduckgo.com
  if (url.pathname.startsWith('/iu/') || url.pathname.startsWith('/ip3/')) {
    targetHostname = 'external-content.duckduckgo.com';
  }

  // 构建目标 URL
  const targetUrl = new URL(url.toString());
  targetUrl.hostname = targetHostname;
  targetUrl.protocol = 'https:';
  targetUrl.port = '443';

  // 修改请求头, 模拟浏览器访问
  const headers = new Headers(request.headers);
  headers.set('Host', targetHostname);
  headers.set('Referer', `https://${targetHostname}/`);
  // 保持 User-Agent 原样或根据需要修改
  
  try {
    // 转发请求到 DuckDuckGo
    const response = await fetch(targetUrl.toString(), {
      headers: headers,
      method: request.method,
      body: request.body,
      redirect: 'follow'
    });

    // 修改响应头, 隐藏 DuckDuckGo 的原始信息
    const modifiedResponse = new Response(response.body, response);
    
    // 设置 CORS 允许跨域（可选，视需求而定）
    modifiedResponse.headers.set('Access-Control-Allow-Origin', '*');
    
    // 移除可能阻碍嵌入的头
    modifiedResponse.headers.delete('Content-Security-Policy');
    modifiedResponse.headers.delete('X-Frame-Options');

    // 处理 Cookies
    const setCookie = response.headers.get('Set-Cookie');
    if (setCookie) {
      modifiedResponse.headers.set('Set-Cookie', setCookie);
    }

    return modifiedResponse;
  } catch (e) {
    return new Response('Error connecting to upstream', { status: 502 });
  }
});
