/**
 * MapLibre GL JS 模块
 * 复合样式：3个栅格底图（高德标准/高德卫星/OSM）合并在一个 Style 里
 * 切换底图 = 改 layer visibility，毫秒级响应，不销毁/重建 source
 */
var maplibreMap = null;
var _mlLoaded = false;
var _mlQueue = [];

/* 初始化（只调一次） */
function initMapLibreMap() {
    if (maplibreMap) return maplibreMap;

    maplibreMap = new maplibregl.Map({
        container: 'map-maplibre',
        style: ML_COMPOSITE_STYLE,
        center: MAPLIBRE_CONFIG.defaultCenter,
        zoom: MAPLIBRE_CONFIG.defaultZoom,
        pitch: MAPLIBRE_CONFIG.defaultPitch,
        bearing: MAPLIBRE_CONFIG.defaultBearing,
        antialias: true,
        attributionControl: true
    });

    maplibreMap.addControl(new maplibregl.NavigationControl(), 'top-right');
    maplibreMap.addControl(new maplibregl.ScaleControl({ maxWidth: 200, unit: 'metric' }), 'bottom-right');

    maplibreMap.on('load', function() {
        _mlLoaded = true;
        _loadBaseSources().then(function() {
            _mlQueue.forEach(function(fn) { fn(); });
            _mlQueue = [];
        });
    });

    maplibreMap.on('mousemove', function(e) {
        var el = document.getElementById('maplibre-coord');
        if (el) el.innerHTML = '经度: ' + e.lngLat.lng.toFixed(5) + '&emsp;纬度: ' + e.lngLat.lat.toFixed(5);
    });

    return maplibreMap;
}

/* 加载 GeoJSON 源 */;
function _loadBaseSources() {
    var m = maplibreMap; if (!m) return Promise.resolve();
    return Promise.all([
        fetch('data/districts.geojson?v=4').then(function(r) { return r.json(); }).then(function(d) {
            if (m.getSource('districts')) m.getSource('districts').setData(d);
            else m.addSource('districts', { type: 'geojson', data: d });
            if (!m.getLayer('districts-fill')) m.addLayer({
                id: 'districts-fill', type: 'fill', source: 'districts',
                paint: { 'fill-color': ['interpolate',['linear'],['get','gdp_per_capita'],
                    70000,'#fee5d9',85000,'#fcae91',100000,'#fb6a4a',120000,'#de2d26',150000,'#a50f15'],
                    'fill-opacity':0.75, 'fill-outline-color':'#fff' }
            });
            if (!m.getLayer('districts-labels')) m.addLayer({
                id: 'districts-labels', type: 'symbol', source: 'districts',
                layout: { 'text-field':['get','name'],'text-font':['Noto Sans Regular'],'text-size':12,'text-anchor':'center' },
                paint: { 'text-color':'#333','text-halo-color':'#fff','text-halo-width':2 }
            });
        }),
        fetch('data/pois.geojson?v=4').then(function(r) { return r.json(); }).then(function(d) {
            if (m.getSource('pois')) m.getSource('pois').setData(d);
            else m.addSource('pois', { type: 'geojson', data: d });
            if (!m.getLayer('pois-circle')) m.addLayer({
                id: 'pois-circle', type: 'circle', source: 'pois',
                paint: { 'circle-radius':['interpolate',['linear'],['zoom'],10,3,14,7,18,14],
                    'circle-color':['match',['get','category'],
                        '景点','#e41a1c','餐饮','#ff7f00','教育','#377eb8',
                        '医疗','#4daf4a','商业','#984ea3','交通','#a65628','文化','#f781bf','#999'],
                    'circle-stroke-color':'#fff','circle-stroke-width':1.5,'circle-opacity':0.85 }
            });
            if (!m.getLayer('pois-labels')) m.addLayer({
                id: 'pois-labels', type: 'symbol', source: 'pois',
                layout: { 'text-field':['get','name'],'text-font':['Noto Sans Regular'],'text-size':11,'text-offset':[0,1.5],'text-anchor':'top' },
                paint: { 'text-color':'#333','text-halo-color':'#fff','text-halo-width':1.5 }
            });
        })
    ]);
}

function whenMlReady(fn) { if (_mlLoaded) fn(); else _mlQueue.push(fn); }

/* ==================== 底图切换（visibility toggle，毫秒级） ==================== */
var _layerKeys = ['amap','amapsat','osm'];
var _layerIds  = ['l-amap','l-amapsat','l-osm'];

function switchMapLibreStyle(key) {
    var m = maplibreMap; if (!m) return;
    MAPLIBRE_CONFIG.activeBasemap = key;

    _layerKeys.forEach(function(k, i) {
        var lid = _layerIds[i];
        if (m.getLayer(lid)) m.setLayoutProperty(lid, 'visibility', k === key ? 'visible' : 'none');
    });

    // 卫星模式换深色背景
    if (m.getLayer('bg')) m.setPaintProperty('bg', 'background-color', key === 'amapsat' ? '#000' : '#f5f0eb');

    _updateMlStyleButtons(key);
}

function getMlActiveBasemap() { return MAPLIBRE_CONFIG.activeBasemap; }

/* 数据驱动着色 */
function switchDataDrivenStyle(field) {
    var m = maplibreMap; if (!m || !m.getLayer('districts-fill')) return;
    var stops;
    if (field === 'gdp_per_capita') stops = [70000,'#fee5d9',85000,'#fcae91',100000,'#fb6a4a',120000,'#de2d26',150000,'#a50f15'];
    else if (field === 'population') stops = [300000,'#eff3ff',600000,'#bdd7e7',900000,'#6baed6',1200000,'#3182bd',9999999,'#08519c'];
    else if (field === 'urban_rate') stops = [60,'#edf8e9',70,'#bae4b3',80,'#74c476',90,'#31a354',100,'#006d2c'];
    else return;
    m.setPaintProperty('districts-fill', 'fill-color', ['interpolate',['linear'],['get',field]].concat(stops));
}

function _updateMlStyleButtons(key) {
    _layerKeys.forEach(function(k) {
        var btn = document.getElementById('ml-btn-' + k);
        if (btn) btn.classList.toggle('active', k === key);
    });
}

var _mlBasemapLabels = { amap: '🗺️ 高德标准', amapsat: '🛰️ 高德卫星', osm: '🌐 OSM' };
function showMlStyleButtons() {
    var cur = MAPLIBRE_CONFIG.activeBasemap || 'amap';
    var html = '<div class="btn-group" id="maplibre-style-switcher">';
    _layerKeys.forEach(function(k) {
        html += '<button class="btn btn-xs' + (k===cur?' active':'') + '" id="ml-btn-' + k + '" onclick="switchMapLibreStyle(\'' + k + '\')">' + _mlBasemapLabels[k] + '</button>';
    });
    html += '</div><select onchange="if(this.value)switchDataDrivenStyle(this.value)" style="padding:4px 8px;border-radius:6px;border:1px solid #e5e7eb;font-size:12px;">' +
        '<option value="">数据驱动着色...</option>' +
        '<option value="gdp_per_capita">按人均GDP着色</option>' +
        '<option value="population">按人口着色</option>' +
        '<option value="urban_rate">按城镇化率着色</option></select>';
    return html;
}

function resetMlView() {
    var m = maplibreMap; if (!m) return;
    m.flyTo({ center: MAPLIBRE_CONFIG.defaultCenter, zoom: MAPLIBRE_CONFIG.defaultZoom, pitch: 0, bearing: 0, duration: 1 });
}

function toggleDistrictsLayer(v) {
    var m = maplibreMap; if (!m) return;
    ['districts-fill','districts-labels'].forEach(function(id) { if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', v ? 'visible' : 'none'); });
}
function togglePOILayer(v) {
    var m = maplibreMap; if (!m) return;
    ['pois-circle','pois-labels'].forEach(function(id) { if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', v ? 'visible' : 'none'); });
}

function getMapLibreMap() { return maplibreMap; }
function destroyMapLibreMap() { if (maplibreMap) { maplibreMap.remove(); maplibreMap = null; _mlLoaded = false; _mlQueue = []; } }
