import { afterEach, describe, expect, it, vi } from "vitest";
import { hesapla } from "../src/hesap.js";

/** Runs the command line entry point in this process, with the given arguments. */
async function calistir(...argv: string[]) {
  const cikti: string[] = [];
  const hata: string[] = [];
  vi.spyOn(console, "log").mockImplementation((m) => void cikti.push(String(m)));
  vi.spyOn(console, "error").mockImplementation((m) => void hata.push(String(m)));
  vi.stubGlobal("process", Object.assign(Object.create(process), { argv: ["node", "bordro", ...argv], exitCode: 0 }));
  vi.resetModules();
  await import("../src/cli.js");
  return { kod: process.exitCode, cikti: cikti.join("\n"), hata: hata.join("\n") };
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("command line", () => {
  it("prints only the requested month as JSON", async () => {
    const { kod, cikti } = await calistir("120000", "--ay", "7", "--json");
    expect(kod).toBe(0);
    expect(JSON.parse(cikti)).toEqual(hesapla(120000, 7));
  });

  it("prints the whole year as JSON without --ay", async () => {
    const { cikti } = await calistir("120000", "--json");
    expect(JSON.parse(cikti).aylar).toHaveLength(12);
  });

  it.each(["13", "0", "x", "7.5", ""])("rejects --ay %j", async (ay) => {
    const { kod, cikti, hata } = await calistir("120000", "--ay", ay);
    expect(kod).toBe(1);
    expect(cikti).toBe("");
    expect(hata).toContain("1 ile 12");
  });

  it("rejects a discount other than 2 or 5 instead of reading it as the salary", async () => {
    const { kod, hata } = await calistir("75000", "--isveren", "--indirim", "3");
    expect(kod).toBe(1);
    expect(hata).toContain("2 ya da 5");
  });

  it("still accepts the salary right after --indirim", async () => {
    const { cikti } = await calistir("--isveren", "--json", "--indirim", "75000");
    expect(JSON.parse(cikti)).toMatchObject({ brut: 75000, indirimPuani: 5 });
  });

  it("asks for a year when --yil has no value", async () => {
    const { kod, hata } = await calistir("75000", "--yil");
    expect(kod).toBe(1);
    expect(hata).toContain("--yil");
  });
});
