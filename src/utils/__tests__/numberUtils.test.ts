// src/utils/__tests__/numberUtils.test.ts

// Importa as funções de teste do Jest:
// - `describe`: agrupa testes relacionados ao mesmo módulo/função.
// - `it`: define um cenário de teste específico.
// - `expect`: faz a verificação entre o valor obtido e o valor esperado.
import { describe, expect, it } from "@jest/globals";

// Importa a função utilitária que garante inteiros >= 0 a partir de valores diversos.
import { sanitizeNonNegativeInt } from "@/utils/numberUtils";

// Grupo principal de testes para `numberUtils`.
describe("numberUtils", () => {
  // Testes focados no comportamento de `sanitizeNonNegativeInt`.
  describe("sanitizeNonNegativeInt", () => {
    it("mantém números inteiros positivos e zero inalterados", () => {
      // Zero é o limite inferior válido esperado.
      expect(sanitizeNonNegativeInt(0)).toBe(0);

      // Números inteiros positivos devem permanecer iguais.
      expect(sanitizeNonNegativeInt(1)).toBe(1);
      expect(sanitizeNonNegativeInt(45)).toBe(45);
    });

    it("trunca números decimais positivos para baixo usando Math.floor", () => {
      // Mesmo abaixo de 1 (ex: 0.9), o resultado deve ir para 0.
      expect(sanitizeNonNegativeInt(0.9)).toBe(0);

      // Acima de 1, corta as casas decimais sem arredondar para cima (12.9 -> 12).
      expect(sanitizeNonNegativeInt(12.9)).toBe(12);
    });

    it("converte números negativos, NaN, Infinity e valores inválidos para 0", () => {
      // Valores negativos não fazem sentido para minutos/segundos/estimativas.
      expect(sanitizeNonNegativeInt(-1)).toBe(0);
      expect(sanitizeNonNegativeInt(-25)).toBe(0);
      expect(sanitizeNonNegativeInt(-3.7)).toBe(0);

      // Valores não finitos ou inválidos (como NaN, Infinity, null, undefined ou texto) viram 0.
      expect(sanitizeNonNegativeInt(Number.NaN)).toBe(0);
      expect(sanitizeNonNegativeInt(Number.POSITIVE_INFINITY)).toBe(0);
      expect(sanitizeNonNegativeInt(Number.NEGATIVE_INFINITY)).toBe(0);
      expect(sanitizeNonNegativeInt(null)).toBe(0);
      expect(sanitizeNonNegativeInt(undefined)).toBe(0);
      expect(sanitizeNonNegativeInt("abc")).toBe(0);
    });
  });
});
