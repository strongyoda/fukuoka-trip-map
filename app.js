(() => {
  "use strict";

  const STORAGE_KEYS = {
    visited: "fk_trip_visited_v1",
    checklist: "fk_trip_checklist_v1",
    customPlaces: "fk_trip_custom_places_v1",
    overrides: "fk_trip_place_overrides_v1",
    fxRate: "fk_trip_fx_rate_v1",
    receipts: "fk_trip_taxfree_receipts_v1",
    vaultMemo: "fk_trip_vault_memo_v1",
    vaultImages: "fk_trip_vault_images_v1"
  };

  const state = {
    activeTab: "places", // places | itinerary | tools | checklist
    mobileView: "map", // map | places | itinerary | tools | checklist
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
    phraseSubtab: "phrase", // phrase | order
    pickedOrderIds: {},
    calcJpy: "5500",
    fxRate: loadJson(STORAGE_KEYS.fxRate, 824), // KRW per 100 JPY
    weatherData: null,
    weatherLoading: false,
    visited: loadJson(STORAGE_KEYS.visited, {}),
    checklist: loadJson(STORAGE_KEYS.checklist, {}),
    customPlaces: loadJson(STORAGE_KEYS.customPlaces, []),
    overrides: loadJson(STORAGE_KEYS.overrides, {}),
    receipts: loadJson(STORAGE_KEYS.receipts, []),
    vaultMemo: loadJson(STORAGE_KEYS.vaultMemo, ""),
    vaultImages: loadJson(STORAGE_KEYS.vaultImages, [])
  };

  const ORDER_ITEMS = [
    { id: "ord-yakisoba", ko: "야키소바 (770엔 · 모리카와 추천)", jp: "焼きそば 1つ" },
    { id: "ord-gomasaba", ko: "고마사바 참깨고등어회 (990엔)", jp: "ゴマサバ 1つ" },
    { id: "ord-gyoza", ko: "수제 교자 8개 (550엔 · 인기 1위)", jp: "手作り餃子 1つ" },
    { id: "ord-suji", ko: "소힘줄 조림 (쯔양 추천)", jp: "牛すじ煮込み 1つ" },
    { id: "ord-sundubu", ko: "순두부찌개 (990엔)", jp: "スンドゥブチゲ 1つ" },
    { id: "ord-motsu", ko: "모츠나베 2인분 (1,650엔)", jp: "もつ鍋 2人前" },
    { id: "ord-sashimi", ko: "모둠회 (2,600엔)", jp: "刺身盛り合わせ 1つ" },
    { id: "ord-steak", ko: "소고기 스테이크 (1,100엔)", jp: "牛ステーキ 1つ" },
    { id: "ord-beer2", ko: "생맥주 2잔", jp: "生ビール 2つ" },
    { id: "ord-beer1", ko: "생맥주 1잔", jp: "生ビール 1つ" },
    { id: "ord-highball", ko: "하이볼 1잔", jp: "ハイボール 1つ" },
    { id: "ord-oolong", ko: "우롱차 1잔", jp: "烏龍茶 1つ" },
    { id: "ord-noice", ko: "얼음 빼주세요", jp: "氷なしでお願いします" }
  ];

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
    } else if (state.activeTab === "tools") {
      renderTools(body);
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

  function weatherCodeToEmoji(code) {
    if (code === 0) return "☀️ 맑음";
    if (code <= 3) return "⛅ 구름";
    if (code <= 48) return "🌫️ 안개";
    if (code <= 67) return "🌧️ 비";
    if (code <= 77) return "❄️ 눈";
    if (code <= 82) return "🌦️ 소나기";
    return "🌩️ 뇌우";
  }

  async function fetchLiveWeather(force) {
    if (state.weatherLoading) return;
    if (!force && state.weatherData && Date.now() - state.weatherData.ts < 15 * 60 * 1000) return;
    state.weatherLoading = true;
    try {
      const fetchCity = async (lat, lng) => {
        const url = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lng}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FTokyo&forecast_days=2`;
        const res = await fetch(url);
        if (!res.ok) throw new Error("weather fetch failed");
        return res.json();
      };
      const [fuk, kk] = await Promise.all([
        fetchCity(33.5902, 130.4017),
        fetchCity(33.8834, 130.8751)
      ]);
      state.weatherData = { ts: Date.now(), fuk, kk };
    } catch {
      state.weatherData = state.weatherData || { error: true, ts: Date.now() };
    } finally {
      state.weatherLoading = false;
      if (state.activeTab === "tools") renderPanelBody();
    }
  }

  function compressImageToDataUrl(file, maxW) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = reject;
      reader.onload = () => {
        const img = new Image();
        img.onerror = reject;
        img.onload = () => {
          const scale = Math.min(1, maxW / img.width);
          const canvas = document.createElement("canvas");
          canvas.width = Math.round(img.width * scale);
          canvas.height = Math.round(img.height * scale);
          const ctx = canvas.getContext("2d");
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/jpeg", 0.78));
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function renderWeatherBox(label, data) {
    if (!data || !data.current || !data.daily) {
      return `<div class="weather-box"><div class="weather-city">${label}</div><div class="weather-sub" style="margin-top:6px">불러오는 중...</div></div>`;
    }
    const nowT = Math.round(data.current.temperature_2m);
    const cond = weatherCodeToEmoji(data.current.weather_code);
    const tMax = Math.round(data.daily.temperature_2m_max[0]);
    const tMin = Math.round(data.daily.temperature_2m_min[0]);
    const rain0 = data.daily.precipitation_probability_max[0] ?? 0;
    const tMax1 = Math.round(data.daily.temperature_2m_max[1]);
    const tMin1 = Math.round(data.daily.temperature_2m_min[1]);
    const rain1 = data.daily.precipitation_probability_max[1] ?? 0;
    return `
      <div class="weather-box">
        <div class="weather-city">${label} · ${cond}</div>
        <div class="weather-now">${nowT}°C</div>
        <div class="weather-sub">
          오늘 ${tMin}°/${tMax}° · 비 ${rain0}%<br/>
          내일 ${tMin1}°/${tMax1}° · 비 ${rain1}%
        </div>
      </div>`;
  }

  function renderTools(container) {
    if (!state.weatherData && !state.weatherLoading) {
      fetchLiveWeather(false);
    }

    const jpyNum = Math.max(0, parseFloat(state.calcJpy) || 0);
    const krw = Math.round((jpyNum / 100) * state.fxRate);
    const perPerson = Math.round(krw / 2);
    const estRefundJpy = Math.round(jpyNum / 11); // 10% tax inside tax-included price = price/11
    const estRefundKrw = Math.round((estRefundJpy / 100) * state.fxRate);
    const taxFreeOk = jpyNum >= 5500;
    const needMore = Math.max(0, Math.ceil(5500 - jpyNum));

    const totalReceiptJpy = state.receipts.reduce((acc, r) => acc + (r.jpy || 0), 0);
    const totalRefundKrw = Math.round(((totalReceiptJpy / 11) / 100) * state.fxRate);

    container.innerHTML = `
      <!-- 1. 실시간 날씨 -->
      <section class="tool-card">
        <div class="tool-head">
          <span class="tool-title">🌤️ 후쿠오카 · 기타큐슈 실시간 날씨</span>
          <button id="btnRefreshWeather" class="mini-btn" type="button">↻ 새로고침</button>
        </div>
        ${
          state.weatherData && state.weatherData.error
            ? `<div style="font-size:12px;color:#64748b">오프라인 상태입니다. 인터넷 연결 후 새로고침하세요.</div>`
            : `<div class="weather-grid">
                ${renderWeatherBox("후쿠오카", state.weatherData && state.weatherData.fuk)}
                ${renderWeatherBox("고쿠라·모지코", state.weatherData && state.weatherData.kk)}
              </div>`
        }
      </section>

      <!-- 2. 엔화 ↔ 원화 + 신면세 계산기 -->
      <section class="tool-card">
        <div class="tool-head">
          <span class="tool-title">💴 엔화 · 10% 신면세 계산기</span>
          <label style="font-size:11px;color:#64748b;display:inline-flex;align-items:center;gap:4px">
            100¥=
            <input id="fxRateInput" type="number" value="${escapeHtml(state.fxRate)}" style="width:58px;padding:3px 5px;border:1px solid #cbd5e1;border-radius:6px;font-size:11.5px;font-weight:700" />원
          </label>
        </div>
        <input id="calcJpyInput" class="field-input" type="number" inputmode="decimal" value="${escapeHtml(state.calcJpy)}" placeholder="엔화 금액 입력 (예: 5500)" style="font-size:16px;font-weight:800" />
        <div class="quick-amt-row">
          ${[500, 1000, 3000, 5500, 10000, 15000]
            .map((v) => `<button class="amt-chip" data-amt="${v}" type="button">¥${v.toLocaleString()}</button>`)
            .join("")}
          <button class="amt-chip" data-amt="0" type="button" style="color:#dc2626">C</button>
        </div>
        <div class="calc-result">
          <div class="calc-krw">≈ ${krw.toLocaleString()}원</div>
          <div class="calc-meta">
            👥 2인 1/N: <b>약 ${perPerson.toLocaleString()}원</b><br/>
            ${
              taxFreeOk
                ? `✅ <b>면세 가능!</b> (세금포함 ¥5,500↑) · 공항 예상 환급 약 <b>¥${estRefundJpy.toLocaleString()} (${estRefundKrw.toLocaleString()}원)</b>`
                : `🛍️ 면세 기준(¥5,500)까지 <b>¥${needMore.toLocaleString()}</b> 더 담으면 환급 가능`
            }
          </div>
        </div>
      </section>

      <!-- 3. 내 폰 전용 QR · 바우처 · 비번 보관함 -->
      <section class="tool-card">
        <div class="tool-head">
          <span class="tool-title">📂 내 QR · 예약증 · 비번 보관함</span>
          <span style="font-size:10.5px;font-weight:700;color:#059669">🔒 이 폰에만 저장</span>
        </div>
        <textarea id="vaultMemoInput" class="field-textarea" placeholder="미노시마 도어락 비번, 진에어 예약번호, 고쿠라 호텔 예약번호 등 메모 (자동 저장)">${escapeHtml(state.vaultMemo)}</textarea>
        <div style="display:flex;gap:6px;margin-top:8px">
          <input id="vaultLabelInput" class="field-input" type="text" placeholder="이름 (예: 비짓재팬QR, 요리야쇼)" style="flex:1" />
          <label class="sort-btn" style="display:inline-flex;align-items:center;cursor:pointer;background:#0f172a;color:#fff;border-color:#0f172a">
            ＋ 이미지 추가
            <input id="vaultFileInput" type="file" accept="image/*" style="display:none" />
          </label>
        </div>
        ${
          state.vaultImages.length
            ? `<div class="vault-grid">
                ${state.vaultImages
                  .map(
                    (im) => `
                  <div class="vault-item">
                    <img class="vault-thumb" src="${im.dataUrl}" alt="${escapeHtml(im.label)}" data-view-img="${escapeHtml(im.id)}" />
                    <div class="vault-foot">
                      <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escapeHtml(im.label)}</span>
                      <button class="del-x" data-del-img="${escapeHtml(im.id)}" type="button">✕</button>
                    </div>
                  </div>`
                  )
                  .join("")}
              </div>`
            : `<div style="font-size:11.5px;color:#64748b;margin-top:8px">비짓재팬웹 QR, 탑승권, 요리야 쇼 확정메일 캡처를 올려두면 출국·입장 때 1초 만에 풀스크린으로 띄울 수 있어요!</div>`
        }
      </section>

      <!-- 4. 신면세 영수증 트래커 (1/8 공항 1층 단말기용) -->
      <section class="tool-card">
        <div class="tool-head">
          <span class="tool-title">🧾 면세 영수증 트래커 (1/8 공항용)</span>
          <span style="font-size:11.5px;font-weight:800;color:#be123c">예상 환급 ~${totalRefundKrw.toLocaleString()}원</span>
        </div>
        <div style="display:flex;gap:6px">
          <input id="rcptShop" class="field-input" type="text" placeholder="매장 (예: 유니클로, 파르코)" style="flex:1.2" />
          <input id="rcptAmt" class="field-input" type="number" inputmode="numeric" placeholder="엔화(¥)" style="flex:0.8" />
          <button id="btnAddRcpt" class="sort-btn" type="button" style="background:#0f172a;color:#fff;border-color:#0f172a">추가</button>
        </div>
        ${
          state.receipts.length
            ? state.receipts
                .map(
                  (r) => `
                <div class="receipt-row">
                  <label style="display:flex;align-items:center;gap:7px;flex:1;cursor:pointer">
                    <input type="checkbox" data-rcpt-chk="${escapeHtml(r.id)}" ${r.packed ? "checked" : ""} />
                    <span style="${r.packed ? "text-decoration:line-through;opacity:0.6" : ""}">
                      <b>${escapeHtml(r.shop)}</b> · ¥${Number(r.jpy).toLocaleString()}
                    </span>
                  </label>
                  <button class="del-x" data-rcpt-del="${escapeHtml(r.id)}" type="button">✕</button>
                </div>`
                )
                .join("")
            : `<div style="font-size:11.5px;color:#64748b;margin-top:6px">쇼핑 후 매장·금액을 기록하고, 짐 쌀 때 영수증별 물건을 챙겼는지 체크하세요! (일본 내 소비 금지)</div>`
        }
      </section>

      <!-- 5. 필수 웹 런처 & 긴급 연락처 -->
      <section class="tool-card">
        <div class="tool-head">
          <span class="tool-title">🚀 원탭 여행 런처 & 긴급 전화</span>
        </div>
        <div class="launcher-grid">
          <a class="action-btn" href="https://papago.naver.com/" target="_blank" rel="noopener">📸 파파고 번역</a>
          <a class="action-btn" href="https://vjw-lp.digital.go.jp/ko/" target="_blank" rel="noopener">📱 비짓재팬웹</a>
          <a class="action-btn" href="https://www.clubjt.jp/map" target="_blank" rel="noopener">🚬 CLUB JT 흡연맵</a>
          <a class="action-btn" href="https://autoreserve.com/ko/reservations" target="_blank" rel="noopener">🤖 오토리저브 예약</a>
          <a class="action-btn" href="tel:+81927710461">🇰🇷 후쿠오카 영사관</a>
          <a class="action-btn" href="tel:+815038162787">🆘 24시 한국어 관광</a>
        </div>
        <div style="font-size:11px;color:#64748b;margin-top:8px;text-align:center">
          일본 긴급신고: 경찰 <b>110</b> · 구급/화재 <b>119</b> · 후쿠오카 영사관 +81-92-771-0461
        </div>
      </section>
    `;

    // Wire up Tools events
    document.getElementById("btnRefreshWeather").onclick = () => {
      showToast("날씨를 새로 불러오는 중...");
      fetchLiveWeather(true);
    };

    const fxInput = document.getElementById("fxRateInput");
    fxInput.addEventListener("change", () => {
      const v = parseFloat(fxInput.value);
      if (v > 100 && v < 5000) {
        state.fxRate = v;
        saveJson(STORAGE_KEYS.fxRate, v);
        renderTools(container);
      }
    });

    const calcInput = document.getElementById("calcJpyInput");
    calcInput.addEventListener("input", () => {
      state.calcJpy = calcInput.value;
      const pos = calcInput.selectionStart;
      renderTools(container);
      const next = document.getElementById("calcJpyInput");
      if (next) {
        next.focus();
        try { next.setSelectionRange(pos, pos); } catch {}
      }
    });

    container.querySelectorAll("[data-amt]").forEach((btn) => {
      btn.onclick = () => {
        const val = parseInt(btn.dataset.amt, 10);
        state.calcJpy = val === 0 ? "" : String(val);
        renderTools(container);
      };
    });

    const memoEl = document.getElementById("vaultMemoInput");
    memoEl.addEventListener("input", () => {
      state.vaultMemo = memoEl.value;
      saveJson(STORAGE_KEYS.vaultMemo, state.vaultMemo);
    });

    document.getElementById("vaultFileInput").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      const labelEl = document.getElementById("vaultLabelInput");
      const label = (labelEl.value || "").trim() || file.name.replace(/\.[^.]+$/, "");
      try {
        const dataUrl = await compressImageToDataUrl(file, 1080);
        state.vaultImages.push({ id: `img-${Date.now()}`, label, dataUrl });
        saveJson(STORAGE_KEYS.vaultImages, state.vaultImages);
        showToast(`'${label}' 보관함에 저장 완료! 🔒`);
        renderTools(container);
      } catch {
        showToast("이미지 저장에 실패했습니다. 더 작은 사진으로 시도해 주세요.");
      }
    });

    container.querySelectorAll("[data-view-img]").forEach((imgEl) => {
      imgEl.onclick = () => {
        const found = state.vaultImages.find((x) => x.id === imgEl.dataset.viewImg);
        if (!found) return;
        document.getElementById("viewerTitle").textContent = found.label;
        document.getElementById("viewerImg").src = found.dataUrl;
        document.getElementById("imageViewerModal").classList.add("open");
      };
    });

    container.querySelectorAll("[data-del-img]").forEach((btn) => {
      btn.onclick = () => {
        state.vaultImages = state.vaultImages.filter((x) => x.id !== btn.dataset.delImg);
        saveJson(STORAGE_KEYS.vaultImages, state.vaultImages);
        renderTools(container);
        showToast("이미지를 삭제했습니다.");
      };
    });

    document.getElementById("btnAddRcpt").onclick = () => {
      const shop = (document.getElementById("rcptShop").value || "").trim();
      const jpy = parseInt(document.getElementById("rcptAmt").value, 10);
      if (!shop || !jpy || jpy <= 0) {
        showToast("매장 이름과 엔화 금액을 입력하세요!");
        return;
      }
      state.receipts.push({ id: `rcpt-${Date.now()}`, shop, jpy, packed: false });
      saveJson(STORAGE_KEYS.receipts, state.receipts);
      renderTools(container);
      showToast("면세 영수증 기록 추가! 🧾");
    };

    container.querySelectorAll("[data-rcpt-chk]").forEach((inp) => {
      inp.onchange = () => {
        state.receipts = state.receipts.map((r) =>
          r.id === inp.dataset.rcptChk ? { ...r, packed: inp.checked } : r
        );
        saveJson(STORAGE_KEYS.receipts, state.receipts);
        renderTools(container);
      };
    });

    container.querySelectorAll("[data-rcpt-del]").forEach((btn) => {
      btn.onclick = () => {
        state.receipts = state.receipts.filter((r) => r.id !== btn.dataset.rcptDel);
        saveJson(STORAGE_KEYS.receipts, state.receipts);
        renderTools(container);
      };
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

  function renderPhraseModalBody() {
    const list = document.getElementById("phraseList");
    document.getElementById("subtabPhrase").classList.toggle("active", state.phraseSubtab === "phrase");
    document.getElementById("subtabOrder").classList.toggle("active", state.phraseSubtab === "order");

    if (state.phraseSubtab === "phrase") {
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
      return;
    }

    // Order board mode
    const picked = ORDER_ITEMS.filter((it) => state.pickedOrderIds[it.id]);
    list.innerHTML = `
      <div style="font-size:12px;color:#64748b;margin-bottom:8px">
        원하는 메뉴·음료를 체크하고 아래 버튼을 누르면 점원에게 보여줄 큰 일본어 주문판이 뜹니다!
      </div>
      ${ORDER_ITEMS.map((it) => {
        const isOn = !!state.pickedOrderIds[it.id];
        return `
        <div class="order-chip ${isOn ? "picked" : ""}" data-order-id="${escapeHtml(it.id)}">
          <div>
            <div style="font-weight:800">${isOn ? "☑️" : "⬜"} ${escapeHtml(it.ko)}</div>
            <div style="font-size:12px;color:#64748b;margin-left:22px">${escapeHtml(it.jp)}</div>
          </div>
        </div>`;
      }).join("")}
      <div class="detail-actions" style="margin-top:10px">
        <button id="btnClearOrder" class="action-btn" type="button">초기화</button>
        <button id="btnShowOrderCard" class="action-btn primary" type="button">🗣️ 주문판 띄우기 (${picked.length})</button>
      </div>
    `;

    list.querySelectorAll("[data-order-id]").forEach((el) => {
      el.onclick = () => {
        const id = el.dataset.orderId;
        state.pickedOrderIds[id] = !state.pickedOrderIds[id];
        renderPhraseModalBody();
      };
    });

    document.getElementById("btnClearOrder").onclick = () => {
      state.pickedOrderIds = {};
      renderPhraseModalBody();
    };

    document.getElementById("btnShowOrderCard").onclick = () => {
      const sel = ORDER_ITEMS.filter((it) => state.pickedOrderIds[it.id]);
      if (!sel.length) {
        showToast("주문할 메뉴를 1개 이상 선택하세요!");
        return;
      }
      document.getElementById("phraseModal").classList.remove("open");
      document.getElementById("taxiModalTitle").textContent = "🍺 점원에게 보여주기";
      document.getElementById("taxiJpAsk").textContent = "すみません、これをお願いします！ (이것으로 주문할게요!)";
      document.getElementById("taxiJpName").innerHTML = sel.map((s) => escapeHtml(s.jp)).join("<br/>");
      document.getElementById("taxiJpAddr").textContent = sel.map((s) => s.ko.split("(")[0].trim()).join(" · ");
      const copyStr = sel.map((s) => s.jp).join("\n");
      document.getElementById("btnTaxiCopy").textContent = "📋 주문 내역 복사";
      document.getElementById("btnTaxiCopy").onclick = () => copyText(copyStr, "일본어 주문 내역 복사 완료!");
      document.getElementById("taxiModal").classList.add("open");
    };
  }

  function openPhraseModal() {
    renderPhraseModalBody();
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
    document.getElementById("subtabPhrase").addEventListener("click", () => {
      state.phraseSubtab = "phrase";
      renderPhraseModalBody();
    });
    document.getElementById("subtabOrder").addEventListener("click", () => {
      state.phraseSubtab = "order";
      renderPhraseModalBody();
    });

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
