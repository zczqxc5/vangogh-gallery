const galleryEl = document.getElementById("gallery");
const searchInput = document.getElementById("searchInput");
const countText = document.getElementById("countText");

const dialog = document.getElementById("detailDialog");
const closeDialogBtn = document.getElementById("closeDialogBtn");
const detailImage = document.getElementById("detailImage");
const detailTitle = document.getElementById("detailTitle");
const detailYear = document.getElementById("detailYear");
const detailMedium = document.getElementById("detailMedium");
const detailMuseum = document.getElementById("detailMuseum");
const detailDesc = document.getElementById("detailDesc");

const MET_SEARCH_API =
  "https://collectionapi.metmuseum.org/public/collection/v1/search?hasImages=true&q=Vincent%20van%20Gogh";
const MET_OBJECT_API =
  "https://collectionapi.metmuseum.org/public/collection/v1/objects/";

let paintings = [];

function showEmpty(message) {
  galleryEl.innerHTML = `<div class="empty">${message}</div>`;
  countText.textContent = "";
}

function mapMetObjectToPainting(item) {
  const dateText = item.objectDate || item.objectBeginDate || "年份未知";
  const mediumText = item.medium || "材质未知";
  const museumText = item.repository || "收藏机构未知";
  const title = item.title || "未命名作品";
  const artist = item.artistDisplayName || "Vincent van Gogh";

  return {
    id: item.objectID,
    title,
    englishTitle: title,
    year: String(dateText),
    medium: mediumText,
    museum: museumText,
    image: item.primaryImageSmall || item.primaryImage,
    description: `${artist} · ${item.classification || "艺术作品"}${item.objectURL ? "。可在馆藏页面查看更完整信息。" : "。"}`
  };
}

function renderGallery(list) {
  galleryEl.innerHTML = "";
  countText.textContent = `共 ${list.length} 幅作品`;

  if (list.length === 0) {
    showEmpty("没有匹配结果，请尝试其他关键词。");
    return;
  }

  list.forEach((art) => {
    const card = document.createElement("article");
    card.className = "art-card";
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.setAttribute("aria-label", `查看作品详情：${art.title}`);
    card.innerHTML = `
      <img src="${art.image}" alt="${art.title}" loading="lazy">
      <div class="art-meta">
        <h3>${art.title}</h3>
        <p>${art.year} · ${art.medium}</p>
      </div>
    `;

    const openDetail = () => {
      detailImage.src = art.image;
      detailImage.alt = art.title;
      detailTitle.textContent = art.englishTitle ? `${art.title}` : art.title;
      detailYear.textContent = `创作时间：${art.year}`;
      detailMedium.textContent = `材质：${art.medium}`;
      detailMuseum.textContent = `收藏机构：${art.museum}`;
      detailDesc.textContent = art.description;
      dialog.showModal();
    };

    card.addEventListener("click", openDetail);
    card.addEventListener("keydown", (e) => {
      if (e.key === "Enter" || e.key === " ") {
        e.preventDefault();
        openDetail();
      }
    });

    galleryEl.appendChild(card);
  });
}

async function loadPaintingsFromMet() {
  const searchRes = await fetch(MET_SEARCH_API);
  if (!searchRes.ok) throw new Error("无法访问博物馆检索接口");
  const searchData = await searchRes.json();
  const objectIDs = (searchData.objectIDs || []).slice(0, 48);
  if (objectIDs.length === 0) return [];

  const detailJobs = objectIDs.map(async (id) => {
    const res = await fetch(`${MET_OBJECT_API}${id}`);
    if (!res.ok) return null;
    const obj = await res.json();
    if (!obj.primaryImageSmall && !obj.primaryImage) return null;
    if (!String(obj.artistDisplayName || "").toLowerCase().includes("van gogh")) return null;
    return mapMetObjectToPainting(obj);
  });

  const detailList = await Promise.all(detailJobs);
  return detailList.filter(Boolean);
}

async function init() {
  showEmpty("正在加载梵高作品...");
  try {
    paintings = await loadPaintingsFromMet();
    if (paintings.length === 0) {
      showEmpty("未获取到可展示的梵高作品，请稍后重试。");
      return;
    }
    renderGallery(paintings);
  } catch {
    showEmpty("加载失败：请联网后刷新页面。");
    return;
  }

  searchInput.addEventListener("input", (e) => {
    const keyword = e.target.value.trim().toLowerCase();
    const filtered = paintings.filter((item) => {
      const text = `${item.title} ${item.description} ${item.year} ${item.medium}`.toLowerCase();
      return text.includes(keyword);
    });
    renderGallery(filtered);
  });
}

closeDialogBtn.addEventListener("click", () => dialog.close());
dialog.addEventListener("click", (event) => {
  const rect = dialog.getBoundingClientRect();
  const clickedOutside =
    event.clientX < rect.left ||
    event.clientX > rect.right ||
    event.clientY < rect.top ||
    event.clientY > rect.bottom;
  if (clickedOutside) dialog.close();
});

init();
