import { afterEach, describe, expect, it, vi } from "vitest";
import {
  isPageScrollLocked,
  lockPageScroll,
  subscribeScrollLock,
} from "./lenis";

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("shared modal scroll locking", () => {
  it("keeps scroll locked until every dialog releases it and restores the prior style", () => {
    const body = { style: { overflow: "clip" } };
    vi.stubGlobal("document", { body });
    const listener = vi.fn();
    const unsub = subscribeScrollLock(listener);

    const first = lockPageScroll();
    const second = lockPageScroll();
    expect(body.style.overflow).toBe("hidden");
    expect(isPageScrollLocked()).toBe(true);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenLastCalledWith(true);

    first();
    first(); // Cleanup is idempotent.
    expect(body.style.overflow).toBe("hidden");
    expect(isPageScrollLocked()).toBe(true);

    second();
    expect(body.style.overflow).toBe("clip");
    expect(isPageScrollLocked()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
    expect(listener).toHaveBeenLastCalledWith(false);
    unsub();
  });

  it("stops notifying listeners after unsubscribe", () => {
    vi.stubGlobal("document", { body: { style: { overflow: "" } } });
    const listener = vi.fn();
    const unsub = subscribeScrollLock(listener);
    unsub();

    const release = lockPageScroll();
    expect(isPageScrollLocked()).toBe(true);
    release();
    expect(isPageScrollLocked()).toBe(false);
    expect(listener).not.toHaveBeenCalled();
  });
});
