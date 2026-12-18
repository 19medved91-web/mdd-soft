window.medvedG502WebEffects = (() => {
  const normalModes = [
    ["off", "Выкл.", "M12 2v10M6.5 5a9 9 0 1 0 11 0"],
    ["fixed", "Постоянный цвет", "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM12 2v3m0 14v3M2 12h3m14 0h3m-17-7 2 2m10 10 2 2m0-14-2 2M7 17l-2 2"],
    ["cycle", "Смена цветов", "M2 18a10 10 0 0 1 20 0M6 18a6 6 0 0 1 12 0m-8 0a2 2 0 0 1 4 0"],
    ["breathing", "Пульсация", "M2 12h5l3-7 4 14 3-7h5"],
    ["screen", "Цвет экрана", "M4 4h16q2 0 2 2v9q0 2-2 2H4q-2 0-2-2V6q0-2 2-2ZM12 17v4m-5 0h10"],
  ];
  const musicModes = [
    ["equalizer", "Эквалайзер", "M3 19V9m6 10V4m6 15v-7m6 7V7"],
    ["wave", "Звуковая волна", "M2 12h3l3-7 4 14 4-14 3 7h3"],
    ["bass", "Пульсация басов", "M19 12a7 7 0 1 1-14 0 7 7 0 0 1 14 0m-4 0a3 3 0 1 1-6 0 3 3 0 0 1 6 0"],
    ["beat", "Вспышки в такт", "M14 2 4 14h7l-1 8 10-12h-7z"],
    ["spectrum", "Спектр частот", "M2 13v-2m4 6V7m4 14V3m4 13V8m4 11V5m4 9v-4"],
    ["pulse", "Импульс от центра", "M5 5a10 10 0 0 0 0 14m14 0a10 10 0 0 0 0-14M8 8a6 6 0 0 0 0 8m8 0a6 6 0 0 0 0-8m-4 4v.1"],
    ["fisheye", "Рыбий глаз", "M2 12Q12 -2 22 12Q12 26 2 12ZM16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0M10 12q0-2 2-2"],
    ["mirror", "Зеркальный спектр", "M1 12h22M4 10v4m4-8v12m4-15v18m4-13v8m4-7v6"],
    ["burst", "Взрыв", "M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2M12 7l1.5 3.5L17 12l-3.5 1.5L12 17l-1.5-3.5L7 12l3.5-1.5Z"],
  ];
  const zones = [
    ["M165 146l4 -6 m-3 15 4 -6 m-3 15 4 -6", "g502-lit"],
    ["M206 190a15 15 0 1 0 0 30v-7a8 8 0 1 1 0-16z M207 201h10q2 0 2 2v13h-7v-8h-5z", "g502-lit solid"],
  ];
  const musicPoints = [
    { x: .35, y: .29, row: 1, aspect: 1 },
    { x: .64, y: .72, row: 4, aspect: 1 },
  ];

  function effectGrid(modes, attribute, title, columns) {
    const buttons = modes.map(([id, label, icon]) =>
      '<button type="button" class="effect" ' + attribute + '="' + id + '">' +
        '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="' + icon + '"/></svg>' +
        '<span>' + label + '</span></button>').join("");
    return '<div class="effect-grid g502-effect-grid" data-columns="' + columns +
      '" role="group" aria-label="' + title + '">' + buttons + '</div>';
  }

  function range(attribute, name, label, min = 0, max = 100) {
    return '<label class="g502-effect-range"><span>' + label + '</span><input type="range" min="' + min +
      '" max="' + max + '" ' + attribute + '="' + name + '"><output></output></label>';
  }

  function color(attribute, field, label) {
    return '<label class="g502-effect-range"><span>' + label + '</span><input type="color" ' +
      attribute + '="' + field + '"></label>';
  }

  function selectCards(cards, field, value) {
    for (const card of cards) {
      const selected = card.dataset[field] === value;
      card.classList.toggle("active", selected);
      card.setAttribute("aria-pressed", String(selected));
    }
  }

  function create() {
    const normal = { effect: "fixed", color: "#2387ff", brightness: 85, speed: 55 };
    const music = {
      enabled: true, mode: "equalizer", color: "#ffb400", rainbow: true, brightness: 100,
      speed: 4, sensitivity: 50, background: "#2582ff", backgroundRainbow: false, backgroundBrightness: 0,
    };
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    let activeTab = "effects";
    let workspace, panel, tabs, diagram, lights, sample;
    let timer, startedAt;

    function clearZoneStyles() {
      for (const light of lights) {
        light.style.removeProperty("--zone-light");
        light.style.removeProperty("--mouse-light-intensity");
      }
    }

    function drawSample(time) {
      const elapsed = Math.max(0, time - startedAt);
      if (activeTab === "effects") {
        const hue = 207 + 115 * Math.sin(elapsed / 2200);
        const tone = "hsl(" + hue.toFixed(1) + " 75% 62%)";
        sample.style.setProperty("--demo-screen-color", tone);
        diagram.style.setProperty("--zone-light", tone);
        return;
      }
      const preview = window.medvedMusicPreview;
      const frame = preview.sampleAt(elapsed * (.45 + music.speed * .17), music.sensitivity);
      const hue = Math.round(elapsed / 11) % 360;
      lights.forEach((light, index) => {
        const power = music.enabled ? preview.intensity(music.mode, musicPoints[index], frame) : 0;
        const lit = power * music.brightness / 100;
        const bg = music.enabled ? music.backgroundBrightness / 100 : 0;
        const tint = music.rainbow ? "hsl(" + ((hue + index * 75) % 360) + " 88% 55%)" : music.color;
        const background = music.backgroundRainbow ? "hsl(" + ((hue + 145) % 360) + " 75% 57%)" : music.background;
        const mix = lit + bg ? Math.round(lit / (lit + bg) * 100) : 0;
        light.style.setProperty("--zone-light", "color-mix(in srgb, " + tint + " " + mix + "%, " + background + ")");
        light.style.setProperty("--mouse-light-intensity", Math.min(1, lit + bg));
      });
    }

    function updateAnimation(reset = false) {
      clearInterval(timer);
      if (reset) startedAt = performance.now();
      const showingScreen = activeTab === "effects" && normal.effect === "screen";
      const showingMusic = activeTab === "music" && window.medvedMusicPreview;
      if (!showingScreen && !showingMusic) return;
      drawSample(performance.now());
      if (reducedMotion.matches || (showingMusic && !music.enabled)) return;
      timer = setInterval(() => {
        if (!document.hidden) drawSample(performance.now());
      }, 50);
    }

    function render() {
      diagram.dataset.mouseEffect = activeTab === "effects" ? normal.effect : "music";
      diagram.style.setProperty("--zone-light", normal.effect === "cycle" ? "#ff2638" : normal.color);
      diagram.style.setProperty("--mouse-light-duration", (1 + (100 - normal.speed) * .07) + "s");
      diagram.style.setProperty("--mouse-light-intensity", normal.effect === "off" ? 0 : normal.brightness / 100);
      clearZoneStyles();
      for (const tab of tabs) {
        const selected = tab.dataset.lightTab === activeTab;
        tab.classList.toggle("active", selected);
        tab.setAttribute("aria-selected", String(selected));
        tab.tabIndex = selected ? 0 : -1;
      }
      panel.closest('[role="tabpanel"]').setAttribute("aria-labelledby", tabs.find(tab => tab.dataset.lightTab === activeTab).id);
      panel.querySelector("[data-demo-g502-normal]").hidden = activeTab !== "effects";
      panel.querySelector("[data-demo-g502-music]").hidden = activeTab !== "music";
      selectCards(panel.querySelectorAll("[data-demo-mouse-effect]"), "demoMouseEffect", normal.effect);
      selectCards(panel.querySelectorAll("[data-demo-mouse-music-mode]"), "demoMouseMusicMode", music.mode);
      sample.hidden = normal.effect !== "screen";
      for (const input of panel.querySelectorAll("[data-demo-mouse-control]")) {
        const field = input.dataset.demoMouseControl;
        input.value = normal[field];
        const row = input.closest("label");
        row.hidden = normal.effect === "off" ||
          (field === "color" && !["fixed", "breathing"].includes(normal.effect)) ||
          (field === "speed" && !["cycle", "breathing"].includes(normal.effect));
        const output = row.querySelector("output");
        if (output) output.value = normal[field] + "%";
      }
      for (const input of panel.querySelectorAll("[data-demo-mouse-music-control]")) {
        const field = input.dataset.demoMouseMusicControl;
        if (input.type === "checkbox") input.checked = music[field];
        else input.value = music[field];
        const output = input.closest("label").querySelector("output");
        if (output) output.value = music[field] + (field === "speed" ? " / 6" : "%");
      }
      panel.querySelector('[data-demo-mouse-music-control="color"]').disabled = music.rainbow;
      panel.querySelector('[data-demo-mouse-music-control="background"]').disabled = music.backgroundRainbow;
    }

    function selectTab(value) {
      activeTab = value;
      render();
      updateAnimation(true);
    }

    function onClick(event) {
      const button = event.target.closest("button");
      if (!button) return;
      const { lightTab, demoMouseEffect, demoMouseMusicMode } = button.dataset;
      if (tabs.includes(button)) {
        selectTab(lightTab);
        return;
      }
      if (demoMouseEffect) normal.effect = demoMouseEffect;
      else if (demoMouseMusicMode) music.mode = demoMouseMusicMode;
      else return;
      render();
      updateAnimation(true);
    }

    function onInput(event) {
      const input = event.target;
      const normalField = input.dataset.demoMouseControl;
      const musicField = input.dataset.demoMouseMusicControl;
      if (!normalField && !musicField) return;
      const value = input.type === "checkbox" ? input.checked : input.type === "range" ? input.valueAsNumber : input.value;
      if (normalField) normal[normalField] = value;
      else music[musicField] = value;
      render();
      updateAnimation();
    }

    function onKeydown(event) {
      const index = tabs.indexOf(event.target);
      if (index < 0 || !["ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : (index + 1) % tabs.length;
      selectTab(tabs[next].dataset.lightTab);
      tabs[next].focus();
    }

    function onMotionChange() {
      updateAnimation();
    }

    function mount(viewBody) {
      unmount();
      workspace = viewBody.querySelector("[data-light-workspace]");
      diagram = workspace.querySelector("[data-light-diagram]");
      panel = workspace.querySelector("[data-lights-panel]");
      viewBody.querySelector("[data-model-card] [data-status]").textContent = "Предпросмотр";
      viewBody.querySelector("[data-model-card] [data-read]").hidden = true;
      const portrait = viewBody.querySelector("[data-portrait] svg").cloneNode(true);
      portrait.classList.add("g502-light-diagram");
      lights = zones.map(([path, className]) => {
        const light = document.createElementNS(portrait.namespaceURI, "path");
        light.setAttribute("d", path);
        light.setAttribute("class", className);
        portrait.append(light);
        return light;
      });
      diagram.innerHTML = "<h3>Предпросмотр</h3>";
      diagram.append(portrait);
      panel.innerHTML =
        '<section data-demo-g502-normal><h3>Эффекты подсветки</h3>' +
          effectGrid(normalModes, "data-demo-mouse-effect", "Эффекты подсветки", 2) +
          color("data-demo-mouse-control", "color", "Цвет эффекта") +
          range("data-demo-mouse-control", "brightness", "Яркость") +
          range("data-demo-mouse-control", "speed", "Скорость") +
          '<div data-demo-mouse-screen hidden><span>Цвет тестового кадра</span></div></section>' +
        '<section data-demo-g502-music hidden><h3>Музыкальные эффекты</h3>' +
          '<label class="g502-demo-check"><input type="checkbox" data-demo-mouse-music-control="enabled"> Включить предпросмотр</label>' +
          effectGrid(musicModes, "data-demo-mouse-music-mode", "Музыкальный эффект", 3) +
          color("data-demo-mouse-music-control", "color", "Цвет эффекта") +
          '<label class="g502-demo-check"><input type="checkbox" data-demo-mouse-music-control="rainbow"> Все цвета эффекта</label>' +
          range("data-demo-mouse-music-control", "brightness", "Яркость") +
          range("data-demo-mouse-music-control", "sensitivity", "Чувствительность") +
          range("data-demo-mouse-music-control", "speed", "Скорость", 1, 6) +
          color("data-demo-mouse-music-control", "background", "Цвет фона") +
          '<label class="g502-demo-check"><input type="checkbox" data-demo-mouse-music-control="backgroundRainbow"> Все цвета фона</label>' +
          range("data-demo-mouse-music-control", "backgroundBrightness", "Яркость фона") +
          '<p class="hint">Предпросмотр на примере аудиосигнала.</p></section>';
      sample = panel.querySelector("[data-demo-mouse-screen]");
      const tablist = workspace.querySelector('[role="tablist"]');
      tabs = [...tablist.querySelectorAll("[data-light-tab]")].filter(tab => {
        if (tab.dataset.lightTab === "advanced") {
          tab.hidden = true;
          return false;
        }
        tab.disabled = false;
        tab.removeAttribute("aria-disabled");
        return true;
      });
      workspace.querySelector("[data-unread-lights]").hidden = true;
      for (const element of [workspace, tablist, panel.parentElement, panel]) element.hidden = false;
      workspace.addEventListener("click", onClick);
      workspace.addEventListener("input", onInput);
      workspace.addEventListener("keydown", onKeydown);
      reducedMotion.addEventListener("change", onMotionChange);
      selectTab(activeTab);
    }

    function unmount() {
      if (!workspace) return;
      clearInterval(timer);
      workspace.removeEventListener("click", onClick);
      workspace.removeEventListener("input", onInput);
      workspace.removeEventListener("keydown", onKeydown);
      reducedMotion.removeEventListener("change", onMotionChange);
      workspace = null;
      panel = null;
      diagram = null;
      tabs = null;
      lights = null;
      sample = null;
    }

    return { mount, unmount };
  }

  return { create };
})();
