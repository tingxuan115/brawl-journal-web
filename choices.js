import { esc, icon } from "./charts.js?v=f226ce3c88a8cfaa";

export function choiceField(
  label,
  items,
  value,
  { name = "", id = "", filter = "", compact = false, prefix = "" } = {},
) {
  const options = items.map(([v, text]) => [String(v), String(text)]);
  const selected =
    options.find(([v]) => v === String(value ?? "")) ?? options[0];
  const text = selected?.[1] || "请选择";
  const attrs =
    (name ? ' name="' + esc(name) + '"' : "") +
    (id ? ' id="' + esc(id) + '"' : "") +
    (filter ? ' data-filter="' + esc(filter) + '"' : "");
  return (
    '<span class="choice-field' +
    (compact ? " compact-choice" : "") +
    '">' +
    (compact ? "" : '<span class="field-label">' + esc(label) + "</span>") +
    '<select hidden tabindex="-1" aria-hidden="true"' +
    attrs +
    ">" +
    options
      .map(
        ([v, t]) =>
          '<option value="' +
          esc(v) +
          '"' +
          (v === selected?.[0] ? " selected" : "") +
          ">" +
          esc(t) +
          "</option>",
      )
      .join("") +
    "</select>" +
    '<button type="button" class="choice-trigger" data-choice-label="' +
    esc(label) +
    '" aria-label="' +
    esc(label + "，" + text) +
    '" aria-haspopup="dialog" aria-controls="choiceSheet" aria-expanded="false"' +
    (!selected ? " disabled" : "") +
    ">" +
    prefix +
    "<span data-choice-text>" +
    esc(text) +
    '</span><span class="choice-chevron" aria-hidden="true"></span></button></span>'
  );
}

export function dateField(label, name, value) {
  return (
    '<span class="choice-field date-field"><span class="field-label">' +
    esc(label) +
    '</span><input type="hidden" name="' +
    esc(name) +
    '" value="' +
    esc(value || "") +
    '">' +
    '<button type="button" class="choice-trigger" data-choice-label="' +
    esc(label) +
    '" aria-label="' +
    esc(label + "，" + (value || "选择日期")) +
    '" aria-haspopup="dialog" aria-controls="choiceSheet" aria-expanded="false">' +
    icon("calendar") +
    "<span data-choice-text>" +
    esc(value || "选择日期") +
    '</span><span class="choice-chevron" aria-hidden="true"></span></button></span>'
  );
}

const sheet = document.getElementById("choiceSheet"),
  title = document.getElementById("choiceTitle"),
  body = document.getElementById("choiceBody");
let trigger, control, resolveConfirm, month;
function show(anchor, label) {
  trigger = anchor;
  title.textContent = label;
  anchor?.setAttribute("aria-expanded", "true");
  sheet.showModal();
  place();
}
function place() {
  if (!sheet.open || !trigger || window.innerWidth < 781) return;
  const rect = trigger.getBoundingClientRect(),
    gap = 8,
    pad = 12,
    h = sheet.offsetHeight;
  const y =
    rect.bottom + gap + h <= innerHeight - pad
      ? rect.bottom + gap
      : Math.max(pad, rect.top - h - gap);
  sheet.style.setProperty(
    "--popup-top",
    Math.min(y, innerHeight - h - pad) + "px",
  );
  sheet.style.setProperty(
    "--popup-left",
    Math.max(pad, Math.min(rect.left, innerWidth - sheet.offsetWidth - pad)) +
      "px",
  );
}
window.addEventListener("resize", place);
function close(accepted = false) {
  if (!sheet.open) return;
  const anchor = trigger,
    resolve = resolveConfirm;
  trigger = null;
  control = null;
  resolveConfirm = null;
  sheet.close();
  anchor?.setAttribute("aria-expanded", "false");
  if (anchor?.isConnected) anchor.focus({ preventScroll: true });
  if (resolve) resolve(accepted);
}
window.addEventListener("popstate", () => close());
document.getElementById("drawer").addEventListener("close", () => {
  if (sheet.open && trigger?.closest("#drawer")) close();
});
sheet.addEventListener("cancel", (e) => {
  e.preventDefault();
  close();
});
document.getElementById("choiceClose").onclick = () => close();
sheet.addEventListener("click", (e) => {
  if (e.target !== sheet) return;
  const r = sheet.getBoundingClientRect();
  if (
    e.clientX < r.left ||
    e.clientX > r.right ||
    e.clientY < r.top ||
    e.clientY > r.bottom
  )
    close();
});
export function confirmRemoval(anchor) {
  return new Promise((resolve) => {
    body.onkeydown = null;
    body.onclick = null;
    resolveConfirm = resolve;
    body.innerHTML =
      '<p class="choice-description">删除后将无法恢复这条个人记录。</p><div class="choice-confirm"><button type="button" class="btn" data-cancel>保留记录</button><button type="button" class="btn danger" data-delete>删除记录</button></div>';
    show(anchor, "删除记录？");
    body.querySelector("[data-cancel]").onclick = () => close();
    body.querySelector("[data-delete]").onclick = () => close(true);
  });
}
function selectValue(value, text) {
  const target = control,
    anchor = trigger,
    changed = target.value !== value;
  target.value = value;
  anchor.querySelector("[data-choice-text]").textContent = text;
  anchor.setAttribute("aria-label", anchor.dataset.choiceLabel + "，" + text);
  target.setCustomValidity("");
  close();
  if (changed) {
    target.dispatchEvent(new Event("input", { bubbles: true }));
    target.dispatchEvent(new Event("change", { bubbles: true }));
  }
}
function showOptions(anchor) {
  const opts = Array.from(control.options);
  body.innerHTML =
    (opts.length > 9
      ? '<input type="search" class="choice-search" aria-label="搜索选项" placeholder="搜索选项" autocomplete="off">'
      : "") +
    '<div class="choice-list" role="listbox" aria-labelledby="choiceTitle" tabindex="-1"></div>';
  const list = body.querySelector(".choice-list"),
    search = body.querySelector(".choice-search");
  const draw = () => {
    const term = (search?.value || "").trim().toLocaleLowerCase();
    const matches = opts.filter(
      (o) =>
        !o.disabled &&
        (!term || (o.text + " " + o.value).toLocaleLowerCase().includes(term)),
    );
    list.innerHTML = matches.length
      ? matches
          .map(
            (o) =>
              '<button type="button" role="option" tabindex="-1" aria-selected="' +
              o.selected +
              '" data-index="' +
              o.index +
              '"><span>' +
              esc(o.text) +
              "</span>" +
              (o.selected
                ? '<span class="checkmark" aria-hidden="true">✓</span>'
                : "") +
              "</button>",
          )
          .join("")
      : '<p role="status" class="choice-description">没有找到匹配项</p>';
    const active =
      list.querySelector('[aria-selected="true"]') ||
      list.querySelector("button");
    if (active) active.tabIndex = 0;
  };
  draw();
  show(anchor, anchor.dataset.choiceLabel);
  const selected =
    list.querySelector('[aria-selected="true"]') ||
    list.querySelector("button");
  if (selected) {
    selected.focus({ preventScroll: true });
    list.scrollTop = Math.max(
      0,
      selected.offsetTop -
        list.offsetTop -
        list.clientHeight / 2 +
        selected.offsetHeight / 2,
    );
  }
  if (search)
    search.oninput = () => {
      draw();
      list.scrollTop = 0;
    };
  list.onclick = (e) => {
    const b = e.target.closest("[data-index]");
    if (b) {
      const o = opts[Number(b.dataset.index)];
      selectValue(o.value, o.text);
    }
  };
  body.onkeydown = (e) => {
    const buttons = Array.from(list.querySelectorAll("button")),
      at = buttons.indexOf(document.activeElement);
    if (
      !buttons.length ||
      !["ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)
    )
      return;
    if (document.activeElement === search && ["Home", "End"].includes(e.key))
      return;
    e.preventDefault();
    const n =
      e.key === "Home"
        ? 0
        : e.key === "End"
          ? buttons.length - 1
          : e.key === "ArrowDown"
            ? Math.min(at + 1, buttons.length - 1)
            : Math.max(0, at - 1);
    buttons.forEach((b, i) => (b.tabIndex = i === n ? 0 : -1));
    buttons[n].focus({ preventScroll: true });
    buttons[n].scrollIntoView({ block: "nearest" });
  };
}
function dateString(d) {
  return d.toISOString().slice(0, 10);
}
function showDate(anchor) {
  const today = new Date().toLocaleDateString("sv-SE");
  month = (control.value || today).slice(0, 7) + "-01";
  const draw = () => {
    const d = new Date(month + "T12:00:00Z"),
      yr = d.getUTCFullYear(),
      mo = d.getUTCMonth();
    const offset = (d.getUTCDay() + 6) % 7,
      days = new Date(Date.UTC(yr, mo + 1, 0)).getUTCDate();
    let grid =
      '<div class="calendar-week">' +
      Array.from("一二三四五六日", (x) => "<span>" + x + "</span>").join("") +
      '</div><div class="calendar-days">';
    grid += "<span></span>".repeat(offset);
    for (let i = 1; i <= days; i++) {
      const val = month.slice(0, 8) + String(i).padStart(2, "0");
      grid +=
        '<button type="button" data-date="' +
        val +
        '" aria-label="' +
        val +
        '" aria-pressed="' +
        (val === control.value) +
        '"' +
        (val === today ? ' aria-current="date"' : "") +
        ">" +
        i +
        "</button>";
    }
    body.innerHTML =
      '<div class="calendar-nav"><button type="button" data-shift="-1" aria-label="上个月">‹</button><b>' +
      yr +
      " 年 " +
      (mo + 1) +
      ' 月</b><button type="button" data-shift="1" aria-label="下个月">›</button></div>' +
      grid +
      '</div><button type="button" class="calendar-today" data-date="' +
      today +
      '">今天</button>';
    body.onclick = (e) => {
      const b = e.target.closest("button");
      if (b?.dataset.date) selectValue(b.dataset.date, b.dataset.date);
      else if (b?.dataset.shift) {
        d.setUTCMonth(mo + Number(b.dataset.shift));
        month = dateString(d);
        draw();
        body
          .querySelector('[data-shift="' + b.dataset.shift + '"]')
          .focus({ preventScroll: true });
      }
    };
  };
  draw();
  show(anchor, anchor.dataset.choiceLabel);
  body.onkeydown = (e) => {
    const day = e.target.closest(".calendar-days button");
    if (!day) return;
    const d = new Date(day.dataset.date + "T12:00:00Z");
    const delta = {
      ArrowLeft: -1,
      ArrowRight: 1,
      ArrowUp: -7,
      ArrowDown: 7,
      Home: -((d.getUTCDay() + 6) % 7),
      End: 6 - ((d.getUTCDay() + 6) % 7),
    };
    if (!(e.key in delta)) return;
    e.preventDefault();
    d.setUTCDate(d.getUTCDate() + delta[e.key]);
    const next = dateString(d);
    if (next.slice(0, 7) !== month.slice(0, 7)) {
      month = next.slice(0, 7) + "-01";
      draw();
    }
    body
      .querySelector('.calendar-days [data-date="' + next + '"]')
      ?.focus({ preventScroll: true });
  };
  (
    body.querySelector('[aria-pressed="true"]') ||
    body.querySelector("[data-date]")
  )?.focus({ preventScroll: true });
}
document.addEventListener("click", (e) => {
  const anchor = e.target.closest(".choice-trigger");
  if (!anchor) return;
  control = anchor.previousElementSibling;
  body.onclick = null;
  body.onkeydown = null;
  if (control?.tagName === "SELECT") showOptions(anchor);
  else if (anchor.closest(".date-field")) showDate(anchor);
});
