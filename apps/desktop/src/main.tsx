import React from "react";
import ReactDOM from "react-dom/client";
import App from "./App";
import "./styles.css";

function showRuntimeError(message: string) {
  const root = document.getElementById("root");
  if (!root) return;
  const panel = document.createElement("main");
  panel.dir = "rtl";
  panel.style.cssText = "min-height:100vh;box-sizing:border-box;padding:32px;background:#f7f5ef;color:#26352e;font:16px/1.8 system-ui,sans-serif";
  const title = document.createElement("h1");
  title.textContent = "تعذر تشغيل معاينة منصة المحويت";
  title.style.cssText = "font-size:22px;margin:0 0 12px";
  const detail = document.createElement("p");
  detail.textContent = "حدث خطأ أثناء تحميل الواجهة. أرسل النص التالي لفريق التطوير:";
  const error = document.createElement("pre");
  error.dir = "ltr";
  error.style.cssText = "white-space:pre-wrap;overflow-wrap:anywhere;background:#fff;border:1px solid #d8d4c8;border-radius:8px;padding:14px;font:13px/1.6 ui-monospace,monospace";
  error.textContent = message.slice(0, 1200);
  panel.append(title, detail, error);
  root.replaceChildren(panel);
}

window.addEventListener("error", (event) => {
  showRuntimeError(event.message || "Unknown browser runtime error");
});

window.addEventListener("unhandledrejection", (event) => {
  const reason = event.reason;
  showRuntimeError(reason instanceof Error ? reason.message : String(reason));
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
