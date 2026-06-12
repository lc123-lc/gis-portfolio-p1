/**
 * Leaflet 书签/视角定位 & 距离测量模块
 * 对应实验要求 (1)：
 * - 实现地图书签/视角定位（承接第08讲挑战1）
 * - 添加距离测量工具（承接第09讲练习2）
 */

let measureActive = false;
let measurePoints = [];
let measureMarkers = [];
let measureLine = null;
let measureTooltip = null;

/**
 * 创建书签下拉选择器
 * 点击书签后飞入到预设视角
 */
function createBookmarkControl() {
    const map = getLeafletMap();
    if (!map) return;

    const BookmarkControl = L.Control.extend({
        onAdd: function() {
            const container = L.DomUtil.create('div', 'bookmark-dropdown');
            container.innerHTML = `
                <select class="bookmark-select">
                    <option value="">📍 地图书签 - 快速定位</option>
                    ${BOOKMARKS.map((bm, i) => `
                        <option value="${i}">${bm.name} - ${bm.desc}</option>
                    `).join('')}
                </select>
            `;

            // 阻止地图事件冒泡
            L.DomEvent.disableClickPropagation(container);
            L.DomEvent.disableScrollPropagation(container);

            // 选择书签后飞入
            const select = container.querySelector('select');
            L.DomEvent.on(select, 'change', function(e) {
                const idx = parseInt(e.target.value);
                if (idx >= 0 && idx < BOOKMARKS.length) {
                    const bm = BOOKMARKS[idx];
                    map.flyTo(bm.center, bm.zoom, {
                        duration: 1.5,
                        easeLinearity: 0.25
                    });
                    // 显示临时标记
                    const tempMarker = L.marker(bm.center, {
                        icon: L.divIcon({
                            html: '<div style="font-size:24px;">📍</div>',
                            iconSize: [24, 24],
                            iconAnchor: [12, 24],
                            className: ''
                        })
                    }).addTo(map);
                    tempMarker.bindPopup(`<b>${bm.name}</b><br>${bm.desc}`, {
                        closeButton: false
                    }).openPopup();
                    setTimeout(() => map.removeLayer(tempMarker), 3000);
                }
                select.value = ''; // 重置选择
            });

            return container;
        }
    });

    new BookmarkControl({ position: 'topleft' }).addTo(map);
}

/**
 * 初始化距离测量工具
 * 点击地图添加测量点，双击完成测量
 */
function initMeasureTool() {
    const map = getLeafletMap();
    if (!map) return;

    // 创建测量结果显示div
    const measureDiv = L.DomUtil.create('div', 'measure-display');
    measureDiv.id = 'measure-display';
    const measureControl = L.control({ position: 'topleft' });
    measureControl.onAdd = function() { return measureDiv; };
    measureControl.addTo(map);

    // 测量按钮事件通过外部toggleMeasure函数触发
    map.on('click', onMeasureClick);
    map.on('dblclick', onMeasureDblClick);
    map.on('mousemove', onMeasureMouseMove);
}

/**
 * 切换测量模式
 */
function toggleMeasure() {
    measureActive = !measureActive;
    // 同步到全局 APP_STATE（main.js 中使用）
    if (typeof APP_STATE !== 'undefined') APP_STATE.measuring = measureActive;
    if (!measureActive) {
        clearMeasurement();
    }
    const display = document.getElementById('measure-display');
    if (display) {
        display.classList.toggle('visible', measureActive);
        if (!measureActive) {
            display.innerHTML = '';
        } else {
            display.innerHTML = '📏 测量模式：点击地图添加测量点，双击完成';
        }
    }
    // 同步工具栏按钮文字和样式
    const btn = document.getElementById('btn-measure');
    const label = document.getElementById('measure-label');
    if (btn) {
        if (measureActive) {
            btn.classList.add('active');
            btn.style.background = '#e53e3e';
            btn.style.color = '#fff';
            btn.style.borderColor = '#e53e3e';
        } else {
            btn.classList.remove('active');
            btn.style.background = '';
            btn.style.color = '';
            btn.style.borderColor = '';
        }
    }
    if (label) {
        label.textContent = measureActive ? '测量中...(双击结束)' : '距离测量';
    }
    return measureActive;
}

/**
 * 测量点击事件：添加测量点
 */
function onMeasureClick(e) {
    if (!measureActive) return;

    const map = getLeafletMap();
    measurePoints.push(e.latlng);

    // 添加测量点标记
    const marker = L.circleMarker(e.latlng, {
        radius: 5,
        color: '#2c7be5',
        fillColor: '#fff',
        fillOpacity: 1,
        weight: 2
    }).addTo(map);
    measureMarkers.push(marker);

    // 更新测量线
    updateMeasureLine(map);
}

/**
 * 双击完成测量
 */
function onMeasureDblClick(e) {
    if (!measureActive) return;
    L.DomEvent.stop(e);

    const map = getLeafletMap();
    measurePoints.push(e.latlng);
    const marker = L.circleMarker(e.latlng, {
        radius: 5,
        color: '#e53e3e',
        fillColor: '#fff',
        fillOpacity: 1,
        weight: 2
    }).addTo(map);
    measureMarkers.push(marker);
    updateMeasureLine(map);

    // 显示总距离
    const totalDist = calculateTotalDistance();
    const display = document.getElementById('measure-display');
    if (display) {
        display.innerHTML = `📏 总距离: ${formatDistance(totalDist)} (共${measurePoints.length}个点)`;
    }

    // 3秒后自动清除
    setTimeout(() => {
        if (measureActive) {
            clearMeasurement();
            const display = document.getElementById('measure-display');
            if (display) {
                display.innerHTML = '📏 测量模式：点击地图添加测量点，双击完成';
            }
        }
    }, 5000);
}

/**
 * 鼠标移动事件：实时预览距离
 */
function onMeasureMouseMove(e) {
    if (!measureActive || measurePoints.length === 0) return;
    const display = document.getElementById('measure-display');
    if (!display) return;

    const lastPoint = measurePoints[measurePoints.length - 1];
    const segmentDist = lastPoint.distanceTo(e.latlng);
    const totalDist = calculateTotalDistance() + segmentDist;
    display.innerHTML = `📏 当前段: ${formatDistance(segmentDist)} | 总距离: ${formatDistance(totalDist)}`;
}

/**
 * 更新测量线
 */
function updateMeasureLine(map) {
    if (measureLine) map.removeLayer(measureLine);
    if (measureTooltip) map.removeLayer(measureTooltip);

    if (measurePoints.length < 2) return;

    measureLine = L.polyline(measurePoints, {
        color: '#2c7be5',
        weight: 3,
        dashArray: '6, 8',
        opacity: 0.8
    }).addTo(map);
}

/**
 * 计算总测量距离（米）
 */
function calculateTotalDistance() {
    let total = 0;
    for (let i = 1; i < measurePoints.length; i++) {
        total += measurePoints[i - 1].distanceTo(measurePoints[i]);
    }
    return total;
}

/**
 * 清除测量状态
 */
function clearMeasurement() {
    const map = getLeafletMap();
    if (map) {
        measureMarkers.forEach(m => map.removeLayer(m));
        if (measureLine) map.removeLayer(measureLine);
        if (measureTooltip) map.removeLayer(measureTooltip);
    }
    measurePoints = [];
    measureMarkers = [];
    measureLine = null;
    measureTooltip = null;
}

/**
 * 格式化距离显示
 * @param {number} meters - 距离（米）
 */
function formatDistance(meters) {
    if (meters < 1) return '<1m';
    if (meters < 1000) return meters.toFixed(1) + ' m';
    return (meters / 1000).toFixed(2) + ' km';
}
