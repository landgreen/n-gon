"use strict";

//seedRng, Math.hash, Math.seededRandom, and seededShuffle live in js/seed.js
seedRng.setNextSeed(seedRng.generateSeed());
seedRng.init(Math.initialSeed);
function vertexCollision(v1, v1End, domains, minHitDistance2 = 0) {  //= [map, body, [playerBody, playerHead]]     //m.isCloak ? [map, body] : [map, body, [playerBody, playerHead]]
    let best = { x: null, y: null, dist2: Infinity, who: null, v1: null, v2: null };
    const rayX = v1End.x - v1.x;
    const rayY = v1End.y - v1.y;
    const rayMinX = v1.x < v1End.x ? v1.x : v1End.x;
    const rayMaxX = v1.x > v1End.x ? v1.x : v1End.x;
    const rayMinY = v1.y < v1End.y ? v1.y : v1End.y;
    const rayMaxY = v1.y > v1End.y ? v1.y : v1End.y;
    for (let d = 0; d < domains.length; d++) {
        const domain = domains[d];
        for (let i = 0; i < domain.length; ++i) {
            const bounds = domain[i].bounds;
            if (rayMaxX < bounds.min.x || bounds.max.x < rayMinX || rayMaxY < bounds.min.y || bounds.max.y < rayMinY) continue;
            if (domain[i].mob && !domain[i].alive) continue;
            const vertices = domain[i].vertices;
            const count = vertices.length;
            for (let j = 0; j < count; j++) {
                const p1 = vertices[j];
                const p2 = vertices[j + 1 < count ? j + 1 : 0];
                const edgeX = p2.x - p1.x;
                const edgeY = p2.y - p1.y;
                const denominator = edgeY * rayX - edgeX * rayY;
                if (denominator !== 0) {
                    const offsetY = v1.y - p1.y;
                    const offsetX = v1.x - p1.x;
                    const a = (edgeX * offsetY - edgeY * offsetX) / denominator;
                    const b = (rayX * offsetY - rayY * offsetX) / denominator;
                    //Edges include their corners. At equal distance the first edge supplies the reflection.
                    if (!(a > 0 && a < 1 && b >= 0 && b <= 1)) continue;
                    const x = v1.x + a * rayX;
                    const y = v1.y + a * rayY;
                    const dx = v1.x - x;
                    const dy = v1.y - y;
                    const dist2 = dx * dx + dy * dy;
                    if (dist2 >= minHitDistance2 && dist2 < best.dist2) {
                        best = {
                            x: x,
                            y: y,
                            dist2: dist2,
                            who: domain[i],
                            v1: p1,
                            v2: p2
                        };
                    }
                }
            }
        }
    }
    return best
}

// prompts to reload and exit  for JUNK tech named "beforeunload"
function beforeUnloadEventListener(event) {
    event.preventDefault();
    if (tech.isExitPrompt) {
        m.damageDone *= 1.25
        // simulation.inGameConsole(`<strong class='color-d'>damage</strong> <span class='color-symbol'>*=</span> ${1.25}`)
        simulation.inGameConsole(`<span class='color-var'>tech</span>.<strong class='color-d'>damage</strong> *= ${1.25} //beforeunload`);
        if (Math.random() < 0.25) {
            removeEventListener('beforeunload', beforeUnloadEventListener);
        }
    }
}
// addEventListener('beforeunload', beforeUnloadEventListener);


// // 1. Fix for exiting the lock (Document level)
// document.exitPointerLock = document.exitPointerLock ||
//     document.mozExitPointerLock ||
//     document.webkitExitPointerLock ||
//     function () { return; };

// // 2. Fix for requesting the lock (Element level)
// if (typeof Element !== 'undefined') {
//     Element.prototype.requestPointerLock = Element.prototype.requestPointerLock ||
//         Element.prototype.mozRequestPointerLock ||
//         Element.prototype.webkitRequestPointerLock ||
//         function () { return; };
// }

// //block pointer lock on some systems
// if (!('pointerLockElement' in document || 'webkitPointerLockElement' in document)) {
//     console.log("pointer lock disabled");
// }



//collision groups
//   cat.player | cat.map | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet | cat.mobShield | cat.phased
const cat = {
    player: 0x1,
    map: 0x10,
    body: 0x100,
    bullet: 0x1000,
    powerUp: 0x10000,
    mob: 0x100000,
    mobBullet: 0x1000000,
    mobShield: 0x10000000,
    phased: 0x100000000,
}

let color = { //light
    // background: "#ddd", // used instead:  document.body.style.backgroundColor
    block: "rgba(140,140,140,0.85)",
    blockS: "#222",
    rope: "#554637",
    map: "#444",
    bullet: "#000"
}

// const color = { //dark
//     background: "#333",
//     block: "#444",
//     blockS: "#aab",
//     map: "#556",
//     bullet: "#fff"
// }

// const color = { //dark
//     background: "#999",
//     block: "#888",
//     blockS: "#111",
//     map: "#444",
// }

// shrink power up selection menu
// if (screen.height < 800) {
//     document.getElementById("choose-grid").style.fontSize = "1em"; //1.3em is normal
//     if (screen.height < 600) document.getElementById("choose-grid").style.fontSize = "0.8em"; //1.3em is normal
// }


//**********************************************************************
//set up canvas
//**********************************************************************
const canvas = document.getElementById("canvas");
//using "const" causes problems in safari when an ID shares the same name.
const ctx = canvas.getContext("2d");
// const ctx = canvas.getContext('2d', { alpha: false }); //optimization, this works if you wipe with the background color of each level
document.body.style.backgroundColor = "#fff";

//disable pop up menu on right click
document.oncontextmenu = function () {
    return false;
}

function setupCanvas() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    canvas.width2 = canvas.width / 2; //precalculated because I use this often (in mouse look)
    canvas.height2 = canvas.height / 2;
    ctx.font = "25px Arial";
    ctx.textAlign = "center";
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    simulation.setZoom();

    if (simulation.isInvertedVertical) {
        ctx.translate(0, canvas.height); // Move the origin down to the bottom
        ctx.scale(1, -1); // Flip vertically
    }
}
setupCanvas();
window.onresize = () => {
    setupCanvas();
    //health bars above 1 max health scale with the window width
    document.getElementById("health-bg").style.width = `${Math.floor(m.healthBarWidth(m.maxHealth))}px`
    m.displayHealth()
    m.lastCalculatedDefense = 0 //this triggers a redraw of the defense bar
    build.layoutPauseTech()
};

//**********************************************************************
// experimental build grid display and pause
//**********************************************************************
//set wikipedia link
for (let i = 0, len = tech.tech.length; i < len; i++) {
    if (!tech.tech[i].link) tech.tech[i].link = `<a target="_blank" href='https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(tech.tech[i].name).replace(/'/g, '%27')}&title=Special:Search' class="link">${tech.tech[i].name}</a>`
}
//player-facing settings global: the title page and pause menu settings drawers run the exact same code players can type in the console
const settings = (() => {
    function logAssignment(name, value) {
        const htmlVal = typeof value === "string"
            ? `"<span class='color-text'>${consoleMirror.escape(JSON.stringify(value).slice(1, -1))}</span>"`
            : consoleMirror.escape(String(value))
        consoleMirror.logSetting(`<span class='color-var'>settings</span>.${name} <span class='color-symbol'>=</span> ${htmlVal}`)
    }
    function logCall(name, arg) {
        const hasArg = arg !== undefined
        const preview = hasArg ? (String(arg).length > 40 ? `${String(arg).slice(0, 24)}…` : String(arg)) : ""
        const htmlArg = hasArg ? `"<span class='color-text'>${consoleMirror.escape(JSON.stringify(preview).slice(1, -1))}</span>"` : ""
        consoleMirror.logSetting(`<span class='color-var'>settings</span>.${name}<span class='color-symbol'>(</span>${htmlArg}<span class='color-symbol'>)</span>`)
    }
    return {
        get isDamageNumbers() {
            return !!localSettings.showDmgNumbers
        },
        set isDamageNumbers(value) {
            const next = Boolean(value)
            localSettings.showDmgNumbers = next
            if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings))
            build.setSettingToggle("show-num", next)
            logAssignment("isDamageNumbers", next)
        },
        get isPerformanceMode() {
            return !!localSettings.isHideHUD
        },
        set isPerformanceMode(value) {
            const next = Boolean(value)
            if (next) logAssignment("isPerformanceMode", next) //log before hiding HUD so the console records turning it on
            localSettings.isHideHUD = next
            if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings))
            build.setSettingToggle("hide-hud", next)
            if (!next) logAssignment("isPerformanceMode", next)
        },
        get isAutoFullscreen() {
            return !!localSettings.isAutoFullscreen
        },
        set isAutoFullscreen(value) {
            const next = Boolean(value)
            localSettings.isAutoFullscreen = next
            if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings))
            build.setSettingToggle("auto-fullscreen", next)
            logAssignment("isAutoFullscreen", next)
        },
        get isLineOfSight() {
            return !!localSettings.isLineOfSight
        },
        set isLineOfSight(value) {
            const next = Boolean(value)
            localSettings.isLineOfSight = next
            if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings))
            build.setSettingToggle("line-of-sight", next)
            simulation.draw.updateLineOfSightSetting()
            logAssignment("isLineOfSight", next)
        },
        get isRoundedCorners() {
            return !!localSettings.isRoundedCorners
        },
        set isRoundedCorners(value) {
            const next = Boolean(value)
            localSettings.isRoundedCorners = next
            if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings))
            build.setSettingToggle("rounded-corners", next)
            build.applyRoundedCorners(next)
            logAssignment("isRoundedCorners", next)
        },
        get uiHue() {
            return build.normalizeUiHue(localSettings.uiHue)
        },
        set uiHue(value) {
            const num = Number(value)
            if (!Number.isFinite(num)) {
                console.warn("settings.uiHue must be a number from 0 to 360")
                return
            }
            const next = build.normalizeUiHue(num)
            localSettings.uiHue = next
            if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings))
            build.applyUiTheme(next, localSettings.uiChroma)
            logAssignment("uiHue", next)
        },
        get uiChroma() {
            return build.normalizeUiChroma(localSettings.uiChroma)
        },
        set uiChroma(value) {
            const num = Number(value)
            if (!Number.isFinite(num)) {
                console.warn("settings.uiChroma must be a number from 0 to 1.5")
                return
            }
            const next = build.normalizeUiChroma(num)
            localSettings.uiChroma = next
            if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings))
            build.applyUiTheme(localSettings.uiHue, next)
            logAssignment("uiChroma", next)
        },
        uiReset() {
            localSettings.uiHue = build.defaultUiHue
            localSettings.uiChroma = build.defaultUiChroma
            if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings))
            build.applyUiTheme(build.defaultUiHue, build.defaultUiChroma)
            logCall("uiReset")
        },
        console() {
            const wrap = document.getElementById("splash-console-wrap")
            if (!wrap) return false
            const isOpen = wrap.hidden
            wrap.hidden = !isOpen
            const btn = document.getElementById("splash-console-toggle")
            if (btn) btn.setAttribute("aria-expanded", String(isOpen))
            logCall("console")
            if (isOpen) {
                consoleMirror.renderSplashLog()
                const input = document.getElementById("splash-console-input")
                if (input) input.focus()
            }
            return isOpen
        },
        get seed() {
            return seedRng.getSelectedSeed()
        },
        set seed(value) {
            const next = String(value ?? "").trim()
            seedRng.setSelectedSeed(next)
            logAssignment("seed", next)
        },
        generate() {
            const next = seedRng.generateSeed()
            settings.seed = next
            return next
        },
        prev() {
            const prev = String(seedRng.previousSeed ?? "").trim()
            if (!prev) return ""
            settings.seed = prev
            return prev
        },
        seedForecast() {
            seedRng.toggleInspector()
            logCall("seedForecast")
        },
        loadCheckpointCode(code) {
            const text = code === undefined ? (document.getElementById("import-save-text")?.value ?? "") : String(code)
            logCall("loadCheckpointCode", text)
            return saveGame.importText(text)
        },
        loadCheckpointFile() {
            logCall("loadCheckpointFile")
            document.getElementById("import-save-file")?.click()
        },
        controls() { //a pop up on the title page, a section inside settings in the pause menu
            if (document.body.classList.contains("pause-open")) {
                const details = document.getElementById("pause-controls-details")
                details.open = !details.open
            } else {
                controlsMenu.toggle()
            }
            logCall("controls")
        },
        levelPool() {
            levelPoolMenu.toggle()
            logCall("levelPool")
        },
        copyCheckpoint() {
            logCall("copyCheckpoint")
            return saveGame.copyCode()
        },
        downloadCheckpoint() {
            logCall("downloadCheckpoint")
            return saveGame.download()
        },
    }
})()

//clicking anywhere on a true/false line toggles it, in settings, the pause menu, autopilot, and the level editor
function clickBoolRow(event) {
    if (event.target.closest?.("button, input, select, textarea, a")) return //these do their own thing
    event.target.closest?.(".le-prop")?.querySelector(":scope > .le-code-bool")?.click()
}
document.addEventListener("click", clickBoolRow, true) //capture, autopilot's settings stop clicks from bubbling

const build = {
    defaultUiHue: 230,
    defaultUiChroma: 1,
    normalizeUiHue(value) {
        const num = Number(value)
        if (!Number.isFinite(num)) return build.defaultUiHue
        const rounded = Math.round(num)
        return rounded === 360 ? 360 : ((rounded % 360) + 360) % 360
    },
    normalizeUiChroma(value) {
        const num = Number(value)
        if (!Number.isFinite(num)) return build.defaultUiChroma
        return Math.round(Math.min(1.5, Math.max(0, num)) * 100) / 100
    },
    syncEditorThemeColors(hue = build.normalizeUiHue(localSettings?.uiHue), chroma = build.normalizeUiChroma(localSettings?.uiChroma)) {
        if (typeof levelEditor === "undefined" || !levelEditor.colors) return
        levelEditor.colors.guide = `oklch(53.5% ${(0.0776 * chroma).toFixed(4)} ${hue} / 0.6)`
        levelEditor.colors.grid = `oklch(48.5% ${(0.1025 * chroma).toFixed(4)} ${hue} / 0.1)`
        levelEditor.colors.axis = `oklch(53.5% ${(0.0776 * chroma).toFixed(4)} ${hue} / 0.45)`
    },
    applyRoundedCorners(isRounded = localSettings?.isRoundedCorners) {
        document.documentElement.classList.toggle("rounded-corners", Boolean(isRounded))
    },
    applyUiTheme(hue = localSettings?.uiHue, chroma = localSettings?.uiChroma) {
        const h = build.normalizeUiHue(hue)
        const c = build.normalizeUiChroma(chroma)
        document.documentElement.style.setProperty("--ui-hue", String(h))
        document.documentElement.style.setProperty("--ui-chroma", String(c))
        for (const prefix of ["", "pause-"]) {
            const hueSlider = document.getElementById(`${prefix}ui-hue-slider`)
            const hueValue = document.getElementById(`${prefix}ui-hue-value`)
            const chromaSlider = document.getElementById(`${prefix}ui-chroma-slider`)
            const chromaValue = document.getElementById(`${prefix}ui-chroma-value`)
            if (hueSlider) hueSlider.value = String(h)
            if (hueValue) hueValue.textContent = String(h)
            if (chromaSlider) chromaSlider.value = String(c)
            if (chromaValue) chromaValue.textContent = String(c)
        }
        build.syncEditorThemeColors(h, c)
    },
    previewUiTheme(hue, chroma) {
        build.applyUiTheme(hue ?? localSettings.uiHue, chroma ?? localSettings.uiChroma)
    },
    uiThemeHTML() {
        const h = build.normalizeUiHue(localSettings.uiHue)
        const c = build.normalizeUiChroma(localSettings.uiChroma)
        return `<div class="le-prop"><span class="color-var" title="hue (0–360) for menus, title page, and level editor — double-click slider to reset">uiHue</span><span class="color-symbol">:</span> <input id="pause-ui-hue-slider" class="settings-theme-slider settings-hue-slider" type="range" min="0" max="360" step="1" value="${h}" aria-label="UI hue" oninput="build.previewUiTheme(this.value, null)" onchange="settings.uiHue = Number(this.value)" ondblclick="settings.uiHue = build.defaultUiHue" /><span id="pause-ui-hue-value" class="settings-theme-val">${h}</span><span class="color-symbol">,</span></div>
                <div class="le-prop"><span class="color-var" title="saturation (0–1.5) for menus, title page, and level editor — 0 is monochrome, double-click slider to reset">uiChroma</span><span class="color-symbol">:</span> <input id="pause-ui-chroma-slider" class="settings-theme-slider settings-chroma-slider" type="range" min="0" max="1.5" step="0.05" value="${c}" aria-label="UI saturation" oninput="build.previewUiTheme(null, this.value)" onchange="settings.uiChroma = Number(this.value)" ondblclick="settings.uiChroma = build.defaultUiChroma" /><span id="pause-ui-chroma-value" class="settings-theme-val">${c}</span><span class="color-symbol">,</span></div>
                <div class="le-prop"><button type="button" id="pause-ui-theme-reset" class="le-code-call" onclick="settings.uiReset(); if (event.detail) this.blur()" title="restore default UI theme">uiReset()</button><span class="color-symbol">,</span></div>`
    },
    setSettingToggle(id, isOn) { //a setting's true/false button, on the title page and in the pause menu, the pause menu's id starts with "pause-"
        for (const el of [document.getElementById(id), document.getElementById(`pause-${id}`)]) {
            if (!el) continue
            el.classList.toggle("is-on", !!isOn)
            el.setAttribute("aria-pressed", String(!!isOn))
            el.textContent = isOn ? "true" : "false"
        }
    },
    settingToggleHTML(id, name, tip, isOn, onclick) { //the pause menu's version of a title page setting, like isDamageNumbers: true
        return `<div class="le-prop"><span class="color-var" title="${tip}">${name}</span><span class="color-symbol">:</span> <button type="button" id="pause-${id}" class="le-code-bool${isOn ? " is-on" : ""}" onclick="${onclick}; if (event.detail) this.blur()" aria-pressed="${!!isOn}" title="click to toggle">${isOn ? "true" : "false"}</button><span class="color-symbol">,</span></div>`
    },
    pauseGrid() {
        seedRng.closeInspector()
        if (document.body.classList.contains("pause-open")) { //refresh without closing sections or clearing the search
            build.generatePauseLeft()
            build.generatePauseRight()
            return
        }
        build.generatePauseLeft(false)
        build.generatePauseRight("")
        document.getElementById("right-HUD").style.display = "none"
        document.getElementById("guns").style.display = "none"
        document.getElementById("field").style.display = "none"
        document.getElementById("health").style.display = "none"
        document.getElementById("health-bg").style.display = "none"
        document.getElementById("defense-bar").style.display = "none"
        document.body.classList.add("pause-open") //the level editor hides its panels under the pause menu
        //show in game console
        simulation.lastLogTime = m.cycle
    },
    pauseDetails: { "simulation-variables-details": 0, "difficulty-parameters-details": 1, "console-log-details": 2, "pause-settings-details": 5, "pause-controls-details": 6 },
    generatePauseLeft(preserveOpen = true) {
        input.endKeySensing()
        const el = document.getElementById("pause-grid-left")
        const details = Object.entries(build.pauseDetails).map(([id, index]) => [
            id,
            (preserveOpen ? document.getElementById(id)?.open : undefined)
                ?? (localSettings.isAllowed && !!localSettings.pauseMenuDetailsOpen[index]),
        ])
        //left side
        let botText = ""
        if (tech.nailBotCount) botText += `<div><strong class='color-bot no-box' data-help='bot'>nail-bots ${tech.nailBotCount}</strong></div>`
        if (tech.orbitBotCount) botText += `<div><strong class='color-bot no-box' data-help='bot'>orbital-bots ${tech.orbitBotCount}</strong></div>`
        if (tech.boomBotCount) botText += `<div><strong class='color-bot no-box' data-help='bot'>boom-bots ${tech.boomBotCount}</strong></div>`
        if (tech.laserBotCount) botText += `<div><strong class='color-bot no-box' data-help='bot'>laser-bots ${tech.laserBotCount}</strong></div>`
        if (tech.foamBotCount) botText += `<div><strong class='color-bot no-box' data-help='bot'>foam-bots ${tech.foamBotCount}</strong></div>`
        if (tech.soundBotCount) botText += `<div><strong class='color-bot no-box' data-help='bot'>sound-bots ${tech.soundBotCount}</strong></div>`
        if (tech.dynamoBotCount) botText += `<div><strong class='color-bot no-box' data-help='bot'>dynamo-bots ${tech.dynamoBotCount}</strong></div>`
        if (tech.plasmaBotCount) botText += `<div><strong class='color-bot no-box' data-help='bot'>plasma-bots ${tech.plasmaBotCount}</strong></div>`
        if (tech.missileBotCount) botText += `<div><strong class='color-bot no-box' data-help='bot'>missile-bots ${tech.missileBotCount}</strong></div>`

        // <strong class='color-g'>${b.activeGun === null || b.activeGun === undefined ? "undefined" : b.guns[b.activeGun].name}</strong> (${b.activeGun === null || b.activeGun === undefined ? "0" : b.guns[b.activeGun].ammo})

        let mobText = ""
        if (level.levelsCleared > 0 && level.levelsCleared < 13) {
            mobText = `<div class="pause-var-row"><span>${spawn.pickList[0]} (<strong class="color-tier">T${level.trainingMobTier ?? spawn.mobTierSpawnOrder[level.levelsCleared - 1]}</strong>), ${spawn.pickList[1]} (<strong class="color-tier">T${level.trainingMobTier ?? spawn.mobTierSpawnOrder[level.levelsCleared]}</strong>)</span><span>mobs ${mob.length}</span></div>`
        }
        function keyCap(key, id = "") { //same key style as the training levels
            return `<strong${id ? ` id="${id}"` : ""} class="key-input-train">${input.cleanKeyText(key)}</strong>`
        }
        let text = `<div class="pause-panel">
<div class="pause-grid-module pause-top">
<div class="pause-row"><span class="color-paused" data-help="pause">PAUSED</span><span class="pause-hint">${keyCap(input.key.pause, "pause-top-key-pause")}</span></div>
<div class="pause-row pause-fullscreen"><span class="color-paused">FULLSCREEN</span><span class="pause-hint">${keyCap(input.key.fullscreen, "pause-top-key-fullscreen")} or ${keyCap("ESC")} to exit</span></div>
</div>

<div class="pause-grid-module">
    
        <!-- music menu, commented out
        <details id="pause-music-details" style="padding: 0 8px;line-height: 140%;">
            <summary>music</summary>
            <div class="pause-details" style="font-size: 100%;">
                playlists
                <br><a data-music-playlist="instrumental" href="https://music.youtube.com/watch?v=lDlU08RU7Tk&amp;list=PLea2HwrA4R0E" target="_blank" rel="noopener noreferrer">mostly instrumental</a> <span style="color:#aaa;">classical shoegaze</span>
                <br><a data-music-playlist="old-stuff" href="https://music.youtube.com/watch?v=qumO-vBey2Q&amp;list=PLbjRnln-q160" target="_blank" rel="noopener noreferrer">old stuff</a> <span style="color:#aaa;">new wave indie motown</span>
                <br>
                <br>video game OST
                <br><a data-music-playlist="hollow-knight" href="https://music.youtube.com/watch?v=NSlkW1fFkyo&amp;list=PLmOldskd2VbL7_t-NE9p6rEboq_v0AHko" target="_blank" rel="noopener noreferrer">Hollow Knight</a>
                <a data-music-playlist="silksong" href="https://music.youtube.com/watch?v=yUfD7w5y3Ug&amp;list=PLbNT78Q7M14yC4iIN4RaQqGa6q6zY6bqc" target="_blank" rel="noopener noreferrer" style="float: right;">Silksong</a>
                <br><a data-music-playlist="animal-well" href="https://music.youtube.com/watch?v=yccb86YuwXs&amp;list=PLS7HzNXh-PwozVLyFxG3a7-0HplJwKPY2" target="_blank" rel="noopener noreferrer">Animal Well</a>
                <a data-music-playlist="disco-elysium" href="https://music.youtube.com/watch?v=qMUoWTEIGx4&amp;list=OLAK5uy_n_Y491JJMFBAxR3v_o5LLTgu20URfxpuw" target="_blank" rel="noopener noreferrer" style="float: right;">Disco Elysium</a>
                <br><a data-music-playlist="undertale" href="https://music.youtube.com/watch?v=3BR7-AzE2dQ&amp;list=OLAK5uy_ljXkQlhVlWyV7BxSxMMzgOLbzYS_-JPt4" target="_blank" rel="noopener noreferrer">UNDERTALE</a>
                <a data-music-playlist="deltarune" href="https://music.youtube.com/watch?v=XEdoMoV4D6k&amp;list=OLAK5uy_kidGzGmzCUSJK1LAtIh7ngZwRF9MT3qjE" target="_blank" rel="noopener noreferrer" style="float: right;">deltarune</a>
                <br>
                <br><label>service:
                    <select class="music-service-select" data-music-service>
                        <option value="youtube">YouTube</option>
                        <option value="spotify">Spotify</option>
                        <option value="apple">Apple Music</option>
                    </select>
                </label>
            </div>
        </details>
        -->
    
    <details id = "simulation-variables-details" style="padding: 0 8px;line-height: 140%;">
    <summary>simulation variables</summary>
        <div class="pause-details">
            <div class="pause-var-row"><span><strong class='color-d' data-help='damage'>damage</strong> ${((tech.damageAdjustments())).toPrecision(4)}x</span><span><strong class='color-defense' data-help='defense'>damage taken</strong> ${(m.defense()).toPrecision(4)}x</span></div>
            <div class="pause-var-row"><span><strong class='color-h' data-help='health'>health</strong> (${level.isHideHealth ? "null" : (m.health * 100).toFixed(0)} / ${(m.maxHealth * 100).toFixed(0)})</span><span>${powerUps.research.count} ${powerUps.orb.research()}</span></div>
            <div class="pause-var-row"><span><strong class='energy' data-help='energy'>energy</strong> (${(m.energy * 100).toFixed(0)} / ${(m.maxEnergy * 100).toFixed(0)}) + (${(m.fieldRegen * 6000 * level.isReducedRegen).toFixed(0)}/s)</span><span>${tech.totalCount} ${powerUps.orb.tech()}</span></div>
            <div class="pause-var-row"><span><strong><span class='color-fire-rate' data-help='fire-rate'>fire rate</span></strong> ${(1 / b.fireCDscale).toFixed(2)}x</span><span>mass ${player.mass.toFixed(1)}</span></div>
            ${m.coupling ? `<div><span style = 'font-size:90%;'>` + m.couplingDescription(m.coupling) + `</span> from ${(m.coupling).toFixed(0)} ${powerUps.orb.coupling(1)}</div>` : ""}
            <div class="pause-var-row"><span><strong class='color-dup' data-help='duplicate'>duplication</strong> ${(tech.duplicationChance() * 100).toFixed(0)}%</span><span><strong class='color-junk' data-help='junk'>JUNK</strong> ${(100 * (tech.junkChance + level.junkAdded)).toFixed(0)}%</span></div>
            ${botText}
            <div class="pause-var-row pause-var-section"><span>${level.levelAnnounce()}</span><span>position (${player.position.x.toFixed(0)}, ${player.position.y.toFixed(0)})</span></div>
            <div class="pause-var-row"><span>seed ${seedRng.escape(Math.initialSeed)}${seedRng.worldCount ? ` #${seedRng.worldCount}` : ""}</span><span>mouse (${simulation.mouseInGame.x.toFixed(0)}, ${simulation.mouseInGame.y.toFixed(0)})</span></div>
            <div class="pause-var-row"><span>cycles ${m.cycle - 600}</span><span>velocity (${player.velocity.x.toFixed(2)}, ${player.velocity.y.toFixed(2)})</span></div>
            <div class="pause-var-row"><span>bullets ${bullet.length}</span><span>power ups ${powerUp.length}</span></div>
            ${mobText}
            ${simulation.isCheating ? `<div class="pause-var-section"><em>lore disabled</em></div>` : ""}
        </div>
    </details>
</div>`

        text += `<div class="pause-grid-module card-background" style="height:auto;">
<details id="difficulty-parameters-details" style="padding: 0 8px;">
<summary>difficulty parameters</summary>
<div class="pause-details pause-difficulty-grid">
        ${powerUps.difficulty.pauseText()}
</div>
</details>
</div>`
        text += `<div class="pause-grid-module">
    <details id="pause-settings-details" style="padding: 0 8px;line-height: 140%;">
    <summary>settings</summary>
        <div class="pause-details settings-code-drawer">
            <div class="le-code"><span class="color-symbol">{</span>
                ${build.settingToggleHTML("show-num", "isDamageNumbers", "show in game combat text", localSettings.showDmgNumbers, "settings.isDamageNumbers = !settings.isDamageNumbers")}
                ${build.settingToggleHTML("hide-hud", "isPerformanceMode", "hide: tech, damage taken bar, in game console, final boss health bar, tech: filament, tech: pair production, duplication animation, eigen animation, lower max body caps, fewer grappling hook rope wraps, no stroke on blocks, arrows instead of dust on levels with wind", localSettings.isHideHUD, "settings.isPerformanceMode = !settings.isPerformanceMode")}
                ${build.settingToggleHTML("line-of-sight", "isLineOfSight", "walls block your view on every level, like on subway", localSettings.isLineOfSight, "settings.isLineOfSight = !settings.isLineOfSight")}
                ${saveGame.exportHTML()}
                ${build.settingToggleHTML("rounded-corners", "isRoundedCorners", "use rounded corners on menus, buttons, and power ups", localSettings.isRoundedCorners, "settings.isRoundedCorners = !settings.isRoundedCorners")}
                ${build.uiThemeHTML()}
                <details id="pause-controls-details" class="le-prop">
                    <summary onclick="event.preventDefault(); settings.controls(); if (event.detail) this.blur()" title="see and change the keys"><span class="le-code-call">controls()</span><span class="color-symbol pause-controls-comma">,</span><span class="pause-controls-open"> <span class="color-symbol">{</span> <span id="pause-control-hint" class="le-comment">// click to rebind</span></span></summary>
                    <div id="pause-control-table">${input.controlsHTML()}</div>
                    <span class="color-symbol">},</span>
                </details>
            <span class="color-symbol">}</span></div>
        </div>
    </details>
</div>`
        text += `<div class="pause-grid-module card-background" style="height:auto;">
<details id = "console-log-details" style="padding: 0 8px;">
<summary>console log</summary>
<div class="pause-details">
    <div id="pause-console-log" class="pause-grid-module" style="background-color: transparent; font-size: 0.85em; font-family: var(--font-mono); white-space: normal; overflow-wrap: anywhere;">${document.getElementById("text-log").innerHTML}</div>
    ${pauseConsole.html}
</div>
</details>
</div>
</div>`
        const style = `style="height:auto;"`
        text += `<div class="pause-grid-module card-background" id="pause-field" ${style}>
<div class="card-text">
<div class="grid-title"><span onclick="speechHandler.speech('${m.fieldUpgrades[m.fieldMode].name}')">${powerUps.orb.field()}</span> ${build.nameLink(m.fieldUpgrades[m.fieldMode].name)}</div>
${m.fieldUpgrades[m.fieldMode].descriptionFunction()}</div> </div>`
        // }
        for (let i = 0, len = b.inventory.length; i < len; i++) {
            const style = `style="height:auto;"`
            //onclick="speechHandler.speech('${tech.tech[i].name}')"
            text += `<div class="pause-grid-module card-background" ${style} >
<div class="card-text">
<div class="grid-title"><span onclick="speechHandler.speech('${b.guns[b.inventory[i]].name}')">${powerUps.orb.gun()}</span> ${build.nameLink(b.guns[b.inventory[i]].name)} - <span style="font-size:100%;font-weight: 100;">${b.guns[b.inventory[i]].ammo}</span></div>
${b.guns[b.inventory[i]].descriptionFunction()}</div> </div>`
        }
        el.style.display = "grid"
        el.innerHTML = text
        for (const [id, open] of details) document.getElementById(id).open = open
        input.bindControlTable(document.getElementById("pause-control-table"))
        document.getElementById("pause-controls-details")?.addEventListener("toggle", () => {
            input.controlTextUpdate()
            input.endKeySensing()
        })
        pauseConsole.setup()
    },
    pauseTechSort: "", //an empty sort keeps the order of tech.tech, newest first
    generatePauseRight(search = document.getElementById("pause-sort-input")?.value ?? "") {
        const el = document.getElementById("pause-grid-right")
        const focusedSort = document.activeElement?.dataset.pauseSort
        let text = `<div class="sort">
    <button type="button" id="pause-tech-columns" class="experiment-sort-btn" title="show tech in columns" aria-label="show tech in columns"><span></span></button>
    <button type="button" data-pause-sort="PAUSE" class="experiment-sort-btn" data-help="pause"><span class="color-paused">PAUSE</span></button>
    <button type="button" data-pause-sort="" class="experiment-sort-btn" title="newest tech first">recent</button>
    <button type="button" data-pause-sort="guntech" class="experiment-sort-btn">${powerUps.orb.gunTech()}</button>
    <button type="button" data-pause-sort="fieldtech" class="experiment-sort-btn">${powerUps.orb.fieldTech()}</button>
    <input type="search" id="pause-sort-input" placeholder="search" spellcheck="false" autocomplete="off" />
</div><div class="pause-tech-list">`
        const canEject = (tech.isPauseEjectTech || simulation.testing) && !simulation.isChoosing && m.immuneCycle < m.cycle
        for (const { entry, index } of build.pauseTechCards()) {
            if (entry.count > 0) {
                const ejectClass = tech.isPauseEjectTech && canEject ? " pause-eject" : ""
                const ejectAction = canEject ? ` onclick="powerUps.pauseEjectTech(${index})"` : ""
                text += `<div id="${index}-pause-tech" class="pause-grid-module card-background${ejectClass}"${ejectAction} style="height:auto;">${build.techCardText(index)}</div>`
            } else {
                text += `<div class="pause-grid-module" style="text-decoration: line-through; padding-left: 8px; opacity: 0.4;"><div class="grid-title">${entry.link}</div>${entry.descriptionFunction ? entry.descriptionFunction() : entry.description}</div>`
            }
        }
        el.style.display = "grid"
        el.innerHTML = text + "</div>"
        document.getElementById("pause-tech-columns").addEventListener("click", event => {
            if (event.detail !== 0) event.currentTarget.blur()
            localSettings.isPauseTechColumns = !localSettings.isPauseTechColumns
            if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
            build.layoutPauseTech()
            el.scrollTop = 0
        })
        for (const button of el.querySelectorAll("[data-pause-sort]")) {
            button.addEventListener("click", event => {
                if (event.detail !== 0) button.blur()
                build.pauseTechSort = button.dataset.pauseSort
                build.generatePauseRight()
                el.scrollTop = 0
            })
            if (button.dataset.pauseSort === focusedSort) button.focus({ preventScroll: true })
        }

        const searchBox = document.getElementById("pause-sort-input")
        searchBox.value = search
        build.filterPause(search)
        searchBox.addEventListener("input", () => build.filterPause(searchBox.value))
        searchBox.addEventListener("keydown", event => {
            if (event.key === "Escape") {
                event.preventDefault()
                searchBox.value = ""
                build.filterPause("")
            }
            if (event.key === "Enter" || event.key === "Escape") searchBox.blur()
        })
    },
    pauseTechCards() { //choice cards and tech effects use the live array indexes
        const find = build.pauseTechSort
        const flag = { guntech: "isGunTech", fieldtech: "isFieldTech" }[find]
        const cards = []
        for (const [index, entry] of tech.tech.entries()) {
            if (entry.count > 0 ? entry.isInstant : !entry.isLost) continue
            let rank = 0
            if (flag) {
                if (entry[flag]) rank = entry.allowed() ? 2 : 1
            } else if (find) {
                rank = Number(build.techMatches(entry, find))
            }
            cards.push({ entry, index, rank })
        }
        return cards.sort((a, b) => b.rank - a.rank)
    },
    techMatches(t, find) { //compares against the text players see, ignoring case and html tags
        const text = (t.descriptionFunction ? t.descriptionFunction() : t.description).replace(/<br\s*\/?>/gi, " ").replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ")
        find = find.toLowerCase()
        return text.toLowerCase().includes(find) || t.name.toLowerCase().includes(find)
    },
    filterPause(find) { //hides pause menu tech that doesn't match the text you see, an empty search shows them all
        find = find.trim().toLowerCase()
        for (const card of document.querySelectorAll("#pause-grid-right .pause-grid-module")) {
            card.classList.toggle("search-filtered", find !== "" && !card.textContent.replace(/\s+/g, " ").toLowerCase().includes(find))
        }
        build.layoutPauseTech()
    },
    layoutPauseTech() { //wraps tech into columns from left to right under the search bar
        const el = document.getElementById("pause-grid-right")
        const list = el.querySelector(".pause-tech-list")
        if (!list || el.style.display === "none") return
        const button = document.getElementById("pause-tech-columns")
        button.setAttribute("aria-expanded", String(!!localSettings.isPauseTechColumns))
        el.classList.remove("is-columns") //back to one column to measure the cards
        for (const card of list.children) card.style.marginBottom = ""
        if (!localSettings.isPauseTechColumns) return

        const cards = Array.from(list.children).filter(card => card.offsetHeight > 0)
        const bar = el.querySelector(".sort").getBoundingClientRect()
        const { right, width } = bar
        const pitch = width - 1 //neighbors share a 1px outline
        //stay clear of the left side of the pause menu, and the cards in the middle if the player is choosing a power up
        const choices = document.getElementById("choose-grid")
        const leftEdge = (choices.style.visibility === "visible" ? choices : document.getElementById("pause-grid-left")).getBoundingClientRect().right
        const maxColumns = Math.floor((right - leftEdge - 1) / pitch)
        const bottoms = [bar.bottom, ...cards.map(card => card.getBoundingClientRect().bottom)]
        const ends = build.balanceColumns(bottoms, maxColumns, window.innerHeight - bar.height)
        if (ends.length < 2) return
        const heights = ends.map((end, i) => bottoms[end] - bottoms[ends[i - 1] ?? 0])
        const tallest = Math.max(...heights)
        for (let i = 0; i < ends.length - 1; i++) { //pad short columns so the next card wraps
            cards[ends[i] - 1].style.marginBottom = `${tallest - heights[i]}px`
        }
        list.style.setProperty("--pause-column-width", `${width}px`)
        list.style.width = `${ends.length * pitch + 1}px`
        list.style.height = `${tallest + 0.1}px` //room for rounding
        el.classList.add("is-columns")
    },
    //splits cards, in order, into the fewest columns that fit on screen, or maxColumns if they can't, with heights as even as possible
    //if the heights can't be even the longer columns are on the right
    //bottoms has the top of the first card, then the bottom of each card. returns how many cards come before the end of each column
    balanceColumns(bottoms, maxColumns, screenHeight) {
        const len = bottoms.length - 1
        let columns = 1
        for (let i = 1, start = 0; i <= len; i++) {
            if (bottoms[i] - bottoms[start] > screenHeight && i - 1 > start) {
                columns++
                start = i - 1
            }
        }
        const isFit = columns <= maxColumns
        if (!isFit) columns = maxColumns
        if (columns < 2) return [len]

        //the smallest sum of squared heights is the most even split, solved from the last column back to the first
        //each column aims to be a bit longer than the one on its left, adding up to less than a card so even columns stay even
        const lean = 0.9 * (bottoms[len] - bottoms[0]) / len / (columns - 1)
        let costs = Array(len + 1).fill(Infinity) //cost of the cards from each index on
        costs[len] = 0
        const splits = []
        for (let c = 0; c < columns; c++) {
            const next = Array(len + 1).fill(Infinity)
            const split = []
            for (let start = 0; start < len; start++) {
                for (let end = start + 1; end <= len; end++) {
                    const height = bottoms[end] - bottoms[start]
                    if (isFit && height > screenHeight && end > start + 1) break
                    const cost = height * height + 2 * lean * c * height + costs[end] //c counts from the right
                    if (cost < Infinity && cost < next[start] - 0.01) { //ties go to the longer column on the right
                        next[start] = cost
                        split[start] = end
                    }
                }
            }
            costs = next
            splits.unshift(split)
        }
        const ends = []
        for (const split of splits) ends.push(split[ends.at(-1) ?? 0])
        return ends
    },
    experimentFilter: "",
    filterExperiment(find) { //hides experiment cards (fields, guns, tech) that don't match, an empty search shows them all
        find = find.trim().toLowerCase()
        const isOwned = find === "owned"
        const flags = { guntech: "isGunTech", fieldtech: "isFieldTech", heal: "isHealTech", bot: "isBotTech", instant: "isInstant" }
        const orbs = { research: 'data-help="orb-research"', coupling: 'data-help="orb-coupling"' }
        const orbAttr = orbs[find]
        const filterCards = (list, prefix, owned) => {
            for (let i = 0, len = list.length; i < len; i++) {
                const el = document.getElementById(prefix + i)
                if (!el) continue
                const isMatch = find === ""
                    || (isOwned ? owned(list[i], i)
                        : flags[find] ? !!list[i][flags[find]]
                            : (orbAttr && el.innerHTML.includes(orbAttr)) || build.techMatches(list[i], find))
                el.classList.toggle("search-filtered", !isMatch)
            }
        }
        filterCards(m.fieldUpgrades, "field-", (_, i) => i === m.fieldMode)
        filterCards(b.guns, "gun-", gun => !!gun.have)
        filterCards(tech.tech, "tech-", t => t.count > 0 && (!t.isInstant || localSettings.isJunkExperiment))
        build.experimentFilter = find
    },
    setExperimentFilter(find, toggle = true) {
        if (toggle && find.toLowerCase() === build.experimentFilter) find = ""
        build.filterExperiment(find)
        document.getElementById("sort-input").value = find
        if (find !== "") window.scrollTo(0, 0) //matching cards start below the top bar
    },
    unPauseGrid() {
        input.endKeySensing()
        if (localSettings.isAllowed) {
            for (const [id, index] of Object.entries(build.pauseDetails)) {
                const details = document.getElementById(id)
                if (details) localSettings.pauseMenuDetailsOpen[index] = details.open
            }
            localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
        }

        document.getElementById("guns").style.display = "inline"
        document.getElementById("field").style.display = "inline"
        if (tech.isEnergyHealth) {
            document.getElementById("health").style.display = "none"
            document.getElementById("health-bg").style.display = "none"
        } else if (!level.isHideHealth) {
            document.getElementById("health").style.display = "inline"
            document.getElementById("health-bg").style.display = "inline"
        }
        if (!localSettings.isHideHUD) {
            document.getElementById("right-HUD").style.display = "inline"
            document.getElementById("defense-bar").style.display = "inline"
        }
        document.getElementById("pause-grid-left").style.display = "none"
        document.getElementById("pause-grid-right").style.display = "none"
        document.getElementById("pause-grid-right").style.opacity = "1"
        document.getElementById("pause-grid-left").style.opacity = "1"
        document.body.classList.remove("pause-open")
        window.scrollTo(0, 0);
    },
    isExperimentSelection: false,
    isExperimentRun: false,
    choosePowerUp(index, type, isAllowed = false) {
        if (type === "gun") {
            let isDeselect = false
            for (let i = 0, len = b.inventory.length; i < len; i++) { //look for selection in inventory
                if (b.guns[b.inventory[i]].name === b.guns[index].name) { //if already clicked, remove gun
                    isDeselect = true
                    document.getElementById("gun-" + b.inventory[i]).classList.remove("build-gun-selected");
                    //remove gun
                    b.inventory.splice(i, 1)
                    b.guns[index].count = 0;
                    b.guns[index].have = false;
                    if (b.guns[index].ammo != Infinity) b.guns[index].ammo = 0;
                    if (b.inventory.length === 0) {
                        b.activeGun = null;
                        b.inventoryGun = 0;
                    }
                    simulation.makeGunHUD();
                    break
                }
            }
            if (!isDeselect) { //add gun
                document.getElementById("gun-" + index).classList.add("build-gun-selected");
                if (tech.isOneGun && b.inventory.length > 0) tech.removeTech("integrated armament", false)
                b.giveGuns(index)
            }
        } else if (type === "field") {
            if (m.fieldMode !== index) {
                document.getElementById("field-" + m.fieldMode).classList.remove("build-field-selected");
                m.setField(index)
                document.getElementById("field-" + index).classList.add("build-field-selected");
                document.getElementById("tech-150").focus();
            } else if (m.fieldMode === 4) {
                const i = 4 //update experiment text
                m.fieldUpgrades[4].nextMode()
                document.getElementById(`field-${i}`).innerHTML = `<div class="card-text">
                                <div class="grid-title">${powerUps.orb.field()} ${build.nameLink(m.fieldUpgrades[i].name)}</div>
                                ${m.fieldUpgrades[i].descriptionFunction()}</div>`
            }
        } else if (type === "tech") {
            if (tech.tech[index].count < tech.tech[index].maxCount) {
                // if (!tech.tech[index].isLore && !tech.tech[index].isInstant && !who.classList.contains("build-tech-selected")) who.classList.add("build-tech-selected");
                if (!document.getElementById("tech-" + index).classList.contains("build-tech-selected")) document.getElementById("tech-" + index).classList.add("build-tech-selected");
                tech.giveTech(index)
            } else if (!tech.tech[index].isInstant) {
                // tech.totalCount -= tech.tech[index].count
                document.getElementById("tech-" + index).classList.remove("build-tech-selected");
                tech.removeTech(index);
            } else {
                // for non refundable tech this makes it flash off for a second, but return to on to show that it can't be set off
                document.getElementById("tech-" + index).classList.remove("build-tech-selected")
                setTimeout(() => { document.getElementById("tech-" + index).classList.add("build-tech-selected") }, 50);
            }
        }
        build.updateExperimentText(isAllowed)
    },
    updateExperimentText(isAllowed = false) {
        for (let i = 0, len = tech.tech.length; i < len; i++) {
            const techID = document.getElementById("tech-" + i)
            if ((!tech.tech[i].isJunk || localSettings.isJunkExperiment) && !tech.tech[i].isLore) {
                if ((tech.tech[i].allowed() || isAllowed || tech.tech[i].count > 0) && (!tech.tech[i].isInstant || localSettings.isJunkExperiment)) { //instant tech needs JUNK unlocked in experiment mode, same as populateGrid
                    //deselect selected tech options if you don't have the tech any more // for example: when bot techs are converted after a bot upgrade tech is taken
                    if (tech.tech[i].count === 0 && techID.classList.contains("build-tech-selected")) techID.classList.remove("build-tech-selected");
                    if (techID.classList.contains("experiment-grid-disabled")) {
                        techID.classList.remove("experiment-grid-disabled");
                        techID.setAttribute("onClick", `javascript: build.choosePowerUp(${i},'tech')`);
                    }
                } else { //disabled color for disabled tech
                    if (!techID.classList.contains("experiment-grid-disabled")) {
                        techID.classList.add("experiment-grid-disabled");
                        techID.onclick = null
                    }
                    if (tech.tech[i].count > 0) tech.removeTech(i)
                    if (techID.classList.contains("build-tech-selected")) techID.classList.remove("build-tech-selected");
                }
                const html = build.techCardText(i)
                if (techID.experimentHTML !== html) { //only rewrite cards whose text changed, rewriting all ~500 cards every click is slow
                    techID.innerHTML = html
                    techID.experimentHTML = html
                }
            }
        }
        if (build.experimentFilter === "owned") build.filterExperiment("owned")
        build.updateResetButton()
    },
    updateResetButton() { //disable reset when no field, gun, or tech is selected
        const btn = document.getElementById("experiment-reset")
        if (!btn) return
        btn.disabled = m.fieldMode === 0 && b.inventory.length === 0 && !tech.tech.some(t => !t.isLore && t.count > 0)
    },
    techCardText(i) { //shared by the pause and experiment menus
        const t = tech.tech[i]
        let orb
        if (t.isFieldTech) orb = powerUps.orb.fieldTech()
        else if (t.isGunTech) orb = powerUps.orb.gunTech()
        else if (t.isSkin) orb = powerUps.orb.skin()
        else if (t.isSkinUpgrade) orb = powerUps.orb.skinUpgrade()
        else if (t.isJunk) orb = null
        else if (t.isInstant) orb = powerUps.orb.instant()
        else orb = powerUps.orb.tech()

        const speak = `onclick="speechHandler.speech('${t.name}')"`
        const icon = orb === null ? `<div class="circle-grid-title junk" ${speak}></div> &nbsp;` : `<span ${speak}>${orb}</span>`
        const count = t.count > 1 ? `(${t.count}x)` : ""
        return `<div class="card-text"><div class="grid-title">${icon} ${build.nameLink(t.name)} ${count}</div>
            ${t.descriptionFunction ? t.descriptionFunction() : t.description}</div>`
    },

    populateGrid() { //background-color:var(--build-bg-color);
        seedRng.closeInspector()
        let text = `
<div class="experiment-start-box">
    <div class="experiment-menu">
        <div class="experiment-actions">
            <button type="button" class="experiment-action-btn experiment-start-btn" onclick="build.startExperiment()">${levelEditor.isActive ? "set" : "start"}</button>
            <button type="button" id="experiment-show-all" class="experiment-action-btn" onclick="build.toggleShowAll()" aria-pressed="false" title="hide locked tech">hide</button>
            <button type="button" id="experiment-reset" class="experiment-action-btn experiment-reset-btn" onclick="build.reset()">reset</button>
        </div>
        <div class="experiment-sort">
            <div class="experiment-sort-row">
                <button type="button" onclick="build.setExperimentFilter('research')" class="experiment-sort-btn">${powerUps.orb.research()}</button>
                <button type="button" onclick="build.setExperimentFilter('coupling')" class="experiment-sort-btn">${powerUps.orb.coupling()}</button>
                <button type="button" onclick="build.setExperimentFilter('guntech')" class="experiment-sort-btn">${powerUps.orb.gunTech()}</button>
                <button type="button" onclick="build.setExperimentFilter('fieldtech')" class="experiment-sort-btn">${powerUps.orb.fieldTech()}</button>
                <button type="button" onclick="build.setExperimentFilter('instant')" class="experiment-sort-btn">${powerUps.orb.instant()}</button>
                <button type="button" onclick="build.setExperimentFilter('energy')" class="experiment-sort-btn"><strong class="energy" data-help="energy">energy</strong></button>
                <button type="button" onclick="build.setExperimentFilter('heal')" class="experiment-sort-btn"><strong class="color-h" data-help="health">heal</strong></button>
            </div>
            <div class="experiment-sort-row">
                <button type="button" onclick="build.setExperimentFilter('damage')" class="experiment-sort-btn"><strong class="color-d" data-help="damage">dmg</strong></button>
                <button type="button" onclick="build.setExperimentFilter('damage taken')" class="experiment-sort-btn"><strong data-help="defense" style="font-weight: 100;">dmg taken</strong></button>
                <button type="button" onclick="build.setExperimentFilter('bot')" class="experiment-sort-btn" data-help="bot"><span class="color-bot">bot</span></button>
                <button type="button" onclick="build.setExperimentFilter('duplic')" class="experiment-sort-btn"><strong class="color-dup" data-help="duplicate">dup</strong></button>
                <button type="button" onclick="build.setExperimentFilter('owned')" class="experiment-sort-btn" title="show only what you have">owned</button>
            </div>
            <div class="experiment-sort-row experiment-sort-row-search">
                <input type="search" id="sort-input" placeholder="search" spellcheck="false" autocomplete="off" />
            </div>
        </div>
    </div>
</div>`
        const hideStyle = `style="height:auto; border: none; background-color: transparent;"`
        for (let i = 0, len = m.fieldUpgrades.length; i < len; i++) {
            if (m.fieldUpgrades[i].isLoreField && localSettings.loreCount === 0) continue //lore fields show up after testing is unlocked
            text += `<div id="field-${i}" class="experiment-grid-module card-background ${m.fieldMode === i ? " build-field-selected" : ""}" onclick="build.choosePowerUp(${i},'field');" ${hideStyle} >
                            <div class="card-text">
                                <div class="grid-title"><span onclick="speechHandler.speech('${m.fieldUpgrades[i].name}')">${powerUps.orb.field()}</span> ${build.nameLink(m.fieldUpgrades[i].name)}</div>
                                ${m.fieldUpgrades[i].descriptionFunction()}</div> </div>`
        }
        for (let i = 0, len = b.guns.length; i < len; i++) {
            text += `<div id="gun-${i}" class="experiment-grid-module card-background ${b.guns[i].have ? " build-gun-selected" : ""}" onclick="build.choosePowerUp(${i},'gun')" ${hideStyle} >
                        <div class="card-text">
                            <div class="grid-title"><span onclick="speechHandler.speech('${b.guns[i].name}')">${powerUps.orb.gun()}</span> ${build.nameLink(b.guns[i].name)}</div>
                            ${b.guns[i].descriptionFunction()}</div> </div>`
        }
        const cardText = [] //each tech card's text, remembered after the grid is built
        for (let i = 0, len = tech.tech.length; i < len; i++) {
            if ((!tech.tech[i].isJunk || localSettings.isJunkExperiment) && !tech.tech[i].isLore) {
                const junkClass = tech.tech[i].isJunk ? " experiment-junk" : "" //not shown while the hide button is on
                if ((tech.tech[i].allowed() || tech.tech[i].count > 0) && (!tech.tech[i].isInstant || localSettings.isJunkExperiment)) { // || tech.tech[i].name === "+1 cardinality") { //|| tech.tech[i].name === "leveraged investment"
                    text += `<div id="tech-${i}" class="experiment-grid-module card-background${junkClass} ${tech.tech[i].count ? "build-tech-selected" : ""}" onclick="build.choosePowerUp(${i},'tech')" ${hideStyle}>`
                } else { //disabled
                    text += `<div id="tech-${i}" class="experiment-grid-module card-background${junkClass} experiment-grid-disabled" ${hideStyle}>`
                }
                const cardHTML = build.techCardText(i)
                cardText.push([i, cardHTML])
                text += cardHTML + '</div>'
            }
        }
        document.getElementById("experiment-grid").innerHTML = text
        for (const [i, cardHTML] of cardText) document.getElementById("tech-" + i).experimentHTML = cardHTML //so the first click only rewrites cards that change


        //add event listener for pressing enter key when in sort
        function pressEnterSort(event) {
            if (event.key === 'Enter') {
                // event.preventDefault(); // Prevent the default action to avoid form submission or any other default action
                build.setExperimentFilter(event.target.value.trim(), false)
            } else if (event.key === 'Escape') { //clear the search and show everything
                event.preventDefault()
                event.target.value = ""
                build.filterExperiment("")
                event.target.blur()
            }
        }
        document.getElementById("sort-input").addEventListener('keydown', pressEnterSort);
        document.getElementById("sort-input").addEventListener('input', () => build.filterExperiment(document.getElementById("sort-input").value)); //filter as you type
        build.experimentFilter = ""

        //add tooltips
        for (let i = 0, len = tech.tech.length; i < len; i++) {
            if (document.getElementById(`tech-${i}`)) {
                document.getElementById(`tech-${i}`).setAttribute('data-descr', tech.tech[i].requires); //add tooltip
                // document.getElementById(`tech-${i}`).setAttribute('title', tech.tech[i].requires); //add tooltip
            }
        }

        build.applyShowAll()
        build.updateResetButton()
        requestAnimationFrame(() => { document.getElementById("sort-input").focus(); });
    },
    toggleShowAll() { //saved in localSettings, on by default
        localSettings.isExperimentShowAll = !localSettings.isExperimentShowAll
        if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
        build.applyShowAll()
    },
    applyShowAll() { //button is "hide", off when isExperimentShowAll is true
        const isHidden = !localSettings.isExperimentShowAll
        document.getElementById("experiment-grid").classList.toggle("hide-unavailable", isHidden)
        const btn = document.getElementById("experiment-show-all")
        btn.classList.toggle("is-on", isHidden)
        btn.setAttribute("aria-pressed", String(isHidden))
    },
    nameLink(text) { //converts text into a clickable wikipedia search
        return `<a target="_blank" href='https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(text).replace(/' /g, '%27')}&title=Special:Search' class="link">${text}</a>`
    },
    async reset() {
        build.isExperimentSelection = true;
        build.isExperimentRun = true;
        await simulation.startGame(true); //starts game, but pauses it
        build.isExperimentSelection = true;
        build.isExperimentRun = true;
        simulation.paused = true;
        powerUps.totalUsed = 0
        b.inventory = []; //removes guns and ammo
        for (let i = 0, len = b.guns.length; i < len; ++i) {
            b.guns[i].count = 0;
            b.guns[i].have = false;
            if (b.guns[i].ammo != Infinity) b.guns[i].ammo = 0;
        }
        b.activeGun = null;
        b.inventoryGun = 0;
        simulation.makeGunHUD();
        tech.resetAllTech();
        build.populateGrid();
        document.getElementById("field-0").classList.add("build-field-selected");
        document.getElementById("experiment-grid").style.display = "grid"
    },
    hasExperimentalMode: false,
    startExperiment() { //start playing the game after exiting the experiment menu
        build.isExperimentSelection = false;
        if (b.inventory.length > 0) {
            b.activeGun = b.inventory[0] //set first gun to active gun
            b.inventoryGun = 0;
            simulation.makeGunHUD();
        }
        for (let i = 0; i < bullet.length; ++i) Matter.Composite.remove(engine.world, bullet[i]);
        bullet = []; //remove any bullets that might have spawned from tech
        build.hasExperimentalMode = false
        if (!simulation.isCheating) {
            for (let i = 0, len = tech.tech.length; i < len; i++) {
                if (tech.tech[i].count > 0 && !tech.tech[i].isLore) simulation.isCheating = true;
            }
            if (b.inventory.length !== 0 || m.fieldMode !== 0) simulation.isCheating = true;
        }
        if (simulation.isCheating) { //if you are cheating remove any lore you might have gotten
            lore.techCount = 0;
            for (let i = 0, len = tech.tech.length; i < len; i++) {
                if (tech.tech[i].isLore) {
                    tech.tech[i].frequency = 0; //remove lore power up chance
                    tech.tech[i].count = 0; //remove lore power up chance
                }
            }
            simulation.updateTechHUD();
        } else { //if you have no tech (not cheating) remove all power ups that might have spawned from tech
            for (let i = 0; i < powerUp.length; ++i) Matter.Composite.remove(engine.world, powerUp[i]);
            powerUp = [];
        }
        document.body.style.cursor = "none";
        document.body.style.overflow = "hidden"
        document.getElementById("experiment-grid").style.display = "none"
        simulation.paused = false;
        requestAnimationFrame(cycle);
        mouseMove.lock()
        if (levelEditor.isActive) levelEditor.run("setLoadout") //in the level editor the start button says set, it sets the picks as the level's loadout
    }
}

async function openExperimentMenu() {
    document.getElementById("experiment-button").style.display = "none";
    document.getElementById("community-button").style.display = "none";
    document.getElementById("start-button").style.display = "none";
    document.getElementById("level-editor-splash-button").style.display = "none";
    document.getElementById("tutorial-button").style.display = "none";
    const el = document.getElementById("experiment-grid")
    el.style.display = "grid"
    document.body.style.overflowY = "scroll";
    document.body.style.overflowX = "hidden";
    document.getElementById("info").style.display = 'none'
    levelPoolMenu.close()
    controlsMenu.close()
    if (level.isTrainingMenuOpen()) level.closeTrainingMenu()
    seedRng.closeInspector()
    await build.reset();

}

//record settings so they can be reproduced in the experimental menu
document.getElementById("experiment-button").addEventListener("click", async () => { //setup build run
    // let field = 0;
    // let inventory = [];
    // let techList = [];
    // if (!simulation.firstRun) {
    //     field = m.fieldMode
    //     inventory = [...b.inventory]
    //     for (let i = 0; i < tech.tech.length; i++) {
    //         techList.push(tech.tech[i].count)
    //     }
    // }
    await openExperimentMenu();
});


// ************************************************************************************************
// inputs
// ************************************************************************************************
const input = {
    isTyping(target) {
        return target?.offsetParent !== null && !!(target?.isContentEditable ||
            target?.matches?.("textarea, input:not([type]), input[type='text'], input[type='search'], input[type='number']"))
    },
    menuUsesKey(event) {
        return input.isTyping(event.target) || !!event.target.closest?.("#seed-inspector") ||
            ((event.code === "Space" || event.code === "Enter") && !!event.target.closest?.("button, summary, a[href]"))
    },
    fire: false, // left mouse
    field: false, // right mouse
    up: false, // jump
    upPressCycle: -Infinity, //m.cycle when jump was last pressed, used to buffer jumps pressed just before landing, -Infinity when there is no buffered press
    down: false, // crouch
    left: false,
    right: false,
    isPauseKeyReady: true,
    isMenuKeyFocus: false, //Tab navigation keeps the normal keyboard controls in menus
    movementKeys: new Set(),
    // isMouseInside: true,
    // lastDown: null,
    reset() {
        input.movementKeys.clear()
        input.fire = false
        input.field = false
        input.up = false
        input.upPressCycle = -Infinity
        input.down = false
        input.left = false
        input.right = false
    },
    key: {
        fire: "KeyF",
        field: "Space",
        up: "KeyW", // jump
        down: "KeyS", // crouch
        left: "KeyA",
        right: "KeyD",
        pause: "KeyP",
        fullscreen: "KeyO",
        nextGun: "KeyE",
        previousGun: "KeyQ",
        testing: "KeyT"
    },
    defaultKey: Object.freeze({
        fire: "KeyF",
        field: "Space",
        up: "KeyW", // jump
        down: "KeyS", // crouch
        left: "KeyA",
        right: "KeyD",
        pause: "KeyP",
        fullscreen: "KeyO",
        nextGun: "KeyE",
        previousGun: "KeyQ",
        testing: "KeyT"
    }),
    setDefault() {
        input.key = { ...input.defaultKey }
        input.reset()
        input.controlTextUpdate()
        input.endKeySensing()
    },
    isRebound() { //the player changed a control from its default, level.isTutorialNeeded() takes it as knowing the game, a key missing from an old save isn't a change
        return Object.keys(input.defaultKey).some(name => input.key[name] && input.key[name] !== input.defaultKey[name])
    },
    cleanKeyText(text) {
        return text.replace('Key', '').replace('Digit', '')
    },
    controlsHTML(prefix = "pause-") {
        const row = (label, name, note = "") => {
            const id = prefix ? "" : ` id="key-${name.replace("Gun", "-gun")}"`
            const fixed = name === "num"
            const key = fixed ? "1–0" : input.cleanKeyText(input.key[name])
            const testing = name === "testing" ? ` id="${prefix}control-testing"` : ""
            const hidden = testing && prefix && localSettings.loreCount === 0 ? ' style="visibility: hidden;"' : ""
            return `<div${testing} class="le-prop control-key${fixed ? " control-key-fixed" : ""}"${hidden}><span class="control-bind"><span><span class="color-var">${label}</span><span class="color-symbol">:</span></span><strong${id} data-control-key="${name}" class="key-input">${key}</strong></span><span class="color-symbol">,</span>${note ? ` <span class="le-comment">// ${note}</span>` : ""}</div>`
        }
        return `${row("jump", "up", "up arrow")}
            ${row("crouch", "down", "down arrow")}
            ${row("left", "left", "left arrow")}
            ${row("right", "right", "right arrow")}
            ${row("fire", "fire", "left click")}
            ${row("field", "field", "right click")}
            ${row("prevGun", "previousGun", "scroll")}
            ${row("nextGun", "nextGun", "scroll")}
            ${row("gunSlot", "num")}
            ${row("pause", "pause")}
            ${row("fullscreen", "fullscreen")}
            ${row("testing", "testing")}
            <div class="le-prop"><button id="${prefix}control-reset" type="button" class="le-code-call" onclick="input.setDefault(); if (event.detail) this.blur()" title="restore default key bindings">resetControls()</button><span class="color-symbol">,</span></div>`
    },
    bindControlTable(tableEl) {
        if (!tableEl) return
        tableEl.addEventListener("click", (event) => {
            const target = event.target.closest?.(".control-key")?.querySelector(".key-input") || (event.target.classList?.contains("key-input") ? event.target : null)
            if (target && target.dataset.controlKey !== "num") {
                input.focus = target
                input.setTextFocus()
                window.addEventListener("keydown", input.setKeys, true)
            }
        })
    },
    controlTextUpdate() {
        const cleanText = input.cleanKeyText
        if (!input.key.fire) input.key.fire = "KeyF"
        for (const el of document.querySelectorAll("[data-control-key]")) {
            const name = el.dataset.controlKey
            if (!(name in input.key)) continue
            const text = cleanText(input.key[name])
            el.textContent = text
            if (el.id) {
                const splash = document.getElementById(el.id.replace("key-", "splash-"))
                if (splash) splash.textContent = text[0]
            }
        }
        const pauseTopKey = document.getElementById("pause-top-key-pause")
        if (pauseTopKey) pauseTopKey.textContent = cleanText(input.key.pause)
        const pauseTopFullscreen = document.getElementById("pause-top-key-fullscreen")
        if (pauseTopFullscreen) pauseTopFullscreen.textContent = cleanText(input.key.fullscreen)

        localSettings.key = input.key
        if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
        level.updateTutorialButton() //rebinding a key hides it, reset shows it again
    },
    focus: null,
    setTextFocus() { //highlights the key being rebound, the tiles show it with .is-listening
        for (const tile of document.querySelectorAll("#control-table .control-key, #pause-control-table .control-key")) {
            tile.classList.toggle("is-listening", !!input.focus && tile.contains(input.focus))
        }
        for (const hint of document.querySelectorAll("#control-hint, #pause-control-hint")) {
            const isListening = !!input.focus && !!hint.closest(".le-code")?.contains(input.focus)
            hint.textContent = isListening ? "// press key, esc cancels" : "// click to rebind"
            hint.classList.toggle("is-listening", isListening)
        }
    },
    setKeys(event) {
        event.preventDefault()
        event.stopImmediatePropagation()
        if (event.code === "Escape") return input.endKeySensing() //esc cancels, like it closes the title page's other menus
        //check for duplicate keys
        if (event.code && !(
            event.code === "ArrowRight" ||
            event.code === "ArrowLeft" ||
            event.code === "ArrowUp" ||
            event.code === "ArrowDown" ||
            event.code === input.key.fire ||
            event.code === input.key.field ||
            event.code === input.key.up ||
            event.code === input.key.down ||
            event.code === input.key.left ||
            event.code === input.key.right ||
            event.code === input.key.pause ||
            event.code === input.key.fullscreen ||
            event.code === input.key.nextGun ||
            event.code === input.key.previousGun ||
            event.code === input.key.testing ||
            event.code === "Digit1" || event.code === "Digit2" || event.code === "Digit3" || event.code === "Digit4" || event.code === "Digit5" || event.code === "Digit6" || event.code === "Digit7" || event.code === "Digit8" || event.code === "Digit9" || event.code === "Digit0" || event.code === "Minus" || event.code === "Equal"
        )) {
            const keyName = input.focus?.dataset?.controlKey
            if (keyName) {
                input.key[keyName] = event.code
                input.reset()
            }
        }
        input.controlTextUpdate()
        input.endKeySensing()
    },
    endKeySensing() {
        window.removeEventListener("keydown", input.setKeys, true);
        input.focus = null
        input.setTextFocus()
    }
}

const controlsMenu = { //the title page's controls pop up, opened from settings
    isOpen() {
        return !document.getElementById("controls-menu").hidden
    },
    setOpen(isOpen) {
        if (isOpen === controlsMenu.isOpen()) return
        if (isOpen) { //one title page menu at a time
            seedRng.closeInspector()
            levelPoolMenu.close()
            if (level.isTrainingMenuOpen()) level.closeTrainingMenu()
        }
        input.endKeySensing()
        document.getElementById("controls-menu").hidden = !isOpen
        const button = document.getElementById("controls-button")
        button.classList.toggle("is-on", isOpen)
        button.setAttribute("aria-expanded", String(isOpen))
    },
    close() {
        controlsMenu.setOpen(false)
    },
    toggle() {
        controlsMenu.setOpen(!controlsMenu.isOpen())
    },
}
document.getElementById("controls-menu").innerHTML = `<div id="control-table" class="le-code">
    <div class="level-menu-header level-menu-bar">
        <span><span class="color-var">controls</span> <span class="color-symbol">{</span> <span id="control-hint" class="le-comment">// click to rebind</span></span>
        <button type="button" class="le-code-call level-menu-close" onclick="controlsMenu.close()" title="close (Esc)" aria-label="close">×</button>
    </div>
    ${input.controlsHTML("")}
    <span class="color-symbol">}</span>
</div>`
input.bindControlTable(document.getElementById("control-table"))

window.addEventListener("blur", () => input.reset())
window.addEventListener("keyup", function (event) {
    input.movementKeys.delete(event.code)
    switch (event.code) {
        case input.key.right:
        case "ArrowRight":
            input.right = input.movementKeys.has(input.key.right) || input.movementKeys.has("ArrowRight")
            break;
        case input.key.left:
        case "ArrowLeft":
            input.left = input.movementKeys.has(input.key.left) || input.movementKeys.has("ArrowLeft")
            break;
        case input.key.up:
        case "ArrowUp":
            input.up = input.movementKeys.has(input.key.up) || input.movementKeys.has("ArrowUp")
            break;
        case input.key.down:
        case "ArrowDown":
            input.down = input.movementKeys.has(input.key.down) || input.movementKeys.has("ArrowDown")
            break;
        case input.key.fire:
            input.fire = false
            break
        case input.key.field:
            input.field = false
            break
    }
});

window.addEventListener("pointerdown", function (event) {
    input.isMenuKeyFocus = false
    if (input.focus && !event.target.closest?.("#control-table .control-key:not(.control-key-fixed), #pause-control-table .control-key:not(.control-key-fixed)")) {
        input.endKeySensing()
    }
}, true);

//After a click, game keys must not change the focused setting. Tab lets the player edit it with the keyboard instead.
window.addEventListener("keydown", function (event) {
    if (event.code === "Tab") {
        input.isMenuKeyFocus = true
        return
    }
    const el = event.target
    if (el.tagName === "SELECT" || (el.tagName === "INPUT" && (el.type === "checkbox" || el.type === "radio" || el.type === "range"))) {
        if (input.isMenuKeyFocus) {
            event.stopImmediatePropagation() //keep native menu controls without also moving, firing, or pausing the game
        } else {
            event.preventDefault()
            el.blur()
        }
    }
}, true);

//Cmd/Ctrl+F goes to the menu search box instead of the browser's find, when one is showing (experiment, pause)
//always, even when the box already has focus, since experiment mode focuses it on open
window.addEventListener("keydown", function (event) {
    if (!(event.metaKey || event.ctrlKey) || event.altKey || event.key.toLowerCase() !== "f") return
    const searchBox = ["sort-input", "pause-sort-input"].map(id => document.getElementById(id)).find(el => el && el.offsetParent !== null)
    if (!searchBox) return
    event.preventDefault()
    event.stopImmediatePropagation()
    searchBox.focus()
    searchBox.select()
});

window.addEventListener("keydown", function (event) {
    if (input.focus || input.menuUsesKey(event)) return
    switch (event.code) {
        case input.key.right:
        case "ArrowRight":
            input.movementKeys.add(event.code)
            input.right = true
            break;
        case input.key.left:
        case "ArrowLeft":
            input.movementKeys.add(event.code)
            input.left = true
            break;
        case input.key.up:
        case "ArrowUp":
            if (!event.repeat && !input.up) input.upPressCycle = m.cycle
            input.movementKeys.add(event.code)
            input.up = true
            break;
        case input.key.down:
        case "ArrowDown":
            input.movementKeys.add(event.code)
            input.down = true
            break;
        case input.key.fire:
            input.fire = true
            break
        case input.key.field:
            input.field = true
            break
        case input.key.nextGun:
            simulation.nextGun();
            break
        case input.key.previousGun:
            simulation.previousGun();
            break
        case input.key.pause:
            if (event.repeat) break //also keeps a key just bound to pause from unpausing while it's still held
            if (input.isPauseKeyReady && m.alive && !build.isExperimentSelection) {
                input.isPauseKeyReady = false
                setTimeout(function () { input.isPauseKeyReady = true }, 300);
                if (simulation.isChoosing) {
                    if (document.getElementById("pause-grid-left").style.display === "none") {
                        build.pauseGrid()
                    } else {
                        build.unPauseGrid()
                    }
                } else if (simulation.paused) {
                    build.unPauseGrid()
                    simulation.paused = false;
                    // level.levelAnnounce();
                    document.body.style.cursor = "none";
                    requestAnimationFrame(cycle); //restart time
                    mouseMove.lock()
                } else {
                    simulation.paused = true;
                    build.pauseGrid()
                    document.body.style.cursor = "auto";
                    mouseMove.unlock()
                }
            }
            break
        case input.key.fullscreen: {
            if (event.repeat) break
            //the fullscreenchange event handles pointer lock and input reset
            if (document.fullscreenElement) { //exit fullscreen mode if in fullscreen
                mouseMove.unlock()
                document.exitFullscreen();
            } else if (mouseMove.isMouseInWindow) { //if mouse is in the window enter fullscreen
                document.documentElement.requestFullscreen?.().catch(err => {
                    console.error('Error attempting to enable fullscreen:', err);
                });
            }
            break
        }
        case input.key.testing:
            if (m.alive && localSettings.loreCount > 0 && !simulation.paused && !build.isExperimentSelection) {
                if (simulation.difficultyMode > 6) {
                    simulation.inGameConsole("<em>testing mode disabled for this difficulty</em>");
                    break
                }
                if (simulation.testing) {
                    simulation.testing = false;
                    simulation.loop = simulation.normalLoop
                    if (simulation.isConstructionMode) document.getElementById("construct").style.display = 'none'
                    simulation.inGameConsole("", 0);
                } else {
                    simulation.testing = true;
                    simulation.loop = simulation.testingLoop
                    if (simulation.testing) tech.setCheating();
                    for (let i = 0; i < mob.length; i++) { //zoomers and zoomBullets on the map have no map collisions, and with mob logic off nothing would stop them drifting through it
                        if (mob[i].follower) Matter.Body.setVelocity(mob[i], { x: 0, y: 0 })
                    }
                    if (simulation.isConstructionMode) {
                        document.getElementById("construct").style.display = 'inline'
                    } else {
                        const key = label => `<strong class="key-input-train">${label}</strong>`;
                        const testingKey = input.key.testing.replace('Key', '').replace('Digit', '');
                        const singles = [ //one key each, fills the left column then the right
                            [key(testingKey), "<strong>toggle testing</strong>"],
                            [key("R"), "teleport to mouse"],
                            [key("F"), "cycle field"],
                            [key("G"), "all guns"],
                            [key("H"), "+100% defense"],
                            [key("B"), "damage, research"],
                            [key("N"), "fill health, energy"],
                            [key("Y"), "experiment menu"],
                            [key("U"), "next level"],
                            [key("J"), "clear mobs"],
                            [key("9"), "level warp"],
                        ];
                        const combos = [ //more than one key, listed below the columns
                            [`${key("–")}<span class="key-sep">/</span>${key("+")}`, "zoom out / in, scroll"],
                            [`${key("1")}<span class="key-sep">-</span>${key("8")}`, "spawn things"],
                            [`${key("shift")}<span class="key-sep"></span>${key("X")}`, "restart"],
                        ];
                        const cells = ([keys, label]) => `<td class="key-input-pause">${keys}</td><td class="key-used">${label}</td>`;
                        const table = rows => `<table class="pause-table">${rows.map(row => `<tr>${row.map(cells).join("")}</tr>`).join("")}</table>`;
                        const half = Math.ceil(singles.length / 2);
                        simulation.inGameConsole(
                            table(singles.slice(0, half).map((single, i) => [single, singles[half + i]].filter(Boolean))) + table(combos.map(combo => [combo])),
                            Infinity
                        );
                    }
                }
            }
            break
    }
    if (b.inventory.length > 1 && !simulation.testing && !(tech.isGunChoice || tech.isGunCycle)) {
        switch (event.code) {
            case "Digit1":
                simulation.switchToGunInInventory(0);
                break
            case "Digit2":
                simulation.switchToGunInInventory(1);
                break
            case "Digit3":
                simulation.switchToGunInInventory(2);
                break
            case "Digit4":
                simulation.switchToGunInInventory(3);
                break
            case "Digit5":
                simulation.switchToGunInInventory(4);
                break
            case "Digit6":
                simulation.switchToGunInInventory(5);
                break
            case "Digit7":
                simulation.switchToGunInInventory(6);
                break
            case "Digit8":
                simulation.switchToGunInInventory(7);
                break
            case "Digit9":
                simulation.switchToGunInInventory(8);
                break
            case "Digit0":
                simulation.switchToGunInInventory(9);
                break
            case "Minus":
                simulation.switchToGunInInventory(10);
                break
            case "Equal":
                simulation.switchToGunInInventory(11);
                break
        }
    }

    if (simulation.testing) {
        if (event.key === "X") m.death(); //only uppercase
        switch (event.key.toLowerCase()) {
            case "-":
                // simulation.isAutoZoom = false;
                // simulation.zoomScale /= 0.9;
                // simulation.setZoom();
                simulation.zoomTransition(simulation.zoomScale / 0.9)
                break;
            case "=":
                // simulation.isAutoZoom = false;
                // simulation.zoomScale *= 0.9;
                // simulation.setZoom();
                simulation.zoomTransition(simulation.zoomScale * 0.9)
                break
            case "`":
                powerUps.directSpawn(simulation.mouseInGame.x, simulation.mouseInGame.y, "research");
                break
            case "1":
                powerUps.directSpawn(simulation.mouseInGame.x, simulation.mouseInGame.y, "heal");
                break
            case "2":
                powerUps.directSpawn(simulation.mouseInGame.x, simulation.mouseInGame.y, "ammo");
                break
            case "3":
                powerUps.directSpawn(simulation.mouseInGame.x, simulation.mouseInGame.y, "gun");
                break
            case "4":
                powerUps.directSpawn(simulation.mouseInGame.x, simulation.mouseInGame.y, "field");
                break
            case "5":
                powerUps.directSpawn(simulation.mouseInGame.x, simulation.mouseInGame.y, "tech");
                break
            case "6":
                spawn.bodyRect(simulation.mouseInGame.x, simulation.mouseInGame.y, 50, 50);
                break
            case "7":
                spawn.randomMobByLevelsCleared(simulation.mouseInGame.x, simulation.mouseInGame.y)
                break
            case "8":
                spawn.randomLevelBoss(simulation.mouseInGame.x, simulation.mouseInGame.y);
                break
            case "9":
                powerUps.warp.effect()
                break
            case "f":
                const mode = (m.fieldMode === m.fieldUpgrades.length - 1) ? 0 : m.fieldMode + 1
                m.setField(mode)
                break
            case "g":
                b.giveGuns("all", 1000)
                break
            case "h":
                // m.health = Infinity
                if (m.immuneCycle === Infinity) {
                    m.immuneCycle = 0 //you can't take damage
                } else {
                    m.immuneCycle = Infinity //you can't take damage
                }

                // m.energy = Infinity
                // document.getElementById("health").style.display = "none"
                // document.getElementById("health-bg").style.display = "none"
                break
            case "n":
                m.addHealth(Infinity)
                m.energy = m.maxEnergy
                break
            case "y":
                if (simulation.testing) {
                    simulation.testing = false;
                    simulation.loop = simulation.normalLoop
                    if (simulation.isConstructionMode) document.getElementById("construct").style.display = 'none'
                    simulation.inGameConsole("", 0);
                }
                simulation.paused = true;
                build.isExperimentSelection = true;
                build.populateGrid();
                document.getElementById("experiment-grid").style.display = "grid";
                Object.assign(document.body.style, { overflowY: "scroll", overflowX: "hidden", cursor: "auto" });
                mouseMove.unlock()
                break
            case "b":
                tech.isRerollDamage = true
                powerUps.research.changeRerolls(1000000)
                break
            case "r":
                m.resetHistory();
                Matter.Body.setPosition(player, simulation.mouseInGame);
                Matter.Body.setVelocity(player, { x: 0, y: 0 });
                // move bots to player
                for (let i = 0; i < bullet.length; i++) {
                    if (bullet[i].botType) {
                        Matter.Body.setPosition(bullet[i], Vector.add(player.position, {
                            x: 250 * (Math.random() - 0.5),
                            y: 250 * (Math.random() - 0.5)
                        }));
                        Matter.Body.setVelocity(bullet[i], {
                            x: 0,
                            y: 0
                        });
                    }
                }
                break
            case "u":
                level.nextLevel();
                break
            case "j":
                for (let i = 0, len = mob.length; i < len; ++i) mob[i].damage(Infinity, true)
                setTimeout(() => {
                    for (let i = 0, len = mob.length; i < len; ++i) mob[i].damage(Infinity, true)
                }, 100);
                setTimeout(() => {
                    for (let i = 0, len = mob.length; i < len; ++i) mob[i].damage(Infinity, true)
                }, 200);
                break
            case "l":
                document.getElementById("field").style.display = "none"
                document.getElementById("guns").style.display = "none"
                document.getElementById("right-HUD").style.display = "none"
                break
        }
    }
});

//exit fullscreen if you switch programs
document.addEventListener('visibilitychange', () => {
    if (document.hidden && document.fullscreenElement) {
        document.exitFullscreen();
    }
});
//mouse move input
const mouseMove = {
    active(e) { },//this controls how the mouse is updated in the mousemove event based on 1 of the 4 methods below
    default(e) {
        simulation.mouse.x = simulation.isScreenMirrored ? window.innerWidth - e.clientX : e.clientX;
        simulation.mouse.y = e.clientY;
    },
    pointerLocked(e) {
        simulation.mouse.x += simulation.isScreenMirrored ? -e.movementX : e.movementX;
        simulation.mouse.y += e.movementY;
        //keep mouse inside canvas
        if (simulation.mouse.x < 0) simulation.mouse.x = 0
        if (simulation.mouse.x > canvas.width) simulation.mouse.x = canvas.width
        if (simulation.mouse.y < 0) simulation.mouse.y = 0
        if (simulation.mouse.y > canvas.height) simulation.mouse.y = canvas.height
    },
    inverted(e) {
        simulation.mouse.x = simulation.isScreenMirrored ? window.innerWidth - e.clientX : e.clientX;
        simulation.mouse.y = window.innerHeight - e.clientY;
    },
    invertedPointerLocked(e) {
        simulation.mouse.x += simulation.isScreenMirrored ? -e.movementX : e.movementX;
        simulation.mouse.y -= e.movementY;
        //keep mouse inside canvas
        if (simulation.mouse.x < 0) simulation.mouse.x = 0
        if (simulation.mouse.x > canvas.width) simulation.mouse.x = canvas.width
        if (simulation.mouse.y < 0) simulation.mouse.y = 0
        if (simulation.mouse.y > canvas.height) simulation.mouse.y = canvas.height
    },
    isPointerLocked: false, //tracks the pointer locked state, only set by the pointerlockchange event
    isMouseInWindow: true,
    wantsLock() { //pointer lock is only used in fullscreen during gameplay, menus need the normal mouse
        return !!document.fullscreenElement && !simulation.onTitlePage && !build.isExperimentSelection && !simulation.paused && !simulation.isChoosing && !levelEditor.isActive //the level editor uses the normal mouse for its panels
    },
    lock() { //call after anything that resumes gameplay, browsers only allow this after a click or key press
        if (mouseMove.wantsLock() && !document.pointerLockElement) {
            const request = canvas.requestPointerLock?.()
            if (request) request.catch(() => { }) //browsers can refuse, the next click in game tries again
        }
    },
    unlock() { //call when opening a menu
        if (document.pointerLockElement) document.exitPointerLock();
    },
    reset() {//sets mouseMove.active based on inverted and pointer lock
        if (simulation.isInvertedVertical) {
            // simulation.mouse.y = canvas.height - simulation.mouse.y
            if (mouseMove.isPointerLocked) {
                mouseMove.active = mouseMove.invertedPointerLocked
            } else {
                mouseMove.active = mouseMove.inverted
            }
        } else {
            if (mouseMove.isPointerLocked) {
                mouseMove.active = mouseMove.pointerLocked
            } else {
                mouseMove.active = mouseMove.default
                // if (true) {
                //     //show where mouse is
                //     simulation.ephemera.push({
                //         count: 30, //cycles before it self removes
                //         do() {
                //             this.count--
                //             if (this.count < 0) simulation.removeEphemera(this)
                //             ctx.beginPath();
                //             ctx.arc(simulation.mouse.x, -simulation.mouse.y, 50, 0, 2 * Math.PI);
                //             ctx.fillStyle = "#f00"
                //             ctx.fill();
                //         },
                //     })
                // }
            }
        }
    },
}
mouseMove.reset()
document.body.addEventListener("mousemove", (e) => {
    mouseMove.active(e)
});
//the browser can grant, refuse, or drop pointer lock on its own (ESC, switching programs), so only trust these events
document.addEventListener("pointerlockchange", () => {
    const wasLocked = mouseMove.isPointerLocked
    mouseMove.isPointerLocked = document.pointerLockElement === canvas
    if (wasLocked && !mouseMove.isPointerLocked) input.reset()
    mouseMove.reset()
    if (mouseMove.isPointerLocked && !mouseMove.wantsLock()) mouseMove.unlock() //a slow lock request finished after a menu opened
});
document.addEventListener("fullscreenchange", () => {
    input.reset(); //to prevent key ghosting reset all input keys
    if (document.fullscreenElement) {
        mouseMove.lock()
    } else {
        mouseMove.unlock()
    }
});

document.body.addEventListener("mouseup", (e) => {
    // input.fire = false;
    // console.log(e)
    if (e.button === 0) {
        input.fire = false;
    } else if (e.button === 2) {
        input.field = false;
    }
});

document.body.addEventListener("mousedown", (e) => {
    if (e.button === 0) {
        input.fire = true;
    } else if (e.button === 2) {
        input.field = true;
    }
    mouseMove.lock() //backup in case pointer lock was lost or refused, does nothing in menus
});

document.body.addEventListener("mouseenter", (e) => { //prevents mouse getting stuck when leaving the window
    if (e.button === 1) {
        input.fire = true;
    } else {
        input.fire = false;
    }
    mouseMove.isMouseInWindow = true

    // if (e.button === 3) {
    //     input.field = true;
    // } else {
    //     input.field = false;
    // }
    // input.isMouseInside = true
});
document.body.addEventListener("mouseleave", (e) => { //prevents mouse getting stuck when leaving the window
    if (e.button === 1) {
        input.fire = true;
    } else {
        input.fire = false;
    }
    mouseMove.isMouseInWindow = false

    // if (e.button === 3) {
    //     input.field = true;
    // } else {
    //     input.field = false;
    // }
    // input.isMouseInside = false
});

document.body.addEventListener("wheel", (e) => {
    if (simulation.paused || simulation.isChoosing || build.isExperimentSelection || simulation.onTitlePage) return;
    if (e.target.closest?.("#seed-inspector")) return;
    if (simulation.testing) {
        if (e.deltaY === 0 || (levelEditor.isActive && !levelEditor.isFullTest)) return;
        simulation.removeEphemera("zoom", true);
        simulation.setZoom(Math.min(30000, Math.max(200, simulation.zoomScale * (e.deltaY > 0 ? 1.05 : 1 / 1.05))));
    } else if (e.deltaY > 0) {
        simulation.nextGun();
    } else if (e.deltaY < 0) {
        simulation.previousGun();
    }
}, {
    passive: true
});


//**********************************************************************
//  local storage
//**********************************************************************
let localSettings

function localStorageCheck() {
    try {
        return 'localStorage' in window && window['localStorage'] !== null;
    } catch (e) {
        return false;
    }

}
// if (localStorageCheck()) {
//     localSettings = JSON.parse(localStorage.getItem("localSettings"))
//     if (localSettings) {
//         console.log('localStorage is enabled')
if (localStorageCheck()) {
    try {
        localSettings = JSON.parse(localStorage.getItem("localSettings"))
    } catch (error) {
        console.warn("Ignoring invalid localSettings data", error)
        localSettings = null
    }
    if (localSettings) {
        console.log('localStorage is enabled') // eslint-disable-line no-console
        localSettings.isAllowed = true
        localSettings.isEmpty = false
    } else {
        console.log('localStorage is enabled, local settings empty') // eslint-disable-line no-console
        localSettings = {
            isAllowed: true,
            isEmpty: true
        }
    }
} else {
    console.log("localStorage is disabled") // eslint-disable-line no-console
    localSettings = {
        isAllowed: false
    }
}

if (localSettings.isAllowed && !localSettings.isEmpty) {
    console.log('restoring previous settings') // eslint-disable-line no-console

    if (localSettings.key && localSettings.key.fullscreen) {
        input.key = localSettings.key
    } else {
        input.setDefault()
    }

    if (localSettings.loreCount === undefined) {
        localSettings.loreCount = 0
        localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
    }

    if (localSettings.levelPool === undefined) { //older settings had a typed ban list and a community maps checkbox
        const banned = String(localSettings.banList || "").replace(/[^\w\s,]/g, '').split(/[\s,]+/)
        localSettings.levelPool = {
            banned: level.playableLevels.filter(name => banned.includes(name)),
            added: localSettings.isCommunityMaps ? level.communityLevels.filter(name => !banned.includes(name)) : []
        }
        delete localSettings.banList
        localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
    }
    delete localSettings.isLevelPoolThumbnails //the thumbnails button is gone, they always show
    for (const key of ["fpsCapDefault", "fpsPreferenceIsExplicit", "estimatedDisplayFps"]) delete localSettings[key] //the fpsCap setting is gone
    localSettings.isCommunityMaps = level.poolableLevels(level.communityLevels).some(name => localSettings.levelPool.added.includes(name))
    simulation.isCommunityMaps = localSettings.isCommunityMaps

    if (localSettings.personalSeeds === undefined) localSettings.personalSeeds = [];

    if (!localSettings.isLoreDoesNotNeedReset) {
        localSettings.isLoreDoesNotNeedReset = true
        localSettings.loreCount = 0; //this sets what conversation is heard
        if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
    }

    if (localSettings.isHideHUD === undefined) localSettings.isHideHUD = false
    build.setSettingToggle("hide-hud", localSettings.isHideHUD)

    if (localSettings.showDmgNumbers === undefined) localSettings.showDmgNumbers = true
    build.setSettingToggle("show-num", localSettings.showDmgNumbers)

    if (localSettings.isLineOfSight === undefined) localSettings.isLineOfSight = false
    build.setSettingToggle("line-of-sight", localSettings.isLineOfSight)

    if (localSettings.isAutoFullscreen === undefined) localSettings.isAutoFullscreen = false
    build.setSettingToggle("auto-fullscreen", localSettings.isAutoFullscreen)

    if (localSettings.isRoundedCorners === undefined) localSettings.isRoundedCorners = true
    build.setSettingToggle("rounded-corners", localSettings.isRoundedCorners)
    build.applyRoundedCorners(localSettings.isRoundedCorners)

    if (localSettings.uiHue === undefined) localSettings.uiHue = build.defaultUiHue
    if (localSettings.uiChroma === undefined) localSettings.uiChroma = build.defaultUiChroma
    build.applyUiTheme()

    if (!["youtube", "spotify", "apple"].includes(localSettings.musicService)) {
        localSettings.musicService = "youtube"
        localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
    }

    if (localSettings.difficultyCompleted === undefined) {
        localSettings.difficultyCompleted = [null, false, false, false, false, false, false, false] //null because there isn't a difficulty zero
        localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
    }

    if (localSettings.difficultyMode === undefined) localSettings.difficultyMode = "2"
    //Individual selections are restored below, after default settings are initialized.

    if (localSettings.pauseMenuDetailsOpen === undefined) {
        localSettings.pauseMenuDetailsOpen = [true, false, false, true, false, false, false]
        localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
    } else if (localSettings.pauseMenuDetailsOpen[6] === undefined) {
        if (localSettings.pauseMenuDetailsOpen[4] === undefined) localSettings.pauseMenuDetailsOpen[4] = false
        if (localSettings.pauseMenuDetailsOpen[5] === undefined) localSettings.pauseMenuDetailsOpen[5] = false
        localSettings.pauseMenuDetailsOpen[6] = false
        localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
    }
    if (localSettings.techHistory === undefined) {
        localSettings.techHistory = []
        localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
    }
    if (localSettings.isPauseTechColumns === undefined) localSettings.isPauseTechColumns = false
    if (localSettings.isExperimentShowAll === undefined) localSettings.isExperimentShowAll = true //saves from before the hide button start with it off
    if (localSettings.isTrainingBasicsDone === undefined) localSettings.isTrainingBasicsDone = false
    if (localSettings.isTrainingGunsAttempted === undefined) localSettings.isTrainingGunsAttempted = false
    if (localSettings.isTrainingDone === undefined) localSettings.isTrainingDone = false
    if (localSettings.runsPlayed === undefined) localSettings.runsPlayed = localSettings.runCount > 24 ? 5 : 0 //runCount adds up levelsCleared at each level, 4 runs to level 3 is 24, so more than that is a 5th run or a run past level 3
    if (localSettings.mostLevelsCleared === undefined) localSettings.mostLevelsCleared = localSettings.levelsClearedLastGame || 0
} else {
    console.log('setting default localSettings') // eslint-disable-line no-console
    const isAllowed = localSettings.isAllowed //don't overwrite isAllowed value
    localSettings = {
        levelPool: { banned: [], added: [] }, //official levels taken out of the pool, community and local levels put in
        isAllowed: isAllowed,
        personalSeeds: [],
        isJunkExperiment: false,
        isExperimentShowAll: true, //experiment mode's hide button, false hides tech you can't take yet and JUNK
        isCommunityMaps: false,
        difficultyMode: '2',
        difficultyCompleted: [null, false, false, false, false, false, false, false],
        runCount: 0, //adds levelsCleared at the start of each level, not a count of runs, see runsPlayed
        runsPlayed: 0, //runs that made it past the initial level, not counting training, testing, or experiment mode
        mostLevelsCleared: 0, //the furthest any of those runs got
        isTrainingNotAttempted: true,
        isTrainingBasicsDone: false, //finished the tutorial up to level.trainingSecondPart, a tutorial run ends there until this is set
        isTrainingGunsAttempted: false, //made it past the first gun level of the tutorial
        isTrainingDone: false, //finished the tutorial's last level, hides the title page's tutorial button, see level.updateTutorialButton()
        levelsClearedLastGame: 0,
        loreCount: 0,
        isLoreDoesNotNeedReset: false,
        isHuman: false,
        key: undefined,
        isHideHUD: false,
        showDmgNumbers: true,
        isLineOfSight: false,
        isAutoFullscreen: false,
        isRoundedCorners: true,
        uiHue: build.defaultUiHue,
        uiChroma: build.defaultUiChroma,
        musicService: "youtube",
        pauseMenuDetailsOpen: [true, false, false, true, false, false, false],
        isPauseTechColumns: false, //pause menu's triangle button, true spreads tech over several columns
        techHistory: [],
    };
    input.setDefault()
    if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
    simulation.isCommunityMaps = localSettings.isCommunityMaps
    build.setSettingToggle("hide-hud", localSettings.isHideHUD)
    build.setSettingToggle("show-num", localSettings.showDmgNumbers)
    build.setSettingToggle("line-of-sight", localSettings.isLineOfSight)
    build.setSettingToggle("auto-fullscreen", localSettings.isAutoFullscreen)
    build.setSettingToggle("rounded-corners", localSettings.isRoundedCorners)
    build.applyRoundedCorners(localSettings.isRoundedCorners)
    build.applyUiTheme()
}
simulation.difficultyOptions = localSettings.difficultyOptions ? powerUps.difficulty.normalize(localSettings.difficultyOptions) : powerUps.difficulty.fromLegacy(localSettings.difficultyMode);
localSettings.difficultyOptions = { ...simulation.difficultyOptions };
powerUps.difficulty.updateScale();
lore.setTechGoal();
document.getElementById("control-testing").style.visibility = (localSettings.loreCount === 0) ? "hidden" : "visible"
// document.getElementById("experiment-button").style.visibility = (localSettings.loreCount === 0) ? "hidden" : "visible"
input.controlTextUpdate()

if (simulation.isCommunityMaps) {
    level.loadMoreLevels().catch(error => console.error(error))
}


//**********************************************************************
// settings
//**********************************************************************


//**********************************************************************
// level pool
// drag or click a level to move it into or out of the random pool, see level.randomLevelPool()
// each level shows a zoomed out picture above its name, they only load while the menu is open
//**********************************************************************
const levelPoolMenu = {
    progressionNote: "repeatable, random, combat focus, tech upgrades, easy traversal along multiple paths", //also in the community menu
    siteLink: `<span class="le-comment">// upload, download on <a class="level-menu-site-link" href="https://whyisthisnotavalable.github.io/n-vote/" target="_blank" rel="noopener" title="n-vote, a fan site for sharing and rating n-gon maps">n-vote</a></span>`,
    dragging: null, //name of the level being dragged
    thumbnailPath: "img/levels/", //made by tools/level-thumbnails.js, run "npm run level-thumbnails" after adding a level or changing how one looks
    thumbnailSize: [320, 160], //about twice the size they show at
    localThumbnails: {}, //local levels' thumbnails are drawn from their data each time the menu opens, they can change in the level editor
    origin(name) { //where a level goes when it leaves the pool
        if (level.playableLevels.includes(name)) return "banned"
        if (level.communityLevels.includes(name)) return "community"
        return "local"
    },
    isInPool(name) {
        const pool = localSettings.levelPool
        return levelPoolMenu.origin(name) === "banned" ? !pool.banned.includes(name) : pool.added.includes(name)
    },
    move(name, isIntoPool) {
        if (levelPoolMenu.isInPool(name) === isIntoPool) return
        const pool = localSettings.levelPool
        if (!isIntoPool && level.randomLevelPool().length === 1) { //a run needs at least one level to shuffle
            const zone = document.querySelector("#level-pool [data-zone='pool']")
            zone.classList.remove("level-pool-shake")
            void zone.offsetWidth //restart the animation
            zone.classList.add("level-pool-shake")
            return
        }
        const list = levelPoolMenu.origin(name) === "banned" ? "banned" : "added"
        const isListed = (list === "banned") !== isIntoPool
        pool[list] = pool[list].filter(n => n !== name)
        if (isListed) pool[list].push(name)
        levelPoolMenu.update()
    },
    update() { //save, then redraw
        localSettings.isCommunityMaps = level.poolableLevels(level.communityLevels).some(name => localSettings.levelPool.added.includes(name))
        simulation.isCommunityMaps = localSettings.isCommunityMaps
        if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
        if (simulation.isCommunityMaps) level.loadMoreLevels().catch(error => console.error(error))
        levelPoolMenu.render()
    },
    chip(name) {
        const origin = levelPoolMenu.origin(name)
        const inPool = levelPoolMenu.isInPool(name)
        return `<span class="level-chip level-chip-${origin}${inPool ? "" : " level-chip-out"}" draggable="true" tabindex="0" role="button" data-level="${name}">${levelPoolMenu.thumbnail(name)}<span class="level-chip-name">${name}</span></span>`
    },
    thumbnail(name) {
        let src = `${levelPoolMenu.thumbnailPath}${name}.webp`
        if (!level.trainingLevels.includes(name) && levelPoolMenu.origin(name) === "local") {
            if (levelPoolMenu.localThumbnails[name] === undefined) {
                const data = levelData.store.get(name)
                levelPoolMenu.localThumbnails[name] = data ? levelPoolMenu.thumbnailOfData(data) : ""
            }
            src = levelPoolMenu.localThumbnails[name]
        }
        return `<img class="level-chip-thumbnail" src="${src}" alt="" loading="lazy" draggable="false" onerror="this.style.visibility = 'hidden'">` //a level without one yet keeps the space
    },
    thumbnailOfData(data) { //a local level's map and blocks
        const outlines = type => data.elements.filter(el => el.type === type).map(el => levelElements.points(el))
        return levelPoolMenu.drawThumbnail({ background: data.background, mapColor: data.mapColor, blockColor: data.blockColor, map: outlines("map"), blocks: outlines("block") }).toDataURL()
    },
    drawThumbnail({ background, mapColor, blockColor, map, blocks, view }) { //a new canvas with the whole level zoomed out to fit, map and blocks are lists of outlines, each a list of { x, y }, view is an optional { minX, minY, maxX, maxY } to fit instead
        const [width, height] = levelPoolMenu.thumbnailSize
        const canvas = document.createElement("canvas")
        canvas.width = width
        canvas.height = height
        const c = canvas.getContext("2d")
        c.fillStyle = background
        c.fillRect(0, 0, width, height)
        const points = (map.length ? map : blocks).flat() //the map sets the size, blocks can be thrown far away
        if (!points.length) return canvas
        const { minX, minY, maxX, maxY } = view || {
            minX: Math.min(...points.map(p => p.x)), maxX: Math.max(...points.map(p => p.x)),
            minY: Math.min(...points.map(p => p.y)), maxY: Math.max(...points.map(p => p.y)),
        }
        const pad = 6
        const scale = Math.min((width - 2 * pad) / Math.max(1, maxX - minX), (height - 2 * pad) / Math.max(1, maxY - minY))
        c.setTransform(scale, 0, 0, scale, (width - (maxX + minX) * scale) / 2, (height - (maxY + minY) * scale) / 2) //centered
        const fill = (outlines, color) => { //one path like simulation.draw.setPaths(), so overlaps match the game
            c.beginPath()
            for (const outline of outlines) {
                c.moveTo(outline[0].x, outline[0].y)
                for (let i = 1; i < outline.length; i++) c.lineTo(outline[i].x, outline[i].y)
                c.closePath()
            }
            c.fillStyle = color
            c.fill()
            c.strokeStyle = color
            c.lineWidth = 1 / scale //thin floors stay visible zoomed out
            c.stroke()
        }
        fill(blocks, blockColor)
        fill(map, mapColor)
        return canvas
    },
    collection(zoneName, label, names, emptyText, action = "", note = "") {
        return `<div class="level-pool-header"><span><span class="color-var">${label}</span><span class="color-symbol">: [</span> ${note}</span>${action}</div>
            <div class="level-pool-zone level-pool-zone-${zoneName}" data-zone="${zoneName}">${names.length ? names.map(name => levelPoolMenu.chip(name)).join("") : `<span class="level-pool-empty">${emptyText}</span>`}</div>
            <div class="level-menu-end color-symbol">],</div>`
    },
    render(isOpening = false) {
        const menu = document.getElementById("level-pool")
        menu.classList.add("level-code-menu")
        const pool = level.randomLevelPool()
        const banned = level.playableLevels.filter(name => !pool.includes(name))
        const community = level.poolableLevels(level.communityLevels).filter(name => !pool.includes(name)) //only progression levels, training levels are in the training menu
        const local = level.poolableLevels(level.localLevels()).filter(name => !pool.includes(name))
        const resetBtn = `<button type="button" class="le-code-call" data-reset${isOpening ? " autofocus" : ""} title="every n-gon level, no community levels">reset()</button>`
        const addAll = (zoneName, names) => names.length ? `<button type="button" class="le-code-call" data-add-all="${zoneName}">addAll()</button>` : ""
        const runComment = `<span class="le-comment">// [initial, 6× pool, reactor, 3× pool, reservoir | factory | interferometer, subway, final]</span>`
        menu.innerHTML = `
            <div class="level-menu-header">
                <div class="level-menu-bar">
                    <span class="level-menu-title"><span class="color-var">levelPool</span> <span class="color-symbol">{</span></span>
                    <span class="level-menu-bar-right">
                        ${resetBtn}
                        <button type="button" class="le-code-call level-menu-close" data-close title="close (Esc)" aria-label="close">×</button>
                    </span>
                </div>
            </div>
            ${levelPoolMenu.collection("pool", "pool", pool, "", "", runComment)}
            ${levelPoolMenu.collection("local", "local", local, "", addAll("local", local), local.length ? "" : `<span class="le-comment">// progression levels from local storage</span>`)}
            ${levelPoolMenu.collection("community", "communityProgression", community, "// all community progression maps are in pool", "", `<span class="le-comment">// ${levelPoolMenu.progressionNote}</span>`)}
            ${levelPoolMenu.collection("banned", "banned", banned, "// none", addAll("banned", banned))}
            <div class="color-symbol">}</div>`
    },
    zoneUnder(event) { //the zone a dragged level goes to, other levels only drop on the pool, pool levels drop anywhere else on the page and go back where they came from
        if (!levelPoolMenu.dragging) return null
        const isOverPool = !!event.target.closest?.("#level-pool [data-zone='pool']")
        if (isOverPool === levelPoolMenu.isInPool(levelPoolMenu.dragging)) return null
        return document.querySelector(`#level-pool [data-zone="${isOverPool ? "pool" : levelPoolMenu.origin(levelPoolMenu.dragging)}"]`)
    },
    clearTargets() {
        for (const el of document.querySelectorAll("#level-pool .level-pool-target")) el.classList.remove("level-pool-target")
    },
    isOpen() {
        const menu = document.getElementById("level-pool")
        if (!menu) return false
        return typeof menu.showPopover === "function" ? menu.matches(":popover-open") : menu.classList.contains("level-pool-open")
    },
    updateButton() {
        const btn = document.getElementById("level-pool-button")
        if (!btn) return
        const isOpen = levelPoolMenu.isOpen()
        btn.classList.toggle("is-on", isOpen)
        btn.setAttribute("aria-expanded", String(isOpen))
    },
    prepareOpen(menu) {
        levelPoolMenu.localThumbnails = {}
        levelPoolMenu.render(true) //local levels can change in the level editor
        menu.scrollTop = 0
    },
    open() {
        const menu = document.getElementById("level-pool")
        if (!menu) return
        seedRng.closeInspector()
        controlsMenu.close()
        if (level.isTrainingMenuOpen()) level.closeTrainingMenu()
        if (typeof menu.showPopover === "function") {
            if (!menu.matches(":popover-open")) menu.showPopover()
        } else {
            levelPoolMenu.prepareOpen(menu)
            menu.classList.add("level-pool-open")
            document.body.classList.add("level-pool-open")
            menu.querySelector("[autofocus]")?.focus({ preventScroll: true })
        }
        levelPoolMenu.updateButton()
    },
    close() {
        const menu = document.getElementById("level-pool")
        if (!menu) return
        if (typeof menu.hidePopover === "function") {
            if (menu.matches(":popover-open")) menu.hidePopover()
        } else {
            menu.classList.remove("level-pool-open")
            document.body.classList.remove("level-pool-open")
        }
        levelPoolMenu.updateButton()
    },
    toggle() {
        if (levelPoolMenu.isOpen()) levelPoolMenu.close()
        else levelPoolMenu.open()
    },
}
{
    const menu = document.getElementById("level-pool")
    menu.addEventListener("beforetoggle", (event) => {
        if (event.newState === "open") levelPoolMenu.prepareOpen(menu)
    })
    menu.addEventListener("toggle", () => levelPoolMenu.updateButton())
    //a manual pop up, clicking outside it doesn't close it because a click on the title art starts a run
    window.addEventListener("keydown", (event) => {
        if (event.key !== "Escape") return
        if (seedRng.isInspectorOpen()) seedRng.closeInspector()
        else if (levelPoolMenu.isOpen()) levelPoolMenu.close()
        else if (controlsMenu.isOpen()) controlsMenu.close()
        else if (level.isTrainingMenuOpen()) level.closeTrainingMenu()
    })
    for (const details of document.querySelectorAll('details[name="front-page-group"]')) { //one title page menu at a time, toggling a menu closes the training menu, level pool, controls, and seed popover
        details.addEventListener("toggle", () => {
            if (details.open && level.isTrainingMenuOpen()) level.closeTrainingMenu()
            if (levelPoolMenu.isOpen()) levelPoolMenu.close()
            controlsMenu.close()
            if (seedRng.isInspectorOpen()) seedRng.closeInspector()
            if (details.id === "settings-details" && details.open) {
                seedRng.updateSeedButton()
                consoleMirror.renderSplashLog()
            }
        })
    }
    const seedInputEl = document.getElementById("seed-input")
    if (seedInputEl) {
        seedInputEl.addEventListener("input", () => seedRng.setSelectedSeed(seedInputEl.value))
        seedInputEl.addEventListener("change", () => { settings.seed = seedInputEl.value })
        seedInputEl.addEventListener("keydown", (event) => {
            if (event.key === "Enter" || event.key === "Escape") seedInputEl.blur()
        })
    }
    pauseConsole.setup("splash-console-input")
    consoleMirror.renderSplashLog()
    menu.addEventListener("click", (event) => {
        if (event.target.closest("[data-close]")) return levelPoolMenu.close()
        const chip = event.target.closest("[data-level]")
        if (chip) {
            if (event.detail !== 0) chip.blur() //like menus, so the field key (space) doesn't move it again
            levelPoolMenu.move(chip.dataset.level, !levelPoolMenu.isInPool(chip.dataset.level))
            return
        }
        const button = event.target.closest("button[data-reset], button[data-add-all]")
        if (!button) return
        const pool = localSettings.levelPool
        if (button.dataset.reset !== undefined) {
            pool.banned = []
            pool.added = []
        } else if (button.dataset.addAll === "banned") {
            pool.banned = []
        } else if (button.dataset.addAll === "local") {
            pool.added = pool.added.filter(name => !level.localLevels().includes(name)).concat(level.poolableLevels(level.localLevels()))
        }
        levelPoolMenu.update()
        if (event.detail === 0) { //the update replaces the button; keep keyboard focus in the menu
            const action = button.dataset.addAll
            const replacement = action ? menu.querySelector(`[data-add-all="${action}"]`) : null
            const focusTarget = replacement || menu.querySelector("[data-reset]")
            focusTarget.focus()
        }
    })
    menu.addEventListener("keydown", (event) => {
        const chip = event.target.closest("[data-level]")
        if (!chip || (event.key !== "Enter" && event.key !== " ")) return
        event.preventDefault()
        const name = chip.dataset.level
        levelPoolMenu.move(name, !levelPoolMenu.isInPool(name))
        document.querySelector(`#level-pool [data-level="${name}"]`)?.focus() //keep focus on the level after it's redrawn in its new spot
    })
    menu.addEventListener("dragstart", (event) => {
        const chip = event.target.closest?.("[data-level]")
        if (!chip) return
        levelPoolMenu.dragging = chip.dataset.level
        event.dataTransfer.effectAllowed = "move"
        event.dataTransfer.setData("text/plain", chip.dataset.level)
        requestAnimationFrame(() => chip.classList.add("level-chip-dragging")) //after the browser grabs the drag image
    })
    menu.addEventListener("dragend", () => {
        levelPoolMenu.dragging = null
        levelPoolMenu.clearTargets()
        for (const el of document.querySelectorAll("#level-pool .level-chip-dragging")) el.classList.remove("level-chip-dragging")
    })
    document.addEventListener("dragover", (event) => { //the whole page, so a level dragged out of the pool can be dropped anywhere
        const zone = levelPoolMenu.zoneUnder(event)
        if (!zone) {
            levelPoolMenu.clearTargets()
            return
        }
        event.preventDefault()
        event.dataTransfer.dropEffect = "move"
        if (!zone.classList.contains("level-pool-target")) { //highlights where the level will go
            levelPoolMenu.clearTargets()
            zone.classList.add("level-pool-target")
        }
    })
    document.addEventListener("drop", (event) => {
        const zone = levelPoolMenu.zoneUnder(event)
        if (!zone) return
        event.preventDefault()
        const name = levelPoolMenu.dragging
        levelPoolMenu.dragging = null
        levelPoolMenu.move(name, zone.dataset.zone === "pool")
    })
}

// Add the Spotify and Apple Music playlist URLs to the empty strings below.
const musicPlaylists = {
    "instrumental": {
        links: {
            youtube: "https://music.youtube.com/watch?v=lDlU08RU7Tk&list=PLea2HwrA4R0E",
            spotify: "https://open.spotify.com/playlist/2omGOxvDtT9LD0MZIjy5dU?si=hyYkufc5RNehpEMY3kAZDg",
            apple: ""
        },
        youtubePlaylistId: "PLea2HwrA4R0E",
        trackIds: [
            "lDlU08RU7Tk", "5Cblo3sEJ8Y", "Jz1gvBluvc8", "ypqHpzTeVAU", "3et63xTh2bE", "SEWALc6ySI8", "qYMsd6pDSTc", "ZhHocqvb-uE", "BlpbLX4dMCA", "ogzsMhPajgA",
            "BzImHGz4R0M", "n4lGd0KVmZo", "5D2u3ASuelQ", "YdQz6NltncU", "sb7797FQG5Y", "XvvGYEjloOg", "ziSEJeTPfyU", "u1fWF8uD6pw", "uEVbyd-u2X4", "5qVaP7mNphA",
            "PamBD5B2wXk", "wwXtPu-iA4Q", "TkiyWhETiJw", "NUnXxh5U25Y", "FM7ALFsOH4g", "pYHEpDnvVPk", "2Agt3XfmccM", "GGwrLidX0o4", "WKg_QOy6tRk", "aolhrxi6IKc",
            "li7KsxPyiTk", "zR2KomIYg-k", "m_npTC0Rvgg"
        ]
    },
    "old-stuff": {
        links: {
            youtube: "https://music.youtube.com/watch?v=qumO-vBey2Q&list=PLbjRnln-q160",
            spotify: "https://open.spotify.com/playlist/4u5qJNiBofLl8hg2BPnmcU?si=sOOIr-hWT3-z8XWkhG69Nw",
            apple: ""
        },
        youtubePlaylistId: "PLbjRnln-q160",
        trackIds: [
            "qumO-vBey2Q", "UR-B4tHmaF8", "yWQezjGjiqs", "r2cbOdNLQuQ", "8Nlbj1t99m8", "8Jtokmp8zoE", "uZj032MNIx4", "u2XoqyVfc8g", "OPoSuyu0dsY", "egqv1mtos6A",
            "OvzJZTkWYoY", "tVdr_JWmnsA", "1MXAIKXsVdg", "lSDfCdycdvk", "1nAE38dulRk", "kMXapsSOCD0", "aYCshYyFzls", "fid78ktHTi8", "G_GxaoOJFTY", "n4lGd0KVmZo",
            "NF9Pc2FvgQU", "Vd_nkokQwnQ", "EMeN_aGKtIY", "AH1gqeAq3jU", "3A8FK3C2OOk", "oMfjgQ8ptrE", "e0NVBfCyoAc", "yIDx6WvXayg", "n6x7GiV9JWA", "whfOqPwa264",
            "PkwdtkULcmA", "5D2u3ASuelQ", "CZ4QLs2jSWg", "hns_lKWj4zM", "MXcjg9o9HJ8", "Mgk3oOOd1io", "Vs-eS6IwEAA", "d7DWBxxEdXw", "hTUAaW3oGGo", "gQjYgR_3UqQ",
            "HVyUqxilaYY", "XRAk8hrtB3k", "15aa3WIHk5M", "nqhXgO1iA1I", "LfCm57XdpO0", "zuuyR7vrL6M", "MFHwrH3J57s", "Nt9bkgRQbLs", "FwNVTYwFXS0", "7vFGKHzY_38",
            "KvaxYUfGHnk", "ZLLccZfVV20", "DD-5_lCEMHY", "-5yXN2hvkyg", "rHQrSx9LRN8", "FuJDNYT3n0w", "YdQz6NltncU", "sb7797FQG5Y", "XvvGYEjloOg", "ziSEJeTPfyU",
            "5qVaP7mNphA", "GylmMVT5C8Q", "9zOKBvHNWus", "YLp2cW7ICCU", "2ObjtVdsV3I", "AB2yBmZi3yo", "LnDwBrm_jsY", "Enzxdvo8NOk", "I6OR9gOMyv0", "aBKEt3MhNMM",
            "KMXNiw4H6qA", "_NywTcGOUkE", "bgJ-hyzl6jg", "f8_EpxhNEsA", "gQLvhLbs3X4", "wwXtPu-iA4Q", "CXHz_6qmHFg", "d6nNz9At9Tc", "DiHFk7ArzYc", "vEjRMVPydOQ",
            "GGwrLidX0o4", "TkiyWhETiJw", "NUnXxh5U25Y", "FM7ALFsOH4g", "_fTWmUlTEqE", "pYHEpDnvVPk", "i0GC7Oo_Zo4", "g0az4OkM02Y", "2Agt3XfmccM"
        ]
    },
    "hollow-knight": {
        links: {
            youtube: "https://music.youtube.com/watch?v=NSlkW1fFkyo&list=PLmOldskd2VbL7_t-NE9p6rEboq_v0AHko",
            spotify: "https://open.spotify.com/album/2eWzQP7WEiAEhbg7HHIHR9",
            apple: "https://music.apple.com/us/album/hollow-knight-original-soundtrack/1263341718"
        }
    },
    "silksong": {
        links: {
            youtube: "https://music.youtube.com/watch?v=yUfD7w5y3Ug&list=PLbNT78Q7M14yC4iIN4RaQqGa6q6zY6bqc",
            spotify: "https://open.spotify.com/album/2IsamtSh2nFGio5SnXmwWq",
            apple: "https://music.apple.com/us/album/hollow-knight-silksong-original-soundtrack/1838949732"
        }
    },
    "animal-well": {
        links: {
            youtube: "https://music.youtube.com/watch?v=yccb86YuwXs&list=PLS7HzNXh-PwozVLyFxG3a7-0HplJwKPY2",
            spotify: "",
            apple: ""
        }
    },
    "disco-elysium": {
        links: {
            youtube: "https://music.youtube.com/watch?v=qMUoWTEIGx4&list=OLAK5uy_n_Y491JJMFBAxR3v_o5LLTgu20URfxpuw",
            spotify: "https://open.spotify.com/album/5IhBwGYrQotmDvfLcdIj8R",
            apple: "https://music.apple.com/us/album/disco-elysium/1659525966"
        }
    },
    "undertale": {
        links: {
            youtube: "https://music.youtube.com/watch?v=3BR7-AzE2dQ&list=OLAK5uy_ljXkQlhVlWyV7BxSxMMzgOLbzYS_-JPt4",
            spotify: "https://open.spotify.com/album/2M2Ae2SvZe3fmzUtlVOV5Z",
            apple: "https://music.apple.com/us/album/undertale-soundtrack/6813342945"
        }
    },
    "deltarune": {
        links: {
            youtube: "https://music.youtube.com/watch?v=XEdoMoV4D6k&list=OLAK5uy_kidGzGmzCUSJK1LAtIh7ngZwRF9MT3qjE",
            spotify: "https://open.spotify.com/album/6putGW0KxGMrgTZzplp2pF",
            apple: "https://music.apple.com/us/album/deltarune-chapter-1-original-game-soundtrack/6813279267"
        }
    }
}

const musicServiceNames = {
    youtube: "YouTube",
    spotify: "Spotify",
    apple: "Apple Music"
}

function updateMusicLinks() {
    const service = localSettings.musicService
    for (const el of document.querySelectorAll("[data-music-service]")) {
        if (el.tagName === "BUTTON") {
            const isOn = el.dataset.musicService === service
            el.classList.toggle("is-on", isOn)
            el.setAttribute("aria-pressed", String(isOn))
        } else {
            el.value = service
        }
    }
    for (const link of document.querySelectorAll("[data-music-playlist]")) {
        const playlist = musicPlaylists[link.dataset.musicPlaylist]
        const url = playlist && playlist.links[service]
        if (url) {
            link.href = url
            link.classList.remove("music-link-unavailable")
            link.removeAttribute("aria-disabled")
            link.removeAttribute("title")
        } else {
            link.removeAttribute("href")
            link.classList.add("music-link-unavailable")
            link.setAttribute("aria-disabled", "true")
            link.title = `${musicServiceNames[service]} link not added yet`
        }
    }
}

document.addEventListener("input", event => {
    if (!event.target.matches("select[data-music-service]")) return
    localSettings.musicService = event.target.value
    if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
    updateMusicLinks()
})

document.addEventListener("click", event => {
    const serviceBtn = event.target.closest && event.target.closest("button[data-music-service]")
    if (serviceBtn) {
        localSettings.musicService = serviceBtn.dataset.musicService
        if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
        updateMusicLinks()
        return
    }
    const link = event.target.closest && event.target.closest("[data-music-playlist]")
    if (!link || localSettings.musicService !== "youtube") return
    const playlist = musicPlaylists[link.dataset.musicPlaylist]
    if (!playlist || !playlist.trackIds) return
    const trackId = playlist.trackIds[Math.floor(Math.random() * playlist.trackIds.length)]
    link.href = `https://music.youtube.com/watch?v=${trackId}&list=${playlist.youtubePlaylistId}`
})

updateMusicLinks()

document.getElementById("updates").addEventListener("toggle", async function () {
    const panel = document.getElementById("updates-div")
    if (!this.open || panel.dataset.loaded) return
    panel.dataset.loaded = "loading"
    const header = `<pre><strong>n-gon</strong>: <a href="https://github.com/landgreen/n-gon/blob/master/todo.txt">todo list</a>, complete <a href="https://github.com/landgreen/n-gon/commits/master">change-log</a>, commit <a href="https://www.cornbread2100.com/n-gon-loader">loader</a><hr>`
    panel.innerHTML = header + "</pre>"
    try {
        const response = await fetch("https://api.github.com/repos/landgreen/n-gon/commits?per_page=20")
        if (!response.ok) throw new Error(`Could not load updates (${response.status})`)
        const entries = (await response.json()).slice(0, 20)
            .filter(({ commit }) => commit.message !== "quick bug fix")
            .map(({ commit }) => `<strong>${consoleMirror.escape(commit.author.date.slice(0, 10))}</strong> - ${consoleMirror.escape(commit.message)}`)
        panel.innerHTML = header + entries.join("<hr>") + `</pre><hr><em>complete <a href="https://github.com/landgreen/n-gon/commits/master">change-log</a></em>`
        panel.dataset.loaded = "true"
    } catch (error) {
        delete panel.dataset.loaded //retry the next time the drawer opens
        console.error(error)
    }
})
const sound = {
    tone(frequency, end = 1000, gain = 0.05) {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)(); //setup audio context
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        gainNode.gain.value = gain; //controls volume
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        oscillator.type = "sine"; // 'sine' 'square', 'sawtooth', 'triangle' and 'custom'
        oscillator.frequency.value = frequency; // value in hertz
        oscillator.start();
        setTimeout(() => {
            audioCtx.suspend()
            audioCtx.close()
        }, end)
        // return audioCtx
    },
    portamento(frequency, end = 1000, shiftRate = 10, gain = 0.05) {
        const audioCtx = new (window.AudioContext || window.webkitAudioContext)(); //setup audio context
        const oscillator = audioCtx.createOscillator();
        const gainNode = audioCtx.createGain();
        gainNode.gain.value = gain; //controls volume
        oscillator.connect(gainNode);
        gainNode.connect(audioCtx.destination);
        oscillator.type = "sine"; // 'sine' 'square', 'sawtooth', 'triangle' and 'custom'
        oscillator.frequency.value = frequency; // value in hertz
        oscillator.start();
        for (let i = 0, len = end * 0.1; i < len; i++) oscillator.frequency.setValueAtTime(frequency + i * shiftRate, audioCtx.currentTime + i * 0.01);
        setTimeout(() => {
            audioCtx.suspend()
            audioCtx.close()
        }, end)
        // return audioCtx
    }
}

document.getElementById("choose-grid").classList.add('choose-grid-no-images');

//**********************************************************************
// main loop 
//**********************************************************************
simulation.loop = simulation.normalLoop;

function cycle(now = performance.now()) { //runs every time the screen refreshes, the game runs the steps that are due
    if (!simulation.paused) requestAnimationFrame(cycle);
    const steps = simulation.stepsDue(now)
    if (!steps) return //the last picture stays up
    const start = performance.now()
    let count = 0
    try {
        while (count < steps) {
            count++
            simulation.isExtraStep = count < steps
            simulation.cycle++; //tracks game cycles
            simulation.stepCount++;
            simulation.tempo = 1;
            m.cycle++; //tracks player cycles  //used to alow time to stop for everything, but the player
            if (input.fire || input.field) m.lastFireFieldCycle = m.cycle
            const actions = simulation.nextStepQueue.length //only the ones added before this step
            if (simulation.clearNow) {
                simulation.clearNow = false;
                simulation.clearMap();
                level.start();
                consoleMirror.showTitleLogs()
            }
            if (simulation.isExtraStep) { //the next step draws over this one, an empty clip skips the work
                ctx.save()
                ctx.beginPath()
                ctx.clip()
                simulation.loop()
                ctx.restore()
            } else {
                simulation.loop()
            }
            for (const action of simulation.nextStepQueue.splice(0, actions)) action()
            if (simulation.paused || now < simulation.freezeUntil) break //a menu opened, or a big hit
        }
    } catch (error) {
        if (simulation.isExtraStep) { //take off the clip, and the camera if the loop didn't
            ctx.restore()
            ctx.restore()
        }
        consoleMirror.showError(error)
        consoleMirror.isShownByLoop = true
        throw error //keep the crash and the browser console error
    } finally {
        simulation.isExtraStep = simulation.isTimeSkipping = false
    }
    simulation.stepTime += 0.1 * (Math.min(50, (performance.now() - start) / count) - simulation.stepTime)
}

saveGame.updateContinueButton() //show continue on the title page when there is an autosave
level.updateTutorialButton()
