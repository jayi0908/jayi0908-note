<script setup>
import { ref, computed, watch } from 'vue'
import { ID3Writer } from 'browser-id3-writer'

const props = defineProps({
  id: { type: [String, Number], required: true },
  title: { type: String, default: '未知歌曲' },
  artist: { type: String, default: '未知歌手' },
  cover: { type: String, default: 'https://s4.music.126.net/style/web2/img/default/default_album.jpg' },
  audioUrl: { type: String, default: '' },
  from: { type: String, default: 'netease' } // 数据来源，决定 UI 渲染和下载逻辑
})

const WORKER_URL = 'https://bili-audio-proxy.jayi0908.cn' 
const CORS_PROXY_URL = 'https://music123-proxy.jayi0908.cn'

const isAudioResponse = (res) => {
  const ct = (res.headers.get('content-type') || '').toLowerCase()
  return !ct.includes('text/html') && !ct.includes('application/json') && !ct.includes('text/plain')
}

const fetchValidAudioBuffer = async (candidates, fetchOptions = {}) => {
  let lastError = '无法获取音频流'
  for (const url of candidates) {
    try {
      const res = await fetch(url, fetchOptions)
      if (!res.ok) {
        const errBody = await res.json().catch(() => null)
        lastError = errBody?.error || `无法获取音频流 (${res.status})`
        continue
      }
      if (!isAudioResponse(res)) {
        lastError = '接口返回了非音频内容（可能是 VIP、无版权或被风控拦截）'
        continue
      }
      const buffer = await res.arrayBuffer()
      if (buffer.byteLength < 500 * 1024) {
        lastError = '获取到的音频过小，可能是试听片段或被拦截'
        continue
      }
      return buffer
    } catch (err) {
      lastError = err?.message || lastError
    }
  }
  throw new Error(lastError)
}

const resolveNeteaseCandidates = async (id, explicitUrl) => {
  const candidates = []

  if (explicitUrl) {
    candidates.push(explicitUrl)
    if (!explicitUrl.includes(WORKER_URL) && !explicitUrl.includes(CORS_PROXY_URL)) {
      candidates.push(`${CORS_PROXY_URL}/?url=${encodeURIComponent(explicitUrl)}`)
    }
    return candidates
  }

  // 1. 优先尝试自有 Vercel 代理（Node.js 不剥离 X-Real-IP）解析直链，前端直连 m*.music.126.net
  try {
    const res = await fetch(`${WORKER_URL}/?action=netease&id=${encodeURIComponent(id)}`)
    if (res.ok) {
      const data = await res.json()
      if (data?.url) candidates.push(data.url)
    }
  } catch {
    // 忽略并走兜底源
  }

  // 2. 兜底：Meting 直链跳转（响应自带 Access-Control-Allow-Origin: *）
  candidates.push(`https://api.injahow.cn/meting/?server=netease&type=url&id=${encodeURIComponent(id)}`)

  // 3. 最终兜底：经代理转发 outer/url
  candidates.push(`${CORS_PROXY_URL}/?url=${encodeURIComponent(musicUrl.value)}`)

  return candidates
}

const customCoverUrl = ref(props.cover)
watch(() => props.cover, (newVal) => {
  customCoverUrl.value = newVal
})

const isDownloading = ref(false)
const downloadMsg = ref({ type: '', text: '' })

const musicUrl = computed(() => {
  if (props.audioUrl) return props.audioUrl
  if (props.from === 'bilibili') return `${WORKER_URL}/?bvid=${props.id}`
  return `https://music.163.com/song/media/outer/url?id=${props.id}.mp3`
})

const downloadSong = async () => {
  if (!props.id) return
  
  isDownloading.value = true
  downloadMsg.value = { type: '', text: '' }

  try {
    // 1. 获取音频流
    let audioBuffer
    if (props.from === 'bilibili') {
      // B站代理 CDN 要求携带 Range 头
      audioBuffer = await fetchValidAudioBuffer(
        [musicUrl.value],
        { headers: { Range: 'bytes=0-' } }
      )
    } else {
      const candidates = await resolveNeteaseCandidates(props.id, props.audioUrl)
      audioBuffer = await fetchValidAudioBuffer(candidates)
    }

    // 2. 核心分流逻辑
    if (props.from === 'bilibili') {
      // --- B站：直接打包原始音频流为 .m4a 格式 ---
      const blob = new Blob([audioBuffer], { type: 'audio/mp4' })
      const downloadUrl = URL.createObjectURL(blob)
      
      const a = document.createElement('a')
      a.href = downloadUrl
      a.download = `${props.artist} - ${props.title}.m4a`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(downloadUrl)

      downloadMsg.value = { type: 'success', text: '下载成功！(已保存为 .m4a)' }

    } else {
      // --- 网易云：标准的 MP3，进行封面缝合操作 ---
      const coverToUse = customCoverUrl.value || props.cover
      let proxyCoverUrl = coverToUse
      if (!coverToUse.includes(WORKER_URL) && !coverToUse.includes(CORS_PROXY_URL)) {
         proxyCoverUrl = `${CORS_PROXY_URL}/?url=${encodeURIComponent(coverToUse)}`
      }
      
      const coverRes = await fetch(proxyCoverUrl)
      if (!coverRes.ok) throw new Error('无法获取封面图片')
      const coverBuffer = await coverRes.arrayBuffer()

      const writer = new ID3Writer(audioBuffer)
      writer.setFrame('TIT2', props.title)
            .setFrame('TPE1', [props.artist])
            .setFrame('APIC', {
              type: 3,
              data: coverBuffer,
              description: 'Cover'
            })
      writer.addTag()

      const taggedBlob = new Blob([writer.arrayBuffer], { type: 'audio/mpeg' })
      const downloadUrl = URL.createObjectURL(taggedBlob)
      
      const a = document.createElement('a')
      a.href = downloadUrl
      a.download = `${props.artist} - ${props.title}.mp3`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(downloadUrl)

      downloadMsg.value = { type: 'success', text: '下载成功！(已缝合封面)' }
    }

  } catch (e) {
    console.error('[Download] 下载失败:', e)
    downloadMsg.value = { type: 'error', text: '❌ ' + (e.message || '下载失败') }
  } finally {
    isDownloading.value = false
  }
}
</script>

<template>
  <div class="download-box">
    <h4>💾 下载音频</h4>
    
    <template v-if="from === 'bilibili'">
      <p class="desc">B站音源采用高质量流媒体格式，将直接提取为您保存为 <b>.m4a</b> 格式（因格式限制，无法内嵌封面）。</p>
      <div class="input-group">
        <button :disabled="isDownloading" @click="downloadSong" class="bili-btn">
          {{ isDownloading ? '提取中...' : '直接下载原质音频 (.m4a)' }}
        </button>
      </div>
    </template>

    <template v-else>
      <p class="desc">直接点击下载，或替换下方链接使用你喜欢的图片作为封面：</p>
      <div class="input-group">
        <input 
          v-model="customCoverUrl" 
          type="text" 
          placeholder="输入图片直链 (例如 https://...)"
        />
        <button :disabled="isDownloading" @click="downloadSong">
          {{ isDownloading ? '打包中...' : '合成并下载 (.mp3)' }}
        </button>
      </div>
    </template>
    
    <div v-if="downloadMsg.text" class="msg" :class="downloadMsg.type">
      {{ downloadMsg.text }}
    </div>
  </div>
</template>

<style scoped>
.download-box {
  margin-top: 20px;
  background: var(--vp-c-bg-soft);
  padding: 16px;
  border-radius: 8px;
  border: 1px solid var(--vp-c-divider);
}
.download-box h4 {
  margin: 0 0 8px 0;
  font-size: 16px;
}
.download-box .desc {
  font-size: 13px;
  color: var(--vp-c-text-2);
  margin-bottom: 12px;
}
.input-group {
  display: flex;
  gap: 10px;
}
.input-group input {
  flex: 1;
  padding: 8px 12px;
  border: 1px solid var(--vp-c-divider);
  border-radius: 6px;
  background: var(--vp-c-bg);
  color: var(--vp-c-text-1);
  outline: none;
  font-size: 13px;
}
.input-group input:focus {
  border-color: #C20C0C;
}

/* 默认按钮样式（网易云红） */
.input-group button {
  padding: 8px 16px;
  background: #C20C0C;
  color: white;
  border: none;
  border-radius: 6px;
  cursor: pointer;
  font-weight: bold;
  font-size: 13px;
  white-space: nowrap;
  transition: opacity 0.2s, background-color 0.2s;
}

/* B站专属按钮样式（宽屏+B站蓝） */
.input-group button.bili-btn {
  width: 100%;
  background: #00a1d6;
  justify-content: center;
}
.input-group button.bili-btn:hover {
  background: #0093c4;
}

.input-group button:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.msg {
  margin-top: 10px;
  padding: 8px 12px;
  border-radius: 6px;
  font-size: 13px;
}
.msg.error { background: rgba(255, 77, 79, 0.1); color: #ff4d4f; }
.msg.success { background: rgba(82, 196, 26, 0.1); color: #52c41a; }
</style>