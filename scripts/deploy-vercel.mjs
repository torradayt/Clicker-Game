#!/usr/bin/env node
/**
 * Deploy na Vercel pela API REST direta — sem conector e sem Vercel CLI.
 *
 *   VERCEL_TOKEN=... node scripts/deploy-vercel.mjs
 *
 * Variáveis opcionais:
 *   VERCEL_TEAM_ID   time (padrão: o primeiro time da conta)
 *   VERCEL_PROJECT   nome do projeto (padrão: guacu-grill)
 *   SITE_URL         domínio oficial para canonical, og:url, sitemap e robots
 *                    (padrão: a URL de produção gerada pela Vercel)
 *   VERCEL_API       base da API (apenas para testes; padrão: https://api.vercel.com)
 *
 * Opções:
 *   --dry-run        lista os arquivos e as configurações, sem chamar a API
 *   --single         faz um único deployment (não refaz o build com SITE_URL)
 *
 * Como funciona:
 *   1. Reúne os arquivos do repositório (versionados e novos não ignorados):
 *      nada de node_modules, dist, .git, .vercel, .env* ou *.log. O
 *      package-lock.json entra.
 *   2. Envia cada arquivo como bytes (POST /v2/files) e referencia por SHA-1
 *      no deployment. Assim as imagens chegam intactas, o corpo do deployment
 *      fica pequeno e não há limite de 4,5 MB.
 *   3. Cria o projeto como Vite (build `npm run build`, saída `dist`) se ele
 *      ainda não existir e faz o deployment de produção.
 *   4. Acompanha o build e, ao final, deixa o projeto público (ssoProtection).
 *   5. Grava SITE_URL como variável de ambiente do projeto e refaz o build,
 *      para que canonical, og:url e sitemap apontem para o endereço certo.
 *
 * O token nunca é gravado em arquivo: passe-o por variável de ambiente e
 * revogue-o depois do deploy.
 */
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'

const TOKEN = process.env.VERCEL_TOKEN ?? ''
const TEAM = process.env.VERCEL_TEAM_ID ?? ''
const PROJECT_NAME = process.env.VERCEL_PROJECT || 'guacu-grill'
const SITE_URL = process.env.SITE_URL?.replace(/\/$/, '')
const API = (process.env.VERCEL_API || 'https://api.vercel.com').replace(/\/$/, '')
const DRY_RUN = process.argv.includes('--dry-run')
const SINGLE = process.argv.includes('--single')

if (!TOKEN && !DRY_RUN) {
  console.error('Defina VERCEL_TOKEN com o token da Vercel.')
  process.exit(1)
}

const settings = {
  framework: 'vite',
  buildCommand: 'npm run build',
  installCommand: 'npm ci',
  outputDirectory: 'dist',
  nodeVersion: '22.x',
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function api(path, init = {}) {
  const response = await fetch(API + path, {
    ...init,
    headers: { Authorization: `Bearer ${TOKEN}`, ...(init.headers ?? {}) },
  })
  const text = await response.text()
  let body = null
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    body = text
  }
  return { ok: response.ok, status: response.status, body }
}

const fail = (label, result) => {
  console.error(`${label} — HTTP ${result.status}`)
  console.error(typeof result.body === 'string' ? result.body : JSON.stringify(result.body, null, 2))
  process.exit(1)
}

const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim()

/** Arquivos do repositório, com SHA-1 e tamanho. */
function collectFiles() {
  const dirty = execFileSync('git', ['-C', root, 'status', '--porcelain'], { encoding: 'utf8' }).trim()
  if (dirty) console.warn('Aviso: há alterações não commitadas — elas serão enviadas.')

  const listed = execFileSync('git', ['-C', root, 'ls-files', '-z', '--cached', '--others', '--exclude-standard'], {
    encoding: 'utf8',
  })
  const paths = [...new Set(listed.split('\0').filter(Boolean))].filter((file) => {
    const base = file.split('/').pop()
    if (base.startsWith('.env') && base !== '.env.example') return false
    return !/(^|\/)(node_modules|dist|\.git|\.vercel|\.next|\.work|image-search)(\/|$)/.test(file) && !/\.log$/.test(file)
  })

  return paths.map((file) => {
    const data = readFileSync(join(root, file))
    return { file, data, sha: createHash('sha1').update(data).digest('hex'), size: data.length }
  })
}

async function resolveTeam() {
  if (TEAM) return TEAM
  const result = await api('/v2/teams')
  if (!result.ok) fail('Não foi possível listar os times', result)
  const team = result.body.teams?.[0]
  if (!team) {
    console.log('Conta pessoal (sem time).')
    return ''
  }
  console.log(`Time: ${team.name} (${team.id})`)
  return team.id
}

async function resolveProject(team) {
  const query = team ? `?teamId=${encodeURIComponent(team)}` : ''
  const found = await api(`/v9/projects/${encodeURIComponent(PROJECT_NAME)}${query}`)
  if (found.ok) {
    console.log(`Projeto existente: ${found.body.name} (${found.body.id})`)
    return found.body.id
  }
  if (found.status !== 404) fail('Não foi possível consultar o projeto', found)

  const created = await api(`/v10/projects${query}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: PROJECT_NAME, ...settings }),
  })
  if (!created.ok) fail('Não foi possível criar o projeto', created)
  console.log(`Projeto criado: ${created.body.name} (${created.body.id})`)
  return created.body.id
}

/** Grava a variável de ambiente no projeto (separada do deployment). */
async function ensureEnvVar(project, team, key, value) {
  const query = team ? `?teamId=${encodeURIComponent(team)}` : ''
  const base = `/v10/projects/${encodeURIComponent(project)}/env`
  const target = ['production', 'preview', 'development']
  const listed = await api(base + query)
  if (!listed.ok) fail(`Não foi possível ler as variáveis de ambiente`, listed)

  const existing = listed.body.envs?.find((entry) => entry.key === key)
  if (existing) {
    if (existing.value === value) return
    const updated = await api(`${base}/${existing.id}${query}`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ value, type: 'plain', target }),
    })
    if (!updated.ok) fail(`Não foi possível atualizar ${key}`, updated)
    return
  }

  const created = await api(base + query, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key, value, type: 'plain', target }),
  })
  if (!created.ok) fail(`Não foi possível criar ${key}`, created)
}

async function uploadFiles(files, team) {
  const query = team ? `?teamId=${encodeURIComponent(team)}` : ''
  const unique = [...new Map(files.map((entry) => [entry.sha, entry])).values()]
  const total = files.reduce((sum, entry) => sum + entry.size, 0)
  console.log(`Enviando ${unique.length} arquivos (${(total / 1048576).toFixed(1)} MB)…`)

  let done = 0
  const worker = async () => {
    for (;;) {
      const entry = unique.shift()
      if (!entry) return
      const result = await api(`/v2/files${query}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/octet-stream', 'x-vercel-digest': entry.sha },
        body: entry.data,
      })
      const already = result.status === 409 || result.body?.error?.code === 'file_already_exists'
      if (!result.ok && !already) fail(`Falha ao enviar ${entry.file}`, result)
      done += 1
      if (done % 50 === 0) console.log(`  ${done} enviados…`)
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker))
}

async function createDeployment(files, project, team) {
  const query = team ? `?teamId=${encodeURIComponent(team)}` : ''
  const payload = {
    name: PROJECT_NAME,
    project,
    target: 'production',
    files: files.map(({ file, sha, size }) => ({ file, sha, size })),
    projectSettings: settings,
  }
  const result = await api(`/v13/deployments${query}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  })
  if (!result.ok) fail('Não foi possível criar o deployment', result)
  return result.body
}

async function waitForBuild(id, team) {
  const query = team ? `?teamId=${encodeURIComponent(team)}` : ''
  let last = ''
  for (let attempt = 0; attempt < 150; attempt += 1) {
    await sleep(4000)
    const result = await api(`/v13/deployments/${id}${query}`)
    if (!result.ok) fail('Não foi possível consultar o deployment', result)
    const state = result.body.readyState ?? result.body.status
    if (state !== last) {
      console.log(`  ${state}`)
      last = state
    }
    if (state === 'READY') return result.body
    if (state === 'ERROR' || state === 'CANCELED') {
      const events = await api(`/v3/deployments/${id}/events${query}`)
      const lines = Array.isArray(events.body) ? events.body : []
      console.error(`Build ${state}: ${result.body.errorCode ?? ''} ${result.body.errorMessage ?? ''}`.trim())
      for (const event of lines.slice(-40)) {
        const text = event.text ?? event.payload?.text ?? event.payload?.info?.text
        if (text) console.error(`  ${text}`)
      }
      process.exit(2)
    }
  }
  console.error('Tempo esgotado aguardando o build.')
  process.exit(3)
}

async function makePublic(project, team) {
  const query = team ? `?teamId=${encodeURIComponent(team)}` : ''
  const result = await api(`/v9/projects/${project}${query}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ ssoProtection: null }),
  })
  if (!result.ok) console.warn(`Aviso: não foi possível remover a proteção SSO (HTTP ${result.status}).`)
}

const productionUrl = (deployment) => {
  const aliases = deployment.alias ?? []
  const preferred = aliases.find((alias) => alias === `${PROJECT_NAME}.vercel.app`) ?? aliases[0]
  return `https://${preferred ?? deployment.url}`
}

const files = collectFiles()

if (DRY_RUN) {
  const total = files.reduce((sum, entry) => sum + entry.size, 0)
  console.log(`${files.length} arquivos, ${(total / 1048576).toFixed(1)} MB`)
  for (const entry of [...files].sort((a, b) => b.size - a.size).slice(0, 8)) {
    console.log(`  ${(entry.size / 1024).toFixed(0).padStart(6)} kB  ${entry.file}`)
  }
  console.log('projeto:', PROJECT_NAME)
  console.log('projectSettings:', JSON.stringify(settings))
  console.log('SITE_URL:', SITE_URL ?? '(definida após o primeiro build)')
  process.exit(0)
}

const team = await resolveTeam()
const project = await resolveProject(team)
await uploadFiles(files, team)

// Com SITE_URL informado, a variável é gravada antes do build e basta um deployment.
if (SITE_URL) await ensureEnvVar(project, team, 'SITE_URL', SITE_URL)

console.log('Deployment de produção…')
let deployment = await waitForBuild((await createDeployment(files, project, team)).id, team)
const url = productionUrl(deployment)

if (!SINGLE && !SITE_URL) {
  console.log(`Gravando SITE_URL=${url} e refazendo o build…`)
  await ensureEnvVar(project, team, 'SITE_URL', url)
  deployment = await waitForBuild((await createDeployment(files, project, team)).id, team)
}

await makePublic(project, team)
console.log(`URL pública: ${url}`)
if (deployment.inspectorUrl) console.log(`Painel: ${deployment.inspectorUrl}`)
if (SITE_URL) console.log(`SITE_URL: ${SITE_URL}`)
console.log('Revogue o token da Vercel quando terminar.')
