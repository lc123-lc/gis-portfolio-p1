/**
 * 比例符号（Proportional Symbol）专题地图
 * 对应实验要求 (2)：
 * - pointToLayer 渲染点要素
 * - filter 过滤要素
 * - 按属性值映射符号大小（第10讲练习2）
 */
var proportionalLayer = null;
var proportionalLegend = null;
var proportionalBoundary = null;
var currentProportionalField = 'population';

function loadProportionalSymbolMap(field) {
    var map = getLeafletMap(); if (!map) return;
    currentProportionalField = field || currentProportionalField;
    clearProportionalSymbols();

    fetch('data/districts.geojson?v=4').then(function(r) { return r.json(); }).then(function(data) {
        var fn = currentProportionalField;
        var values = data.features.map(function(f) { return f.properties[fn]; });
        var minV = Math.min.apply(null, values), maxV = Math.max.apply(null, values);
        var rMin = PROPORTIONAL_SYMBOL_CONFIG.radiusRange[0], rMax = PROPORTIONAL_SYMBOL_CONFIG.radiusRange[1];

        function v2r(v) {
            if (maxV === minV) return (rMin + rMax) / 2;
            return rMin + (v - minV) / (maxV - minV) * (rMax - rMin);
        }
        var colors = { population: '#ef3b2c', gdp_per_capita: '#2c7be5', area_km2: '#41ab5d' };
        var color = colors[fn] || '#2c7be5';

        // 边界图（无色填充）
        proportionalBoundary = L.geoJSON(data, {
            style: function() { return { fillColor: 'transparent', weight: 1, color: '#999', fillOpacity: 0, dashArray: '4,4' }; },
            interactive: false
        }).addTo(map);

        // 取质心生成比例符号
        var centroids = data.features.map(function(f) {
            var g = L.geoJSON(f); var c = g.getBounds().getCenter();
            return { type: 'Feature', properties: f.properties, geometry: { type: 'Point', coordinates: [c.lng, c.lat] } };
        });

        proportionalLayer = L.geoJSON({ type: 'FeatureCollection', features: centroids }, {
            pointToLayer: function(f, latlng) {
                return L.circleMarker(latlng, { radius: v2r(f.properties[fn]), fillColor: color, color: '#fff', weight: 1.5, fillOpacity: 0.7 });
            },
            filter: function(f) { return f.properties.area_km2 > 10; },
            onEachFeature: function(f, layer) {
                var labelMap = { population: '常住人口', gdp_per_capita: '人均GDP', area_km2: '面积' };
                var unitMap  = { population: '万人', gdp_per_capita: '元', area_km2: 'km²' };
                var val = f.properties[fn];
                var disp = fn === 'population' ? (val/10000).toFixed(1) : val.toLocaleString();
                layer.bindTooltip('<b>' + f.properties.name + '</b><br>' + (labelMap[fn]||fn) + ': ' + disp + ' ' + (unitMap[fn]||''), { direction: 'top' });
                layer.on({
                    mouseover: function(e) { e.target.setStyle({ weight: 3, color: '#333', fillOpacity: 0.9 }); e.target.bringToFront(); updateProportionalInfo(f); },
                    mouseout: function(e) { proportionalLayer.resetStyle(e.target); }
                });
            }
        }).addTo(map);

        map.fitBounds(proportionalBoundary.getBounds(), { padding: [30, 30] });
        addProportionalLegend(minV, maxV, fn);
    }).catch(function(e) { console.error('比例符号加载失败:', e); });
}

function switchProportionalField(field) {
    if (field === currentProportionalField) return;
    loadProportionalSymbolMap(field);
}

function addProportionalLegend(minV, maxV, field) {
    var map = getLeafletMap(); if (!map) return;
    if (proportionalLegend) map.removeControl(proportionalLegend);
    var rMin = PROPORTIONAL_SYMBOL_CONFIG.radiusRange[0], rMax = PROPORTIONAL_SYMBOL_CONFIG.radiusRange[1];
    var midV = (minV + maxV) / 2, midR = (rMin + rMax) / 2;
    var labelMap = { population: '常住人口', gdp_per_capita: '人均GDP', area_km2: '面积' };
    var unitMap  = { population: '万人', gdp_per_capita: '元', area_km2: 'km²' };
    function fmt(v) { return field === 'population' ? (v/10000).toFixed(1) : field === 'gdp_per_capita' ? (v/10000).toFixed(1)+'万' : v.toFixed(1); }
    proportionalLegend = L.control({ position: 'bottomright' });
    proportionalLegend.onAdd = function() {
        var div = L.DomUtil.create('div', 'legend');
        div.innerHTML = '<div class="legend-title">' + (labelMap[field]||field) + ' 比例符号</div>' +
            '<div class="legend-item"><span class="legend-circle" style="width:'+(rMin*2)+'px;height:'+(rMin*2)+'px;"></span><span>' + fmt(minV) + ' ' + (unitMap[field]||'') + '</span></div>' +
            '<div class="legend-item"><span class="legend-circle" style="width:'+(midR*2)+'px;height:'+(midR*2)+'px;"></span><span>' + fmt(midV) + ' ' + (unitMap[field]||'') + '</span></div>' +
            '<div class="legend-item"><span class="legend-circle" style="width:'+(rMax*2)+'px;height:'+(rMax*2)+'px;"></span><span>' + fmt(maxV) + ' ' + (unitMap[field]||'') + '</span></div>' +
            '<div style="margin-top:6px;font-size:10px;color:#999;">符号面积 ∝ 属性值<br>（平方根变换）</div>';
        return div;
    };
    proportionalLegend.addTo(map);
}

function updateProportionalInfo(f) {
    var el = document.getElementById('proportional-info'); if (!el) return;
    var p = f.properties;
    el.innerHTML = '<h3 style="margin:0 0 8px;">⭕ ' + p.name + '</h3>' +
        '<table style="width:100%;font-size:12px;">' +
        '<tr><td style="color:#666;">常住人口</td><td style="font-weight:600;">' + (p.population/10000).toFixed(1) + ' 万人</td></tr>' +
        '<tr><td style="color:#666;">人均GDP</td><td style="font-weight:600;">' + p.gdp_per_capita.toLocaleString() + ' 元</td></tr>' +
        '<tr><td style="color:#666;">面积</td><td style="font-weight:600;">' + p.area_km2.toFixed(1) + ' km²</td></tr>' +
        '<tr><td style="color:#666;">城镇化率</td><td style="font-weight:600;">' + p.urban_rate + '%</td></tr></table>';
    var panel = document.getElementById('proportional-info-panel');
    if (panel) panel.classList.add('visible');
}

function clearProportionalSymbols() {
    var map = getLeafletMap();
    if (proportionalLayer && map) map.removeLayer(proportionalLayer);
    if (proportionalBoundary && map) map.removeLayer(proportionalBoundary);
    if (proportionalLegend && map) map.removeControl(proportionalLegend);
    proportionalLayer = null;
    proportionalBoundary = null;
    proportionalLegend = null;
}
