/**
 * GIS 作品集 - 主控制器
 */
var APP_STATE = {
    currentSection: 'overview',
    leafletOK: false,
    mlOK: false,
    measuring: false
};

document.addEventListener('DOMContentLoaded', function() {
    initNavigation();
    switchToSection('overview');
});

/* ==================== 导航 ==================== */
function initNavigation() {
    document.querySelectorAll('.nav-item[data-section]').forEach(function(el) {
        el.addEventListener('click', function() { switchToSection(this.dataset.section); });
    });
}

function switchToSection(s) {
    APP_STATE.currentSection = s;
    // 侧边栏 active
    document.querySelectorAll('.nav-item[data-section]').forEach(function(el) {
        el.classList.toggle('active', el.dataset.section === s);
    });
    // 隐藏所有地图容器
    document.querySelectorAll('.map-container').forEach(function(el) { el.classList.remove('active'); });
    // 首页面板
    var ov = document.getElementById('panel-overview');
    if (ov) ov.classList.toggle('visible', s === 'overview');

    // ── 路由 ──
    if (s === 'overview') { showOverview(); return; }

    // Leaflet 相关
    if (s === 'leaflet-basemaps')    { _ensureLeaflet('map-leaflet-basemaps'); _basemapsSetup();   _tb('Leaflet 地图与标注', '高德底图切换 · POI标注 · 书签 · 测量', 'basemaps'); }
    if (s === 'leaflet-choropleth')  { _ensureLeaflet('map-leaflet-choropleth'); loadChoroplethMap('gdp_per_capita');     _tb('分级设色专题图', 'GeoJSON · 顺序色带 · 分级着色 · 图例', 'choropleth'); }
    if (s === 'leaflet-proportional'){ _ensureLeaflet('map-leaflet-proportional'); loadProportionalSymbolMap('population'); _tb('比例符号专题图', 'GeoJSON · 符号大小 ∝ 属性值 · 图例', 'proportional'); }
    if (s === 'bivariate')           { _ensureLeaflet('map-leaflet-choropleth'); loadBivariateMap();                      _tb('双变量地图', '9宫格配色矩阵 · GDP×城镇化率', 'bivariate'); }

    // MapLibre 相关
    if (s === 'maplibre-basemap')    { _ensureML(); resetMlView(); _cleanMlExtras(); toggleDistrictsLayer(true); togglePOILayer(true); _tb('MapLibre 矢量瓦片', '高德底图 · GeoJSON源 · 数据驱动样式', 'ml-basemap'); }
    if (s === 'maplibre-clustering') { _ensureML(); resetMlView(); _cleanMlExtras(); loadPointClustering();              _tb('点聚合可视化', 'Cluster · 聚合圆 · 展开缩放', 'ml-cluster'); }
    if (s === 'maplibre-3d')         { _ensureML(); load3DBuildings();                                                 _tb('3D建筑拉伸', 'Fill-Extrusion · 建筑高度 · Ctrl+拖动旋转视角', 'ml-3d'); }
}

/* ==================== Leaflet ==================== */
function _ensureLeaflet(cid) {
    var el = document.getElementById(cid); if (!el) return;
    el.classList.add('active');
    if (!APP_STATE.leafletOK) { initLeafletMap(cid); APP_STATE.leafletOK = true; }
    else {
        var c = getLeafletMap().getContainer();
        if (c && c.id !== cid) el.appendChild(c);
        getLeafletMap().invalidateSize();
    }
}

function _basemapsSetup() {
    if (APP_STATE._bmSetup) return;
    APP_STATE._bmSetup = true;
    createBookmarkControl();
    initMeasureTool();
    loadPOIMarkers();
}

/* ==================== MapLibre ==================== */
function _ensureML() {
    var el = document.getElementById('map-maplibre'); if (!el) return;
    el.classList.add('active');
    if (!APP_STATE.mlOK) { initMapLibreMap(); APP_STATE.mlOK = true; }
    else getMapLibreMap().resize();
}

/* 清理点聚合/3D建筑残留 */
function _cleanMlExtras() {
    var m = getMapLibreMap(); if (!m) return;
    ['cluster-labels','cluster-count','unclustered-point'].forEach(function(id) { if (m.getLayer(id)) m.removeLayer(id); });
    if (m.getSource('clustered-pois')) m.removeSource('clustered-pois');
    ['buildings-labels','buildings-3d'].forEach(function(id) { if (m.getLayer(id)) m.removeLayer(id); });
    if (m.getSource('buildings')) m.removeSource('buildings');
    // 恢复 POI 图层可见
    ['pois-circle','pois-labels'].forEach(function(id) { if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', 'visible'); });
}

/* ==================== 工具栏 ==================== */
function _tb(title, sub, type) {
    document.getElementById('toolbar-title').textContent = title;
    document.getElementById('toolbar-subtitle').textContent = sub;
    var actions = document.getElementById('toolbar-actions');
    if (!actions) return;

    var basemapBtns = (function() {
        var bn = currentBasemapName || '高德标准';
        function a(n) { return bn === n ? ' active' : ''; }
        var mActive = APP_STATE.measuring;
        return '<div class="btn-group" id="basemap-switcher">' +
            '<button class="btn btn-xs' + a('高德标准')      + '" onclick="switchBasemap(\'高德标准\')">高德标准</button>' +
            '<button class="btn btn-xs' + a('高德卫星')      + '" onclick="switchBasemap(\'高德卫星\')">高德卫星</button>' +
            '<button class="btn btn-xs' + a('OpenStreetMap') + '" onclick="switchBasemap(\'OpenStreetMap\')">OSM</button></div>' +
            '<button class="btn btn-sm' + (mActive?' active':'') + '" id="btn-measure"' +
            (mActive?' style="background:#e53e3e;color:#fff;border-color:#e53e3e;"':'') +
            ' onclick="toggleMeasure()">📏 <span id="measure-label">' + (mActive?'测量中...(双击结束)':'距离测量') + '</span></button>';
    })();

    var map = {
        'basemaps':    basemapBtns,
        'choropleth':  '<label style="font-size:12px;margin-right:4px;">着色:</label>' +
            '<select onchange="switchChoroplethField(this.value)" style="padding:4px 8px;border-radius:6px;border:1px solid #e5e7eb;font-size:12px;">' +
            '<option value="gdp_per_capita">人均GDP</option><option value="population">常住人口</option><option value="urban_rate">城镇化率</option></select>' +
            '<button class="btn btn-xs" onclick="var p=document.getElementById(\'choropleth-info-panel\');if(p)p.classList.remove(\'visible\')">✕</button>',
        'proportional':'<label style="font-size:12px;margin-right:4px;">符号:</label>' +
            '<select onchange="switchProportionalField(this.value)" style="padding:4px 8px;border-radius:6px;border:1px solid #e5e7eb;font-size:12px;">' +
            '<option value="population">常住人口</option><option value="gdp_per_capita">人均GDP</option><option value="area_km2">面积</option></select>' +
            '<button class="btn btn-xs" onclick="var p=document.getElementById(\'proportional-info-panel\');if(p)p.classList.remove(\'visible\')">✕</button>',
        'bivariate':   '<span style="font-size:12px;color:#666;">🔲 X=人均GDP | Y=城镇化率 | 9宫格配色矩阵</span>',
        'ml-basemap':  showMlStyleButtons(),
        'ml-cluster':  '<button class="btn btn-xs active" style="background:#51bbd6;color:#fff;border-color:#51bbd6;">🔵 点聚合中</button> <span style="font-size:11px;color:#999;">点击聚合圆展开</span>',
        'ml-3d':       '<button class="btn btn-xs active" style="background:#6366f1;color:#fff;border-color:#6366f1;">🏢 3D模式</button> <span style="font-size:11px;color:#999;">Ctrl+拖动旋转</span><button class="btn btn-xs" onclick="remove3DBuildings()">↩ 退出3D</button>'
    };
    actions.innerHTML = map[type] || '';
}

/* ==================== 首页 ==================== */
function showOverview() {
    document.querySelectorAll('.map-container').forEach(function(el) { el.classList.remove('active'); });
    document.getElementById('toolbar-title').textContent = '个人GIS作品集';
    document.getElementById('toolbar-subtitle').textContent = 'Leaflet 1.9.4 + MapLibre GL JS 4.7+ · 高德底图';
    document.getElementById('toolbar-actions').innerHTML = '<span style="font-size:12px;color:#666;">🗺️ 重庆市GIS数据可视化 | 7大模块 | 30+POI | 10个行政区 | 16栋建筑3D</span>';
}

/* ==================== 双变量地图（加分项） ==================== */
function loadBivariateMap() {
    var map = getLeafletMap(); if (!map) return;
    clearChoropleth();
    clearProportionalSymbols();

    fetch('data/districts.geojson?v=4').then(function(r) { return r.json(); }).then(function(data) {
        var colors = ['#e8e8e8','#b8d6be','#73ae80','#dab686','#a6b880','#5a9e6f','#c27d3c','#8c8547','#3b743f'];
        function idx(v, arr) { for (var i = 0; i < arr.length; i++) { if (v < arr[i]) return i; } return arr.length; }

        var layer = L.geoJSON(data, {
            style: function(f) {
                var gi = idx(f.properties.gdp_per_capita, [85000, 108000, 9999999]);
                var ui = idx(f.properties.urban_rate, [75, 90, 101]);
                return { fillColor: colors[gi * 3 + ui], weight: 1.5, color: '#fff', fillOpacity: 0.8 };
            },
            onEachFeature: function(f, l) {
                l.bindTooltip('<b>' + f.properties.name + '</b><br>人均GDP: ' + f.properties.gdp_per_capita.toLocaleString() + '元<br>城镇化率: ' + f.properties.urban_rate + '%');
            }
        }).addTo(map);

        map.fitBounds(layer.getBounds(), { padding: [30, 30] });

        // 图例
        var leg = L.control({ position: 'bottomright' });
        leg.onAdd = function() {
            var div = L.DomUtil.create('div', 'legend');
            div.innerHTML = '<div class="legend-title">双变量地图</div>' +
                '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:2px;width:120px;margin-bottom:4px;">' +
                colors.map(function(c) { return '<div style="background:' + c + ';height:28px;border-radius:2px;"></div>'; }).join('') + '</div>' +
                '<div style="display:flex;justify-content:space-between;font-size:9px;"><span>←低GDP</span><span>高GDP→</span></div>' +
                '<div style="font-size:9px;text-align:right;">城镇化率↑</div>';
            return div;
        };
        leg.addTo(map);
    }).catch(function(e) { console.error('双变量地图失败:', e); });
}
