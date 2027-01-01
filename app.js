(() => {
  "use strict";

  const STORAGE_KEYS = {
    visited: "fk_trip_visited_v1",
    checklist: "fk_trip_checklist_v1",
    customPlaces: "fk_trip_custom_places_v1",
    overrides: "fk_trip_place_overrides_v1"
  };

  const state = {
    activeTab: "places", // places | itinerary | checklist
    mobileView: "map", // map | places | itinerary | checklist
    activeCategory: "all",
    activeDayFilter: null, // null or index 0..5 of window.ITINERARY
    activeRegion: "fukuoka",
    searchQuery: "",
    sortByDistance: false,
    selectedPlaceId: null,
    userLoc: null, // { lat, lng }
    watchId: null,
    tileMode: "osm", // osm | satellite
    pickingOnMap: false,
    visited: loadJson(STORAGE_KEYS.visited, {}),
    checklist: loadJson(STORAGE_KEYS.checklist, {}),
    customPlaces: loadJson(STORAGE_KEYS.customPlaces, []),
    overrides: loadJson(STORAGE_KEYS.overrides, {})
  };

  const SURVIVAL_PHRASES = [
    { ko: "흡연구역이 어디인가요?", jp: "喫煙所はどこですか？", read: "키츠엔죠와 도코데스카?" },
    { ko: "2명입니다. 예약했습니다.", jp: "2名です。予約しています。", read: "니메이데스. 요야쿠 시테이마스." },
    { ko: "면세(택스프리) 환급 절차 부탁드려요.", jp: "免税の手続きをお願いします。", read: "멘제이노 테츠즈키오 오네가이시마스." },
    { ko: "계산 부탁드립니다. 카드 되나요?", jp: "お会計お願いします。カードは使えますか？", read: "오카이케이 오네가이시마스. 카도와 츠카에마스카?" },
    { ko: "한국어 메뉴판이 있나요?", jp: "韓国語のメニューはありますか？", read: "칸코쿠고노 메뉴와 아리마스카?" },
    { ko: "체크인 전/후 짐 좀 맡길 수 있나요?", jp: "荷物を預かってもらえますか？", read: "니모츠오 아즈캇테 모라에마스카?" },
    { ko: "실례합니다, 여기까지 가주세요. (택시)", jp: "すみません、ここまでお願いします。", read: "스미마센, 코코마데 오네가이시마스." },
    { ko: "화장실은 어디인가요?", jp: "お手洗いはどこですか？", read: "오테아라이와 도코데스카?" }
  ];

  let map;
  let tileLayer;
  let userMarker = null;
  let userCircle = null;
  let dayRouteLine = null;
  const markers = new Map();
  let deferredInstallPrompt = null;

  // ================= HELPERS =================
  function loadJson(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch {
      return fallback;
    }
  }

  function saveJson(key, val) {
    try {
      localStorage.setItem(key, JSON.stringify(val));
    } catch {
      // Ignore quota errors
    }
  }

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  let toastTimer = null;
  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2400);
  }

  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const toRad = (d) => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLng = toRad(lng2 - lng1);
    const a =
      Math.sin(dLat / 2) ** 2 +
      Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function formatDist(km) {
    if (km == null || Number.isNaN(km)) return "";
    return km < 1 ? `${Math.round(km * 1000)}m` : `${km.toFixed(1)}km`;
  }

  function getDistanceOrigin() {
    if (state.userLoc) return { ...state.userLoc, label: "내 위치" };
    // Fallback to Minoshima Airbnb when viewing from Korea
    const stay = getAllPlaces().find((p) => p.id === "stay-minoshima");
    if (stay) return { lat: stay.lat, lng: stay.lng, label: "미노시마 숙소" };
    return { lat: 33.5902, lng: 130.4017, label: "후쿠오카" };
  }

  function getAllPlaces() {
    const base = window.DEFAULT_PLACES.map((p) => {
      const ov = state.overrides[p.id];
      return ov ? { ...p, ...ov } : p;
    });
    return [...base, ...state.customPlaces];
  }

  function getDayPlaceIds(dayIdx) {
    if (dayIdx == null || !window.ITINERARY[dayIdx]) return null;
    const ids = [];
    window.ITINERARY[dayIdx].items.forEach((it) => {
      if (it.placeId && !ids.includes(it.placeId)) ids.push(it.placeId);
    });
    return ids;
  }

  function getFilteredPlaces() {
    const q = state.searchQuery.trim().toLowerCase();
    const origin = getDistanceOrigin();
    const dayIds = getDayPlaceIds(state.activeDayFilter);

    let list = getAllPlaces().filter((p) => {
      if (dayIds && !dayIds.includes(p.id)) {
        return false;
      }
      if (!dayIds && state.activeCategory !== "all" && p.category !== state.activeCategory) {
        return false;
      }
      if (q) {
        const hay = `${p.name} ${p.jpName} ${p.address} ${p.menu} ${p.tips} ${p.day}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    if (dayIds) {
      list.sort((a, b) => dayIds.indexOf(a.id) - dayIds.indexOf(b.id));
    }

    list = list.map((p) => ({
      ...p,
      _distKm: haversineKm(origin.lat, origin.lng, p.lat, p.lng),
      _distFrom: origin.label
    }));

    if (state.sortByDistance) {
      list.sort((a, b) => a._distKm - b._distKm);
    }
    return list;
  }

  function isUnfoldedLayout() {
    return window.innerWidth >= 680;
  }

  function parseCoordsInput(raw) {
    const text = String(raw || "").trim();
    // Google Maps @lat,lng
    const atMatch = text.match(/@(-?\d+\.\d+),\s*(-?\d+\.\d+)/);
    if (atMatch) return { lat: parseFloat(atMatch[1]), lng: parseFloat(atMatch[2]) };
    // Google Maps !3dLAT!4dLNG
    const dMatch = text.match(/!3d(-?\d+\.\d+)!4d(-?\d+\.\d+)/);
    if (dMatch) return { lat: parseFloat(dMatch[1]), lng: parseFloat(dMatch[2]) };
    // Plain "lat, lng" or "lat lng"
    const plain = text.match(/(-?\d+\.\d+)[,\s]+(-?\d+\.\d+)/);
    if (plain) return { lat: parseFloat(plain[1]), lng: parseFloat(plain[2]) };
    return null;
  }

  // ================= MAP SETUP =================
  function initMap() {
    const initRegion = window.REGIONS.fukuoka;
    map = L.map("map", {
      center: initRegion.center,
      zoom: initRegion.zoom,
      zoomControl: false
    });

    L.control.zoom({ position: "bottomright" }).addTo(map);
    setTileLayer("osm");

    map.on("click", (e) => {
      if (state.pickingOnMap) {
        const lat = e.latlng.lat.toFixed(6);
        const lng = e.latlng.lng.toFixed(6);
        document.getElementById("fCoords").value = `${lat}, ${lng}`;
        state.pickingOnMap = false;
        document.getElementById("placeModal").classList.add("open");
        showToast("지도 좌표가 입력되었습니다!");
      }
    });

    // Crucial for Galaxy Z Fold 8 live fold/unfold transitions
    let resizeTimer = null;
    window.addEventListener("resize", () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        syncMobileVisibility();
        map.invalidateSize();
      }, 150);
    });
  }

  function setTileLayer(mode) {
    state.tileMode = mode;
    if (tileLayer) map.removeLayer(tileLayer);

    if (mode === "satellite") {
      tileLayer = L.tileLayer(
        "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
        {
          maxZoom: 19,
          attribution: "&copy; Esri"
        }
      );
    } else {
      tileLayer = L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: "&copy; OpenStreetMap contributors"
      });
    }
    tileLayer.addTo(map);
  }

  function createPinIcon(place, isSelected, isVisited) {
    const cat = window.CATEGORIES[place.category] || window.CATEGORIES.custom;
    const classes = ["custom-pin"];
    if (isSelected) classes.push("selected");
    if (isVisited) classes.push("visited");

    return L.divIcon({
      className: "custom-pin-wrapper",
      html: `<div class="${classes.join(" ")}" style="background:${cat.color}"><span>${cat.emoji}</span></div>`,
      iconSize: [36, 36],
      iconAnchor: [18, 36]
    });
  }

  function renderMarkers() {
    const visible = getFilteredPlaces();
    const visibleIds = new Set(visible.map((p) => p.id));

    for (const [id, marker] of markers.entries()) {
      if (!visibleIds.has(id)) {
        map.removeLayer(marker);
        markers.delete(id);
      }
    }

    visible.forEach((place) => {
      const isSelected = state.selectedPlaceId === place.id;
      const isVisited = !!state.visited[place.id];
      const icon = createPinIcon(place, isSelected, isVisited);

      if (markers.has(place.id)) {
        const m = markers.get(place.id);
        m.setLatLng([place.lat, place.lng]);
        m.setIcon(icon);
        m.setZIndexOffset(isSelected ? 1000 : place.category === "stay" ? 500 : 0);
      } else {
        const m = L.marker([place.lat, place.lng], {
          icon,
          zIndexOffset: isSelected ? 1000 : place.category === "stay" ? 500 : 0
        })
          .addTo(map)
          .on("click", () => selectPlace(place.id, true));

        m.bindTooltip(place.name.split("(")[0].trim(), {
          direction: "top",
          offset: [0, -34]
        });
        markers.set(place.id, m);
      }
    });

    // Draw dashed route line when Day filter is active
    if (dayRouteLine) {
      map.removeLayer(dayRouteLine);
      dayRouteLine = null;
    }
    const clearBtn = document.getElementById("btnClearDayFilter");
    if (state.activeDayFilter != null && visible.length >= 2) {
      const latlngs = visible.map((p) => [p.lat, p.lng]);
      dayRouteLine = L.polyline(latlngs, {
        color: "#e11d48",
        weight: 3.5,
        opacity: 0.78,
        dashArray: "8 8"
      }).addTo(map);
    }
    if (clearBtn) {
      if (state.activeDayFilter != null) {
        const d = window.ITINERARY[state.activeDayFilter];
        clearBtn.textContent = `✕ ${d.day} (${d.date}) 필터 해제`;
        clearBtn.style.display = "inline-flex";
      } else {
        clearBtn.style.display = "none";
      }
    }
  }

  // ================= UI RENDERING =================
  function renderRegionBar() {
    const bar = document.getElementById("regionBar");
    bar.innerHTML = Object.entries(window.REGIONS)
      .map(
        ([key, r]) =>
          `<button class="region-pill ${state.activeRegion === key ? "active" : ""}" data-region="${key}" type="button">${escapeHtml(r.label)}</button>`
      )
      .join("");

    bar.querySelectorAll(".region-pill").forEach((btn) => {
      btn.addEventListener("click", () => {
        const key = btn.dataset.region;
        state.activeRegion = key;
        const r = window.REGIONS[key];
        map.flyTo(r.center, r.zoom, { duration: 0.65 });
        renderRegionBar();
      });
    });
  }

  function renderCategoryChips() {
    const row = document.getElementById("categoryChips");
    const allPlaces = getAllPlaces();
    const counts = { all: allPlaces.length };
    allPlaces.forEach((p) => {
      counts[p.category] = (counts[p.category] || 0) + 1;
    });

    const items = [
      { key: "all", label: "전체", emoji: "✨", color: "#0f172a" },
      ...Object.entries(window.CATEGORIES).map(([key, c]) => ({ key, ...c }))
    ].filter((c) => c.key === "all" || (counts[c.key] || 0) > 0);

    row.innerHTML = items
      .map(
        (c) => `
      <button
        class="cat-chip ${state.activeCategory === c.key ? "active" : ""}"
        data-cat="${c.key}"
        style="--chip-color:${c.color}"
        type="button"
      >
        <span>${c.emoji}</span>
        <span>${escapeHtml(c.label)}</span>
        <span style="opacity:0.75">${counts[c.key] || 0}</span>
      </button>`
      )
      .join("");

    row.querySelectorAll(".cat-chip").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeDayFilter = null;
        state.activeCategory = btn.dataset.cat;
        renderAll();
      });
    });
  }

  function renderPanelBody() {
    const body = document.getElementById("panelBody");
    const filterBox = document.getElementById("placesFilterBox");
    filterBox.style.display = state.activeTab === "places" ? "block" : "none";

    if (state.activeTab === "places") {
      renderPlacesList(body);
    } else if (state.activeTab === "itinerary") {
      renderItinerary(body);
    } else {
      renderChecklist(body);
    }
  }

  function renderPlacesList(container) {
    const places = getFilteredPlaces();
    const origin = getDistanceOrigin();

    let html = "";

    if (!places.length) {
      html += `<div style="text-align:center;color:#64748b;padding:36px 12px;font-size:13px">조건에 맞는 장소가 없습니다.</div>`;
      container.innerHTML = html;
      return;
    }

    html += places
      .map((p) => {
        const cat = window.CATEGORIES[p.category] || window.CATEGORIES.custom;
        const isSelected = state.selectedPlaceId === p.id;
        const isVisited = !!state.visited[p.id];
        const navUrl = `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;

        return `
        <article class="place-card ${isSelected ? "selected" : ""} ${isVisited ? "visited" : ""}" data-place-id="${escapeHtml(p.id)}">
          <div class="card-top">
            <span class="cat-badge" style="color:${cat.color};background:${cat.bg}">
              ${cat.emoji} ${escapeHtml(cat.label)} · ${escapeHtml(p.day || "")}
            </span>
            <span class="dist-tag">${escapeHtml(origin.label)} ${formatDist(p._distKm)}</span>
          </div>
          <div class="card-title">${isVisited ? "✅ " : ""}${escapeHtml(p.name)}</div>
          <div class="card-jp">${escapeHtml(p.jpName || p.address)}</div>
          <div class="card-meta">🍽️ ${escapeHtml(p.menu || p.tips || "")}</div>
          ${p.warning ? `<div class="card-warn">${escapeHtml(p.warning)}</div>` : ""}
          <div class="card-quick-row">
            <a class="mini-btn nav" href="${navUrl}" target="_blank" rel="noopener" data-stop-prop="1">🧭 길찾기</a>
            ${
              p.reserveUrl
                ? `<a class="mini-btn reserve" href="${escapeHtml(p.reserveUrl)}" target="_blank" rel="noopener" data-stop-prop="1">📅 ${escapeHtml(p.reserveLabel || "예약")}</a>`
                : ""
            }
            <button class="mini-btn" data-taxi-id="${escapeHtml(p.id)}" type="button">🚕 택시카드</button>
            <button class="mini-btn ${isVisited ? "done" : ""}" data-visit-id="${escapeHtml(p.id)}" type="button">
              ${isVisited ? "✓ 방문완료" : "○ 방문체크"}
            </button>
          </div>
        </article>`;
      })
      .join("");

    container.innerHTML = html;

    container.querySelectorAll(".place-card").forEach((card) => {
      card.addEventListener("click", (e) => {
        if (e.target.closest("[data-stop-prop], [data-taxi-id], [data-visit-id]")) return;
        const id = card.dataset.placeId;
        selectPlace(id, true);
        if (!isUnfoldedLayout()) {
          setMobileView("map");
        }
      });
    });

    container.querySelectorAll("[data-taxi-id]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        openTaxiModal(btn.dataset.taxiId);
      });
    });

    container.querySelectorAll("[data-visit-id]").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        toggleVisited(btn.dataset.visitId);
      });
    });
  }

  function renderItinerary(container) {
    container.innerHTML = window.ITINERARY.map(
      (d, idx) => `
      <section class="day-card">
        <div class="day-head">
          <span class="day-pill">${escapeHtml(d.day)}</span>
          <span class="day-date">${escapeHtml(d.date)}</span>
        </div>
        <div class="day-title">${escapeHtml(d.title)}</div>
        <div style="font-size:12px;color:#64748b;margin-bottom:8px">${escapeHtml(d.summary)}</div>
        <button class="day-map-btn ${state.activeDayFilter === idx ? "active" : ""}" data-day-filter="${idx}" type="button">
          ${state.activeDayFilter === idx ? "✓ 이 날 동선 보는 중 (탭하여 해제)" : "🗺️ 이 날 동선만 지도에 보기"}
        </button>
        ${d.items
          .map(
            (it) => `
          <div class="timeline-item ${it.placeId ? "clickable" : ""}" ${it.placeId ? `data-jump-place="${escapeHtml(it.placeId)}"` : ""}>
            <span class="t-time">${escapeHtml(it.time)}</span>
            <span>${escapeHtml(it.text)} ${it.placeId ? "📍" : ""}</span>
          </div>`
          )
          .join("")}
      </section>`
    ).join("");

    container.querySelectorAll("[data-day-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const idx = parseInt(btn.dataset.dayFilter, 10);
        if (state.activeDayFilter === idx) {
          state.activeDayFilter = null;
          showToast("전체 52개 핀 표시로 돌아왔습니다.");
          renderAll();
          return;
        }
        state.activeDayFilter = idx;
        state.activeCategory = "all";
        renderAll();
        const list = getFilteredPlaces();
        if (list.length) {
          map.fitBounds(L.latLngBounds(list.map((p) => [p.lat, p.lng])).pad(0.2));
        }
        if (!isUnfoldedLayout()) setMobileView("map");
        showToast(`${window.ITINERARY[idx].day} 동선만 지도에 표시합니다!`);
      });
    });

    container.querySelectorAll("[data-jump-place]").forEach((el) => {
      el.addEventListener("click", () => {
        const id = el.dataset.jumpPlace;
        state.activeDayFilter = null;
        state.activeCategory = "all";
        renderCategoryChips();
        renderMarkers();
        selectPlace(id, true);
        if (!isUnfoldedLayout()) setMobileView("map");
      });
    });
  }

  function renderChecklist(container) {
    const doneCount = window.DEFAULT_CHECKLIST.filter((c) => state.checklist[c.id]).length;
    const total = window.DEFAULT_CHECKLIST.length;

    container.innerHTML = `
      <div class="day-card" style="background:#0f172a;color:#fff">
        <div style="font-size:13px;font-weight:800;margin-bottom:4px">✈️ 출발 전 준비 현황 (${doneCount} / ${total})</div>
        <div style="font-size:11.5px;color:#cbd5e1;line-height:1.5">
          출국: ${escapeHtml(window.TRIP_META.flightOut)}<br/>
          귀국: ${escapeHtml(window.TRIP_META.flightIn)}
        </div>
      </div>
      ${
        Array.isArray(window.TAX_FREE_GUIDE)
          ? `<div class="day-card" style="background:#fffbeb;border-color:#fde68a">
              <div style="font-size:13px;font-weight:800;color:#92400e;margin-bottom:6px">🧾 바뀐 일본 면세 절차 (2026.11.1~ 필독!)</div>
              <div style="font-size:12px;color:#78350f;line-height:1.55">
                ${window.TAX_FREE_GUIDE.map((line) => `<div style="margin-bottom:4px">${escapeHtml(line)}</div>`).join("")}
              </div>
            </div>`
          : ""
      }
      ${window.DEFAULT_CHECKLIST.map((c) => {
        const checked = !!state.checklist[c.id];
        return `
        <label class="check-item ${checked ? "checked" : ""}">
          <input type="checkbox" data-chk-id="${escapeHtml(c.id)}" ${checked ? "checked" : ""} />
          <span>${escapeHtml(c.text)}</span>
        </label>`;
      }).join("")}
    `;

    container.querySelectorAll("input[data-chk-id]").forEach((inp) => {
      inp.addEventListener("change", () => {
        state.checklist[inp.dataset.chkId] = inp.checked;
        saveJson(STORAGE_KEYS.checklist, state.checklist);
        renderChecklist(container);
      });
    });
  }

  function renderDetailCard() {
    const card = document.getElementById("detailCard");
    if (!state.selectedPlaceId) {
      card.classList.remove("open");
      return;
    }

    const place = getAllPlaces().find((p) => p.id === state.selectedPlaceId);
    if (!place) {
      card.classList.remove("open");
      return;
    }

    const cat = window.CATEGORIES[place.category] || window.CATEGORIES.custom;
    const origin = getDistanceOrigin();
    const dist = formatDist(haversineKm(origin.lat, origin.lng, place.lat, place.lng));
    const isVisited = !!state.visited[place.id];
    const isCustom = state.customPlaces.some((c) => c.id === place.id);
    const navUrl = `https://www.google.com/maps/dir/?api=1&destination=${place.lat},${place.lng}`;

    card.innerHTML = `
      <div class="detail-header">
        <span class="cat-badge" style="color:${cat.color};background:${cat.bg}">
          ${cat.emoji} ${escapeHtml(cat.label)} · ${escapeHtml(origin.label)} ${dist}
        </span>
        <button id="btnCloseDetail" class="close-btn" type="button">✕</button>
      </div>
      <div class="detail-title">${escapeHtml(place.name)}</div>
      <div class="detail-jp">${escapeHtml(place.jpName || "")}</div>
      ${place.warning ? `<div class="card-warn" style="margin:0 0 8px">${escapeHtml(place.warning)}</div>` : ""}
      <div class="detail-rows">
        ${place.hours ? `<div><strong>⏰ 영업:</strong> ${escapeHtml(place.hours)}</div>` : ""}
        ${place.phone ? `<div><strong>📞 전화:</strong> <a href="tel:${escapeHtml(place.phone.replace(/\s+/g, ""))}" style="color:#0284c7;font-weight:700">${escapeHtml(place.phone)}</a></div>` : ""}
        ${place.menu ? `<div><strong>🍽️ 추천:</strong> ${escapeHtml(place.menu)}</div>` : ""}
        ${place.tips ? `<div><strong>💡 팁:</strong> ${escapeHtml(place.tips)}</div>` : ""}
        <div><strong>📍 주소:</strong> ${escapeHtml(place.address)}</div>
      </div>
      <div class="detail-actions">
        <a class="action-btn primary" href="${navUrl}" target="_blank" rel="noopener">🧭 구글맵 길찾기</a>
        <button id="btnDetailTaxi" class="action-btn taxi" type="button">🚕 택시 기사님용</button>
        <button id="btnDetailCopy" class="action-btn" type="button">📋 주소 복사</button>
        <button id="btnDetailVisit" class="action-btn" type="button">
          ${isVisited ? "✅ 방문완료 해제" : "☑️ 방문완료 체크"}
        </button>
        ${
          place.reserveUrl
            ? `<a class="action-btn reserve full" href="${escapeHtml(place.reserveUrl)}" target="_blank" rel="noopener">📅 ${escapeHtml(place.reserveLabel || "온라인 예약 바로가기")}</a>`
            : ""
        }
        ${
          place.phone
            ? `<a class="action-btn" href="tel:${escapeHtml(place.phone.replace(/\s+/g, ""))}">📞 전화 걸기</a>`
            : ""
        }
        ${
          place.sourceUrl
            ? `<a class="action-btn" href="${escapeHtml(place.sourceUrl)}" target="_blank" rel="noopener">🔗 ${escapeHtml(place.sourceLabel || "링크 열기")}</a>`
            : ""
        }
        ${
          place.editableLocation || isCustom
            ? `<button id="btnDetailEdit" class="action-btn" type="button">✏️ 위치·정보 수정</button>`
            : ""
        }
        ${
          isCustom
            ? `<button id="btnDetailDelete" class="action-btn full" style="color:#dc2626" type="button">🗑️ 이 장소 삭제</button>`
            : ""
        }
      </div>
    `;

    card.classList.add("open");

    document.getElementById("btnCloseDetail").onclick = () => {
      state.selectedPlaceId = null;
      renderMarkers();
      renderDetailCard();
      renderPanelBody();
    };
    document.getElementById("btnDetailTaxi").onclick = () => openTaxiModal(place.id);
    document.getElementById("btnDetailCopy").onclick = () =>
      copyText(`${place.jpName ? place.jpName + " " : ""}${place.address}`, "일본어 주소 복사 완료!");
    document.getElementById("btnDetailVisit").onclick = () => toggleVisited(place.id);

    const editBtn = document.getElementById("btnDetailEdit");
    if (editBtn) editBtn.onclick = () => openPlaceModal(place);

    const delBtn = document.getElementById("btnDetailDelete");
    if (delBtn) {
      delBtn.onclick = () => {
        state.customPlaces = state.customPlaces.filter((c) => c.id !== place.id);
        saveJson(STORAGE_KEYS.customPlaces, state.customPlaces);
        state.selectedPlaceId = null;
        showToast("장소가 삭제되었습니다.");
        renderAll();
      };
    }
  }

  // ================= ACTIONS =================
  function selectPlace(id, shouldFly) {
    state.selectedPlaceId = id;
    const place = getAllPlaces().find((p) => p.id === id);
    if (place && shouldFly) {
      map.flyTo([place.lat, place.lng], Math.max(map.getZoom(), 15), { duration: 0.55 });
    }
    renderMarkers();
    renderDetailCard();
    if (state.activeTab === "places") renderPanelBody();
  }

  function toggleVisited(id) {
    if (state.visited[id]) {
      delete state.visited[id];
      showToast("방문 체크를 해제했습니다.");
    } else {
      state.visited[id] = true;
      showToast("방문 완료 체크! ✅");
    }
    saveJson(STORAGE_KEYS.visited, state.visited);
    renderMarkers();
    renderDetailCard();
    if (state.activeTab === "places") renderPanelBody();
  }

  function copyText(text, successMsg) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard
        .writeText(text)
        .then(() => showToast(successMsg))
        .catch(() => fallbackCopy(text, successMsg));
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand("copy");
      showToast(successMsg);
    } catch {
      showToast("복사에 실패했습니다.");
    }
    document.body.removeChild(ta);
  }

  function openTaxiModal(placeId) {
    const p = getAllPlaces().find((x) => x.id === placeId);
    if (!p) return;
    document.getElementById("taxiModalTitle").textContent = "🚕 택시 기사님 보여주기";
    document.getElementById("taxiJpAsk").innerHTML =
      "すみません、ここまでお願いします。<br />(실례합니다, 여기까지 부탁드립니다.)";
    document.getElementById("taxiJpName").textContent = p.jpName || p.name;
    document.getElementById("taxiJpAddr").textContent = p.address || "";
    document.getElementById("btnTaxiCopy").textContent =
      "📋 일본어 주소 복사 (카카오T · GO · 우버 붙여넣기)";
    document.getElementById("btnTaxiCopy").onclick = () =>
      copyText(`${p.jpName || ""} ${p.address || ""}`.trim(), "택시 앱 붙여넣기용 주소 복사!");
    document.getElementById("taxiModal").classList.add("open");
  }

  function openGoHomeModal() {
    const body = document.getElementById("homeModalBody");
    const todayDay = new Date().getDate();
    const isKokuraDays = todayDay >= 6 && todayDay <= 8;
    const stays = [
      { id: "stay-minoshima", label: "1/3(일) ~ 1/6(수) 후쿠오카 숙소", rec: !isKokuraDays },
      { id: "stay-kokura", label: "1/6(수) ~ 1/8(금) 고쿠라 숙소", rec: isKokuraDays }
    ];
    const all = getAllPlaces();
    body.innerHTML = stays
      .map((s) => {
        const p = all.find((x) => x.id === s.id);
        if (!p) return "";
        const navUrl = `https://www.google.com/maps/dir/?api=1&destination=${p.lat},${p.lng}`;
        return `
        <div class="home-stay-box ${s.rec ? "recommended" : ""}">
          <div style="font-size:11.5px;font-weight:800;color:#e11d48;margin-bottom:3px">${escapeHtml(s.label)} ${s.rec ? "· 오늘 숙소!" : ""}</div>
          <div style="font-size:15px;font-weight:800;margin-bottom:2px">${escapeHtml(p.name)}</div>
          <div style="font-size:12px;color:#475569;margin-bottom:10px">${escapeHtml(p.address)}</div>
          <div class="detail-actions" style="margin-top:0">
            <button class="action-btn taxi" data-home-taxi="${escapeHtml(p.id)}" type="button">🚕 기사님 보여주기</button>
            <a class="action-btn primary" href="${navUrl}" target="_blank" rel="noopener">🧭 구글맵 길찾기</a>
            <button class="action-btn full" data-home-copy="${escapeHtml(p.address)}" type="button">📋 일본어 주소 복사 (카카오T · GO 붙여넣기)</button>
          </div>
        </div>`;
      })
      .join("");

    body.querySelectorAll("[data-home-taxi]").forEach((btn) => {
      btn.onclick = () => {
        document.getElementById("homeModal").classList.remove("open");
        openTaxiModal(btn.dataset.homeTaxi);
      };
    });
    body.querySelectorAll("[data-home-copy]").forEach((btn) => {
      btn.onclick = () => copyText(btn.dataset.homeCopy, "숙소 일본어 주소 복사 완료!");
    });
    document.getElementById("homeModal").classList.add("open");
  }

  function openPhraseModal() {
    const list = document.getElementById("phraseList");
    list.innerHTML = SURVIVAL_PHRASES.map(
      (ph, idx) => `
      <div class="phrase-card" data-phrase-idx="${idx}">
        <div class="phrase-ko">${escapeHtml(ph.ko)}</div>
        <div class="phrase-jp">${escapeHtml(ph.jp)}</div>
        <div class="phrase-read">${escapeHtml(ph.read)} · 탭하면 큰 글씨</div>
      </div>`
    ).join("");

    list.querySelectorAll("[data-phrase-idx]").forEach((el) => {
      el.onclick = () => {
        const ph = SURVIVAL_PHRASES[parseInt(el.dataset.phraseIdx, 10)];
        document.getElementById("phraseModal").classList.remove("open");
        document.getElementById("taxiModalTitle").textContent = "🗣️ 일본어 카드 보여주기";
        document.getElementById("taxiJpAsk").textContent = ph.ko;
        document.getElementById("taxiJpName").textContent = ph.jp;
        document.getElementById("taxiJpAddr").textContent = ph.read;
        document.getElementById("btnTaxiCopy").textContent = "📋 일본어 문장 복사";
        document.getElementById("btnTaxiCopy").onclick = () => copyText(ph.jp, "일본어 문장 복사 완료!");
        document.getElementById("taxiModal").classList.add("open");
      };
    });
    document.getElementById("phraseModal").classList.add("open");
  }

  function openPlaceModal(existingPlace) {
    const modal = document.getElementById("placeModal");
    const title = document.getElementById("placeModalTitle");
    document.getElementById("editPlaceId").value = existingPlace ? existingPlace.id : "";
    document.getElementById("fName").value = existingPlace ? existingPlace.name : "";
    document.getElementById("fJpName").value = existingPlace ? existingPlace.jpName || "" : "";
    document.getElementById("fAddr").value = existingPlace ? existingPlace.address || "" : "";
    document.getElementById("fCategory").value = existingPlace ? existingPlace.category : "custom";
    document.getElementById("fCoords").value = existingPlace
      ? `${existingPlace.lat}, ${existingPlace.lng}`
      : "";
    document.getElementById("fMenu").value = existingPlace ? existingPlace.menu || "" : "";
    title.textContent = existingPlace ? "✏️ 장소 위치·정보 수정" : "＋ 새 장소 지도에 추가";
    modal.classList.add("open");
  }

  function toggleGps() {
    const btn = document.getElementById("btnGps");
    if (!navigator.geolocation) {
      showToast("이 브라우저는 GPS를 지원하지 않습니다.");
      return;
    }

    if (state.watchId != null) {
      navigator.geolocation.clearWatch(state.watchId);
      state.watchId = null;
      btn.classList.remove("active");
      showToast("GPS 추적을 중지했습니다.");
      return;
    }

    btn.classList.add("active");
    showToast("현재 위치를 찾는 중...");
    state.watchId = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude: lat, longitude: lng, accuracy } = pos.coords;
        const firstFix = !state.userLoc;
        state.userLoc = { lat, lng };

        if (!userMarker) {
          userMarker = L.circleMarker([lat, lng], {
            radius: 8,
            color: "#ffffff",
            weight: 3,
            fillColor: "#0284c7",
            fillOpacity: 1
          })
            .addTo(map)
            .bindTooltip("내 위치");
          userCircle = L.circle([lat, lng], {
            radius: Math.min(accuracy || 50, 300),
            color: "#0284c7",
            fillColor: "#38bdf8",
            fillOpacity: 0.16,
            weight: 1
          }).addTo(map);
        } else {
          userMarker.setLatLng([lat, lng]);
          userCircle.setLatLng([lat, lng]).setRadius(Math.min(accuracy || 50, 300));
        }

        if (firstFix) {
          map.flyTo([lat, lng], 15, { duration: 0.6 });
          showToast("내 위치 표시 완료! 🎯");
        }
        if (state.activeTab === "places") renderPanelBody();
        renderDetailCard();
      },
      () => {
        btn.classList.remove("active");
        state.watchId = null;
        showToast("위치 권한을 허용해 주세요 (HTTPS에서 작동)");
      },
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 12000 }
    );
  }

  function setMobileView(view) {
    state.mobileView = view;
    if (view !== "map") {
      state.activeTab = view;
    }
    syncMobileVisibility();
    syncTabButtons();
    renderPanelBody();
    if (view === "map") {
      setTimeout(() => map.invalidateSize(), 60);
    }
  }

  function syncMobileVisibility() {
    const panel = document.getElementById("sidePanel");
    if (isUnfoldedLayout()) {
      panel.classList.remove("mobile-visible");
    } else {
      panel.classList.toggle("mobile-visible", state.mobileView !== "map");
    }
  }

  function syncTabButtons() {
    document.querySelectorAll(".tab-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.tab === state.activeTab);
    });
    document.querySelectorAll(".mnav-btn").forEach((b) => {
      b.classList.toggle("active", b.dataset.mobileView === state.mobileView);
    });
  }

  function renderAll() {
    renderRegionBar();
    renderCategoryChips();
    renderMarkers();
    renderPanelBody();
    renderDetailCard();
    syncTabButtons();
    syncMobileVisibility();
  }

  // ================= EVENTS =================
  function bindEvents() {
    document.querySelectorAll(".tab-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.activeTab = btn.dataset.tab;
        syncTabButtons();
        renderPanelBody();
      });
    });

    document.querySelectorAll(".mnav-btn").forEach((btn) => {
      btn.addEventListener("click", () => setMobileView(btn.dataset.mobileView));
    });

    document.getElementById("searchInput").addEventListener("input", (e) => {
      state.searchQuery = e.target.value;
      renderMarkers();
      renderPanelBody();
    });

    document.getElementById("btnSortDist").addEventListener("click", (e) => {
      state.sortByDistance = !state.sortByDistance;
      e.currentTarget.classList.toggle("active", state.sortByDistance);
      renderPanelBody();
      showToast(state.sortByDistance ? "가까운 거리순 정렬" : "기본 순서 정렬");
    });

    document.getElementById("btnGps").addEventListener("click", toggleGps);

    document.getElementById("btnMapStyle").addEventListener("click", () => {
      const next = state.tileMode === "osm" ? "satellite" : "osm";
      setTileLayer(next);
      showToast(next === "satellite" ? "위성 지도 모드 🛰️" : "기본 상세 지도(OSM) 🗺️");
    });

    document.getElementById("btnFitAll").addEventListener("click", () => {
      const list = getFilteredPlaces();
      if (!list.length) return;
      const bounds = L.latLngBounds(list.map((p) => [p.lat, p.lng]));
      map.fitBounds(bounds.pad(0.15));
    });

    function openNearbyGoogleSearch(jpQuery, label) {
      const target = state.userLoc || map.getCenter();
      const lat = target.lat.toFixed(6);
      const lng = target.lng.toFixed(6);
      const url = `https://www.google.com/maps/search/${encodeURIComponent(jpQuery)}/@${lat},${lng},16z`;
      window.open(url, "_blank", "noopener");
      showToast(`${state.userLoc ? "내 현재 위치" : "현재 지도 중심"} 기준 ${label} 검색!`);
    }

    document.getElementById("btnNearbyKonbini").addEventListener("click", () => {
      openNearbyGoogleSearch("コンビニ", "주변 편의점");
    });

    document.getElementById("btnClearDayFilter").addEventListener("click", () => {
      state.activeDayFilter = null;
      renderAll();
      showToast("전체 핀 보기로 돌아왔습니다.");
    });

    document.getElementById("btnGoHome").addEventListener("click", openGoHomeModal);
    document.getElementById("btnPhrase").addEventListener("click", openPhraseModal);

    document.getElementById("btnAddPlace").addEventListener("click", () => openPlaceModal(null));

    document.getElementById("btnPickOnMap").addEventListener("click", () => {
      state.pickingOnMap = true;
      document.getElementById("placeModal").classList.remove("open");
      if (!isUnfoldedLayout()) setMobileView("map");
      showToast("지도에서 원하는 위치를 탭하세요! 📌");
    });

    document.getElementById("placeForm").addEventListener("submit", (e) => {
      e.preventDefault();
      const coords = parseCoordsInput(document.getElementById("fCoords").value);
      if (!coords) {
        showToast("좌표 형식을 확인하세요 (예: 33.5890, 130.4010 또는 구글맵 URL)");
        return;
      }
      const editId = document.getElementById("editPlaceId").value;
      const payload = {
        name: document.getElementById("fName").value.trim(),
        jpName: document.getElementById("fJpName").value.trim(),
        address: document.getElementById("fAddr").value.trim() || `${coords.lat.toFixed(5)}, ${coords.lng.toFixed(5)}`,
        category: document.getElementById("fCategory").value,
        lat: coords.lat,
        lng: coords.lng,
        menu: document.getElementById("fMenu").value.trim()
      };

      const isDefault = window.DEFAULT_PLACES.some((p) => p.id === editId);
      if (editId && isDefault) {
        state.overrides[editId] = { ...(state.overrides[editId] || {}), ...payload, warning: "" };
        saveJson(STORAGE_KEYS.overrides, state.overrides);
        showToast("숙소 위치가 업데이트되었습니다! 📍");
        selectPlace(editId, true);
      } else if (editId) {
        state.customPlaces = state.customPlaces.map((c) =>
          c.id === editId ? { ...c, ...payload } : c
        );
        saveJson(STORAGE_KEYS.customPlaces, state.customPlaces);
        showToast("장소 정보가 수정되었습니다!");
        selectPlace(editId, true);
      } else {
        const newId = `custom-${Date.now()}`;
        state.customPlaces.push({
          id: newId,
          region: coords.lat > 33.75 ? "kitakyushu" : "fukuoka",
          day: "직접 추가",
          hours: "",
          tips: "",
          warning: "",
          ...payload
        });
        saveJson(STORAGE_KEYS.customPlaces, state.customPlaces);
        showToast("새 장소가 지도에 추가되었습니다! ⭐");
        state.activeCategory = "all";
        selectPlace(newId, true);
      }

      document.getElementById("placeModal").classList.remove("open");
      renderAll();
    });

    document.querySelectorAll("[data-close-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        document.getElementById(btn.dataset.closeModal).classList.remove("open");
      });
    });

    document.querySelectorAll(".modal-backdrop").forEach((bg) => {
      bg.addEventListener("click", (e) => {
        if (e.target === bg) bg.classList.remove("open");
      });
    });

    // PWA install prompt (Chrome on Galaxy Z Fold 8)
    window.addEventListener("beforeinstallprompt", (e) => {
      e.preventDefault();
      deferredInstallPrompt = e;
      const btn = document.getElementById("btnInstall");
      btn.style.display = "inline-flex";
      btn.onclick = async () => {
        if (!deferredInstallPrompt) return;
        deferredInstallPrompt.prompt();
        await deferredInstallPrompt.userChoice;
        deferredInstallPrompt = null;
        btn.style.display = "none";
      };
    });

    if ("serviceWorker" in navigator && location.protocol.startsWith("http")) {
      navigator.serviceWorker.register("./sw.js").catch(() => {});
    }
  }

  // ================= BOOT =================
  initMap();
  bindEvents();
  renderAll();
})();
