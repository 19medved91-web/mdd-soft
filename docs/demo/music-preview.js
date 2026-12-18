(() => {
  const presets = [
    "equalizer", "wave", "bass", "beat", "spectrum", "pulse", "fisheye", "mirror", "burst",
  ];
  const defaults = {
    brightness: 100, speed: 4, sensitivity: 50, color: "#ffb400", rainbow: true,
    background: "#2582ff", backgroundBrightness: 0, backgroundRainbow: false,
    reaction: "tap", reactionEnabled: false, reactionLinked: true,
    reactionColor: "#ffffff", reactionRainbow: false, reactionBrightness: 100, reactionSpeed: 4,
  };
  const frameInterval = 40;
  const turn = 2 * Math.PI;
  const clamp = value => Math.min(1, Math.max(0, value));

  // A repeatable visual sample keeps the demo independent of microphones and system audio.
  function sampleAt(time, sensitivity = 50) {
    const rhythm = time / 1080;
    const measure = Math.floor(rhythm);
    const phase = rhythm - measure;
    const gain = .55 + sensitivity / 110;
    const bass = clamp((.18 + .78 * Math.exp(-4.4 * phase)) * gain);
    const beat = clamp(.96 * Math.exp(-9 * phase) * gain);
    const volume = clamp((.34 + bass * .27 + .16 * Math.sin(time / 440) ** 2) * gain);
    const spectrum = Array.from({ length: 14 }, (_, index) => {
      const position = index / 13;
      const phrase = .23 + .20 * Math.sin(time / (390 + index * 39) - index * .92);
      const harmonics = .28 * Math.sin(time / 510 + index * 1.64) ** 2;
      return clamp((phrase + harmonics + (.46 - position * .32) * bass) * gain);
    });
    return { time, measure, phase, bass, beat, volume, spectrum };
  }

  function spectrumAt(spectrum, x) {
    const index = clamp(x) * (spectrum.length - 1);
    const band = Math.min(spectrum.length - 2, Math.floor(index));
    return spectrum[band] + (spectrum[band + 1] - spectrum[band]) * (index - band);
  }

  // Spatial masks follow the desktop modes. Only the sample source is synthetic.
  function intensity(mode, { x, y, row, aspect = 1 }, sample) {
    const { time, measure, phase, bass, beat, volume, spectrum } = sample;
    switch (mode) {
      case "bass": return bass;
      case "beat": return beat;
      case "wave": {
        const line = 2.5 + 2.3 * Math.sin(turn * (x * 1.35 - time / 1350));
        return volume * clamp(1.45 - Math.abs(row - line));
      }
      case "pulse": {
        const radius = Math.hypot((2 * x - 1) * aspect, 2 * y - 1) / Math.hypot(aspect, 1);
        const front = phase * 1.65;
        return clamp(1.1 - Math.abs(radius - front) * 4.5) * clamp(volume * 1.55);
      }
      case "fisheye": {
        const dx = (x - .5) * aspect;
        const dy = y - .5;
        const radius = Math.hypot(dx, dy);
        const lens = .16 + .34 * bass;
        const inside = clamp(1 - (radius / lens) ** 2);
        const scale = 1 - inside * (.60 + .22 * bass);
        const distorted = spectrumAt(spectrum, .5 + (x - .5) * scale);
        const rim = clamp(1.48 - Math.abs(radius - lens) / Math.min(.13, lens * .5));
        const field = clamp(5 * (distorted - (.5 - dy * scale)) + .7) * (.16 + .40 * inside);
        return clamp(3 * volume) * clamp(field + .11 * inside + rim);
      }
      case "burst": {
        const age = phase * 1.7;
        const dx = 2 * x - 1;
        const dy = 2 * y - 1;
        const radius = Math.hypot(dx, dy);
        const angle = Math.atan2(dy, dx) + measure * .77;
        const ray = clamp(1.2 - Math.abs(Math.sin(angle * 5)) * 1.65);
        const front = (1 - (1 - age) ** 2) * (1.11 + .16 * Math.cos(angle * 3));
        const core = clamp(1.45 - radius * 2 - age * 3);
        const shell = clamp(1 - Math.abs(radius - front) * 3.8);
        const spark = ray * clamp(1 - Math.abs(radius - front * 1.23) * 6);
        return clamp(volume * 1.6) * clamp(core + Math.max(0, 1 - age) * (shell * (.55 + ray) + 1.6 * spark));
      }
      case "mirror": {
        const step = Math.floor(Math.abs(2 * row - 5) / 2);
        const line = step === 0 ? .55 * clamp(3 * volume) : 0;
        return Math.max(line, clamp(3 * spectrumAt(spectrum, x) - step));
      }
      case "spectrum": return spectrumAt(spectrum, x);
      default: return clamp(6 * spectrumAt(spectrum, x) - (5 - row));
    }
  }

  const parseColor = hex => [1, 3, 5].map(start => Number.parseInt(hex.slice(start, start + 2), 16));
  function rainbowColor(hue) {
    return [0, 4, 2].map(offset => {
      const section = (hue / 60 + offset) % 6;
      return 255 * (1 - .85 * Math.max(0, Math.min(section, 4 - section, 1)));
    });
  }

  function blendColor(main, background, strength, backgroundStrength) {
    const backgroundWeight = backgroundStrength * (1 - strength);
    const alpha = strength + backgroundWeight;
    if (alpha < .01) return "";
    const channels = main.map((component, index) =>
      Math.round((component * strength + background[index] * backgroundWeight) / alpha));
    return `rgb(${channels.join(" ")} / ${Math.round(alpha * 100)}%)`;
  }

  function measure(boards) {
    const locations = boards.flatMap(board => board.keys.map(key => {
      const rect = key.getBoundingClientRect();
      return { key, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, color: null, board };
    }));
    const xs = locations.map(point => point.x);
    const ys = locations.map(point => point.y);
    const left = Math.min(...xs);
    const top = Math.min(...ys);
    const width = Math.max(...xs) - left || 1;
    const height = Math.max(...ys) - top || 1;
    return locations.map(point => {
      const y = (point.y - top) / height;
      return { ...point, x: (point.x - left) / width, y, row: Math.round(y * 5), aspect: width / height };
    });
  }

  function create({ stage, onChange, onReaction }) {
    const find = selector => stage.querySelector(selector);
    const panel = find("#musicPanel");
    const toggle = find("#musicToggle");
    const toolbar = find("#musicLayerToolbar");
    const picker = find("#musicLayerPicker");
    const cards = [...toolbar.querySelectorAll(".layer-choice")];
    const choices = [...picker.querySelectorAll(".effect")];
    const grids = [find("#musicModes"), find("#musicReactions")];
    const reactionToggle = find("#musicReactionEnabled");
    const reactionRainbow = find("#musicReactionRainbow");
    const reactionSolid = find("#musicReactionSolid");
    const swatches = [...stage.querySelectorAll("[data-music-swatch]")];
    const channels = [...panel.querySelectorAll(".rgb-inputs input")];
    const inputs = [...stage.querySelectorAll("input[data-music]")];
    const boardPrefs = { kd: true, num: true, sync: true };
    const boards = [["kd", "#keyboard"], ["num", "#numpad"]].map(([id, selector]) => {
      const node = find(selector);
      return { id, node, keys: [...node.querySelectorAll(".key")] };
    });
    const paired = find("#devicePanel");
    const settings = new Map(presets.map(mode => [mode, { ...defaults }]));
    const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
    const colorOptions = { color: "rainbow", background: "backgroundRainbow", reactionColor: "reactionRainbow" };
    let active = false;
    let available = false;
    let open = false;
    let intersecting = true;
    let side = "";
    let editing = 0;
    let mode = "equalizer";
    let dimensions = null;
    let queuedFrame = 0;
    let lastFrameTime;
    let time = 160;
    const current = () => settings.get(mode);
    const running = () => active && available;
    const canReact = () => running() && current().reactionEnabled;
    const visible = () => running() && intersecting && !document.hidden;

    function disable(control, disabled) {
      control.disabled = disabled;
      if (disabled) control.setAttribute("aria-disabled", "true");
      else control.removeAttribute("aria-disabled");
    }

    function mark(button, selected) {
      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
      disable(button, false);
    }

    function closePicker(restore = false) {
      if (picker.hidden) return;
      picker.hidden = true;
      cards[editing].setAttribute("aria-expanded", "false");
      if (restore) cards[editing].focus({ preventScroll: true });
    }

    function paintControls() {
      const options = current();
      const second = editing === 1;
      stage.classList.toggle("music-open", open);
      stage.classList.toggle("music-running", running());
      disable(toggle, false);
      toggle.classList.toggle("on", active);
      toggle.setAttribute("aria-checked", String(active));
      for (const [index, card] of cards.entries()) mark(card, index === editing);
      for (const choice of choices) {
        mark(choice, choice.dataset.musicMode === mode || choice.dataset.musicReaction === options.reaction);
      }
      const graphic = cards[0].querySelector(".layer-graphic");
      if (graphic.dataset.mode !== mode) {
        const choice = choices.find(button => button.dataset.musicMode === mode);
        graphic.replaceChildren(choice.querySelector("svg").cloneNode(true));
        graphic.dataset.mode = mode;
        cards[0].querySelector("strong").textContent = choice.textContent.trim();
      }
      cards[1].querySelector("small").textContent = options.reactionEnabled ? "Второй слой" : "Второй слой · выкл";
      cards[1].querySelector("strong").textContent = choices.find(button => button.dataset.musicReaction === options.reaction).textContent.trim();
      cards[1].querySelector(".layer-graphic").dataset.layerIcon = options.reaction;
      grids[0].hidden = second;
      grids[1].hidden = !second;
      find("#musicPickerTitle").textContent = second ? "Эффект второго слоя" : "Эффект основного слоя";
      find("#musicReactionRow").hidden = !second;
      find("#musicMainLevels").hidden = second && !options.reactionLinked;
      find("#musicMainSettings").hidden = second;
      find("#musicReactionSettings").hidden = !second;
      find("#musicReactionLevels").hidden = options.reactionLinked;
      disable(reactionToggle, false);
      reactionToggle.classList.toggle("on", options.reactionEnabled);
      reactionToggle.setAttribute("aria-checked", String(options.reactionEnabled));
      mark(reactionRainbow, options.reactionRainbow);
      mark(reactionSolid, !options.reactionRainbow);
      reactionSolid.querySelector(".mode-dot").style.backgroundColor = options.reactionColor;
      reactionSolid.querySelector("b").textContent = options.reactionColor;
      for (const swatch of swatches) mark(swatch, !options.reactionRainbow && swatch.dataset.musicSwatch === options.reactionColor);
      const reactionRgb = parseColor(options.reactionColor);
      for (const [index, channel] of channels.entries()) {
        disable(channel, false);
        if (channel.valueAsNumber !== reactionRgb[index]) channel.value = reactionRgb[index];
      }
      for (const input of inputs) {
        const field = input.dataset.music;
        const value = Object.hasOwn(boardPrefs, field) ? boardPrefs[field] : options[field];
        if (input.type === "checkbox") input.checked = value;
        else input.value = value;
        if (input.type === "range") {
          input.parentElement.querySelector("label b").textContent = `${value}${input.max === "6" ? "/6" : "%"}`;
        }
        disable(input, (field === "kd" && !boardPrefs.num) || (field === "num" && !boardPrefs.kd)
          || (field === "sync" && !(boardPrefs.kd && boardPrefs.num)));
      }
      const status = find("#musicError");
      const message = active
        ? "Предпросмотр на тестовом сигнале."
        : "Включите эффект, чтобы увидеть его в предпросмотре.";
      if (status.textContent !== message) status.textContent = message;
    }

    function paintFrame() {
      if (!dimensions) {
        const shown = boards.filter(board => boardPrefs[board.id]);
        dimensions = boardPrefs.sync ? measure(shown) : shown.flatMap(board => measure([board]));
      }
      const options = current();
      const frameTime = reducedMotion.matches ? 160 : time;
      const primarySample = sampleAt(frameTime, options.sensitivity);
      const altSample = boardPrefs.sync ? primarySample : sampleAt(frameTime + 370, options.sensitivity);
      const main = parseColor(options.color);
      const background = parseColor(options.background);
      for (const point of dimensions) {
        const sample = point.board.id === "kd" ? primarySample : altSample;
        const hue = (point.x * 285 + sample.time / 17) % 360;
        const strength = intensity(mode, point, sample) * options.brightness / 100;
        const tinted = blendColor(options.rainbow ? rainbowColor(hue) : main,
          options.backgroundRainbow ? rainbowColor((hue + 145) % 360) : background,
          strength, options.backgroundBrightness / 100);
        if (point.color !== tinted) {
          if (tinted) point.key.style.setProperty("--music-color", tinted);
          else point.key.style.removeProperty("--music-color");
          point.color = tinted;
        }
      }
    }

    function step(timestamp) {
      queuedFrame = 0;
      if (!visible() || reducedMotion.matches) return;
      if (lastFrameTime === undefined) lastFrameTime = timestamp;
      const elapsed = timestamp - lastFrameTime;
      if (elapsed >= frameInterval) {
        time += Math.min(80, elapsed) * (.45 + (current().speed - 1) * .18);
        paintFrame();
        lastFrameTime = timestamp;
      }
      queuedFrame = requestAnimationFrame(step);
    }

    function updateAnimation() {
      if (!visible() || reducedMotion.matches) {
        cancelAnimationFrame(queuedFrame);
        queuedFrame = 0;
        lastFrameTime = undefined;
      }
      if (visible()) paintFrame();
      if (visible() && !reducedMotion.matches && !queuedFrame) queuedFrame = requestAnimationFrame(step);
    }

    function render(context) {
      if (context.available !== available || context.side !== side) dimensions = null;
      available = context.available;
      open = available && context.musicTab;
      side = context.side;
      if (!open) closePicker();
      paintControls();
      for (const board of boards) {
        const lit = running() && boardPrefs[board.id];
        const changed = board.node.classList.contains("music-frame") !== lit;
        board.node.classList.toggle("music-frame", lit);
        if (changed) {
          dimensions = null;
          if (!lit) for (const key of board.keys) key.style.removeProperty("--music-color");
        }
        if (running()) for (const key of board.keys) disable(key, !lit || !canReact());
      }
      updateAnimation();
    }

    function changed() {
      onChange();
    }

    toggle.addEventListener("click", () => {
      active = !active;
      if (active) time = 160;
      changed();
    });
    cards.forEach((card, index) => card.addEventListener("click", () => {
      const collapse = !picker.hidden && editing === index;
      closePicker();
      if (collapse) return;
      editing = index;
      paintControls();
      picker.hidden = false;
      card.setAttribute("aria-expanded", "true");
      grids[index].querySelector(".active")?.focus({ preventScroll: true });
    }));
    document.addEventListener("pointerdown", event => {
      if (!toolbar.contains(event.target)) closePicker();
    });
    toolbar.addEventListener("focusout", event => {
      if (event.relatedTarget && !toolbar.contains(event.relatedTarget)) closePicker();
    });
    toolbar.addEventListener("keydown", event => {
      if (picker.hidden) return;
      if (event.key === "Escape") {
        event.preventDefault();
        closePicker(true);
      } else {
        const columns = editing === 1 ? 2 : 3;
        const offset = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns }[event.key];
        const group = [...grids[editing].children];
        const index = group.indexOf(event.target);
        if (offset && index >= 0) {
          event.preventDefault();
          group[(index + group.length + offset) % group.length].focus({ preventScroll: true });
        }
      }
    });
    for (const choice of choices) choice.addEventListener("click", () => {
      if (choice.dataset.musicMode) mode = choice.dataset.musicMode;
      else current().reaction = choice.dataset.musicReaction;
      closePicker(true);
      changed();
    });
    reactionToggle.addEventListener("click", () => {
      current().reactionEnabled = !current().reactionEnabled;
      closePicker();
      changed();
    });
    reactionRainbow.addEventListener("click", () => {
      current().reactionRainbow = true;
      changed();
    });
    reactionSolid.addEventListener("click", () => {
      current().reactionRainbow = false;
      changed();
    });
    for (const swatch of swatches) swatch.addEventListener("click", () => {
      current().reactionColor = swatch.dataset.musicSwatch;
      current().reactionRainbow = false;
      changed();
    });
    for (const input of inputs) input.addEventListener("input", () => {
      const field = input.dataset.music;
      if (Object.hasOwn(boardPrefs, field)) {
        boardPrefs[field] = input.checked;
        dimensions = null;
      } else {
        const options = current();
        options[field] = input.type === "checkbox" ? input.checked : input.type === "range" ? input.valueAsNumber : input.value;
        if (input.type === "color") options[colorOptions[field]] = false;
      }
      changed();
    });
    for (const channel of channels) {
      channel.addEventListener("input", () => {
        if (channels.some(input => input.value === "" || !input.validity.valid)) return;
        current().reactionColor = `#${channels.map(input => input.valueAsNumber.toString(16).padStart(2, "0")).join("")}`;
        current().reactionRainbow = false;
        changed();
      });
      channel.addEventListener("blur", paintControls);
    }
    const size = new ResizeObserver(() => {
      dimensions = null;
      updateAnimation();
    });
    size.observe(paired);
    const visibility = new IntersectionObserver(([entry]) => {
      intersecting = entry.isIntersecting;
      updateAnimation();
    });
    visibility.observe(paired);
    document.addEventListener("visibilitychange", updateAnimation);
    reducedMotion.addEventListener("change", updateAnimation);
    paintControls();

    return {
      render,
      get running() { return running(); },
      get canReact() { return canReact(); },
      press(key) {
        if (!running()) return false;
        const board = boards.find(item => item.node.contains(key));
        if (board && boardPrefs[board.id] && canReact()) {
          const options = current();
          const speed = options.reactionLinked ? options.speed : options.reactionSpeed;
          onReaction(key, {
            effect: options.reaction,
            color: options.reactionColor,
            brightness: options.reactionLinked ? options.brightness : options.reactionBrightness,
            speed: (speed - 1) * 20,
            rainbow: options.reactionRainbow,
            targets: boards.filter(item => boardPrefs[item.id]).flatMap(item => item.keys),
          });
        }
        return true;
      },
    };
  }

  window.medvedMusicPreview = { create, sampleAt, intensity };
})();
