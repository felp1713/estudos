import { spawn } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import type { CasoTesteResultado, ResultadoExecucao } from "../shared/api";
import type { LinguagemDesafio } from "../shared/schemas";

const LIMITE_SAIDA = 64 * 1024;
const TIMEOUT_PADRAO_MS = 5000;

export type EntradaExecucao = {
  linguagem: LinguagemDesafio;
  codigo: string;
  testesCodigo: string;
  timeoutMs?: number;
};

type RelatorioInterno = {
  erro?: string;
  testes?: CasoTesteResultado[];
};

const RUNNER_RUBY = `# frozen_string_literal: true
require "json"
require "minitest"

Minitest.seed ||= 42
arquivo_resultado = ARGV[0]
dir = File.dirname(arquivo_resultado)

def gravar_relatorio(caminho, dados)
  File.write(caminho, JSON.generate(dados))
end

begin
  load File.join(dir, "solucao.rb")
  load File.join(dir, "testes.rb")
rescue ScriptError, StandardError => e
  local = e.backtrace&.find { |l| l.include?("solucao.rb") || l.include?("testes.rb") }
  detalhe = local ? "\\n(#{File.basename(local)})" : ""
  gravar_relatorio(arquivo_resultado, { erro: "#{e.class}: #{e.message}#{detalhe}", testes: [] })
  exit 0
end

classes = ObjectSpace.each_object(Class).select { |c| c < Minitest::Test }
testes = []

if classes.empty?
  testes << { nome: "execução dos testes", passou: true }
else
  classes_ordenadas = classes.sort_by do |c|
    c.instance_methods(false).map { |m| c.instance_method(m).source_location&.last || 0 }.min || 0
  end
  classes_ordenadas.each do |klass|
    metodos = klass.instance_methods(false).grep(/\\Atest_/).sort_by do |m|
      klass.instance_method(m).source_location&.last || 0
    end
    metodos.each do |metodo|
      res = klass.new(metodo.to_s).run
      nome_limpo = metodo.to_s.sub(/\\Atest_/, "").tr("_", " ")
      if res.passed?
        testes << { nome: nome_limpo, passou: true }
      else
        msg = res.failures.map(&:message).join("\\n\\n")
        testes << { nome: nome_limpo, passou: false, mensagem: msg }
      end
    end
  end
end

gravar_relatorio(arquivo_resultado, { testes: testes })
`;

function montarRunnerNode(codigo: string, testesCodigo: string, arquivoResultado: string): string {
  const caminhoJson = JSON.stringify(arquivoResultado);
  return `import __assert from "node:assert/strict";
import __fs from "node:fs";

const assert = __assert;
const __casos = [];
function test(nome, fn) {
  __casos.push({ nome, fn });
}
const it = test;

function expect(atual) {
  return {
    toBe(esperado) {
      __assert.strictEqual(atual, esperado);
    },
    toEqual(esperado) {
      __assert.deepStrictEqual(atual, esperado);
    },
    toBeTruthy() {
      __assert.ok(atual);
    },
    toBeFalsy() {
      __assert.ok(!atual);
    },
  };
}

// --- Código do usuário ---
${codigo}

// --- Testes do desafio ---
${testesCodigo}

// --- Execução ---
await (async () => {
  const testes = [];
  if (__casos.length === 0) {
    testes.push({ nome: "execução dos testes", passou: true });
  } else {
    for (const c of __casos) {
      try {
        await c.fn();
        testes.push({ nome: c.nome, passou: true });
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        testes.push({ nome: c.nome, passou: false, mensagem: msg });
      }
    }
  }
  __fs.writeFileSync(${caminhoJson}, JSON.stringify({ testes }), "utf-8");
})();
`;
}

function anexarLimitado(atual: string, pedaco: string): string {
  if (atual.length >= LIMITE_SAIDA) return atual;
  const restante = LIMITE_SAIDA - atual.length;
  if (pedaco.length <= restante) return atual + pedaco;
  return atual + pedaco.slice(0, restante) + "\n… (saída truncada)";
}

function limparCaminhosTemp(texto: string, dir: string): string {
  return texto.split(dir + path.sep).join("").split(dir).join("");
}

function rodarProcesso(
  cmd: string,
  args: string[],
  cwd: string,
  timeoutMs: number,
): Promise<{ stdout: string; stderr: string; codigoSaida: number | null; estorouTempo: boolean }> {
  return new Promise((resolve, reject) => {
    const proc = spawn(cmd, args, {
      cwd,
      stdio: ["ignore", "pipe", "pipe"],
      env: { PATH: process.env.PATH ?? "", LANG: "C.UTF-8", HOME: cwd },
    });

    let stdout = "";
    let stderr = "";
    let estorouTempo = false;

    const timer = setTimeout(() => {
      estorouTempo = true;
      proc.kill("SIGKILL");
    }, timeoutMs);

    proc.stdout.setEncoding("utf-8");
    proc.stderr.setEncoding("utf-8");
    proc.stdout.on("data", (d: string) => {
      stdout = anexarLimitado(stdout, d);
    });
    proc.stderr.on("data", (d: string) => {
      stderr = anexarLimitado(stderr, d);
    });
    proc.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    proc.on("close", (code) => {
      clearTimeout(timer);
      resolve({ stdout, stderr, codigoSaida: code, estorouTempo });
    });
  });
}

export async function executarCodigo({
  linguagem,
  codigo,
  testesCodigo,
  timeoutMs = TIMEOUT_PADRAO_MS,
}: EntradaExecucao): Promise<ResultadoExecucao> {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "estudos-ide-"));
  const arquivoResultado = path.join(dir, "resultado.json");
  const inicio = Date.now();

  try {
    let cmd: string;
    let args: string[];

    if (linguagem === "ruby") {
      const testesSemAutorun = testesCodigo.replace(/require\s+["']minitest\/autorun["']/g, 'require "minitest"');
      await Promise.all([
        fs.writeFile(path.join(dir, "solucao.rb"), codigo, "utf-8"),
        fs.writeFile(path.join(dir, "testes.rb"), testesSemAutorun, "utf-8"),
        fs.writeFile(path.join(dir, "runner.rb"), RUNNER_RUBY, "utf-8"),
      ]);
      cmd = "ruby";
      args = ["runner.rb", arquivoResultado];
    } else {
      const ext = linguagem === "typescript" ? "mts" : "mjs";
      const nomeArquivo = `execucao.${ext}`;
      await fs.writeFile(path.join(dir, nomeArquivo), montarRunnerNode(codigo, testesCodigo, arquivoResultado), "utf-8");
      cmd = process.execPath;
      args = [nomeArquivo];
    }

    const { stdout, stderr, codigoSaida, estorouTempo } = await rodarProcesso(cmd, args, dir, timeoutMs);
    const tempoMs = Date.now() - inicio;
    const stdoutLimpo = limparCaminhosTemp(stdout, dir).trimEnd();
    const stderrLimpo = limparCaminhosTemp(stderr, dir).trimEnd();

    if (estorouTempo) {
      return {
        status: "timeout",
        tempoMs,
        stdout: stdoutLimpo,
        stderr: stderrLimpo,
        erro: `Tempo limite excedido (${Math.round(timeoutMs / 1000)}s) — verifique se há um loop infinito.`,
        testes: [],
      };
    }

    let relatorio: RelatorioInterno | null = null;
    try {
      relatorio = JSON.parse(await fs.readFile(arquivoResultado, "utf-8")) as RelatorioInterno;
    } catch {
      /* Se houve SyntaxError em JS/TS ou exit abrupto, resultado.json não foi gravado. */
    }

    if (!relatorio) {
      return {
        status: "erro",
        tempoMs,
        stdout: stdoutLimpo,
        stderr: stderrLimpo,
        erro: stderrLimpo || `Processo encerrou sem gerar relatório (código ${codigoSaida ?? "desconhecido"}).`,
        testes: [],
      };
    }

    if (relatorio.erro) {
      return {
        status: "erro",
        tempoMs,
        stdout: stdoutLimpo,
        stderr: stderrLimpo,
        erro: limparCaminhosTemp(relatorio.erro, dir),
        testes: [],
      };
    }

    const testes = relatorio.testes ?? [];
    const todosPassaram = testes.length > 0 && testes.every((t) => t.passou);

    return {
      status: todosPassaram ? "ok" : "falha",
      tempoMs,
      stdout: stdoutLimpo,
      stderr: stderrLimpo,
      testes,
    };
  } finally {
    await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}
