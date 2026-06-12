/**
 * MapLibre 点聚合 & 3D 建筑拉伸
 */

/* ==================== 点聚合 ==================== */
function loadPointClustering() {
    var m = getMapLibreMap(); if (!m) return;
    function doit() {
        // 隐藏普通 POI 图层
        ['pois-circle','pois-labels'].forEach(function(id) {
            if (m.getLayer(id)) m.setLayoutProperty(id, 'visibility', 'none');
        });
        // 唤醒行政区
        toggleDistrictsLayer(true);

        // 先清理
        m.off('click', 'cluster-count'); m.off('click', 'unclustered-point');
        ['cluster-labels','cluster-count','unclustered-point'].forEach(function(id) {
            if (m.getLayer(id)) m.removeLayer(id);
        });
        if (m.getSource('clustered-pois')) m.removeSource('clustered-pois');

        fetch('data/pois.geojson?v=4').then(function(r) { return r.json(); }).then(function(d) {
            m.addSource('clustered-pois', {
                type: 'geojson', data: d, cluster: true, clusterMaxZoom: 14, clusterRadius: 50
            });
            m.addLayer({
                id: 'cluster-count', type: 'circle', source: 'clustered-pois', filter: ['has','point_count'],
                paint: {
                    'circle-radius': ['step',['get','point_count'],20,10,25,30,30,50,38],
                    'circle-color': ['step',['get','point_count'],'#51bbd6',10,'#f1f075',30,'#f28cb1',50,'#e55e5e'],
                    'circle-stroke-color':'#fff','circle-stroke-width':2,'circle-opacity':0.85
                }
            });
            m.addLayer({
                id: 'cluster-labels', type: 'symbol', source: 'clustered-pois', filter: ['has','point_count'],
                layout: { 'text-field':'{point_count_abbreviated}', 'text-font':['Noto Sans Bold'], 'text-size':13 },
                paint: { 'text-color':'#333' }
            });
            m.addLayer({
                id: 'unclustered-point', type: 'circle', source: 'clustered-pois', filter: ['!',['has','point_count']],
                paint: {
                    'circle-radius':7,
                    'circle-color': ['match',['get','category'],
                        '景点','#e41a1c','餐饮','#ff7f00','教育','#377eb8',
                        '医疗','#4daf4a','商业','#984ea3','交通','#a65628','文化','#f781bf','#999'],
                    'circle-stroke-color':'#fff','circle-stroke-width':1.5,'circle-opacity':0.85
                }
            });
            m.on('click', 'cluster-count', function(e) {
                var feats = m.queryRenderedFeatures(e.point, { layers: ['cluster-count'] });
                if (!feats.length) return;
                var src = m.getSource('clustered-pois');
                if (!src || !src.getClusterExpansionZoom) return;
                src.getClusterExpansionZoom(feats[0].properties.cluster_id, function(err, zoom) {
                    if (err) return;
                    m.flyTo({ center: feats[0].geometry.coordinates, zoom: zoom, duration: 1 });
                });
            });
            m.on('click', 'unclustered-point', function(e) {
                var p = e.features[0].properties;
                new maplibregl.Popup().setLngLat(e.features[0].geometry.coordinates)
                    .setHTML('<b>' + p.name + '</b><br>' + p.category + ' ⭐' + p.rating + '<br>' + p.desc).addTo(m);
            });
            ['cluster-count','unclustered-point'].forEach(function(id) {
                m.on('mouseenter', id, function() { m.getCanvas().style.cursor = 'pointer'; });
                m.on('mouseleave', id, function() { m.getCanvas().style.cursor = ''; });
            });
        }).catch(function(e) { console.error('点聚合失败:', e); });
    }
    whenMlReady(doit);
}

/* ==================== 3D 建筑 ==================== */
function load3DBuildings() {
    var m = getMapLibreMap(); if (!m) return;
    function doit() {
        m.off('click', 'buildings-3d');
        ['buildings-labels','buildings-3d'].forEach(function(id) { if (m.getLayer(id)) m.removeLayer(id); });
        if (m.getSource('buildings')) m.removeSource('buildings');

        fetch('data/buildings.geojson?v=4').then(function(r) { return r.json(); }).then(function(d) {
            m.addSource('buildings', { type: 'geojson', data: d });

            // 设置光照（让3D更有立体感）
            m.setLight({
                anchor: 'viewport',
                color: '#ffffff',
                intensity: 0.6,
                position: [1.5, 90, 80]
            });

            m.addLayer({
                id: 'buildings-3d', type: 'fill-extrusion', source: 'buildings',
                paint: {
                    'fill-extrusion-height': ['get', 'height'],
                    'fill-extrusion-base': 0,
                    'fill-extrusion-color': ['match',['get','use'],
                        '商业/办公','#2c7be5','办公','#3b82f6','办公/酒店','#6366f1',
                        '住宅','#10b981','商业/住宅','#f59e0b','交通/办公','#8b5cf6','文化','#ec4899','#6b7280'],
                    'fill-extrusion-opacity': 0.9,
                    'fill-extrusion-vertical-gradient': true
                }
            });
            m.addLayer({
                id: 'buildings-labels', type: 'symbol', source: 'buildings',
                layout: { 'text-field': ['concat',['get','name'],'\n',['get','height'],'m'],
                    'text-font': ['Noto Sans Regular'], 'text-size': 11, 'text-anchor': 'center' },
                paint: { 'text-color':'#222','text-halo-color':'#fff','text-halo-width':1.5 },
                filter: ['>=',['get','height'],60]
            });
            m.on('click', 'buildings-3d', function(e) {
                if (!e.features || !e.features.length) return;
                var p = e.features[0].properties;
                new maplibregl.Popup().setLngLat(e.lngLat)
                    .setHTML('<b>🏢 ' + p.name + '</b><br>高度: <b>' + p.height + 'm</b><br>楼层: ' + p.floors + '层<br>用途: ' + p.use).addTo(m);
            });

            // 飞到重庆CBD上方倾斜视角
            m.flyTo({ center: [106.568, 29.560], zoom: 14, pitch: 60, bearing: 20, duration: 2.5 });
        }).catch(function(e) { console.error('3D建筑失败:', e); });
    }
    whenMlReady(doit);
}

function remove3DBuildings() {
    var m = getMapLibreMap(); if (!m) return;
    ['buildings-labels','buildings-3d'].forEach(function(id) { if (m.getLayer(id)) m.removeLayer(id); });
    if (m.getSource('buildings')) m.removeSource('buildings');
    // 恢复默认光照
    m.setLight({ anchor: 'viewport', color: '#ffffff', intensity: 0.3, position: [1.15, 210, 30] });
    resetMlView();
}
