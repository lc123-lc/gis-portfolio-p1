/**
 * GIS作品集 - 全局配置
 * 底图：高德标准 / 高德卫星 / OSM
 * Leaflet + MapLibre 共享同一套底图定义
 */

// ==================== 底图配置 ====================
var BASEMAP_CONFIG = {
    amapNormal: {
        url: 'https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}',
        attribution: '&copy; <a href="https://www.amap.com/">高德地图</a>',
        name: '高德标准',
        key: 'amap',
        subdomains: ['1','2','3','4'],
        maxZoom: 18
    },
    amapSatellite: {
        url: 'https://webst0{s}.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}',
        attribution: '&copy; <a href="https://www.amap.com/">高德地图</a>',
        name: '高德卫星',
        key: 'amapsat',
        subdomains: ['1','2','3','4'],
        maxZoom: 18
    },
    osm: {
        url: 'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',
        attribution: '&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>',
        name: 'OpenStreetMap',
        key: 'osm',
        subdomains: 'abc',
        maxZoom: 19
    }
};

// ==================== 默认视图（重庆市中心） ====================
var DEFAULT_VIEW = {
    center: [29.56, 106.55],
    zoom: 12,
    minZoom: 3,
    maxZoom: 18
};

// ==================== 书签 ====================
var BOOKMARKS = [
    { name: '🏙️ 解放碑CBD', center: [29.560, 106.575], zoom: 16, desc: '重庆商业中心' },
    { name: '🏛️ 磁器口古镇', center: [29.580, 106.448], zoom: 15, desc: '千年古镇' },
    { name: '🌉 洪崖洞', center: [29.565, 106.578], zoom: 17, desc: '网红打卡地' },
    { name: '🏫 大学城', center: [29.605, 106.305], zoom: 14, desc: '高校聚集区' },
    { name: '✈️ 江北机场', center: [29.720, 106.645], zoom: 14, desc: '航空枢纽' },
    { name: '🚢 朝天门', center: [29.568, 106.587], zoom: 16, desc: '两江交汇' },
    { name: '🏔️ 南山风景区', center: [29.548, 106.598], zoom: 14, desc: '城市绿肺' },
    { name: '🏥 医疗中心', center: [29.538, 106.520], zoom: 14, desc: '三甲医院聚集' }
];

// ==================== 专题图配色方案说明 ====================
/**
 * 1. 顺序色带(Sequential): 用于单向递增数据（人口/GDP）
 *    浅→深单色调渐变，直观表达"低→高"
 * 2. 发散色带(Diverging): 用于有正负两极的数据（增长率）
 *    中间色→两端深色，突出区域差异
 * 3. 定性色带(Qualitative): 用于分类数据（POI/土地类型）
 *    多色区分，保证视觉差异
 */
var COLOR_SCHEMES = {
    sequential: {
        blues:   ['#f7fbff','#deebf7','#c6dbef','#9ecae1','#6baed6','#4292c6','#2171b5','#08519c'],
        greens:  ['#f7fcf5','#e5f5e0','#c7e9c0','#a1d99b','#74c476','#41ab5d','#238b45','#006d2c'],
        oranges: ['#fff5eb','#fee6ce','#fdd0a2','#fdae6b','#fd8d3c','#f16913','#d94801','#8c2d04'],
        reds:    ['#fff5f0','#fee0d2','#fcbba1','#fc9272','#fb6a4a','#ef3b2c','#cb181d','#a50f15']
    },
    qualitative: {
        poi: {
            '景点':'#e41a1c', '餐饮':'#ff7f00', '教育':'#377eb8',
            '医疗':'#4daf4a', '商业':'#984ea3', '交通':'#a65628', '文化':'#f781bf'
        }
    }
};

// ==================== 分级设色配置 ====================
var CHOROPLETH_CONFIG = {
    gdpBreaks:   [0, 70000, 85000, 100000, 120000, 150000, 999999],
    gdpLabels:   ['<7万','7-8.5万','8.5-10万','10-12万','12-15万','>15万'],
    popBreaks:   [0, 400000, 700000, 900000, 1200000, 1500000, 9999999],
    popLabels:   ['<40万','40-70万','70-90万','90-120万','120-150万','>150万'],
    urbanBreaks: [0, 65, 75, 85, 95, 100],
    urbanLabels: ['<65%','65-75%','75-85%','85-95%','95-100%']
};

// ==================== 比例符号配置 ====================
var PROPORTIONAL_SYMBOL_CONFIG = {
    radiusRange: [5, 35],
    fields: [
        { key: 'population', label: '常住人口', unit: '万人' },
        { key: 'gdp_per_capita', label: '人均GDP', unit: '元' },
        { key: 'area_km2', label: '行政区面积', unit: 'km²' }
    ]
};

// ==================== POI图标 ====================
var POI_ICONS = {
    '景点': { emoji: '🏛️', color: '#e41a1c' },
    '餐饮': { emoji: '🍽️', color: '#ff7f00' },
    '教育': { emoji: '🎓', color: '#377eb8' },
    '医疗': { emoji: '🏥', color: '#4daf4a' },
    '商业': { emoji: '🛍️', color: '#984ea3' },
    '交通': { emoji: '🚇', color: '#a65628' },
    '文化': { emoji: '🎭', color: '#f781bf' }
};

// ==================== MapLibre 复合样式（3源3层，visibility toggle切换） ====================
// ★ 三个栅格底图合并在一个 Style 里，切换时只改 layer visibility，不 setStyle
//    避免销毁/重建所有 source/layer，实现毫秒级切换
// ★ 高德子域名固定 webrd01 / webst01，不用 {s}

var ML_COMPOSITE_STYLE = {
    version: 8,
    glyphs: 'https://orangemug.github.io/font-glyphs/glyphs/{fontstack}/{range}.pbf',
    sources: {
        'r-amap':    { type: 'raster', tiles: ['https://webrd01.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}'], tileSize: 256, minzoom: 0, maxzoom: 18, attribution: '&copy; <a href="https://www.amap.com/">高德地图</a>' },
        'r-amapsat': { type: 'raster', tiles: ['https://webst01.is.autonavi.com/appmaptile?style=6&x={x}&y={y}&z={z}'], tileSize: 256, minzoom: 0, maxzoom: 18, attribution: '&copy; <a href="https://www.amap.com/">高德地图</a>' },
        'r-osm':     { type: 'raster', tiles: ['https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, minzoom: 0, maxzoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/">OSM</a>' }
    },
    layers: [
        { id: 'bg',         type: 'background', paint: { 'background-color': '#f5f0eb' } },
        { id: 'l-amap',     type: 'raster', source: 'r-amap',    layout: { visibility: 'visible' } },
        { id: 'l-amapsat',  type: 'raster', source: 'r-amapsat', layout: { visibility: 'none' } },
        { id: 'l-osm',      type: 'raster', source: 'r-osm',     layout: { visibility: 'none' } }
    ]
};

var MAPLIBRE_CONFIG = {
    activeBasemap: 'amap',   // 当前激活的底图 key
    defaultCenter: [106.55, 29.56],
    defaultZoom: 12.5,
    defaultPitch: 0,
    defaultBearing: 0
};
