// Mode belongs to the URL so a demo tab cannot switch another tab to Mock.
(() => {
  const mock = new URLSearchParams(location.search).get("mock") === "1";
  const mode = mock ? "mock" : "live";
  window.ioaMode = Object.freeze({
    mock,
    // Keep demo registrations separate from the existing Live localStorage keys.
    agentStorage: mock ? sessionStorage : localStorage,
  });
  document.querySelector(`[data-mode="${mode}"]`)?.setAttribute("aria-current", "page");
  if (!mock) return;

  document.title = "[Mock] " + document.title;
  document.querySelectorAll("[data-keep-mode]").forEach((link) => {
    link.search = "?mock=1";
  });
  const description = document.getElementById("chatDescription");
  if (description) {
    description.textContent = "本地模拟 · 消息和视频仅在浏览器内处理，所有分析结果均为示例。";
  }
  const subtitle = document.querySelector("header .subtitle");
  if (subtitle) subtitle.textContent = "Mock · 注册信息仅保存在当前标签页";
})();
