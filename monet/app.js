const state = {
  data: null,
  period: "all",
  theme: "all",
  series: "all",
  sort: "year",
  filtered: [],
  albumChapters: [],
  albumOpen: false,
  albumPage: 0,
  tidePoints: [],
  fogPoints: [],
  selectedPlace: null,
  objectTheme: null,
  objectWord: null,
};

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

const periodControls = $("#periodControls");
const themeSelect = $("#themeSelect");
const seriesSelect = $("#seriesSelect");
const sortSelect = $("#sortSelect");
const dnaList = $("#dnaList");
const galleryGrid = $("#galleryGrid");
const periodStage = $("#periodStage");
const histogramPlane = $("#histogramPlane");
const histogramScene = $("#histogramScene");
const densityCanvas = $("#densityCanvas");
const tideCanvas = $("#tideCanvas");
const harmonySvg = $("#harmonySvg");
const fogCanvas = $("#fogCanvas");
const imageryMap = $("#imageryMap");
const introMotifGrid = $("#introMotifGrid");
const introPlaceMap = $("#introPlaceMap");
const introImageRail = $("#introImageRail");
const biographyFlow = $("#biographyFlow");
const careerTimeline = $("#careerTimeline");
const careerPeak = $("#careerPeak");
const careerThemeBars = $("#careerThemeBars");
const careerYearRibbon = $("#careerYearRibbon");
const careerGallery = $("#careerGallery");
const atlasMap = $("#atlasMap");
const atlasBase = $("#atlasBase");
const atlasRoutes = $("#atlasRoutes");
const atlasNodes = $("#atlasNodes");
const atlasMapKey = $("#atlasMapKey");
const placeRank = $("#placeRank");
const atlasDetail = $("#atlasDetail");
const atlasExtraVisuals = $("#atlasExtraVisuals");
const placeThemeBoard = $("#placeThemeBoard");
const threadLinks = $("#threadLinks");
const threadNodes = $("#threadNodes");
const tooltip = $("#tooltip");
const detailPanel = $("#detailPanel");
const analysisPanels = {
  dna: $("#dnaAnalysis"),
  density: $("#densityAnalysis"),
  tide: $("#tideAnalysis"),
  harmony: $("#harmonyAnalysis"),
  imagery: $("#imageryAnalysis"),
  fog: $("#fogAnalysis"),
  period: $("#periodAnalysis"),
  histogram: $("#histogramAnalysis"),
  gallery: $("#galleryAnalysis"),
};

const formatPercent = (value) => `${Math.round(value * 100)}%`;
const formatCount = (value) => Number(value || 0).toLocaleString("zh-CN");
const hsl = (h, s = 62, l = 62, a = 1) => `hsla(${h}, ${s}%, ${l}%, ${a})`;

loadMonetData()
  .then((data) => {
    state.data = data;
    state.filtered = [...data.works];
    boot();
  })
  .catch((error) => {
    document.body.innerHTML = `<main class="story-section in-view"><h2>数据没有加载成功</h2><p>${error.message}</p></main>`;
  });

function loadMonetData() {
  const packagedData = getPackagedData();
  if (packagedData) return Promise.resolve(packagedData);

  return loadPackagedDataScript()
    .catch(() => fetchMonetData())
    .then((data) => {
      if (!data?.works?.length) throw new Error("数据文件里没有可用的莫奈作品");
      return data;
    });
}

function getPackagedData() {
  const data = window.MONET_COLOR_DATA;
  return data?.works?.length ? data : null;
}

let packagedDataScriptPromise = null;

function loadPackagedDataScript() {
  if (packagedDataScriptPromise) return packagedDataScriptPromise;

  packagedDataScriptPromise = new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = "./data/monet-colors.js";
    script.async = true;
    script.onload = () => {
      const data = getPackagedData();
      if (data) resolve(data);
      else reject(new Error("内置数据脚本已加载，但没有可用作品数据"));
    };
    script.onerror = () => reject(new Error("内置数据脚本无法加载"));
    document.head.append(script);
  });

  return packagedDataScriptPromise;
}

function fetchMonetData() {
  return fetch("./data/monet-colors.json").then((response) => {
    if (!response.ok) throw new Error(`数据加载失败：${response.status}`);
    return response.json();
  });
}

function boot() {
  renderControls();
  renderHero();
  renderStoryIntro();
  renderCareer();
  renderAtlas();
  updateFiltered();
  bindInteractions();
  observeSections();
  window.addEventListener("resize", () => {
    renderDensity();
    renderTide();
    renderFog();
  });
}

function bindInteractions() {
  periodControls.addEventListener("click", (event) => {
    const button = event.target.closest("[data-period]");
    if (!button) return;
    state.period = button.dataset.period;
    state.albumPage = 0;
    updateFiltered();
  });

  themeSelect.addEventListener("change", () => {
    state.theme = themeSelect.value;
    state.albumPage = 0;
    updateFiltered();
  });

  seriesSelect.addEventListener("change", () => {
    state.series = seriesSelect.value;
    state.albumPage = 0;
    updateFiltered();
  });

  sortSelect.addEventListener("change", () => {
    state.sort = sortSelect.value;
    state.albumPage = 0;
    updateFiltered();
  });

  document.addEventListener("pointermove", moveTooltip);
  document.addEventListener("pointerleave", hideTooltip);
  $("#closeDetail").addEventListener("click", closeDetail);
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") closeDetail();
  });

  bindCanvasTooltip(tideCanvas, getTideTooltip);
  bindCanvasTooltip(fogCanvas, getFogTooltip);
  bindHistogramDrag();
}

function renderControls() {
  const { summary } = state.data;
  const allButton = makePeriodButton("all", `全部 ${formatCount(summary.workCount)}`);
  periodControls.append(allButton);
  summary.periods.forEach((period) => {
    periodControls.append(makePeriodButton(period.id, `${period.label} ${formatCount(period.count)}`));
  });

  themeSelect.innerHTML = [
    `<option value="all">全部主题</option>`,
    ...summary.themes.map((theme) => `<option value="${escapeAttr(theme.label)}">${theme.label} · ${formatCount(theme.count)}</option>`),
  ].join("");
  seriesSelect.innerHTML = [
    `<option value="all">全部系列</option>`,
    ...(summary.series || []).map((series) => `<option value="${escapeAttr(series.label)}">${series.label} · ${formatCount(series.count)}</option>`),
  ].join("");
}

function makePeriodButton(id, label) {
  const button = document.createElement("button");
  button.className = "period-chip";
  button.type = "button";
  button.dataset.period = id;
  button.textContent = label;
  return button;
}

function renderHero() {
  const { summary, works } = state.data;
  const years = works.map((work) => work.year).filter(Boolean);
  const catalogCount = summary.catalogWorkCount || summary.workCount;
  const locatedCount = locatedWorks(works).length;
  $("#heroStats").innerHTML = [
    ["作品数量", formatCount(catalogCount)],
    ["年份", `${Math.min(...years)}-${Math.max(...years)}`],
    ["主题", formatCount(summary.themes.length)],
    ["可定位作品", formatCount(locatedCount)],
  ]
    .map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`)
    .join("");

  const heroScenes = [
    "gen-waterlilies.jpg",
    "gen-sunrise-harbor.jpg",
    "gen-london-fog.jpg",
    "gen-haystacks.jpg",
  ];
  const picks = pickEvenly(works, heroScenes.length);
  $("#floatingPalette").innerHTML = picks
    .map((work, index) => {
      const gradient = paletteGradient(work.palette, "140deg");
      return `<div class="float-swatch hero-wash wash-${index + 1}" style="background-image:radial-gradient(ellipse at 36% 28%, rgba(255,246,224,.64), transparent 42%),${gradient},url('./assets/${heroScenes[index]}')"></div>`;
    })
    .join("");
}

function renderStoryIntro() {
  if (!introMotifGrid) return;
  const { summary, works } = state.data;
  const years = works.map((work) => work.year).filter(Boolean);
  const topThemes = summary.themes.slice(0, 3);
  const topThemeShare = topThemes.reduce((total, theme) => total + (theme.count || theme.catalogCount || 0), 0) / Math.max(1, summary.workCount);
  const peakYear = maxBy(summary.years, (item) => item.catalogCount || item.count || 0);
  const locatedCount = locatedWorks(works).length;

  const cards = [
    {
      value: `${Math.min(...years)}-${Math.max(...years)}`,
      label: "作品记录跨度",
      note: "从早期户外观察到晚年吉维尼水面，时间跨度本身就是作品的第一条线索。",
    },
    {
      value: formatCount(summary.workCount),
      label: "全集目录样本",
      note: "同一批作品把人物、生涯、地点和颜色串在一起，让莫奈的观看方式前后相连。",
    },
    {
      value: `${peakYear.year}`,
      label: "记录最高峰年份",
      note: `这一年目录中记录 ${formatCount(peakYear.catalogCount || peakYear.count)} 件作品，适合作为创作密度的观察锚点。`,
    },
    {
      value: formatPercent(topThemeShare),
      label: "前三主题占比",
      note: `${topThemes.map((theme) => theme.label).join("、")}构成莫奈反复观看的主要对象。`,
    },
    {
      value: formatCount(locatedCount),
      label: "可定位作品",
      note: "地点让“反复描绘”变得具体：同一河岸、海岸、城市或花园，会在不同光线里生成新画面。",
    },
  ];

  introMotifGrid.innerHTML = cards
    .map(
      (card) => `
        <article>
          <b>${escapeHtml(card.value)}</b>
          <span>${escapeHtml(card.label)}</span>
          <p>${escapeHtml(card.note)}</p>
        </article>`
    )
    .join("");

  renderIntroPlaceMap();
  renderIntroImageRail();
  renderBiographyFlow();
}

function renderIntroPlaceMap() {
  if (!introPlaceMap) return;
  const placeStats = new Map(aggregatePlaces(state.data.works).map((place) => [place.label, place]));
  const stops = [
    {
      label: "巴黎",
      year: "1840 / 1859",
      lat: 48.8566,
      lon: 2.3522,
      role: "出生与艺术训练",
      note: "出生地，也是后来频繁往返的现代城市背景；车站、街景与现代生活把巴黎留在他的作品目录里。",
    },
    {
      label: "勒阿弗尔",
      year: "1845-1859",
      lat: 49.4944,
      lon: 0.1079,
      role: "海港童年",
      note: "诺曼底港口让海雾、船帆与潮湿空气成为早期视觉经验，《印象·日出》的港口感也从这里延伸。",
    },
    {
      label: "圣阿德雷斯",
      year: "1860s",
      lat: 49.505,
      lon: 0.082,
      role: "海岸视角",
      note: "海边高地、船只和开阔天空帮助他把人物视线转向天气与光线。",
    },
    {
      label: "阿让特伊",
      year: "1871-1878",
      lat: 48.947,
      lon: 2.247,
      role: "印象派成熟",
      note: "塞纳河、桥梁、游船和郊区生活在这里变成反复观察的核心场景。",
    },
    {
      label: "韦特伊",
      year: "1878-1881",
      lat: 49.066,
      lon: 1.7,
      role: "河岸与村镇",
      note: "村镇、冬日、雾和河面让色调更冷、更碎，也把同一地点的季节差异推到前景。",
    },
    {
      label: "吉维尼",
      year: "1883-1926",
      lat: 49.075,
      lon: 1.533,
      role: "花园与睡莲",
      note: "长期居住地，花园、水池、日本桥和睡莲把地点叙事收束成晚年的色域空间。",
    },
    {
      label: "鲁昂",
      year: "1892-1894",
      lat: 49.443,
      lon: 1.099,
      role: "系列画方法",
      note: "大教堂立面被反复观看，差异不在建筑本身，而在晨昏、雾气和反射光。",
    },
    {
      label: "伦敦",
      year: "1899-1905",
      lat: 51.507,
      lon: -0.128,
      role: "雾与城市系列",
      note: "泰晤士河、国会大厦和桥梁把城市烟雾转化为紫灰、蓝绿和橙粉的光色关系。",
    },
    {
      label: "威尼斯",
      year: "1908",
      lat: 45.44,
      lon: 12.315,
      role: "晚期旅行水面",
      note: "水城建筑、倒影和黄昏暖光让旅行地点继续服务于水面与光照实验。",
    },
  ].map((stop) => ({ ...stop, stats: placeStats.get(stop.label) }));

  const routeGroups = [
    ["巴黎", "勒阿弗尔", "圣阿德雷斯", "阿让特伊", "韦特伊", "吉维尼"],
    ["吉维尼", "鲁昂"],
    ["吉维尼", "伦敦"],
    ["吉维尼", "威尼斯"],
  ];
  const byLabel = new Map(stops.map((stop) => [stop.label, stop]));
  const routeMarkup = routeGroups
    .map((group, index) => {
      const points = group.map((label) => byLabel.get(label)).filter(Boolean).map(projectPlace);
      if (points.length < 2) return "";
      const d = points.map((point, pointIndex) => `${pointIndex ? "L" : "M"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ");
      return `<path class="intro-map-route ${index ? "branch" : "main"}" d="${d}"></path>`;
    })
    .join("");
  const mapMarkup = `<svg viewBox="0 0 1200 700" role="img" aria-label="莫奈人生地点艺术地图">
        <defs>
          <linearGradient id="introMapSea" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stop-color="#173d6d" />
            <stop offset="100%" stop-color="#8aa8bf" />
          </linearGradient>
        </defs>
        <rect width="1200" height="700" rx="8" fill="url(#introMapSea)" />
        ${europeVizMapBaseMarkup("intro")}
        <g class="intro-map-routes">${routeMarkup}</g>
        <g class="intro-map-stops">
          ${stops
            .map((stop, index) => {
              const point = projectPlace(stop);
              const count = stop.stats?.count || 0;
              const r = 8 + Math.sqrt(Math.max(1, count)) * 0.9;
              return `
                <g class="intro-map-stop ${count ? "has-count" : ""}" transform="translate(${point.x.toFixed(1)},${point.y.toFixed(1)})">
                  <circle r="${r.toFixed(1)}"></circle>
                  <text class="intro-map-stop-number" y="4" text-anchor="middle">${String(index + 1).padStart(2, "0")}</text>
                </g>`;
            })
            .join("")}
        </g>
      </svg>`;

  introPlaceMap.innerHTML = `
    <div class="intro-map-copy">
      <span>Life Map</span>
      <h3>莫奈的一生，也是一条追着光移动的路线。</h3>
      <p>海港带来雾和船，塞纳河带来桥与水面，吉维尼提供长期凝视的花园；伦敦和威尼斯则把晚期观看推向城市雾、石墙与倒影。</p>
      <div class="intro-map-legend">
        <i></i><span>主路线</span>
        <i></i><span>系列旅行</span>
        <i></i><span>作品记录地点</span>
      </div>
    </div>
    <div class="intro-map-panel">
      ${mapMarkup}
      <div class="intro-map-index">
        ${stops
          .map(
            (stop, index) => `
              <span>
                <b>${String(index + 1).padStart(2, "0")} ${escapeHtml(stop.label)}</b>
                <em>${escapeHtml(stop.year)} · ${escapeHtml(stop.role)}${stop.stats ? ` · ${formatCount(stop.stats.count)}件` : ""}</em>
              </span>`
          )
          .join("")}
      </div>
      <div class="intro-map-stop-list">
        ${stops
          .map(
            (stop, index) => `
              <article>
                <span>${String(index + 1).padStart(2, "0")} · ${escapeHtml(stop.year)}</span>
                <h4>${escapeHtml(stop.label)}｜${escapeHtml(stop.role)}</h4>
                <p>${escapeHtml(stop.note)}</p>
              </article>`
          )
          .join("")}
      </div>
    </div>`;

}

function renderIntroImageRail() {
  if (!introImageRail) return;
  const panels = [
    ["gen-sunrise-harbor.jpg", "勒阿弗尔与海港", "少年时期在海边城市长大，港口、船帆和潮湿空气成为早期记忆。"],
    ["texture-citymist.jpg", "户外观察", "布丹鼓励他走到户外直接看天色和水面，颜色开始脱离学院式明暗。"],
    ["slab-strip.jpg", "印象派命名", "1874 年展出的《印象·日出》让“印象派”成为这群画家的名字。"],
    ["gen-haystacks.jpg", "塞纳河沿岸", "阿让特伊、韦特伊、贝内库尔串起河岸、桥梁、村镇与现代生活。"],
    ["slab-4.jpg", "干草堆与教堂", "同一对象被反复绘制，晨昏、雾气、季节成为真正的变量。"],
    ["gen-london-fog.jpg", "伦敦与旅行", "伦敦雾、鲁昂大教堂、威尼斯水面把地点变成系列画的触发器。"],
    ["gen-waterlilies.jpg", "吉维尼花园", "1883 年以后，花园、池塘、日本桥逐渐成为他长期观看的中心。"],
    ["slab-7.jpg", "晚期睡莲", "地平线被水面与反射吞没，画面向更大的色域和沉浸空间扩展。"],
  ];

  introImageRail.innerHTML = panels
    .map(
      ([image, title, note], index) => `
        <article class="intro-image-panel">
          <span class="intro-panel-number">${String(index + 1).padStart(2, "0")}</span>
          <span class="intro-panel-image" style="background-image:url('./assets/${image}')"></span>
          <span class="intro-panel-copy">
            <b>${escapeHtml(title)}</b>
            <small>${escapeHtml(note)}</small>
          </span>
        </article>`
    )
    .join("");
}

function renderBiographyFlow() {
  if (!biographyFlow) return;
  const events = [
    {
      year: "1840",
      title: "巴黎出生，童年在勒阿弗尔展开",
      note: "莫奈早年以漫画和素描起步，真正改变他的是诺曼底海岸的空气、海雾和户外光线。",
      image: "gen-sunrise-harbor.jpg",
    },
    {
      year: "1858",
      title: "布丹把他带到户外",
      note: "户外写生让他把天空、水面和瞬间气候当作画面的主体，后来的色彩方法从这里长出来。",
      image: "texture-citymist.jpg",
    },
    {
      year: "1874",
      title: "《印象·日出》与第一届印象派展览",
      note: "画面不再追求清晰轮廓，而是把港口清晨的雾、光与橙红太阳留在第一眼的感受里。",
      image: "slab-strip.jpg",
    },
    {
      year: "1883",
      title: "迁居吉维尼",
      note: "吉维尼把他的地点叙事收束到花园、水池、桥与睡莲，也让晚期作品拥有最稳定的观察现场。",
      image: "gen-waterlilies.jpg",
    },
    {
      year: "1890s",
      title: "系列画成为方法",
      note: "干草堆、鲁昂大教堂、白杨、伦敦国会大厦不断重复，差异来自不同时间的光。",
      image: "gen-haystacks.jpg",
    },
    {
      year: "1914-1926",
      title: "睡莲大装饰画",
      note: "晚年画面越来越接近无边界的水面，颜色、倒影、笔触共同构成沉浸式空间。",
      image: "texture-waterlilies.jpg",
    },
  ];

  biographyFlow.innerHTML = `
    <div class="bio-flow-head">
      <span>Biography Lens</span>
      <h3>用六个节点读懂前两章：人物不是背景，而是色彩分析的起点。</h3>
      <p>从户外写生到印象派展览，从系列画到吉维尼水面，莫奈一次次回到同一现场，让光线成为作品真正的主角。</p>
    </div>
    <div class="bio-flow-grid">
      ${events
        .map(
          (event) => `
            <article>
              <span class="bio-event-image" style="background-image:url('./assets/${event.image}')"></span>
              <span class="bio-event-year">${escapeHtml(event.year)}</span>
              <h4>${escapeHtml(event.title)}</h4>
              <p>${escapeHtml(event.note)}</p>
            </article>`
        )
        .join("")}
    </div>`;
}

function renderCareer() {
  renderCareerTimeline();
  renderCareerSummary();
  renderCareerYearRibbon();
  renderCareerGallery();
}

function renderCareerTimeline() {
  if (!careerTimeline) return;
  const imageByPeriod = {
    early: "gen-sunrise-harbor.jpg",
    impression: "texture-citymist.jpg",
    series: "gen-haystacks.jpg",
    giverny: "gen-waterlilies.jpg",
  };

  careerTimeline.innerHTML = state.data.summary.periods
    .map((period, index) => {
      const works = state.data.works.filter((work) => work.period === period.id);
      const palette = aggregatePalette(works, 10);
      const theme = dominantLabel(works, "theme");
      return `
        <article class="career-card">
          <div class="career-image" style="background-image:linear-gradient(120deg, rgba(255,246,226,.72), rgba(17,48,88,.24)), url('./assets/${imageByPeriod[period.id] || "monet-hero-collage.jpg"}')"></div>
          <div class="career-copy">
            <span>${String(index + 1).padStart(2, "0")} · ${period.range[0]}-${period.range[1]}</span>
            <h3>${escapeHtml(period.label)}</h3>
            <p>${escapeHtml(period.note)}</p>
            <div class="career-meta">
              <i>${formatCount(period.count)} 件</i>
              <i>主导主题：${escapeHtml(theme.label)}</i>
            </div>
            <div class="career-palette" style="background:${paletteGradient(palette)}"></div>
          </div>
        </article>`;
    })
    .join("");
}

function renderCareerSummary() {
  if (!careerPeak || !careerThemeBars) return;
  const { summary } = state.data;
  const peakYear = maxBy(summary.years, (item) => item.catalogCount || item.count || 0);
  const topPlace = summary.places.find((place) => place.label !== "未知地点") || summary.places[0];
  const topTheme = summary.themes[0];
  const topSeries = summary.series[0];
  const maxTheme = Math.max(...summary.themes.map((theme) => theme.count || theme.catalogCount || 0), 1);

  careerPeak.innerHTML = `
    <span>Career Snapshot</span>
    <h3>${peakYear.year} 年是目录记录峰值。</h3>
    <p>这一年收录 ${formatCount(peakYear.catalogCount || peakYear.count)} 件作品；地点密度最高的是${escapeHtml(topPlace.label)}，主题密度最高的是${escapeHtml(topTheme.label)}，系列口径中最高的是 ${escapeHtml(topSeries.label)}。</p>
  `;

  careerThemeBars.innerHTML = summary.themes
    .slice(0, 7)
    .map((theme, index) => {
      const count = theme.count || theme.catalogCount || 0;
      const width = `${Math.max(8, (count / maxTheme) * 100).toFixed(1)}%`;
      return `
        <div class="theme-bar" style="--value:${width};--tone:${themeTone(index)}">
          <span>${escapeHtml(theme.label)}</span>
          <i><em></em></i>
          <b>${formatCount(count)}</b>
        </div>`;
    })
    .join("");
}

function renderCareerYearRibbon() {
  if (!careerYearRibbon) return;
  const years = state.data.summary.years || [];
  if (!years.length) return;
  const maxCount = Math.max(...years.map((year) => year.catalogCount || year.count || 0), 1);
  const peak = maxBy(years, (year) => year.catalogCount || year.count || 0);
  const selectedYears = new Set([1874, 1882, 1883, 1891, 1908, 1917, 1919]);

  careerYearRibbon.innerHTML = `
    <div class="career-ribbon-copy">
      <span>Year Density</span>
      <h3>${peak.year} 年形成作品记录峰值。</h3>
      <p>高低起伏的年份带像一段创作脉搏：作品记录越密集，柱子越高；被标出的年份，是他观看方式发生转向的节点。</p>
    </div>
    <div class="career-ribbon-bars" aria-label="莫奈逐年作品数量">
      ${years
        .map((year) => {
          const count = year.catalogCount || year.count || 0;
          const height = `${Math.max(8, (count / maxCount) * 100).toFixed(2)}%`;
          return `
            <span class="${selectedYears.has(year.year) ? "is-marked" : ""}" style="--h:${height}" data-tooltip="${escapeAttr(
              `<b>${year.year} 年</b><br>${formatCount(count)} 件作品记录`
            )}">
              ${selectedYears.has(year.year) ? `<em>${year.year}</em>` : ""}
            </span>`;
        })
        .join("")}
    </div>`;

  $$(".career-ribbon-bars span", careerYearRibbon).forEach((bar) => {
    bar.addEventListener("mouseenter", showTooltip);
    bar.addEventListener("mousemove", moveTooltip);
    bar.addEventListener("mouseleave", hideTooltip);
  });
}

function renderCareerGallery() {
  if (!careerGallery) return;
  const periods = state.data.summary.periods || [];
  const periodWorks = periods.map((period) => {
    const works = state.data.works
      .filter((work) => work.period === period.id && work.thumbUrl)
      .sort((a, b) => {
        const density = (b.metrics?.cool || 0) + (b.metrics?.pinkOrange || 0) + (b.metrics?.green || 0);
        const otherDensity = (a.metrics?.cool || 0) + (a.metrics?.pinkOrange || 0) + (a.metrics?.green || 0);
        return density - otherDensity || (a.year || 9999) - (b.year || 9999);
      });
    return { period, works: pickEvenly(works.slice(0, 90), 5) };
  });

  careerGallery.innerHTML = `
    <div class="career-gallery-head">
      <span>Representative Works</span>
      <h3>每个阶段都留下几张颜色性格鲜明的作品。</h3>
      <p>从早年的海港与河岸，到晚年的花园和水面，阶段之间的差异会先从画面气息里显出来。</p>
    </div>
    <div class="career-gallery-grid">
      ${periodWorks
        .map(
          ({ period, works }) => `
            <section class="career-gallery-period">
              <div class="career-gallery-label">
                <b>${escapeHtml(period.label)}</b>
                <span>${period.range[0]}-${period.range[1]} · ${formatCount(period.count)} 件</span>
              </div>
              <div class="career-work-strip">
                ${works.map((work) => careerWorkThumb(work)).join("")}
              </div>
            </section>`
        )
        .join("")}
    </div>`;

  $$(".career-work-thumb", careerGallery).forEach((button) => {
    button.addEventListener("mouseenter", showTooltip);
    button.addEventListener("focus", showTooltip);
    button.addEventListener("mousemove", moveTooltip);
    button.addEventListener("mouseleave", hideTooltip);
    button.addEventListener("blur", hideTooltip);
    button.addEventListener("click", () => openDetail(button.dataset.id));
  });
}

function careerWorkThumb(work) {
  return `
    <button class="career-work-thumb" type="button" data-id="${work.id}" data-tooltip="${escapeAttr(tooltipFor(work))}">
      <img src="${work.thumbUrl}" alt="${escapeAttr(work.title)}" loading="lazy" />
      <span>
        <b>${escapeHtml(work.title)}</b>
        <small>${work.year || "未知年份"} · ${escapeHtml(work.theme)}</small>
      </span>
      <i style="background:${paletteGradient(work.palette)}"></i>
    </button>`;
}

function renderAtlas() {
  renderAtlasMap();
  renderPlaceThemeThread();
  renderAtlasExtraVisuals();
  const places = aggregatePlaces(state.data.works);
  if (!state.selectedPlace && places.length) state.selectedPlace = places[0].label;
  renderAtlasDetail(places.find((place) => place.label === state.selectedPlace) || places[0]);
  updateAtlasSelection();
}

function renderAtlasMap() {
  if (!placeRank || !atlasMap || !atlasRoutes || !atlasNodes) return;
  const places = aggregatePlaces(state.data.works);
  if (!places.length) return;
  if (!state.selectedPlace) state.selectedPlace = places[0].label;
  const maxCount = Math.max(...places.map((place) => place.count), 1);
  const byName = new Map(places.map((place) => [place.label, place]));
  const routeNames = ["勒阿弗尔", "圣阿德雷斯", "阿让特伊", "韦特伊", "吉维尼", "鲁昂", "伦敦", "威尼斯"];
  const routePoints = routeNames.map((name) => byName.get(name)).filter(Boolean).map(projectPlace);
  const mapKeyPlaces = places.slice(0, 12);
  const rankByLabel = new Map(places.map((place, index) => [place.label, index + 1]));
  const numberedPlaces = new Set(mapKeyPlaces.map((place) => place.label));

  renderAtlasBase();
  atlasRoutes.innerHTML = [
    routePoints.length > 1
      ? `<path class="atlas-route" d="${routePoints.map((point, index) => `${index ? "L" : "M"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`).join(" ")}" />`
      : "",
    ...[
      ["吉维尼", "伦敦"],
      ["吉维尼", "威尼斯"],
      ["吉维尼", "博尔迪盖拉"],
      ["吉维尼", "桑维卡"],
    ].map((pair) => atlasArc(byName.get(pair[0]), byName.get(pair[1]))),
    atlasRouteNotes(),
  ].join("");

  atlasNodes.innerHTML = places
    .slice()
    .sort((a, b) => a.count - b.count)
    .map((place) => {
      const point = projectPlace(place);
      const r = 5 + Math.sqrt(place.count / maxCount) * 30;
      const rank = rankByLabel.get(place.label);
      const showNumber = numberedPlaces.has(place.label);
      const tooltipText = `<b>${escapeHtml(place.label)} · ${escapeHtml(place.country || "")}</b><br>${formatCount(place.count)} 件作品<br>${escapeHtml(place.themeText)}`;
      return `
        <g class="atlas-node ${place.count < 18 ? "is-small" : ""} ${state.selectedPlace === place.label ? "is-selected" : ""}" transform="translate(${point.x.toFixed(1)},${point.y.toFixed(1)})" data-place="${escapeAttr(place.label)}" data-tooltip="${escapeAttr(tooltipText)}" role="button" tabindex="0" aria-label="${escapeAttr(`${place.label}，${place.count} 件作品`)}">
          <circle class="node-halo" r="${(r * 1.9).toFixed(1)}"></circle>
          <circle class="node-core" r="${r.toFixed(1)}"></circle>
          ${showNumber ? `<text class="atlas-node-number" y="4" text-anchor="middle">${String(rank).padStart(2, "0")}</text>` : ""}
        </g>`;
    })
    .join("");

  if (atlasMapKey) {
    const selectedPlace = places.find((place) => place.label === state.selectedPlace) || places[0];
    atlasMapKey.innerHTML = `
      <div>
        <span>一路看过去</span>
        <strong>编号留给最密集的现场，让名字不挤在地图里，也让路线先浮现出来。</strong>
      </div>
      <span><i class="key-dot large"></i><b>反复停留</b><em>圆点越大，莫奈越常把目光带回这里</em></span>
      <span><i class="key-line"></i><b>水汽路线</b><em>河岸、海岸、城市雾和远行水面彼此接续</em></span>
      <span class="atlas-current-place"><i class="key-dot active"></i><b>此刻停在</b><em>${escapeHtml(selectedPlace.label)} · ${formatCount(selectedPlace.count)} 件</em></span>`;
  }

  placeRank.innerHTML = `
    <span>沿着地点翻页</span>
    ${places
      .slice(0, 9)
      .map(
        (place, index) => `
          <button type="button" class="${state.selectedPlace === place.label ? "is-selected" : ""}" data-place="${escapeAttr(place.label)}" data-tooltip="${escapeAttr(`<b>${place.label}</b><br>${place.themeText}`)}">
            <i>${String(index + 1).padStart(2, "0")}</i>
            <span><b>${escapeHtml(place.label)}</b><em>${escapeHtml(place.name || place.country || "Located works")}</em></span>
            <strong>${formatCount(place.count)}</strong>
          </button>`
      )
      .join("")}`;

  if (atlasMap) {
    $$(".atlas-node", atlasMap).forEach((node) => {
      node.addEventListener("mouseenter", showTooltip);
      node.addEventListener("focus", showTooltip);
      node.addEventListener("mousemove", moveTooltip);
      node.addEventListener("mouseleave", hideTooltip);
      node.addEventListener("blur", hideTooltip);
      node.addEventListener("click", () => selectAtlasPlace(node.dataset.place));
      node.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          selectAtlasPlace(node.dataset.place);
        }
      });
    });
  }
  $$("button", placeRank).forEach((button) => {
    button.addEventListener("mouseenter", showTooltip);
    button.addEventListener("focus", showTooltip);
    button.addEventListener("mousemove", moveTooltip);
    button.addEventListener("mouseleave", hideTooltip);
    button.addEventListener("blur", hideTooltip);
    button.addEventListener("click", () => selectAtlasPlace(button.dataset.place));
  });
  $$("button", atlasMapKey).forEach((button) => {
    button.addEventListener("mouseenter", showTooltip);
    button.addEventListener("focus", showTooltip);
    button.addEventListener("mousemove", moveTooltip);
    button.addEventListener("mouseleave", hideTooltip);
    button.addEventListener("blur", hideTooltip);
    button.addEventListener("click", () => selectAtlasPlace(button.dataset.place));
  });
}

function renderPlaceThemeThread() {
  if (!placeThemeBoard || !threadLinks || !threadNodes) return;
  const relations = aggregatePlaceThemeRelations(state.data.works);
  if (!relations.length) return;
  const placeTotals = sumByKey(relations, "place");
  const themeTotals = sumByKey(relations, "theme");
  const left = [...placeTotals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 12).map(([name]) => name);
  const right = [...themeTotals.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8).map(([name]) => name);
  const leftY = spacedPositions(left, 56, 592);
  const rightY = spacedPositions(right, 56, 592);
  const maxRelation = Math.max(...relations.map((relation) => relation.count), 1);

  threadLinks.innerHTML = relations
    .filter((relation) => leftY.has(relation.place) && rightY.has(relation.theme))
    .map((relation, index) => {
      const x1 = 156;
      const x2 = 660;
      const y1 = leftY.get(relation.place);
      const y2 = rightY.get(relation.theme);
      const width = 1.2 + Math.sqrt(relation.count / maxRelation) * 14;
      const color = themeTone(index);
      const tooltipText = `<b>${escapeHtml(relation.place)} → ${escapeHtml(relation.theme)}</b><br>${formatCount(relation.count)} 件作品`;
      return `<path class="thread-link" d="M${x1} ${y1} C322 ${y1}, 490 ${y2}, ${x2} ${y2}" stroke="${color}" stroke-width="${width.toFixed(1)}" data-place="${escapeAttr(relation.place)}" data-theme="${escapeAttr(relation.theme)}" data-tooltip="${escapeAttr(tooltipText)}"></path>`;
    })
    .join("");

  threadNodes.innerHTML = [
    ...left.map((label) => threadNode(label, 126, leftY.get(label), "place", placeTotals.get(label), "end")),
    ...right.map((label) => threadNode(label, 690, rightY.get(label), "theme", themeTotals.get(label), "start")),
  ].join("");

  $$(".thread-link", placeThemeBoard).forEach((link) => {
    link.addEventListener("mouseenter", showTooltip);
    link.addEventListener("mousemove", moveTooltip);
    link.addEventListener("mouseleave", hideTooltip);
  });
}

function renderAtlasExtraVisuals() {
  if (!atlasExtraVisuals) return;
  const themes = state.data.summary.themes || [];
  const words = atlasWordCloudData(state.data.works);
  if (!state.objectTheme && !state.objectWord && themes[0]) state.objectTheme = themes[0].label;
  const focus = state.objectWord ? objectWordFocus(words.find((word) => word.key === state.objectWord)) : objectThemeFocus(state.objectTheme);

  atlasExtraVisuals.innerHTML = `
    <article class="atlas-viz-card object-viz-card">
      <span>主题占比</span>
      <h3>题材的分量</h3>
      ${atlasThemePie(themes, state.objectTheme)}
    </article>
    <article class="atlas-viz-card object-viz-card">
      <span>标题词云</span>
      <h3>题名里的回声</h3>
      ${atlasWordCloud(words, state.objectWord)}
    </article>
    ${objectFocusPanel(focus)}`;

  $$(".atlas-pie-slice, .atlas-pie-legend button", atlasExtraVisuals).forEach((element) => {
    element.addEventListener("mouseenter", showTooltip);
    element.addEventListener("focus", showTooltip);
    element.addEventListener("mousemove", moveTooltip);
    element.addEventListener("mouseleave", hideTooltip);
    element.addEventListener("blur", hideTooltip);
    element.addEventListener("click", () => selectObjectTheme(element.dataset.theme));
    element.addEventListener("keydown", (event) => {
      if (event.key !== "Enter" && event.key !== " ") return;
      event.preventDefault();
      selectObjectTheme(element.dataset.theme);
    });
  });

  $$(".atlas-word-cloud button", atlasExtraVisuals).forEach((button) => {
    button.addEventListener("mouseenter", showTooltip);
    button.addEventListener("focus", showTooltip);
    button.addEventListener("mousemove", moveTooltip);
    button.addEventListener("mouseleave", hideTooltip);
    button.addEventListener("blur", hideTooltip);
    button.addEventListener("click", () => selectObjectWord(button.dataset.word));
  });

  $$(".object-sample", atlasExtraVisuals).forEach((button) => {
    button.addEventListener("mouseenter", showTooltip);
    button.addEventListener("focus", showTooltip);
    button.addEventListener("mousemove", moveTooltip);
    button.addEventListener("mouseleave", hideTooltip);
    button.addEventListener("blur", hideTooltip);
    button.addEventListener("click", () => openDetail(button.dataset.id));
  });
}

function selectObjectTheme(label) {
  if (!label) return;
  state.objectTheme = label;
  state.objectWord = null;
  renderAtlasExtraVisuals();
}

function selectObjectWord(key) {
  if (!key) return;
  state.objectWord = key;
  state.objectTheme = null;
  renderAtlasExtraVisuals();
}

function atlasThemePie(themes, selectedLabel) {
  const total = themes.reduce((sum, theme) => sum + (theme.count || theme.catalogCount || 0), 0) || 1;
  const selected = themes.find((theme) => theme.label === selectedLabel);
  let angle = -90;
  const arcs = themes
    .map((theme, index) => {
      const value = theme.count || theme.catalogCount || 0;
      const sweep = (value / total) * 360;
      const path = donutPath(130, 130, 92, 44, angle, angle + sweep);
      const share = formatPercent(value / total);
      const isSelected = theme.label === selectedLabel;
      angle += sweep;
      return `<path class="atlas-pie-slice${isSelected ? " is-selected" : ""}" d="${path}" fill="${themeTone(index)}" tabindex="0" role="button" data-theme="${escapeAttr(
        theme.label
      )}" data-tooltip="${escapeAttr(`<b>${theme.label}</b><br>${formatCount(value)} 件 · ${share}`)}"></path>`;
    })
    .join("");
  const centerTitle = selected ? selected.label : "全部主题";
  const centerValue = selected ? formatCount(selected.count || selected.catalogCount || 0) : formatCount(total);
  const centerShare = selected ? formatPercent((selected.count || selected.catalogCount || 0) / total) : "100%";
  return `
    <div class="atlas-pie-wrap">
      <svg viewBox="0 0 260 260" role="img" aria-label="主题环形图">
        ${arcs}
        <circle cx="130" cy="130" r="42"></circle>
        <text class="atlas-pie-center-title" x="130" y="123" text-anchor="middle">${escapeHtml(centerTitle)}</text>
        <text class="atlas-pie-center-value" x="130" y="143" text-anchor="middle">${centerValue} · ${centerShare}</text>
      </svg>
      <div class="atlas-pie-legend">
        ${themes
          .map((theme, index) => {
            const value = theme.count || theme.catalogCount || 0;
            const isSelected = theme.label === selectedLabel;
            return `<button class="${isSelected ? "is-selected" : ""}" type="button" data-theme="${escapeAttr(theme.label)}" data-tooltip="${escapeAttr(
              `<b>${theme.label}</b><br>${formatCount(value)} 件 · ${formatPercent(value / total)}`
            )}"><i style="background:${themeTone(index)}"></i><b>${escapeHtml(theme.label)}</b><em>${formatPercent(value / total)}</em></button>`;
          })
          .join("")}
      </div>
    </div>`;
}

function atlasPlaceTreemap(places) {
  const top = places.slice(0, 16);
  const total = top.reduce((sum, place) => sum + place.count, 0) || 1;
  return `
    <div class="atlas-treemap">
      ${top
        .map((place, index) => {
          const share = Math.max(9, (place.count / total) * 100);
          return `<button type="button" data-place="${escapeAttr(place.label)}" style="--basis:${share.toFixed(2)}%;--tone:${themeTone(index)}">
            <b>${escapeHtml(place.label)}</b>
            <span>${formatCount(place.count)}件 · ${escapeHtml(placeStoryNote(place.label))}</span>
          </button>`;
        })
        .join("")}
    </div>`;
}

function atlasForceGraph(relations) {
  const placeNames = [...new Set(relations.map((relation) => relation.place))].slice(0, 8);
  const themeNames = [...new Set(relations.map((relation) => relation.theme))].slice(0, 7);
  const nodes = [
    ...placeNames.map((label, index) => forceNode(label, index, placeNames.length, 240, 152, 98, "place")),
    ...themeNames.map((label, index) => forceNode(label, index, themeNames.length, 500, 152, 104, "theme")),
  ];
  const nodeByLabel = new Map(nodes.map((node) => [node.label, node]));
  const max = Math.max(...relations.map((relation) => relation.count), 1);
  const links = relations
    .filter((relation) => nodeByLabel.has(relation.place) && nodeByLabel.has(relation.theme))
    .slice(0, 28)
    .map((relation) => {
      const a = nodeByLabel.get(relation.place);
      const b = nodeByLabel.get(relation.theme);
      const width = 0.8 + Math.sqrt(relation.count / max) * 7;
      return `<path d="M${a.x} ${a.y} C${a.x + 90} ${a.y}, ${b.x - 90} ${b.y}, ${b.x} ${b.y}" stroke-width="${width.toFixed(1)}"></path>`;
    })
    .join("");
  return `
    <svg class="atlas-force" viewBox="92 8 560 292" role="img" aria-label="地点与主题力导向图">
      <g class="force-links">${links}</g>
      <g class="force-nodes">
        ${nodes
          .map(
            (node, index) => `
              <g class="${node.type}" transform="translate(${node.x},${node.y})">
                <circle r="${node.type === "place" ? 13 : 11}" style="fill:${themeTone(index)}"></circle>
                <text x="${node.type === "place" ? -18 : 18}" y="5" text-anchor="${node.type === "place" ? "end" : "start"}">${escapeHtml(node.label)}</text>
              </g>`
          )
          .join("")}
      </g>
    </svg>`;
}

function atlasWordCloud(words, selectedKey) {
  const max = words[0]?.count || 1;
  return `
    <div class="atlas-word-cloud">
      ${words
        .map((word, index) => {
          const size = 13 + Math.sqrt(word.count / max) * 30;
          const theme = dominantLabel(word.works, "theme");
          return `<button class="${word.key === selectedKey ? "is-selected" : ""}" type="button" data-word="${escapeAttr(word.key)}" style="--size:${size.toFixed(
            1
          )}px;--tone:${themeTone(index)};--rotate:${index % 5 === 0 ? -4 : index % 4 === 0 ? 4 : 0}deg" data-tooltip="${escapeAttr(
            `<b>${word.label}</b><br>出现 ${formatCount(word.count)} 次<br>代表主题：${theme.label}`
          )}">${escapeHtml(word.label)}</button>`;
        })
        .join("")}
    </div>`;
}

function atlasWordCloudData(works) {
  const stopWords = new Set([
    "the",
    "and",
    "of",
    "in",
    "at",
    "by",
    "to",
    "from",
    "with",
    "near",
    "under",
    "after",
    "before",
    "on",
    "a",
    "an",
    "for",
    "or",
    "as",
    "is",
    "his",
    "her",
    "claude",
    "monet",
  ]);
  const map = new Map();
  works.forEach((work) => {
    const tokens = new Set(
      String(work.title || "")
        .toLowerCase()
        .replace(/[^a-z]+/g, " ")
        .split(" ")
        .filter((token) => token.length > 2 && !stopWords.has(token))
    );
    tokens.forEach((token) => {
      const item = map.get(token) || { key: token, label: wordCloudLabel(token), count: 0, works: [] };
      item.count += 1;
      item.works.push(work);
      map.set(token, item);
    });
  });
  return [...map.values()]
    .filter((word) => word.count >= 12)
    .sort((a, b) => b.count - a.count || a.label.localeCompare(b.label))
    .slice(0, 58);
}

function wordCloudLabel(token) {
  const labels = {
    water: "水面",
    lily: "睡莲",
    lilies: "睡莲",
    seine: "塞纳河",
    bridge: "桥",
    giverny: "吉维尼",
    argenteuil: "阿让特伊",
    vetheuil: "韦特伊",
    garden: "花园",
    cliff: "悬崖",
    house: "房屋",
    boat: "船",
    boats: "船",
    pourville: "普尔维尔",
    snow: "雪景",
    rouen: "鲁昂",
    tree: "树木",
    trees: "树木",
    pond: "池塘",
    sunset: "日落",
    weather: "天气",
    effect: "光效",
    cathedral: "大教堂",
    waterloo: "滑铁卢桥",
    japanese: "日本桥",
    road: "道路",
    etretat: "埃特勒塔",
    sea: "海",
    winter: "冬日",
    banks: "河岸",
    path: "小径",
    beach: "海滩",
    fog: "雾",
    port: "港口",
    field: "田野",
    sunlight: "阳光",
    morning: "清晨",
    valley: "山谷",
    poplars: "白杨",
    rose: "玫瑰",
    zaandam: "赞丹",
    bordighera: "博尔迪盖拉",
    antibes: "昂蒂布",
    charing: "查令十字",
    cross: "十字桥",
    dieppe: "迪耶普",
    honfleur: "翁弗勒尔",
    tide: "潮汐",
    river: "河流",
    sun: "太阳",
    church: "教堂",
    irises: "鸢尾",
    haystacks: "草垛",
    camille: "卡米耶",
    fishing: "渔船",
    ice: "冰",
    grey: "灰色天气",
    flower: "花",
    flowers: "花",
    parliament: "议会大厦",
    willow: "柳树",
    varengeville: "瓦朗日维尔",
    view: "景观",
    seen: "所见",
    houses: "房屋",
    cliffs: "峭壁",
    saint: "圣阿德雷斯",
    ile: "岛屿",
    weeping: "垂柳",
    fecamp: "费康",
    portrait: "肖像",
    springtime: "春日",
  };
  return labels[token] || token.replace(/^\w/, (letter) => letter.toUpperCase());
}

function objectThemeFocus(label) {
  if (!label) return null;
  const works = state.data.works.filter((work) => work.theme === label);
  if (!works.length) return null;
  const count = works.length;
  const total = state.data.works.length || 1;
  const place = dominantPlace(works);
  const period = dominantPeriodLabel(works);
  return {
    kicker: "选中的主题",
    title: label,
    subtitle: `在 ${formatCount(total)} 件作品里，${label}留下 ${formatCount(count)} 件，占比 ${formatPercent(count / total)}。这些画最常靠近${place.label}，也更多出现在${period.label}，像莫奈最愿意回望的一类现场。`,
    metrics: [
      ["样本", formatCount(count)],
      ["占比", formatPercent(count / total)],
      ["高频地点", place.label],
      ["主导阶段", period.label],
    ],
    palette: aggregatePalette(works, 10),
    works: objectRepresentativeWorks(works),
  };
}

function objectWordFocus(word) {
  if (!word) return null;
  const works = word.works;
  const theme = dominantLabel(works, "theme");
  const place = dominantPlace(works);
  const period = dominantPeriodLabel(works);
  return {
    kicker: "选中的意象",
    title: word.label,
    subtitle: `“${word.label}”在 ${formatCount(word.count)} 件作品标题里出现。它常与${theme.label}相连，也频繁指向${place.label}，让题名里的词重新落回莫奈观看过的地方。`,
    metrics: [
      ["出现", formatCount(word.count)],
      ["代表主题", theme.label],
      ["高频地点", place.label],
      ["主导阶段", period.label],
    ],
    palette: aggregatePalette(works, 10),
    works: objectRepresentativeWorks(works),
  };
}

function objectFocusPanel(focus) {
  if (!focus) return "";
  return `
    <article class="object-focus-panel">
      <div class="object-focus-copy">
        <span>${escapeHtml(focus.kicker)}</span>
        <h3>${escapeHtml(focus.title)}</h3>
        <p>${escapeHtml(focus.subtitle)}</p>
        <div class="object-focus-metrics">
          ${focus.metrics.map(([label, value]) => `<div><b>${escapeHtml(value)}</b><em>${escapeHtml(label)}</em></div>`).join("")}
        </div>
        <i class="object-focus-palette" style="background:${paletteGradient(focus.palette)}"></i>
      </div>
      <div class="object-samples">
        ${focus.works.map((work) => objectSampleButton(work)).join("")}
      </div>
    </article>`;
}

function objectRepresentativeWorks(works) {
  const candidates = works
    .filter((work) => work.thumbUrl)
    .sort((a, b) => {
      const bScore = (b.metrics?.cool || 0) + (b.metrics?.pinkOrange || 0) + (b.metrics?.green || 0);
      const aScore = (a.metrics?.cool || 0) + (a.metrics?.pinkOrange || 0) + (a.metrics?.green || 0);
      return bScore - aScore || (a.year || 9999) - (b.year || 9999);
    });
  return pickEvenly(candidates.slice(0, 80), Math.min(4, candidates.length));
}

function objectSampleButton(work) {
  return `
    <button class="object-sample" type="button" data-id="${escapeAttr(work.id)}" data-tooltip="${escapeAttr(tooltipFor(work))}">
      <img src="${work.thumbUrl}" alt="${escapeAttr(work.title)}" loading="lazy" />
      <span>
        <b>${escapeHtml(work.title)}</b>
        <small>${work.year || "未知年份"} · ${escapeHtml(work.theme)}</small>
      </span>
    </button>`;
}

function dominantPlace(works) {
  const counts = new Map();
  works.forEach((work) => {
    const label = work.placeNameZh || work.placeName || "未知地点";
    counts.set(label, (counts.get(label) || 0) + 1);
  });
  const [label, count] = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], "zh-CN"))[0] || ["未知地点", 0];
  return { label, count };
}

function forceNode(label, index, total, cx, cy, radius, type) {
  const angle = -Math.PI / 2 + (index / Math.max(1, total)) * Math.PI * 2;
  return {
    label,
    type,
    x: Math.round(cx + Math.cos(angle) * radius),
    y: Math.round(cy + Math.sin(angle) * radius),
  };
}

function donutPath(cx, cy, outer, inner, startAngle, endAngle) {
  const startOuter = polar(cx, cy, outer, endAngle);
  const endOuter = polar(cx, cy, outer, startAngle);
  const startInner = polar(cx, cy, inner, startAngle);
  const endInner = polar(cx, cy, inner, endAngle);
  const largeArc = endAngle - startAngle <= 180 ? 0 : 1;
  return [
    `M ${startOuter.x} ${startOuter.y}`,
    `A ${outer} ${outer} 0 ${largeArc} 0 ${endOuter.x} ${endOuter.y}`,
    `L ${startInner.x} ${startInner.y}`,
    `A ${inner} ${inner} 0 ${largeArc} 1 ${endInner.x} ${endInner.y}`,
    "Z",
  ].join(" ");
}

function polar(cx, cy, radius, angle) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return {
    x: (cx + radius * Math.cos(rad)).toFixed(2),
    y: (cy + radius * Math.sin(rad)).toFixed(2),
  };
}

function selectAtlasPlace(label) {
  if (!label) return;
  state.selectedPlace = label;
  const place = aggregatePlaces(state.data.works).find((item) => item.label === label);
  renderAtlasDetail(place);
  updateAtlasSelection();
}

function renderAtlasDetail(place) {
  if (!atlasDetail || !place) return;
  const themes = [...place.themes.entries()].sort((a, b) => b[1] - a[1]);
  const maxTheme = Math.max(...themes.map(([, count]) => count), 1);
  const works = place.works
    .filter((work) => work.thumbUrl)
    .sort((a, b) => (a.year || 9999) - (b.year || 9999) || a.title.localeCompare(b.title))
    .slice(0, 6);
  const palette = aggregatePalette(place.works, 10);
  const yearRange = placeYearRange(place.works);
  const storyNote = placeStoryNote(place.label);
  const confidenceText = placeConfidenceSummary(place.works);

  atlasDetail.innerHTML = `
    <span>这一站</span>
    <div class="atlas-detail-head">
      <h3>${escapeHtml(place.label)}</h3>
      <strong>${formatCount(place.count)}</strong>
    </div>
    <p>${escapeHtml(place.name || place.country || "")}${place.country ? ` · ${escapeHtml(place.country)}` : ""}。在这批作品里，它不是一个地名，而是一种观看方式：${escapeHtml(
      themes.slice(0, 3).map(([label]) => label).join("、")
    )}在这里反复出现，光线也因此留下清晰的现场差异。</p>
    <div class="atlas-detail-facts">
      <span><b>时间跨度</b><em>${escapeHtml(yearRange)}</em></span>
      <span><b>地点线索</b><em>${escapeHtml(confidenceText)}</em></span>
      <span><b>现场气质</b><em>${escapeHtml(storyNote)}</em></span>
    </div>
    <div class="atlas-detail-palette" style="background:${paletteGradient(palette)}"></div>
    <div class="atlas-theme-list">
      ${themes
        .slice(0, 5)
        .map(([label, count], index) => {
          const width = `${Math.max(10, (count / maxTheme) * 100).toFixed(1)}%`;
          return `
            <div style="--value:${width};--tone:${themeTone(index)}">
              <span>${escapeHtml(label)}</span>
              <i><em></em></i>
              <b>${formatCount(count)}</b>
            </div>`;
        })
        .join("")}
    </div>
    <div class="atlas-work-samples">
      ${works
        .map(
          (work) => `
            <button type="button" data-id="${work.id}" data-tooltip="${escapeAttr(tooltipFor(work))}">
              <img src="${work.thumbUrl}" alt="${escapeAttr(work.title)}" loading="lazy" />
              <span>${escapeHtml(work.title)}</span>
            </button>`
        )
        .join("")}
    </div>`;

  $$("button", atlasDetail).forEach((button) => {
    button.addEventListener("mouseenter", showTooltip);
    button.addEventListener("focus", showTooltip);
    button.addEventListener("mousemove", moveTooltip);
    button.addEventListener("mouseleave", hideTooltip);
    button.addEventListener("blur", hideTooltip);
    button.addEventListener("click", () => openDetail(button.dataset.id));
  });
}

function updateAtlasSelection() {
  const label = state.selectedPlace;
  if (!label) return;
  $$(".atlas-node", atlasMap).forEach((node) => {
    node.classList.toggle("is-selected", node.dataset.place === label);
  });
  $$("button", placeRank).forEach((button) => {
    button.classList.toggle("is-selected", button.dataset.place === label);
  });
  $$("button", atlasMapKey).forEach((button) => {
    button.classList.toggle("is-selected", button.dataset.place === label);
  });
  $$(".thread-link", placeThemeBoard).forEach((link) => {
    link.classList.toggle("is-selected", link.dataset.place === label);
    link.classList.toggle("is-muted", link.dataset.place !== label);
  });
  $$(".thread-node.place", placeThemeBoard).forEach((node) => {
    node.classList.toggle("is-selected", node.dataset.label === label);
  });
  const currentPlace = aggregatePlaces(state.data.works).find((place) => place.label === label);
  const currentText = $(".atlas-current-place em", atlasMapKey);
  if (currentPlace && currentText) currentText.textContent = `${currentPlace.label} · ${formatCount(currentPlace.count)} 件`;
}

function updateFiltered() {
  state.filtered = state.data.works
    .filter((work) => state.period === "all" || work.period === state.period)
    .filter((work) => state.theme === "all" || work.theme === state.theme)
    .filter((work) => state.series === "all" || work.series === state.series)
    .sort(sortWorks);
  state.albumChapters = buildAlbumChapters(state.filtered);

  $$(".period-chip").forEach((button) => button.classList.toggle("active", button.dataset.period === state.period));
  renderDna();
  renderDensity();
  renderTide();
  renderHarmony();
  renderImageryMap();
  renderFog();
  renderPeriods();
  renderHistogram();
  renderGallery();
  renderAnalyses();
}

function sortWorks(a, b) {
  if (state.sort === "hue") return a.dominant.h - b.dominant.h || a.year - b.year;
  if (state.sort === "warm") return b.metrics.warm - a.metrics.warm || a.year - b.year;
  if (state.sort === "saturation") return b.metrics.avgSaturation - a.metrics.avgSaturation || a.year - b.year;
  return (a.year || 9999) - (b.year || 9999);
}

function renderDna() {
  if (!state.filtered.length) {
    dnaList.innerHTML = `<div class="album-empty">这一组条件下暂时没有作品。</div>`;
    if (analysisPanels.dna) analysisPanels.dna.innerHTML = "";
    return;
  }

  const chapters = state.albumChapters.length ? state.albumChapters : buildAlbumChapters(state.filtered);
  const pageCount = chapters.length;
  state.albumPage = clamp(state.albumPage, 0, pageCount - 1);
  const chapter = chapters[state.albumPage];
  const pageWorks = chapter.works;
  const representativeWorks = pageWorks.slice(0, Math.min(6, pageWorks.length));
  const coverWorks = pickEvenly(state.filtered, 9);
  const spreadPalette = chapter.palette;
  const coverPalette = aggregatePalette(coverWorks, 12);
  const featured = representativeWorks[0] || pageWorks[0] || state.filtered[0];
  const albumClass = state.albumOpen ? "is-open" : "is-closed";

  dnaList.innerHTML = `
    <div class="dna-album ${albumClass}" id="dnaAlbum">
      <button class="album-cover" type="button" data-open-album aria-expanded="${state.albumOpen}">
        <span class="album-cover-art" aria-hidden="true">
          ${coverWorks
            .map(
              (work, index) =>
                `<span class="cover-tile cover-tile-${index + 1}" style="background-image:url('${work.thumbUrl}')"></span>`
            )
            .join("")}
        </span>
        <span class="album-cover-copy">
          <span class="album-cover-kicker">Claude Monet</span>
          <span class="album-cover-title">Color<br />Album</span>
          <span class="album-cover-cn">莫奈色彩画册</span>
          <span class="album-cover-count">${formatCount(state.filtered.length)} 件作品 · 归纳为 ${formatCount(pageCount)} 个色彩篇章</span>
        </span>
        <span class="album-cover-ribbon" style="background:${paletteGradient(coverPalette)}"></span>
      </button>

      <div class="album-spread" aria-live="polite">
        <div class="album-toolbar">
          <button class="album-nav" type="button" data-album-prev aria-label="上一页" ${state.albumPage === 0 ? "disabled" : ""}>‹</button>
          <div class="album-page-label">
            <span>${String(state.albumPage + 1).padStart(2, "0")} / ${String(pageCount).padStart(2, "0")}</span>
            <small>${chapter.yearText} · ${formatCount(chapter.count)} 件</small>
          </div>
          <button class="album-nav" type="button" data-album-next aria-label="下一页" ${state.albumPage === pageCount - 1 ? "disabled" : ""}>›</button>
        </div>

        <div class="book-shell">
          <section class="book-page page-left">
            <div class="page-number">${String(state.albumPage + 1).padStart(2, "0")}</div>
            <div class="chapter-copy">
              <span>${chapter.kicker}</span>
              <h3>${escapeHtml(chapter.title)}</h3>
              <p>${escapeHtml(chapter.subtitle)}</p>
            </div>
            <button class="album-feature album-work" type="button" data-id="${featured.id}" data-tooltip="${escapeAttr(tooltipFor(featured))}">
              <span class="feature-image" style="background-image:url('${featured.thumbUrl}')"></span>
              <span class="feature-caption">
                <b>${escapeHtml(featured.title)}</b>
                <span>${featured.year || "未知年份"} · ${escapeHtml(featured.theme)}</span>
              </span>
            </button>
            <div class="album-analysis">
              <span class="analysis-title">本页综合色带</span>
              <span class="analysis-ribbon" style="background:${paletteGradient(spreadPalette)}"></span>
              <span class="analysis-note">冷色 ${formatPercent(averageMetric(pageWorks, "cool"))} / 暖色 ${formatPercent(averageMetric(pageWorks, "warm"))}</span>
            </div>
          </section>

          <div class="book-gutter" aria-hidden="true"></div>

          <section class="book-page page-right">
            <div class="page-number">${formatCount(chapter.count)}</div>
            <div class="album-work-grid">
              ${representativeWorks
                .slice(1)
                .map((work, index) => albumWorkCard(work, index + 2))
                .join("")}
            </div>
          </section>
        </div>
      </div>
    </div>`;

  const openButton = $("[data-open-album]", dnaList);
  openButton?.addEventListener("click", () => {
    state.albumOpen = true;
    renderDna();
  });

  $("[data-album-prev]", dnaList)?.addEventListener("click", () => turnAlbum(-1));
  $("[data-album-next]", dnaList)?.addEventListener("click", () => turnAlbum(1));

  $$(".album-work", dnaList).forEach((card) => {
    card.addEventListener("mouseenter", showTooltip);
    card.addEventListener("focus", showTooltip);
    card.addEventListener("mouseleave", hideTooltip);
    card.addEventListener("click", () => openDetail(card.dataset.id));
  });

  renderDnaAnalysis();
}

function albumWorkCard(work, number) {
  return `
    <button class="album-work album-mini-work" type="button" data-id="${work.id}" data-tooltip="${escapeAttr(tooltipFor(work))}">
      <span class="album-mini-image" style="background-image:url('${work.thumbUrl}')"></span>
      <span class="album-mini-copy">
        <span class="album-mini-index">${number}</span>
        <b>${escapeHtml(work.title)}</b>
        <small>${work.year || "未知年份"} · ${escapeHtml(work.series)}</small>
        <span class="album-mini-ribbon" style="background:${paletteGradient(work.palette)}"></span>
      </span>
    </button>`;
}

function turnAlbum(direction) {
  const pageCount = Math.max(1, state.albumChapters.length);
  const nextPage = clamp(state.albumPage + direction, 0, pageCount - 1);
  if (nextPage === state.albumPage) return;
  const album = $("#dnaAlbum");
  album?.classList.add(direction > 0 ? "turn-next" : "turn-prev");
  window.setTimeout(() => {
    state.albumOpen = true;
    state.albumPage = nextPage;
    renderDna();
  }, 140);
}

function ribbonSvg(work, index) {
  const gradientId = `dnaGradient${index}`;
  const stops = gradientStops(work.palette);
  const wobble = 8 + (index % 5) * 4;
  return `
    <svg class="dna-ribbon" viewBox="0 0 720 72" preserveAspectRatio="none" role="img" aria-label="${escapeAttr(work.title)} 色彩 DNA">
      <defs>
        <linearGradient id="${gradientId}" x1="0" x2="1" y1="0" y2="0">${stops}</linearGradient>
      </defs>
      <path d="M0 ${32 + wobble / 4} C120 ${12 + wobble}, 214 ${50 - wobble}, 338 ${25 + wobble / 3} C474 ${2 + wobble}, 575 ${22 - wobble / 2}, 720 ${9 + wobble / 3} L720 ${54 + wobble / 5} C570 ${68 - wobble / 2}, 468 ${42 + wobble / 3}, 346 ${59 - wobble / 4} C215 ${77 - wobble}, 118 ${48 + wobble / 2}, 0 62 Z" fill="url(#${gradientId})" opacity=".92"/>
      <path d="M0 ${32 + wobble / 4} C120 ${12 + wobble}, 214 ${50 - wobble}, 338 ${25 + wobble / 3} C474 ${2 + wobble}, 575 ${22 - wobble / 2}, 720 ${9 + wobble / 3}" fill="none" stroke="rgba(255,255,255,.58)" stroke-width="2"/>
    </svg>`;
}

function gradientStops(palette) {
  let cursor = 0;
  const normalized = normalizePalette(palette);
  return normalized
    .map((color) => {
      const start = cursor;
      cursor += color.weight * 100;
      return `<stop offset="${start.toFixed(2)}%" stop-color="${color.hex}"/><stop offset="${cursor.toFixed(2)}%" stop-color="${color.hex}"/>`;
    })
    .join("");
}

function paletteGradient(palette, angle = "90deg") {
  let cursor = 0;
  const stops = normalizePalette(palette).map((color) => {
    const start = cursor;
    cursor += color.weight * 100;
    return `${color.hex} ${start.toFixed(1)}% ${cursor.toFixed(1)}%`;
  });
  return `linear-gradient(${angle}, ${stops.join(",")})`;
}

function buildAlbumChapters(works) {
  if (!works.length) return [];
  const chapters = colorChapterConfigs()
    .map((config, index) => makeColorChapter(works, config, index))
    .filter(Boolean);
  if (chapters.length) return chapters;

  return [
    {
      index: 0,
      works,
      count: works.length,
      palette: aggregatePalette(works, 12),
      yearText: yearRange(works),
      kicker: "Color Page 01",
      title: "综合色域",
      subtitle: `${formatCount(works.length)} 件作品的整体综合色带`,
    },
  ];
}

function colorChapterConfigs() {
  return [
    {
      id: "blue-violet",
      title: "蓝紫色",
      subtitle: "蓝紫色相区间在阴影、雾景和晚期睡莲题材中占比较高。",
      ranges: [
        [198, 255],
        [255, 292],
      ],
      metric: "blueViolet",
      threshold: 0.2,
    },
    {
      id: "cyan-water",
      title: "青绿色",
      subtitle: "青绿色相区间多出现在河流、池塘与睡莲题材中。",
      ranges: [[150, 202]],
      metric: "green",
      threshold: 0.18,
    },
    {
      id: "leaf-garden",
      title: "绿色",
      subtitle: "绿色区间主要对应植物、草地和花园题材中的主色样本。",
      ranges: [[78, 150]],
      metric: "green",
      threshold: 0.2,
    },
    {
      id: "pink-orange",
      title: "红橙色",
      subtitle: "粉橙区间对应日出、暮色和建筑受光面的暖色样本。",
      ranges: [
        [0, 34],
        [340, 360],
      ],
      metric: "pinkOrange",
      threshold: 0.12,
    },
    {
      id: "gold-hay",
      title: "黄色",
      subtitle: "金黄色相区间在麦田、干草堆和暖色光照样本中占比较高。",
      ranges: [[34, 78]],
      threshold: 0.14,
    },
    {
      id: "rose-violet",
      title: "粉紫色",
      subtitle: "粉紫区间主要出现在花朵、天空与反射色样本中。",
      ranges: [[292, 340]],
      threshold: 0.1,
    },
    {
      id: "mist-white",
      title: "浅色低饱和",
      subtitle: "低饱和、高明度样本集中在白、灰、淡蓝等浅色区间。",
      mode: "lowSat",
      threshold: 0.44,
    },
    {
      id: "deep-shadow",
      title: "深色低明度",
      subtitle: "早期和部分室内/人物作品中的低明度色块，保留了更厚重的形体。",
      mode: "dark",
      threshold: 0.28,
    },
  ];
}

function makeColorChapter(works, config, index) {
  const scored = works
    .map((work) => ({ work, score: colorChapterScore(work, config) }))
    .sort((a, b) => b.score - a.score || (a.work.year || 9999) - (b.work.year || 9999));
  const matched = scored.filter((item) => item.score >= config.threshold);
  const fallbackCount = Math.min(works.length, Math.max(10, Math.ceil(works.length * 0.04)));
  const selected = (matched.length >= 6 ? matched : scored.slice(0, fallbackCount))
    .filter((item) => item.score > 0.03)
    .slice(0, 90);
  if (!selected.length) return null;

  const chapterWorks = selected.map((item) => item.work);
  return {
    index,
    works: chapterWorks,
    count: chapterWorks.length,
    palette: aggregatePalette(chapterWorks, 12),
    yearText: yearRange(chapterWorks),
    kicker: `Color Page ${String(index + 1).padStart(2, "0")}`,
    title: config.title,
    subtitle: `${config.subtitle} · ${formatCount(chapterWorks.length)} 件典型样本`,
  };
}

function colorChapterScore(work, config) {
  if (config.mode === "lowSat") {
    return (work.metrics?.lowSat || 0) * 0.62 + (1 - (work.metrics?.avgSaturation || 0)) * 0.28 + (work.metrics?.avgValue || 0) * 0.1;
  }
  if (config.mode === "dark") {
    return (1 - (work.metrics?.avgValue || 0.5)) * 0.68 + darkPaletteWeight(work) * 0.32;
  }
  const rangeWeight = paletteRangeWeight(work, config.ranges || []);
  const metricWeight = config.metric ? work.metrics?.[config.metric] || 0 : 0;
  const dominantBonus = hueInRanges(work.dominant?.h || 0, config.ranges || []) ? 0.18 : 0;
  return rangeWeight * 0.68 + metricWeight * 0.42 + dominantBonus;
}

function paletteRangeWeight(work, ranges) {
  return (work.palette || []).reduce((sum, color) => (hueInRanges(color.h, ranges) ? sum + color.weight : sum), 0);
}

function darkPaletteWeight(work) {
  return (work.palette || []).reduce((sum, color) => (color.v < 0.38 ? sum + color.weight : sum), 0);
}

function hueInRanges(hue, ranges) {
  return ranges.some(([start, end]) => (start <= end ? hue >= start && hue < end : hue >= start || hue < end));
}

function dominantLabel(works, key) {
  const counts = new Map();
  works.forEach((work) => {
    const label = work[key] || "未分类";
    counts.set(label, (counts.get(label) || 0) + 1);
  });
  const [label, count] = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] || ["未分类", 0];
  return { label, count };
}

function dominantPeriodLabel(works) {
  const counts = new Map();
  works.forEach((work) => {
    const label = work.periodLabel || periodLabel(work.period);
    counts.set(label, (counts.get(label) || 0) + 1);
  });
  const [label, count] = [...counts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))[0] || ["未分期", 0];
  return { label, count };
}

function averageDominantHue(works) {
  if (!works.length) return 210;
  return works.reduce((sum, work) => sum + (work.dominant?.h || 0), 0) / works.length;
}

function hueFamilyName(hue) {
  if (hue < 24 || hue >= 340) return "红色";
  if (hue < 55) return "红橙色";
  if (hue < 82) return "黄色";
  if (hue < 150) return "绿色";
  if (hue < 195) return "青绿色";
  if (hue < 250) return "蓝紫色";
  if (hue < 295) return "紫色";
  return "粉紫色";
}

function aggregatePalette(works, limit = 10) {
  const buckets = new Map();
  const divisor = Math.max(1, works.length);
  works.forEach((work) => {
    work.palette.forEach((color) => {
      const current = buckets.get(color.hex) || { ...color, weight: 0 };
      current.weight += color.weight / divisor;
      buckets.set(color.hex, current);
    });
  });
  const colors = [...buckets.values()]
    .sort((a, b) => b.weight - a.weight)
    .slice(0, limit)
    .sort((a, b) => a.h - b.h);
  return colors.length ? colors : [{ hex: "#16365f", weight: 1, h: 214, s: 0.6, l: 0.4 }];
}

function averageMetric(works, key) {
  if (!works.length) return 0;
  return works.reduce((sum, work) => sum + (work.metrics?.[key] || 0), 0) / works.length;
}

function yearRange(works) {
  const years = works.map((work) => work.year).filter(Boolean);
  if (!years.length) return "未知年份";
  const min = Math.min(...years);
  const max = Math.max(...years);
  return min === max ? `${min}` : `${min}-${max}`;
}

function normalizePalette(palette) {
  const total = palette.reduce((sum, color) => sum + color.weight, 0) || 1;
  return palette.map((color) => ({ ...color, weight: color.weight / total }));
}

function renderDensity() {
  const canvas = densityCanvas;
  const ctx = canvas.getContext("2d");
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  const cssWidth = rect.width || 1180;
  const cssHeight = cssWidth * 0.525;
  canvas.width = Math.round(cssWidth * ratio);
  canvas.height = Math.round(cssHeight * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  const width = cssWidth;
  const height = cssHeight;
  const margin = { left: 64, right: 42, top: 48, bottom: 54 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const grid = state.filtered.length === state.data.works.length ? state.data.summary.densityHS : densityFromWorks(state.filtered);

  ctx.clearRect(0, 0, width, height);
  ctx.fillStyle = "rgba(250, 244, 233, .48)";
  ctx.fillRect(0, 0, width, height);
  drawDensityGuides(ctx, width, height, margin, plotWidth, plotHeight);

  ctx.globalCompositeOperation = "lighter";
  grid.forEach((column, x) => {
    column.forEach((value, y) => {
      if (value < 0.035) return;
      const px = margin.left + (x / (grid.length - 1)) * plotWidth;
      const py = margin.top + plotHeight - (y / (column.length - 1)) * plotHeight;
      const hue = x * 10 + 5;
      const radius = 16 + value * 62;
      const glow = ctx.createRadialGradient(px, py, 1, px, py, radius);
      glow.addColorStop(0, hsl(hue, 72, 66, Math.min(0.58, value * 0.72)));
      glow.addColorStop(0.52, hsl(hue, 58, 72, Math.min(0.28, value * 0.34)));
      glow.addColorStop(1, hsl(hue, 52, 78, 0));
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.ellipse(px, py, radius * 1.5, radius * 0.76, -0.22, 0, Math.PI * 2);
      ctx.fill();
    });
  });

  ctx.globalCompositeOperation = "source-over";
  grid.forEach((column, x) => {
    column.forEach((value, y) => {
      if (value < 0.22) return;
      const px = margin.left + (x / (grid.length - 1)) * plotWidth;
      const py = margin.top + plotHeight - (y / (column.length - 1)) * plotHeight;
      ctx.strokeStyle = `rgba(23, 37, 66, ${Math.min(0.32, value * 0.32)})`;
      ctx.lineWidth = 0.8;
      for (let ring = 1; ring < 4; ring += 1) {
        const r = value * 18 + ring * 12;
        ctx.beginPath();
        ctx.ellipse(px, py, r * 1.75, r * 0.72, -0.18, 0, Math.PI * 2);
        ctx.stroke();
      }
    });
  });
}

function drawDensityGuides(ctx, width, height, margin, plotWidth, plotHeight) {
  ctx.save();
  ctx.strokeStyle = "rgba(23,37,66,.1)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 12; i += 1) {
    const x = margin.left + (i / 12) * plotWidth;
    ctx.beginPath();
    ctx.moveTo(x, margin.top);
    ctx.lineTo(x, margin.top + plotHeight);
    ctx.stroke();
  }
  for (let i = 0; i <= 5; i += 1) {
    const y = margin.top + (i / 5) * plotHeight;
    ctx.beginPath();
    ctx.moveTo(margin.left, y);
    ctx.lineTo(width - margin.right, y);
    ctx.stroke();
  }
  const hueGradient = ctx.createLinearGradient(margin.left, 0, width - margin.right, 0);
  for (let i = 0; i <= 36; i += 1) hueGradient.addColorStop(i / 36, hsl(i * 10, 72, 62, 0.72));
  ctx.fillStyle = hueGradient;
  ctx.fillRect(margin.left, height - 33, plotWidth, 8);
  ctx.fillStyle = "rgba(23,37,66,.58)";
  ctx.font = "12px Avenir Next, PingFang SC, sans-serif";
  ctx.fillText("低饱和", 10, margin.top + plotHeight + 4);
  ctx.fillText("高饱和", 10, margin.top + 8);
  ctx.restore();
}

function renderTide() {
  if (!tideCanvas || !state.filtered.length) return;
  const canvas = tideCanvas;
  const ctx = canvas.getContext("2d");
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  const cssWidth = rect.width || 1180;
  const cssHeight = cssWidth * 0.44;
  canvas.width = Math.round(cssWidth * ratio);
  canvas.height = Math.round(cssHeight * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  const width = cssWidth;
  const height = cssHeight;
  const margin = { left: 62, right: 38, top: 42, bottom: 54 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;
  const centerY = margin.top + plotHeight * 0.52;
  const bins = buildYearBins(state.filtered, 34);
  const maxCount = Math.max(1, ...bins.map((bin) => bin.count));

  ctx.clearRect(0, 0, width, height);
  const bg = ctx.createLinearGradient(0, 0, width, height);
  bg.addColorStop(0, "rgba(255,247,231,.74)");
  bg.addColorStop(0.48, "rgba(207,223,226,.24)");
  bg.addColorStop(1, "rgba(143,158,205,.18)");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(18,48,88,.12)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(margin.left, centerY);
  ctx.lineTo(width - margin.right, centerY);
  ctx.stroke();

  const points = bins.map((bin, index) => {
    const x = margin.left + (index / Math.max(1, bins.length - 1)) * plotWidth;
    const amplitude = 20 + Math.sqrt(bin.count / maxCount) * plotHeight * 0.42;
    const warmHeight = amplitude * bin.warm;
    const coolHeight = amplitude * bin.cool;
    return {
      ...bin,
      x,
      warmY: centerY - warmHeight,
      coolY: centerY + coolHeight,
      centerY,
    };
  });

  drawTideArea(ctx, points, "warmY", centerY, true, ["rgba(232,122,92,.52)", "rgba(232,190,108,.32)"]);
  drawTideArea(ctx, points, "coolY", centerY, false, ["rgba(88,128,190,.48)", "rgba(91,158,154,.24)"]);

  ctx.strokeStyle = "rgba(18,48,88,.34)";
  ctx.lineWidth = 1.4;
  drawSmoothCurve(ctx, points.map((point) => [point.x, point.warmY]));
  ctx.stroke();
  ctx.strokeStyle = "rgba(18,48,88,.28)";
  drawSmoothCurve(ctx, points.map((point) => [point.x, point.coolY]));
  ctx.stroke();

  drawYearTicks(ctx, points, margin, width, height);
  ctx.fillStyle = "rgba(18,48,88,.54)";
  ctx.font = "700 12px Avenir Next, PingFang SC, sans-serif";
  ctx.fillText("暖色浮起", margin.left, margin.top + 4);
  ctx.fillText("冷色下沉", margin.left, height - margin.bottom + 28);

  state.tidePoints = points;
}

function buildYearBins(works, targetBins = 34) {
  const years = works.map((work) => work.year).filter(Boolean);
  const minYear = Math.min(...years);
  const maxYear = Math.max(...years);
  const span = Math.max(1, maxYear - minYear + 1);
  const step = Math.max(1, Math.ceil(span / targetBins));
  const raw = [];
  for (let start = minYear; start <= maxYear; start += step) {
    const end = Math.min(maxYear, start + step - 1);
    const group = works.filter((work) => work.year >= start && work.year <= end);
    raw.push({ start, end, works: group });
  }
  return raw.map((bin, index) => {
    const neighbors = raw.slice(Math.max(0, index - 1), Math.min(raw.length, index + 2)).flatMap((item) => item.works);
    const source = neighbors.length ? neighbors : bin.works;
    return {
      start: bin.start,
      end: bin.end,
      count: bin.works.length,
      warm: averageMetric(source, "warm") || 0.5,
      cool: averageMetric(source, "cool") || 0.5,
    };
  });
}

function drawTideArea(ctx, points, key, centerY, isWarm, colors) {
  const gradient = ctx.createLinearGradient(0, isWarm ? 0 : centerY, 0, isWarm ? centerY : ctx.canvas.height);
  gradient.addColorStop(0, colors[0]);
  gradient.addColorStop(1, colors[1]);
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.moveTo(points[0].x, centerY);
  drawSmoothCurve(ctx, points.map((point) => [point.x, point[key]]), false);
  ctx.lineTo(points[points.length - 1].x, centerY);
  ctx.closePath();
  ctx.fill();
}

function drawSmoothCurve(ctx, coordinates, begin = true) {
  if (!coordinates.length) return;
  if (begin) ctx.beginPath();
  ctx.moveTo(coordinates[0][0], coordinates[0][1]);
  for (let i = 1; i < coordinates.length - 1; i += 1) {
    const [x, y] = coordinates[i];
    const [nextX, nextY] = coordinates[i + 1];
    ctx.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
  }
  const last = coordinates[coordinates.length - 1];
  ctx.lineTo(last[0], last[1]);
}

function drawYearTicks(ctx, points, margin, width, height) {
  ctx.save();
  ctx.strokeStyle = "rgba(18,48,88,.1)";
  ctx.fillStyle = "rgba(18,48,88,.5)";
  ctx.font = "12px Avenir Next, PingFang SC, sans-serif";
  const tickCount = Math.min(6, points.length);
  for (let i = 0; i < tickCount; i += 1) {
    const point = points[Math.round((i / Math.max(1, tickCount - 1)) * (points.length - 1))];
    ctx.beginPath();
    ctx.moveTo(point.x, margin.top);
    ctx.lineTo(point.x, height - margin.bottom + 8);
    ctx.stroke();
    ctx.fillText(String(point.start), point.x - 14, height - margin.bottom + 30);
  }
  ctx.fillStyle = "rgba(18,48,88,.34)";
  ctx.fillText("样本量越高，带宽越大", width - margin.right - 148, margin.top + 4);
  ctx.restore();
}

function renderHarmony() {
  if (!harmonySvg || !state.filtered.length) return;
  const families = colorFamilies();
  const totals = Array(families.length).fill(0);
  const matrix = families.map(() => Array(families.length).fill(0));

  state.filtered.forEach((work) => {
    const weights = families.map((family) => familyWeight(work, family));
    weights.forEach((weight, i) => {
      totals[i] += weight;
    });
    for (let i = 0; i < weights.length; i += 1) {
      for (let j = i + 1; j < weights.length; j += 1) {
        if (weights[i] < 0.04 || weights[j] < 0.04) continue;
        matrix[i][j] += Math.sqrt(weights[i] * weights[j]);
      }
    }
  });

  const links = [];
  for (let i = 0; i < families.length; i += 1) {
    for (let j = i + 1; j < families.length; j += 1) {
      if (matrix[i][j] > 0) links.push({ i, j, value: matrix[i][j] });
    }
  }
  links.sort((a, b) => b.value - a.value);
  const visibleLinks = links.slice(0, 16);
  const maxLink = Math.max(0.0001, ...visibleLinks.map((link) => link.value));
  const maxTotal = Math.max(0.0001, ...totals);
  const cx = 460;
  const cy = 320;
  const radius = 220;
  const nodePoints = families.map((family, index) => {
    const angle = -Math.PI / 2 + (index / families.length) * Math.PI * 2;
    return { ...family, angle, x: cx + Math.cos(angle) * radius, y: cy + Math.sin(angle) * radius };
  });

  harmonySvg.innerHTML = `
    <defs>
      <filter id="harmonyGlow" x="-30%" y="-30%" width="160%" height="160%">
        <feGaussianBlur stdDeviation="6" result="blur" />
        <feMerge><feMergeNode in="blur" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
    </defs>
    <circle cx="${cx}" cy="${cy}" r="${radius + 44}" fill="rgba(255,246,226,.26)" stroke="rgba(18,48,88,.08)" />
    ${visibleLinks
      .map((link) => {
        const a = nodePoints[link.i];
        const b = nodePoints[link.j];
        const width = 1.5 + (link.value / maxLink) * 18;
        const opacity = 0.18 + (link.value / maxLink) * 0.42;
        return `<path class="harmony-link" d="M${a.x.toFixed(1)} ${a.y.toFixed(1)} C${cx} ${cy}, ${cx} ${cy}, ${b.x.toFixed(1)} ${b.y.toFixed(1)}" fill="none" stroke="${a.color}" stroke-width="${width.toFixed(1)}" stroke-linecap="round" opacity="${opacity.toFixed(2)}" data-tooltip="<b>${a.label} × ${b.label}</b><br>共现强度 ${(link.value / maxLink * 100).toFixed(0)}%" />`;
      })
      .join("")}
    ${nodePoints
      .map((node, index) => {
        const r = 16 + (totals[index] / maxTotal) * 18;
        const labelX = cx + Math.cos(node.angle) * (radius + 72);
        const labelY = cy + Math.sin(node.angle) * (radius + 72);
        const anchor = labelX > cx + 10 ? "start" : labelX < cx - 10 ? "end" : "middle";
        return `<g class="harmony-node" data-tooltip="<b>${node.label}</b><br>出现权重 ${(totals[index] / maxTotal * 100).toFixed(0)}%">
          <circle cx="${node.x.toFixed(1)}" cy="${node.y.toFixed(1)}" r="${r.toFixed(1)}" fill="${node.color}" opacity=".86" filter="url(#harmonyGlow)" />
          <circle cx="${node.x.toFixed(1)}" cy="${node.y.toFixed(1)}" r="${(r + 7).toFixed(1)}" fill="none" stroke="rgba(255,246,226,.62)" />
          <text x="${labelX.toFixed(1)}" y="${labelY.toFixed(1)}" text-anchor="${anchor}" fill="rgba(18,48,88,.78)" font-size="15" font-weight="700">${node.label}</text>
        </g>`;
      })
      .join("")}
  `;

  $$(".harmony-link, .harmony-node", harmonySvg).forEach((item) => {
    item.addEventListener("mouseenter", showTooltip);
    item.addEventListener("mousemove", moveTooltip);
    item.addEventListener("mouseleave", hideTooltip);
  });
}

function colorFamilies() {
  return [
    { id: "redOrange", label: "红橙色", color: "#df877e", hue: 12, ranges: [[0, 34], [340, 360]] },
    { id: "yellow", label: "黄色", color: "#d9b15c", hue: 56, ranges: [[34, 78]] },
    { id: "leaf", label: "绿色", color: "#71966f", hue: 114, ranges: [[78, 150]] },
    { id: "cyanGreen", label: "青绿色", color: "#6ba8a6", hue: 176, ranges: [[150, 202]] },
    { id: "blueViolet", label: "蓝紫色", color: "#6f83bd", hue: 226, ranges: [[202, 255]] },
    { id: "violet", label: "紫色", color: "#8e75b7", hue: 274, ranges: [[255, 292]] },
    { id: "pinkViolet", label: "粉紫色", color: "#cc7da6", hue: 316, ranges: [[292, 340]] },
  ];
}

function familyWeight(work, family) {
  return (work.palette || []).reduce((sum, color) => (hueInRanges(color.h, family.ranges) ? sum + color.weight : sum), 0);
}

function renderFog() {
  if (!fogCanvas || !state.filtered.length) return;
  const canvas = fogCanvas;
  const ctx = canvas.getContext("2d");
  const rect = canvas.getBoundingClientRect();
  const ratio = window.devicePixelRatio || 1;
  const cssWidth = rect.width || 1180;
  const cssHeight = cssWidth * 0.525;
  canvas.width = Math.round(cssWidth * ratio);
  canvas.height = Math.round(cssHeight * ratio);
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);

  const width = cssWidth;
  const height = cssHeight;
  const margin = { left: 68, right: 42, top: 48, bottom: 58 };
  const plotWidth = width - margin.left - margin.right;
  const plotHeight = height - margin.top - margin.bottom;

  ctx.clearRect(0, 0, width, height);
  const bg = ctx.createLinearGradient(margin.left, margin.top, width - margin.right, height - margin.bottom);
  bg.addColorStop(0, "rgba(33,45,67,.2)");
  bg.addColorStop(0.45, "rgba(198,216,224,.26)");
  bg.addColorStop(1, "rgba(255,247,230,.72)");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, width, height);

  ctx.strokeStyle = "rgba(18,48,88,.09)";
  ctx.lineWidth = 1;
  for (let i = 0; i <= 5; i += 1) {
    const x = margin.left + (i / 5) * plotWidth;
    const y = margin.top + (i / 5) * plotHeight;
    ctx.beginPath();
    ctx.moveTo(x, margin.top);
    ctx.lineTo(x, margin.top + plotHeight);
    ctx.moveTo(margin.left, y);
    ctx.lineTo(margin.left + plotWidth, y);
    ctx.stroke();
  }

  ctx.fillStyle = "rgba(255,247,230,.24)";
  ctx.beginPath();
  ctx.ellipse(margin.left + plotWidth * 0.72, margin.top + plotHeight * 0.68, plotWidth * 0.34, plotHeight * 0.2, -0.18, 0, Math.PI * 2);
  ctx.fill();

  const points = state.filtered.map((work) => {
    const x = margin.left + clamp(work.metrics.avgValue || 0, 0, 1) * plotWidth;
    const y = margin.top + (1 - clamp(work.metrics.avgSaturation || 0, 0, 1)) * plotHeight;
    return { work, x, y };
  });

  points.forEach(({ work, x, y }, index) => {
    const hue = work.dominant?.h || 210;
    const saturation = Math.round(44 + (work.metrics.avgSaturation || 0) * 42);
    const lightness = Math.round(54 + (work.metrics.avgValue || 0) * 18);
    const radius = 4.5 + (work.metrics.lowSat || 0) * 9;
    const alpha = index % 3 === 0 ? 0.28 : 0.18;
    const glow = ctx.createRadialGradient(x, y, 0.5, x, y, radius * 3.8);
    glow.addColorStop(0, hsl(hue, saturation, lightness, alpha));
    glow.addColorStop(0.48, hsl(hue, Math.max(28, saturation - 18), Math.min(78, lightness + 8), alpha * 0.48));
    glow.addColorStop(1, hsl(hue, saturation, lightness, 0));
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y, radius * 3.8, 0, Math.PI * 2);
    ctx.fill();
  });

  ctx.fillStyle = "rgba(18,48,88,.62)";
  ctx.font = "700 13px Avenir Next, PingFang SC, sans-serif";
  ctx.fillText("低明度深色", margin.left + 8, margin.top + plotHeight - 10);
  ctx.fillText("高明度低饱和", margin.left + plotWidth - 96, margin.top + plotHeight - 10);
  ctx.fillText("高饱和色块", margin.left + plotWidth - 92, margin.top + 18);

  state.fogPoints = points;
}

function densityFromWorks(works) {
  const grid = Array.from({ length: 36 }, () => Array(18).fill(0));
  works.forEach((work) => {
    work.palette.forEach((color) => {
      const x = Math.min(35, Math.floor(color.h / 10));
      const y = Math.min(17, Math.floor(color.s * 18));
      grid[x][y] += color.weight * (0.5 + color.s);
    });
  });
  return normalizeGrid(grid);
}

function normalizeGrid(grid) {
  const peak = Math.max(0.0001, ...grid.flat());
  return grid.map((row) => row.map((value) => value / peak));
}

function renderPeriods() {
  const periodSignatures = state.data.summary.periods.map((period) => periodSignature(period));
  const maxHue = Math.max(...periodSignatures.flatMap((signature) => signature.period.hueBins), 0.0001);
  const metricMaxes = periodMetricMaxes(periodSignatures);
  periodStage.innerHTML = periodSignatures
    .map((signature, index) => {
      const { period, metrics, palette, dominantTheme } = signature;
      const active = state.period === "all" || state.period === period.id;
      return `
        <article class="period-card" style="opacity:${active ? 1 : 0.34}">
          <div class="period-copy">
            <span>${period.range[0]}-${period.range[1]} · ${period.count} 幅</span>
            <h3>${period.label}</h3>
            <p>${period.note}</p>
            <p class="period-difference">${periodDifference(period.id, metrics, dominantTheme)}</p>
          </div>
          <div class="period-signature">
            <div class="period-palette-strip" style="background:${paletteGradient(palette)}"></div>
            <div class="period-metric-grid">
              ${periodMetric("暖色", metrics.warm, metricMaxes.warm, "#df8b63")}
              ${periodMetric("蓝紫", metrics.blueViolet, metricMaxes.blueViolet, "#6f73bd")}
              ${periodMetric("绿色", metrics.green, metricMaxes.green, "#71966f")}
              ${periodMetric("粉橙", metrics.pinkOrange, metricMaxes.pinkOrange, "#df877e")}
              ${periodMetric("雾白", metrics.lowSat, metricMaxes.lowSat, "#aeb9cf")}
              ${periodMetric("饱和度", metrics.avgSaturation, metricMaxes.avgSaturation, "#71a8b2")}
            </div>
            ${ridgeSvg(period, index, maxHue)}
          </div>
        </article>`;
    })
    .join("");
}

function periodSignature(period) {
  const works = state.data.works.filter((work) => work.period === period.id);
  return {
    period,
    works,
    palette: aggregatePalette(works, 10),
    dominantTheme: dominantLabel(works, "theme").label,
    metrics: {
      warm: averageMetric(works, "warm"),
      cool: averageMetric(works, "cool"),
      blueViolet: averageMetric(works, "blueViolet"),
      green: averageMetric(works, "green"),
      pinkOrange: averageMetric(works, "pinkOrange"),
      lowSat: averageMetric(works, "lowSat"),
      avgSaturation: averageMetric(works, "avgSaturation"),
      avgValue: averageMetric(works, "avgValue"),
    },
  };
}

function periodMetricMaxes(signatures) {
  const keys = ["warm", "blueViolet", "green", "pinkOrange", "lowSat", "avgSaturation"];
  return Object.fromEntries(keys.map((key) => [key, Math.max(...signatures.map((signature) => signature.metrics[key]), 0.0001)]));
}

function periodMetric(label, value, max, color) {
  const ratio = clamp(value / max, 0.04, 1);
  return `
    <div class="period-metric">
      <span>${label}</span>
      <b>${formatPercent(value)}</b>
      <i style="--metric:${ratio};--metric-color:${color}"></i>
    </div>`;
}

function periodDifference(id, metrics, dominantTheme) {
  const lines = {
    early: `色彩仍偏暖，粉橙与暗绿承担形体；主题集中在${dominantTheme}。`,
    impression: `明度提升，暖色仍占优势，水面、天空和户外场景开始让颜色变轻。`,
    series: `冷色和蓝紫明显抬升，同一母题被反复观察，色差成为时间差。`,
    giverny: `饱和度最高，蓝紫与绿色占比提高，低饱和浅色比例下降。`,
  };
  return lines[id] || `这一期以${dominantTheme}为主，冷色 ${formatPercent(metrics.cool)}，暖色 ${formatPercent(metrics.warm)}。`;
}

function ridgeSvg(period, index, globalMax) {
  const width = 780;
  const height = 190;
  const base = 154;
  const points = period.hueBins.map((value, i) => {
    const x = (i / (period.hueBins.length - 1)) * width;
    const y = base - (value / globalMax) * 124;
    return [x, y];
  });
  const line = points.map(([x, y], i) => `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const path = `${line} L${width} ${base} L0 ${base} Z`;
  const gradientId = `periodGradient${index}`;
  const peakIndex = period.hueBins.reduce((best, value, i, bins) => (value > bins[best] ? i : best), 0);
  const peakX = (peakIndex / (period.hueBins.length - 1)) * width;
  const peakY = base - (period.hueBins[peakIndex] / globalMax) * 124;
  const peakHue = peakIndex * 10 + 5;
  const hueStops = Array.from({ length: 13 }, (_, i) => {
    const hue = i * 30;
    return `<stop offset="${(i / 12) * 100}%" stop-color="${hsl(hue, 58, 62, 0.9)}"/>`;
  }).join("");
  return `
    <svg class="period-ridge" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="${period.label} 色相分布曲线">
      <defs><linearGradient id="${gradientId}" x1="0" x2="1">${hueStops}</linearGradient></defs>
      <path d="${path}" fill="url(#${gradientId})" opacity=".58"></path>
      <path d="${line}" fill="none" stroke="rgba(23,37,66,.48)" stroke-width="1.8"></path>
      <line x1="0" y1="${base}" x2="${width}" y2="${base}" stroke="rgba(23,37,66,.18)" />
      <circle cx="${peakX.toFixed(1)}" cy="${peakY.toFixed(1)}" r="6" fill="rgba(18,48,88,.72)" />
      <text x="${Math.min(width - 132, peakX + 10).toFixed(1)}" y="${Math.max(18, peakY - 10).toFixed(1)}" font-size="13" font-weight="700" fill="rgba(18,48,88,.66)">${hueFamilyName(peakHue)}</text>
      ${[0, 90, 180, 270, 360]
        .map((hue) => {
          const x = (hue / 360) * width;
          return `<line x1="${x}" y1="24" x2="${x}" y2="${base}" stroke="rgba(23,37,66,.1)" /><text x="${x + 4}" y="176" font-size="12" fill="rgba(23,37,66,.48)">${hue}°</text>`;
        })
        .join("")}
    </svg>`;
}

function renderHistogram() {
  const periods =
    state.period === "all"
      ? state.data.summary.periods
      : state.data.summary.periods.filter((period) => period.id === state.period);
  const max = Math.max(...periods.flatMap((period) => period.hueBins), 0.0001);
  histogramPlane.innerHTML = "";

  periods.forEach((period, rowIndex) => {
    period.hueBins.forEach((value, i) => {
      const bar = document.createElement("div");
      const height = 16 + (value / max) * 210;
      const hue = i * 10 + 5;
      bar.className = "hist-bar";
      bar.dataset.tooltip = `${period.label}<br>${hue}° 色相 · ${(value * 100).toFixed(1)}%`;
      bar.style.left = "50%";
      bar.style.top = "50%";
      bar.style.height = `${height}px`;
      bar.style.setProperty("--x", `${(i - 18) * 24}px`);
      bar.style.setProperty("--y", `${(rowIndex - periods.length / 2) * 62 + Math.sin(i / 3) * 9}px`);
      bar.style.setProperty("--z", `${rowIndex * 18}px`);
      bar.style.setProperty("--bar-color", hsl(hue, 64, 60, 0.92));
      bar.addEventListener("mouseenter", showTooltip);
      bar.addEventListener("mouseleave", hideTooltip);
      histogramPlane.append(bar);
    });

    const label = document.createElement("span");
    label.className = "hist-label";
    label.textContent = period.label;
    label.style.left = "50%";
    label.style.top = "50%";
    label.style.setProperty("--x", `${-486}px`);
    label.style.setProperty("--y", `${(rowIndex - periods.length / 2) * 62}px`);
    histogramPlane.append(label);
  });
}

function bindHistogramDrag() {
  let dragging = false;
  let start = { x: 0, y: 0, rx: 61, rz: -34 };
  histogramScene.addEventListener("pointerdown", (event) => {
    dragging = true;
    histogramScene.setPointerCapture(event.pointerId);
    const styles = getComputedStyle(histogramPlane);
    start = {
      x: event.clientX,
      y: event.clientY,
      rx: parseFloat(styles.getPropertyValue("--rx")) || 61,
      rz: parseFloat(styles.getPropertyValue("--rz")) || -34,
    };
  });
  histogramScene.addEventListener("pointermove", (event) => {
    if (!dragging) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    const rx = clamp(start.rx - dy * 0.12, 42, 72);
    const rz = clamp(start.rz + dx * 0.12, -58, -14);
    histogramPlane.style.setProperty("--rx", `${rx}deg`);
    histogramPlane.style.setProperty("--rz", `${rz}deg`);
  });
  histogramScene.addEventListener("pointerup", () => {
    dragging = false;
  });
}

function renderGallery() {
  const galleryWorks = representativeGalleryWorks(state.filtered, 72);
  galleryGrid.innerHTML = galleryWorks
    .map(
      (work) => `
        <article class="work-card" data-id="${work.id}" data-tooltip="${escapeAttr(tooltipFor(work))}">
          <img src="${work.thumbUrl}" alt="${escapeAttr(work.title)}" loading="lazy" />
          <div class="mini-palette">${work.palette
            .slice(0, 6)
            .map((color) => `<span style="background:${color.hex}"></span>`)
            .join("")}</div>
          <div class="work-card-copy">
            <h3>${escapeHtml(work.title)}</h3>
            <p>${work.year || "未知年份"} · ${work.theme} · ${work.series}</p>
          </div>
        </article>`
    )
    .join("");

  $$(".work-card").forEach((card) => {
    card.addEventListener("mouseenter", showTooltip);
    card.addEventListener("mouseleave", hideTooltip);
    card.addEventListener("click", () => openDetail(card.dataset.id));
  });
}

function renderAnalyses() {
  renderDnaAnalysis();
  renderDensityAnalysis();
  renderTideAnalysis();
  renderHarmonyAnalysis();
  renderImageryAnalysis();
  renderFogAnalysis();
  renderPeriodAnalysis();
  renderHistogramAnalysis();
  renderGalleryAnalysis();
}

function renderDnaAnalysis() {
  if (!state.albumOpen) {
    if (analysisPanels.dna) analysisPanels.dna.innerHTML = "";
    return;
  }
  const chapter = state.albumChapters[state.albumPage];
  if (!chapter?.works?.length) return;
  const summary = summarizeWorks(chapter.works);
  makeAnalysisPanel(analysisPanels.dna, "阅读线索", `这一章的色彩重心：${chapter.title}`, [
    `这一组收拢了 ${formatCount(chapter.count)} 件典型样本，时间从 ${chapter.yearText} 铺开。`,
    `主导主题为${summary.theme.label}，综合色带的平均冷色占比为 ${formatPercent(summary.cool)}，平均暖色占比为 ${formatPercent(summary.warm)}。`,
    `主要色相峰值位于${peakListText(summary.peaks, 2)}，这些颜色构成这一章最密的光。`,
  ]);
}

function renderDensityAnalysis() {
  const summary = summarizeWorks(state.filtered);
  makeAnalysisPanel(analysisPanels.density, "观察线索", "色相与饱和度交出的颜色地形", [
    `这一组 ${formatCount(summary.count)} 件作品的密度峰值集中在${peakListText(summary.peaks, 3)}，那里聚集着最多像素样本。`,
    `平均饱和度为 ${formatPercent(summary.avgSaturation)}，低饱和颜色占 ${formatPercent(summary.lowSat)}，整体色彩分布偏向中低饱和区间。`,
    `主题重心落在${summary.theme.label}（${formatPercent(summary.theme.count / summary.count)}），它把这片颜色地形推向最显眼的位置。`,
  ]);
}

function renderTideAnalysis() {
  const bins = buildYearBins(state.filtered, 34).filter((bin) => bin.count > 0);
  if (!bins.length) return;
  const summary = summarizeWorks(state.filtered);
  const warmPeak = maxBy(bins, (bin) => bin.warm);
  const coolPeak = maxBy(bins, (bin) => bin.cool);
  const densePeak = maxBy(bins, (bin) => bin.count);
  const balance = summary.cool >= summary.warm ? `冷色更占上风（${formatPercent(summary.cool)}）` : `暖色更占上风（${formatPercent(summary.warm)}）`;
  makeAnalysisPanel(analysisPanels.tide, "时间线索", "冷暖占比的时间潮汐", [
    `暖色占比最高的年份区间为 ${yearBinLabel(warmPeak)}，平均暖色比例约 ${formatPercent(warmPeak.warm)}；冷色占比最高的年份区间为 ${yearBinLabel(coolPeak)}，平均冷色比例约 ${formatPercent(coolPeak.cool)}。`,
    `这一组作品里${balance}，冷暖关系也顺着时间显出整体倾向。`,
    `样本量最高的年份区间为 ${yearBinLabel(densePeak)}，包含 ${formatCount(densePeak.count)} 件作品，这段时间在整体趋势中声音最响。`,
  ]);
}

function renderHarmonyAnalysis() {
  const stats = computeHarmonyStats(state.filtered);
  if (!stats.links.length) return;
  const topFamily = maxBy(stats.families, (family) => family.total);
  const topLinks = stats.links.slice(0, 3).map((link) => `${stats.families[link.i].label} × ${stats.families[link.j].label}`).join("、");
  const complement = stats.complementLink || stats.links[0];
  makeAnalysisPanel(analysisPanels.harmony, "关系线索", "色彩族群的共现关系", [
    `权重最高的色彩族群是${topFamily.label}，它在这批作品里最常占据画面。`,
    `最紧密的组合为${topLinks}，这些颜色常被莫奈放进同一幅画。`,
    `互补关系最强的组合为${stats.families[complement.i].label} × ${stats.families[complement.j].label}，冷暖和远距离色相在这里形成更清晰的对照。`,
  ]);
}

function renderImageryMap() {
  if (!imageryMap || !state.filtered.length) return;
  const rows = computeColorImageryRows(state.filtered);
  const maxTotal = Math.max(0.0001, ...rows.map((row) => row.total));

  imageryMap.innerHTML = rows
    .map((row) => {
      const totalRatio = clamp(row.total / maxTotal, 0.08, 1);
      const totalStop = `${(24 + totalRatio * 12).toFixed(1)}%`;
      return `
        <article class="imagery-row" style="--row-color:${row.family.color};--row-total:${totalStop}">
          <div class="imagery-color">
            <span class="imagery-swatch" aria-hidden="true"></span>
            <b>${row.family.label}</b>
            <small>加权样本 ${formatCount(row.sampleCount)}</small>
          </div>
          <div class="imagery-representatives">
            ${row.representatives
              .map(
                ({ work, weight }) => `
                  <button class="imagery-thumb" type="button" data-id="${work.id}" data-tooltip="${escapeAttr(
                    `<b>${work.title}</b><br>${work.year || "未知年份"} · ${work.theme}<br>${row.family.label}权重 ${formatPercent(weight)}`
                  )}">
                    <img src="${work.thumbUrl}" alt="${escapeAttr(work.title)}" loading="lazy" />
                  </button>`
              )
              .join("")}
          </div>
          <div class="imagery-bars">
            ${row.themes
              .map(
                (theme) => `
                  <div class="imagery-bar" style="--value:${(theme.share * 100).toFixed(2)}%">
                    <span>${escapeHtml(theme.label)}</span>
                    <i><em></em></i>
                    <b>${formatPercent(theme.share)}</b>
                  </div>`
              )
              .join("")}
          </div>
        </article>`;
    })
    .join("");

  $$(".imagery-thumb", imageryMap).forEach((button) => {
    button.addEventListener("mouseenter", showTooltip);
    button.addEventListener("focus", showTooltip);
    button.addEventListener("mouseleave", hideTooltip);
    button.addEventListener("click", () => openDetail(button.dataset.id));
  });
}

function computeColorImageryRows(works) {
  return colorFamilies()
    .map((family) => {
      const themeWeights = new Map();
      const candidates = [];
      let total = 0;
      works.forEach((work) => {
        const weight = familyWeight(work, family);
        if (weight < 0.035) return;
        total += weight;
        themeWeights.set(work.theme, (themeWeights.get(work.theme) || 0) + weight);
        candidates.push({ work, weight });
      });
      const themes = [...themeWeights.entries()]
        .map(([label, weight]) => ({ label, weight, share: weight / Math.max(total, 0.0001) }))
        .sort((a, b) => b.weight - a.weight)
        .slice(0, 4);
      const representatives = candidates
        .sort((a, b) => b.weight - a.weight || (a.work.year || 9999) - (b.work.year || 9999))
        .slice(0, 3);
      return { family, themes, representatives, total, sampleCount: candidates.length };
    })
    .filter((row) => row.total > 0 && row.themes.length && row.representatives.length);
}

function renderImageryAnalysis() {
  const rows = computeColorImageryRows(state.filtered);
  if (!rows.length) return;
  const topRow = maxBy(rows, (row) => row.total);
  const strongestThemeRows = rows
    .map((row) => ({ row, theme: row.themes[0] }))
    .sort((a, b) => b.theme.share - a.theme.share)
    .slice(0, 3);
  makeAnalysisPanel(analysisPanels.imagery, "意象线索", "颜色区间与题材意象的对应关系", [
    `在这一组作品里，加权总量最高的颜色区间为${topRow.family.label}，它主要落向${topRow.themes
      .slice(0, 3)
      .map((theme) => `${theme.label}（${formatPercent(theme.share)}）`)
      .join("、")}。`,
    `最集中的颜色-题材关系为${strongestThemeRows
      .map(({ row, theme }) => `${row.family.label} → ${theme.label}（${formatPercent(theme.share)}）`)
      .join("、")}。`,
    `旁边的代表作品把统计重新带回画面：颜色怎样落到题材，一眼就能看见。`,
  ]);
}

function renderFogAnalysis() {
  const works = state.filtered;
  const summary = summarizeWorks(works);
  const mistWorks = works.filter((work) => (work.metrics.avgValue || 0) >= 0.58 && (work.metrics.avgSaturation || 0) <= 0.31);
  const saturatedWorks = works.filter((work) => (work.metrics.avgSaturation || 0) >= 0.36);
  const darkWorks = works.filter((work) => (work.metrics.avgValue || 0) <= 0.48);
  const mistSample = maxBy(works, (work) => (work.metrics.lowSat || 0) + (work.metrics.avgValue || 0) - (work.metrics.avgSaturation || 0));
  makeAnalysisPanel(analysisPanels.fog, "光度线索", "平均明度与平均饱和度分布", [
    `这一组作品平均明度为 ${formatPercent(summary.avgValue)}，平均饱和度为 ${formatPercent(summary.avgSaturation)}，整体停在中高明度、中低饱和区间。`,
    `高明度低饱和作品约占 ${formatPercent(mistWorks.length / summary.count)}，高饱和作品约占 ${formatPercent(saturatedWorks.length / summary.count)}，低明度作品约占 ${formatPercent(darkWorks.length / summary.count)}。`,
    `高明度低饱和特征最突出的代表样本为《${mistSample.title}》，它最接近这片雾感区域的气质。`,
  ]);
}

function renderPeriodAnalysis() {
  const signatures = state.data.summary.periods.map((period) => periodSignature(period));
  const warmPeak = maxBy(signatures, (signature) => signature.metrics.warm);
  const coolPeak = maxBy(signatures, (signature) => signature.metrics.cool);
  const satPeak = maxBy(signatures, (signature) => signature.metrics.avgSaturation);
  const valuePeak = maxBy(signatures, (signature) => signature.metrics.avgValue);
  const bluePeak = maxBy(signatures, (signature) => signature.metrics.blueViolet);
  const active = state.period === "all" ? null : signatures.find((signature) => signature.period.id === state.period);
  const activeLine = active
    ? `被高亮的${active.period.label}里，冷色 ${formatPercent(active.metrics.cool)}、暖色 ${formatPercent(active.metrics.warm)}，主导题材是${active.dominantTheme}。`
    : `四个时期合看，颜色重心从早期的暖色结构，逐步转向系列画和晚期水面中的冷色与蓝紫。`;
  makeAnalysisPanel(analysisPanels.period, "时期线索", "时期差异的指标比较", [
    `${warmPeak.period.label}的暖色最高（${formatPercent(warmPeak.metrics.warm)}），${coolPeak.period.label}的冷色最高（${formatPercent(coolPeak.metrics.cool)}）。`,
    `${satPeak.period.label}的平均饱和度最高（${formatPercent(satPeak.metrics.avgSaturation)}），${valuePeak.period.label}的平均明度最高（${formatPercent(valuePeak.metrics.avgValue)}），${bluePeak.period.label}的蓝紫比例最突出（${formatPercent(bluePeak.metrics.blueViolet)}）。`,
    activeLine,
  ]);
}

function renderHistogramAnalysis() {
  const summary = summarizeWorks(state.filtered);
  const periodText = state.period === "all" ? "全部时期" : periodLabel(state.period);
  const topFamily = summary.familyWeights[0];
  makeAnalysisPanel(analysisPanels.histogram, "空间线索", "色相频率的三维柱状比较", [
    `${periodText}里，相对频率最高的色相区间集中在${peakListText(summary.peaks, 3)}，它们立成最高的一组柱。`,
    `权重最高的色彩族群为${topFamily.label}（约 ${formatPercent(topFamily.weight)}），它在这一组作品中占据最稳定的平均份额。`,
    `低柱保留较少出现的色相；视角转动时，不同年份分组之间的高低差会更清楚。`,
  ]);
}

function renderGalleryAnalysis() {
  const summary = summarizeWorks(state.filtered);
  const galleryWorks = representativeGalleryWorks(state.filtered, 72);
  const warmest = maxBy(galleryWorks, (work) => work.metrics.warm);
  const coolest = maxBy(galleryWorks, (work) => work.metrics.cool);
  makeAnalysisPanel(analysisPanels.gallery, "作品线索", "代表样本与单件作品验证", [
    `作品墙从 ${formatCount(summary.count)} 件作品中挑出 ${formatCount(galleryWorks.length)} 件代表样本，主导主题是${summary.theme.label}，主导系列是${summary.series.label}。`,
    `代表样本中最暖的是《${warmest.title}》（暖色 ${formatPercent(warmest.metrics.warm)}），最冷的是《${coolest.title}》（冷色 ${formatPercent(coolest.metrics.cool)}）。`,
    `打开任意作品，主色卡、冷暖比例和题材会把它在整体色域中的位置讲清楚。`,
  ]);
}

function makeAnalysisPanel(target, kicker, title, lines) {
  if (!target) return;
  target.innerHTML = `
    <div class="analysis-copy">
      <span>${escapeHtml(kicker)}</span>
      <h3>${escapeHtml(title)}</h3>
    </div>
    <ul>
      ${lines.map((line) => `<li>${escapeHtml(line)}</li>`).join("")}
    </ul>`;
}

function summarizeWorks(works) {
  const safeWorks = works.length ? works : state.data.works;
  const familyWeights = aggregateFamilyWeights(safeWorks);
  return {
    count: safeWorks.length,
    yearText: yearRange(safeWorks),
    warm: averageMetric(safeWorks, "warm"),
    cool: averageMetric(safeWorks, "cool"),
    lowSat: averageMetric(safeWorks, "lowSat"),
    avgSaturation: averageMetric(safeWorks, "avgSaturation"),
    avgValue: averageMetric(safeWorks, "avgValue"),
    blueViolet: averageMetric(safeWorks, "blueViolet"),
    green: averageMetric(safeWorks, "green"),
    pinkOrange: averageMetric(safeWorks, "pinkOrange"),
    theme: dominantLabel(safeWorks, "theme"),
    series: dominantLabel(safeWorks, "series"),
    period: dominantPeriodLabel(safeWorks),
    peaks: topHuePeaks(aggregateHueBins(safeWorks), 4),
    familyWeights,
  };
}

function aggregateHueBins(works) {
  const bins = Array(36).fill(0);
  let sources = 0;
  works.forEach((work) => {
    if (Array.isArray(work.hueBins) && work.hueBins.length) {
      work.hueBins.forEach((value, index) => {
        bins[index] += value || 0;
      });
      sources += 1;
      return;
    }
    (work.palette || []).forEach((color) => {
      const index = Math.min(35, Math.floor((color.h || 0) / 10));
      bins[index] += color.weight || 0;
    });
    sources += 1;
  });
  return bins.map((value) => value / Math.max(1, sources));
}

function topHuePeaks(bins, count = 3) {
  const sorted = bins
    .map((value, index) => ({ index, value, hue: index * 10 + 5, label: hueFamilyName(index * 10 + 5) }))
    .sort((a, b) => b.value - a.value);
  const peaks = [];
  sorted.forEach((candidate) => {
    if (peaks.length >= count) return;
    if (peaks.every((peak) => circularIndexDistance(peak.index, candidate.index, bins.length) >= 3)) peaks.push(candidate);
  });
  return peaks;
}

function peakListText(peaks, count = 3) {
  const selected = peaks.slice(0, count);
  if (!selected.length) return "低饱和综合色域";
  return selected.map((peak) => `${peak.label}（${peak.hue}°）`).join("、");
}

function aggregateFamilyWeights(works) {
  return colorFamilies()
    .map((family) => ({
      ...family,
      weight: works.length ? works.reduce((sum, work) => sum + familyWeight(work, family), 0) / works.length : 0,
    }))
    .sort((a, b) => b.weight - a.weight);
}

function computeHarmonyStats(works) {
  const families = colorFamilies().map((family) => ({ ...family, total: 0 }));
  const matrix = families.map(() => Array(families.length).fill(0));
  works.forEach((work) => {
    const weights = families.map((family) => familyWeight(work, family));
    weights.forEach((weight, index) => {
      families[index].total += weight / Math.max(1, works.length);
    });
    for (let i = 0; i < weights.length; i += 1) {
      for (let j = i + 1; j < weights.length; j += 1) {
        if (weights[i] < 0.04 || weights[j] < 0.04) continue;
        matrix[i][j] += Math.sqrt(weights[i] * weights[j]);
      }
    }
  });
  const links = [];
  for (let i = 0; i < families.length; i += 1) {
    for (let j = i + 1; j < families.length; j += 1) {
      if (matrix[i][j] > 0) links.push({ i, j, value: matrix[i][j] });
    }
  }
  links.sort((a, b) => b.value - a.value);
  const complementLink = [...links].sort((a, b) => complementScore(b, families) - complementScore(a, families))[0];
  return { families, links, complementLink };
}

function complementScore(link, families) {
  const distance = circularHueDistance(families[link.i].hue, families[link.j].hue);
  const complementFit = 1 - Math.abs(distance - 180) / 180;
  return link.value * (0.35 + complementFit);
}

function circularHueDistance(a, b) {
  const distance = Math.abs(a - b) % 360;
  return Math.min(distance, 360 - distance);
}

function circularIndexDistance(a, b, length) {
  const distance = Math.abs(a - b);
  return Math.min(distance, length - distance);
}

function locatedWorks(works) {
  return works.filter((work) => Number.isFinite(work.lat) && Number.isFinite(work.lon) && (work.placeNameZh || work.placeName));
}

function themeTone(index) {
  return ["#e66d48", "#dfb65b", "#6f8f73", "#71a8b2", "#796aa5", "#de8282", "#173d6d", "#9aaac2"][index % 8];
}

function aggregatePlaces(works) {
  const map = new Map();
  locatedWorks(works).forEach((work) => {
    const label = work.placeNameZh || work.placeName;
    const item =
      map.get(label) ||
      {
        label,
        name: work.placeName || label,
        country: work.country || "",
        count: 0,
        latSum: 0,
        lonSum: 0,
        themes: new Map(),
        works: [],
      };
    item.count += 1;
    item.latSum += work.lat;
    item.lonSum += work.lon;
    item.themes.set(work.theme, (item.themes.get(work.theme) || 0) + 1);
    item.works.push(work);
    map.set(label, item);
  });

  return [...map.values()]
    .map((place) => {
      const themes = [...place.themes.entries()].sort((a, b) => b[1] - a[1]);
      return {
        ...place,
        lat: place.latSum / place.count,
        lon: place.lonSum / place.count,
        themeText: themes.slice(0, 3).map(([label, count]) => `${label}:${count}`).join("；"),
      };
    })
    .sort((a, b) => b.count - a.count);
}

function renderAtlasBase() {
  if (!atlasBase) return;
  if (window.EUROPE_VIZ_MAP) {
    atlasBase.innerHTML = europeVizMapBaseMarkup("atlas");
    return;
  }
  const gridLons = [-4, 0, 4, 8, 12];
  const gridLats = [44, 48, 52, 56, 60];
  const mainland = [
    [-4.6, 47.4],
    [-3.2, 47.1],
    [-2.0, 47.8],
    [-1.5, 48.8],
    [-0.1, 49.6],
    [1.3, 50.8],
    [3.2, 51.2],
    [4.9, 51.6],
    [6.5, 50.8],
    [7.7, 49.2],
    [8.2, 47.4],
    [7.1, 45.9],
    [7.8, 44.0],
    [6.3, 43.3],
    [3.4, 43.2],
    [1.3, 42.8],
    [-0.7, 43.7],
    [-1.2, 45.0],
    [-2.6, 46.0],
    [-4.6, 47.4],
  ];
  const greatBritain = [
    [-4.6, 50.3],
    [-3.2, 50.4],
    [-2.0, 51.1],
    [-2.7, 52.9],
    [-4.0, 54.6],
    [-3.1, 56.5],
    [-1.1, 57.8],
    [0.7, 57.1],
    [1.5, 55.2],
    [1.0, 52.4],
    [-0.3, 50.8],
    [-1.8, 50.1],
    [-4.6, 50.3],
  ];
  const ireland = [
    [-4.6, 51.7],
    [-3.9, 52.0],
    [-4.1, 54.3],
    [-4.6, 55.0],
    [-4.6, 51.7],
  ];
  const norway = [
    [5.4, 58.1],
    [7.4, 59.4],
    [10.7, 60.2],
    [13.2, 59.2],
    [13.2, 57.8],
    [10.4, 58.6],
    [8.5, 58.2],
    [6.4, 57.4],
    [5.4, 58.1],
  ];
  const northItaly = [
    [6.9, 44.0],
    [8.6, 44.4],
    [10.2, 44.7],
    [12.4, 45.1],
    [13.2, 45.8],
    [13.2, 43.2],
    [10.6, 42.8],
    [8.5, 43.2],
    [6.9, 44.0],
  ];
  const seine = [
    [0.08, 49.49],
    [0.8, 49.45],
    [1.1, 49.44],
    [1.53, 49.08],
    [1.7, 49.07],
    [2.25, 48.95],
    [2.35, 48.86],
  ];
  const thames = [
    [-1.2, 51.55],
    [-0.7, 51.52],
    [-0.12, 51.5],
    [0.35, 51.48],
    [0.85, 51.5],
  ];
  const rhine = [
    [7.6, 47.6],
    [7.9, 48.6],
    [7.8, 49.6],
    [7.4, 50.4],
    [6.8, 51.0],
    [6.2, 51.6],
  ];
  const loire = [
    [-1.55, 47.2],
    [-0.7, 47.25],
    [0.65, 47.4],
    [1.9, 47.6],
    [3.1, 47.3],
  ];
  const po = [
    [7.7, 45.1],
    [8.8, 45.0],
    [10.2, 44.9],
    [11.4, 45.0],
    [12.2, 45.1],
  ];
  const cityLabels = [
    ["London", -0.128, 51.507],
    ["Paris", 2.352, 48.857],
    ["Rouen", 1.099, 49.443],
    ["Le Havre", 0.108, 49.494],
    ["Giverny", 1.533, 49.075],
    ["Amsterdam", 4.904, 52.367],
    ["Venice", 12.315, 45.44],
    ["Antibes", 7.125, 43.58],
  ];
  const contourLines = [
    [[-3.8, 48.7], [-2.6, 49.0], [-1.1, 49.15], [0.2, 49.25], [1.3, 49.12], [2.4, 48.85]],
    [[-1.8, 47.1], [-0.3, 47.45], [1.2, 47.65], [2.9, 47.48], [4.1, 47.15]],
    [[5.2, 46.0], [6.6, 45.6], [8.2, 45.4], [10.4, 45.25], [12.2, 45.2]],
    [[6.1, 50.8], [7.0, 50.2], [7.8, 49.3], [8.6, 48.3], [9.4, 47.4]],
    [[-2.5, 52.0], [-1.3, 51.85], [-0.2, 51.72], [0.8, 51.66]],
  ];

  atlasBase.innerHTML = `
    <g class="atlas-grid">
      ${gridLons
        .map((lon) => {
          const top = projectLonLat(lon, 60.5);
          const bottom = projectLonLat(lon, 42.2);
          return `<path d="M${top.x.toFixed(1)} ${top.y.toFixed(1)} L${bottom.x.toFixed(1)} ${bottom.y.toFixed(1)}"></path>`;
        })
        .join("")}
      ${gridLats
        .map((lat) => {
          const left = projectLonLat(-6.2, lat);
          const right = projectLonLat(14.2, lat);
          return `<path d="M${left.x.toFixed(1)} ${left.y.toFixed(1)} L${right.x.toFixed(1)} ${right.y.toFixed(1)}"></path>`;
        })
        .join("")}
    </g>
    <g class="atlas-contours">
      ${contourLines.map((line) => `<path d="${coordPath(line, false)}"></path>`).join("")}
    </g>
    <path class="atlas-land atlas-mainland" d="${coordPath(mainland)}" />
    <path class="atlas-land atlas-island" d="${coordPath(greatBritain)}" />
    <path class="atlas-land atlas-island atlas-ireland" d="${coordPath(ireland)}" />
    <path class="atlas-land atlas-island atlas-norway" d="${coordPath(norway)}" />
    <path class="atlas-land atlas-island atlas-italy" d="${coordPath(northItaly)}" />
    <path class="atlas-river" d="${coordPath(seine, false)}" />
    <path class="atlas-river minor" d="${coordPath(thames, false)}" />
    <path class="atlas-river minor" d="${coordPath(rhine, false)}" />
    <path class="atlas-river minor" d="${coordPath(loire, false)}" />
    <path class="atlas-river minor" d="${coordPath(po, false)}" />
    <g class="atlas-city-labels">
      ${cityLabels
        .map(([name, lon, lat]) => {
          const point = projectLonLat(lon, lat);
          return `<g transform="translate(${point.x.toFixed(1)},${point.y.toFixed(1)})"><circle r="3.2"></circle><text x="8" y="4">${name}</text></g>`;
        })
        .join("")}
    </g>
    <circle class="atlas-guide-dot" cx="${projectLonLat(2.35, 48.86).x.toFixed(1)}" cy="${projectLonLat(2.35, 48.86).y.toFixed(1)}" r="3.4" />
    <circle class="atlas-guide-dot" cx="${projectLonLat(0.1, 49.49).x.toFixed(1)}" cy="${projectLonLat(0.1, 49.49).y.toFixed(1)}" r="3.4" />
    <text class="atlas-water-label" x="${projectLonLat(-1.9, 50.0).x.toFixed(1)}" y="${projectLonLat(-1.9, 50.0).y.toFixed(1)}">ENGLISH CHANNEL</text>
    <text class="atlas-water-label" x="${projectLonLat(3.9, 55.3).x.toFixed(1)}" y="${projectLonLat(3.9, 55.3).y.toFixed(1)}">NORTH SEA</text>
    <text class="atlas-region-label" x="${projectLonLat(-0.2, 49.2).x.toFixed(1)}" y="${projectLonLat(-0.2, 49.2).y.toFixed(1)}">Normandy coast</text>
    <text class="atlas-region-label" x="${projectLonLat(1.55, 49.32).x.toFixed(1)}" y="${projectLonLat(1.55, 49.32).y.toFixed(1)}">Seine valley</text>
    <text class="atlas-region-label" x="${projectLonLat(2.7, 48.4).x.toFixed(1)}" y="${projectLonLat(2.7, 48.4).y.toFixed(1)}">Paris basin</text>
    <text class="atlas-region-label" x="${projectLonLat(7.6, 43.8).x.toFixed(1)}" y="${projectLonLat(7.6, 43.8).y.toFixed(1)}">Mediterranean</text>
    <text class="atlas-map-label" x="${projectLonLat(2.0, 46.6).x.toFixed(1)}" y="${projectLonLat(2.0, 46.6).y.toFixed(1)}">FRANCE</text>
    <text class="atlas-map-label" x="${projectLonLat(-1.1, 53.4).x.toFixed(1)}" y="${projectLonLat(-1.1, 53.4).y.toFixed(1)}">UK</text>
    <text class="atlas-map-label" x="${projectLonLat(4.9, 52.4).x.toFixed(1)}" y="${projectLonLat(4.9, 52.4).y.toFixed(1)}">NL</text>
    <text class="atlas-map-label" x="${projectLonLat(10.8, 44.5).x.toFixed(1)}" y="${projectLonLat(10.8, 44.5).y.toFixed(1)}">ITALY</text>`;
}

function introMapBaseMarkup() {
  const mainland = [
    [-4.6, 47.4],
    [-3.2, 47.1],
    [-2.0, 47.8],
    [-1.5, 48.8],
    [-0.1, 49.6],
    [1.3, 50.8],
    [3.2, 51.2],
    [4.9, 51.6],
    [6.5, 50.8],
    [7.7, 49.2],
    [8.2, 47.4],
    [7.1, 45.9],
    [7.8, 44.0],
    [6.3, 43.3],
    [3.4, 43.2],
    [1.3, 42.8],
    [-0.7, 43.7],
    [-1.2, 45.0],
    [-2.6, 46.0],
    [-4.6, 47.4],
  ];
  const greatBritain = [
    [-4.6, 50.3],
    [-3.2, 50.4],
    [-2.0, 51.1],
    [-2.7, 52.9],
    [-4.0, 54.6],
    [-3.1, 56.5],
    [-1.1, 57.8],
    [0.7, 57.1],
    [1.5, 55.2],
    [1.0, 52.4],
    [-0.3, 50.8],
    [-1.8, 50.1],
    [-4.6, 50.3],
  ];
  const northItaly = [
    [6.9, 44.0],
    [8.6, 44.4],
    [10.2, 44.7],
    [12.4, 45.1],
    [13.2, 45.8],
    [13.2, 43.2],
    [10.6, 42.8],
    [8.5, 43.2],
    [6.9, 44.0],
  ];
  const seine = [
    [0.08, 49.49],
    [0.8, 49.45],
    [1.1, 49.44],
    [1.53, 49.08],
    [1.7, 49.07],
    [2.25, 48.95],
    [2.35, 48.86],
  ];
  return `
    <g class="intro-map-base">
      <path class="atlas-land atlas-mainland" d="${coordPath(mainland)}" />
      <path class="atlas-land atlas-island" d="${coordPath(greatBritain)}" />
      <path class="atlas-land atlas-island atlas-italy" d="${coordPath(northItaly)}" />
      <path class="atlas-river" d="${coordPath(seine, false)}" />
      <text class="atlas-water-label" x="${projectLonLat(-2.15, 50.05).x.toFixed(1)}" y="${projectLonLat(-2.15, 50.05).y.toFixed(1)}">English Channel</text>
      <text class="atlas-region-label" x="${projectLonLat(1.6, 49.34).x.toFixed(1)}" y="${projectLonLat(1.6, 49.34).y.toFixed(1)}">Seine valley</text>
      <text class="atlas-region-label" x="${projectLonLat(-0.55, 49.05).x.toFixed(1)}" y="${projectLonLat(-0.55, 49.05).y.toFixed(1)}">Normandy</text>
      <text class="atlas-region-label" x="${projectLonLat(2.6, 48.35).x.toFixed(1)}" y="${projectLonLat(2.6, 48.35).y.toFixed(1)}">Paris</text>
    </g>`;
}

function europeVizMapBaseMarkup(scope = "atlas") {
  const data = window.EUROPE_VIZ_MAP;
  if (!data) return introMapBaseMarkup();
  const gridLons = [-4, 0, 4, 8, 12];
  const gridLats = [44, 48, 52, 56, 60];
  const countryLabels = [
    ["FRANCE", 2.4, 46.7],
    ["UNITED KINGDOM", -2.1, 53.1],
    ["NETHERLANDS", 5.2, 52.3],
    ["BELGIUM", 4.2, 50.7],
    ["GERMANY", 9.0, 51.0],
    ["ITALY", 10.5, 44.4],
    ["SWITZERLAND", 8.1, 46.7],
  ];
  const regionLabels = [
    ["Normandy coast", -0.45, 49.5],
    ["Seine valley", 1.45, 49.2],
    ["Paris basin", 2.6, 48.25],
    ["North Sea", 3.6, 55.4],
    ["English Channel", -1.9, 50.1],
    ["Mediterranean", 8.4, 43.55],
  ];

  return `
    <g class="atlas-grid">
      ${gridLons
        .map((lon) => {
          const top = projectLonLat(lon, 60.5);
          const bottom = projectLonLat(lon, 42.2);
          return `<path d="M${top.x.toFixed(1)} ${top.y.toFixed(1)} L${bottom.x.toFixed(1)} ${bottom.y.toFixed(1)}"></path>`;
        })
        .join("")}
      ${gridLats
        .map((lat) => {
          const left = projectLonLat(-6.2, lat);
          const right = projectLonLat(14.2, lat);
          return `<path d="M${left.x.toFixed(1)} ${left.y.toFixed(1)} L${right.x.toFixed(1)} ${right.y.toFixed(1)}"></path>`;
        })
        .join("")}
    </g>
    <g class="viz-countries">
      ${data.countries
        .map((feature, index) => `<path class="viz-country tone-${index % 6}" d="${geoPath(feature.geometry)}"><title>${escapeHtml(feature.properties.name)}</title></path>`)
        .join("")}
    </g>
    <g class="viz-lakes">
      ${data.lakes.map((feature) => `<path d="${geoPath(feature.geometry)}"><title>${escapeHtml(feature.properties.name || "Lake")}</title></path>`).join("")}
    </g>
    <g class="viz-rivers">
      ${data.rivers.map((feature) => `<path d="${geoPath(feature.geometry)}"><title>${escapeHtml(feature.properties.name || "River")}</title></path>`).join("")}
    </g>
    <g class="atlas-city-labels">
      ${data.cities
        .map((city) => {
          const point = projectLonLat(city.lon, city.lat);
          const important = ["Paris", "London", "Rouen", "Le Havre", "Amsterdam", "Venice", "Antibes"].includes(city.name);
          return `<g class="${important ? "major" : ""}" transform="translate(${point.x.toFixed(1)},${point.y.toFixed(1)})"><circle r="${important ? 3.6 : 2.3}"></circle><text x="8" y="4">${escapeHtml(city.name)}</text></g>`;
        })
        .join("")}
    </g>
    <g class="atlas-map-labels">
      ${countryLabels
        .map(([label, lon, lat]) => {
          const point = projectLonLat(lon, lat);
          return `<text class="atlas-map-label" x="${point.x.toFixed(1)}" y="${point.y.toFixed(1)}">${label}</text>`;
        })
        .join("")}
      ${regionLabels
        .map(([label, lon, lat]) => {
          const point = projectLonLat(lon, lat);
          const cls = label.includes("Sea") || label.includes("Channel") || label.includes("Mediterranean") ? "atlas-water-label" : "atlas-region-label";
          return `<text class="${cls}" x="${point.x.toFixed(1)}" y="${point.y.toFixed(1)}">${label}</text>`;
        })
        .join("")}
    </g>
    <circle class="atlas-guide-dot" cx="${projectLonLat(2.35, 48.86).x.toFixed(1)}" cy="${projectLonLat(2.35, 48.86).y.toFixed(1)}" r="3.4" />
    <circle class="atlas-guide-dot" cx="${projectLonLat(0.1, 49.49).x.toFixed(1)}" cy="${projectLonLat(0.1, 49.49).y.toFixed(1)}" r="3.4" />`;
}

function geoPath(geometry) {
  if (!geometry) return "";
  const { type, coordinates } = geometry;
  if (type === "LineString") return linePath(coordinates);
  if (type === "MultiLineString") return coordinates.map((line) => linePath(line)).join(" ");
  if (type === "Polygon") return polygonPath(coordinates);
  if (type === "MultiPolygon") return coordinates.map((polygon) => polygonPath(polygon)).join(" ");
  return "";
}

function linePath(points) {
  return points
    .map(([lon, lat], index) => {
      const point = projectLonLat(lon, lat);
      return `${index ? "L" : "M"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
    })
    .join(" ");
}

function polygonPath(rings) {
  return rings
    .map((ring) => {
      const d = linePath(ring);
      return d ? `${d} Z` : "";
    })
    .join(" ");
}

function projectPlace(place) {
  return projectLonLat(place.lon, place.lat);
}

function projectLonLat(lon, lat) {
  const bounds = { lonMin: -6.2, lonMax: 14.2, latMin: 42.2, latMax: 60.5 };
  return {
    x: 92 + ((lon - bounds.lonMin) / (bounds.lonMax - bounds.lonMin)) * 1016,
    y: 676 - ((lat - bounds.latMin) / (bounds.latMax - bounds.latMin)) * 560,
  };
}

function coordPath(points, close = true) {
  const d = points
    .map(([lon, lat], index) => {
      const point = projectLonLat(lon, lat);
      return `${index ? "L" : "M"}${point.x.toFixed(1)} ${point.y.toFixed(1)}`;
    })
    .join(" ");
  return close ? `${d} Z` : d;
}

function atlasArc(a, b) {
  if (!a || !b) return "";
  const start = projectPlace(a);
  const end = projectPlace(b);
  const mx = (start.x + end.x) / 2;
  const my = Math.min(start.y, end.y) - 66;
  return `<path class="atlas-route secondary" d="M${start.x.toFixed(1)} ${start.y.toFixed(1)} Q${mx.toFixed(1)} ${my.toFixed(1)} ${end.x.toFixed(1)} ${end.y.toFixed(1)}" />`;
}

function atlasRouteNotes() {
  return `
    <g class="atlas-route-notes">
      <text x="${projectLonLat(0.9, 49.75).x.toFixed(1)}" y="${projectLonLat(0.9, 49.75).y.toFixed(1)}">塞纳河居住带</text>
      <text x="${projectLonLat(-1.25, 50.25).x.toFixed(1)}" y="${projectLonLat(-1.25, 50.25).y.toFixed(1)}">诺曼底海岸</text>
      <text x="${projectLonLat(1.0, 51.45).x.toFixed(1)}" y="${projectLonLat(1.0, 51.45).y.toFixed(1)}">伦敦雾系列</text>
      <text x="${projectLonLat(9.1, 45.2).x.toFixed(1)}" y="${projectLonLat(9.1, 45.2).y.toFixed(1)}">意大利水面旅行</text>
    </g>`;
}

function atlasPlaceLabelOffset(label) {
  const offsets = {
    吉维尼: { x: 76, y: -58, anchor: "start" },
    阿让特伊: { x: 72, y: 58, anchor: "start" },
    韦特伊: { x: -76, y: -52, anchor: "end" },
    鲁昂: { x: -92, y: 42, anchor: "end" },
    伦敦: { x: 28, y: -22, anchor: "start" },
    勒阿弗尔: { x: -92, y: -42, anchor: "end" },
    圣阿德雷斯: { x: -86, y: 66, anchor: "end" },
    普尔维尔: { x: -72, y: -66, anchor: "end" },
    埃特勒塔: { x: -76, y: 78, anchor: "end" },
    瓦朗日维尔: { x: 58, y: -74, anchor: "start" },
    迪耶普: { x: 58, y: -38, anchor: "start" },
    翁弗勒尔: { x: -78, y: 88, anchor: "end" },
    巴黎: { x: 88, y: 8, anchor: "start" },
    赞丹: { x: 22, y: -18, anchor: "start" },
    阿姆斯特丹: { x: 22, y: 30, anchor: "start" },
    威尼斯: { x: -24, y: -18, anchor: "end" },
    博尔迪盖拉: { x: 22, y: 30, anchor: "start" },
    昂蒂布: { x: 22, y: -18, anchor: "start" },
    贝勒岛: { x: 22, y: 28, anchor: "start" },
    桑维卡: { x: 24, y: -18, anchor: "start" },
  };
  return offsets[label] || { x: 18, y: -14, anchor: "start" };
}

function introPlaceLabelOffset(label) {
  const offsets = {
    巴黎: { x: 88, y: 36, anchor: "start" },
    勒阿弗尔: { x: -26, y: -36, anchor: "end" },
    圣阿德雷斯: { x: -72, y: 34, anchor: "end" },
    阿让特伊: { x: 64, y: -16, anchor: "start" },
    韦特伊: { x: -82, y: -24, anchor: "end" },
    吉维尼: { x: 70, y: 56, anchor: "start" },
    鲁昂: { x: -84, y: 58, anchor: "end" },
    伦敦: { x: 24, y: -16, anchor: "start" },
    威尼斯: { x: -24, y: -18, anchor: "end" },
  };
  return offsets[label] || { x: 18, y: -14, anchor: "start" };
}

function dominantPlaceTheme(place) {
  return [...place.themes.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "主题";
}

function placeYearRange(works) {
  const years = works.map((work) => work.year).filter(Boolean);
  if (!years.length) return "未知年份";
  const start = Math.min(...years);
  const end = Math.max(...years);
  return start === end ? `${start}` : `${start}-${end}`;
}

function placeConfidenceSummary(works) {
  const total = Math.max(1, works.length);
  const high = works.filter((work) => work.locationConfidence === "high").length;
  if (high === total) return "全部高";
  return `高 ${formatPercent(high / total)}`;
}

function placeStoryNote(label) {
  const notes = {
    吉维尼: "长期定点观察",
    阿让特伊: "塞纳河现代郊区",
    韦特伊: "村镇与季节变化",
    伦敦: "雾中城市轮廓",
    普尔维尔: "诺曼底海岸",
    鲁昂: "大教堂光照系列",
    埃特勒塔: "峭壁与海面",
    威尼斯: "建筑倒影与暮色",
    昂蒂布: "南法强光",
    瓦朗日维尔: "海岸悬崖",
    赞丹: "荷兰旅行",
    博尔迪盖拉: "地中海花木",
    翁弗勒尔: "港口与海雾",
    巴黎: "现代城市与铁路",
    贝勒岛: "海岸风暴",
    迪耶普: "海滨与港口",
    圣阿德雷斯: "早期海岸视线",
    费康: "诺曼底港湾",
  };
  return notes[label] || "作品地点聚类";
}

function aggregatePlaceThemeRelations(works) {
  const map = new Map();
  locatedWorks(works).forEach((work) => {
    if (!work.theme) return;
    const place = work.placeNameZh || work.placeName;
    const key = `${place}__${work.theme}`;
    const item = map.get(key) || { place, theme: work.theme, count: 0 };
    item.count += 1;
    map.set(key, item);
  });
  return [...map.values()].sort((a, b) => b.count - a.count);
}

function sumByKey(items, key) {
  const map = new Map();
  items.forEach((item) => {
    map.set(item[key], (map.get(item[key]) || 0) + item.count);
  });
  return map;
}

function spacedPositions(items, top, bottom) {
  if (items.length === 1) return new Map([[items[0], (top + bottom) / 2]]);
  return new Map(items.map((item, index) => [item, top + (index / Math.max(1, items.length - 1)) * (bottom - top)]));
}

function threadNode(label, x, y, cls, total, anchor) {
  const radius = 7 + Math.sqrt(total) * 0.75;
  const textX = anchor === "start" ? 16 : -16;
  return `
    <g class="thread-node ${cls}" transform="translate(${x},${y})" data-label="${escapeAttr(label)}">
      <circle r="${radius.toFixed(1)}"></circle>
      <text class="thread-label" x="${textX}" y="5" text-anchor="${anchor}">${escapeHtml(label)}</text>
    </g>`;
}

function yearBinLabel(bin) {
  return bin.start === bin.end ? `${bin.start}` : `${bin.start}-${bin.end}`;
}

function maxBy(items, accessor) {
  return items.reduce((best, item) => (accessor(item) > accessor(best) ? item : best), items[0]);
}

function representativeGalleryWorks(works, limit) {
  if (works.length <= limit) return works;
  return pickEvenly(works, limit);
}

function openDetail(id) {
  const work = state.data.works.find((item) => item.id === id);
  if (!work) return;
  $("#detailImage").src = work.imageUrl;
  $("#detailImage").alt = work.title;
  $("#detailMeta").textContent = `${work.year || "未知年份"} · ${work.periodLabel || periodLabel(work.period)} · ${work.theme} · ${work.series}`;
  $("#detailTitle").textContent = work.title;
  $("#detailPalette").innerHTML = work.palette.map((color) => `<span title="${color.hex}" style="background:${color.hex}"></span>`).join("");
  $("#metricList").innerHTML = [
    ["冷色", formatPercent(work.metrics.cool)],
    ["暖色", formatPercent(work.metrics.warm)],
    ["平均饱和度", formatPercent(work.metrics.avgSaturation)],
    ["蓝紫占比", formatPercent(work.metrics.blueViolet)],
    ["粉橙占比", formatPercent(work.metrics.pinkOrange)],
    ["绿色占比", formatPercent(work.metrics.green)],
  ]
    .map(([label, value]) => `<div><dt>${label}</dt><dd>${value}</dd></div>`)
    .join("");
  $("#detailSource").href = work.sourceUrl;
  detailPanel.classList.add("open");
  detailPanel.setAttribute("aria-hidden", "false");
}

function closeDetail() {
  detailPanel.classList.remove("open");
  detailPanel.setAttribute("aria-hidden", "true");
}

function periodLabel(id) {
  return state.data.summary.periods.find((period) => period.id === id)?.label || "未分期";
}

function tooltipFor(work) {
  return `<b>${escapeHtml(work.title)}</b><br>${work.year || "未知年份"} · ${work.theme}<br>${escapeHtml(work.series)}<br>冷色 ${formatPercent(work.metrics.cool)} / 暖色 ${formatPercent(work.metrics.warm)}<br>主色 ${work.dominant.hex}`;
}

function bindCanvasTooltip(canvas, resolver) {
  if (!canvas) return;
  canvas.addEventListener("mousemove", (event) => {
    const html = resolver(event);
    if (!html) {
      hideTooltip();
      return;
    }
    tooltip.innerHTML = html;
    tooltip.classList.add("show");
    moveTooltip(event);
  });
  canvas.addEventListener("mouseleave", hideTooltip);
}

function getTideTooltip(event) {
  if (!state.tidePoints.length) return "";
  const rect = tideCanvas.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const nearest = state.tidePoints.reduce((best, point) => (Math.abs(point.x - x) < Math.abs(best.x - x) ? point : best), state.tidePoints[0]);
  if (Math.abs(nearest.x - x) > Math.max(26, rect.width / Math.max(1, state.tidePoints.length))) return "";
  const years = nearest.start === nearest.end ? nearest.start : `${nearest.start}-${nearest.end}`;
  return `<b>${years}</b><br>${formatCount(nearest.count)} 件作品<br>暖色 ${formatPercent(nearest.warm)} / 冷色 ${formatPercent(nearest.cool)}`;
}

function getFogTooltip(event) {
  if (!state.fogPoints.length) return "";
  const rect = fogCanvas.getBoundingClientRect();
  const scaleX = fogCanvas.width / (window.devicePixelRatio || 1) / rect.width;
  const scaleY = fogCanvas.height / (window.devicePixelRatio || 1) / rect.height;
  const x = (event.clientX - rect.left) * scaleX;
  const y = (event.clientY - rect.top) * scaleY;
  let best = null;
  let bestDistance = Infinity;
  state.fogPoints.forEach((point) => {
    const distance = Math.hypot(point.x - x, point.y - y);
    if (distance < bestDistance) {
      best = point;
      bestDistance = distance;
    }
  });
  if (!best || bestDistance > 18) return "";
  const { work } = best;
  return `<b>${escapeHtml(work.title)}</b><br>${work.year || "未知年份"} · ${escapeHtml(work.theme)}<br>明度 ${formatPercent(work.metrics.avgValue)} / 饱和度 ${formatPercent(work.metrics.avgSaturation)}`;
}

function showTooltip(event) {
  const text = event.currentTarget.dataset.tooltip;
  if (!text) return;
  tooltip.innerHTML = text;
  tooltip.classList.add("show");
  moveTooltip(event);
}

function moveTooltip(event) {
  if (!tooltip.classList.contains("show")) return;
  const padding = 18;
  const rect = tooltip.getBoundingClientRect();
  const rail = controlRailBounds();
  const eventX = Number.isFinite(event?.clientX) ? event.clientX : window.innerWidth / 2;
  const eventY = Number.isFinite(event?.clientY) ? event.clientY : window.innerHeight / 2;
  let x = eventX + 18;
  let y = eventY + 18;
  if (x + rect.width > window.innerWidth - padding) x = eventX - rect.width - 18;
  if (y + rect.height > window.innerHeight - padding) y = eventY - rect.height - 18;
  if (rail && x < rail.right + padding && y < rail.bottom + padding && y + rect.height > rail.top - padding) {
    x = rail.right + padding;
  }
  tooltip.style.transform = `translate(${Math.max(padding, x)}px, ${Math.max(padding, y)}px)`;
}

function controlRailBounds() {
  const rail = document.querySelector(".control-rail");
  if (!rail || getComputedStyle(rail).position !== "fixed") return null;
  return rail.getBoundingClientRect();
}

function hideTooltip() {
  tooltip.classList.remove("show");
  tooltip.style.transform = "translate(-999px, -999px)";
}

function observeSections() {
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) entry.target.classList.add("in-view");
      });
    },
    { threshold: 0.12 }
  );
  $$(".story-section").forEach((section) => observer.observe(section));
}

function pickEvenly(items, count) {
  if (items.length <= count) return items;
  return Array.from({ length: count }, (_, i) => items[Math.round((i / (count - 1)) * (items.length - 1))]);
}

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function escapeAttr(value) {
  return escapeHtml(value).replaceAll("\n", " ");
}
