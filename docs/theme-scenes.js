(() => {
  const width = 240;
  const height = 135;
  const clockFont = '"Times New Roman", serif';
  const dateFormat = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "long" });
  const weekdayFormat = new Intl.DateTimeFormat("ru-RU", { weekday: "long" });
  const motion = matchMedia("(prefers-reduced-motion: reduce)");

  function newCanvas(canvasWidth, canvasHeight) {
    const canvas = document.createElement("canvas");
    canvas.width = canvasWidth;
    canvas.height = canvasHeight;
    return canvas;
  }

  function loadLayer(name) {
    const image = new Image();
    image.src = "assets/scenes/" + name;
    return image.decode().then(() => image);
  }

  function drawCover(context, image, overscan = 0) {
    const scale = Math.max(
      (width + overscan) / image.naturalWidth,
      (height + overscan) / image.naturalHeight,
    );
    const w = image.naturalWidth * scale;
    const h = image.naturalHeight * scale;
    context.drawImage(image, (width - w) / 2, (height - h) / 2, w, h);
  }

  const panelStyles = {
    bear: {
      weekday: "#e4bf85", readout: "#fff0d9", minute: "#f04743", divider: "#e14245",
      firstRule: [0, 42.5, 131], weekdaySize: 15.5, dateSize: 17, calendarWidth: 105,
      clockX: 4, colonWidth: 15, clockWeight: "700",
      lamp: "#161614", lampEdge: "#b49a78", active: "#e4bf85", label: "#fff0d9",
    },
    daisy: {
      weekday: "#1c4a5d", readout: "#143e54", minute: "#143e54", divider: "#2f705ba6",
      firstRule: [3, 47, 126], weekdaySize: 17, dateSize: 17, calendarWidth: 121,
      clockX: 9, colonWidth: 17, clockWeight: "900",
      lamp: "#d8e8d1", lampEdge: "#426d59", active: "#3b8749", label: "#173f4c",
    },
    sunrise: {
      weekday: "#e4bf85", readout: "#fff1dc", minute: "#fff1dc", divider: "#f04743",
      firstRule: [3, 47, 126], weekdaySize: 18.75, dateSize: 17, calendarWidth: 121,
      clockX: 9, colonWidth: 17, clockWeight: "900",
      lamp: "#161614", lampEdge: "#b49a78", active: "#e4bf85", label: "#fff0d9",
    },
  };

  function paintPanel(context, now, caps, theme) {
    const style = panelStyles[theme];
    const bear = theme === "bear";
    const daisy = theme === "daisy";
    const weekday = weekdayFormat.format(now);
    context.textAlign = "center";
    context.fillStyle = style.weekday;
    context.font = `${daisy ? "700 " : ""}${style.weekdaySize}px ${clockFont}`;
    context.fillText(bear ? weekday.toUpperCase() : weekday.charAt(0).toUpperCase() + weekday.slice(1),
      65.625, 17.5, style.calendarWidth);
    context.fillStyle = style.readout;
    context.font = `${daisy ? "700 " : ""}${style.dateSize}px ${clockFont}`;
    context.fillText(dateFormat.format(now), 65.625, 37.5, style.calendarWidth);

    context.fillStyle = style.divider;
    context.fillRect(...style.firstRule, 0.8);
    context.fillStyle = daisy ? "#1c4a5d4d" : "#d3a4666b";
    context.fillRect(4, 98, 109, 1);

    const hour = String(now.getHours()).padStart(2, "0");
    const minute = String(now.getMinutes()).padStart(2, "0");
    context.save();
    context.font = `${style.clockWeight} 51px ${clockFont}`;
    for (const [index, glyph] of [...hour, ":", ...minute].entries()) {
      const colon = index === 2;
      const cellWidth = colon ? style.colonWidth : 23;
      const start = style.clockX + index * 24 + (index > 2 ? style.colonWidth - 23 : 0);
      context.fillStyle = index < 2 ? style.readout : style.minute;
      context.globalAlpha = colon && now.getSeconds() % 2 ? (theme === "sunrise" ? 0 : 0.46) : 1;
      context.fillText(glyph, start + cellWidth / 2, 87.5, cellWidth);
    }
    context.restore();

    context.textAlign = "left";
    context.font = '13px Georgia, "Times New Roman", serif';
    for (const [label, x, y, active] of [
      ["WIN", 5, 104, daisy], ["CAPS", 5, 121, caps],
      ["FN", 56, 104, false], ["INS", 56, 121, false],
    ]) {
      context.fillStyle = active ? style.active : style.lamp;
      context.fillRect(x, y, 9.5, 9.5);
      context.strokeStyle = style.lampEdge;
      context.lineWidth = 0.65;
      context.strokeRect(x, y, 9.5, 9.5);
      context.fillStyle = style.label;
      context.fillText(label, x + 14, y + 9);
    }
  }

  async function bearScene(context) {
    const [background, bear, eye, farEye] = await Promise.all([
      "bear-background.webp", "bear.webp", "bear-eye.webp", "bear-eye-far.webp",
    ].map(loadLayer));
    const x = 44, y = 40, bearWidth = 202.25, bearHeight = 113.75;
    function paintEye(image, [left, top, w, h], amount) {
      const eyeX = x + left * bearWidth / 960;
      const eyeY = y + top * bearHeight / 540;
      const eyeWidth = w * bearWidth / 960;
      const eyeHeight = h * bearHeight / 540;
      const band = eyeHeight * amount / 2;
      context.save();
      context.beginPath();
      context.rect(eyeX, eyeY, eyeWidth, band);
      context.rect(eyeX, eyeY + eyeHeight - band, eyeWidth, band);
      context.clip();
      context.drawImage(image, eyeX, eyeY, eyeWidth, eyeHeight);
      context.restore();
    }

    return (now, caps, blink) => {
      context.drawImage(background, 0, 0, width, height);
      context.fillStyle = "rgba(4,4,4,.85)";
      context.fillRect(0, 0, 131.25, height);
      context.fillStyle = "rgba(211,164,102,.35)";
      context.fillRect(131, 0, 0.4, height);
      context.drawImage(bear, x, y, bearWidth, bearHeight);
      if (blink > 0) {
        paintEye(farEye, [372, 108, 34, 23], blink);
        paintEye(eye, [438, 92, 69, 46], blink);
      }
      paintPanel(context, now, caps, "bear");
    };
  }

  async function sunriseScene(context) {
    const names = [
      "sunrise-background.png", "sunrise-body.png", "sunrise-head.png",
      ...Array.from({ length: 8 }, (_, index) => `sunrise-eye-${index + 1}.png`),
    ];
    const [background, body, head, ...eyes] = await Promise.all(names.map(loadLayer));
    const x = 46.56, y = 10.8, w = 210, h = w * 630 / 1038;
    const headOutline = new Path2D();
    const headPoints = [
      [0, 0], [100, 0], [100, 60], [95, 62], [90, 65], [85, 68], [80, 72], [75, 76],
      [70, 79], [65, 80], [60, 80], [55, 78], [50, 75], [46, 71], [42, 67], [38, 63],
      [34, 60], [0, 60],
    ];
    headOutline.moveTo(x, y);
    for (const [px, py] of headPoints.slice(1)) headOutline.lineTo(x + w * px / 100, y + h * py / 100);
    headOutline.closePath();

    const shade = context.createLinearGradient(0, 0, 168, 0);
    shade.addColorStop(0, "rgba(0,4,8,.08)");
    shade.addColorStop(0.69, "rgba(0,4,8,.04)");
    shade.addColorStop(1, "transparent");
    const panel = context.createLinearGradient(0, 0, 131, 0);
    panel.addColorStop(0, "rgba(3,4,4,.62)");
    panel.addColorStop(0.82, "rgba(4,4,4,.58)");
    panel.addColorStop(1, "rgba(7,7,7,.46)");

    return (now, caps, blink) => {
      drawCover(context, background, 0.75);
      context.fillStyle = shade;
      context.fillRect(0, 0, width, height);
      context.fillStyle = panel;
      context.fillRect(0, 0, 131, height);
      context.drawImage(body, x, y, w, h);
      context.save();
      context.clip(headOutline);
      context.drawImage(head, x, y, w, h);
      context.restore();
      if (blink > 0) {
        const index = Math.min(7, Math.floor(blink * 8));
        context.drawImage(eyes[index], x, y, w, h);
      }
      paintPanel(context, now, caps, "sunrise");
    };
  }

  async function daisyScene(context) {
    const [background, closedEyes] = await Promise.all([
      "daisy-background.png", "daisy-blink.png",
    ].map(loadLayer));
    // The clipping curves come from the theme's original eye animation.
    const eyes = [
      { x0: 1187, x1: 1261, y0: 312, y1: 388, cx: 1223.909, a: 0.008372, b: -0.158452, c: 356.621 },
      { x0: 1325, x1: 1399, y0: 296, y1: 372, cx: 1361.059, a: 0.008468, b: -0.118461, c: 337.041 },
    ];
    const shade = context.createLinearGradient(0, 0, 168, 0);
    shade.addColorStop(0, "rgba(242,250,255,.12)");
    shade.addColorStop(0.68, "rgba(242,250,255,.04)");
    shade.addColorStop(1, "transparent");
    const panel = context.createLinearGradient(0, 0, 131.25, 0);
    panel.addColorStop(0, "rgba(245,252,255,.20)");
    panel.addColorStop(0.82, "rgba(245,252,255,.11)");
    panel.addColorStop(1, "transparent");

    return (now, caps, blink) => {
      drawCover(context, background, 0.75);
      if (blink > 0) {
        const path = new Path2D();
        const scale = Math.max((width + 0.75) / 1672, (height + 0.75) / 941);
        const mapX = x => (width - 1672 * scale) / 2 + x * scale;
        const mapY = y => (height - 941 * scale) / 2 + y * scale;
        for (const { x0, x1, y0, y1, cx, a, b, c } of eyes) {
          const middle = (x0 + x1) / 2;
          const curve = x => a * (x - cx) ** 2 + b * (x - cx) + c;
          const left = curve(x0), right = curve(x1);
          const mid = 2 * curve(middle) - (left + right) / 2;
          const top = y => mapY(y0 + (y - y0) * blink);
          const bottom = y => mapY(y1 + (y - y1) * blink);
          path.moveTo(mapX(x0), mapY(y0));
          path.lineTo(mapX(x1), mapY(y0));
          path.lineTo(mapX(x1), top(right));
          path.quadraticCurveTo(mapX(middle), top(mid), mapX(x0), top(left));
          path.closePath();
          path.moveTo(mapX(x0), bottom(left));
          path.quadraticCurveTo(mapX(middle), bottom(mid), mapX(x1), bottom(right));
          path.lineTo(mapX(x1), mapY(y1));
          path.lineTo(mapX(x0), mapY(y1));
          path.closePath();
        }
        context.save();
        context.clip(path);
        drawCover(context, closedEyes, 0.75);
        context.restore();
      }

      context.fillStyle = shade;
      context.fillRect(0, 0, width, height);
      context.fillStyle = panel;
      context.fillRect(0, 0, 131.25, height);
      paintPanel(context, now, caps, "daisy");
    };
  }

  function countdownScene(context) {
    const screen = context.canvas;
    const textFamily = '"Segoe UI", sans-serif';
    const digitsFamily = '"Arial Black", "Segoe UI", sans-serif';
    const dayForms = { one: "день", few: "дня", many: "дней", other: "дня" };
    const dayPlural = new Intl.PluralRules("ru");
    const indicatorBandY = 116;
    const indicatorSize = 6;
    const indicatorFont = `700 12px ${textFamily}`;
    const indicatorKeys = ["win", "caps", "fn", "insert"];
    const indicatorLabels = ["WIN", "CAPS", "FN", "INS"];
    // Canvas renderer from the published «Новогодний отсчёт» theme 0.0.6.
    function indicatorRow(count) {
      const measure = newCanvas(1,1).getContext('2d');
      measure.font = indicatorFont;
      const lampY = indicatorBandY + 7;
      const labelGap = 5, groupGap = 8;
      const labels = indicatorLabels.slice(0,count).map(label => measure.measureText(label));
      const rowWidth = labels.reduce((sum, label) => sum + indicatorSize + labelGap +
        label.actualBoundingBoxLeft + label.actualBoundingBoxRight, (count-1)*groupGap);
      const {actualBoundingBoxAscent:ascent,actualBoundingBoxDescent:descent} =
        measure.measureText(indicatorLabels.join(''));
      const baseline = Math.round(lampY + (indicatorSize + ascent - descent) / 2);
      let left = (width - rowWidth) / 2;
      const rects = labels.map(label => {
        const x = Math.round(left);
        left += indicatorSize + labelGap + label.actualBoundingBoxLeft + label.actualBoundingBoxRight + groupGap;
        return {x,y:lampY,w:indicatorSize,h:indicatorSize};
      });
      return {
        rects, active: '#ffd37f',
        paint(ctx, activeLocks = {}) {
          ctx.save();
          ctx.font = indicatorFont;
          ctx.textAlign = 'left';
          ctx.textBaseline = 'alphabetic';
          for (const [index, {x,y,w,h}] of rects.entries()) {
            ctx.fillStyle = '#507484';
            ctx.fillRect(x-1,y-1,w+2,h+2);
            ctx.fillStyle = activeLocks[indicatorKeys[index]] ? this.active : '#1e3547';
            ctx.fillRect(x,y,w,h);
            ctx.fillStyle = '#bfdae2';
            ctx.fillText(indicatorLabels[index],x+w+labelGap+labels[index].actualBoundingBoxLeft,baseline);
          }
          ctx.restore();
        }
      };
    }

    function polygon(ctx, points, fill) {
      ctx.beginPath();
      ctx.moveTo(...points[0]);
      for (const point of points.slice(1)) ctx.lineTo(...point);
      ctx.closePath();
      ctx.fillStyle = fill;
      ctx.fill();
    }

    function gradient(ctx, x1, y1, x2, y2, stops) {
      const paint = ctx.createLinearGradient(x1, y1, x2, y2);
      for (const [at, color] of stops) paint.addColorStop(at, color);
      return paint;
    }

    function glow(ctx, x, y, radius, color) {
      const paint = ctx.createRadialGradient(x, y, 0, x, y, radius);
      paint.addColorStop(0, color);
      paint.addColorStop(1, 'transparent');
      ctx.fillStyle = paint;
      ctx.fillRect(x - radius, y - radius, 2 * radius, 2 * radius);
    }

    function star(ctx, x, y, outer, inner, color) {
      const points = Array.from({ length: 10 }, (_, index) => {
        const angle = -Math.PI / 2 + index * Math.PI / 5;
        const radius = index % 2 ? inner : outer;
        return [x + Math.cos(angle) * radius, y + Math.sin(angle) * radius];
      });
      polygon(ctx, points, color);
    }

    function forestTree(ctx, x, base, size, color) {
      const y = base - size;
      polygon(ctx, [[x,y],[x+size*.22,y+size*.48],[x+size*.14,y+size*.45],
        [x+size*.32,base],[x-size*.32,base],[x-size*.16,y+size*.48],[x-size*.22,y+size*.49]], color);
    }

    function treeTier(ctx, x, y, spread, depth) {
      const end = y + depth;
      const needles = [[x,y],[x+spread*.18,y+depth*.39],[x+spread*.46,y+depth*.62],
        [x+spread*.68,y+depth*.73],[x+spread,end-1],[x+spread*.68,end+2],
        [x+spread*.5,end],[x+spread*.12,end+3],[x-spread*.43,end+1],[x-spread*.75,end+3],
        [x-spread,end],[x-spread*.74,y+depth*.7],[x-spread*.45,y+depth*.53],[x-spread*.21,y+depth*.34]];
      polygon(ctx, needles, gradient(ctx, x-spread, y, x+spread*.67, end,
        [[0,'#487e6b'],[.46,'#235b55'],[1,'#0b292f']]));
      polygon(ctx, [[x,y],[x+spread*.21,y+depth*.4],[x+spread*.5,y+depth*.64],
        [x+spread*.74,y+depth*.77],[x+spread*.52,y+depth*.79],[x+spread*.28,y+depth*.64],
        [x+spread*.08,y+depth*.63],[x-spread*.05,y+depth*.45],[x-spread*.24,y+depth*.53],
        [x-spread*.48,y+depth*.68],[x-spread*.67,y+depth*.71],[x-spread*.44,y+depth*.51],
        [x-spread*.22,y+depth*.33]], gradient(ctx, x-spread, y, x+spread*.65, end,
        [[0,'#e1f1e9'],[.64,'#a8c9c6'],[1,'#68899d']]));
    }

    function gift(ctx, x, y, w, h, color, side, ribbon) {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
      polygon(ctx, [[x+w,y],[x+w+3,y-2],[x+w+3,y+h-2],[x+w,y+h]], side);
      polygon(ctx, [[x,y],[x+3,y-2],[x+w+3,y-2],[x+w,y]], side);
      ctx.fillStyle = ribbon;
      ctx.fillRect(x+Math.floor(w/2)-1,y-2,2,h+2);
      ctx.fillRect(x,y+3,w,2);
      ctx.strokeStyle = ribbon;
      ctx.lineWidth = .7;
      ctx.beginPath();
      const bow = x+w/2;
      ctx.moveTo(bow,y-1);
      ctx.bezierCurveTo(bow-9,y-7,bow-6,y-8,bow,y-1);
      ctx.bezierCurveTo(bow+6,y-8,bow+9,y-7,bow,y-1);
      ctx.stroke();
    }

    function paintBackground(ctx) {
      ctx.fillStyle = gradient(ctx, 22, 0, 217, 134, [[0,'#050d23'],[.52,'#102b44'],[1,'#1d4b59']]);
      ctx.fillRect(0, 0, width, height);
      glow(ctx, 193, 71, 62, '#79aab647');
      glow(ctx, 180, 34, 26, '#ffe29b27');

      let seed = 2612026;
      const random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      for (let i = 0; i < 76; i++) {
        const x = Math.floor(random() * width);
        const y = Math.floor(random() * 113);
        const size = i % 13 === 0 ? 1.5 : .85;
        ctx.fillStyle = `rgba(211,240,255,${(x < 141 ? .12 : .20) + random() * .33})`;
        ctx.fillRect(x, y, size, size);
      }
      star(ctx, 226, 17, 3.9, 1, '#d7e8f4');
      star(ctx, 156, 35, 3.5, .8, '#b8d7e4');
      star(ctx, 232, 60, 2.45, .62, '#d8e6e3');

      polygon(ctx, [[139,96],[155,85],[165,86],[179,72],[188,80],[211,62],[223,76],[240,72],[240,135],[139,135]], '#21475e');
      polygon(ctx, [[146,99],[179,72],[188,80],[211,62],[223,76],[210,70],[196,87],[188,84],[178,80]], '#42667a');
      for (const [x, y, size, color] of [[152,113,22,'#1a4756'],[231,119,38,'#183b4e'],
        [221,115,24,'#245e65'],[146,118,19,'#193d4c'],[238,124,23,'#264e5d']]) forestTree(ctx,x,y,size,color);
      ctx.fillStyle = gradient(ctx, 170, 104, 185, 140, [[0,'#668e9d'],[.5,'#adc7c5'],[1,'#536f88']]);
      ctx.beginPath();
      ctx.moveTo(136, 129);
      ctx.bezierCurveTo(155,113,196,115,209,111);
      ctx.quadraticCurveTo(230,107,240,114);
      ctx.lineTo(240,135);
      ctx.lineTo(130,135);
      ctx.closePath();
      ctx.fill();

      glow(ctx, 186, 114, 38, '#ffc58f50');
      ctx.fillStyle = '#513d38';
      ctx.fillRect(183,104,7,17);
      const tiers = [[185,61,40,52],[185,53,33,45],[187,44,27,42],[186,36,22,36],[186,29,17,28],[186,22,12,24]];
      for (const tier of tiers) treeTier(ctx, ...tier);

      ctx.strokeStyle = '#c3a7789d';
      ctx.lineWidth = .65;
      for (const [left, top, mid, bend, right, bottom] of [[177,48,183,59,200,53],[166,68,181,80,209,68],
        [154,87,182,105,217,88],[150,105,183,124,221,104]]) {
        ctx.beginPath();
        ctx.moveTo(left,top);
        ctx.quadraticCurveTo(mid,bend,right,bottom);
        ctx.stroke();
      }
      glow(ctx, 186, 23, 16, '#ffd375a8');
      star(ctx, 186, 23, 8.3, 3.25, '#ffd984');
      star(ctx, 186, 23, 4.2, 1.7, '#fff5cc');

      gift(ctx, 158, 118, 15, 11, '#a15856', '#673944', '#ffd897');
      gift(ctx, 176, 120, 12, 11, '#3f7976', '#28545d', '#ddc67e');
      gift(ctx, 200, 116, 17, 13, '#965552', '#683e48', '#ffe1a1');
      gift(ctx, 219, 122, 10, 8, '#567986', '#34556d', '#d2e8de');

      ctx.fillStyle = gradient(ctx, 0, 0, 154, 0, [[0,'#03091631'],[.85,'#03091629'],[1,'transparent']]);
      ctx.fillRect(0,0,154,height);
      ctx.fillStyle = gradient(ctx,0,indicatorBandY,0,height,[[0,'#081625b8'],[1,'#081625e8']]);
      ctx.fillRect(0,indicatorBandY,width,height-indicatorBandY);
      ctx.fillStyle = '#52778499';
      ctx.fillRect(0,indicatorBandY,width,1);
    }

    const lights = [[181,53],[188,55],[197,54],[168,69],[176,73],[184,75],[194,74],[205,70],
      [157,89],[165,94],[175,96],[185,98],[196,96],[206,93],[216,89],
      [152,106],[163,112],[173,115],[184,115],[199,113],[211,110],[221,104]];
    const snow = Array.from({length: 24}, (_, index) => ({
      x: 139 + index*53%99, y: index*29%135, speed: 5+index*7%12,
      phase: index*2.39, size: index%7===0?1.35:.8
    }));

    function bulb(halo, core) {
      const sprite = newCanvas(Math.max(1,Math.round(14*screen.width/width)),
        Math.max(1,Math.round(14*screen.height/height)));
      const light = sprite.getContext('2d');
      light.setTransform(sprite.width/14,0,0,sprite.height/14,0,0);
      glow(light,7,7,7,halo);
      light.fillStyle = core;
      light.fillRect(6.3,6.3,1.4,1.4);
      return sprite;
    }

    function paintAnimation(seconds, still) {
      context.save();
      context.beginPath();
      context.rect(0,0,width,indicatorBandY);
      context.clip();
      for (const [index,[x,y]] of lights.entries()) {
        const wave = .5+.5*Math.sin(seconds*(1.15+index%4*.26)+index*2.399);
        context.globalAlpha = still ? .85 : .40 + .60*wave*wave;
        context.drawImage(index%5===3?coral:amber,x-7,y-7,14,14);
      }
      if (!still) {
        context.fillStyle = '#edfaff';
        for (const flake of snow) {
          const x = flake.x + 3*Math.sin(seconds*.68+flake.phase);
          const y = (flake.y+seconds*flake.speed)%(height+5)-3;
          context.globalAlpha = .25+.24*(.5+.5*Math.sin(flake.phase+seconds));
          context.fillRect(x,y,flake.size,flake.size);
        }
      }
      context.restore();
    }

    function countdown(now) {
      const year = now.getFullYear();
      const beginning = new Date(year,0,1);
      const target = new Date(year+1,0,1);
      const total = Math.max(0,Math.ceil((target-now)/1000));
      return {
        year, celebrating: now-beginning<60000,
        days: Math.floor(total/86400), hours: Math.floor(total/3600)%24,
        minutes: Math.floor(total/60)%60, seconds: total%60
      };
    }

    function drawCountdown(now) {
      const time = countdown(now);
      const ctx = readoutContext;
      const dayForm = dayForms[dayPlural.select(time.days)];
      ctx.clearRect(0,0,width,height);
      ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'left';
      ctx.fillStyle = '#e5c783';
      ctx.font = '700 9px '+textFamily;
      ctx.fillText(time.celebrating?'С НОВЫМ ГОДОМ!':'ДО НОВОГО ГОДА',19,24);
      star(ctx,13,21,3.65,1.2,'#ffd782');
      ctx.fillStyle = '#9b84569c';
      ctx.fillRect(10,31,132,1);

      if (time.celebrating) {
        ctx.textAlign = 'center';
        ctx.font = '400 38px '+digitsFamily;
        ctx.fillStyle = '#fff4df';
        ctx.fillText(String(time.year),76,83,130);
        screen.setAttribute('aria-label','С Новым годом! '+time.year);
        return;
      }

      if (time.days>0) {
        ctx.fillStyle = '#fff4df';
        ctx.font = '400 36px '+digitsFamily;
        const days = String(time.days);
        ctx.fillText(days,11,71);
        const afterDays = 17 + ctx.measureText(days).width;
        ctx.font = '600 13px '+textFamily;
        ctx.fillStyle = '#f4d28d';
        ctx.fillText(dayForm,afterDays,69);
      }

      const baseline = time.days>0?101:76;
      const slots = [30,76,122];
      const groups = [time.hours,time.minutes,time.seconds].map(value=>String(value).padStart(2,'0'));
      ctx.textAlign = 'center';
      ctx.font = (time.days>0?'400 21px ':'400 24px ')+digitsFamily;
      for (let index=0;index<slots.length;index++) {
        ctx.fillStyle = index===2?'#f9d991':'#fff4df';
        ctx.fillText(groups[index],slots[index],baseline);
      }
      ctx.fillStyle = '#bb9c62';
      ctx.fillText(':',53,baseline-1);
      ctx.fillText(':',99,baseline-1);
      screen.setAttribute('aria-label','До Нового года '+time.days+' '+dayForm+' '+groups.join(':'));
    }
    const background = newCanvas(1, 1);
    const backgroundContext = background.getContext("2d");
    const readout = newCanvas(1, 1);
    const readoutContext = readout.getContext("2d");
    const indicators = indicatorRow(4);
    let amber;
    let coral;
    let readoutSecond;

    return (now, caps, blink, timestamp) => {
      if (background.width !== screen.width || background.height !== screen.height) {
        for (const layer of [backgroundContext, readoutContext]) {
          layer.canvas.width = screen.width;
          layer.canvas.height = screen.height;
          layer.setTransform(screen.width / width, 0, 0, screen.height / height, 0, 0);
        }
        paintBackground(backgroundContext);
        amber = bulb("#ffc038d8", "#fff5b4");
        coral = bulb("#ff6d708d", "#ffd1bd");
        readoutSecond = undefined;
      }
      const second = Math.floor(now.getTime() / 1000);
      if (readoutSecond !== second) {
        readoutSecond = second;
        drawCountdown(now);
      }
      context.drawImage(background, 0, 0, width, height);
      paintAnimation(timestamp / 1000, motion.matches);
      context.drawImage(readout, 0, 0, width, height);
      indicators.paint(context, { caps });
    };
  }

  const renderers = { bear: bearScene, daisy: daisyScene, countdown: countdownScene, sunrise: sunriseScene };
  const watchers = new Map();
  const observer = typeof IntersectionObserver === "function"
    ? new IntersectionObserver(entries => {
      for (const entry of entries) watchers.get(entry.target)?.(entry.isIntersecting);
    })
    : null;

  for (const figure of document.querySelectorAll("[data-theme-scene]")) {
    const theme = figure.dataset.themeScene;
    const createRenderer = renderers[theme];
    const canvas = figure.querySelector("canvas");
    const context = canvas?.getContext("2d");
    if (!createRenderer || !context) continue;

    const previewFrame = canvas.parentElement;
    const fallback = previewFrame.querySelector("img");
    const isCountdown = theme === "countdown";
    const primary = figure.querySelector("[data-scene-action=primary]");
    const secondary = figure.querySelector("[data-scene-action=secondary]");
    let visible = !observer;
    let render;
    let loading = false;
    let frame = 0;
    let wake = 0;
    let lastPaint = -Infinity;
    let blinkStarted = -Infinity;
    let paintedBlink = false;
    let caps = false;

    const onScreen = () => visible && !document.hidden && !figure.closest("[hidden]");

    function resizeCanvas() {
      const measure = canvas.hidden ? fallback : canvas;
      const cssWidth = measure?.getBoundingClientRect().width || previewFrame.clientWidth;
      if (!cssWidth) return;
      const pixelWidth = Math.max(width, Math.round(cssWidth * window.devicePixelRatio));
      const pixelHeight = Math.round(pixelWidth * height / width);
      if (canvas.width === pixelWidth && canvas.height === pixelHeight) return;

      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
      context.setTransform(pixelWidth / width, 0, 0, pixelHeight / height, 0, 0);
      context.imageSmoothingQuality = "high";
    }

    function paint(timestamp) {
      frame = 0;
      if (!onScreen()) return;

      const blinkAge = timestamp - blinkStarted;
      const blinking = blinkAge >= 0 && blinkAge < 220;
      const blink = !blinking ? 0 : motion.matches ? 1 : Math.sin(blinkAge / 220 * Math.PI);
      if (timestamp - lastPaint >= 31 || (paintedBlink && !blinking)) {
        lastPaint = timestamp;
        paintedBlink = blinking;
        render(new Date(), caps, blink, timestamp);
      }

      if ((isCountdown && !motion.matches) || blinking) {
        frame = requestAnimationFrame(paint);
      } else {
        wake = setTimeout(schedule, 1015 - Date.now() % 1000);
      }
    }

    function schedule() {
      cancelAnimationFrame(frame);
      clearTimeout(wake);
      if (!onScreen()) return;
      resizeCanvas();
      if (render) {
        lastPaint = -Infinity;
        frame = requestAnimationFrame(paint);
        return;
      }
      if (loading) return;
      loading = true;
      Promise.resolve().then(() => createRenderer(context)).then(renderer => {
        renderer(new Date(), caps, 0, performance.now());
        render = renderer;
        if (fallback) fallback.hidden = true;
        canvas.hidden = false;
        const capsButton = isCountdown ? primary : secondary;
        if (capsButton) {
          capsButton.textContent = "CAPS";
          capsButton.setAttribute("aria-pressed", "false");
          capsButton.addEventListener("click", () => {
            caps = !caps;
            capsButton.setAttribute("aria-pressed", String(caps));
            schedule();
          });
          capsButton.hidden = false;
        }
        if (!isCountdown && primary) {
          primary.textContent = "Моргнуть";
          primary.addEventListener("click", () => {
            blinkStarted = performance.now();
            schedule();
          });
          primary.hidden = false;
        }
        schedule();
      }).catch(() => {
        // The original still image remains available if a layer cannot load.
      });
    }

    if (observer) {
      watchers.set(figure, isVisible => {
        visible = isVisible;
        schedule();
      });
      observer.observe(figure);
    } else {
      const panel = figure.closest("[role=tabpanel]");
      if (panel && typeof MutationObserver === "function") {
        new MutationObserver(schedule).observe(panel, { attributes: true, attributeFilter: ["hidden"] });
      }
      schedule();
    }
    if (typeof ResizeObserver === "function") {
      new ResizeObserver(schedule).observe(previewFrame);
    }
    window.addEventListener("resize", schedule, { passive: true });
    document.addEventListener("visibilitychange", schedule);
    motion.addEventListener?.("change", schedule);
  }
})();
