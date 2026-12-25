import { describe, expect, it } from "vitest";
import { hesapla, isvereneMaliyet } from "../src/hesap.js";
import { YIL_2026 } from "../src/veri/2026.js";

describe("employer cost", () => {
  it("cost = gross + employer social security + employer unemployment", () => {
    const m = isvereneMaliyet(75_000);
    expect(m.sgkIsveren).toBeCloseTo(75_000 * 0.2175, 2);
    expect(m.issizlikIsveren).toBeCloseTo(75_000 * 0.02, 2);
    expect(m.toplamMaliyet).toBeCloseTo(75_000 * 1.2375, 2);
  });

  it("the 5-point discount lowers the cost", () => {
    const normal = isvereneMaliyet(75_000);
    const indirimli = isvereneMaliyet(75_000, { besPuanIndirimi: true });
    expect(indirimli.toplamMaliyet).toBeLessThan(normal.toplamMaliyet);
    expect(normal.toplamMaliyet - indirimli.toplamMaliyet).toBeCloseTo(75_000 * 0.05, 2);
    expect(indirimli.indirimUygulandi).toBe(true);
  });

  it("outside manufacturing the discount is 2 points", () => {
    const m = isvereneMaliyet(75_000, { sgkIndirimi: 2 });
    expect(m.sgkIsveren).toBeCloseTo(75_000 * 0.1975, 2);
    expect(m).toMatchObject({ indirimPuani: 2, indirimUygulandi: true, sgkIsverenOrani: 0.1975 });
  });

  it("the old option means 5 points, and no option means no discount", () => {
    expect(isvereneMaliyet(75_000, { besPuanIndirimi: true })).toEqual(isvereneMaliyet(75_000, { sgkIndirimi: 5 }));
    expect(isvereneMaliyet(75_000)).toMatchObject({ indirimPuani: 0, indirimUygulandi: false });
  });

  it("other discounts are rejected instead of ignored", () => {
    // @ts-expect-error 4 points ended in 2025
    expect(() => isvereneMaliyet(75_000, { sgkIndirimi: 4 })).toThrow();
  });

  it("the discounts are 2 and 5 points off the full rate", () => {
    expect(YIL_2026.sgkIsverenOrani - YIL_2026.sgkIsverenIkiPuanOrani).toBeCloseTo(0.02, 10);
    expect(YIL_2026.sgkIsverenOrani - YIL_2026.sgkIsverenIndirimliOrani).toBeCloseTo(0.05, 10);
  });

  it("employer cost of a minimum wage earner", () => {
    const m = isvereneMaliyet(YIL_2026.asgariUcretBrut);
    // Published for 2026: 7,184.03 social security + 660.60 unemployment on top of the gross
    expect(m.sgkIsveren).toBe(7_184.03);
    expect(m.toplamMaliyet).toBe(40_874.63);
  });

  it("above the social security ceiling the employer premium is fixed too", () => {
    const tavanda = isvereneMaliyet(YIL_2026.sgkTavan);
    const uzerinde = isvereneMaliyet(YIL_2026.sgkTavan * 2);
    expect(tavanda.sgkIsveren).toBe(uzerinde.sgkIsveren);
    // Total cost still rises because the gross itself rises.
    expect(uzerinde.toplamMaliyet).toBeGreaterThan(tavanda.toplamMaliyet);
  });

  it("cost is always greater than the gross", () => {
    for (const brut of [33_030, 75_000, 500_000]) {
      expect(isvereneMaliyet(brut).toplamMaliyet).toBeGreaterThan(brut);
    }
  });

  it("the gap between what the employer pays and the employee receives", () => {
    const maliyet = isvereneMaliyet(75_000).toplamMaliyet;
    const net = hesapla(75_000, 1).net;
    expect(maliyet).toBeGreaterThan(net);
    // Take-home pay is around 70% of what the employer pays.
    expect(net / maliyet).toBeGreaterThan(0.5);
    expect(net / maliyet).toBeLessThan(0.8);
  });

  it("an invalid gross is rejected", () => {
    expect(() => isvereneMaliyet(0)).toThrow();
    expect(() => isvereneMaliyet(-100)).toThrow();
  });
});
