import { execFileSync, spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import http from 'node:http';
import net from 'node:net';
import path from 'node:path';
import readline from 'node:readline';
import { fileURLToPath } from 'node:url';

const ROOT_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BACKEND_DIR = path.join(ROOT_DIR, 'backend');
const FRONTEND_DIR = path.join(ROOT_DIR, 'frontend');
const FRONTEND_PORT = 5173;
const READINESS_TIMEOUT_MS = 45000;
const READINESS_INTERVAL_MS = 400;

const ANSI = {
  reset: '\x1b[0m',
  bold: '\x1b[1m',
  dim: '\x1b[2m',
  cyan: '\x1b[36m',
  magenta: '\x1b[35m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  red: '\x1b[31m',
};

/**
 * Interpreta argumentos da linha de comando.
 */
function parseArgs(argv) {
  const flags = new Set(argv);
  return {
    help: flags.has('--help') || flags.has('-h'),
    setupOnly: flags.has('--setup-only'),
    forceInstall: flags.has('--install'),
    forceSeed: flags.has('--seed'),
    noOpen: flags.has('--no-open'),
  };
}

function printHelp() {
  console.log(`
${ANSI.bold}Atendo (SIGTI) — Script de inicialização${ANSI.reset}

Uso:
  npm run dev              Prepara ambiente, sobe backend + frontend e abre no navegador
  npm run setup            Executa apenas a preparação (.env, dependências e banco)
  node scripts/dev.mjs [opções]

Opções:
  -h, --help               Exibe esta ajuda
  --setup-only             Prepara o ambiente sem iniciar os servidores
  --install                Força npm install no backend e frontend
  --seed                   Força execução do seed (npx prisma db seed)
  --no-open                Não abre o navegador automaticamente
`);
}

function logStep(message) {
  console.log(`${ANSI.cyan}▸${ANSI.reset} ${message}`);
}

function logOk(message) {
  console.log(`${ANSI.green}✔${ANSI.reset} ${message}`);
}

function logWarn(message) {
  console.log(`${ANSI.yellow}!${ANSI.reset} ${message}`);
}

function logError(message) {
  console.error(`${ANSI.red}✖${ANSI.reset} ${message}`);
}

/**
 * Executa um comando síncrono herdando o terminal e falha se o código de saída != 0.
 */
function runSync(command, cwd) {
  const result = spawnSync(command, {
    cwd,
    shell: true,
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  if (result.status !== 0) {
    throw new Error(`Comando "${command}" falhou com código ${result.status ?? 'desconhecido'}.`);
  }
}

/**
 * Lê um arquivo .env simples, removendo comentários e aspas envolventes.
 */
function parseEnvFile(filePath) {
  const env = {};
  if (!fs.existsSync(filePath)) return env;

  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;

    const eqIndex = line.indexOf('=');
    if (eqIndex <= 0) continue;

    const key = line.slice(0, eqIndex).trim();
    let value = line.slice(eqIndex + 1).trim();

    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }

    env[key] = value;
  }
  return env;
}

/**
 * Garante que backend/.env existe e retorna as configurações relevantes.
 */
function ensureBackendEnv() {
  const envPath = path.join(BACKEND_DIR, '.env');
  if (!fs.existsSync(envPath)) {
    const jwtSecret = crypto.randomBytes(32).toString('hex');
    const content = [
      'DATABASE_URL="file:./dev.db"',
      `JWT_SECRET="${jwtSecret}"`,
      'PORT=3001',
      'CORS_ORIGIN="http://localhost:5173"',
      'NODE_ENV=development',
      'DEMO_LOGIN=true',
      '',
    ].join('\n');
    fs.writeFileSync(envPath, content, 'utf8');
    logOk('Arquivo backend/.env criado com configuração de desenvolvimento.');
  } else {
    logStep('Usando backend/.env existente.');
  }

  const env = parseEnvFile(envPath);
  const parsedPort = Number.parseInt(env.PORT ?? '3001', 10);
  return {
    port: Number.isFinite(parsedPort) && parsedPort > 0 ? parsedPort : 3001,
    databaseUrl: env.DATABASE_URL ?? 'file:./dev.db',
  };
}

/**
 * Verifica se um diretório precisa de npm install.
 */
function needsInstall(dir, forceInstall) {
  if (forceInstall) return true;

  const nodeModulesDir = path.join(dir, 'node_modules');
  if (!fs.existsSync(nodeModulesDir)) return true;

  const rootLock = path.join(dir, 'package-lock.json');
  const installedLock = path.join(nodeModulesDir, '.package-lock.json');
  if (fs.existsSync(rootLock) && fs.existsSync(installedLock)) {
    const rootMtime = fs.statSync(rootLock).mtimeMs;
    const installedMtime = fs.statSync(installedLock).mtimeMs;
    if (rootMtime > installedMtime + 1000) return true;
  }

  return false;
}

function ensureDependencies(dir, label, forceInstall) {
  if (needsInstall(dir, forceInstall)) {
    logStep(`Instalando dependências (${label})...`);
    runSync('npm install', dir);
    logOk(`Dependências de ${label} instaladas.`);
  } else {
    logStep(`Dependências de ${label} já atualizadas.`);
  }
}

/**
 * Verifica se o Prisma Client precisa ser gerado novamente e prepara o banco.
 */
function setupDatabase(databaseUrl, { forceInstall, forceSeed }) {
  const isSqlite = databaseUrl.startsWith('file:');
  const schemaPath = isSqlite
    ? path.join(BACKEND_DIR, 'prisma', 'sqlite', 'schema.prisma')
    : path.join(BACKEND_DIR, 'prisma', 'schema.prisma');

  let dbExistedBefore = true;
  if (isSqlite) {
    const rawTarget = databaseUrl.slice('file:'.length).split('?')[0];
    const sqlitePath = path.resolve(path.dirname(schemaPath), rawTarget);
    dbExistedBefore = fs.existsSync(sqlitePath) && fs.statSync(sqlitePath).size > 0;
  }

  const prismaClientIndex = path.join(BACKEND_DIR, 'node_modules', '.prisma', 'client', 'index.js');
  const needsGenerate =
    forceInstall ||
    !fs.existsSync(prismaClientIndex) ||
    (fs.existsSync(schemaPath) &&
      fs.statSync(schemaPath).mtimeMs > fs.statSync(prismaClientIndex).mtimeMs);

  if (needsGenerate) {
    logStep('Gerando Prisma Client...');
    runSync('npx prisma generate', BACKEND_DIR);
  }

  if (isSqlite) {
    logStep('Sincronizando banco SQLite (prisma db push)...');
    runSync('npx prisma db push', BACKEND_DIR);
  } else {
    logStep('Aplicando migrações PostgreSQL (prisma migrate deploy)...');
    runSync('npx prisma migrate deploy', BACKEND_DIR);
  }

  if (forceSeed || (isSqlite && !dbExistedBefore)) {
    logStep('Populando dados iniciais (prisma db seed)...');
    runSync('npx prisma db seed', BACKEND_DIR);
  }

  logOk('Banco de dados pronto.');
}

/**
 * Testa se alguma porta já está respondendo em IPv4 ou IPv6 loopback.
 */
function isPortInUseOnHost(port, host) {
  return new Promise((resolve) => {
    const socket = net.createConnection({ port, host });
    let settled = false;

    const finish = (inUse) => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(inUse);
    };

    socket.setTimeout(300);
    socket.on('connect', () => finish(true));
    socket.on('timeout', () => finish(false));
    socket.on('error', () => finish(false));
  });
}

async function ensurePortsFree(ports) {
  for (const { port, label } of ports) {
    const [v4, v6] = await Promise.all([
      isPortInUseOnHost(port, '127.0.0.1'),
      isPortInUseOnHost(port, '::1'),
    ]);
    if (v4 || v6) {
      throw new Error(
        `A porta ${port} (${label}) já está em uso. Encerre o processo que está usando essa porta e tente novamente.`,
      );
    }
  }
}

/**
 * Encaminha stdout/stderr de um processo filho linha a linha com prefixo colorido.
 */
function pipePrefixedLogs(stream, prefix, color, target) {
  const rl = readline.createInterface({ input: stream, crlfDelay: Infinity });
  rl.on('line', (line) => {
    target.write(`${color}[${prefix}]${ANSI.reset} ${line}\n`);
  });
}

function spawnDevServer(label, color, cwd) {
  const child = spawn('npm run dev', {
    cwd,
    shell: true,
    stdio: ['ignore', 'pipe', 'pipe'],
    detached: process.platform !== 'win32',
    env: { ...process.env, FORCE_COLOR: '1' },
  });

  if (child.stdout) pipePrefixedLogs(child.stdout, label, color, process.stdout);
  if (child.stderr) pipePrefixedLogs(child.stderr, label, color, process.stderr);
  return child;
}

/**
 * Encerra o processo filho e toda a sua árvore de subprocessos.
 */
function killTree(child) {
  if (!child || child.pid == null || child.killed) return;
  try {
    if (process.platform === 'win32') {
      execFileSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    } else {
      process.kill(-child.pid, 'SIGTERM');
    }
  } catch {
    // Processo já pode ter encerrado.
  }
}

function checkHttp(url, isOkStatus) {
  return new Promise((resolve) => {
    const req = http.get(url, (res) => {
      res.resume();
      resolve(isOkStatus(res.statusCode ?? 0));
    });
    req.setTimeout(1500, () => {
      req.destroy();
      resolve(false);
    });
    req.on('error', () => resolve(false));
  });
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForServers(backendUrl, frontendUrl, shouldStop) {
  const deadline = Date.now() + READINESS_TIMEOUT_MS;
  while (Date.now() < deadline) {
    if (shouldStop()) return false;

    const [backendReady, frontendReady] = await Promise.all([
      checkHttp(backendUrl, (code) => code === 200),
      checkHttp(frontendUrl, (code) => code >= 200 && code < 400),
    ]);

    if (backendReady && frontendReady) return true;
    await delay(READINESS_INTERVAL_MS);
  }
  return false;
}

function openBrowser(url) {
  try {
    if (process.platform === 'win32') {
      spawn('cmd', ['/c', 'start', '', url], { stdio: 'ignore', detached: true }).unref();
    } else if (process.platform === 'darwin') {
      spawn('open', [url], { stdio: 'ignore', detached: true }).unref();
    } else {
      spawn('xdg-open', [url], { stdio: 'ignore', detached: true }).unref();
    }
  } catch (err) {
    logWarn(`Não foi possível abrir o navegador automaticamente: ${err.message}`);
  }
}

async function main() {
  const options = parseArgs(process.argv.slice(2));
  if (options.help) {
    printHelp();
    process.exit(0);
  }

  console.log(`${ANSI.bold}Atendo (SIGTI) — Preparando aplicação${ANSI.reset}`);

  const { port: backendPort, databaseUrl } = ensureBackendEnv();
  ensureDependencies(BACKEND_DIR, 'backend', options.forceInstall);
  ensureDependencies(FRONTEND_DIR, 'frontend', options.forceInstall);
  setupDatabase(databaseUrl, options);

  if (options.setupOnly) {
    logOk('Ambiente preparado com sucesso (--setup-only).');
    process.exit(0);
  }

  await ensurePortsFree([
    { port: backendPort, label: 'backend' },
    { port: FRONTEND_PORT, label: 'frontend' },
  ]);

  logStep('Iniciando servidores de backend e frontend...');
  const backendProc = spawnDevServer('backend', ANSI.cyan, BACKEND_DIR);
  const frontendProc = spawnDevServer('frontend', ANSI.magenta, FRONTEND_DIR);

  let shuttingDown = false;
  const shutdown = (exitCode = 0) => {
    if (shuttingDown) return;
    shuttingDown = true;
    console.log(`\n${ANSI.dim}Encerrando servidores...${ANSI.reset}`);
    killTree(backendProc);
    killTree(frontendProc);
    process.exit(exitCode);
  };

  process.on('SIGINT', () => shutdown(0));
  process.on('SIGTERM', () => shutdown(0));

  const onChildExit = (name) => (code) => {
    if (shuttingDown) return;
    logError(`O servidor ${name} encerrou inesperadamente (código ${code ?? 1}).`);
    shutdown(code && code !== 0 ? code : 1);
  };

  backendProc.on('exit', onChildExit('backend'));
  frontendProc.on('exit', onChildExit('frontend'));

  const backendHealthUrl = `http://localhost:${backendPort}/api/health`;
  const frontendUrl = `http://localhost:${FRONTEND_PORT}`;

  const ready = await waitForServers(backendHealthUrl, frontendUrl, () => shuttingDown);
  if (shuttingDown) return;

  if (ready) {
    console.log('');
    console.log(`${ANSI.green}${ANSI.bold}Aplicação pronta!${ANSI.reset}`);
    console.log(`  Frontend: ${ANSI.bold}${frontendUrl}${ANSI.reset}`);
    console.log(`  Backend:  ${ANSI.bold}http://localhost:${backendPort}${ANSI.reset}`);
    console.log(`  ${ANSI.dim}Pressione Ctrl+C para encerrar${ANSI.reset}`);
    console.log('');

    if (!options.noOpen) {
      openBrowser(frontendUrl);
    }
  } else {
    logWarn(
      'Tempo limite aguardando /api/health e frontend responderem; os servidores continuam rodando em segundo plano.',
    );
  }
}

main().catch((err) => {
  logError(err instanceof Error ? err.message : String(err));
  process.exit(1);
});
