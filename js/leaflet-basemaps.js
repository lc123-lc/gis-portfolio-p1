/**
 * Leaflet 底图模块 — 高德标准 / 高德卫星 / OSM
 * 三套底图各有独立 pane，通过 CSS display 显隐切换，瓦片缓存不丢失
 */
var leafletMap = null;
var leafletBaseMaps = {};
var leafletOverlayMaps = {};
var leafletLayerControl = null;
var currentBasemapName = '高德标准';

function initLeafletMap(containerId) {
    if (leafletMap) { leafletMap.invalidateSize(); return leafletMap; }

    leafletMap = L.map(containerId, {
        center: DEFAULT_VIEW.center, zoom: DEFAULT_VIEW.zoom,
        minZoom: DEFAULT_VIEW.minZoom, maxZoom: DEFAULT_VIEW.maxZoom,
        zoomControl: true, attributionControl: true
    });

    var cfg = BASEMAP_CONFIG;

    // 为每个底图创建独立 pane
    leafletMap.createPane('pane_amap');    leafletMap.getPane('pane_amap').style.zIndex = 350;
    leafletMap.createPane('pane_amapsat'); leafletMap.getPane('pane_amapsat').style.zIndex = 350;
    leafletMap.createPane('pane_osm');     leafletMap.getPane('pane_osm').style.zIndex = 350;

    // 高德标准
    var amap = L.tileLayer(cfg.amapNormal.url, {
        attribution: cfg.amapNormal.attribution, subdomains: cfg.amapNormal.subdomains,
        maxZoom: cfg.amapNormal.maxZoom, pane: 'pane_amap'
    });
    // 高德卫星
    var amapsat = L.tileLayer(cfg.amapSatellite.url, {
        attribution: cfg.amapSatellite.attribution, subdomains: cfg.amapSatellite.subdomains,
        maxZoom: cfg.amapSatellite.maxZoom, pane: 'pane_amapsat'
    });
    // OSM
    var osm = L.tileLayer(cfg.osm.url, {
        attribution: cfg.osm.attribution, subdomains: 'abc',
        maxZoom: cfg.osm.maxZoom, pane: 'pane_osm'
    });

    leafletBaseMaps[cfg.amapNormal.name] = amap;
    leafletBaseMaps[cfg.amapSatellite.name] = amapsat;
    leafletBaseMaps[cfg.osm.name] = osm;

    // 全部添加（只有活跃底图的 pane 可见）
    amap.addTo(leafletMap); amapsat.addTo(leafletMap); osm.addTo(leafletMap);
    toggleBasemapPane(currentBasemapName);

    leafletLayerControl = L.control.layers(leafletBaseMaps, leafletOverlayMaps, {
        position: 'topright', collapsed: true
    }).addTo(leafletMap);

    leafletMap.on('baselayerchange', function(e) { toggleBasemapPane(e.name); });

    L.control.scale({ metric: true, imperial: false, position: 'bottomright', maxWidth: 200 }).addTo(leafletMap);
    addCoordDisplay(leafletMap);

    return leafletMap;
}

/* 只显示活跃底图的 pane */;
function toggleBasemapPane(name) {
    currentBasemapName = name;
    var panes = { '高德标准': 'pane_amap', '高德卫星': 'pane_amapsat', 'OpenStreetMap': 'pane_osm' };
    var paneNames = ['pane_amap','pane_amapsat','pane_osm'];
    paneNames.forEach(function(pn) {
        var p = leafletMap.getPane(pn);
        if (!p) return;
        p.style.display = (panes[name] === pn) ? '' : 'none';
        p.style.opacity = (panes[name] === pn) ? '1' : '0';
    });
    syncToolbarBasemapButtons(name);
}

function switchBasemap(name) { toggleBasemapPane(name); }

function syncToolbarBasemapButtons(activeName) {
    var el = document.getElementById('basemap-switcher'); if (!el) return;
    el.querySelectorAll('button').forEach(function(b) {
        b.classList.toggle('active', b.textContent.trim() === activeName);
    });
}

function addOverlayLayer(layer, name) {
    leafletOverlayMaps[name] = layer;
    layer.addTo(leafletMap);
    if (leafletLayerControl) leafletMap.removeControl(leafletLayerControl);
    leafletLayerControl = L.control.layers(leafletBaseMaps, leafletOverlayMaps, { position: 'topright', collapsed: true }).addTo(leafletMap);
}

function addCoordDisplay(map) {
    var div = L.DomUtil.create('div', 'coord-display');
    div.innerHTML = '经度: --&emsp;纬度: --';
    var ctrl = L.control({ position: 'bottomleft' });
    ctrl.onAdd = function() { return div; };
    ctrl.addTo(map);
    map.on('mousemove', function(e) { div.innerHTML = '经度: ' + e.latlng.lng.toFixed(5) + '&emsp;纬度: ' + e.latlng.lat.toFixed(5); });
    map.on('mouseout', function() { div.innerHTML = '经度: --&emsp;纬度: --'; });
}

function getLeafletMap() { return leafletMap; }
function destroyLeafletMap() { if (leafletMap) { leafletMap.remove(); leafletMap = null; } leafletBaseMaps = {}; leafletOverlayMaps = {}; leafletLayerControl = null; }
