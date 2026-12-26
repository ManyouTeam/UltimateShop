import { t } from './i18n.ts'
// A small, non-executing expression preview. Placeholders are numbers supplied
// by the editor user, never code. Keep the original formula for the server.
const place = /\{[^{}]+\}|%[a-zA-Z_][^%\n]*%|\$\d+/g

export function variables(expression: string) {
  return [...new Set(expression.match(place))]
}

const precedence: Record<string, number> = {
  '|': 1,
  '||': 1,
  '&': 2,
  '&&': 2,
  '=': 3,
  '==': 3,
  '!=': 3,
  '<': 3,
  '<=': 3,
  '>': 3,
  '>=': 3,
  '+': 4,
  '-': 4,
  '*': 5,
  '/': 5,
  '%': 5,
  '^': 6,
}
const math: Record<string, (value: number) => number> = {
  abs: Math.abs,
  round: Math.round,
  ceil: Math.ceil,
  floor: Math.floor,
  log: Math.log,
  sqrt: Math.sqrt,
  cbrt: Math.cbrt,
  sin: Math.sin,
  cos: Math.cos,
  tan: Math.tan,
  asin: Math.asin,
  acos: Math.acos,
  atan: Math.atan,
  sinh: Math.sinh,
  cosh: Math.cosh,
}
export const functions = [
  ...Object.keys(math),
  'rand',
  'sum',
  'avg',
  'min',
  'max',
  'random',
  'piecewise',
]

function call(name: string, args: number[]) {
  if (args.length === 1 && Object.hasOwn(math, name)) return math[name](args[0])
  if (!args.length) {
    throw new Error(t('函数需要参数'))
  }
  switch (name) {
    case 'min':
      return Math.min(...args)
    case 'max':
      return Math.max(...args)
    case 'sum':
      return args.reduce((a, b) => a + b)
    case 'avg':
      return args.reduce((a, b) => a + b) / args.length
    case 'random':
    case 'rand': {
      if (args.length > 2) {
        throw new Error(t('随机函数最多支持两个参数'))
      }
      const [a, b] = args.length === 1 ? [0, args[0]] : args
      return a + (b - a) * Math.random()
    }
    case 'piecewise':
      if (args.length < 3 || args.length % 2 === 0) {
        throw new Error(t('请按「条件, 值」成对填写，末项为默认值'))
      }
      for (let i = 0; i < args.length - 1; i += 2) {
        if (args[i]) return args[i + 1]
      }
      return args[args.length - 1]
    default:
      throw new Error(t('无法试算 {0}，请检查函数和参数', name))
  }
}

function binary(op: string, a: number, b: number) {
  switch (op) {
    case '+':
      return a + b
    case '-':
      return a - b
    case '*':
      return a * b
    case '/':
      return a / b
    case '%':
      return a % b
    case '^':
      return a ** b
    case '=':
    case '==':
      return Number(a === b)
    case '!=':
      return Number(a !== b)
    case '>=':
      return Number(a >= b)
    case '<=':
      return Number(a <= b)
    case '>':
      return Number(a > b)
    case '<':
      return Number(a < b)
    case '&':
    case '&&':
      return Number(!!a && !!b)
    case '|':
    case '||':
      return Number(!!a || !!b)
    default:
      throw new Error(t('不支持的运算符'))
  }
}

export function calculate(expression: string, values: Record<string, number> = {}) {
  const input = expression.replace(place, key => {
    if (!Object.hasOwn(values, key) || !Number.isFinite(values[key])) {
      throw new Error(t('请填写 {0} 的测试值', key))
    }
    return '(' + values[key] + ')'
  })
  const tokens =
    input.match(/(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?|[a-zA-Z_]+|==|!=|<=|>=|\|\||&&|\S/gi) ?? []
  if (tokens.length > 1024) {
    throw new Error(t('表达式过长，请在服务器测试'))
  }
  let at = 0

  function atom(): number {
    const token = tokens[at++]
    if (!token) {
      throw new Error(t('缺少数值或参数'))
    }
    if (Number.isFinite(Number(token))) return Number(token)
    if (token === '-') return -atom()
    if (token === '+') return atom()
    if (token === '!') return Number(!atom())
    if (token === 'pi') return Math.PI
    if (token === 'e') return Math.E
    if (token === 'true' || token === 'false') return Number(token === 'true')
    if (token === '(') {
      const result = parse(1)
      if (tokens[at++] !== ')') {
        throw new Error(t('缺少右括号'))
      }
      return result
    }
    if (!functions.includes(token)) {
      throw new Error(t('未识别的内容：{0}', token))
    }
    if (tokens[at] !== '(') return call(token, [atom()])
    at++
    const args = [parse(1)]
    while (tokens[at] === ',') {
      at++
      args.push(parse(1))
    }
    if (tokens[at++] !== ')') {
      throw new Error(t('请检查函数的括号和逗号'))
    }
    return call(token, args)
  }

  function parse(min: number): number {
    let left = atom()
    while (Object.hasOwn(precedence, tokens[at]) && precedence[tokens[at]] >= min) {
      const op = tokens[at++]
      const right = parse(precedence[op] + (op === '^' ? 0 : 1))
      left = binary(op, left, right)
    }
    if (!Number.isFinite(left)) {
      throw new Error(t('结果不是有限数值，请检查除数和参数'))
    }
    return left
  }

  const result = parse(1)
  if (at < tokens.length) {
    throw new Error(t('请检查 {0} 附近的运算符', tokens[at]))
  }
  return result
}
