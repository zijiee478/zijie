"use strict";

const storageKey = "personal-resume-template-v1";
const defaults = {
  name: "李子杰", role: "UI 设计实习", city: "武汉", email: "guannei_2024@qq.com", portfolio: "",
  school: "湖北美术学院 · 环境艺术学院", major: "风景园林本科", graduation: "2024 年入学 · 预计 2028 年毕业",
  skills: "CAD、SketchUp、AI 设计工具",
  about: "李子杰，湖北美术学院风景园林本科在读，求职方向为 UI 设计实习。有学生会外联和志愿服务经历，现任环境艺术学院分团委学生会执行主席。",
  projects: [{
    title: "校园摄影棚预约",
    meta: "个人概念项目 · 网页交互设计",
    description: "围绕选时段、确认和取消设计预约流程；遇到时段冲突时保留原日期，支持同日重选。",
    url: new URL("./studio-case.html", location.href).href
  }],
  experience: [
    {title: "环境艺术学院分团委学生会", meta: "执行主席 · 曾任外联部部长", description: "2026 年 6 月获评外联部优秀部长，并当选执行主席。"},
    {title: "校团委志愿服务中心", meta: "项目部干事", description: "获评校团委志愿服务中心优秀志愿者。"},
    {title: "环境艺术学院沐艺志愿队", meta: "调度组队员", description: ""}
  ]
};
const fields = [
  ["name", "姓名", "你的姓名"],
  ["role", "求职方向", "例如 UI 设计实习"],
  ["city", "所在城市", "选填"],
  ["email", "求职邮箱", "选填", "email"],

  ["portfolio", "作品集链接", "https://", "url"],
  ["school", "学校", ""],
  ["major", "专业", ""],
  ["graduation", "毕业时间", ""],
  ["skills", "技能与工具", "用顿号、逗号或换行分隔", "textarea"],
  ["about", "个人简介", "用两三句话介绍你的背景、设计能力和目标岗位", "textarea"]
];
const projectFields = [
  ["title", "项目名称", "例如 微信小程序界面设计"],
  ["meta", "时间 / 担任角色", "例如 个人项目 · UI 设计"],
  ["description", "项目说明", "写出设计目标、你负责的工作和最终产出", "textarea"],
  ["url", "作品链接", "https://", "url"]
];
const experienceFields = [
  ["title", "经历名称", "例如 课程实践或社团项目"],
  ["meta", "时间 / 职责", ""],
  ["description", "经历说明", "写出你做了什么以及完成了什么", "textarea"]
];
const element = id => document.getElementById(id);

let data = {...defaults};
try {
  const saved = JSON.parse(localStorage.getItem(storageKey));
  if (saved && typeof saved === "object") {
    data = {...defaults, ...saved, email: saved.email || defaults.email};
    if (Array.isArray(saved.experience)) {
      data.experience = saved.experience.map(entry => {
        if (entry?.title === "环境艺术学院沐艺支援队" || entry?.title === "沐艺支援队") {
          return {...entry, title: entry.title.replace("沐艺支援队", "沐艺志愿队")};
        }
        return entry;
      });
    }
  }
} catch {
  element("status").textContent = "当前浏览器无法读取已保存的简历。";
}

function node(tag, content, className) {
  const item = document.createElement(tag);
  item.textContent = content;
  if (className) item.className = className;
  return item;
}

function webLink(value) {
  try {
    const url = new URL(value);
    if (["http:", "https:"].includes(url.protocol)) return url.href;
  } catch {}
  return "";
}

function makeLink(label, url) {
  const link = node("a", label);
  link.href = url;
  return link;
}

function renderEntries(key) {
  const target = element(key);
  target.replaceChildren();
  element(key + "Section").hidden = !data[key].length;
  for (const entry of data[key]) {
    const item = node("div", "", "entry");
    if (entry.title) item.append(node("h3", entry.title));
    if (entry.meta) item.append(node("p", entry.meta, "meta"));
    if (entry.description) item.append(node("p", entry.description));
    const link = webLink(entry.url);
    if (link) item.append(makeLink("查看作品", link));
    target.append(item);
  }
}

function render() {
  element("name").textContent = data.name || "你的姓名";
  element("role").textContent = data.role;
  const contacts = element("contacts");
  contacts.replaceChildren();
  if (data.city) contacts.append(node("li", data.city));
  if (data.email) {
    const item = node("li", "");
    const email = data.email.trim();
    if (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      item.append(makeLink(email, "mailto:" + encodeURIComponent(email).replace("%40", "@")));
    } else {
      item.textContent = email;
    }
    contacts.append(item);
  }
  const portfolio = webLink(data.portfolio);
  if (portfolio) {
    const item = node("li", "");
    item.append(makeLink("作品集", portfolio));
    contacts.append(item);
  }
  contacts.hidden = !contacts.children.length;
  element("school").textContent = data.school;
  element("education").textContent = [data.major, data.graduation].filter(Boolean).join(" · ");
  element("educationSection").hidden = !(data.school || data.major || data.graduation);
  const tags = data.skills.split(/[、,，\n]+/).map(value => value.trim()).filter(Boolean);
  element("skills").replaceChildren(...tags.map(value => node("span", value, "tag")));
  element("skillsSection").hidden = !tags.length;
  element("about").textContent = data.about;
  element("aboutSection").hidden = !data.about;
  renderEntries("projects");
  renderEntries("experience");
}

function createFields(container, specs, values) {
  for (const [key, title, placeholder, type = "text"] of specs) {
    const label = node("label", title, type === "textarea" ? "span" : "");
    const input = document.createElement(type === "textarea" ? "textarea" : "input");
    if (type !== "textarea") input.type = type;
    input.name = key;
    input.value = values[key] || "";
    input.placeholder = placeholder;
    label.append(input);
    container.append(label);
  }
}

function addEntry(container, specs, values = {}) {
  const row = node("div", "", "field-grid edit-row");
  createFields(row, specs, values);
  const remove = node("button", "移除此项", "btn remove");
  remove.type = "button";
  remove.addEventListener("click", () => {
    const add = container.nextElementSibling;
    row.remove();
    add.focus();
  });
  row.append(remove);
  container.append(row);
  return row;
}

function readFields(container) {
  return Object.fromEntries([...container.querySelectorAll("input, textarea")].map(input => [input.name, input.value.trim()]));
}

function readEntries(container) {
  return Array.from(container.children, readFields).filter(entry => Object.values(entry).some(Boolean));
}

const dialog = element("editor");
const projectList = element("projectFields");
const experienceList = element("experienceFields");
element("edit").addEventListener("click", () => {
  element("message").textContent = "";
  element("basics").replaceChildren();
  projectList.replaceChildren();
  experienceList.replaceChildren();
  createFields(element("basics"), fields, data);
  for (const entry of data.projects) addEntry(projectList, projectFields, entry);
  for (const entry of data.experience) addEntry(experienceList, experienceFields, entry);
  dialog.showModal();
});
element("close").addEventListener("click", () => dialog.close());
element("addProject").addEventListener("click", () => addEntry(projectList, projectFields).querySelector("input").focus());
element("addExperience").addEventListener("click", () => addEntry(experienceList, experienceFields).querySelector("input").focus());
element("form").addEventListener("submit", event => {
  event.preventDefault();
  const next = {
    ...readFields(element("basics")),
    projects: readEntries(projectList),
    experience: readEntries(experienceList)
  };
  try {
    localStorage.setItem(storageKey, JSON.stringify(next));
  } catch {
    element("message").textContent = "浏览器无法保存，请检查存储设置后重试。";
    return;
  }
  data = next;
  render();
  element("status").textContent = "已保存到当前浏览器。";
  dialog.close();
});
element("print").addEventListener("click", () => window.print());
render();
