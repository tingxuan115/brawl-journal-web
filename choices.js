import { journalZone } from "./routes.js?v=2c42b1b4b756711e";
import { esc, icon } from "./charts.js?v=2c42b1b4b756711e";

export function installTooltips() {
  const tip = document.createElement("div");
  tip.id = "journal-tip";
  tip.setAttribute("role", "tooltip");
  tip.hidden = true;
  document.body.append(tip);
  let anchor, described, timer, pending, column;
  const clipped = el => el.scrollWidth > el.clientWidth + 1;
  const hasContent = el => el?.isConnected && (el.hasAttribute("data-tip") || clipped(el));

  function hide() {
    clearTimeout(timer);
    pending = null;
    if (described) {
      const ids = (described.getAttribute("aria-describedby") || "").split(/\s+/)
        .filter(id => id && id !== tip.id);
      if (ids.length) described.setAttribute("aria-describedby", ids.join(" "));
      else described.removeAttribute("aria-describedby");
    }
    if (anchor?.hasAttribute("data-tip-toggle")) anchor.setAttribute("aria-pressed", "false");
    if (column) column.classList.remove("selected-axis");
    column = null;
    tip.hidden = true;
    anchor = described = null;
  }
  function show(el) {
    if (!hasContent(el)) return;
    hide();
    anchor = el;
    if (el.hasAttribute("data-tip-toggle")) el.setAttribute("aria-pressed", "true");
    if (el.classList.contains("heat")) {
      column = el.closest("table")?.tHead?.rows[0]?.cells[el.closest("td").cellIndex];
      column?.classList.add("selected-axis");
    }
    const info = el.dataset;
    (el.closest("dialog[open]") || document.body).append(tip);
    tip.replaceChildren();
    if (info.tipHeading) {
      const head = document.createElement("strong");
      head.textContent = info.tipHeading;
      tip.append(head);
    }
    const summary = document.createElement("span");
    summary.textContent = info.tip ?? el.textContent;
    tip.append(summary);
    if (info.tipRate !== undefined) {
      const facts = document.createElement("dl");
      for (const [label, value] of [["胜率", info.tipRate], [info.tipBaseLabel || "参照", info.tipBase], ["差值", info.tipDelta]]) {
        const term = document.createElement("dt"), reading = document.createElement("dd");
        term.textContent = label;
        reading.textContent = value;
        facts.append(term, reading);
      }
      tip.append(facts);
    }
    described = el.closest("a,button,[tabindex]") || el;
    const ids = (described.getAttribute("aria-describedby") || "").split(/\s+/).filter(Boolean);
    described.setAttribute("aria-describedby", [...new Set([...ids, tip.id])].join(" "));
    tip.hidden = false;
    place();
  }
  function place() {
    if (!anchor) return;
    const rect = anchor.getBoundingClientRect();
    const clip = anchor.closest(".scroll")?.getBoundingClientRect();
    if (!hasContent(anchor) || rect.bottom <= 0 || rect.top >= innerHeight ||
        rect.right <= 0 || rect.left >= innerWidth || (clip && (rect.right <= clip.left || rect.left >= clip.right))) {
      hide();
      return;
    }
    const bounds = anchor.closest("[data-tip-boundary]")?.getBoundingClientRect() || rect;
    const width = tip.offsetWidth, height = tip.offsetHeight;
    const center = rect.left + rect.width / 2;
    const ideal = bounds.width >= width
      ? Math.max(bounds.left, Math.min(center - width / 2, bounds.right - width))
      : center - width / 2;
    const left = Math.max(10, Math.min(ideal, innerWidth - width - 10));
    const above = bounds.top - height - 10, below = bounds.bottom + 10;
    const fitsBelow = below + height <= innerHeight - 10;
    const down = fitsBelow ? anchor.hasAttribute("data-tip-below") || above < 10
      : above < 10 && innerHeight - bounds.bottom > bounds.top;
    tip.dataset.side = down ? "bottom" : "top";
    tip.style.setProperty("--tip-x", Math.max(13, Math.min(center - left, width - 13)) + "px");
    tip.style.left = left + "px";
    tip.style.top = Math.max(10, Math.min(down ? below : above, innerHeight - height - 10)) + "px";
  }
  const target = el => el?.closest?.("[data-tip],[data-tip-clip]");
  document.addEventListener("pointerover", ev => {
    if (ev.pointerType === "touch") return;
    const el = target(ev.target);
    if (!el || anchor === el || pending === el) return;
    hide();
    pending = el;
    timer = setTimeout(() => { pending = null; show(el); }, 240);
  });
  document.addEventListener("pointerout", ev => {
    if (ev.pointerType !== "touch" && target(ev.target) !== target(ev.relatedTarget)) hide();
  });
  document.addEventListener("focusin", ev => {
    if (ev.target.matches(":focus-visible")) show(target(ev.target) || ev.target.querySelector("[data-tip]") ||
      [...ev.target.querySelectorAll("[data-tip-clip]")].find(clipped));
  });
  document.addEventListener("focusout", hide);
  document.addEventListener("pointerdown", hide);
  document.addEventListener("click", ev => {
    const el = target(ev.target);
    if (el && (el.hasAttribute("data-tip-toggle") || !el.closest("a,button,summary,input,select,textarea"))) {
      show(el);
    } else hide();
  }, true);
  document.addEventListener("keydown", ev => { if (ev.key === "Escape") hide(); });
  document.addEventListener("scroll", place, true);
  document.addEventListener("close", hide, true);
  window.addEventListener("resize", place);
  window.addEventListener("blur", hide);
  return within => {
    if (!within || within.contains(anchor) || within.contains(pending)) hide();
  };
}

export function choiceField(
  label,
  items,
  value,
  { name = "", id = "", filter = "", compact = false, prefix = "", allLabel = "" } = {},
) {
  const options = items.map(([v, text]) => [String(v), String(text)]);
  const selected = allLabel ? options.filter(([v]) => value.includes(v))
    : [options.find(([v]) => v === String(value ?? "")) ?? options[0]].filter(Boolean);
  const text = allLabel && selected.length === options.length ? allLabel
    : selected.map(([, t]) => t).join("、") || "请选择";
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
    (allLabel ? ' multiple data-all-label="' + esc(allLabel) + '"' : "") +
    ">" +
    options
      .map(
        ([v, t]) =>
          '<option value="' +
          esc(v) +
          '"' +
          (selected.some(([key]) => key === v) ? " selected" : "") +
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
    (!options.length ? " disabled" : "") +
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
const drawer = document.getElementById("drawer");
drawer.addEventListener("close", () => {
  if (sheet.open && trigger?.closest("#drawer")) close();
});
sheet.addEventListener("cancel", (e) => {
  e.preventDefault();
  close();
});
document.getElementById("choiceClose").onclick = () => close();

// Dismiss on click, not on pointerdown. The underlying page never receives the
// release. Scroll, text selection, dragging out of the panel and pinch are safe.
function dismissOnBackdrop(dialog, dismiss) {
  let start;
  function outside(e) {
    if (e.target !== dialog) return false;
    const r = dialog.getBoundingClientRect();
    return e.clientX < r.left || e.clientX >= r.right ||
      e.clientY < r.top || e.clientY >= r.bottom;
  }
  dialog.addEventListener("pointerdown", e => {
    start = e.isPrimary && e.button === 0 && outside(e)
      ? { x: e.clientX, y: e.clientY, id: e.pointerId } : null;
  });
  dialog.addEventListener("pointermove", e => {
    if (start && e.pointerId === start.id &&
        Math.hypot(start.x - e.clientX, start.y - e.clientY) > 10) start = null;
  });
  dialog.addEventListener("pointercancel", () => { start = null; });
  dialog.addEventListener("click", e => {
    const tap = start;
    start = null;
    if (!tap || !dialog.open || !outside(e) ||
        Math.hypot(tap.x - e.clientX, tap.y - e.clientY) > 10) return;
    e.stopPropagation();
    dismiss();
  });
}
dismissOnBackdrop(sheet, () => close());
dismissOnBackdrop(drawer, () => { if (!sheet.open) drawer.close(); });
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
function finishChoice(text, changed) {
  const target = control,
    anchor = trigger;
  anchor.querySelector("[data-choice-text]").textContent = text;
  anchor.setAttribute("aria-label", anchor.dataset.choiceLabel + "，" + text);
  target.setCustomValidity("");
  close();
  if (changed) {
    target.dispatchEvent(new Event("input", { bubbles: true }));
    target.dispatchEvent(new Event("change", { bubbles: true }));
  }
}
function selectValue(value, text) {
  const changed = control.value !== value;
  control.value = value;
  finishChoice(text, changed);
}
function showMultiple(anchor) {
  const options = Array.from(control.options);
  const allLabel = control.dataset.allLabel;
  body.innerHTML = '<div class="choice-checks" role="group" aria-labelledby="choiceTitle">' +
    '<label class="check-all"><input type="checkbox" data-all><span>' + esc(allLabel) + '</span></label>' +
    options.map(o => '<label><input type="checkbox" data-item' + (o.selected ? ' checked' : '') +
      '><span>' + esc(o.text) + '</span></label>').join("") +
    '</div><div class="choice-confirm"><button type="button" class="btn primary">完成</button></div>';
  const all = body.querySelector("[data-all]");
  const inputs = Array.from(body.querySelectorAll("[data-item]"));
  const done = body.querySelector("button");
  function sync() {
    const count = inputs.filter(input => input.checked).length;
    all.checked = count === inputs.length;
    all.indeterminate = count > 0 && !all.checked;
    done.disabled = count === 0;
  }
  all.onchange = () => {
    for (const input of inputs) input.checked = all.checked;
    sync();
  };
  for (const input of inputs) input.onchange = sync;
  done.onclick = () => {
    const changed = options.some((o, i) => o.selected !== inputs[i].checked);
    options.forEach((o, i) => { o.selected = inputs[i].checked; });
    const text = all.checked ? allLabel : Array.from(control.selectedOptions, o => o.text).join("、");
    finishChoice(text, changed);
  };
  sync();
  show(anchor, anchor.dataset.choiceLabel);
  all.focus({ preventScroll: true });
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
  const today = new Date().toLocaleDateString("sv-SE", {timeZone:journalZone});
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
  if (control?.tagName === "SELECT" && control.multiple) showMultiple(anchor);
  else if (control?.tagName === "SELECT") showOptions(anchor);
  else if (anchor.closest(".date-field")) showDate(anchor);
});
