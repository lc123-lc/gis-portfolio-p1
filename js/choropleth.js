/**
 * 分级设色（Choropleth）专题地图
 * 对应实验要求 (2)：
 * - L.geoJSON + onEachFeature 绑定交互
 * - getColor 分级函数 + style 回调 + 图例（第10讲练习1）
 * - filter 过滤要素
 *
 * 配色说明：使用顺序色带(Sequential)，浅→深表示数值递增
 */
var choroplethLayer = null;
var choroplethLegend = null;
var currentChoroplethField = 'gdp_per_capita';

function loadChoroplethMap(field) {
    var map = getLeafletMap(); if (!map) return;
    currentChoroplethField = field || currentChoroplethField;
    clearChoropleth();

    fetch('data/districts.geojson?v=4').then(function(r) { return r.json(); }).then(function(data) {
        var fn = currentChoroplethField;
        var breaks, labels, scheme;
        if (fn === 'gdp_per_capita')       { breaks = CHOROPLETH_CONFIG.gdpBreaks; labels = CHOROPLETH_CONFIG.gdpLabels; scheme = COLOR_SCHEMES.sequential.blues; }
        else if (fn === 'population')       { breaks = CHOROPLETH_CONFIG.popBreaks; labels = CHOROPLETH_CONFIG.popLabels; scheme = COLOR_SCHEMES.sequential.oranges; }
        else if (fn === 'urban_rate')       { breaks = CHOROPLETH_CONFIG.urbanBreaks; labels = CHOROPLETH_CONFIG.urbanLabels; scheme = COLOR_SCHEMES.sequential.greens; }
        else                                { breaks = CHOROPLETH_CONFIG.gdpBreaks; labels = CHOROPLETH_CONFIG.gdpLabels; scheme = COLOR_SCHEMES.sequential.blues; }

        function getColor(v) {
            for (var i = 0; i < breaks.length - 1; i++) { if (v >= breaks[i] && v < breaks[i + 1]) return scheme[i]; }
            return scheme[scheme.length - 1];
        }

        choroplethLayer = L.geoJSON(data, {
            style: function(f) {
                return { fillColor: getColor(f.properties[fn]), weight: 1.5, color: '#fff', fillOpacity: 0.75 };
            },
            filter: function(f) { return f.properties.population > 0; },
            onEachFeature: function(f, layer) {
                layer.on({
                    mouseover: function(e) { e.target.setStyle({ weight: 3, color: '#333', fillOpacity: 0.9 }); e.target.bringToFront(); updateChoroplethInfo(f); },
                    mouseout: function(e) { choroplethLayer.resetStyle(e.target); },
                    click: function(e) { map.fitBounds(e.target.getBounds(), { padding: [50, 50] }); }
                });
                var val = f.properties[fn];
                var labelMap = { gdp_per_capita: '人均GDP', population: '常住人口', urban_rate: '城镇化率' };
                var unitMap  = { gdp_per_capita: '元', population: '人', urban_rate: '%' };
                var disp = fn === 'population' ? (val/10000).toFixed(1)+'万' : val.toLocaleString();
                layer.bindTooltip('<b>' + f.properties.name + '</b><br>' + (labelMap[fn]||fn) + ': ' + disp + (unitMap[fn]||''), { sticky: true });
            }
        }).addTo(map);

        map.fitBounds(choroplethLayer.getBounds(), { padding: [30, 30] });
        addChoroplethLegend(labels, scheme, fn);
    }).catch(function(e) { console.error('分级设色加载失败:', e); });
}

function switchChoroplethField(field) {
    if (field === currentChoroplethField) return;
    loadChoroplethMap(field);
}

function addChoroplethLegend(labels, colors, field) {
    var map = getLeafletMap(); if (!map) return;
    if (choroplethLegend) map.removeControl(choroplethLegend);
    var titles = { gdp_per_capita: '人均GDP', population: '常住人口', urban_rate: '城镇化率' };
    choroplethLegend = L.control({ position: 'bottomright' });
    choroplethLegend.onAdd = function() {
        var div = L.DomUtil.create('div', 'legend');
        div.innerHTML = '<div class="legend-title">' + (titles[field]||field) + ' 分级设色</div>' +
            labels.map(function(l, i) { return '<div class="legend-item"><span class="legend-swatch" style="background:' + colors[i] + ';"></span><span>' + l + '</span></div>'; }).join('') +
            '<div style="margin-top:6px;font-size:10px;color:#999;">配色：顺序色带(Sequential)<br>浅→深 表示数值递增</div>';
        return div;
    };
    choroplethLegend.addTo(map);
}

function updateChoroplethInfo(f) {
    var el = document.getElementById('choropleth-info'); if (!el) return;
    var p = f.properties;
    el.innerHTML = '<h3 style="margin:0 0 8px;">📊 ' + p.name + '</h3>' +
        '<table style="width:100%;font-size:12px;">' +
        '<tr><td style="color:#666;">常住人口</td><td style="font-weight:600;">' + (p.population/10000).toFixed(1) + ' 万人</td></tr>' +
        '<tr><td style="color:#666;">人均GDP</td><td style="font-weight:600;">' + p.gdp_per_capita.toLocaleString() + ' 元</td></tr>' +
        '<tr><td style="color:#666;">面积</td><td style="font-weight:600;">' + p.area_km2.toFixed(1) + ' km²</td></tr>' +
        '<tr><td style="color:#666;">城镇化率</td><td style="font-weight:600;">' + p.urban_rate + '%</td></tr></table>';
    var panel = document.getElementById('choropleth-info-panel');
    if (panel) panel.classList.add('visible');
}

function clearChoropleth() {
    var map = getLeafletMap();
    if (choroplethLayer && map) map.removeLayer(choroplethLayer);
    if (choroplethLegend && map) map.removeControl(choroplethLegend);
    choroplethLayer = null;
    choroplethLegend = null;
}
