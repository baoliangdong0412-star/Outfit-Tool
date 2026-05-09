const categories = ["外套", "内搭", "裤子", "裙子"];
const storageKey = "wardrobe-items-v2";
const legacyStorageKey = "wardrobe-items-v1";
const defaultStyles = ["日常", "通勤", "休闲", "甜酷", "约会", "运动"];
const topCategories = ["外套", "内搭"];
const bottomCategories = ["裤子", "裙子"];

let currentCategory = categories[0];
let currentView = "wardrobe";
let selectedPhoto = "";
let editingId = "";
let items = loadItems();

const categoryList = document.querySelector("#categoryList");
const categoryTitle = document.querySelector("#categoryTitle");
const sectionEyebrow = document.querySelector("#sectionEyebrow");
const wardrobeGrid = document.querySelector("#wardrobeGrid");
const outfitPanel = document.querySelector("#outfitPanel");
const outfitResult = document.querySelector("#outfitResult");
const styleFilter = document.querySelector("#styleFilter");
const itemDialog = document.querySelector("#itemDialog");
const detailDialog = document.querySelector("#detailDialog");
const detailCard = document.querySelector("#detailCard");
const itemForm = document.querySelector("#itemForm");
const itemName = document.querySelector("#itemName");
const itemColor = document.querySelector("#itemColor");
const itemStyle = document.querySelector("#itemStyle");
const itemCategory = document.querySelector("#itemCategory");
const itemPhoto = document.querySelector("#itemPhoto");
const photoPreview = document.querySelector("#photoPreview");
const photoPrompt = document.querySelector("#photoPrompt");
const uploadBox = document.querySelector(".upload-box");
const formModeLabel = document.querySelector("#formModeLabel");
const formTitle = document.querySelector("#formTitle");
const saveItemButton = document.querySelector("#saveItemButton");
const openOutfitsButton = document.querySelector("#openOutfits");
const openWardrobeHomeButton = document.querySelector("#openWardrobeHome");

on("#openAddDialog", "click", openAddDialog);
on("#closeDialog", "click", closeItemDialog);
on("#cancelAdd", "click", closeItemDialog);
on("#randomOutfit", "click", () => renderOutfit());
on("#styleOutfit", "click", () => renderOutfit(styleFilter.value));
openOutfitsButton?.addEventListener("click", showOutfits);
openWardrobeHomeButton?.addEventListener("click", showHome);

itemForm.addEventListener("submit", saveItemFromForm);
itemPhoto.addEventListener("change", previewPhoto);
detailDialog.addEventListener("click", (event) => {
  if (event.target === detailDialog) {
    closeDialog(detailDialog);
  }
});

items = normalizeItems(items);
renderCategoryOptions();
renderCategories();
renderStyleFilter();
showHome();

function loadItems() {
  try {
    const saved = localStorage.getItem(storageKey) || localStorage.getItem(legacyStorageKey);
    if (!saved) {
      return [];
    }

    return JSON.parse(saved);
  } catch {
    return [];
  }
}

function on(selector, eventName, handler) {
  const element = document.querySelector(selector);
  if (element) {
    element.addEventListener(eventName, handler);
  }
}

function normalizeItems(list) {
  return list.map((item) => ({
    id: item.id || createId(),
    name: item.name || "未命名衣服",
    color: item.color || "未标注颜色",
    style: item.style || "日常",
    category: categories.includes(item.category) ? item.category : categories[0],
    photo: item.photo || "",
    createdAt: item.createdAt || new Date().toISOString(),
  }));
}

function saveItems() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(items));
    return true;
  } catch {
    alert("保存失败：照片可能太大或浏览器本地空间已满。请换一张较小的照片，或删除一些旧衣服后再试。");
    return false;
  }
}

function renderCategoryOptions() {
  itemCategory.innerHTML = categories
    .map((category) => `<option value="${category}">${category}</option>`)
    .join("");
}

function renderCategories() {
  categoryList.innerHTML = categories
    .map((category) => {
      const count = items.filter((item) => item.category === category).length;
      const activeClass = currentView === "wardrobe" && category === currentCategory ? " active" : "";
      return `
        <button class="category-button${activeClass}" type="button" data-category="${category}">
          <strong>${category}</strong>
          <span>${count} 件</span>
        </button>
      `;
    })
    .join("");

  openOutfitsButton?.classList.toggle("active", currentView === "outfits");
  openWardrobeHomeButton?.classList.toggle("active", currentView === "home");

  categoryList.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => {
      showCategory(button.dataset.category);
    });
  });
}

function renderStyleFilter() {
  const styles = getAllStyles();
  styleFilter.innerHTML = styles.map((style) => `<option value="${escapeHtml(style)}">${escapeHtml(style)}</option>`).join("");
}

function renderItems() {
  showCategory(currentCategory);
}

function showHome() {
  currentView = "home";
  sectionEyebrow.textContent = "衣橱";
  categoryTitle.textContent = "主目录";
  outfitPanel.hidden = true;
  wardrobeGrid.hidden = false;
  renderCategories();

  wardrobeGrid.innerHTML = `
    <div class="home-grid">
      ${categories
        .map((category) => {
          const categoryItems = items.filter((item) => item.category === category);
          const colors = [...new Set(categoryItems.map((item) => item.color).filter(Boolean))];
          const colorText = colors.length ? colors.slice(0, 3).join("、") : "还没有颜色";
          return `
            <button class="home-card" type="button" data-category="${category}">
              <div>
                <h3>${escapeHtml(category)}</h3>
                <p>${categoryItems.length} 件衣服</p>
              </div>
              <div class="chip-row">
                <span class="color-chip">${escapeHtml(colorText)}</span>
              </div>
            </button>
          `;
        })
        .join("")}
    </div>
  `;

  wardrobeGrid.querySelectorAll(".home-card").forEach((button) => {
    button.addEventListener("click", () => showCategory(button.dataset.category));
  });
}

function showCategory(category) {
  currentView = "wardrobe";
  currentCategory = category || currentCategory;
  sectionEyebrow.textContent = "当前目录";
  categoryTitle.textContent = currentCategory;
  outfitPanel.hidden = true;
  wardrobeGrid.hidden = false;
  renderCategories();

  const categoryItems = items.filter((item) => item.category === currentCategory);

  if (!categoryItems.length) {
    wardrobeGrid.innerHTML = `
      <div class="empty-state">
        <div>
          <h3>${currentCategory}还没有衣服</h3>
          <p>点击“添加衣服”，上传照片并记录名字、颜色和风格。</p>
        </div>
      </div>
    `;
    return;
  }

  const colorGroups = groupByColor(categoryItems);
  wardrobeGrid.innerHTML = Object.entries(colorGroups)
    .map(
      ([color, colorItems]) => `
        <section class="color-section">
          <div class="color-heading">
            <h3>${escapeHtml(color)}</h3>
            <span>${colorItems.length} 件</span>
          </div>
          <div class="wardrobe-grid">
            ${colorItems.map(renderItemCard).join("")}
          </div>
        </section>
      `,
    )
    .join("");

  wardrobeGrid.querySelectorAll(".item-card button").forEach((button) => {
    button.addEventListener("click", () => showDetail(button.dataset.id));
  });
}

function showOutfits() {
  currentView = "outfits";
  sectionEyebrow.textContent = "搭配功能";
  categoryTitle.textContent = "上衣 + 下衣";
  wardrobeGrid.hidden = true;
  outfitPanel.hidden = false;
  renderCategories();
  renderStyleFilter();
  renderOutfit();
}

function renderOutfit(style = "") {
  const tops = getCandidates(topCategories, style);
  const bottoms = getCandidates(bottomCategories, style);
  const styleText = style ? `「${escapeHtml(style)}」风格` : "随机";

  if (!tops.length || !bottoms.length) {
    outfitResult.innerHTML = `
      <div class="empty-state">
        <div>
          <h3>${styleText}还不能生成搭配</h3>
          <p>至少需要 1 件上衣和 1 件下衣。上衣包括外套、内搭；下衣包括裤子、裙子。</p>
        </div>
      </div>
    `;
    return;
  }

  const top = pickRandom(tops);
  const bottom = pickRandom(bottoms);

  outfitResult.innerHTML = `
    <div class="outfit-summary">
      <span class="color-chip">${style ? escapeHtml(style) : "随机搭配"}</span>
      <h3>${escapeHtml(top.name)} + ${escapeHtml(bottom.name)}</h3>
      <p>${escapeHtml(top.color)} 上衣配 ${escapeHtml(bottom.color)} 下衣</p>
    </div>
    <div class="outfit-cards">
      ${renderOutfitCard(top, "上衣")}
      ${renderOutfitCard(bottom, "下衣")}
    </div>
  `;

  outfitResult.querySelectorAll("button").forEach((button) => {
    button.addEventListener("click", () => showDetail(button.dataset.id));
  });
}

function getCandidates(categoryNames, style) {
  return items.filter((item) => {
    const categoryMatches = categoryNames.includes(item.category);
    const styleMatches = !style || normalize(item.style) === normalize(style);
    return categoryMatches && styleMatches;
  });
}

function renderItemCard(item) {
  return `
    <article class="item-card">
      <button type="button" data-id="${item.id}">
        <img class="item-photo" src="${item.photo}" alt="${escapeHtml(item.name)}" />
        <div class="item-meta">
          <h3>${escapeHtml(item.name)}</h3>
          <div class="chip-row">
            <span class="color-chip">${escapeHtml(item.color)}</span>
            <span class="style-chip">${escapeHtml(item.style)}</span>
          </div>
        </div>
      </button>
    </article>
  `;
}

function renderOutfitCard(item, label) {
  return `
    <article class="item-card outfit-item">
      <button type="button" data-id="${item.id}">
        <img class="item-photo" src="${item.photo}" alt="${escapeHtml(item.name)}" />
        <div class="item-meta">
          <span class="item-label">${label}</span>
          <h3>${escapeHtml(item.name)}</h3>
          <div class="chip-row">
            <span class="color-chip">${escapeHtml(item.color)}</span>
            <span class="style-chip">${escapeHtml(item.style)}</span>
          </div>
        </div>
      </button>
    </article>
  `;
}

function openAddDialog() {
  editingId = "";
  selectedPhoto = "";
  itemForm.reset();
  itemCategory.value = currentView === "wardrobe" ? currentCategory : currentCategory || categories[0];
  itemPhoto.required = true;
  photoPrompt.textContent = "上传衣服照片";
  formModeLabel.textContent = "新建条目";
  formTitle.textContent = "添加一件衣服";
  saveItemButton.textContent = "保存";
  photoPreview.removeAttribute("src");
  uploadBox.classList.remove("has-preview");
  openDialog(itemDialog);
}

function openEditDialog(id) {
  const item = items.find((entry) => entry.id === id);
  if (!item) {
    return;
  }

  editingId = id;
  selectedPhoto = item.photo;
  itemForm.reset();
  itemName.value = item.name;
  itemColor.value = item.color;
  itemStyle.value = item.style;
  itemCategory.value = item.category;
  itemPhoto.required = false;
  photoPrompt.textContent = "点击可更换照片";
  formModeLabel.textContent = "编辑条目";
  formTitle.textContent = "编辑这件衣服";
  saveItemButton.textContent = "保存修改";
  photoPreview.src = item.photo;
  uploadBox.classList.add("has-preview");
  closeDialog(detailDialog);
  openDialog(itemDialog);
}

function closeItemDialog() {
  closeDialog(itemDialog);
}

async function previewPhoto() {
  const file = itemPhoto.files[0];
  if (!file) {
    return;
  }

  try {
    selectedPhoto = await resizeImage(file);
    photoPreview.src = selectedPhoto;
    uploadBox.classList.add("has-preview");
  } catch {
    selectedPhoto = await readFileAsDataUrl(file);
    photoPreview.src = selectedPhoto;
    uploadBox.classList.add("has-preview");
  }
}

function saveItemFromForm(event) {
  event.preventDefault();
  const formData = new FormData(itemForm);

  if (!selectedPhoto) {
    itemPhoto.setCustomValidity("请上传衣服照片");
    itemPhoto.reportValidity();
    itemPhoto.setCustomValidity("");
    return;
  }

  const nextItem = {
    id: editingId || createId(),
    name: String(formData.get("name")).trim(),
    color: String(formData.get("color")).trim(),
    style: String(formData.get("style")).trim() || "日常",
    category: String(formData.get("category")),
    photo: selectedPhoto,
    createdAt: editingId ? getExistingItem(editingId).createdAt : new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  const previousItems = items;
  if (editingId) {
    items = items.map((item) => (item.id === editingId ? nextItem : item));
  } else {
    items = [nextItem, ...items];
  }

  currentCategory = nextItem.category;
  if (!saveItems()) {
    items = previousItems;
    return;
  }
  closeItemDialog();
  renderCategories();
  renderStyleFilter();

  if (currentView === "outfits") {
    showOutfits();
  } else {
    showCategory(nextItem.category);
  }
}

function showDetail(id) {
  const item = items.find((entry) => entry.id === id);
  if (!item) {
    return;
  }

  detailCard.innerHTML = `
    <img class="detail-photo" src="${item.photo}" alt="${escapeHtml(item.name)}" />
    <div class="detail-actions">
      <div class="detail-title">
        <span class="color-chip">${escapeHtml(item.category)} · ${escapeHtml(item.color)} · ${escapeHtml(item.style)}</span>
        <h3>${escapeHtml(item.name)}</h3>
      </div>
      <button class="icon-button" type="button" aria-label="关闭">×</button>
    </div>
    <div class="detail-button-row">
      <button class="secondary-button" type="button" data-action="edit">编辑</button>
      <button class="danger-button" type="button" data-action="delete">删除这件衣服</button>
    </div>
  `;

  detailCard.querySelector(".icon-button").addEventListener("click", () => closeDialog(detailDialog));
  detailCard.querySelector('[data-action="edit"]').addEventListener("click", () => openEditDialog(id));
  detailCard.querySelector('[data-action="delete"]').addEventListener("click", () => {
    const previousItems = items;
    items = items.filter((entry) => entry.id !== id);
    if (!saveItems()) {
      items = previousItems;
      return;
    }
    closeDialog(detailDialog);
    renderCategories();
    renderStyleFilter();
    if (currentView === "outfits") {
      showOutfits();
    } else {
      renderItems();
    }
  });
  openDialog(detailDialog);
}

function openDialog(dialog) {
  if (typeof dialog.showModal === "function") {
    dialog.showModal();
    return;
  }

  dialog.setAttribute("open", "");
}

function closeDialog(dialog) {
  if (typeof dialog.close === "function") {
    dialog.close();
    return;
  }

  dialog.removeAttribute("open");
}

function groupByColor(list) {
  return list.reduce((groups, item) => {
    const color = item.color || "未标注颜色";
    groups[color] = groups[color] || [];
    groups[color].push(item);
    return groups;
  }, {});
}

function getAllStyles() {
  const savedStyles = items.map((item) => item.style).filter(Boolean);
  return [...new Set([...defaultStyles, ...savedStyles])];
}

function getExistingItem(id) {
  return items.find((item) => item.id === id) || {};
}

function resizeImage(file) {
  const maxSize = 1200;
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const image = new Image();
    image.addEventListener("load", () => {
      const scale = Math.min(1, maxSize / Math.max(image.width, image.height));
      const width = Math.max(1, Math.round(image.width * scale));
      const height = Math.max(1, Math.round(image.height * scale));
      const canvas = document.createElement("canvas");
      const context = canvas.getContext("2d");

      if (!context) {
        reject(new Error("Canvas is unavailable"));
        return;
      }

      canvas.width = width;
      canvas.height = height;
      context.drawImage(image, 0, 0, width, height);
      URL.revokeObjectURL(objectUrl);
      resolve(canvas.toDataURL("image/jpeg", 0.82));
    });
    image.addEventListener("error", (error) => {
      URL.revokeObjectURL(objectUrl);
      reject(error);
    });
    image.src = objectUrl;
  });
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener("load", () => resolve(reader.result));
    reader.addEventListener("error", reject);
    reader.readAsDataURL(file);
  });
}

function createId() {
  if (window.crypto && typeof window.crypto.randomUUID === "function") {
    return window.crypto.randomUUID();
  }

  return `item-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

function pickRandom(list) {
  return list[Math.floor(Math.random() * list.length)];
}

function normalize(value) {
  return String(value).trim().toLowerCase();
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => {
    const entities = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#039;",
    };
    return entities[character];
  });
}
