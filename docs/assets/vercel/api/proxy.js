const BILI_HEADERS = {
  'Referer': 'https://www.bilibili.com/',
  'Origin': 'https://www.bilibili.com',
  'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Accept': 'application/json, text/plain, */*',
  'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
};

const BVID_RE = /^BV[0-9A-Za-z]{10}$/;
const COOKIE_TTL_MS = 60 * 60 * 1000;

let cachedCookie = '';
let cachedCookieAt = 0;

async function getBiliCookie() {
  if (process.env.BILI_COOKIE) return process.env.BILI_COOKIE;
  if (cachedCookie && Date.now() - cachedCookieAt < COOKIE_TTL_MS) {
    return cachedCookie;
  }

  try {
    const res = await fetch('https://api.bilibili.com/x/frontend/finger/spi', {
      headers: BILI_HEADERS,
    });
    const text = await res.text();
    if (!res.ok || text.trimStart().startsWith('<')) return '';
    const json = JSON.parse(text);
    const b3 = json?.data?.b_3;
    const b4 = json?.data?.b_4;
    if (b3 && b4) {
      cachedCookie = `buvid3=${b3}; buvid4=${b4}`;
      cachedCookieAt = Date.now();
      return cachedCookie;
    }
  } catch {
    // Fallback to cookie-less request
  }
  return '';
}

async function fetchBiliJson(url, headers) {
  const res = await fetch(url, { headers });
  const text = await res.text();

  if (text.trimStart().startsWith('<')) {
    const err = new Error(
      `Bilibili returned HTML instead of JSON (HTTP ${res.status}), likely blocked by anti-bot/WAF`
    );
    err.status = 502;
    err.upstreamStatus = res.status;
    throw err;
  }

  let json;
  try {
    json = JSON.parse(text);
  } catch {
    const err = new Error(`Invalid JSON from Bilibili (HTTP ${res.status})`);
    err.status = 502;
    err.upstreamStatus = res.status;
    throw err;
  }

  if (!res.ok) {
    const err = new Error(json?.message || `Bilibili HTTP ${res.status}`);
    err.status = 502;
    err.upstreamStatus = res.status;
    throw err;
  }

  return json;
}

function collectAudioCandidates(playJson) {
  const urls = [];
  const dashAudio = playJson?.data?.dash?.audio;
  if (Array.isArray(dashAudio) && dashAudio.length > 0) {
    const sorted = [...dashAudio].sort((a, b) => (b.bandwidth || 0) - (a.bandwidth || 0));
    for (const track of sorted) {
      const base = track.baseUrl || track.base_url;
      if (base) urls.push({ url: base, contentType: track.mimeType || track.mime_type || 'audio/mp4' });
      const backups = track.backupUrl || track.backup_url || [];
      for (const backup of backups) {
        if (backup) urls.push({ url: backup, contentType: track.mimeType || track.mime_type || 'audio/mp4' });
      }
    }
  }

  const durl = playJson?.data?.durl;
  if (urls.length === 0 && Array.isArray(durl) && durl[0]?.url) {
    urls.push({ url: durl[0].url, contentType: 'video/mp4' });
    const backups = durl[0].backup_url || [];
    for (const backup of backups) {
      if (backup) urls.push({ url: backup, contentType: 'video/mp4' });
    }
  }

  return urls;
}

export default async function handler(req, res) {
  // 1. 处理跨域
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Range');
  res.setHeader('Access-Control-Expose-Headers', 'Content-Type, Content-Length, Content-Range, Accept-Ranges');

  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'GET') return res.status(405).json({ error: 'Method not allowed' });

  const bvid = typeof req.query.bvid === 'string' ? req.query.bvid.trim() : '';
  const action = typeof req.query.action === 'string' ? req.query.action : 'audio';

  if (!bvid) return res.status(400).json({ error: 'Missing bvid' });
  if (!BVID_RE.test(bvid)) return res.status(400).json({ error: 'Invalid bvid format' });

  try {
    const cookie = await getBiliCookie();
    const requestHeaders = cookie ? { ...BILI_HEADERS, Cookie: cookie } : BILI_HEADERS;

    // 获取基本信息
    const infoJson = await fetchBiliJson(
      `https://api.bilibili.com/x/web-interface/view?bvid=${encodeURIComponent(bvid)}`,
      requestHeaders
    );

    if (action === 'info') return res.status(200).json(infoJson);

    if (infoJson.code !== 0 || !infoJson.data?.cid) {
      const status = infoJson.code === -404 || infoJson.code === 62002 ? 404 : 502;
      return res.status(status).json({ error: infoJson.message || 'Video info not found', code: infoJson.code });
    }

    // 获取播放地址
    const cid = infoJson.data.cid;
    const playJson = await fetchBiliJson(
      `https://api.bilibili.com/x/player/playurl?bvid=${encodeURIComponent(bvid)}&cid=${cid}&fnval=16`,
      requestHeaders
    );

    if (playJson.code !== 0 || !playJson.data) {
      return res.status(502).json({ error: playJson.message || 'Failed to get playurl', code: playJson.code });
    }

    const candidates = collectAudioCandidates(playJson);
    if (candidates.length === 0) {
      return res.status(502).json({ error: 'No audio track found for this video' });
    }

    const audioHeaders = { ...requestHeaders };
    if (req.headers.range) {
      audioHeaders.Range = req.headers.range;
    }

    let audioStream = null;
    let fallbackContentType = 'audio/mp4';
    let lastStatus = 502;

    const controller = new AbortController();
    res.on('close', () => {
      if (!res.writableEnded) controller.abort();
    });

    for (const candidate of candidates) {
      try {
        const upstream = await fetch(candidate.url, {
          headers: audioHeaders,
          signal: controller.signal,
        });
        if (upstream.ok && upstream.body) {
          audioStream = upstream;
          fallbackContentType = candidate.contentType;
          break;
        }
        lastStatus = upstream.status;
      } catch (err) {
        if (controller.signal.aborted) return;
      }
    }

    if (!audioStream) {
      return res.status(502).json({ error: `Failed to fetch audio stream (last status: ${lastStatus})` });
    }

    const upstreamContentType = audioStream.headers.get('content-type');
    const contentType =
      !upstreamContentType || upstreamContentType === 'application/octet-stream'
        ? fallbackContentType
        : upstreamContentType;
    const contentRange = audioStream.headers.get('content-range');
    const contentLength = audioStream.headers.get('content-length');

    res.status(audioStream.status);
    res.setHeader('Content-Type', contentType);
    if (contentRange) res.setHeader('Content-Range', contentRange);
    if (contentLength) res.setHeader('Content-Length', contentLength);
    res.setHeader('Accept-Ranges', 'bytes');

    for await (const chunk of audioStream.body) {
      if (res.destroyed || controller.signal.aborted) break;
      res.write(chunk);
    }
    res.end();
  } catch (e) {
    if (e?.name === 'AbortError') return;
    const status = e?.status || 500;
    res.status(status).json({
      error: e?.message || 'Internal proxy error',
      ...(e?.upstreamStatus ? { upstreamStatus: e.upstreamStatus } : {}),
    });
  }
}