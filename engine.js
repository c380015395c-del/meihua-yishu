import { strokes } from './strokes.js'

export const methods = {
  combined: '文字＋时间',
  time: '传统时间',
  precise: '精细时间',
  text: '文字起卦',
  numbers: '报数起卦',
  random: '随机起卦',
}

// 每组爻从下往上存储。1 为阳爻，0 为阴爻。数组顺序即先天八卦数。
export const trigrams = [
  ['乾', '金', '111', '西北', '高处、圆形器具或金属物件旁'],
  ['兑', '金', '110', '西', '开口的袋子、缺角处或杯盏附近'],
  ['离', '火', '101', '南', '窗边、灯下或文件旁'],
  ['震', '木', '100', '东', '走动频繁的通道、木器附近'],
  ['巽', '木', '011', '东南', '木柜、布袋或细长的缝隙里'],
  ['坎', '水', '010', '北', '水池旁或低洼隐蔽处'],
  ['艮', '土', '001', '东北', '门槛、台阶或墙角'],
  ['坤', '土', '000', '西南', '收纳箱内、地面或堆放杂物的地方'],
].map(([name, element, lines, direction, place], i) => ({
  name,
  element,
  lines,
  direction,
  place,
  number: i + 1,
  label: name + element,
}))

// 行为上卦，列为下卦。短释为现代象意提示，非古籍原句。
const grid = [
  [
    '乾为天 主动开创，保持韧性',
    '天泽履 谨慎行事，留意分寸',
    '天火同人 求同存异，联合同行',
    '天雷无妄 守住本意，顺势而为',
    '天风姤 突然相遇，辨清来意',
    '天水讼 分歧显现，先求共识',
    '天山遁 暂退一步，保留余地',
    '天地否 上下阻隔，疏通信息',
  ],
  [
    '泽天夬 作出取舍，坦诚说明',
    '兑为泽 以言相悦，真诚沟通',
    '泽火革 条件改变，调整旧法',
    '泽雷随 顺应变化，择善而从',
    '泽风大过 负担过重，重新分担',
    '泽水困 资源受限，先解近忧',
    '泽山咸 彼此感应，观察回应',
    '泽地萃 人力汇聚，协调目标',
  ],
  [
    '火天大有 资源充足，妥善分配',
    '火泽睽 立场有别，小处求同',
    '离为火 看清所依，辨明细节',
    '火雷噬嗑 具体障碍，需要解决',
    '火风鼎 去旧取新，重整秩序',
    '火水未济 收尾未定，耐心衔接',
    '火山旅 身处新境，先求适应',
    '火地晋 逐渐显现，稳步向前',
  ],
  [
    '雷天大壮 力量渐强，克制冒进',
    '雷泽归妹 位置未定，厘清关系',
    '雷火丰 声势正盛，留意变化',
    '震为雷 突有变动，先稳心神',
    '雷风恒 保持节奏，着眼长久',
    '雷水解 压力松动，趁时化解',
    '雷山小过 细处用心，量力而行',
    '雷地豫 预先准备，调动热情',
  ],
  [
    '风天小畜 点滴积累，等待时机',
    '风泽中孚 以诚相待，兑现承诺',
    '风火家人 各尽其责，协调分工',
    '风雷益 互相补益，共享成果',
    '巽为风 柔和渗透，持续沟通',
    '风水涣 化解隔阂，重新凝聚',
    '风山渐 循序渐进，尊重过程',
    '风地观 静观全局，辨明方向',
  ],
  [
    '水天需 时机未到，等待条件',
    '水泽节 设定界限，适度节制',
    '水火既济 阶段告成，仍需维护',
    '水雷屯 起步不易，先理头绪',
    '水风井 回到根本，善用资源',
    '坎为水 险阻反复，谨慎试探',
    '水山蹇 道路受阻，另寻助力',
    '水地比 亲近互助，选择同伴',
  ],
  [
    '山天大畜 厚积薄发，储备能力',
    '山泽损 主动做减法，保留要点',
    '山火贲 修饰表达，重视实质',
    '山雷颐 留意言语，照顾所需',
    '山风蛊 整顿积弊，追溯原由',
    '山水蒙 认识尚浅，虚心请教',
    '艮为山 适时停步，守住界限',
    '山地剥 基础松动，先行修整',
  ],
  [
    '地天泰 上下相通，协力推进',
    '地泽临 机会临近，主动接洽',
    '地火明夷 暂敛锋芒，保存实力',
    '地雷复 重回起点，恢复节奏',
    '地风升 日积月累，稳步提升',
    '地水师 统筹人力，有序行动',
    '地山谦 谦和处事，听取意见',
    '坤为地 包容承接，耐心配合',
  ],
]

const fromLines = (bits) => trigrams.find((t) => t.lines === bits)
export const remainder = (n, base) => n % base || base
function hexagram(lines) {
  const upper = fromLines(lines.slice(3)),
    lower = fromLines(lines.slice(0, 3))
  const [name, theme] = grid[upper.number - 1][lower.number - 1].split(' ')
  return { upper, lower, lines, name, theme }
}

export function relation(body, other) {
  // 木火土金水顺序相生，隔位相克
  const cycle = '木火土金水'
  const diff = cycle.indexOf(other.element) - cycle.indexOf(body.element)
  return ['体用比和', '体生用', '体克用', '用克体', '用生体'][(diff + 5) % 5]
}

export function derive(top, bottom, moving) {
  if (
    ![top, bottom, moving].every(Number.isInteger) ||
    top < 1 ||
    bottom < 1 ||
    top > 8 ||
    bottom > 8 ||
    moving < 1 ||
    moving > 6
  )
    throw Error('卦数或动爻超出范围。')
  const bits = trigrams[bottom - 1].lines + trigrams[top - 1].lines
  const original = hexagram(bits)
  const mutual = hexagram(bits.slice(1, 4) + bits.slice(2, 5))
  const changed = hexagram(
    bits.slice(0, moving - 1) + (bits[moving - 1] === '1' ? '0' : '1') + bits.slice(moving),
  )
  const body = moving <= 3 ? original.upper : original.lower
  const use = moving <= 3 ? original.lower : original.upper
  const after = moving <= 3 ? changed.lower : changed.upper
  return {
    original,
    mutual,
    changed,
    moving,
    body,
    use,
    after,
    lineName: '初二三四五上'[moving - 1] + '爻',
    current: relation(body, use),
    later: relation(body, after),
  }
}

const branches = '子丑寅卯辰巳午未申酉戌亥'
const lunarFormat = new Intl.DateTimeFormat('en-u-ca-chinese', {
  timeZone: 'Asia/Shanghai',
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
})
const solarFormat = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Asia/Shanghai',
  dateStyle: 'short',
  timeStyle: 'short',
  hourCycle: 'h23',
})

export function calendar(at) {
  const date = new Date(at)
  if (Number.isNaN(+date)) throw Error('时间无效。')
  const parts = Object.fromEntries(lunarFormat.formatToParts(date).map(({ type, value }) => [type, value]))
  const year = Number(parts.relatedYear),
    month = parseInt(parts.month, 10),
    day = Number(parts.day)
  if (!year || !month || !day) throw Error('浏览器缺少农历支持，请使用新版 Chrome 或 Edge。')
  const leap = parts.month.includes('bis')
  const yearNumber = ((year - 4) % 12) + 1
  const yearName = '甲乙丙丁戊己庚辛壬癸'[(year - 4) % 10] + branches[yearNumber - 1]
  const hourNumber = Math.floor(((date.getUTCHours() + 8 + 1) % 24) / 2) + 1
  const hourName = branches[hourNumber - 1] + '时'
  const monthName = (leap ? '闰' : '') + '正二三四五六七八九十冬腊'[month - 1] + '月'
  const dayName =
    day === 10
      ? '初十'
      : day === 20
        ? '二十'
        : day === 30
          ? '三十'
          : '初十廿'[Math.floor(day / 10)] + '十一二三四五六七八九'[day % 10]
  return {
    yearNumber,
    month,
    day,
    leap,
    hourNumber,
    minute: date.getUTCMinutes(),
    second: date.getUTCSeconds(),
    yearName,
    hourName,
    label: `${yearName}年${monthName}${dayName} · ${hourName}`,
    date: solarFormat.format(date),
  }
}

// Modern modes use stroke totals for the two halves and preserve character order in the moving line.
function textValues(question) {
  const chars = Array.from(checkQuestion(question).normalize('NFKC')).filter((c) => /[\p{L}\p{N}]/u.test(c))
  if (chars.length < 2) throw Error('请至少写两个有效文字。')
  const split = Math.floor(chars.length / 2)
  const values = chars.map((c) => {
    if (/^[0-9]$/.test(c)) return Number(c)
    if (/^[A-Za-z]$/.test(c)) return c.toUpperCase().charCodeAt(0) - 64
    return strokes(c.codePointAt(0)) || 1
  })
  const sum = (arr) => arr.reduce((a, b) => a + b, 0)
  const left = sum(values.slice(0, split))
  const right = sum(values.slice(split))
  const weighted = values.reduce((s, n, i) => s + n * (i + 1), 0)
  return { chars, values, split, left, right, weighted, line: weighted + chars.length }
}

// Sample only when the user submits. Replaying a record never takes another draw.
export function randomDraw() {
  const bytes = new Uint8Array(3)
  do {
    crypto.getRandomValues(bytes)
  } while (bytes[2] >= 252)
  return [1 + (bytes[0] % 8), 1 + (bytes[1] % 8), 1 + (bytes[2] % 6)]
}

export function cast({ method, numbers, at, question, draw }) {
  if (typeof method !== 'string' || !Object.hasOwn(methods, method)) throw Error('请选择一种起卦方式。')
  if (!Number.isSafeInteger(at) || at < Date.UTC(1901, 0) || at >= Date.UTC(2101, 0))
    throw Error('起卦时间无效。')
  const cal = calendar(at)
  const sum = cal.yearNumber + cal.month + cal.day
  const digits = (n) => Math.floor(n / 10) + (n % 10)
  const clockDigits = digits(cal.minute) + digits(cal.second)
  const text = method === 'combined' || method === 'text' ? textValues(question) : null
  let a = sum,
    b = sum + cal.hourNumber,
    c = b
  if (method === 'combined' || method === 'precise') {
    a += cal.minute + (text?.left || 0)
    b += cal.second + (text?.right || 0)
    c += clockDigits + (text?.line || 0)
  } else if (method === 'text') {
    a = text.left
    b = text.right
    c = text.line
  } else if (method === 'random') {
    if (
      !Array.isArray(draw) ||
      draw.length !== 3 ||
      ![8, 8, 6].every((max, i) => Number.isInteger(draw[i]) && draw[i] >= 1 && draw[i] <= max)
    )
      throw Error('随机取数记录不完整。')
    ;[a, b, c] = draw
  } else if (method === 'numbers') {
    if (
      !Array.isArray(numbers) ||
      numbers.length !== 2 ||
      !numbers.every((n) => Number.isInteger(n) && n >= 1 && n <= 999)
    ) {
      throw Error('请填写两个 1 至 999 之间的整数。')
    }
    a = numbers[0]
    b = numbers[1]
    c = a + b
  }
  const timestamp =
    cal.date + (['combined', 'precise'].includes(method) ? ':' + String(cal.second).padStart(2, '0') : '')
  return {
    ...derive(remainder(a, 8), remainder(b, 8), remainder(c, 6)),
    cal,
    inputs: [a, b, c],
    timestamp,
    methodName: methods[method],
    clockDigits,
    text,
  }
}

export function checkQuestion(question) {
  if (typeof question !== 'string' || (question.match(/\p{L}/gu) || []).length < 2) {
    throw Error('请先写下你想问的事，例如「这次面试会顺利吗？」')
  }
  if (question.length > 200) throw Error('请将问题精简到 200 字以内。')
  return question.trim()
}
