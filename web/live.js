// 실시간 내 위치 + 통행 불가(공사·사고) 표시. app.js 다음에 읽는다 (map, state, picking 등을 같이 쓴다).
(() => {
  const liveLayer = L.layerGroup().addTo(map);
  const closureLayer = L.layerGroup().addTo(map);
  let me = null, watchId = null, follow = true, firstFix = true, offAt = 0, wake = null, closures = [];

  // ---------- 버튼과 알림 ----------
  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "live-btn";
  btn.setAttribute("aria-label", "내 위치");
  btn.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="3.5" fill="currentColor"/><circle cx="12" cy="12" r="7.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>`;
  map.getContainer().appendChild(btn);
  L.DomEvent.disableClickPropagation(btn);

  const toast = document.createElement("div");
  toast.className = "live-toast";
  toast.hidden = true;
  map.getContainer().appendChild(toast);
  L.DomEvent.disableClickPropagation(toast);
  let toastTimer = null;
  function say(text, action) {
    toast.innerHTML = `<span>${esc(text)}</span>`;
    if (action) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = action.label;
      b.addEventListener("click", () => { toast.hidden = true; action.run(); });
      toast.appendChild(b);
    }
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, action ? 12000 : 4000);
  }

  // ---------- 내 위치 ----------
  const dotIcon = L.divIcon({ className: "live-dot", html: "<span></span>", iconSize: [22, 22], iconAnchor: [11, 11] });
  let dot = null, ring = null;

  function draw(acc) {
    if (!dot) {
      ring = L.circle(me, { radius: acc, className: "live-ring", interactive: false }).addTo(liveLayer);
      dot = L.marker(me, { icon: dotIcon, interactive: false, keyboard: false }).addTo(liveLayer);
    } else {
      glide(me, acc);
    }
  }

  // 새 위치로 순간이동하지 않고 0.8초 동안 미끄러지듯 움직인다
  let glideId = 0;
  function glide(to, acc) {
    const from = dot.getLatLng(), t0 = performance.now(), id = ++glideId;
    ring.setRadius(acc);
    const step = (t) => {
      if (id !== glideId || !dot) return;
      const k = Math.min((t - t0) / 800, 1), e = 1 - Math.pow(1 - k, 3);
      const p = [from.lat + (to[0] - from.lat) * e, from.lng + (to[1] - from.lng) * e];
      dot.setLatLng(p);
      ring.setLatLng(p);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function onPos(pos) {
    me = [pos.coords.latitude, pos.coords.longitude];
    window.liveMe = me;                    // 제보 화면 등 다른 화면도 내 위치를 쓴다
    draw(Math.min(pos.coords.accuracy || 30, 150));
    if (follow) firstFix ? map.setView(me, Math.max(map.getZoom(), 17)) : map.panTo(me, { animate: true });
    if (firstFix && app.dataset.screen === "map" && picking.length === 0) {
      picking = [me];                       // 지도 탭: 내 위치가 출발지, 다음에 누르는 곳이 도착지
      pinLayer.clearLayers();
      L.marker(me, { icon: pinIcon("start") }).addTo(pinLayer);
      $("#map-hint").textContent = "내 위치에서 출발해요. 도착할 곳을 누르세요";
    }
    firstFix = false;
    checkOffRoute();
  }

  const IOS = /iPhone|iPad|iPod/i.test(navigator.userAgent);
  const IN_APP = /KAKAOTALK|NAVER|Instagram|FBAN|FBAV|Line\/|DaumApps|everytimeApp/i.test(navigator.userAgent);
  function onErr(err) {
    if (err.code === 1) {
      say(IOS ? "위치가 막혀 있어요. 설정 → 개인정보 보호 → 위치 서비스 → Safari 웹 사이트를 '앱을 사용하는 동안'으로 바꾼 뒤 ◎를 눌러 주세요"
              : "위치가 막혀 있어요. 주소창 왼쪽 자물쇠 → 권한 → 위치를 허용한 뒤 ◎를 눌러 주세요");
      stop();
    } else if (err.code === 3) {
      say("위치를 아직 못 찾았어요. 실내라면 창가나 밖에서 다시 시도해 주세요", { label: "다시", run: () => { stop(); start(); } });
    } else {
      say("이 기기에서 위치를 가져오지 못했어요. 휴대폰 위치 서비스가 켜져 있는지 확인해 주세요");
    }
  }

  async function keepAwake() {
    try { wake = await navigator.wakeLock?.request("screen"); } catch { wake = null; }
  }
  document.addEventListener("visibilitychange", () => {
    if (watchId !== null && document.visibilityState === "visible") keepAwake();   // 다시 보면 화면 꺼짐 방지를 다시 건다
  });

  function start() {
    if (!navigator.geolocation) return say("이 기기에서는 위치를 쓸 수 없어요");
    if (!window.isSecureContext) return say("https 주소에서만 내 위치를 쓸 수 있어요");
    if (IN_APP) say("카카오톡 등 앱 안 브라우저에서는 위치가 안 될 수 있어요. 오른쪽 위 메뉴 → 'Safari/Chrome으로 열기'를 눌러 주세요");
    follow = true;
    firstFix = true;
    btn.classList.add("is-on", "is-follow");
    watchId = navigator.geolocation.watchPosition(onPos, onErr, { enableHighAccuracy: true, maximumAge: 2000, timeout: 20000 });
    keepAwake();
  }
  function stop() {
    if (watchId !== null) navigator.geolocation.clearWatch(watchId);
    watchId = null;
    me = window.liveMe = null;
    dot = ring = null;
    liveLayer.clearLayers();
    btn.classList.remove("is-on", "is-follow");
    wake?.release?.();
    wake = null;
  }

  btn.addEventListener("click", () => {
    if (watchId === null) return start();
    if (!follow && me) {                    // 지도를 움직였으면 다시 나를 따라가기
      follow = true;
      btn.classList.add("is-follow");
      return map.setView(me, Math.max(map.getZoom(), 17));
    }
    stop();
  });
  map.on("dragstart", () => { follow = false; btn.classList.remove("is-follow"); });

  // ---------- 경로를 벗어나면 다시 찾기 ----------
  function distToSegment(p, a, b) {
    const k = Math.cos((p[0] * Math.PI) / 180);
    const [px, py, ax, ay, bx, by] = [p[1] * k, p[0], a[1] * k, a[0], b[1] * k, b[0]];
    const dx = bx - ax, dy = by - ay;
    const t = dx || dy ? Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy))) : 0;
    return meters(p, [ay + t * dy, (ax + t * dx) / k]);
  }
  function distToRoute(p) {
    let best = Infinity;
    routeLayer.eachLayer((layer) => {
      if (!(layer instanceof L.Polyline) || layer.options.dashArray) return;   // 점선(출발·도착 연결선)은 빼고
      const pts = layer.getLatLngs().flat(Infinity).map((q) => [q.lat, q.lng]);
      for (let i = 1; i < pts.length; i++) best = Math.min(best, distToSegment(p, pts[i - 1], pts[i]));
    });
    return best;
  }
  function checkOffRoute() {
    if (!me || app.dataset.screen !== "route" || !state.end) return;
    const d = distToRoute(me);
    if (d === Infinity || d < 40 || Date.now() - offAt < 60000) return;
    offAt = Date.now();
    say(`경로에서 ${Math.round(d)}m 벗어났어요`, {
      label: "여기서 다시 찾기",
      run: () => { setTrip(me, "내 위치", state.end, state.endName); searchRoutes(); },
    });
  }

  // ---------- 통행 불가 (공사·사고) ----------
  const closureIcon = (type) => L.divIcon({
    className: `closure closure-${type}`,
    html: `<span>${type === "construction" ? "공사" : "통제"}</span>`,
    iconSize: [46, 26], iconAnchor: [23, 13],
  });
  function fmtSince(s) {
    if (!s) return "";
    const d = new Date(s);
    return isNaN(d) ? "" : ` · ${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}부터`;
  }
  async function loadClosures() {
    try {
      const res = await fetch("/api/closures", { cache: "no-store" });
      if (!res.ok) return;
      closures = await res.json();
    } catch { return; }
    closureLayer.clearLayers();
    for (const c of closures) {
      L.circle([c.lat, c.lon], { radius: 25, className: "closure-zone", interactive: false }).addTo(closureLayer);
      L.marker([c.lat, c.lon], { icon: closureIcon(c.type) })
        .bindPopup(`<b>지금 지나갈 수 없어요</b><br>${esc(c.label)}${fmtSince(c.since)}<br><small>Lenis가 이 곳을 피해서 안내해요</small>`)
        .addTo(closureLayer);
    }
    noteClosuresNearRoute();
  }
  function noteClosuresNearRoute() {
    if (app.dataset.screen !== "route" || !closures.length || !state.start) return;
    const near = closures.filter((c) => distToRoute([c.lat, c.lon]) < 300);
    if (near.length) say(`근처 통행 불가 ${near.length}곳을 피해서 안내해요`);
  }
  // 경로 화면에 들어올 때마다 근처 통행 불가를 알려 준다
  new MutationObserver(() => { if (app.dataset.screen === "route") setTimeout(noteClosuresNearRoute, 1500); })
    .observe(app, { attributes: true, attributeFilter: ["data-screen"] });

  // 앱을 열면 바로 내 위치를 따라간다 (권한을 이미 허용했으면 묻지 않고, 아니면 한 번 묻는다)
  start();

  loadClosures();
  setInterval(loadClosures, 30000);       // 30초마다 새로 승인된 공사·통제를 반영
})();
