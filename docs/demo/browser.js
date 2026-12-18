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
  keyboardPreview.setAttribute("aria-label", "Предпросмотр клавиатуры и NumPad");
  const diagrams = [...stage.querySelectorAll("#keyboard, #numpad")];
  const diagramKeys = diagrams.flatMap(diagram => [...diagram.querySelectorAll("button.key")]);
  const animatedEffects = new Set(["radar", "stars", "snake", "ripple"]);
  const keyboardCodes = `Escape F1 F2 F3 F4 F5 F6 F7 F8 F9 F10 F11 F12
    Backquote Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal Backspace Insert Home PageUp
    Tab KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight Backslash Delete End PageDown
    CapsLock KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote Enter
    ShiftLeft KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash ShiftRight ArrowUp
    ControlLeft MetaLeft AltLeft Space AltRight Fn ContextMenu ControlRight ArrowLeft ArrowDown ArrowRight PrintScreen`.split(/\s+/);
  const numpadCodes = `MediaPlayPause MediaTrackPrevious MediaTrackNext AudioVolumeMute NumLock
    NumpadDivide NumpadMultiply NumpadSubtract Numpad7 Numpad8 Numpad9 NumpadAdd Numpad4 Numpad5 Numpad6
    Numpad1 Numpad2 Numpad3 NumpadEnter Numpad0 NumpadDecimal`.split(/\s+/);
  const codeMap = new Map(diagramKeys.map(key => {
    const [device, index] = key.dataset.uid.split(":");
    return [(device === "KD" ? keyboardCodes : numpadCodes)[Number(index)], key];
  }));
  codeMap.delete(undefined);
  const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
  const initialLighting = { enabled: true, effect: "Радуга", color: "#ffb400", brightness: 100, speed: 60, side: "right" };
  const lighting = { ...initialLighting };
  const reactions = {
    tap: "Интерактивный", cross: "Крест", ripple: "Капля", glow: "Сияние",
    launch: "Запуск", wavefront: "Рябь",
  };
  const initialReaction = { enabled: false, effect: "tap", color: "#ffffff", brightness: 100, speed: 60, linked: true };
  const reaction = { ...initialReaction };
  let editingLayer = "base";
  let lightingTab = "effects";
  const mousePreview = window.medvedG502WebEffects.create();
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
  const reactionLevelIds = ["reactionBrightness", "reactionSpeed", "linkReactionLevels"];
  const baseLayerButton = stage.querySelector("#baseLayerButton");
  const reactionLayerButton = stage.querySelector("#reactionLayerButton");
  const layerPicker = stage.querySelector("#layerEffectPicker");
  const baseGrid = stage.querySelector("#effectGrid");
  const reactionGrid = document.createElement("div");
  reactionGrid.className = "effect-grid";
  reactionGrid.id = "reactionEffectGrid";
  reactionGrid.setAttribute("role", "group");
  reactionGrid.setAttribute("aria-label", "Эффект второго слоя");
  reactionGrid.hidden = true;
  for (const [effect, label] of Object.entries(reactions)) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "effect";
    button.dataset.layerEffect = effect;
    button.dataset.layerIcon = effect;
    const icon = document.createElement("span");
    icon.className = "wave";
    icon.setAttribute("aria-hidden", "true");
    button.append(icon, document.createTextNode(label));
    reactionGrid.append(button);
  }
  layerPicker.append(reactionGrid);
  const lightingControls = stage.querySelectorAll(
    `#effectGrid button[data-effect], #reactionLayerButton, #reactionLayerEnabled, #${[...keyControlIds, ...reactionLevelIds].join(", #")}`,
  );
  for (const control of lightingControls) {
    control.disabled = false;
    control.removeAttribute("aria-disabled");
  }
  const musicPreview = window.medvedMusicPreview?.create({
    stage,
    onChange: () => { cancelLightingPresses(); renderLighting(); },
    onReaction: previewLightingPress,
  });
  if (musicPreview) {
    for (const tab of stage.querySelectorAll("[data-etab='effects'], [data-etab='music']")) {
      tab.disabled = false;
      tab.removeAttribute("aria-disabled");
      tab.setAttribute("aria-pressed", String(tab.dataset.etab === lightingTab));
    }
  }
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
    const reactionBrightness = reaction.linked ? lighting.brightness : reaction.brightness;
    const reactsToPress = lighting.enabled && ((active && effect === "reactive") || (reaction.enabled && reactionBrightness > 0));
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
    const editorColor = editingLayer === "reaction" ? reaction.color : color;
    const editorRgb = editorColor.slice(1).match(/.{2}/g).map(group => Number.parseInt(group, 16));
    for (const [index, channel] of ["R", "G", "B"].entries()) {
      const input = stage.querySelector(`#rgb${channel}`);
      if (input) input.value = editorRgb[index];
    }
    const colorPicker = stage.querySelector("#customEffectColor");
    if (colorPicker) colorPicker.value = editorColor;
    for (const button of layerPicker.querySelectorAll(".effect")) {
      const selected = button.dataset.effect === lighting.effect || button.dataset.layerEffect === reaction.effect;
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    }
    baseLayerButton.querySelector("strong").textContent = lighting.effect;
    baseLayerButton.querySelector("[data-layer-icon]").dataset.layerIcon = lighting.effect;
    reactionLayerButton.querySelector("strong").textContent = reactions[reaction.effect];
    reactionLayerButton.querySelector("[data-layer-icon]").dataset.layerIcon = reaction.effect;
    reactionLayerButton.querySelector("small").textContent = reaction.enabled ? "Второй слой" : "Второй слой · выкл";
    for (const [id, button] of [["base", baseLayerButton], ["reaction", reactionLayerButton]]) {
      button.classList.toggle("active", id === editingLayer);
      button.setAttribute("aria-pressed", String(id === editingLayer));
    }
    const reactionSwitch = stage.querySelector("#reactionLayerEnabled");
    reactionSwitch.classList.toggle("on", reaction.enabled);
    reactionSwitch.setAttribute("aria-pressed", String(reaction.enabled));
    stage.querySelector("#reactionEnabledRow").hidden = editingLayer !== "reaction";
    stage.querySelector("#reactionLevelControls").hidden = editingLayer !== "reaction";
    stage.querySelector("#linkReactionLevels").checked = reaction.linked;
    stage.querySelector("#separateReactionLevels").hidden = reaction.linked;
    for (const [id, label, value] of [
      ["reactionBrightness", "reactionPercent", reaction.brightness],
      ["reactionSpeed", "reactionSpeedValue", reaction.speed],
    ]) {
      stage.querySelector(`#${id}`).value = value;
      stage.querySelector(`#${label}`).textContent = `${value}%`;
    }
    for (const swatch of stage.querySelectorAll("#swatches [data-color]")) {
      const selected = swatch.dataset.color === editorColor;
      swatch.classList.toggle("active", selected);
      swatch.setAttribute("aria-pressed", String(selected));
    }
    musicPreview?.render({ available: view === "home", musicTab: lightingTab === "music", side: lighting.side });
    if (!musicPreview?.running) {
      for (const key of diagramKeys) {
        key.disabled = !reactsToPress;
        key.setAttribute("aria-disabled", String(!reactsToPress));
      }
    }
    const acceptsKeys = musicPreview?.running ? musicPreview.canReact : Boolean(reactsToPress);
    keyboardPreview.tabIndex = acceptsKeys ? 0 : -1;
    const status = stage.querySelector("#syncDirtyState");
    const hint = acceptsKeys ? "Нажмите клавиши в предпросмотре мышью или с клавиатуры, когда он в фокусе." : "Предпросмотр в браузере";
    if (status.textContent !== hint) status.textContent = hint;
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
      const phase = effect === "stars" || effect === "ripple" ? (index * 0.618034) % 1
        : effect === "snake" ? (row + (row % 2 ? 1 - column : column)) / 7
        : (column * .88 + (y - top) / rowHeight * .018) % 1;
      key.style.setProperty("--demo-effect-delay", `${-duration * (1 - phase)}s`);
    }
  }

  function cancelLightingPresses() {
    for (const { animation, glow } of keyAnimations.values()) {
      animation.cancel();
      glow.remove();
    }
    keyAnimations.clear();
  }

  function reactionDelay(effect, x, y) {
    if (effect === "tap") return x === 0 && y === 0 ? 0 : null;
    if (effect === "glow") return y <= .55 ? 32 * x : null;
    if (effect === "launch") return 72 * x;
    if (effect === "wavefront") return 48 * (x + y);
    if (effect === "cross" && x > .55 && y > .55) return null;
    return 40 * Math.hypot(x, y);
  }

  function previewLightingPress(key, settings) {
    if (!settings) {
      if (musicPreview?.press(key)) return;
      if (!lighting.enabled || key.disabled) return;
      const brightness = reaction.linked ? lighting.brightness : reaction.brightness;
      settings = reaction.enabled && brightness > 0
        ? { ...reaction, brightness,
          speed: reaction.linked ? lighting.speed : reaction.speed }
        : { ...lighting, effect: "tap" };
    }
    if (!settings.brightness) return;
    const effect = motionPreference.matches ? "tap" : settings.effect;
    const origin = centerOf(key);
    const unit = Math.max(origin.height, 1);
    const speedFactor = 1.65 - settings.speed * .012;
    const duration = (effect === "launch" ? 160 : effect === "glow" ? 520 : 330) * speedFactor;
    const color = settings.rainbow ? `hsl(${Math.round(performance.now() * .14) % 360} 90% 62%)` : settings.color;
    const targets = effect === "tap" ? [key] : settings.targets ?? diagramKeys;
    for (const target of targets) {
      const position = centerOf(target);
      const delay = reactionDelay(effect, Math.abs(position.x - origin.x) / unit, Math.abs(position.y - origin.y) / unit);
      if (delay === null) continue;
      const previous = keyAnimations.get(target);
      previous?.animation.cancel();
      previous?.glow.remove();
      const glow = document.createElement("span");
      glow.className = "browser-key-glow";
      glow.setAttribute("aria-hidden", "true");
      glow.style.setProperty("--press-color", color);
      target.append(glow);
      const animation = glow.animate([{ opacity: settings.brightness / 100 }, { opacity: 0 }], {
        duration, delay: delay * speedFactor, easing: "ease-out",
      });
      keyAnimations.set(target, { animation, glow });
      animation.onfinish = () => {
        glow.remove();
        if (keyAnimations.get(target)?.animation === animation) keyAnimations.delete(target);
      };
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
    setEffectPicker();
    cancelLightingPresses();
    clearInterval(panelTick);
    mousePreview.unmount();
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
    else {
      musicPreview?.render({ available: false, musicTab: false, side: lighting.side });
      viewBody.append(templates.get(id).content.cloneNode(true));
    }
    viewPage.scrollTop = 0;
    if (id === "mouseLights") mousePreview.mount(viewBody);
    if (device === "headphones") renderAudio();
    if (device === "trofeo" && viewBody.querySelector("canvas")) {
      renderTrofeo();
      panelTick = setInterval(renderTrofeo, id === "trofeoMusic" ? 65 : 1000);
    }
    if (id === "display") renderClock();
  }

  function setEffectPicker(layer = null, restoreFocus = false) {
    const previous = [baseLayerButton, reactionLayerButton].find(button => button.getAttribute("aria-expanded") === "true");
    const opener = layer === "reaction" ? reactionLayerButton : baseLayerButton;
    const grid = layer === "reaction" ? reactionGrid : baseGrid;
    layerPicker.hidden = layer === null;
    baseLayerButton.setAttribute("aria-expanded", String(layer === "base"));
    reactionLayerButton.setAttribute("aria-expanded", String(layer === "reaction"));
    baseGrid.hidden = layer === "reaction";
    reactionGrid.hidden = layer !== "reaction";
    if (layer) {
      stage.querySelector("#layerPickerTitle").textContent = layer === "reaction" ? "Эффект второго слоя" : "Эффект основного слоя";
      (grid.querySelector(".effect.active") ?? grid.querySelector(".effect"))?.focus({ preventScroll: true });
    } else if (restoreFocus) {
      (previous ?? opener).focus({ preventScroll: true });
    }
  }

  stage.addEventListener("pointerdown", event => {
    if (!layerPicker.hidden && !event.target.closest("#lightingLayerToolbar")) setEffectPicker();
  });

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
      Object.assign(reaction, initialReaction);
      editingLayer = "base";
      cancelLightingPresses();
      renderLighting();
    } else if (button.matches("[data-etab='effects'], [data-etab='music']") && musicPreview) {
      lightingTab = button.dataset.etab;
      for (const tab of stage.querySelectorAll("[data-etab]")) {
        tab.classList.toggle("active", tab === button);
        tab.setAttribute("aria-pressed", String(tab === button));
      }
      setEffectPicker();
      cancelLightingPresses();
      renderLighting();
    } else if (button === baseLayerButton || button === reactionLayerButton) {
      const open = button.getAttribute("aria-expanded") !== "true";
      editingLayer = button === reactionLayerButton ? "reaction" : "base";
      renderLighting();
      setEffectPicker(open ? editingLayer : null);
    } else if (button.matches("#effectGrid [data-effect]") && Object.hasOwn(effects, button.dataset.effect)) {
      lighting.effect = button.dataset.effect;
      cancelLightingPresses();
      renderLighting();
      setEffectPicker(null, true);
    } else if (reactionGrid.contains(button) && Object.hasOwn(reactions, button.dataset.layerEffect)) {
      reaction.enabled = true;
      reaction.effect = button.dataset.layerEffect;
      cancelLightingPresses();
      renderLighting();
      setEffectPicker(null, true);
    } else if (button.id === "reactionLayerEnabled") {
      reaction.enabled = !reaction.enabled;
      cancelLightingPresses();
      renderLighting();
    } else if (button.matches("#swatches [data-color]") && /^#[\da-f]{6}$/i.test(button.dataset.color)) {
      const state = editingLayer === "reaction" ? reaction : lighting;
      state.color = button.dataset.color;
      renderLighting();
    } else if (button.matches("#keyboard .key, #numpad .key")) {
      previewLightingPress(button);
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
    if (event.key === "Escape" && !layerPicker.hidden) {
      event.preventDefault();
      setEffectPicker(null, true);
      return;
    }
    if (view !== "home" || !keyboardPreview.contains(event.target) || event.repeat
      || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    if (event.target.matches("button") && [" ", "Enter"].includes(event.key)) return;
    const key = codeMap.get(event.code);
    if (key && !key.disabled) previewLightingPress(key);
  });

  stage.addEventListener("input", event => {
    const control = event.target;
    if (["bright", "speed", "numSide"].includes(control.id)) {
      const field = { bright: "brightness", speed: "speed", numSide: "side" }[control.id];
      lighting[field] = field === "side" ? control.value : Number(control.value);
      if (field === "brightness" && !lighting.brightness) cancelLightingPresses();
      renderLighting();
    } else if (reactionLevelIds.includes(control.id)) {
      if (control.id === "linkReactionLevels") reaction.linked = control.checked;
      else if (control.id === "reactionBrightness") reaction.brightness = Number(control.value);
      else reaction.speed = Number(control.value);
      if (!reaction.brightness) cancelLightingPresses();
      renderLighting();
    } else if (keyControlIds.includes(control.id)) {
      const state = editingLayer === "reaction" ? reaction : lighting;
      if (control.id === "customEffectColor") {
        state.color = control.value;
      } else {
        if (!control.value || !control.validity.valid) return;
        const channel = keyControlIds.indexOf(control.id) - 1;
        const rgb = state.color.slice(1).match(/.{2}/g);
        rgb[channel] = Number(control.value).toString(16).padStart(2, "0");
        state.color = `#${rgb.join("")}`;
      }
      renderLighting();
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
