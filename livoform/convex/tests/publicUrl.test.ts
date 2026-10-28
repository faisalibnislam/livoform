import { afterEach, expect, test } from "vitest";
import { privateAddress, publicHttps, resolver, resolvesPublic } from "../model/publicUrl";

const usual = resolver.lookup;
afterEach(() => {
  resolver.lookup = usual;
});

test("private, loopback, link-local, carrier NAT and mapped addresses are private", () => {
  for (const ip of [
    "127.0.0.1",
    "10.1.2.3",
    "172.16.0.1",
    "192.168.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "0.0.0.0",
    "224.0.0.1",
    "::1",
    "::",
    "fd00::1",
    "fe80::1",
    "::ffff:127.0.0.1",
    "::ffff:7f00:1",
    "64:ff9b::a9fe:a9fe",
    "nonsense",
  ]) {
    expect(privateAddress(ip), ip).toBe(true);
  }
  for (const ip of ["93.184.216.34", "8.8.8.8", "2606:4700::1111", "::ffff:8.8.8.8"]) expect(privateAddress(ip), ip).toBe(false);
});

test("saved addresses must be public https, however the host is written", () => {
  for (const raw of [
    "http://example.com/hook",
    "https://localhost/hook",
    "https://127.0.0.1/hook",
    "https://2130706433/hook",
    "https://0x7f.0.0.1/hook",
    "https://[::ffff:127.0.0.1]/hook",
    "https://169.254.169.254/latest/meta-data",
    "https://user:pw@example.com/hook",
    "https://intranet/hook",
  ]) {
    expect(publicHttps(raw), raw).toBeNull();
  }
  expect(publicHttps("https://hooks.example.com/in")).toBe("https://hooks.example.com/in");
});

test("a public name that points somewhere private is refused when it is used", async () => {
  resolver.lookup = async (host, type) => (type === "A" ? [host === "rebind.example.com" ? "10.0.0.5" : "93.184.216.34"] : []);
  expect(await resolvesPublic("https://hooks.example.com/in")).toBe(true);
  expect(await resolvesPublic("https://rebind.example.com/in")).toBe(false);
  resolver.lookup = async () => [];
  expect(await resolvesPublic("https://nowhere.example.com/in")).toBe(false);
  resolver.lookup = async () => {
    throw new Error("down");
  };
  expect(await resolvesPublic("https://hooks.example.com/in")).toBe(false);
});

test("6to4 and Teredo addresses, which tunnel to IPv4, are checked or refused", () => {
  // 2002:0a00:0001:: wraps 10.0.0.1; 2002:5db8:d822:: wraps 93.184.216.34.
  expect(privateAddress("2002:a00:1::1")).toBe(true);
  expect(privateAddress("2002:c0a8:101::1")).toBe(true);
  expect(privateAddress("2002:5db8:d822::1")).toBe(false);
  expect(privateAddress("2001:0:4136:e378:8000:63bf:3fff:fdd2")).toBe(true);
});
