# 个人GIS作品集 (P1) — WebGIS二维开发

## 📋 项目概述

**实验项目**：《GIS工程与开发》课程上机实验三 — WebGIS二维开发与个人GIS作品集（P1）

**技术栈**：Leaflet 1.9.4 + MapLibre GL JS 4.7.1

**底图源**：高德标准 / 高德卫星 / OpenStreetMap（三底图共用，Leaflet + MapLibre 均可切换）

**数据区域**：重庆市（10 个行政区 + 30 个 POI + 16 栋建筑），行政区边界数据来源重庆市级 GeoJSON，真实 MultiPolygon 精度

**在线访问**：部署至 GitHub Pages 后获取链接（见[部署说明](#部署上线)）

---

## 📁 项目结构

```
gis-portfolio-p1/
│
├── index.html                                # SPA 主入口，7 功能 section + 首页总览
│                                             # 实验要求(4): 统一界面风格与交互体验
│
├── css/
│   └── style.css                             # 全局样式：CSS 变量 / 侧边栏 / 工具栏 / 图例 / 响应式
│                                             # 实验要求(4): 统一界面风格
│
├── js/
│   ├── config.js                             # 【全局配置】 所有模块共享
│   │   ├── BASEMAP_CONFIG                    #   底图 URL（高德标准/高德卫星/OSM）
│   │   │   #  Leaflet 用 subdomains 轮询；MapLibre 固定 webrd01/webst01
│   │   ├── DEFAULT_VIEW                      #   默认视图（重庆市中心 zoom=12）
│   │   ├── BOOKMARKS                         #   8 个地图书签
│   │   ├── COLOR_SCHEMES                     #   【配色说明】顺序/定性色带及选择依据
│   │   ├── CHOROPLETH_CONFIG                 #   分级设色断点（GDP/人口/城镇化率）
│   │   ├── PROPORTIONAL_SYMBOL_CONFIG        #   比例符号半径范围
│   │   ├── POI_ICONS                         #   7 种 POI 分类 emoji + 颜色
│   │   ├── ML_COMPOSITE_STYLE                #   MapLibre 复合 Style（3 源 3 层，visibility 切换）
│   │   └── MAPLIBRE_CONFIG                   #   MapLibre 视角默认值
│   │
│   ├── leaflet-basemaps.js                   # 【实验要求(1)-15分】 Leaflet 底图与图层控制
│   │   ├── initLeafletMap()                  #   初始化 map → 3 个独立 pane 创建
│   │   ├── toggleBasemapPane()               #   pane 级 CSS 显隐切换（瓦片缓存保留，毫秒级）
│   │   ├── switchBasemap()                   #   工具栏按钮入口
│   │   ├── syncToolbarBasemapButtons()       #   工具栏 active 同步
│   │   ├── addCoordDisplay()                 #   鼠标经纬度实时显示
│   │   └── addOverlayLayer()                 #   叠加图层（书签等）
│   │
│   ├── leaflet-markers.js                    # 【实验要求(1)-15分】 POI 标注
│   │   ├── loadPOIMarkers()                  #   加载 30 个 POI，每个绑定 Popup + Tooltip
│   │   ├── L.divIcon()                       #   7 类自定义 emoji 图标
│   │   ├── filterPOIByCategory()             #   按分类过滤
│   │   └── flyToPOI()                        #   飞入指定 POI
│   │
│   ├── leaflet-bookmarks-measure.js          # 【实验要求(1)-15分】 书签定位 & 距离测量
│   │   ├── createBookmarkControl()           #   书签下拉（Leaflet Control）
│   │   ├── initMeasureTool() / toggleMeasure()
│   │   ├── onMeasureClick() / onMeasureDblClick() / onMeasureMouseMove()
│   │   └── calculateTotalDistance()          #   基于 LatLng.distanceTo
│   │
│   ├── choropleth.js                         # 【实验要求(2)-30分】 分级设色专题图
│   │   ├── loadChoroplethMap(field)          #   加载 GeoJSON → getColor → style → L.geoJSON
│   │   ├── getColor()                        #   分级着色（顺序色带 Blues/Oranges/Greens）
│   │   ├── onEachFeature()                   #   mouseover 高亮 + mouseout 恢复 + click 缩放
│   │   ├── addChoroplethLegend()             #   图例（L.control）
│   │   ├── filter: population > 0            #   过滤空数据
│   │   ├── updateChoroplethInfo()            #   右侧信息面板更新
│   │   └── 【配色说明】                         #   顺序色带选择依据
│   │
│   ├── proportional-symbols.js               # 【实验要求(2)-30分】 比例符号专题图
│   │   ├── loadProportionalSymbolMap(field)  #   行政区质心 + 符号半径映射
│   │   ├── v2r()                             #   属性值→半径（平方根变换，面积∝值）
│   │   ├── pointToLayer()                    #   L.circleMarker 渲染
│   │   ├── addProportionalLegend()           #   3 级圆形图例
│   │   ├── filter: area_km2 > 10             #   过滤极小区域
│   │   └── updateProportionalInfo()          #   右侧信息面板
│   │
│   ├── maplibre-basemap.js                   # 【实验要求(3)-25分】 MapLibre 底图 + 矢量可视化
│   │   ├── initMapLibreMap()                 #   单例初始化，复合 Style 加载
│   │   ├── _loadBaseSources()                #   districts + pois GeoJSON Source/Layer
│   │   │   ├── districts-fill                #     数据驱动填充（interpolate 表达式）
│   │   │   ├── districts-labels              #     行政区名称标注
│   │   │   ├── pois-circle                   #     POI 圆形（match 表达式按分类着色）
│   │   │   └── pois-labels                   #     POI 名称标注
│   │   ├── switchMapLibreStyle(key)          #   ★ visibility toggle（不 setStyle，毫秒级）
│   │   ├── switchDataDrivenStyle(field)      #   动态修改 fill-color 表达式
│   │   ├── showMlStyleButtons()              #   3 底图按钮 HTML
│   │   ├── resetMlView()                     #   复位视角
│   │   └── toggleDistrictsLayer / togglePOILayer
│   │
│   ├── maplibre-styles.js                    #   占位文件（功能已并入 maplibre-basemap.js）
│   │
│   ├── maplibre-clustering.js                # 【实验要求(3)-25分】 点聚合 + 3D 建筑拉伸
│   │   ├── loadPointClustering()             #   ★ 点聚合（第11讲挑战1）
│   │   │   ├── cluster: true                #     启用 MapLibre 内置聚合
│   │   │   ├── cluster-count                #     聚合圆（step 表达式按数量映射颜色/半径）
│   │   │   ├── cluster-labels               #     聚合数量标签
│   │   │   ├── unclustered-point            #     非聚合单点
│   │   │   └── getClusterExpansionZoom()     #     点击展开
│   │   │
│   │   ├── load3DBuildings()                 #   ★ fill-extrusion 3D 建筑
│   │   │   ├── fill-extrusion-height        #     按 height 属性拉伸
│   │   │   ├── fill-extrusion-color         #     按 use 属性分类着色
│   │   │   ├── fill-extrusion-vertical-gradient
│   │   │   └── buildings-labels             #     建筑名称 + 高度标注
│   │   │
│   │   └── remove3DBuildings()               #   退出 3D + 复位视角
│   │
│   └── main.js                               # 【实验要求(4)-15分】 主控制器
│       ├── switchToSection(s)                #   侧边栏路由（8 个 section）
│       ├── _ensureLeaflet() / _ensureML()    #   单例初始化 + 容器切换
│       ├── _tb()                             #   工具栏动态渲染（3 底图按钮 + 功能区控件）
│       ├── showOverview()                    #   首页总览
│       ├── loadBivariateMap()                #   【加分项 +7】双变量地图（第10讲挑战1）
│       │   #   9 宫格配色矩阵：X=人均GDP，Y=城镇化率
│       └── _cleanMlExtras()                  #   MapLibre section 切换时清理点聚合/3D 残留
│
├── data/
│   ├── 重庆市.geojson                         #   完整重庆行政区划（38 区县，原始数据）
│   │
│   ├── districts.geojson                     #   【核心数据】10 个行政区（从重庆市.geojson 提取）
│   │   #   几何：MultiPolygon 真实边界（16-168 顶点/区）
│   │   #   属性：name, population, gdp_per_capita, area_km2, urban_rate
│   │   #   用途：分级设色图 / 比例符号图 / 双变量地图 / MapLibre fill layer
│   │
│   ├── pois.geojson                          #   【核心数据】30 个 POI 点位
│   │   #   分类：景点(5) 餐饮(5) 教育(4) 医疗(4) 商业(5) 交通(4) 文化(3)
│   │   #   用途：Leaflet 标注 + MapLibre circle layer + 点聚合
│   │
│   └── buildings.geojson                     #   【核心数据】16 栋建筑轮廓
│       #   属性：name, height(45-354m), floors, use(6种)
│       #   用途：MapLibre fill-extrusion 3D 拉伸
│
└── README.md                                 #   本文档
```

---

## 🎨 专题图配色方案

### 分级设色图（Choropleth）

| 字段 | 色带类型 | 色带 | 选择依据 |
|------|---------|------|---------|
| 人均 GDP | 顺序色带 (Sequential) | ColorBrewer Blues 8 级 | 单向递增，"浅蓝→深蓝"直观表达收入高低 |
| 常住人口 | 顺序色带 (Sequential) | ColorBrewer Oranges 8 级 | 单向递增，"浅橙→深橙"表达人口密度 |
| 城镇化率 | 顺序色带 (Sequential) | ColorBrewer Greens 8 级 | 比率递增，"浅绿→深绿"表达城镇化程度 |

**配色原则**：参考 ColorBrewer 2.0，顺序色带适用于单向递增数值（浅→深表示低→高），发散色带适用于有正负两极的数据（增长率），定性色带适用于分类数据（POI 分类）。

### 比例符号图（Proportional Symbol）

- 符号面积与属性值成正比（平方根变换，保证视觉感知准确）
- 颜色：人口=红 `#ef3b2c` / GDP=蓝 `#2c7be5` / 面积=绿 `#41ab5d`

### POI 分类配色（定性色带）

| 景点 | 餐饮 | 教育 | 医疗 | 商业 | 交通 | 文化 |
|------|------|------|------|------|------|------|
| 🔴 `#e41a1c` | 🟠 `#ff7f00` | 🔵 `#377eb8` | 🟢 `#4daf4a` | 🟣 `#984ea3` | 🟤 `#a65628` | 🩷 `#f781bf` |

### MapLibre 数据驱动配色

- 按人均 GDP：浅红→深红（顺序色带，interpolate 表达式）
- 按人口：浅蓝→深蓝（顺序色带，interpolate 表达式）
- 按城镇化率：浅绿→深绿（顺序色带，interpolate 表达式）
- 3D 建筑按用途：办公=蓝 `#2c7be5`、住宅=绿 `#10b981`、商业=紫 `#6366f1`、文化=粉 `#ec4899`

### 双变量地图配色（加分项，9 宫格）

| | 低城镇化 | 中城镇化 | 高城镇化 |
|------|---------|---------|---------|
| **高 GDP** | `#c27d3c` | `#8c8547` | `#3b743f` |
| **中 GDP** | `#dab686` | `#a6b880` | `#5a9e6f` |
| **低 GDP** | `#e8e8e8` | `#b8d6be` | `#73ae80` |

---

## 🗺️ 图层结构说明

### Leaflet 图层

| 图层 | 类型 | 来源 | 切换方式 |
|------|------|------|---------|
| 高德标准 | TileLayer (pane: pane_amap) | `webrd01.is.autonavi.com` | pane CSS display |
| 高德卫星 | TileLayer (pane: pane_amapsat) | `webst01.is.autonavi.com` | pane CSS display |
| OpenStreetMap | TileLayer (pane: pane_osm) | `tile.openstreetmap.org` | pane CSS display |
| POI 标注层 | Marker[] (DivIcon) | pois.geojson | 始终显示 |
| 分级设色层 | L.geoJSON (Polygon) | districts.geojson | 按 section 加载 |
| 比例符号层 | L.geoJSON (pointToLayer) | districts.geojson | 按 section 加载 |
| 测量线 | L.Polyline | 用户交互 | 临时 |
| 书签标记 | L.Marker | BOOKMARKS 配置 | 临时（3s 后消失） |

> **切换机制**：三个底图的 TileLayer 始终在地图上，通过各自 pane 的 CSS `display` 显隐。切回时不重建 DOM，瓦片缓存不丢失。

### MapLibre 图层

| 图层 ID | 类型 | Source | 可见性 |
|--------|------|--------|--------|
| l-amap | raster | r-amap | visible（默认） |
| l-amapsat | raster | r-amapsat | none |
| l-osm | raster | r-osm | none |
| districts-fill | fill | districts | visible |
| districts-labels | symbol | districts | visible |
| pois-circle | circle | pois | visible |
| pois-labels | symbol | pois | visible |
| cluster-count | circle | clustered-pois | 点聚合 section 加载 |
| cluster-labels | symbol | clustered-pois | 点聚合 section 加载 |
| unclustered-point | circle | clustered-pois | 点聚合 section 加载 |
| buildings-3d | fill-extrusion | buildings | 3D section 加载 |
| buildings-labels | symbol | buildings | 3D section 加载 |

> **切换机制**：三个栅格底图合并在一个复合 Style 对象 `ML_COMPOSITE_STYLE` 中，切换时只调用 `map.setLayoutProperty(layerId, 'visibility', …)`，不执行 `setStyle()`，不销毁任何 source/layer，毫秒级响应。

---

## 🏗️ 架构设计

### 底图切换性能对比

| | Leaflet | MapLibre |
|------|---------|----------|
| 方式 | 3 个独立 pane + CSS display 切换 | 1 个复合 Style + visibility 切换 |
| 瓦片缓存 | **保留**（全部 layer 始终在 map 上） | **保留**（所有 source 始终在 Style 中） |
| 切换耗时 | <10ms | <10ms |
| DOM/CSS 操作 | `pane.style.display = 'none'/'block'` | `setLayoutProperty(layer, 'visibility', …)` |

### 单例模式

- Leaflet：一个 `L.Map` 实例，通过 `appendChild` 在不同 Leaflet section 容器间移动
- MapLibre：一个 `maplibregl.Map` 实例，3 个 section 共用 `map-maplibre` 容器
- 初始化：首次进入对应 section 时初始化，之后复用

---

## 📊 实验要求完整对照表

| # | 实验要求 | 分值 | 代码位置 | 关键实现 |
|---|---------|------|---------|---------|
| **(1)** | 初始化 Leaflet 地图，加载多底图并用图层控件切换 | 15 | `leaflet-basemaps.js:12-67` | `initLeafletMap()` → 3 pane → `L.control.layers()` |
| **(1)** | 添加多类型 POI 标注（自定义图标+Popup+Tooltip） | | `leaflet-markers.js:20-70` | `L.divIcon()` → `bindPopup()` + `bindTooltip()` |
| **(1)** | 实现地图书签/视角定位 | | `leaflet-bookmarks-measure.js:27-69` | `createBookmarkControl()` + `map.flyTo()` |
| **(1)** | 添加比例尺、坐标显示与距离测量 | | `leaflet-basemaps.js:54` + `leaflet-bookmarks-measure.js:73-210` | `L.control.scale()` / `addCoordDisplay()` / `initMeasureTool()` |
| **(2)** | 加载行政区 GeoJSON，用 L.geoJSON+onEachFeature 绑定交互 | 30 | `choropleth.js:15-75` | `L.geoJSON()` → style + filter + onEachFeature |
| **(2)** | 制作分级设色图（getColor+style回调+图例） | | `choropleth.js:40-78` + `:80-96` | `getColor()` → `styleFeature()` → `addChoroplethLegend()` |
| **(2)** | 制作比例符号图（按属性值映射符号大小） | | `proportional-symbols.js:12-88` | `v2r()` → `pointToLayer()` → `L.circleMarker()` |
| **(2)** | 用 pointToLayer 渲染点要素、filter 过滤要素 | | `proportional-symbols.js:49` / `choropleth.js:62` | `pointToLayer()` 回调 + `filter` 回调 |
| **(2)** | 说明配色方案的选择依据 | | `config.js:55-63` | 顺序/发散/定性色带注释 + 本 README 配色方案章节 |
| **(3)** | 创建 MapLibre 地图，加载矢量瓦片底图（Style JSON） | 25 | `maplibre-basemap.js:12-44` | `initMapLibreMap()` → `ML_COMPOSITE_STYLE` |
| **(3)** | 添加 GeoJSON Source/Layer，数据驱动样式 | | `maplibre-basemap.js:47-95` + `:97-118` | `_loadBaseSources()` / `switchDataDrivenStyle()` |
| **(3)** | 实现样式切换器 | | `maplibre-basemap.js:96-108` + `showMlStyleButtons()` | visibility toggle（复合样式） |
| **(3)** | 实现点聚合可视化 | | `maplibre-clustering.js:1-65` | `cluster: true` + step 表达式 + `getClusterExpansionZoom()` |
| **(3)** | 用 fill-extrusion 实现建筑 3D 拉伸 | | `maplibre-clustering.js:65-105` | `fill-extrusion-height` / `fill-extrusion-color` / `vertical-gradient` |
| **(4)** | 整合为个人 GIS 作品集 | 15 | `main.js:1-172` + `index.html` | `switchToSection()` → 8 个功能 section |
| **(4)** | 设计作品集数据内容 | | `data/` | 10 区（真实边界） + 30 POI + 16 建筑 |
| **(4)** | 统一界面风格与交互体验 | | `css/style.css` | CSS 变量 / 深色侧边栏 / 统一按钮 / 信息面板 |
| **(4)** | 撰写作品集功能说明 | | `index.html`（首页） + `README.md` | 功能总览表 / 图层结构 / 配色方案 |
| **(5)** | 部署到 GitHub Pages | +8 | 本 README.md | 部署说明章节 |
| **(5)** | 双变量地图（高级功能） | +7 | `main.js:136-171` | 9 宫格配色矩阵（GDP×城镇化率）+ 双变量图例 |

---

## 🚀 部署上线

### GitHub Pages

```bash
cd gis-portfolio-p1
git init
git add .
git commit -m "GIS Portfolio P1"
git branch -M main
git remote add origin https://github.com/YOUR_USERNAME/gis-portfolio-p1.git
git push -u origin main
```

Settings → Pages → Source: Deploy from a branch → Branch: main, / (root) → Save

访问 `https://YOUR_USERNAME.github.io/gis-portfolio-p1/`

### 注意事项

- 全静态文件，无需后端
- Leaflet + MapLibre GL JS 从 unpkg CDN 加载
- 高德瓦片国内速度极快，无需 API Key
- OSM 瓦片国际访问可能有延迟

### 本地运行

```bash
cd gis-portfolio-p1
python -m http.server 8080
# → http://localhost:8080
```

---

## 📝 实验报告补充信息

### 开发环境

- IDE：VS Code / Cursor / Trae
- 浏览器：Chrome / Edge（现代浏览器均可）
- 库版本：Leaflet 1.9.4 / MapLibre GL JS 4.7.1

### 数据来源

- 行政区边界：重庆市公开地理数据（`重庆市.geojson`），提取 10 区真实 MultiPolygon
- POI 数据：基于公开地图 POI 整理（30 个点位，7 种分类）
- 建筑数据：基于公开城市三维数据简化（16 栋，含高度/楼层/用途）

### 设计决策

1. **Visibility toggle 替代 setStyle** — MapLibre 三个底图合并在一个 Style 中，切换只改图层 visibility，避免 `setStyle()` 销毁重建全部 source/layer
2. **Pane toggle 替代 removeLayer** — Leaflet 三个底图各有独立 pane，切换只改 CSS display，瓦片缓存不丢失
3. **高德固定子域名** — MapLibre 的 `{s}` 替换为字母 a-z，与高德数字子域名不兼容，因此直接硬编码 `webrd01`/`webst01`
4. **所有 JS/数据 URL 带版本号** — `?v=3` 防浏览器缓存旧文件

---

*Made with ❤️ for GIS工程与开发课程实验三 · P1个人GIS作品集*
