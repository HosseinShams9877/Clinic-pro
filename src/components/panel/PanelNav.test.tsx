import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { usePanelSection } from "./PanelNav";

afterEach(() => {
  vi.unstubAllGlobals();
  window.history.replaceState(null, "", window.location.pathname);
});

describe("usePanelSection", () => {
  const home = "#patient";
  const sections = [home, "#patient-tests", "#patient-messages", "#patient-reward-offers"];
  const detail = ["#patient-tests", "#patient-messages"];

  it("initializes from a deep link and tracks native fragment changes", () => {
    window.history.replaceState(null, "", "#patient-tests/lab-a");
    const { result } = renderHook(() => usePanelSection(home, sections, detail));
    expect(result.current).toBe("#patient-tests/lab-a");
    act(() => {
      window.history.replaceState(null, "", "#patient-messages");
      window.dispatchEvent(new HashChangeEvent("hashchange"));
    });
    expect(result.current).toBe("#patient-messages");
  });

  it("tracks browser history and falls back for unknown suffixes", () => {
    const { result } = renderHook(() => usePanelSection(home, sections, detail));
    act(() => {
      window.history.replaceState(null, "", "#patient-reward-offers");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(result.current).toBe("#patient-reward-offers");
    act(() => {
      window.history.replaceState(null, "", "#patient/unknown");
      window.dispatchEvent(new PopStateEvent("popstate"));
    });
    expect(result.current).toBe(home);
  });

  it("tracks same-document entry changes without a hashchange event", () => {
    const navigation = new EventTarget();
    vi.stubGlobal("navigation", navigation);
    const { result, unmount } = renderHook(() => usePanelSection(home, sections, detail));
    act(() => {
      window.history.replaceState(null, "", "#patient-messages/message-b");
      navigation.dispatchEvent(new Event("currententrychange"));
    });
    expect(result.current).toBe("#patient-messages/message-b");
    unmount();
  });
});
