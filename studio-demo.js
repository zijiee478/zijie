"use strict";

const weekdays = ["周一", "周二", "周三", "周四", "周五", "周六", "周日"];
const times = ["09:00–10:00", "10:30–11:30", "13:30–14:30", "15:00–16:00", "16:30–17:30", "18:00–19:00"];
const occupied = [[1], [2, 4], [0, 3], [2], [0], [1, 4], [5]];
const storageKey = "campus-studio-demo-v1";
const app = document.querySelector("#app");
const announcement = document.querySelector("#announcement");
const dialog = document.querySelector("#cancel-dialog");

let view = "select";
let day = 0;
let slot = null;
let conflict = null;
let message = "";
let cancelling = null;
let data = readData();

function readData(fallback = { bookings: [], blocked: [] }) {
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved?.bookings) && Array.isArray(saved?.blocked)) {
      return { bookings: saved.bookings.filter(validBooking), blocked: saved.blocked.filter(key => /^[0-6]:[0-5]$/.test(key)) };
    }
  } catch {}
  return fallback;
}

function validBooking(booking) {
  return booking && Number.isInteger(booking.day) && booking.day >= 0 && booking.day < weekdays.length &&
    Number.isInteger(booking.slot) && booking.slot >= 0 && booking.slot < times.length &&
    typeof booking.cancelled === "boolean";
}

function persist() {
  try { localStorage.setItem(storageKey, JSON.stringify(data)); } catch {}
}

function dayName(index) {
  return "12 月 " + (7 + index) + " 日 " + weekdays[index];
}

function activeBooking(onDay, atSlot) {
  return data.bookings.some(booking => booking.day === onDay && booking.slot === atSlot && !booking.cancelled);
}

function slotStatus(onDay, atSlot) {
  if (activeBooking(onDay, atSlot)) return "已预约";
  if (occupied[onDay].includes(atSlot) || data.blocked.includes(onDay + ":" + atSlot)) return "已占用";
  return onDay === day && atSlot === slot ? "已选" : "可预约";
}

function steps(current) {
  return '<ol class="steps" aria-label="预约进度">' +
    ["选择时段", "确认预约", "我的预约"].map((label, index) =>
      '<li ' + (index === current ? 'aria-current="step"' : '') + '><span aria-hidden="true">' + (index + 1) + '</span>' + label + '</li>'
    ).join("") + '</ol>';
}

function intro(title, lead) {
  const english = { "选择拍摄时段": "Select a time", "确认预约": "Review booking", "我的预约": "My bookings" };
  return '<header class="intro"><h1 id="screen-title" tabindex="-1">' + title + '</h1><span class="intro-en" lang="en">' + english[title] + '</span><p>' + lead + '</p></header>';
}

function facts(rows) {
  return '<dl class="facts">' + rows.map(([name, value]) =>
    '<div><dt>' + name + '</dt><dd>' + value + '</dd></div>'
  ).join("") + '</dl>';
}

function bookingFacts(onDay, atSlot) {
  return facts([["摄影棚", "校园摄影棚 · A 棚"], ["日期", dayName(onDay)], ["时段", atSlot === null ? "待选择" : times[atSlot]]]);
}

function selectPage() {
  const days = weekdays.map((weekday, index) => {
    const remaining = times.filter((_, i) => ["可预约","已选"].includes(slotStatus(index, i))).length;
    return '<button class="day" data-day="' + index + '" aria-label="' + dayName(index) + '" aria-pressed="' + (day === index) + '"><small>' + weekday + '</small><strong>' + (7 + index) + '</strong><small class="availability">' + (remaining ? '剩 ' + remaining + ' 场' : '暂无余位') + '</small></button>';
  }).join("");
  const slots = times.map((time, index) => {
    const status = slotStatus(day, index);
    const unavailable = status === "已占用" || status === "已预约";
    return '<button class="slot" data-slot="' + index + '" ' +
      (unavailable ? 'disabled' : 'aria-pressed="' + (slot === index) + '"') +
      '><b>' + time + '</b><span>' + status + '</span></button>';
  }).join("");
  const notice = conflict === null ? "" :
    '<div class="notice" id="conflict" tabindex="-1"><strong>原时段刚被占用</strong><p>' +
    dayName(day) + ' ' + times[conflict] + ' 已不可选。已保留日期和摄影棚，请从下方重选时段。</p></div>';

  return intro("选择拍摄时段", "为课程作业、作品拍摄或小组项目预约校园摄影棚。") +
    steps(0) + notice +
    '<div class="layout"><section class="panel" aria-labelledby="dates-title"><div class="section-title"><h2 id="dates-title">选择日期</h2><p class="muted">2026 年 12 月 7–13 日</p></div>' +
    '<div class="days" role="group" aria-label="可预约日期">' + days + '</div>' +
    '<div class="slot-section"><div class="section-title"><h2 id="slots-title">可预约时段</h2><p class="muted">每场 1 小时</p></div>' +
    '<ul class="legend" aria-label="时段状态图例"><li>可预约</li><li>已选</li><li>不可选</li></ul><div class="slots" role="group" aria-labelledby="slots-title">' + slots + '</div></div></section>' +
    '<aside class="panel summary"><h2>预约摘要</h2>' + bookingFacts(day, slot) +
    '<button class="button primary" data-action="review" ' + (slot === null ? "disabled" : "") + '>下一步：确认预约</button></aside></div>';
}

function reviewPage() {
  return intro("确认预约", "核对摄影棚、日期与时段，再提交预约。") + steps(1) +
    '<div class="layout"><section class="panel"><h2>预约信息</h2>' + bookingFacts(day, slot) +
    '<div class="actions"><button class="button" data-view="select">返回修改</button></div></section>' +
    '<aside class="panel summary"><h2>提交预约</h2><p class="muted">提交时会检查所选时段是否仍可预约。</p>' +
    '<label class="check-row"><input id="simulate-conflict" type="checkbox"><span>模拟所选时段在提交时刚被占用</span></label>' +
    '<button class="button primary" data-action="book">确认预约</button></aside></div>';
}

function bookingsPage() {
  const cards = data.bookings.map((booking, index) => '<li class="panel">' +
    '<div class="booking-top"><h2>校园摄影棚 · A 棚</h2><span class="tag' + (booking.cancelled ? ' is-cancelled' : '') + '">' + (booking.cancelled ? "已取消" : "已确认") + '</span></div>' +
    facts([["日期", dayName(booking.day)], ["时段", times[booking.slot]]]) +
    (booking.cancelled ? "" : '<div class="actions"><button class="button" data-cancel="' + index + '" aria-label="取消 ' +
      dayName(booking.day) + " " + times[booking.slot] + ' 的预约">取消预约</button></div>') + '</li>').join("");
  const notice = message ? '<div class="notice"><strong>' + message + '</strong></div>' : "";
  return intro("我的预约", "查看已经确认和取消的摄影棚预约。") + steps(2) + notice +
    (cards ? '<ul class="bookings">' + cards + '</ul>' :
      '<section class="panel empty"><h2>还没有预约</h2><p class="muted">选一个方便的时段，完成第一条预约。</p></section>') +
    '<div class="actions"><button class="button primary" data-view="select">去选时段</button></div>';
}

function render(focusId) {
  app.innerHTML = { select: selectPage, review: reviewPage, bookings: bookingsPage }[view]();
  document.querySelectorAll("nav [data-view]").forEach(button => {
    const current = button.dataset.view === (view === "review" ? "select" : view);
    if (current) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  if (focusId) document.querySelector(focusId)?.focus();
}

function go(next) {
  view = next;
  message = "";
  render("#screen-title");
}

function confirmBooking() {
  if (view !== "review" || slot === null) return;
  data = readData(data);
  const simulated = document.querySelector("#simulate-conflict").checked;
  const status = slotStatus(day, slot);
  if (simulated || status !== "已选") {
    if (simulated && status === "已选") {
      data.blocked.push(day + ":" + slot);
      persist();
    }
    conflict = slot;
    slot = null;
    view = "select";
    render("#conflict");
    return;
  }
  data.bookings.unshift({ day, slot, cancelled: false });
  persist();
  slot = null;
  conflict = null;
  view = "bookings";
  message = "预约已确认";
  render("#screen-title");
  announcement.textContent = message;
}

document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button || button.disabled) return;
  const choice = button.dataset;
  if (button.id === "reset") {
    data = { bookings: [], blocked: [] };
    persist();
    view = "select";
    day = 0;
    slot = conflict = null;
    message = "";
    render("#screen-title");
    announcement.textContent = "演示已重置";
  } else if (choice.view) {
    go(choice.view);
  } else if (choice.day !== undefined) {
    const nextDay = Number(choice.day);
    if (day !== nextDay) {
      day = nextDay;
      slot = conflict = null;
      render('[data-day="' + day + '"]');
      announcement.textContent = dayName(day) + "，已更新可预约时段";
    }
  } else if (choice.slot !== undefined) {
    slot = Number(choice.slot);
    conflict = null;
    render('[data-slot="' + slot + '"]');
    announcement.textContent = "已选 " + times[slot];
  } else if (choice.action === "review" && slot !== null) {
    go("review");
  } else if (choice.action === "book") {
    confirmBooking();
  } else if (choice.cancel !== undefined) {
    cancelling = data.bookings[Number(choice.cancel)];
    dialog.returnValue = "";
    document.querySelector("#cancel-details").textContent =
      dayName(cancelling.day) + " " + times[cancelling.slot] + " 取消后会重新开放预约。";
    dialog.showModal();
  }
});

dialog.addEventListener("close", () => {
  if (dialog.returnValue === "cancel" && cancelling) {
    data = readData(data);
    const booking = data.bookings.find(item => item.day === cancelling.day && item.slot === cancelling.slot && !item.cancelled);
    if (booking) {
      booking.cancelled = true;
      persist();
    }
    message = "预约已取消，时段已释放";
    render("#screen-title");
    announcement.textContent = message;
  }
  cancelling = null;
});

window.addEventListener("storage", event => {
  if (event.key !== storageKey) return;
  data = readData(data);
  if (view === "select" && slot !== null && slotStatus(day, slot) !== "已选") slot = null;
  if (view !== "review" && !dialog.open) render();
});

render();
