import { calendar, cast, checkQuestion } from './engine.js'
import { explain, localReply } from './reading.js'
import { platforms, findPlatform, chatAddress } from './providers.js'
import {
  applyProfile,
  clearProfile,
  getProfile,
  interpret,
  listModels,
  normalizeAddress,
  testProfile,
} from './ai-client.js?v=2'

const $ = (selector) => document.querySelector(selector)
const esc = (value) =>
  String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
const icons = {
  book: '<path d="M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14"/>',
  history: '<path d="M3 4v6h6M3.3 10a9 9 0 1 1 1.1 7M12 7v5l3.5 2"/>',
  settings:
    '<path d="m9.5 3 1-1h3l1 1 .4 1.9 1.8 1 2-.65 1.25.4 1.65 3-.35 1.35-1.55 1.35v1.9l1.55 1.35.35 1.35-1.65 3-1.25.4-2-.65-1.8 1-.4 1.9-1 .75h-3l-1-.75-.4-1.9-1.8-1-2 .65-1.25-.4-1.65-3 .35-1.35 1.55-1.35v-1.9L2.75 10 2.4 8.65l1.65-3 1.25-.4 2 .65 1.8-1Z"/><circle cx="12" cy="12.2" r="3.5"/>',
  heart: '<path d="M12 21C10 19 2 14 2 8.8A5.3 5.3 0 0 1 12 6a5.3 5.3 0 0 1 10 2.8C22 14 14 19 12 21Z"/>',
  work: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M2 12q10 4 20 0M12 13v3"/>',
  coin: '<circle cx="12" cy="12" r="9.5"/><path d="M9 9h6v6H9z"/>',
  search: '<circle cx="10.6" cy="10.6" r="7.4"/><path d="m16 16 5.5 5.5"/>',
  clock: '<circle cx="12" cy="12" r="9.4"/><path d="M12 6.5v6l4 2"/>',
  dice: '<g transform="rotate(-12 12 12)"><rect width="17" height="17" x="3.5" y="3.5" rx="4"/><path stroke-width="2.4" d="M8 8v.1M16 8v.1M12 12v.1M8 16v.1M16 16v.1"/></g>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  check: '<path d="m5 12 4.5 5L19 7"/>',
  back: '<path d="m10 5-7 7 7 7M3 12h18"/>',
  next: '<path d="m9 5 7 7-7 7"/>',
  trash: '<path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7"/>',
  send: '<path d="m3 9 18-6-6 18-4-8-8-4ZM11 13 21 3"/>',
  ai: '<path d="M10 4Q9 12 2 13q7 1 8 9 1-8 8-9-7-1-8-9ZM19 2v6m-3-3h6M19 17v4m-2-2h4"/>',
  copy: '<rect x="8" y="8" width="13" height="13" rx="2"/><path d="M5 16H4a1 1 0 0 1-1-1V5a2 2 0 0 1 2-2h10a1 1 0 0 1 1 1v1"/>',
  bagua:
    '<g stroke-width="1.15" stroke-linecap="butt">' +
    ['111', '110', '101', '100', '000', '001', '010', '011']
      .map(
        (bits, i) =>
          `<g transform="rotate(${i * 45} 12 12)">` +
          [...bits]
            .map((b, j) => `<path d="M9.5 ${5.4 - j * 1.9}${b === '1' ? 'h5' : 'h2m1 0h2'}"/>`)
            .join('') +
          '</g>',
      )
      .join('') +
    '</g><circle cx="12" cy="12" r="4.9" stroke-width=".8"/><path stroke="none" fill="currentColor" d="M12 7.1a4.9 4.9 0 0 1 0 9.8 2.45 2.45 0 0 0 0-4.9 2.45 2.45 0 0 1 0-4.9"/>',
}
const icon = (name) =>
  `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`
document.querySelectorAll('[data-icon]').forEach((el) => (el.outerHTML = icon(el.dataset.icon)))
const samples = [
  '我和对方的关系，接下来一个月会有怎样的变化？',
  '这周的面试，我该留意哪些地方？',
  '这个月想增加收入，可以从哪里着手？',
  '昨天钥匙在家里不见了，可以从哪里开始找？',
]
const question = $('#question')
const form = $('#ask')
const modal = $('#modal')
const book = $('#reading')
const storageKey = 'meihua.' + new URL('.', location.href).pathname + '.v1.'
const prefKey = storageKey + 'keep'
const records = new Map()
let active,
  toastTimer,
  working,
  selectedSample = -1,
  aiEnabled = false
let settings = getProfile()
let keep = false
let canSave = true
const report = (el, message = '') => {
  el.textContent = message
  el.hidden = !message
}
function toast(message) {
  clearTimeout(toastTimer)
  report($('#toast'), message)
  toastTimer = setTimeout(() => report($('#toast')), 3000)
}
function showModal(title, html) {
  $('#modal-title').textContent = title
  $('#modal-body').innerHTML = html
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
$('#modal-close').onclick = () => modal.close()
modal.onclick = (e) => {
  if (e.target !== modal) return
  const b = modal.getBoundingClientRect()
  if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) modal.close()
}
function syncQuestion() {
  if (question.value !== samples[selectedSample]) selectedSample = -1
  $('#counter').textContent = question.value.length + ' / 200'
  const freeText = !!question.value && selectedSample < 0
  $('#examples').hidden = freeText
  $('#erase').hidden = !freeText
  document
    .querySelectorAll('[data-example]')
    .forEach((el, i) => el.classList.toggle('selected', i === selectedSample))
  report($('#form-error'))
}
$('#examples').onclick = (e) => {
  const btn = e.target.closest('button')
  if (!btn) return
  selectedSample = Number(btn.dataset.example)
  question.value = samples[selectedSample]
  syncQuestion()
  question.focus()
  question.select()
}
$('#erase').onclick = () => {
  question.value = ''
  syncQuestion()
  question.focus()
}
question.oninput = syncQuestion
function syncMethod() {
  $('#number-fields').hidden = form.elements.method.value !== 'numbers'
  report($('#form-error'))
}
form.onchange = (e) => {
  if (e.target.name === 'method') syncMethod()
}
$('#number-fields').oninput = () => report($('#form-error'))
function now() {
  try {
    const cal = calendar(Date.now())
    $('#lunar-now').textContent = cal.label.split('年')[1]
    $('#lunar-now').title = cal.date + ' 北京时间'
  } catch {
    $('#lunar-now').textContent = '请检查农历支持'
  }
}
now()
setInterval(now, 15000)
document.addEventListener('visibilitychange', now)
syncMethod()
syncQuestion()

try {
  keep = localStorage.getItem(prefKey) === 'on'
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i)
    if (!key.startsWith(storageKey) || key === prefKey) continue
    try {
      const r = JSON.parse(localStorage.getItem(key))
      if (
        !/^[\da-f-]{36}$/.test(r.id) ||
        storageKey + r.id !== key ||
        !Array.isArray(r.chat) ||
        !r.chat.every((t) => typeof t?.q === 'string' && typeof t.a === 'string')
      )
        continue
      checkQuestion(r.question)
      cast(r)
      records.set(r.id, r)
    } catch {
      /* 忽略损坏的单条卦录 */
    }
  }
} catch {
  canSave = false
  keep = false
}

function save(record) {
  if (!record.remember) return
  records.set(record.id, record)
  try {
    localStorage.setItem(storageKey + record.id, JSON.stringify(record))
  } catch {
    toast('浏览器存储不可用或已满，本次更改只会保留到关闭页面。')
  }
}
function showHistory() {
  const list = [...records.values()].sort((a, b) => b.at - a.at)
  showModal(
    '历史卦录',
    `<p class="muted">${keep ? '卦录保存在当前浏览器中，可点开回看或继续追问。' : '新卦录默认不保存。需要回看时，可在 AI 设置中打开「保存新卦录」。'}</p>` +
      (list.length
        ? list
            .map((r) => {
              const g = cast(r)
              return `<div class="record"><button data-view="${r.id}"><strong>${esc(r.question)}</strong>
        <small>${g.cal.date}　${g.original.name} 之 ${g.changed.name}${r.note ? ' · 已复盘' : ''}</small></button>
        <button class="icon-button" data-delete="${r.id}" aria-label="删除本条卦录">${icon('trash')}</button></div>`
            })
            .join('')
        : '<div class="empty">还没有卦录</div>'),
  )
  document.querySelectorAll('[data-view]').forEach(
    (btn) =>
      (btn.onclick = () => {
        modal.close()
        visit(records.get(btn.dataset.view))
      }),
  )
  document.querySelectorAll('[data-delete]').forEach(
    (btn) =>
      (btn.onclick = () => {
        const id = btn.dataset.delete
        showModal(
          '删除这条卦录？',
          `<p>${esc(records.get(id).question)}</p><p class="muted">追问和复盘也会一并删除，无法恢复。</p>
      <div class="actions"><button class="secondary" id="cancel-delete">取消</button><button class="primary" id="confirm-delete">确认删除</button></div>`,
        )
        $('#cancel-delete').onclick = showHistory
        $('#confirm-delete').onclick = () => {
          try {
            localStorage.removeItem(storageKey + id)
          } catch {
            toast('当前浏览器无法删除卦录。')
            return
          }
          records.delete(id)
          if (active?.id === id) {
            active.remember = false
            home()
          }
          showHistory()
        }
      }),
  )
}
$('#history-open').onclick = showHistory
$('#guide-open').onclick = () =>
  showModal(
    '起卦指南',
    `
  <h3>一卦只问一件事</h3><p>把事情和时间范围说清楚，例如“下周与客户谈合作，我该注意什么？” 不需要提供姓名或生辰。</p>
  <h3>时间起卦</h3><p>按点击起卦时的北京时间，以农历年支数、月、日之和取上卦，再加时支数取下卦和动爻。子为 1，亥为 12，23 点进入子时，零点换日，闰月沿用原月数。同一日的同一时辰排出的卦相同。</p>
  <h3>报数起卦</h3><p>凭直觉写两个 1 到 999 的整数。第一个数取上卦，第二个数取下卦，两数之和取动爻，不另加时辰。</p>
  <h3>如何读卦</h3><p>卦数除以 8 取余，动爻除以 6 取余，余零分别取 8、6。爻从下往上数。以本卦看当下，互卦看过程，变卦看变化。红色标出本卦动爻。</p>
  <p>可在结果页展开推演依据，或沿用原卦追问。若有新事情，请另起一卦。</p>
  <h3>使用自己的模型</h3><p>点右上角「AI 设置」，选择发放密钥的平台，核对域名后填写专用密钥。可直接用推荐模型，也可以点「获取模型」或手动填写模型 ID。其他接口请选择「自定义」。点「测试连接」后再「应用设置」。服务商须允许浏览器跨域调用。密钥仅在本页内存中使用，刷新后需重新填写。</p>
  <p class="muted">时间法及体用参考《梅花易数》卷一至卷三。报数法和白话短释为本应用选用的解读方式。卦象不能可靠预测未来，重要决定请依据事实和专业意见。</p>`,
  )

const privacy =
  '浏览器会直接把问题、农历时间、卦象和本卦最近四轮对话发给你选择的模型服务，费用由你的账户承担。其他卦录与复盘不会发送。'
let testing
function clearKeys() {
  testing?.abort()
  working?.abort()
  clearProfile()
  settings = getProfile()
  aiEnabled = false
  if ($('#api-key')) $('#api-key').value = ''
  updateAIControls()
}
window.addEventListener('pagehide', () => {
  clearKeys()
  if (modal.open) modal.close()
})
modal.addEventListener('close', () => {
  testing?.abort()
  if ($('#api-key')) $('#api-key').value = ''
  if (!modal.open) $('#modal-body').replaceChildren()
})

function showSettings(next = null) {
  const provided = settings.available
  showModal(
    'AI 设置',
    `
    <section class="api-panel">
      <div class="api-heading"><h3>连接自己的模型</h3><small>${provided ? '密钥仅本页有效' : '尚未配置'}</small></div>
      <label for="api-platform">模型平台</label>
      <select id="api-platform" autocomplete="off">
        <option value="">请选择发放 API Key 的平台</option>
        ${platforms.map((p) => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}
        <option value="custom">自定义 · 其他兼容平台</option>
      </select>
      <div id="api-custom" hidden>
        <label for="api-format">接口类型</label>
        <select id="api-format">
          <option value="openai">OpenAI 兼容 · Chat Completions</option>
          <option value="anthropic">Anthropic Messages · x-api-key</option>
          <option value="anthropic-bearer">Anthropic Messages · Bearer</option>
        </select>
        <label for="api-address">API 地址</label>
        <input id="api-address" type="url" placeholder="https://…/v1" autocomplete="off" spellcheck="false">
      </div>
      <p id="destination" class="muted"></p>
      <p id="platform-note" class="muted" hidden></p>
      <label for="api-key">API Key</label>
      <input id="api-key" type="password" autocomplete="new-password" aria-describedby="key-note destination" placeholder="请输入自己的 API Key" spellcheck="false">
      <p id="key-note" class="muted">刷新或关闭后清除。建议使用限额密钥。</p>
      <div id="model-picker">
        <div class="api-model-head">
          <label for="api-model-select">对话模型</label>
          <button id="fetch-models" type="button">获取模型</button>
        </div>
        <select id="api-model-select" aria-describedby="model-note list-status" autocomplete="off"></select>
        <p class="muted" id="list-status" role="status" hidden></p>
      </div>
      <div id="manual-model" hidden>
        <label for="api-model">模型 ID</label>
        <input id="api-model" placeholder="请输入服务商提供的完整模型 ID" autocomplete="off" spellcheck="false" maxlength="200">
      </div>
      <p id="model-note" class="muted" aria-live="polite" hidden></p>
      <div class="api-buttons">
        <button class="secondary" id="test-api">测试连接</button>
        ${provided ? '<button id="reset-api">清除本页密钥</button>' : ''}
      </div>
      <p id="api-feedback" role="status" hidden></p>
      <p class="muted">测试只发固定短句，可能计费。接口需要允许浏览器跨域请求。</p>
    </section>
    <label class="switch-row">自动使用 AI 解读<input id="auto" type="checkbox" ${aiEnabled ? 'checked' : ''}></label>
    <p class="muted">${privacy}</p>
    <label class="switch-row">保存新卦录<input id="keep" type="checkbox" ${keep ? 'checked' : ''} ${canSave ? '' : 'disabled'}></label>
    <p class="muted">${canSave ? '开启后，问题与回答将留在当前浏览器。请勿在共用设备上开启。' : '当前浏览器无法保存卦录。'}</p>
    <div class="actions"><button class="primary" id="apply">${next ? '应用并继续' : '应用设置'}</button></div>`,
  )
  const panel = $('.api-panel')
  const platform = $('#api-platform'),
    format = $('#api-format'),
    address = $('#api-address'),
    model = $('#api-model'),
    pick = $('#api-model-select'),
    key = $('#api-key')
  const test = $('#test-api'),
    apply = $('#apply'),
    feedback = $('#api-feedback'),
    reset = $('#reset-api'),
    fetchModels = $('#fetch-models'),
    listStatus = $('#list-status')
  const auto = $('#auto'),
    keepInput = $('#keep'),
    dest = $('#destination')
  const draft = () => ({
    platform: platform.value,
    format: format.value,
    address: address.value.trim(),
    model: model.value.trim(),
    key: key.value.trim(),
  })
  const update = () => {
    report(feedback)
    let url
    try {
      url = normalizeAddress(address.value, format.value)
    } catch {}
    dest.textContent = url
      ? '密钥接收方 · ' + url.host
      : platform.value
        ? '请填写模型服务商提供的 HTTPS 地址。'
        : '密钥前缀可能相同，请根据申请密钥的网站选择。'
    dest.title = url?.href || ''
    key.placeholder = !platform.value
      ? '请先选择平台'
      : provided &&
          url?.href === settings.address &&
          format.value === settings.format &&
          platform.value === settings.platform
        ? '已配置，留空沿用本页密钥'
        : '请输入自己的 API Key'
  }
  const info = (message, success = false) => {
    feedback.className = success ? 'tested' : 'error'
    report(feedback, message)
    feedback.scrollIntoView({ block: 'nearest' })
  }
  const lock = (busy) => {
    for (const el of [platform, format, address, model, key, apply, test, pick, fetchModels, auto])
      el.disabled = busy
    if (!busy) {
      pick.disabled = fetchModels.disabled = !findPlatform(platform.value)
      test.disabled = key.disabled = !platform.value
    }
  }
  let catalog
  function showChoice() {
    const preset = findPlatform(platform.value)
    const selected = preset?.models.find((m) => m.id === pick.value)
    const manual = platform.value === 'custom' || (preset && !pick.value)
    $('#manual-model').hidden = !manual
    if (!manual) model.value = pick.value
    const hint = $('#model-note')
    hint.classList.toggle('recommended', !!selected?.reason)
    report(hint, selected?.reason ? '推荐 · ' + selected.reason : selected?.note)
    if (catalog) {
      const notice =
        pick.value && !catalog.includes(pick.value)
          ? '当前预设未列出，可展开更换。'
          : '请测试连接以确认权限。'
      report(listStatus, `平台返回 ${catalog.length} 个候选模型。${notice}`)
    } else report(listStatus)
  }
  function renderModels(current, ids, manual = false) {
    const preset = findPlatform(platform.value)
    catalog = ids
    pick.replaceChildren()
    if (preset) {
      const names = new Map(preset.models.map((m) => [m.id, m.reason ? '推荐 · ' + m.id : m.id]))
      const add = (group, id) => group.append(new Option(names.get(id) || id, id))
      if (ids) {
        const returned = new Set(ids)
        const group = document.createElement('optgroup')
        group.label = '平台返回'
        for (const id of names.keys()) if (returned.has(id)) add(group, id)
        for (const id of ids) if (!names.has(id)) add(group, id)
        pick.append(group)
        const missing = [...names.keys()].filter((id) => !returned.has(id))
        if (missing.length) {
          const fallback = document.createElement('optgroup')
          fallback.label = '其他预设 · 请确认权限'
          for (const id of missing) add(fallback, id)
          pick.append(fallback)
        }
      } else {
        for (const id of names.keys()) add(pick, id)
        if (current && !names.has(current)) add(pick, current)
      }
      pick.append(new Option('手动填写模型 ID', ''))
      if (manual) pick.value = ''
      else if (current && (!ids || ids.includes(current) || names.has(current))) pick.value = current
      else if (current) pick.value = ''
    } else if (!platform.value) {
      pick.append(new Option('选择平台后显示推荐模型', ''))
    }
    showChoice()
  }
  function changePlatform(initial = false) {
    const preset = findPlatform(platform.value)
    const custom = platform.value === 'custom'
    key.value = ''
    model.value = initial ? settings.model || '' : ''
    format.value = initial ? settings.format || 'openai' : 'openai'
    address.value = preset ? chatAddress(preset) : initial ? settings.address || '' : ''
    $('#api-custom').hidden = !custom
    $('#model-picker').hidden = custom
    report($('#platform-note'), preset?.hint)
    renderModels(model.value)
    lock(false)
    update()
  }
  platform.value = settings.platform || ''
  changePlatform(true)
  platform.onchange = () => changePlatform()
  pick.onchange = () => {
    model.value = ''
    showChoice()
    update()
    if (!pick.value) model.focus()
  }
  key.oninput = () => {
    if (catalog) renderModels(pick.value, null, !pick.value)
    report(feedback)
  }
  model.oninput = () => report(feedback)
  address.oninput = () => {
    key.value = ''
    update()
  }
  format.onchange = () => {
    key.value = ''
    address.value = address.value.replace(
      /\/(?:chat\/completions|messages)\/?$/,
      format.value === 'openai' ? '/chat/completions' : '/messages',
    )
    update()
  }
  fetchModels.onclick = async () => {
    const controller = (testing = new AbortController())
    lock(true)
    fetchModels.textContent = '正在获取…'
    report(feedback)
    try {
      const ids = await listModels(draft(), controller.signal)
      if (controller.signal.aborted || !panel.isConnected) return
      renderModels(model.value, ids, !pick.value)
    } catch (e) {
      if (!controller.signal.aborted) info(e.message + ' 仍可选择预设或手动填写模型 ID。')
    } finally {
      if (testing === controller) testing = null
      fetchModels.textContent = '获取模型'
      lock(false)
    }
  }
  if (reset)
    reset.onclick = () => {
      clearKeys()
      modal.close()
      toast('已清除本页密钥，已关闭 AI 解读')
    }
  test.onclick = async () => {
    const controller = (testing = new AbortController())
    lock(true)
    test.textContent = '正在测试…'
    report(feedback)
    try {
      await testProfile(draft(), controller.signal)
      if (panel.isConnected) info('连接成功，模型已返回文字。请应用设置。', true)
    } catch (e) {
      if (!controller.signal.aborted) info(e.message)
    } finally {
      if (testing === controller) testing = null
      test.textContent = '测试连接'
      lock(false)
    }
  }
  apply.onclick = () => {
    if (provided || next || auto.checked || address.value || model.value || key.value) {
      try {
        settings = applyProfile(draft())
      } catch (e) {
        info(e.message)
        return
      }
    }
    key.value = ''
    aiEnabled = auto.checked && settings.available
    keep = keepInput.checked
    if (canSave)
      try {
        localStorage.setItem(prefKey, keep ? 'on' : 'off')
      } catch {
        keep = false
        canSave = false
      }
    modal.close()
    updateAIControls()
    if (next) acceptAI(next)
    else toast('设置已生效')
  }
}
$('#settings-open').onclick = () => showSettings()

function acceptAI(next) {
  if (!settings.available) return showSettings(next)
  if (aiEnabled) return next()
  showModal(
    '启用 AI 解读',
    `<p>使用 ${esc(settings.provider)} 的 ${esc(settings.model)}。</p>
    <p>${privacy}</p><p class="muted">本页后续起卦与追问将自动调用 AI。你可以在 AI 设置中关闭，或刷新页面清除密钥。</p>
    <div class="actions"><button class="secondary" id="decline">仅用本地</button><button class="primary" id="accept">同意并解读</button></div>`,
  )
  $('#decline').onclick = () => modal.close()
  $('#accept').onclick = () => {
    aiEnabled = true
    modal.close()
    updateAIControls()
    next()
  }
}
function draw(title, h, line = 0) {
  const bars = [...h.lines]
    .map((bit, i) => `<b class="${bit === '1' ? 'yang' : 'yin'} ${i + 1 === line ? 'moving' : ''}"></b>`)
    .reverse()
    .join('')
  return `<figure><small>${title}</small><div class="lines" aria-hidden="true">${bars}</div>
    <figcaption>${h.name}</figcaption><span>上${h.upper.label} · 下${h.lower.label}</span></figure>`
}

function proof(r, g) {
  const {
    cal,
    inputs: [a, b, c],
    original,
  } = g
  const source =
    r.method === 'time'
      ? `${cal.yearName[1]}年取 ${cal.yearNumber}，农历${cal.leap ? '闰' : ''}${cal.month} 月 ${cal.day} 日，${cal.hourName}取 ${cal.hourNumber}。上卦取数 ${cal.yearNumber} + ${cal.month} + ${cal.day} = ${a}，加时数得 ${b}，用于下卦及动爻。`
      : `第一个数 ${a} 取上卦，第二个数 ${b} 取下卦。两数相加为 ${c}，取动爻。`
  const calc = (v, mod) => `${v} ÷ ${mod} 余 ${v % mod}${v % mod === 0 ? '，取 ' + mod : ''}`
  return `<details><summary>查看推演依据 ${icon('next')}</summary>
    <p>${source}</p>
    <p>上卦　${calc(a, 8)}，为${original.upper.name}。<br>下卦　${calc(b, 8)}，为${original.lower.name}。<br>动爻　${calc(c, 6)}，为${g.lineName}。</p>
    <p>从下往上，以第 2 至 4 爻为下卦，第 3 至 5 爻为上卦，合成互卦「${g.mutual.name}」。本应用对乾、坤两卦也沿用这一取法。</p>
    <p>${g.lineName}由${original.lines[g.moving - 1] === '1' ? '阳转阴' : '阴转阳'}，得「${g.changed.name}」。不动的一卦为体，含动爻的一卦为用。${g.body.label}为体，${g.use.label}为用，形成${g.current}。变后${g.after.label}为用，形成${g.later}。</p>
    <p class="muted">参考《梅花易数》卷一「年月日时起例」、卷三「体用互变之诀」。卦义短释为现代转述。</p>
    </details>`
}

function updateAIControls() {
  if (!active || !$('#mode')) return
  $('#mode').textContent = aiEnabled ? 'AI 追问已开启' : '本地解读'
  $('#ai-read').hidden = active.chat.some((t) => !t.q)
  $('#ai-read').disabled = !!working
  $('#send').disabled = !!working
  $('#followup').disabled = !!working
  $('#followup').placeholder = aiEnabled ? '围绕这件事继续问 AI…' : '沿用原卦追问…'
  $('#stop').hidden = !working
  $('#pending').hidden = !working
  $('#quick').hidden = !!working
  $('#ai-help').textContent = aiEnabled
    ? '本次追问将使用 AI，沿用当前卦象。'
    : '本地可解释体用、过程和建议。更具体的问题可以启用 AI。'
}

function renderChat() {
  const deep = active.chat.find((t) => !t.q)
  $('#deep-answer').innerHTML = deep
    ? `<div class="answer"><strong>${icon('ai')} AI 深度解读</strong><p>${esc(deep.a)}</p></div>`
    : ''
  $('#messages').innerHTML = active.chat
    .filter((t) => t.q)
    .map(
      (t) =>
        `<p class="mine">${esc(t.q)}</p><div class="answer"><strong>${t.ai ? icon('ai') + ' AI 回答' : '本地解读'}</strong><p>${esc(t.a)}</p></div>`,
    )
    .join('')
  updateAIControls()
}

function reading(r) {
  const g = cast(r),
    view = explain(g, r.question)
  book.innerHTML = `<div class="toolbar">
    <button id="new">${icon('back')}另起一卦</button>
    <button id="copy">${icon('copy')}复制卦例</button>
  </div>
  <article class="box">
    <p class="date">${r.method === 'time' ? '时间起卦' : '报数起卦　' + g.inputs.slice(0, 2).join('、')}　${g.cal.date} 北京时间</p>
    <h2 tabindex="-1">${esc(r.question)}</h2>
    <div class="charts">${draw('本卦', g.original, g.moving)}${draw('互卦', g.mutual)}${draw('变卦', g.changed)}</div>
    <div class="traits"><span>${g.lineName}动</span><span>体 · ${g.body.label}</span><span>用 · ${g.use.label}</span><span>${g.current}</span></div>
    ${proof(r, g)}
    <div class="summary-head">
      <h3>卦象解读</h3>
      <button id="ai-read" class="secondary">${icon('ai')}AI 深度解读</button>
    </div>
    <div id="deep-answer" aria-live="polite"></div>
    <div id="deep-error" role="alert" class="error" hidden></div>
    <p class="muted">本地规则 · ${view.topic}</p>
    <p class="judgement">${view.title}</p>
    <p>${view.summary}</p>
    ${view.sensitive ? '' : `<p>${view.middle}</p>`}
    <div class="action"><strong>可以尝试</strong>${view.action}</div>
    <div id="chat">
      <div id="messages"></div>
      <div id="pending" role="status" hidden>正在解读这一卦…<button id="stop">取消</button></div>
      <div id="ai-error" class="error" role="alert" hidden></div>
    </div>
    <form id="follow-form">
      <div class="summary-head"><h3>继续追问</h3><small id="mode"></small></div>
      <div id="quick">${['为什么这样断？', '过程中要注意什么？', '下一步怎么做？'].map((q) => `<button type="button">${q}</button>`).join('')}</div>
      <div class="follow-entry">
        <textarea id="followup" rows="2" maxlength="200" aria-label="继续追问"></textarea>
        <button id="send" class="primary" aria-label="发送追问">${icon('send')}</button>
      </div>
      <p class="muted" id="ai-help"></p>
    </form>
    ${
      r.remember
        ? `<details id="feedback"><summary>记录实际结果 ${icon('next')}</summary>
      <textarea class="feedback-note" rows="3" maxlength="800" placeholder="事情后来怎么样了？写在这里，留待日后回看。" aria-label="复盘笔记">${esc(r.note || '')}</textarea>
      <button class="secondary" id="save-note">保存复盘</button></details>`
        : ''
    }
  </article>
  <p class="note">卦象与 AI 解读仅供文化体验，不能可靠预测未来。</p>`
  renderChat()
  $('#new').onclick = home
  $('#copy').onclick = async () => {
    try {
      const text = [
        r.question,
        g.cal.date + ' 北京时间 · ' + g.cal.label,
        r.method === 'time' ? '时间起卦' : '报数起卦 ' + g.inputs.slice(0, 2).join('、'),
        `本卦 ${g.original.name}，互卦 ${g.mutual.name}，变卦 ${g.changed.name}，${g.lineName}动。`,
        `体为${g.body.label}，用为${g.use.label}，${g.current}。`,
        view.title,
        view.summary,
        view.action,
        ...r.chat.map((t) => (t.q ? t.q + '\n' : '') + (t.ai ? 'AI 解读　' : '本地解读　') + t.a),
        '仅供传统文化体验。',
      ].join('\n\n')
      await navigator.clipboard.writeText(text)
      toast('卦例已复制')
    } catch {
      toast('浏览器未允许复制，请选中文字后手动复制。')
    }
  }
  if ($('#save-note'))
    $('#save-note').onclick = () => {
      r.note = $('.feedback-note').value.trim()
      toast('复盘已保存到历史卦录')
      save(r)
    }
  $('#ai-read').onclick = () => {
    if (active === r) acceptAI(() => askAI(null))
  }
  $('#stop').onclick = () => working?.abort()
  $('#follow-form').onsubmit = (e) => {
    e.preventDefault()
    follow()
  }
  $('#followup').onkeydown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
      e.preventDefault()
      follow()
    }
  }
  $('#quick').onclick = (e) => {
    if (e.target.matches('button')) {
      $('#followup').value = e.target.textContent
      follow()
    }
  }
}

function scrollToChat() {
  const el = $('#chat')
  if (el.getBoundingClientRect().bottom > innerHeight - 44 || el.getBoundingClientRect().top < 0) {
    const target = $('#messages').lastElementChild || el
    target.scrollIntoView({ block: 'start' })
  }
}

function addAnswer(q, a, ai) {
  active.chat.push({ q, a, ai })
  if (q) $('#followup').value = ''
  save(active)
  renderChat()
  if (q) scrollToChat()
}

async function follow() {
  if (working) return
  const input = $('#followup')
  let q
  try {
    q = checkQuestion(input.value)
  } catch {
    report($('#ai-error'), '请写下与原问题相关的追问。')
    input.focus()
    return
  }
  report($('#ai-error'))
  if (aiEnabled) return askAI(q)
  const answer = localReply(cast(active), active.question, q)
  if (answer) return addAnswer(q, answer, false)
  acceptAI(() => askAI(q))
}

async function askAI(q) {
  if (!aiEnabled || working || !active) return
  const controller = (working = new AbortController())
  const error = $(q ? '#ai-error' : '#deep-error')
  report(error)
  $(q ? '#messages' : '#deep-answer').after($('#pending'))
  updateAIControls()
  if (q) $('#pending').scrollIntoView({ block: 'nearest' })
  try {
    const answer = await interpret(active, q, controller.signal)
    if (working === controller && !controller.signal.aborted) addAnswer(q || '', answer, true)
  } catch (e) {
    if (working === controller && !controller.signal.aborted) report(error, e.message)
  } finally {
    if (working === controller) {
      working = null
      updateAIControls()
    }
  }
}

function changeView(record) {
  working?.abort()
  working = null
  active = record
  if (modal.open) modal.close()
  $('#home').hidden = !!record
  book.hidden = !record
  document.body.classList.toggle('result-page', !!record)
  if (record) reading(record)
  else book.replaceChildren()
  window.scrollTo(0, 0)
}
function home() {
  if (location.hash !== '#home') history.pushState(null, '', '#home')
  changeView(null)
}
function visit(record) {
  if (location.hash !== '#' + record.id) history.pushState(null, '', '#' + record.id)
  changeView(record)
}
$('.brand').onclick = (e) => {
  e.preventDefault()
  home()
}
function fromHash() {
  const id = location.hash.slice(1)
  const r = records.get(id)
  if (!r && id && id !== 'home') history.replaceState(null, '', '#home')
  changeView(r)
}
window.addEventListener('hashchange', fromHash)
fromHash()
if (new URLSearchParams(location.search).has('settings')) {
  history.replaceState(null, '', location.pathname + location.hash)
  showSettings()
}

form.onsubmit = (e) => {
  e.preventDefault()
  const method = form.elements.method.value
  const numbers =
    method === 'numbers'
      ? ['#first', '#second'].map((id) => {
          const value = $(id).value.normalize('NFKC').trim()
          return /^\d{1,3}$/.test(value) ? Number(value) : 0
        })
      : null
  let record
  try {
    record = {
      question: checkQuestion(question.value),
      method,
      numbers,
      at: Date.now(),
      id: crypto.randomUUID(),
      chat: [],
      remember: keep,
    }
    cast(record)
  } catch (err) {
    report($('#form-error'), err.message)
    if (!record) question.focus()
    else if (numbers) $(numbers[0] ? '#second' : '#first').focus()
    return
  }
  save(record)
  visit(record)
  form.reset()
  syncQuestion()
  syncMethod()
  if (aiEnabled) askAI(null)
}
