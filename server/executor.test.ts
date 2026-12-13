import { describe, expect, test } from "vitest";
import { executarCodigo } from "./executor";

describe("executor de desafios", () => {
  test("executa desafio Ruby com Minitest (sucesso + captura puts)", async () => {
    const r = await executarCodigo({
      linguagem: "ruby",
      codigo: `def soma(a, b)\n  puts "somando #{a} + #{b}"\n  a + b\nend`,
      testesCodigo: `require "minitest/autorun"
class SomaTest < Minitest::Test
  def test_positivos
    assert_equal 5, soma(2, 3)
  end
  def test_negativos
    assert_equal(-1, soma(2, -3))
  end
end`,
    });
    expect(r.status).toBe("ok");
    expect(r.testes).toEqual([
      { nome: "positivos", passou: true },
      { nome: "negativos", passou: true },
    ]);
    expect(r.stdout).toContain("somando 2 + 3");
  });

  test("reporta falha individual no Ruby quando um teste não passa", async () => {
    const r = await executarCodigo({
      linguagem: "ruby",
      codigo: `def dobro(n); n + 1; end`,
      testesCodigo: `class DobroTest < Minitest::Test
  def test_zero_e_dois
    assert_equal 4, dobro(2)
  end
end`,
    });
    expect(r.status).toBe("falha");
    expect(r.testes).toHaveLength(1);
    expect(r.testes[0].passou).toBe(false);
    expect(r.testes[0].mensagem).toContain("Expected: 4");
  });

  test("reporta erro de sintaxe no Ruby sem derrubar o servidor", async () => {
    const r = await executarCodigo({
      linguagem: "ruby",
      codigo: `def quebrado(\n  1 + 1`,
      testesCodigo: `class T < Minitest::Test; def test_x; assert true; end; end`,
    });
    expect(r.status).toBe("erro");
    expect(r.erro).toContain("SyntaxError");
  });

  test("executa JavaScript e TypeScript com test() + expect() / assert", async () => {
    const js = await executarCodigo({
      linguagem: "javascript",
      codigo: `function inverter(s) { console.log("entrada:", s); return s.split("").reverse().join(""); }`,
      testesCodigo: `
test("inverte palavra", () => {
  expect(inverter("ruby")).toBe("ybur");
});
test("string vazia", () => {
  assert.equal(inverter(""), "");
});`,
    });
    expect(js.status).toBe("ok");
    expect(js.testes).toHaveLength(2);
    expect(js.stdout).toContain("entrada: ruby");

    const ts = await executarCodigo({
      linguagem: "typescript",
      codigo: `function somarPares(nums: number[]): number { return nums.filter((n) => n % 2 === 0).reduce((a, b) => a + b, 0); }`,
      testesCodigo: `
test("soma apenas pares", () => {
  expect(somarPares([1, 2, 3, 4])).toBe(6);
});`,
    });
    expect(ts.status).toBe("ok");
    expect(ts.testes).toEqual([{ nome: "soma apenas pares", passou: true }]);
  });

  test("interrompe loop infinito com status timeout", async () => {
    const r = await executarCodigo({
      linguagem: "javascript",
      codigo: `function travar() { while (true) {} }`,
      testesCodigo: `test("trava", () => { travar(); });`,
      timeoutMs: 350,
    });
    expect(r.status).toBe("timeout");
    expect(r.erro).toContain("Tempo limite excedido");
  });
});
