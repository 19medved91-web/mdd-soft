(() => {
  const stage = document.querySelector("#stage");
  const viewPage = document.querySelector("#viewPage");
  const viewBody = document.querySelector("#viewBody");
  const viewTitle = document.querySelector("#viewTitle");
  const themeToggle = document.querySelector("#trialThemeToggle");
  const themeKey = "medved-demo-theme-preference";
  const sections = {
    keyboard: ["keyboardDevice", "home", "keys", "remap", "macros", "display"],
    mouse: ["mouseDevice", "mouseLights", "mouse", "mouseBindings", "mouseProfiles"],
    headphones: ["headphonesDevice", "headphones", "microphone", "spatial"],
    trofeo: ["trofeoDevice", "trofeoScreen", "trofeoEditor", "trofeoMusic"],
  };
  const remembered = new Map(Object.entries(sections).map(([key, views]) => [key, views[0]]));
  const templates = new Map([...document.querySelectorAll("template[data-section-markup]")]
    .map(template => [template.dataset.sectionMarkup, template]));
  const effects = {
    "Статичный": "static", "Радуга": "rainbow", "Волна": "wave", "Пульсация": "pulse",
    "Радар": "radar", "Интерактивный": "reactive", "Звёзды": "stars", "Рябь": "ripple", "Змейка": "snake",
  };
  const lightingClasses = Object.values(effects).map(effect => `fx-${effect}`);
  const keyboardPreview = stage.querySelector("#devicePanel");
  const diagrams = [...stage.querySelectorAll("#keyboard, #numpad")];
  const diagramKeys = diagrams.flatMap(diagram => [...diagram.querySelectorAll("button.key")]);
  const animatedEffects = new Set(["radar", "stars", "snake"]);
  const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
  const initialLighting = { enabled: true, effect: "Радуга", color: "#ffb400", brightness: 100, speed: 60, side: "right" };
  const lighting = { ...initialLighting };
  const mouseEffects = {
    off: ["Выкл.", "M12 2v10M6.5 5a9 9 0 1 0 11 0"],
    fixed: ["Постоянный цвет", "M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0zM12 2v3m0 14v3M2 12h3m14 0h3m-17-7 2 2m10 10 2 2m0-14-2 2M7 17l-2 2"],
    cycle: ["Смена цветов", "M2 18a10 10 0 0 1 20 0M6 18a6 6 0 0 1 12 0m-8 0a2 2 0 0 1 4 0"],
    breathing: ["Пульсация", "M2 12h5l3-7 4 14 3-7h5"],
  };
  const mouseLighting = { effect: "fixed", color: "#2387ff", brightness: 85, speed: 55 };
  // The same factory gain curves as HS5 version 1.7.32.
  const curves = {
    medved: [5.7, 3.5, -2.4, 3.9, 2.5, 0, -.3, -2.5, -.9, -5.7],
    flat: Array(10).fill(0),
    bass: [5, 4, 3, 1, 0, 0, 0, 0, 0, 0],
    vocal: [-3, -2, -1, 0, 1, 2, 3, 2, 0, -1],
    rock: [3, 2, 1, -1, -2, 0, 2, 3, 2, 1],
    pop: [1, 2, 1, 0, 1, 2, 2, 0, 1, 1],
    classical: [1, 1, 0, 0, -1, 0, 0, 1, 2, 2],
    cinema: [4, 3, 1, -1, -1, 1, 2, 1, 1, 0],
  };
  const volume = { output: 65, input: 70 };
  const muted = { output: false, input: false };
  const sound = { preset: "medved", gains: [...curves.medved] };
  const panelModes = new Set(["home", "monitor", "clock", "game", "media", "music"]);
  const trofeo = { mode: "home", editorMode: "home", brightness: 100, rotation: 0, color: "#eabe84", style: 0 };
  const exampleMetrics = { cpu: 22, cpuTemp: 47, cpuMHz: 4200, cpuPower: 42, gpu: 36, gpuTemp: 53, gpuMHz: 1950, gpuPower: 76, ram: 41 };
  const parameters = new URLSearchParams(location.search);
  const requestedDevice = parameters.get("device");
  const availableDevices = new Set(parameters.has("devices")
    ? parameters.get("devices").split(",").filter(device => Object.hasOwn(sections, device))
    : Object.keys(sections));
  const deviceButtons = [...stage.querySelectorAll("[data-device-target]")].filter(button => {
    if (availableDevices.has(button.dataset.deviceTarget)) return true;
    button.remove();
    return false;
  });
  const embedded = parameters.get("embedded") === "1" && window.parent !== window;
  if (embedded) document.documentElement.dataset.embedded = "true";
  let device = availableDevices.has(requestedDevice) ? requestedDevice : availableDevices.values().next().value;
  let view;
  let clock = "clock";
  let panelTick;
  const keyAnimations = new Map();
  const keyControlIds = ["customEffectColor", "rgbR", "rgbG", "rgbB"];
  const lightingControls = stage.querySelectorAll(`#effectGrid button[data-effect], #${keyControlIds.join(", #")}`);
  for (const control of lightingControls) {
    control.disabled = false;
    control.removeAttribute("aria-disabled");
  }
  stage.querySelector("#layerPickerTitle").textContent = "Эффект основного слоя";
  for (const key of diagramKeys) {
    // Drop captured device brightness and effect values. The demo supplies live values.
    for (const variable of ["--dur", "--durFast", "--durLong", "--durSnake", "--glow", "--glow2",
      "--previewBrightness", "--keyColor", "--hitColor", ...[12, 28, 55, 82].flatMap(level => [`--keyA${level}`, `--hitA${level}`])]) {
      key.style.removeProperty(variable);
    }
    key.classList.remove("key-override", ...lightingClasses);
  }

  function readTheme() {
    try {
      const saved = localStorage.getItem(themeKey);
      return ["light", "dark"].includes(saved) ? saved : undefined;
    } catch { return undefined; }
  }

  let preferredTheme = readTheme();

  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme;
    const light = theme === "light";
    const label = light ? "Тёмная тема" : "Светлая тема";
    themeToggle.setAttribute("aria-label", label);
    themeToggle.setAttribute("aria-pressed", String(light));
    themeToggle.title = label;
    const text = themeToggle.querySelector("span");
    if (text) text.textContent = label;
    postClockTheme();
  }

  function postClockTheme() {
    const frame = viewBody.querySelector("iframe[data-browser-clock-frame]");
    frame?.contentWindow?.postMessage({ type: "medved-site-theme", theme: document.documentElement.dataset.theme }, "*");
  }

  function renderLighting() {
    const effect = effects[lighting.effect];
    const color = lighting.color;
    const rgb = color.slice(1).match(/.{2}/g).map(group => Number.parseInt(group, 16));
    const duration = 1.4 + (100 - lighting.speed) * .046;
    const active = lighting.enabled && lighting.brightness > 0;
    const reactsToPress = active && ["reactive", "ripple"].includes(effect);
    const intensity = lighting.brightness / 100;
    for (const diagram of diagrams) {
      // The desktop ripple layout always lights a base layer. Here only the spreading press lights up.
      for (const name of lightingClasses) diagram.classList.toggle(name, effect !== "ripple" && name === `fx-${effect}`);
      diagram.dataset.previewEffect = effect;
      diagram.classList.toggle("lighting-off", !active);
      diagram.style.setProperty("--rgb", `color-mix(in srgb, ${color} ${lighting.brightness}%, var(--preview-idle-border))`);
      diagram.style.setProperty("--dur", `${duration}s`);
      diagram.style.setProperty("--durFast", `${duration * .7}s`);
      diagram.style.setProperty("--glow", `${lighting.brightness / 10}px`);
      diagram.style.setProperty("--glow2", `${lighting.brightness / 7}px`);
      diagram.style.setProperty("--previewBrightness", intensity);
      for (const percent of [12, 28, 55, 82]) {
        const opacity = percent * intensity / 100;
        const adjusted = `rgba(${rgb.join(",")},${opacity})`;
        diagram.style.setProperty(`--rgbA${percent}`, adjusted);
      }
    }
    for (const key of diagramKeys) {
      key.disabled = !reactsToPress;
      key.setAttribute("aria-disabled", String(!reactsToPress));
    }

    keyboardPreview.style.flexDirection = lighting.side === "left" ? "row-reverse" : "";
    resizeKeyboardPreview();
    if (active && animatedEffects.has(effect)) setLightingPhases(effect, duration);
    const toggle = stage.querySelector("#lightSwitch");
    toggle?.classList.toggle("on", lighting.enabled);
    toggle?.setAttribute("aria-checked", String(lighting.enabled));
    for (const [id, value] of [["bright", lighting.brightness], ["speed", lighting.speed]]) {
      const input = stage.querySelector(`#${id}`);
      const label = stage.querySelector(`#${id}Val`);
      if (input) input.value = value;
      if (label) label.textContent = `${value}%`;
    }
    const side = stage.querySelector("#numSide");
    if (side) side.value = lighting.side;
    for (const [index, channel] of ["R", "G", "B"].entries()) {
      const input = stage.querySelector(`#rgb${channel}`);
      if (input) input.value = rgb[index];
    }
    const colorPicker = stage.querySelector("#customEffectColor");
    if (colorPicker) colorPicker.value = color;
    for (const button of stage.querySelectorAll("#effectGrid [data-effect]")) {
      const selected = button.dataset.effect === lighting.effect;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    }
    const effectName = stage.querySelector("#baseLayerButton strong");
    if (effectName) effectName.textContent = lighting.effect;
    const effectIcon = stage.querySelector("#baseLayerButton [data-layer-icon]");
    if (effectIcon) effectIcon.dataset.layerIcon = lighting.effect;
    for (const swatch of stage.querySelectorAll("#swatches [data-color]")) {
      const selected = swatch.dataset.color === color;
      swatch.classList.toggle("active", selected);
      swatch.setAttribute("aria-pressed", String(selected));
    }
    const status = stage.querySelector("#syncDirtyState");
    if (status) status.textContent = reactsToPress ? "Нажмите клавиши в предпросмотре" : "Предпросмотр в браузере";
  }

  function resizeKeyboardPreview() {
    // The device rows use the native 720px keyboard, 170px NumPad and 12px gap.
    const width = keyboardPreview.clientWidth;
    if (width > 0) keyboardPreview.style.setProperty("--pair-scale", Math.min(1, width / 902));
  }

  function centerOf(key) {
    const { left, top, width, height } = key.getBoundingClientRect();
    return { x: left + width / 2, y: top + height / 2, height };
  }

  function setLightingPhases(effect, duration) {
    const positions = diagramKeys.map(centerOf);
    const left = Math.min(...positions.map(key => key.x));
    const width = Math.max(...positions.map(key => key.x)) - left || 1;
    const top = Math.min(...positions.map(key => key.y));
    const rowHeight = positions[0]?.height || 1;
    for (const [index, key] of diagramKeys.entries()) {
      const { x, y } = positions[index];
      const column = (x - left) / width;
      const row = Math.round((y - top) / rowHeight);
      const phase = effect === "stars" ? (index * 0.618034) % 1
        : effect === "snake" ? (row + (row % 2 ? 1 - column : column)) / 7
        : (column * .88 + (y - top) / rowHeight * .018) % 1;
      key.style.setProperty("--demo-effect-delay", `${-duration * (1 - phase)}s`);
    }
  }

  function cancelLightingPresses() {
    for (const animation of keyAnimations.values()) animation.cancel();
    keyAnimations.clear();
  }

  function previewLightingPress(key) {
    const ripple = lighting.effect === "Рябь";
    const origin = centerOf(key);
    const seconds = motionPreference.matches ? .2 : .38 + (100 - lighting.speed) * .007;
    const color = lighting.color;
    const intensity = lighting.brightness;
    const bright = {
      borderColor: `color-mix(in srgb, ${color} ${intensity}%, var(--preview-idle-border))`,
      backgroundColor: `color-mix(in srgb, ${color} ${intensity * .36}%, var(--preview-key-bg))`,
      boxShadow: `0 0 ${intensity / 6}px color-mix(in srgb, ${color} ${intensity}%, transparent)`,
    };
    for (const target of ripple && !motionPreference.matches ? diagramKeys : [key]) {
      const position = centerOf(target);
      const distance = Math.hypot(position.x - origin.x, position.y - origin.y) / Math.max(origin.height, 1);
      keyAnimations.get(target)?.cancel();
      const animation = target.animate([bright, {}], {
        duration: seconds * 1000, delay: ripple ? distance * seconds * 74 : 0, easing: "ease-out",
      });
      keyAnimations.set(target, animation);
      animation.onfinish = () => {
        if (keyAnimations.get(target) === animation) keyAnimations.delete(target);
      };
    }
  }

  function mountMouseLighting() {
    viewBody.querySelector("[data-model-card] [data-status]").textContent = "Предпросмотр";
    viewBody.querySelector("[data-model-card] [data-read]").hidden = true;
    const workspace = viewBody.querySelector("[data-light-workspace]");
    const diagram = workspace.querySelector("[data-light-diagram]");
    const panel = workspace.querySelector("[data-lights-panel]");
    const portrait = viewBody.querySelector("[data-portrait] svg").cloneNode(true);
    portrait.classList.add("g502-light-diagram");
    // Native G502 LIGHTSPEED portrait coordinates, shared with the button editor.
    const zones = [
      ["M165 146l4 -6 m-3 15 4 -6 m-3 15 4 -6", "g502-lit"],
      ["M206 190a15 15 0 1 0 0 30v-7a8 8 0 1 1 0-16z M207 201h10q2 0 2 2v13h-7v-8h-5z", "g502-lit solid"],
    ];
    for (const [path, className] of zones) {
      const zone = document.createElementNS(portrait.namespaceURI, "path");
      zone.setAttribute("d", path);
      zone.setAttribute("class", className);
      portrait.append(zone);
    }
    diagram.innerHTML = "<h3>Предпросмотр</h3>";
    diagram.append(portrait);
    panel.innerHTML = `
      <h3>Эффекты подсветки</h3>
      <div class="effect-grid g502-effect-grid" data-columns="2" role="group" aria-label="Эффекты подсветки">
        ${Object.entries(mouseEffects).map(([id, [label, path]]) => `
          <button type="button" class="effect" data-demo-mouse-effect="${id}">
            <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="${path}"/></svg>
            <span>${label}</span>
          </button>`).join("")}
      </div>
      <label class="g502-effect-range"><span>Цвет эффекта</span><input type="color" data-demo-mouse-control="color"></label>
      <label class="g502-effect-range"><span>Яркость</span><input type="range" min="0" max="100" data-demo-mouse-control="brightness"><output></output></label>
      <label class="g502-effect-range"><span>Скорость</span><input type="range" min="0" max="100" data-demo-mouse-control="speed"><output></output></label>
      <p class="hint">Предпросмотр в браузере</p>`;
    workspace.querySelector('[role="tablist"]').hidden = true;
    workspace.querySelector("[data-unread-lights]").hidden = true;
    const effectsPanel = workspace.querySelector("#g502EffectsPanel");
    effectsPanel.removeAttribute("role");
    effectsPanel.removeAttribute("aria-labelledby");
    for (const element of [workspace, panel.parentElement, panel]) element.hidden = false;
    renderMouseLighting();
  }

  function renderMouseLighting() {
    const diagram = viewBody.querySelector("[data-light-diagram]");
    const { effect, color, brightness, speed } = mouseLighting;
    const duration = 1 + (100 - speed) * .07;
    diagram.dataset.mouseEffect = effect;
    diagram.style.setProperty("--zone-light", effect === "cycle" ? "#ff2638" : color);
    diagram.style.setProperty("--mouse-light-duration", `${duration}s`);
    diagram.style.setProperty("--mouse-light-intensity", effect === "off" ? 0 : brightness / 100);
    for (const button of viewBody.querySelectorAll("[data-demo-mouse-effect]")) {
      const selected = button.dataset.demoMouseEffect === effect;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    }
    for (const input of viewBody.querySelectorAll("[data-demo-mouse-control]")) {
      const field = input.dataset.demoMouseControl;
      input.value = mouseLighting[field];
      const row = input.closest("label");
      row.hidden = effect === "off" || (field === "color" && effect === "cycle") || (field === "speed" && effect === "fixed");
      const value = row.querySelector("output");
      if (value) value.textContent = `${mouseLighting[field]}%`;
    }
  }

  function renderAudio() {
    for (const endpoint of viewBody.querySelectorAll("[data-target]")) {
      const id = endpoint.dataset.target;
      if (!Object.hasOwn(volume, id)) continue;
      const slider = endpoint.querySelector("[data-level]");
      const output = endpoint.querySelector("[data-level-value]");
      const button = endpoint.querySelector("[data-mute]");
      if (slider) slider.value = volume[id];
      if (output) output.textContent = `${volume[id]} %`;
      button?.classList.toggle("active", muted[id]);
      button?.setAttribute("aria-pressed", String(muted[id]));
    }
    if (view !== "headphones") return;
    for (const slider of viewBody.querySelectorAll("[data-band]")) {
      const gain = sound.gains[Number(slider.dataset.band)];
      const label = slider.closest(".hs5-band")?.querySelector("output");
      slider.value = gain;
      const value = `${gain > 0 ? "+" : ""}${gain.toLocaleString("ru-RU", { minimumFractionDigits: 1, maximumFractionDigits: 1 })} дБ`;
      if (label) label.textContent = value;
      slider.setAttribute("aria-valuetext", value);
    }
    for (const button of viewBody.querySelectorAll("[data-preset]")) {
      const selected = button.dataset.preset === sound.preset;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    }
  }

  function renderTrofeo() {
    const canvas = viewBody.querySelector("canvas");
    if (!canvas || !window.trofeoCanvas) return;
    const mode = view === "trofeoMusic" ? "music" : view === "trofeoEditor" ? trofeo.editorMode : trofeo.mode;
    window.trofeoCanvas.draw(canvas, mode, exampleMetrics, {
      accent: trofeo.color, rotation: trofeo.rotation, musicStyle: trofeo.style,
    });
    canvas.style.filter = `brightness(${trofeo.brightness}%)`;
    const pct = viewBody.querySelector("#tp-pct");
    if (pct) pct.textContent = `${trofeo.brightness}%`;
    for (const [option, value] of [["brightness", trofeo.brightness], ["rotate", trofeo.rotation], ["accent", trofeo.color]]) {
      const control = viewBody.querySelector(`[data-opt="${option}"]`);
      if (control) control.value = value;
    }
    const editor = viewBody.querySelector("#tp-layout");
    if (editor) editor.value = trofeo.editorMode;
    for (const button of viewBody.querySelectorAll("[data-mode], [data-tp-effect]")) {
      const selected = button.hasAttribute("data-mode") ? button.dataset.mode === mode : Number(button.dataset.tpEffect) === trofeo.style;
      button.setAttribute("aria-pressed", String(selected));
    }
  }

  function renderClock() {
    const frame = viewBody.querySelector("iframe[data-browser-clock-frame]");
    if (!frame) return;
    const url = `../assets/themes/${clock}.html`;
    if (frame.getAttribute("src") !== url) frame.setAttribute("src", url);
    for (const button of viewBody.querySelectorAll("[data-browser-clock]")) {
      const selected = button.dataset.browserClock === clock;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    }
    frame.addEventListener("load", postClockTheme, { once: true });
    postClockTheme();
  }

  function navigate(id) {
    if (!sections[device]?.includes(id) || (id !== "home" && !templates.has(id))) return;
    setEffectPicker(false);
    cancelLightingPresses();
    clearInterval(panelTick);
    remembered.set(device, id);
    view = id;
    stage.dataset.device = device;
    for (const button of deviceButtons) {
      button.setAttribute("aria-pressed", String(button.dataset.deviceTarget === device));
    }
    const tabs = [...stage.querySelectorAll(".sidebar [data-view]")];
    for (const button of tabs) {
      const selected = button.dataset.view === id;
      button.classList.toggle("active", selected);
      if (selected) button.setAttribute("aria-current", "true");
      else button.removeAttribute("aria-current");
    }
    viewTitle.textContent = tabs.find(button => button.dataset.view === id)?.textContent.trim() || "Устройство";
    const home = id === "home";
    for (const element of stage.querySelectorAll(".home-only")) element.classList.toggle("hidden", !home);
    viewPage.classList.toggle("show", !home);
    viewBody.replaceChildren();
    if (home) renderLighting();
    else viewBody.append(templates.get(id).content.cloneNode(true));
    viewPage.scrollTop = 0;
    if (id === "mouseLights") mountMouseLighting();
    if (device === "headphones") renderAudio();
    if (device === "trofeo" && viewBody.querySelector("canvas")) {
      renderTrofeo();
      panelTick = setInterval(renderTrofeo, id === "trofeoMusic" ? 65 : 1000);
    }
    if (id === "display") renderClock();
  }

  function setEffectPicker(open, restoreFocus = false) {
    const picker = stage.querySelector("#layerEffectPicker");
    const opener = stage.querySelector("#baseLayerButton");
    if (!picker || !opener) return;
    picker.hidden = !open;
    opener.setAttribute("aria-expanded", String(open));
    if (open) (picker.querySelector(".effect.active:not(:disabled)") || picker.querySelector(".effect:not(:disabled)"))?.focus();
    else if (restoreFocus) opener.focus();
  }

  stage.addEventListener("click", event => {
    const button = event.target.closest("button");
    if (!button || button.disabled) return;
    if (button === themeToggle) {
      preferredTheme = document.documentElement.dataset.theme === "light" ? "dark" : "light";
      applyTheme(preferredTheme);
      try { localStorage.setItem(themeKey, preferredTheme); } catch { /* Optional preference. */ }
      if (embedded) window.parent.postMessage({ type: "medved-demo-theme-change", theme: preferredTheme }, "*");
    } else if (availableDevices.has(button.dataset.deviceTarget)) {
      device = button.dataset.deviceTarget;
      navigate(remembered.get(device));
    } else if (button.matches(".sidebar [data-view], [data-nav]")) {
      navigate(button.dataset.view || button.dataset.nav);
    } else if (button.id === "lcd") {
      navigate("display");
    } else if (button.id === "lightSwitch") {
      lighting.enabled = !lighting.enabled;
      cancelLightingPresses();
      renderLighting();
    } else if (button.id === "cancelLightingChanges") {
      Object.assign(lighting, initialLighting);
      cancelLightingPresses();
      renderLighting();
    } else if (button.id === "baseLayerButton") {
      setEffectPicker(button.getAttribute("aria-expanded") !== "true");
    } else if (button.matches("#effectGrid [data-effect]") && Object.hasOwn(effects, button.dataset.effect)) {
      lighting.effect = button.dataset.effect;
      cancelLightingPresses();
      renderLighting();
      setEffectPicker(false, true);
    } else if (button.matches("#swatches [data-color]") && /^#[\da-f]{6}$/i.test(button.dataset.color)) {
      lighting.color = button.dataset.color;
      renderLighting();
    } else if (button.matches("#keyboard .key, #numpad .key")) {
      previewLightingPress(button);
    } else if (view === "mouseLights" && Object.hasOwn(mouseEffects, button.dataset.demoMouseEffect)) {
      mouseLighting.effect = button.dataset.demoMouseEffect;
      renderMouseLighting();
    } else if (button.hasAttribute("data-browser-clock") && ["clock", "clock-21"].includes(button.dataset.browserClock)) {
      clock = button.dataset.browserClock;
      renderClock();
    } else if (device === "headphones") {
      if (Object.hasOwn(curves, button.dataset.preset)) sound.preset = button.dataset.preset;
      if (button.hasAttribute("data-preset") || button.hasAttribute("data-eq-reset")) sound.gains = [...curves[sound.preset]];
      if (button.hasAttribute("data-mute")) {
        const channel = button.closest("[data-target]").dataset.target;
        muted[channel] = !muted[channel];
      }
      renderAudio();
    } else if (device === "trofeo") {
      if (panelModes.has(button.dataset.mode)) trofeo.mode = button.dataset.mode;
      if (button.hasAttribute("data-tp-effect")) trofeo.style = Number(button.dataset.tpEffect);
      renderTrofeo();
    }
  });
  stage.addEventListener("keydown", event => {
    if (event.key === "Escape" && stage.querySelector('#baseLayerButton[aria-expanded="true"]')) {
      setEffectPicker(false, true);
    }
  });

  stage.addEventListener("input", event => {
    const control = event.target;
    if (["bright", "speed", "numSide"].includes(control.id)) {
      const field = { bright: "brightness", speed: "speed", numSide: "side" }[control.id];
      lighting[field] = field === "side" ? control.value : Number(control.value);
      if (field === "brightness" && !lighting.brightness) cancelLightingPresses();
      renderLighting();
    } else if (keyControlIds.includes(control.id)) {
      if (control.id === "customEffectColor") {
        lighting.color = control.value;
      } else {
        if (!control.value || !control.validity.valid) return;
        const channel = keyControlIds.indexOf(control.id) - 1;
        const rgb = lighting.color.slice(1).match(/.{2}/g);
        rgb[channel] = Number(control.value).toString(16).padStart(2, "0");
        lighting.color = `#${rgb.join("")}`;
      }
      renderLighting();
    } else if (view === "mouseLights" && control.hasAttribute("data-demo-mouse-control")) {
      const field = control.dataset.demoMouseControl;
      mouseLighting[field] = field === "color" ? control.value : Number(control.value);
      renderMouseLighting();
    } else if (device === "headphones") {
      if (control.hasAttribute("data-level")) volume[control.closest("[data-target]").dataset.target] = Number(control.value);
      if (view === "headphones" && control.hasAttribute("data-band")) sound.gains[Number(control.dataset.band)] = Number(control.value);
      renderAudio();
    } else if (device === "trofeo") {
      const option = control.dataset.opt;
      if (option === "brightness") trofeo.brightness = Number(control.value);
      if (option === "rotate") trofeo.rotation = Number(control.value);
      if (option === "accent") trofeo.color = control.value;
      if (control.id === "tp-layout" && panelModes.has(control.value)) trofeo.editorMode = control.value;
      renderTrofeo();
    } else if (device === "mouse" && control.matches("[data-dpi-form] input[type=number]")) {
      const value = viewBody.querySelector("[data-dpi]");
      if (value && control.validity.valid && control.value) value.textContent = `${control.value} DPI`;
    }
  });
  new ResizeObserver(() => {
    if (view === "home") renderLighting();
  }).observe(keyboardPreview);
  stage.addEventListener("submit", event => event.preventDefault());
  addEventListener("message", event => {
    const { type, theme, demoTheme } = event.data ?? {};
    if (embedded && event.source === window.parent && type === "medved-demo-theme" && ["light", "dark"].includes(theme)) {
      if (["light", "dark"].includes(demoTheme)) preferredTheme = demoTheme;
      applyTheme(preferredTheme ?? theme);
      return;
    }
    const frame = viewBody.querySelector("iframe[data-browser-clock-frame]");
    if (!frame || event.source !== frame.contentWindow || event.data?.type !== "medved-theme-preview-height") return;
    const height = Number(event.data.height);
    if (Number.isFinite(height) && height >= 120 && height <= 2400) frame.style.height = `${height}px`;
  });
  applyTheme(preferredTheme ?? "dark");
  if (device) {
    navigate(remembered.get(device));
  } else {
    stage.dataset.device = "core";
    stage.querySelector(".device-switch").remove();
    for (const element of stage.querySelectorAll(".sidebar, .home-only")) element.hidden = true;
    viewTitle.textContent = "Компоненты";
    viewPage.classList.add("show");
    const message = document.createElement("p");
    message.textContent = "Установлен только Центр управления. Чтобы выбрать устройства, пройдите установку заново.";
    viewBody.append(message);
  }
  if (embedded) {
    let height = 0;
    window.addEventListener("wheel", event => {
      if (!event.cancelable || event.ctrlKey || event.shiftKey || Math.abs(event.deltaX) >= Math.abs(event.deltaY)) return;
      const down = event.deltaY > 0;
      const canScroll = event.composedPath().some(node => {
        if (!(node instanceof Element) || !["auto", "scroll"].includes(getComputedStyle(node).overflowY)) return false;
        const remaining = node.scrollHeight - node.clientHeight - node.scrollTop;
        return down ? remaining > 1 : node.scrollTop > 1;
      });
      if (canScroll) return;
      const unit = event.deltaMode === 1 ? 17 : event.deltaMode === 2 ? innerHeight : 1;
      const distance = Math.max(-1500, Math.min(1500, event.deltaY * unit));
      event.preventDefault();
      window.parent.postMessage({ type: "medved-demo-wheel", distance }, "*");
    }, { passive: false });
    new ResizeObserver(() => {
      const current = Math.ceil(stage.getBoundingClientRect().height);
      if (current === height) return;
      height = current;
      window.parent.postMessage({ type: "medved-demo-height", height }, "*");
    }).observe(stage);
  }
})();
