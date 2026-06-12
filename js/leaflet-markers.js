/**
 * Leaflet POI标注模块
 * 对应实验要求 (1)：
 * - 添加多类型 POI 标注（自定义图标 + Popup + Tooltip）（承接第09讲练习1）
 * - 使用DivIcon实现分类emoji图标
 */

let poiMarkers = [];
let poiClusterGroup = null;

/**
 * 加载POI数据并添加到地图
 * 使用DivIcon自定义图标（不同分类不同emoji和颜色）
 * 每个标注绑定Popup和Tooltip
 */
function loadPOIMarkers() {
    const map = getLeafletMap();
    if (!map) return;

    // 清除现有标注
    clearPOIMarkers();

    fetch('data/pois.geojson?v=4')
        .then(response => response.json())
        .then(data => {
            poiMarkers = data.features.map(feature => {
                const props = feature.properties;
                const coords = feature.geometry.coordinates;
                const iconConfig = POI_ICONS[props.category] || { emoji: '📍', color: '#666' };

                // 创建自定义DivIcon
                const icon = L.divIcon({
                    html: `<div style="
                        background: ${iconConfig.color};
                        color: #fff;
                        width: 30px;
                        height: 30px;
                        border-radius: 50% 50% 50% 0;
                        transform: rotate(-45deg);
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        box-shadow: 0 2px 6px rgba(0,0,0,0.3);
                        border: 2px solid #fff;
                        font-size: 14px;
                    "><span style="transform: rotate(45deg);">${iconConfig.emoji}</span></div>`,
                    iconSize: [30, 30],
                    iconAnchor: [15, 30],
                    popupAnchor: [0, -30],
                    className: ''
                });

                // 创建Marker
                const marker = L.marker([coords[1], coords[0]], { icon: icon });

                // 绑定Tooltip（悬停显示）
                marker.bindTooltip(`<b>${props.name}</b><br>${props.category} · ⭐${props.rating}`, {
                    direction: 'top',
                    offset: [0, -32],
                    className: 'poi-tooltip'
                });

                // 绑定Popup（点击显示详细信息）
                marker.bindPopup(`
                    <div style="min-width:200px;">
                        <h3 style="margin:0 0 4px;font-size:15px;">${iconConfig.emoji} ${props.name}</h3>
                        <div style="display:flex;gap:8px;margin-bottom:6px;">
                            <span style="background:${iconConfig.color};color:#fff;padding:2px 8px;border-radius:10px;font-size:11px;">${props.category}</span>
                            <span style="color:#f59e0b;">⭐ ${props.rating}</span>
                        </div>
                        <p style="margin:0;font-size:13px;color:#555;">${props.desc}</p>
                        <p style="margin:6px 0 0;font-size:11px;color:#999;">坐标: ${coords[1].toFixed(4)}, ${coords[0].toFixed(4)}</p>
                    </div>
                `, { maxWidth: 280 });

                marker.addTo(map);
                return marker;
            });

            console.log(`已加载 ${poiMarkers.length} 个POI标注`);
        })
        .catch(err => console.error('加载POI数据失败:', err));
}

/**
 * 清除所有POI标注
 */
function clearPOIMarkers() {
    const map = getLeafletMap();
    poiMarkers.forEach(marker => {
        if (map) map.removeLayer(marker);
    });
    poiMarkers = [];
}

/**
 * 按分类过滤POI标注
 * @param {string} category - POI分类名称，null表示显示全部
 */
function filterPOIByCategory(category) {
    poiMarkers.forEach(marker => {
        const popupContent = marker.getPopup().getContent();
        if (!category || popupContent.includes(category)) {
            marker.addTo(getLeafletMap());
        } else {
            getLeafletMap().removeLayer(marker);
        }
    });
}

/**
 * 飞入到指定POI
 * @param {string} name - POI名称
 */
function flyToPOI(name) {
    const marker = poiMarkers.find(m => {
        const content = m.getPopup().getContent();
        return content.includes(name);
    });
    if (marker) {
        const map = getLeafletMap();
        map.flyTo(marker.getLatLng(), 17, { duration: 1.5 });
        marker.openPopup();
    }
}
