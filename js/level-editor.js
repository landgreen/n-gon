"use strict";
//level editor, opened with the title page's editor button
//it's a run of the game on a local level, so the player can move, jump, and use testing mode (T) while editing
//  levelElements: what can be placed, levelData: building, capturing, and saving levels
//  hooks into the game: level.start() calls levelEditor.startLevel(), m.death() calls levelEditor.respawn(),
//  simulation.splashReturn() calls levelEditor.close(), mouseMove.wantsLock() is false while it's open
//it loads the first time the editor opens, levelEditor starts as the small object at the bottom of js/level-data.js, this adds the rest
//see docs/level-editor.md
Object.assign(levelEditor, {
    isActive: false,
    data: null, //the level being edited, the same object as levelData.data
    selection: [], //element ids
    drawType: "map", //what the right mouse button (or ctrl drag) and the add menu's shapes make, "map" or "block", C or the add menu's C button switches it, the left button always selects
    isMeasuring: false, //the status bar's ruler button, the next left drag draws the ruler, then it's off again
    measure: null, //{ start, end } the ruler, it stays until the ruler button or esc clears it
    timeScale: 1, //simulation menu, sets simulation.speed, see applyTimeScale()
    isTimeScaled: false,
    isTimeStopped: false, //simulation menu's pause button, everything but the player freezes, like the game's time stop, not remembered
    isTimeFrozen: false, //applyTimeScale() froze it, so it knows to wake everything
    debugDraw: new Set(), //simulation menu's draw toggles, like "wireframe" and "bounds"
    grid: 25, //snap size, hold alt to place freely
    rotateDegrees: 90, //default angle for the inspector's rotate(90) call, updated as you type
    scaleFactor: 2, //default size for the inspector's scale(2) call, updated as you type
    cornerSize: null, //{ id, size } typed in a map's roundCorners(), see cornerSizeOf()
    isGridShown: true,
    isSmartSnap: true, //edges and middles snap to other elements' edges and middles, the status bar's snap button, remembered
    snapReach: 8, //screen pixels, how close an edge has to be to snap
    isFree: false, //alt is held
    drag: null, //{ kind: "move" | "handle" | "draw" | "box" | "pan", ... } while a mouse button is held
    hoverId: null,
    isTesting: false, //start test restarts the level like a run, stop test restarts it for editing
    isCamera: false, //the simulation menu's camera button, the player hides and stops colliding, WASD or the arrows fly the view, see flyCamera(), not remembered
    cameraAnchor: null, //where the hidden player is held while the camera flies
    cameraVelocity: { x: 0, y: 0 }, //the flying camera eases in and out
    cameraSaved: null, //{ draw, mask } the player's m.draw and collision mask to put back
    isShift: false, //shift is held, the camera flies faster and the rotate handle ends at a right angle
    isInvincible: true, //simulation menu, the player takes no damage while editing and testing, see m.takeDamage(), remembered in localStorage
    isFullTest: false, //JS test plays the level's export JS like a run, with the panels still open, editing anything goes back to editing
    clearRun: null, //this full test's try at the exit, see reachedExit()
    isTestSpawning: true, //the simulation menu's mobs button, mobs and power ups spawn while testing, never while editing so it isn't a fight
    isTestGuns: true, //give every gun at the start of full test, always on now that its button is commented out
    savedLoadout: null, //the field, guns, ammo, and tech to put back after a test, see startFullTest()
    isKeepingTest: false, //an edit that doesn't stop full test, like setting the loadout, see commit()
    isLoadoutPending: false, //a level just opened, its first start gives the level's loadout, see startLevel()
    savedAutopilot: null, //the on and draft settings to restore after using the full test button
    vertex: null, //{ id, active, error } while editing a map or block's vertices, active is the clicked vertex, error is why typed vertices didn't work
    pathDraw: null, //{ points, handles, forId, forKey } while drawing a path, see the drawPath command, forId is the element whose ref prop forKey gets the path when it's done (drawRef)
    hiddenGroups: new Set(), //the explorer's hide, hidden elements aren't built while editing, tests show them
    hiddenIds: new Set(),
    lockedGroups: new Set(), //the explorer's lock, the mouse goes through locked elements, the explorer still selects them
    lockedIds: new Set(),
    explorePaint: null, //{ command, value, seen } click-and-drag painting down the explorer's hide or lock column
    isExplorePaintClick: false,
    problems: new Map(), //element id: the analysis lines about it, outlined in the level
    isAnalysisShown: false, //the inspector shows the analysis, see inspectAnalysis()
    isAnalysisJump: false,
    analysisReport: null, //the last analysis, kept up to date by countProblems()
    analysisCursor: new Map(), //an analysis line's ids: which one it went to last
    paletteDrag: null, //{ command, arg, x, y, isDragging, isListed } dragging an add button onto the level
    isPanelsHidden: false, //tab hides the panels
    isHistoryOpen: false, //the inspector shows the history and saved versions, the status bar's history button, see inspectHistory()
    statusMouse: "", //what the status bar shows for the mouse
    problemTimer: null,
    problemText: "",
    problemIsFix: false, //the status bar's analysis count, a moment after changes stop
    codeEditing: null, //id of the code element open in the code panel, "level" for the level code popped out, or "element:12" for an element's code popped out
    fileRequest: 0, //invalidate pending file reads when their panel closes or changes
    pendingImport: null, //{ text, data } a pasted level waiting on the import warning, data is null without a level editor line, see confirmImport()
    picking: null, //{ id, key, isLink } while picking an element by clicking it, for a ref prop, or isLink to link it to button id
    preview: null, //{ owner, key, value } while a color picker is open, value is the color to put back before the change is saved
    scrub: null, //{ input, key, owner, panel, prop, x, start, isScrubbing, startStep } dragging a number field or its name left or right, see scrubStart()
    clipboard: [],
    history: { steps: [], index: 0 }, //{ label, json } of the level after each change, steps[index] is now, later steps were undone
    historyLimit: 200,
    pan: { x: 0, y: 0 }, //camera offset from the player
    zoomScale: 1400, //simulation.zoomScale to use when the level restarts, data.zoom is for runs
    gameCamera: null, //simulation.camera while the editor replaces it
    gameAutoZoom: true, //simulation.isAutoZoom before the editor turned it off, full test uses it so the level's zoom works like in a run
    saveTimer: null,
    inspected: "", //what the inspector is showing, so it only redraws when that changes
    inspectedRows: "", //which props it shows, see shownRows()
    nameError: "", //why the last name typed wasn't used, shown under the level's properties
    exploreSearch: "", //the explorer's search box
    exploreLimits: {}, //group: how many the explorer lists, 100 to start, show more adds 100
    addTab: "", //which of the add menu's lists is open, one at a time, "" is none, see addLists()
    recentAdds: [], //the add args in the row above the list buttons, picked from the lists, empty is the defaults, see recentAddSlots()
    recentAddNext: 0, //which slot of that row the next new pick replaces
    mobIcons: null, //mob name: a little svg of it for the mobs list, drawn from the saved pictures, see loadMobPictures()
    mobPictureData: null, //js/level-editor-mob-pictures.js sets it, each mob's saved outlines, colors, and lines
    isLoadingMobPictures: false,
    mobShapes: {}, //mob name: { shapes, links, orbs } it was drawn from, to draw it again at other sizes, like the mob and boss buttons' examples

    //*********************************************************************
    // opening and closing
    //*********************************************************************
    async open() {
        if (!levelEditor.isLoaded) { //clicked again while the icons and help files are still downloading, or after one failed
            try {
                await levelEditor.loadFiles()
            } catch (error) {
                return console.error(error)
            }
        }
        if (simulation.isStartingGame || levelEditor.isActive) return
        build.syncEditorThemeColors()
        const recent = levelData.store.getRecent()
        const data = recent || levelData.blank(levelData.freeName("untitled"))
        levelData.store.save(data)
        levelEditor.reset(data, !recent)
        levelEditor.isInvincible = levelEditor.recall("levelEditorInvincible", true) !== false //on unless it was turned off
        levelEditor.isTestSpawning = levelEditor.recall("levelEditorMobs", true) !== false
        // levelEditor.isTestGuns = levelEditor.recall("levelEditorGuns", false) === true //off with the guns button, full test always gives every gun
        const addTab = levelEditor.recall("levelEditorAddTab", "")
        levelEditor.addTab = levelEditor.addTabs.some(([name]) => name === addTab) ? addTab : ""
        const recentAdds = levelEditor.recall("levelEditorRecentAdd", null)
        levelEditor.recentAdds = Array.isArray(recentAdds?.slots) ? recentAdds.slots : []
        levelEditor.recentAddNext = Number.isInteger(recentAdds?.next) ? recentAdds.next : 0
        const layers = levelEditor.recall("levelEditorDebugDraw", [])
        levelEditor.debugDraw = new Set(Array.isArray(layers) ? layers.filter(name => levelEditor.debugLayers.some(([layer]) => layer === name)) : [])
        const grid = Number(levelEditor.recall("levelEditorGrid", 25))
        if (Number.isFinite(grid) && grid >= 1) levelEditor.grid = Math.round(grid)
        levelEditor.isGridShown = levelEditor.recall("levelEditorGridShown", true) !== false
        levelEditor.isSmartSnap = levelEditor.recall("levelEditorSmartSnap", true) !== false
        levelEditor.isActive = true
        await simulation.startGame() //the first level start calls levelEditor.startLevel() instead of loading initial
        if (simulation.onTitlePage) levelEditor.isActive = false //startGame failed
    },
    catchUpEditedCode(data) { //settings its code doesn't have yet go in it, an older version could lose them
        const names = levelData.codeNames(data)
        for (const el of data.elements) {
            if (!el.edited || !levelElements.types[el.type]) continue
            try {
                levelData.catchUpEdited(el, names)
            } catch (error) { } //the code stays what it is
        }
    },
    reset(data, isNew = false) { //isNew is a level just made, new, fork, import, or a copy of a written level
        levelEditor.catchUpEditedCode(data)
        levelEditor.data = data
        levelEditor.isLoadoutPending = true
        levelEditor.saveVersion("opened", true, isNew) //how it was before this session's changes, for a new level how it was made, see changesOf()
        levelEditor.lastAutoVersion = Date.now()
        levelEditor.selection = []
        levelEditor.history = { steps: [{ label: `open ${data.name}`, json: JSON.stringify(data) }], index: 0 }
        levelEditor.pan = { x: 0, y: 0 }
        levelEditor.zoomScale = data.zoom
        levelEditor.drag = null
        levelEditor.vertex = null
        levelEditor.cornerSize = null
        levelEditor.pathDraw = null
        levelEditor.preview = null
        levelEditor.picking = null
        levelEditor.whole = null
        levelEditor.codeEditing = null //a code draft belongs to the level it was opened in, switching levels closes it
        levelEditor.run("closeCode")
        levelEditor.closeSeedInspector(false)
        levelEditor.codeDraft = null
        levelEditor.loadExplorerView()
        levelData.forced.clear()
        levelEditor.problems = new Map()
        clearTimeout(levelEditor.problemTimer)
        levelEditor.analysisReport = null
        levelEditor.problemText = ""
        levelEditor.problemIsFix = false
    },
    startLevel() { //called by level.start() in place of level.load()
        const data = levelEditor.data
        const mapSeed = String(data?.seed ?? "").trim()
        const seedEditorRng = seedText => {
            if (typeof seedRng === "undefined") return
            const savedInitialSeed = Math.initialSeed
            seedRng.init(seedText)
            Math.initialSeed = savedInitialSeed
        }
        levelEditor.restoreLoadout()
        if (levelEditor.isLoadoutPending) { //opening a level starts with its loadout, or with nothing if it has none
            levelEditor.isLoadoutPending = false
            if (mapSeed) seedEditorRng(mapSeed)
            levelEditor.giveLoadout(data.loadout)
        }
        level.levels = [data.name]
        level.onLevel = 0
        simulation.isCheating = true //editing isn't a run, so it doesn't count, store tech, or show the training choice at the exit
        if (!levelEditor.gameCamera) levelEditor.gameAutoZoom = simulation.isAutoZoom //the first start since the editor opened
        simulation.isAutoZoom = false
        level.levelsCleared = levelData.testLevelsCleared(data) //saveGame.autosave() skips the editor, so this doesn't make a checkpoint
        level.updateDifficulty()
        if (levelEditor.isFullTest) { //before seeding, matching level.start()'s communityTrainingLoadout() order
            const loadout = data?.loadout
            if (loadout || levelEditor.isTestGuns) levelEditor.savedLoadout = levelEditor.savedSetup(!loadout)
            if (mapSeed) seedEditorRng(mapSeed)
            if (loadout) levelEditor.giveLoadout(loadout) //the level's own loadout, what a player starts it with
            else if (levelEditor.isTestGuns) b.giveGuns("all", 1000) //same loadout as G in testing mode
        }
        level.withSeed(mapSeed, isSeeded => {
            if (!isSeeded) { //unseeded ("random") maps start fresh each test instead of reusing a previous map's seed, decks, or boss order
                if (typeof seedRng !== "undefined") seedEditorRng(seedRng.generateSeed())
                if (typeof b !== "undefined" && b.guns) for (let i = 0; i < b.guns.length; i++) b.guns[i].isRecentlyShown = false
                if (typeof m !== "undefined" && m.fieldUpgrades) for (let i = 0; i < m.fieldUpgrades.length; i++) m.fieldUpgrades[i].isRecentlyShown = false
                if (typeof tech !== "undefined" && tech.tech) for (let i = 0; i < tech.tech.length; i++) tech.tech[i].isRecentlyShown = false
                if (typeof spawn !== "undefined" && spawn.setMobTypeSpawnOrder) spawn.setMobTypeSpawnOrder(level.levelsCleared)
            }
            const mobTier = data.isTraining ? Number(data.mobTier) || 1 : 0 //progression levels use the run's tiers
            if (!isSeeded && !mobTier) { //both mob types follow the test depth, including after switching out of a training map
                const tiers = spawn.mobTierSpawnOrder
                for (const depth of [level.levelsCleared - 1, level.levelsCleared]) {
                    spawn.randomizeSpawnList(depth < 0 ? 0 : tiers[depth % tiers.length], depth)
                }
            }
            if (mobTier) level.applyMobTier(mobTier) //its random mobs and bosses are its tier, training defaults to 1 until picked
            if (!levelEditor.gameCamera) levelEditor.gameCamera = simulation.camera
            if (levelEditor.isFullTest) {
                levelEditor.startFullTest(data)
            } else {
                levelData.isSkipped = el => !levelEditor.isTesting && levelEditor.isHidden(el) //the explorer's hide, tests show everything
                levelData.play(data, { isEditor: true, isSpawning: levelEditor.isTesting && levelEditor.isTestSpawning })
                const kept = levelEditor.keptPlayer
                if (kept) { //an edit ran the level again, the player stays where they were
                    Matter.Body.setPosition(player, { x: kept.x, y: kept.y })
                    Matter.Body.setVelocity(player, { x: kept.vx, y: kept.vy })
                    m.resetHistory()
                }
                simulation.removeEphemera("zoom", true) //a full test's zoom that hadn't finished
                simulation.setZoom(levelEditor.zoomScale)
                simulation.camera = levelEditor.camera
                m.look = levelEditor.look
            }
        })
        levelEditor.keptPlayer = null
        levelEditor.loadMobPictures() //once, for the mobs list's pictures
        level.disableExit = true //the exit charges, but doesn't leave
        levelEditor.clearRun = levelEditor.isFullTest ? { hash: levelEditor.clearHash(data), cycles: 0, deaths: 0, isAssisted: false, usedInvincibility: levelEditor.isInvincible, usedGuns: !!levelEditor.savedLoadout?.isAllGuns, usedAutopilot: false, usedTesting: false } : null
        simulation.removeEphemera("levelEditor", true)
        simulation.ephemera.push({ name: "levelEditor", do() { if (!simulation.isTimeSkipping && !simulation.isExtraStep) levelEditor.frame() } }) //once for each picture
        document.body.classList.add("level-editor")
        levelEditor.updatePanels()
        levelEditor.renderLeft()
        levelEditor.renderRight()
    },
    close() { //also called by simulation.splashReturn()
        if (!levelEditor.isActive) return
        levelEditor.restoreLoadout()
        levelEditor.restoreAutopilot()
        levelEditor.run("closeCode")
        levelEditor.closeSeedInspector()
        levelEditor.flush()
        clearTimeout(levelEditor.problemTimer)
        levelEditor.setCamera(false, false)
        levelEditor.isActive = false
        levelEditor.isFullTest = false
        levelEditor.isTimeStopped = false
        levelEditor.applyTimeScale() //back to normal time, frame() won't run again
        levelEditor.isPanelsHidden = false
        levelEditor.updatePanels()
        levelEditor.drag = null
        levelEditor.explorePaint = null
        levelEditor.isExplorePaintClick = false
        levelData.isEditor = false
        levelData.isSkipped = () => false
        levelData.forced.clear() //runs never hold a trigger
        document.body.classList.remove("level-editor")
        if (levelEditor.gameCamera) simulation.camera = levelEditor.gameCamera
        levelEditor.gameCamera = null
        m.look = m.lookDefault
        simulation.isAutoZoom = levelEditor.gameAutoZoom
        simulation.removeEphemera("levelEditor", true)
    },
    keptPlayer: null, //where the player was before a restart an edit made, startLevel() puts them back
    restart(isKeepView = true, isKeepPlayer = false) { //clears and rebuilds the whole level, and puts the player at the spawn, or with isKeepPlayer where they are, for a level with code that runs again after an edit
        levelEditor.flush()
        if (isKeepView && simulation.camera === levelEditor.camera) levelEditor.zoomScale = simulation.zoomScale //full test's zoom is the level's, the editor goes back to its own
        levelEditor.keptPlayer = isKeepPlayer && !levelEditor.isFullTest && typeof player === "object" ? { x: player.position.x, y: player.position.y, vx: player.velocity.x, vy: player.velocity.y } : null
        levelEditor.drag = null
        simulation.clearNow = true
    },
    fullTestSession: null,
    restoreLoadout() {
        const saved = levelEditor.savedLoadout
        if (!saved) return
        levelEditor.savedLoadout = null
        levelEditor.giveLoadout(saved.setup)
        b.inventory = saved.inventory
        b.inventoryGun = saved.inventoryGun
        b.activeGun = b.inventory[b.inventoryGun] ?? null
        b.guns.forEach((gun, i) => {
            gun.have = b.inventory.includes(i)
            gun.ammo = saved.ammo[i]
        })
        b.guns[9].railAmmoRemainder = saved.railAmmoRemainder
        simulation.makeGunHUD()
        simulation.switchGun()
    },
    savedSetup(isAllGuns = false) { //what restoreLoadout() puts back, the field, guns, and tech, and the ammo and gun order
        return {
            setup: levelEditor.loadoutOf(),
            isAllGuns, //full test gave every gun, the clear check counts it as assisted
            inventory: b.inventory.slice(),
            inventoryGun: b.inventoryGun,
            ammo: b.guns.map(gun => gun.ammo),
            railAmmoRemainder: b.guns[9].railAmmoRemainder,
        }
    },
    loadoutOf() { //the player's field, guns, and tech right now, the level's loadout format, see levelData.normalizeLoadout()
        const techCounts = {}
        for (const t of tech.tech) if (t.count > 0 && !t.isLore && !t.isInstant) techCounts[t.name] = t.count //instant tech already did their one time effect
        return levelData.normalizeLoadout({ field: m.fieldUpgrades[m.fieldMode].name, molecularMode: simulation.molecularMode, guns: b.inventory.map(i => b.guns[i].name), tech: techCounts })
    },
    loadoutTip() { //the experiment button's tooltip, with the level's loadout now
        const loadout = levelEditor.data.loadout
        const saved = loadout ? `\nloadout: ${levelData.loadoutText(loadout)}${Object.keys(loadout.tech).length ? `\ntech: ${Object.entries(loadout.tech).map(([name, count]) => count > 1 ? `${name} ${count}×` : name).join(", ")}` : ""}` : "\nno loadout, tests give every gun"
        return "set guns, fields, and tech for training levels" + saved
    },
    restoreAutopilot() {
        const saved = levelEditor.savedAutopilot
        if (!saved) return
        levelEditor.savedAutopilot = null
        tech.isAutopilotChoose = saved.isAutoChoose
        if (autopilot.isRequested() !== saved.isOn) autopilot.set(saved.isOn)
    },
    startFullTest(data) { //guard only the editor's test session, exported levels keep their ordinary callbacks
        levelData.unbuildAll()
        levelData.isEditor = false
        simulation.camera = levelEditor.gameCamera
        m.look = m.lookDefault
        simulation.isAutoZoom = levelEditor.gameAutoZoom //the export's simulation.zoomTransition() works, like a run
        if (simulation.testing) {
            simulation.testing = false
            simulation.loop = simulation.normalLoop
            if (simulation.isConstructionMode) document.getElementById("construct").style.display = "none"
        }
        //The autopilot drawer is shared across levels, including when it's added mid-test, see guardEffects(). It only exists once autopilot has loaded.
        const session = levelEditor.fullTestSession = { stopped: false, effects: new Set(simulation.ephemera) }
        const isCurrent = () => levelEditor.isFullTest && levelEditor.fullTestSession === session && !session.stopped
        const fail = error => {
            if (!isCurrent()) return
            session.stopped = true
            simulation.inGameConsole(`<em>//full test stopped, ${levelEditor.escape(error.message)}</em>`)
            level.custom = level.customTopLayer = () => { }
            levelEditor.stopFullTest()
        }
        const guard = fn => function (...args) {
            if (!isCurrent()) return
            try {
                return fn.apply(this, args)
            } catch (error) {
                fail(error)
            } finally {
                guardEffects()
            }
        }
        const guardEffects = () => { //also catches effects added later by a guarded callback
            for (const effect of simulation.ephemera) {
                if (session.effects.has(effect) || effect === autopilot.drawer) continue
                session.effects.add(effect)
                if (typeof effect.do === "function") effect.do = guard(effect.do)
            }
        }
        try {
            const maps = levelData.codeFunction([], `return { ${levelData.code(data).trim().replace(/,\s*$/, "")} }`)()
            levelData.trackEphemera(() => Object.values(maps)[0].call(level))
            level.custom = guard(level.custom)
            level.customTopLayer = guard(level.customTopLayer)
        } catch (error) {
            fail(error)
        } finally {
            guardEffects()
        }
    },
    stopFullTest() { //back to editing, the level restarts from its elements
        if (!levelEditor.isFullTest) return
        levelEditor.isFullTest = false
        levelEditor.fullTestSession = null
        levelEditor.isPanelsHidden = false //back to editing with the panels
        levelEditor.restoreAutopilot()
        levelEditor.picking = levelEditor.pathDraw = levelEditor.vertex = null
        levelEditor.updatePanels()
        levelEditor.renderLeft()
        levelEditor.restart()
    },
    respawn() { //called by m.death(), dying while editing sends the player back to the spawn
        if (levelEditor.clearRun) levelEditor.clearRun.deaths++
        m.health = m.maxHealth
        m.displayHealth()
        m.immuneCycle = m.cycle + 60
        levelEditor.toSpawn()
        simulation.inGameConsole(`<em>//respawned</em>`)
    },
    middleClickTimer: null,
    middleClickPoint: null,
    middleClick(point) { //a middle click centers on the player, a middle double click teleports the player, so the first click waits to see if there's a second
        if (levelEditor.middleClickTimer) {
            clearTimeout(levelEditor.middleClickTimer)
            levelEditor.middleClickTimer = null
            if (!levelEditor.isFullTest) levelEditor.teleport(levelEditor.middleClickPoint) //where the first click was, before anything moved
            return
        }
        levelEditor.middleClickPoint = point
        levelEditor.middleClickTimer = setTimeout(() => {
            levelEditor.middleClickTimer = null
            levelEditor.pan = { x: 0, y: 0 }
        }, 300)
    },
    teleport(point) { //middle double click, or mouse 4 or 5, the player goes there, or in camera mode the camera does
        if (levelEditor.isCamera) {
            levelEditor.pan = { x: point.x - m.pos.x, y: point.y - m.pos.y }
            return
        }
        if (levelEditor.clearRun) levelEditor.clearRun.isAssisted = true //a clear check has to walk there
        Matter.Body.setPosition(player, point)
        Matter.Body.setVelocity(player, { x: 0, y: 0 })
        m.resetHistory()
    },
    clearHash: levelData.clearHash,
    clears() { //the clear checks, { name: { hash, seconds, cleanSeconds, deaths } }, saved like an editor setting
        const clears = levelEditor.recall("levelEditorClears", {})
        return clears && typeof clears === "object" ? clears : {}
    },
    reachedExit() { //level.nextLevel() while editing: the exit charged all the way, in full test that's a clear check, like a maker game won't share a level its maker hasn't beaten
        const run = levelEditor.clearRun
        if (!levelEditor.isFullTest || !run || run.isDone) return
        run.isDone = true
        if (levelEditor.clearHash(levelEditor.data) !== run.hash) return //it changed during the try
        const seconds = Math.round(run.cycles / 6) / 10
        const usedInvincibility = run.usedInvincibility || levelEditor.isInvincible
        const isClean = !usedInvincibility && !run.isAssisted && !run.usedGuns && !run.usedAutopilot && !run.usedTesting
        const clears = levelEditor.clears()
        for (const name of Object.keys(clears)) if (!levelData.store.has(name)) delete clears[name] //deleted and renamed levels
        const old = clears[levelEditor.data.name]
        const same = old && old.hash === run.hash ? old : { hash: run.hash, seconds: Infinity, cleanSeconds: null, deaths: Infinity }
        clears[levelEditor.data.name] = {
            hash: run.hash,
            seconds: Math.min(same.seconds, seconds),
            cleanSeconds: isClean ? Math.min(same.cleanSeconds ?? Infinity, seconds) : same.cleanSeconds,
            deaths: Math.min(same.deaths, run.deaths),
        }
        levelEditor.remember("levelEditorClears", clears)
        const assists = [usedInvincibility && "invincible", run.isAssisted && "teleported", run.usedGuns && "test guns", run.usedAutopilot && "autopilot", run.usedTesting && "testing or experiment"].filter(Boolean)
        simulation.inGameConsole(`<em>//cleared in ${seconds} s${assists.map(assist => `, ${assist}`).join("")}${run.deaths ? `, ${run.deaths} death${run.deaths === 1 ? "" : "s"}` : ""}</em>`)
        if (levelEditor.isAnalysisShown) levelEditor.renderRight()
    },
    clearLine() { //the top of the issues, has the level been played to the exit in full test since its last change
        const clear = levelEditor.clears()[levelEditor.data.name]
        const isCurrent = clear && clear.hash === levelEditor.clearHash(levelEditor.data)
        const escape = levelEditor.escape
        const body = (status, label, value, text) => `<span class="le-analysis-status">${status}</span> <span class="le-analysis-label">${escape(label)}</span>${value ? ` <span class="le-analysis-value">${escape(value)}</span>` : ""}<span class="le-analysis-text">${escape(text)}</span>`
        const test = `<span class="le-analysis-add">▶ test</span>`
        if (isCurrent && clear.cleanSeconds !== null) return `<div class="le-analysis-line le-ok">${body("ok", "cleared", `${clear.cleanSeconds} s`, `reached the exit in full test${clear.deaths ? "" : " without dying"}, nothing changed since`)}</div>`
        if (isCurrent) return `<button class="le-analysis-line le-note" data-command="fullTest" title="play it to the exit with invincible, guns, autopilot, and testing off and no teleports">${body("note", "cleared", `${clear.seconds} s`, "assisted clear, play through with invincible, guns, autopilot, and testing off and no teleports for a clean clear")}${test}</button>`
        return `<button class="le-analysis-line le-warn" data-command="fullTest" title="play the export and reach the exit">${body("warn", "not cleared", "", clear ? "changed since it was cleared, reach the exit in a test again" : "reach the exit in a test")}${test}</button>`
    },
    toSpawn() {
        const where = levelEditor.data.elements.find(el => el.type === "spawn") || m.spawnPos //a level's code can set the spawn itself
        Matter.Body.setPosition(player, { x: where.x, y: where.y })
        Matter.Body.setVelocity(player, { x: 0, y: 0 })
        m.resetHistory()
    },

    //*********************************************************************
    // changing the level, every change goes through edit() so it can be undone, saved, and rebuilt
    //*********************************************************************
    edit(label, change) { //change(data) changes the data and returns the ids of elements to rebuild, label is its name in the history menu
        const before = JSON.stringify(levelEditor.data)
        const ids = change(levelEditor.data) || []
        return levelEditor.commit(label, before, ids)
    },
    keepCodeWithSettings(before) { //settings changed on elements with edited code, the code changes too
        const data = levelEditor.data
        if (!data.elements.some(el => el.edited)) return
        const old = JSON.parse(before)
        const names = levelData.codeNames(old)
        const same = el => JSON.stringify({ ...el, edited: null })
        let kept = 0
        for (const el of data.elements) {
            const was = el.edited && levelData.find(old, el.id)
            if (!was || !was.edited || was.type !== el.type || JSON.stringify(was.edited) !== JSON.stringify(el.edited) || same(was) === same(el)) continue
            try {
                kept += levelData.mergeSettings(was, el, names)
            } catch (error) {
                kept++
            }
        }
        if (kept) simulation.inGameConsole(`<em>//${kept} setting${kept === 1 ? " is" : "s are"} in edited code that was typed over, the code stays, change it there</em>`)
    },
    commit(label, before, ids) {
        levelData.codeNames(levelEditor.data) //allocate names before saving the undo step
        levelEditor.keepCodeWithSettings(before)
        const json = JSON.stringify(levelEditor.data)
        if (json === before) return false
        const isFullTest = levelEditor.isFullTest
        if (isFullTest) ids = [] //the level is the export JS right now, editing goes back to building it from elements
        const history = levelEditor.history
        history.steps.length = history.index + 1 //a new change replaces anything that was undone
        history.steps.push({ label, json })
        if (history.steps.length > levelEditor.historyLimit) history.steps.shift()
        history.index = history.steps.length - 1
        levelData.indexElements(levelEditor.data)
        const isCode = levelEditor.isCodeChange(ids)
        if (!isCode) levelData.rebuild(ids)
        levelEditor.changed()
        levelEditor.refreshWholeCode()
        if (isFullTest && !levelEditor.isKeepingTest) return levelEditor.stopFullTest() || true
        if (isCode) levelEditor.restart(true, true) //code runs once in order with the rest of the level, so the whole level runs again, the player stays put
        return true
    },
    isCodeChange(ids) { //something that runs as code changed, was added, or was removed: a code element, an edited element, or one that code names
        const data = levelEditor.data
        if (ids === "all") return levelData.isShared(data) //everything rebuilds, a level with code runs again
        if (levelData.isShared(data) && levelData.sharedElementIds) { //elements moved in the list, the function runs them in the old order, adding or deleting plain elements doesn't need it, see levelData.lateLayer()
            const now = data.elements.map(el => el.id)
            const nowIds = new Set(now)
            const compiled = new Set(levelData.sharedElementIds)
            if (JSON.stringify(levelData.sharedElementIds.filter(id => nowIds.has(id))) !== JSON.stringify(now.filter(id => compiled.has(id)))) return true
        }
        const written = levelData.isShared(data) ? levelData.codeNames(data).written : new Set()
        const isUnderTyped = id => levelData.typedOf(data).some(block => block.runsAfter === id) //it stops running if what it's under goes, it runs in the right place once the level starts again
        return ids.some(id => levelElements.types[levelData.find(data, id)?.type]?.isCode || written.has(id) || levelData.runtimes.get(id)?.isCode || isUnderTyped(id))
    },
    refresh(ids) { //shows a change that isn't saved, like a preview or hiding, code only runs with the whole level
        if (levelEditor.isCodeChange(ids)) levelEditor.restart(true, true)
        else levelData.rebuild(ids)
    },
    describe(elements) { //for history labels, one element with where it is, or how many of each type
        if (elements.length === 1) return levelElements.summary(elements[0])
        const counts = {}
        for (const el of elements) counts[el.type] = (counts[el.type] || 0) + 1
        return Object.keys(counts).map(type => `${counts[type]} ${levelElements.nameOf(type)}`).join(", ")
    },
    changed() {
        levelEditor.selection = levelEditor.selection.filter(id => levelData.find(levelEditor.data, id))
        if (levelEditor.vertex && !levelEditor.vertexElement()) levelEditor.vertex = null
        levelEditor.save()
        levelEditor.refreshRight()
        levelEditor.refreshFields()
        levelEditor.updateHistoryButtons()
        levelEditor.renderExplorer()
        levelEditor.countProblems()
        levelEditor.refreshSeedInspector()
    },
    undo() {
        levelEditor.rewind(levelEditor.history.index - 1)
    },
    redo() {
        levelEditor.rewind(levelEditor.history.index + 1)
    },
    rewind(index) { //go to any step in the history, undo and redo are one step
        const history = levelEditor.history
        if (index < 0 || index >= history.steps.length || index === history.index) return
        history.index = index
        const data = JSON.parse(history.steps[index].json)
        data.name = levelEditor.data.name //renaming isn't undone, the name is where the level is saved
        const isLevelCodeChanged = data.levelCode !== levelEditor.data.levelCode || JSON.stringify(data.typedCode) !== JSON.stringify(levelEditor.data.typedCode)
        const old = new Map(levelEditor.data.elements.map(el => [el.id, JSON.stringify(el)]))
        const ids = data.elements.filter(el => old.get(el.id) !== JSON.stringify(el)).map(el => el.id) //only rebuild what's different, so blocks that weren't changed stay where they were pushed
        for (const id of old.keys()) if (!levelData.find(data, id)) ids.push(id)
        const isTrainingChanged = data.isTraining !== levelEditor.data.isTraining
        const vertexEl = levelEditor.vertexElement()
        const picked = vertexEl && levelElements.points(vertexEl)[levelEditor.vertex.active]
        levelEditor.data = levelData.data = data
        levelData.indexElements(data)
        levelEditor.pickVertex(picked)
        levelEditor.applyLevelProps()
        if (isTrainingChanged) levelEditor.renderLeft()
        if (levelEditor.isFullTest) { //the level is the export JS right now
            levelEditor.changed()
            return levelEditor.stopFullTest()
        }
        const isCode = isLevelCodeChanged || levelEditor.isCodeChange(ids)
        if (!isCode) levelData.rebuild(ids)
        levelEditor.changed()
        levelEditor.refreshWholeCode()
        if (isCode) levelEditor.restart(true, true)
    },
    applyLevelProps() { //level properties show right away
        level.levelsCleared = levelData.testLevelsCleared(levelEditor.data)
        level.updateDifficulty()
        levelData.applySettings(levelEditor.data)
        levelEditor.refreshFields()
    },
    setData(data) { //switch to another level
        levelEditor.run("closeCode") //finish editing the outgoing level before saving it
        levelEditor.closeSeedInspector()
        levelEditor.flush()
        const isNew = !levelData.store.has(data.name)
        levelData.store.save(data)
        levelEditor.reset(data, isNew)
        levelEditor.renderLeft()
        levelEditor.restart(false)
    },
    save() { //soon, so dragging and typing don't write to localStorage every change
        clearTimeout(levelEditor.saveTimer)
        levelEditor.saveTimer = setTimeout(levelEditor.flush, 300)
    },
    flush() {
        if (levelEditor.saveTimer === null) return
        clearTimeout(levelEditor.saveTimer)
        levelEditor.saveTimer = null
        if (levelEditor.data) levelData.store.save(levelEditor.data)
        if (levelEditor.data && Date.now() - levelEditor.lastAutoVersion > levelEditor.autoVersionMs) {
            levelEditor.lastAutoVersion = Date.now()
            levelEditor.saveVersion("autosave", true)
        }
    },
    //*********************************************************************
    // versions, copies of a level saved across sessions in the history menu, a few made on their own, and backing up every local level to a file
    //*********************************************************************
    versionLimit: 12, //per level, the oldest automatic ones go first
    autoVersionMs: 10 * 60 * 1000, //an automatic version every 10 minutes of editing, and one each time a level opens
    lastAutoVersion: 0,
    versions(name = levelEditor.data.name) { //newest first, [{ time, label, isAuto, data }]
        const list = levelData.store.read(levelData.store.versionPrefix + name)
        return Array.isArray(list) ? list.filter(v => v && typeof v === "object" && Number.isFinite(v.time) && v.data && typeof v.data === "object" && !Array.isArray(v.data)) : []
    },
    versionText(data) { //code names only affect behavior when the level uses code
        const hasCode = Array.isArray(data.elements) && levelData.isShared(data)
        return JSON.stringify(data, function (key, value) {
            return (this === data && (key === "name" || key === "codeNameCounts")) || (!hasCode && key === "codeName") ? undefined : value
        })
    },
    changesOf(name) { //what's different about a local level since it was made, [] if nothing: since the blank level new makes, or since the version saved when it was made
        levelEditor.flush()
        const data = levelData.store.get(name)
        if (!data) return []
        if (levelData.store.isBlank(name)) return []
        const first = levelEditor.versions(name).find(v => v.isMade) //only a level made since versions began has one, an older level's first version is just when it was opened, so it's compared to blank and asks
        const fromBlank = levelEditor.diffLines(levelData.blank(name), data)
        if (!first) return fromBlank
        const fromFirst = levelEditor.diffLines(first.data, data)
        return fromFirst.length < fromBlank.length ? fromFirst : fromBlank //the closer one, a copy of a written level is far from blank
    },
    isUnchanged(name) { //a local level that's still the blank one new makes, or still just how it was when it was first opened
        return levelEditor.changesOf(name).length === 0
    },
    saveVersion(label, isAuto = false, isMade = false) { //true if it saved, nothing new to save is false, storage that's full drops automatic versions until it fits, it never makes the level's own save fail
        const data = levelEditor.data
        const list = levelEditor.versions(data.name)
        const text = levelEditor.versionText(data)
        if (list[0] && levelEditor.versionText(list[0].data) === text) { //the same as the newest, naming it keeps it
            if (isAuto || !list[0].isAuto) return false
            list[0].label = label
            list[0].isAuto = false
        } else {
            list.unshift({ time: Date.now(), label: String(label).slice(0, 60), isAuto, ...(isMade ? { isMade } : {}), data: JSON.parse(JSON.stringify({ ...data, name: "" })) }) //code names kept, restoring keeps them, isMade is how it was when it was made, see changesOf()
        }
        const dropOldest = () => { //the oldest automatic one, or the oldest of all
            const autos = list.map((v, i) => v.isAuto ? i : -1).filter(i => i > 0)
            list.splice(autos.length ? autos[autos.length - 1] : list.length - 1, 1)
        }
        while (list.length > levelEditor.versionLimit) dropOldest()
        while (list.length) {
            try {
                localStorage.setItem(levelData.store.versionPrefix + data.name, JSON.stringify(list))
                return true
            } catch (error) {
                if (list.length === 1) break
                dropOldest()
            }
        }
        return false
    },
    versionTime(time) { //3:42 pm today, or the date
        const date = new Date(time)
        const clock = date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }).toLowerCase()
        return date.toDateString() === new Date().toDateString() ? clock : `${date.toLocaleDateString([], { month: "short", day: "numeric" })} ${clock}`
    },
    versionList() { //for the history menu, newest first, clicking one restores it as an undo step
        const list = levelEditor.versions()
        const current = levelEditor.versionText(levelEditor.data)
        return list.map((v, i) => {
            const isNow = levelEditor.versionText(v.data) === current
            return `<button class="le-history-line${isNow ? " le-current" : ""}${v.isAuto ? " le-undone" : ""}" data-command="restoreVersion" data-arg="${i}" title="${isNow ? "the level is this version now" : "go back to this version, undo comes back"}">${levelEditor.escape(levelEditor.versionTime(v.time))} <span class="le-id">${levelEditor.escape(v.label)}</span></button>`
        }).join("") || `<div class="le-history-line le-undone">none yet</div>`
    },
    backupOf(text) { //the levels in a backup file, or null if it isn't one, nothing runs
        let parsed
        try {
            parsed = JSON.parse(text)
        } catch (error) {
            return null
        }
        if (!parsed || typeof parsed !== "object" || parsed.nGonLevelBackup !== 1 || !Array.isArray(parsed.levels)) return null
        const levels = []
        let skipped = 0
        for (const level of parsed.levels) {
            try {
                levels.push(levelData.normalize(levelData.copy(level)))
            } catch (error) {
                skipped++
            }
        }
        return { levels, skipped }
    },
    restoreBackup(backup, note = "") { //each level saved as a local level, ones already here the same are skipped, a name that's taken gets a number
        levelEditor.flush()
        let saved = 0, sessionOnly = 0, same = 0
        for (const data of backup.levels) {
            const old = levelData.store.get(data.name)
            const matches = old && levelEditor.versionText(old) === levelEditor.versionText(data)
            if (matches && !levelData.store.failedKeys.has(levelData.store.prefix + data.name)) {
                same++
                continue
            }
            if (!matches && !levelData.isNameFree(data.name)) data.name = levelData.freeName(data.name || "imported")
            levelData.store.save(data, false)
            if (levelData.store.failedKeys.has(levelData.store.prefix + data.name)) sessionOnly++
            else saved++
        }
        const parts = [`saved ${saved} restored level${saved === 1 ? "" : "s"}${note}`, sessionOnly && `${sessionOnly} available until this page closes, storage is full or blocked`, same && `${same} already here`, backup.skipped && `${backup.skipped} couldn't be read`].filter(Boolean)
        simulation.inGameConsole(`<em>//${parts.join(", ")}</em>`)
        levelEditor.run("closeCode")
        levelEditor.renderLeft()
    },

    //*********************************************************************
    // selection
    //*********************************************************************
    withGroups(ids) { //ids and everything grouped with them
        const groups = new Set(levelEditor.data.elements.filter(el => ids.includes(el.id) && el.group).map(el => el.group))
        return groups.size ? [...new Set(ids.concat(levelEditor.data.elements.filter(el => groups.has(el.group)).map(el => el.id)))] : ids
    },
    newGroupId(data) {
        return Math.max(0, ...data.elements.map(el => el.group || 0)) + 1
    },
    select(ids, isKeepingHistory = false) {
        levelEditor.nameError = ""
        if (!levelEditor.isAnalysisJump) levelEditor.isAnalysisShown = false //selecting something goes back to its props, clicking an analysis line keeps the analysis
        if (!isKeepingHistory) levelEditor.isHistoryOpen = false //and the history, restoring a version keeps it
        levelEditor.selection = ids
        if (levelEditor.vertex && !(ids.length === 1 && ids[0] === levelEditor.vertex.id)) levelEditor.vertex = null //selecting something else ends vertex editing
        if (levelEditor.picking && !(ids.length === 1 && ids[0] === levelEditor.picking.id)) levelEditor.picking = null
        levelEditor.renderRight()
    },
    selectedParts() { //what's selected that's in the level, not code, flip, align, and draw order skip code
        return levelEditor.selected().filter(el => !levelElements.isCode(el))
    },
    selected() {
        return levelEditor.selection.map(id => levelData.find(levelEditor.data, id)).filter(Boolean)
    },
    isSingleton(el) {
        return !!levelElements.types[el.type]?.isSingleton
    },
    isCopyable(el) { //code can't be copied, its variables would be declared twice
        return !levelEditor.isSingleton(el) && !levelElements.isCode(el)
    },
    isLocked(el) { //the explorer's lock, the mouse goes through it
        return levelEditor.lockedGroups.has(levelEditor.explorerGroup(el)) || levelEditor.lockedIds.has(el.id)
    },
    isHideable(el) { //not the spawn and exit, the level needs them, or code, code after it could need it
        const type = levelElements.types[el.type]
        return !!type && type.group !== "core" && !type.isCode
    },
    isHidden(el) { //the explorer's hide, not built while editing
        return levelEditor.isHideable(el) && (levelEditor.hiddenGroups.has(levelEditor.explorerGroup(el)) || levelEditor.hiddenIds.has(el.id))
    },
    runAnalysis() { //with what the editor measures while the level runs, and what the explorer hides
        return levelAnalysis.run(levelEditor.data, { isLive: true, hidden: levelEditor.data.elements.filter(levelEditor.isHidden) })
    },
    elementAt(point, isPicking = false) { //the smallest element under point, so things on top of big map pieces can be picked, isPicking only looks at what a ref prop can pick, so a path can be picked where it crosses a map, even with background colors locked
        let best = null
        let bestArea = Infinity
        for (const el of levelEditor.data.elements) {
            if (isPicking ? !levelEditor.canPick(el) || levelEditor.isHidden(el) : levelEditor.isLocked(el) || levelEditor.isHidden(el)) continue
            if (!levelElements.contains(el, point) && !levelData.runtimeContains(el.id, point)) continue
            const b = levelElements.bounds(el)
            const area = levelElements.types[el.type]?.pickArea?.(el) ?? b.width * b.height
            if (area <= bestArea) { //ties go to the later element, it's drawn on top
                best = el
                bestArea = area
            }
        }
        return best
    },
    rotateHandle(el) { //a round handle above the element, drag it to turn
        if (!levelElements.isRotatable(el)) return null
        const b = levelElements.bounds(el)
        return { x: b.x + b.width / 2, y: b.y - levelEditor.px(28) }
    },
    dragTurn(drag) { //degrees the rotate handle has turned, in 15° steps unless alt is held, shift ends it at a right angle
        const point = levelEditor.mouse()
        const angle = (Math.atan2(point.y - drag.pivot.y, point.x - drag.pivot.x) - Math.atan2(drag.from.y - drag.pivot.y, drag.from.x - drag.pivot.x)) * 180 / Math.PI
        const turn = ((angle % 360) + 540) % 360 - 180
        if (levelEditor.isShift) { //the closest right angle to where it'd end up, by its own angle, so something at 7° can still end flat
            const from = levelElements.turnOf(drag.original)
            return Number((Math.round((from + turn) / 90) * 90 - from).toFixed(3))
        }
        return levelEditor.isFree ? Number(turn.toFixed(1)) : Math.round(turn / 15) * 15
    },
    handleAt(el, point) {
        const reach = levelEditor.px(7)
        return levelElements.handles(el).find(h => Math.abs(h.x - point.x) < reach && Math.abs(h.y - point.y) < reach)
    },

    //*********************************************************************
    // coordinates
    //*********************************************************************
    px(pixels) { //screen pixels to map units
        return pixels / simulation.zoom
    },
    mouse() { //map position under the mouse right now, simulation.mouseInGame is from the start of the cycle
        return {
            x: (simulation.mouse.x - canvas.width2) / simulation.zoom + canvas.width2 - m.transX,
            y: (simulation.mouse.y - canvas.height2) / simulation.zoom + canvas.height2 - m.transY,
        }
    },
    snap(value) {
        const size = levelEditor.isFree ? 1 : levelEditor.grid
        return Math.round(value / size) * size
    },
    snapPoint(point) {
        return { x: levelEditor.snap(point.x), y: levelEditor.snap(point.y) }
    },
    viewBounds() { //the part of the level on screen, in map units
        const x = (0 - canvas.width2) / simulation.zoom + canvas.width2 - m.transX
        const y = (0 - canvas.height2) / simulation.zoom + canvas.height2 - m.transY
        return { x, y, width: canvas.width / simulation.zoom, height: canvas.height / simulation.zoom }
    },
    snapTargets(drag) { //the edges and middles a drag can snap to, worked out once a drag, snappable pieces on screen but what's dragged, so far off pieces don't add guides
        if (!drag.snapTargets) {
            const view = levelEditor.viewBounds()
            const skip = new Set(drag.kind === "move" ? drag.originals.map(el => el.id) : drag.id !== undefined ? [drag.id] : [])
            const targets = { x: [], y: [] }
            for (const el of levelEditor.data.elements) {
                if (skip.has(el.id) || !levelElements.isSnappable(el) || levelEditor.isHidden(el)) continue
                const b = levelElements.bounds(el)
                if (b.x > view.x + view.width || b.y > view.y + view.height || b.x + b.width < view.x || b.y + b.height < view.y) continue
                for (const x of [b.x, b.x + b.width / 2, b.x + b.width]) targets.x.push({ value: x, from: b.y, to: b.y + b.height })
                for (const y of [b.y, b.y + b.height / 2, b.y + b.height]) targets.y.push({ value: y, from: b.x, to: b.x + b.width })
            }
            drag.snapTargets = targets
        }
        return drag.snapTargets
    },
    nearestSnap(values, targets) { //how far to shift so one of values lands on the closest target, or null when none are in reach
        let best = null
        const reach = levelEditor.px(levelEditor.snapReach)
        for (const value of values) {
            for (const target of targets) {
                const offset = target.value - value
                if (Math.abs(offset) <= reach && (best === null || Math.abs(offset) < Math.abs(best))) best = offset
            }
        }
        return best
    },
    isSnapping(drag) { //drawing a map or block, the ruler, or dragging only snappable pieces, mobs and power ups stay on the grid
        if (!levelEditor.isSmartSnap || levelEditor.isFree || !drag) return false
        if (drag.kind === "draw" || drag.kind === "measure") return true
        const dragged = drag.kind === "move" ? drag.originals : [levelData.find(levelEditor.data, drag.id)]
        return dragged.every(el => el && levelElements.isSnappable(el))
    },
    smartPoint(point, drag) { //a point snapped to the nearest edge or middle in reach, each axis on its own, the grid if there's none
        const snapped = levelEditor.snapPoint(point)
        if (!levelEditor.isSnapping(drag)) return snapped
        const targets = levelEditor.snapTargets(drag)
        const dx = levelEditor.nearestSnap([point.x], targets.x)
        const dy = levelEditor.nearestSnap([point.y], targets.y)
        return { x: dx === null ? snapped.x : point.x + dx, y: dy === null ? snapped.y : point.y + dy }
    },
    smartMove(drag, point) { //how far a move drag moves, the grid, then shifted so the selection's edges or middle land on another's
        let dx = levelEditor.snap(point.x - drag.start.x)
        let dy = levelEditor.snap(point.y - drag.start.y)
        if (!levelEditor.isSnapping(drag)) return { dx, dy }
        const targets = levelEditor.snapTargets(drag)
        const b = levelElements.unionBounds(drag.originals)
        const rawX = point.x - drag.start.x
        const rawY = point.y - drag.start.y
        const sx = levelEditor.nearestSnap([b.x + rawX, b.x + b.width / 2 + rawX, b.x + b.width + rawX], targets.x)
        const sy = levelEditor.nearestSnap([b.y + rawY, b.y + b.height / 2 + rawY, b.y + b.height + rawY], targets.y)
        if (sx !== null) dx = rawX + sx
        if (sy !== null) dy = rawY + sy
        return { dx, dy }
    },
    snapGuides(drag, b) { //lines along the edges and middles of b that line up with another element's, from one to the other
        if (!levelEditor.isSnapping(drag)) return []
        const targets = levelEditor.snapTargets(drag)
        const lines = []
        const along = (values, list, axis, from, to) => {
            for (const value of new Set(values)) { //a point's edges and middle are the same line
                const hits = list.filter(target => Math.abs(target.value - value) < 0.01)
                if (hits.length) lines.push({ axis, value, from: Math.min(from, ...hits.map(t => t.from)), to: Math.max(to, ...hits.map(t => t.to)) })
            }
        }
        along([b.x, b.x + b.width / 2, b.x + b.width], targets.x, "x", b.y, b.y + b.height)
        along([b.y, b.y + b.height / 2, b.y + b.height], targets.y, "y", b.x, b.x + b.width)
        return lines
    },
    viewCenter() {
        return { x: m.pos.x + levelEditor.pan.x, y: m.pos.y + levelEditor.pan.y }
    },
    look() { //replaces m.look, static follows the player without leaning toward the mouse, so moving to a panel doesn't move the view
        if (levelEditor.isCamera) levelEditor.flyCamera()
        m.angle = Math.atan2(simulation.mouseInGame.y - m.pos.y, simulation.mouseInGame.x - m.pos.x)
        m.transSmoothX = canvas.width2 - m.pos.x - levelEditor.pan.x
        m.transSmoothY = canvas.height2 - m.pos.y - levelEditor.pan.y
        m.transX = m.transSmoothX
        m.transY = m.transSmoothY
    },
    drawNothing() { }, //m.draw while the camera flies, the player is hidden
    setCamera(isOn, isDrop = true) { //camera mode on or off, off drops the player in the middle of the view unless that's inside the map
        if (isOn === levelEditor.isCamera) return
        levelEditor.isCamera = isOn
        if (levelEditor.isActive) levelEditor.renderStatus() //the status bar's ghost lights up
        if (isOn) {
            levelEditor.cameraSaved = { draw: m.draw, mask: player.collisionFilter.mask }
            levelEditor.cameraAnchor = { x: player.position.x, y: player.position.y }
            levelEditor.cameraVelocity = { x: 0, y: 0 }
            if (m.isHolding) m.drop()
            levelEditor.flyCamera()
            return
        }
        const saved = levelEditor.cameraSaved
        if (m.draw === levelEditor.drawNothing) m.draw = saved.draw
        player.collisionFilter.mask = saved.mask
        levelEditor.cameraSaved = levelEditor.cameraAnchor = null
        if (!isDrop) return
        const to = levelEditor.viewCenter()
        if (Matter.Query.point(map, to).length) { //it would be stuck, the player stays and the view goes back to it
            levelEditor.pan = { x: 0, y: 0 }
            return simulation.inGameConsole(`<em>//the middle of the view is inside the map, the player stayed where it was</em>`)
        }
        levelEditor.teleport({ x: to.x, y: to.y + player.position.y - m.pos.y }) //m.pos isn't the body's center, so the view doesn't move
        levelEditor.pan = { x: 0, y: 0 }
    },
    flyCamera() { //each frame in camera mode, from look(): the player stays hidden where it was with no collisions or damage, WASD or the arrows move the view, shift is faster
        let anchor = levelEditor.cameraAnchor
        if (Vector.magnitude(Vector.sub(player.position, anchor)) > 100) { //a restart or respawn moved the player, the view stays where it is
            levelEditor.pan.x += anchor.x - player.position.x
            levelEditor.pan.y += anchor.y - player.position.y
            anchor = levelEditor.cameraAnchor = { x: player.position.x, y: player.position.y }
        }
        Matter.Body.setPosition(player, anchor)
        Matter.Body.setVelocity(player, { x: 0, y: 0 })
        if (m.draw !== levelEditor.drawNothing) { //a new skin or level start can set them again
            levelEditor.cameraSaved.draw = m.draw
            m.draw = levelEditor.drawNothing
        }
        if (player.collisionFilter.mask) {
            levelEditor.cameraSaved.mask = player.collisionFilter.mask
            player.collisionFilter.mask = 0
        }
        m.immuneCycle = m.cycle + 10
        input.fire = input.field = false //no guns or field from where it's hidden
        const speed = canvas.height / simulation.zoom * (levelEditor.isShift ? 0.03 : 0.012) / (levelEditor.isTimeStopped ? 1 : Math.min(1, levelEditor.timeScale)) //a screen in about a second and a half at any zoom, slow motion doesn't slow it, this runs once a frame, so 2× time doesn't speed it up
        const dx = (input.right ? 1 : 0) - (input.left ? 1 : 0)
        const dy = (input.down ? 1 : 0) - (input.up ? 1 : 0)
        const length = Math.hypot(dx, dy) || 1
        const v = levelEditor.cameraVelocity
        v.x += (dx / length * speed - v.x) * 0.2
        v.y += (dy / length * speed - v.y) * 0.2
        levelEditor.pan.x += v.x
        levelEditor.pan.y += v.y
    },
    camera() { //replaces simulation.camera, without zooming out when the mouse is near the edge
        simulation.edgeZoomOutSmooth = 1
        ctx.save()
        ctx.translate(canvas.width2, canvas.height2)
        ctx.scale(simulation.zoom, simulation.zoom)
        ctx.translate(-canvas.width2 + m.transX, -canvas.height2 + m.transY)
        simulation.mouseInGame.x = (simulation.mouse.x - canvas.width2) / simulation.zoom + canvas.width2 - m.transX
        simulation.mouseInGame.y = (simulation.mouse.y - canvas.height2) / simulation.zoom + canvas.height2 - m.transY
    },
    zoom(scale) { //keeps the spot under the mouse still
        const before = levelEditor.mouse()
        levelEditor.zoomScale = Math.min(30000, Math.max(200, scale))
        simulation.setZoom(levelEditor.zoomScale)
        levelEditor.pan.x = before.x - m.pos.x - (simulation.mouse.x - canvas.width2) / simulation.zoom
        levelEditor.pan.y = before.y - m.pos.y - (simulation.mouse.y - canvas.height2) / simulation.zoom
        levelEditor.look()
        levelEditor.updateZoomField()
    },
    openArea() { //the part of the screen the panels and status bar don't cover, in screen pixels
        const rect = id => document.getElementById(id)?.getBoundingClientRect?.()
        const isShown = !levelEditor.isPanelsHidden
        const left = isShown ? rect("level-editor-left")?.right || 0 : 0
        const right = isShown ? rect("level-editor-right")?.left || canvas.width : canvas.width
        const bottom = isShown ? rect("level-editor-status")?.top || canvas.height : canvas.height
        const gap = 10
        const x = left + gap
        return { x, y: gap, width: Math.max(100, right - gap - x), height: Math.max(100, bottom - 2 * gap) }
    },
    zoomTo(scale) { //keeps the middle of the view still, for the zoom field
        levelEditor.zoomScale = Math.min(30000, Math.max(200, scale))
        simulation.setZoom(levelEditor.zoomScale)
        levelEditor.look()
        levelEditor.updateZoomField()
    },
    updateZoomField() {
        const field = document.querySelector('#level-editor-status [aria-label="editor zoom"][data-setting="zoom"]')
        if (field && field !== document.activeElement) field.value = Math.round(levelEditor.zoomScale)
    },

    //*********************************************************************
    // mouse, left button selects and moves, right button or ctrl drag draws a map or block, middle button pans
    // the field is still on its key (space), so the right button isn't needed for it
    //*********************************************************************
    mouseDown(event) {
        if (!levelEditor.isActive || simulation.paused || levelEditor.isFullTest) return //JS test plays like a run, the mouse fires
        if (event.button === 1) {
            event.preventDefault()
            levelEditor.drag = { kind: "pan", button: 1, moved: 0, point: levelEditor.mouse() }
            return
        }
        if (event.button === 3 || event.button === 4) { //mouse 4 and 5, the back and forward buttons, teleport the player to the mouse
            event.preventDefault()
            levelEditor.teleport(levelEditor.mouse())
            return
        }
        if (event.button !== 0 && event.button !== 2) return
        event.stopPropagation() //don't fire or use the field
        if (event.detail > 1) event.preventDefault() //a double click doesn't select the panels' text
        if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur() //finishes typing in the inspector
        const point = levelEditor.mouse()
        if (levelEditor.pathDraw) return levelEditor.pathClick(point, event.button)
        if (levelEditor.picking?.isSpot) { //placing boss spots, a left click adds one, a right click stops
            if (event.button === 0) return levelEditor.placeBossSpot(point)
            levelEditor.picking = null
            return levelEditor.renderRight()
        }
        if (levelEditor.picking) return levelEditor.pick(levelEditor.elementAt(point, !levelEditor.picking.isLink))
        const isDraw = event.button === 2 || event.ctrlKey //the right button or ctrl drag draws, for a trackpad, a click without dragging selects
        const drag = { button: event.button, isDraw, start: point, screen: { x: simulation.mouse.x, y: simulation.mouse.y }, before: JSON.stringify(levelEditor.data) }
        if (levelEditor.isMeasuring && !isDraw) { //the ruler button, this drag is a ruler from here to where it's let go, with how far the player can jump from here
            levelEditor.isMeasuring = false
            levelEditor.drag = { ...drag, kind: "measure" }
            const start = levelEditor.smartPoint(point, levelEditor.drag)
            levelEditor.measure = { start, end: start }
            levelEditor.renderStatus()
            return
        }
        const vertexHit = levelEditor.vertexAt(point)
        if (vertexHit && isDraw && !vertexHit.isNew && !vertexHit.side) { //right click a vertex removes it
            levelEditor.vertex.active = vertexHit.index
            return levelEditor.run("delete")
        }
        if (vertexHit && !isDraw && vertexHit.side) { //a curved vertex's handle, dragging either end bends both sides, the right button draws over handles and edge dots
            levelEditor.drag = { ...drag, kind: "curveHandle", id: levelEditor.vertexElement().id, index: vertexHit.index, side: vertexHit.side }
            return
        }
        if (vertexHit && !isDraw && !vertexHit.isNew && event.detail === 2 && levelElements.types[levelEditor.vertexElement().type]?.hasCurves) return levelEditor.toggleCurve(vertexHit.index) //double click a path's vertex
        if (vertexHit && !isDraw) { //drag a vertex, or a dot in the middle of an edge to add one there
            const el = levelEditor.vertexElement()
            const points = levelElements.points(el)
            if (vertexHit.isNew) points.splice(vertexHit.index, 0, vertexHit.point)
            levelEditor.vertex.active = vertexHit.isNew ? -1 : vertexHit.index
            levelEditor.drag = { ...drag, kind: "vertex", id: el.id, index: vertexHit.index, isNew: vertexHit.isNew, points }
            return
        }
        const selected = levelEditor.selected()
        const turnHandle = !isDraw && !levelEditor.vertex && selected.length === 1 && levelEditor.rotateHandle(selected[0])
        if (turnHandle && Math.hypot(point.x - turnHandle.x, point.y - turnHandle.y) < levelEditor.px(8)) { //the round handle above a rotatable element
            levelEditor.drag = { ...drag, kind: "handle", id: selected[0].id, handle: "rotate", original: levelData.copy(selected[0]), pivot: levelElements.pivot(selected[0]), from: turnHandle }
            return
        }
        const handle = !isDraw && !levelEditor.vertex && selected.length === 1 && levelEditor.handleAt(selected[0], point)
        if (handle) {
            levelEditor.drag = { ...drag, kind: "handle", id: selected[0].id, handle: handle.id, original: levelData.copy(selected[0]) }
            return
        }
        const hit = levelEditor.elementAt(point)
        const isOnSelection = hit && levelEditor.selection.includes(hit.id)
        const grab = !isDraw && hit && levelElements.types[hit.type]?.grabHandle?.(hit, point)
        if (grab) { //part of an element that drags on its own, like a boss's other spot
            if (!isOnSelection || levelEditor.selection.length > 1) levelEditor.select([hit.id])
            levelEditor.drag = { ...drag, kind: "handle", id: hit.id, handle: grab, original: levelData.copy(hit) }
            return
        }
        const isAdding = event.shiftKey || event.metaKey //shift or ⌘ click adds to the selection or takes away, ctrl draws
        if (isDraw) { //drawing, even over other elements, a click without dragging selects instead
            levelEditor.drag = { ...drag, kind: "draw", hitId: hit ? hit.id : null }
        } else if (hit) {
            const group = levelEditor.withGroups([hit.id]) //grouped pieces select together
            if (isAdding) {
                levelEditor.select(isOnSelection ? levelEditor.selection.filter(id => !group.includes(id)) : [...new Set(levelEditor.selection.concat(group))])
                if (isOnSelection) return
            } else if (!isOnSelection) {
                levelEditor.select(group)
            }
            levelEditor.drag = { ...drag, kind: "move", originals: levelEditor.withPins(levelEditor.selected()).map(el => levelData.copy(el)) }
        } else {
            if (!isAdding) levelEditor.select([])
            levelEditor.drag = { ...drag, kind: "box", isAdding }
        }
    },
    mouseMove(event) {
        levelEditor.isFree = event.altKey
        const drag = levelEditor.drag
        if (drag && drag.kind === "pan") {
            levelEditor.pan.x -= event.movementX / simulation.zoom
            levelEditor.pan.y -= event.movementY / simulation.zoom
            drag.moved += Math.abs(event.movementX) + Math.abs(event.movementY)
        }
    },
    mouseUp(event) {
        if ((event.button === 3 || event.button === 4) && levelEditor.isActive) event.preventDefault() //mouse 4 and 5 teleport, they don't go back or forward a page
        const drag = levelEditor.drag
        if (!drag || (event.button !== drag.button && !(drag.isDraw && (event.button === 0 || event.button === 2)))) return //a ctrl click can come down as one button and up as the other
        levelEditor.drag = null
        if (drag.kind === "pan") {
            if (drag.moved < 4) levelEditor.middleClick(drag.point)
            return
        }
        if (drag.kind === "measure") return //the ruler stays until the ruler button or esc clears it
        const isClick = Math.hypot(simulation.mouse.x - drag.screen.x, simulation.mouse.y - drag.screen.y) < 4
        if (drag.kind === "vertex") {
            if (isClick) return //a click picks the vertex for delete, an edge dot adds a vertex only when dragged
            const { points, error } = levelEditor.vertexPreview(drag)
            if (error) {
                simulation.inGameConsole(`<em>//shape ${error}</em>`)
                return
            }
            const el = levelData.find(levelEditor.data, drag.id)
            levelEditor.edit(`${drag.isNew ? "add" : "move"} vertex ${drag.index} ${levelEditor.describe([el])}`, () => {
                levelElements.setPoints(el, points)
                if (drag.isNew && el.handles) el.handles.splice(drag.index, 0, null) //a new vertex is a corner
                return [el.id]
            })
            levelEditor.vertex.active = drag.index
            return
        }
        if (drag.kind === "curveHandle") {
            if (isClick) return
            const el = levelData.find(levelEditor.data, drag.id)
            levelEditor.edit(`bend vertex ${drag.index} ${levelEditor.describe([el])}`, () => {
                el.handles[drag.index] = levelEditor.curveHandle(drag)
                return [el.id]
            })
            return
        }
        if (drag.kind === "pathHandle") { //letting go after a click while drawing a path, dragged far enough the point is curved
            if (!isClick) levelEditor.pathDraw.handles[drag.index] = levelEditor.pathHandle(drag)
            return
        }
        if (drag.kind === "draw") {
            if (isClick) {
                levelEditor.select(drag.hitId ? levelEditor.withGroups([drag.hitId]) : []) //grouped pieces select together, like a left click
                return
            }
            const el = levelElements.create(levelEditor.drawType, levelEditor.dragRect(drag))
            levelEditor.edit(`draw ${levelEditor.describe([el])}`, data => [levelData.add(data, el).id]) //draw map(x, y, width, height), like spawn.mapRect
            levelEditor.select([el.id])
            return
        }
        if (isClick) {
            if (drag.kind === "box" && !drag.isAdding) levelEditor.select([])
            return
        }
        if (drag.kind === "box") {
            const box = levelEditor.dragRect(drag, false)
            const inside = levelEditor.data.elements.filter(el => !levelEditor.isLocked(el) && !levelEditor.isHidden(el) && !levelElements.isCode(el)).filter(el => {
                const b = levelElements.bounds(el)
                return b.x >= box.x && b.y >= box.y && b.x + b.width <= box.x + box.width && b.y + b.height <= box.y + box.height
            }).map(el => el.id)
            levelEditor.select(levelEditor.withGroups(drag.isAdding ? [...new Set(levelEditor.selection.concat(inside))] : inside))
        } else { //move or handle, the data didn't change during the drag, only the preview did
            const changed = levelEditor.dragPreview(drag)
            for (const el of changed) { //keys the preview dropped go too, a shape turned back to square loses its vertices and turned
                const stored = levelData.find(levelEditor.data, el.id)
                for (const key of Object.keys(stored)) if (!(key in el)) delete stored[key]
                Object.assign(stored, el)
                if (drag.kind === "move") levelElements.types[el.type].attach?.(stored, levelEditor.data) //a joint with no block dropped on one
            }
            const f = levelEditor.formatValue
            const by = changed.length > 1 ? ` by ${f(changed[0].x - drag.originals[0].x)}, ${f(changed[0].y - drag.originals[0].y)}` : "" //one element shows where it ended up, more show how far they moved
            const verb = drag.kind === "move" ? "move" : ["rotate", "aim"].includes(drag.handle) ? drag.handle : drag.handle.startsWith("spot") ? `move spot ${Number(drag.handle.slice(4)) + 2} of` : "resize" //a boss's other spots are handles too
            const turn = drag.handle === "rotate" ? ` ${levelEditor.dragTurn(drag)}°` : drag.handle === "aim" ? ` ${changed[0].angle}°` : ""
            levelEditor.commit(`${verb} ${levelEditor.describe(changed)}${by}${turn}`, drag.before, changed.map(el => el.id))
        }
    },
    wheel(event) {
        if (!levelEditor.isActive || simulation.paused || levelEditor.isFullTest) return
        event.preventDefault()
        levelEditor.zoom(simulation.zoomScale * (event.deltaY > 0 ? 1.05 : 1 / 1.05))
    },
    dragRect(drag, isSnapped = true) { //rect between where the drag started and the mouse
        const a = isSnapped ? levelEditor.smartPoint(drag.start, drag) : drag.start
        const b = isSnapped ? levelEditor.smartPoint(levelEditor.mouse(), drag) : levelEditor.mouse()
        const min = isSnapped && !levelEditor.isFree ? levelEditor.grid : 1
        const x = Math.min(a.x, b.x)
        const y = Math.min(a.y, b.y)
        return { x, y, width: Math.max(min, Math.abs(b.x - a.x)), height: Math.max(min, Math.abs(b.y - a.y)) }
    },
    dragPreview(drag) { //copies of the dragged elements where they'd end up
        const point = levelEditor.mouse()
        if (drag.kind === "handle" && drag.handle === "rotate") {
            const el = levelData.copy(drag.original)
            levelElements.rotate(el, levelEditor.dragTurn(drag), drag.pivot)
            if (levelEditor.isShift) levelElements.straighten(el) //a laser's ends end up exactly level or upright
            return [el]
        }
        if (drag.kind === "handle" && drag.handle === "aim") { //a gravity zone's arrow, the same steps as the rotate handle, shift for right angles
            const el = levelData.copy(drag.original)
            levelElements.types[el.type].aim(el, point, levelEditor.isShift ? 90 : levelEditor.isFree ? 0.1 : 15)
            return [el]
        }
        if (drag.kind === "handle") {
            const el = levelData.copy(drag.original)
            levelElements.dragHandle(el, drag.handle, levelEditor.smartPoint(point, drag), levelEditor.isFree ? 1 : levelEditor.grid)
            return [el]
        }
        const { dx, dy } = levelEditor.smartMove(drag, point)
        return drag.originals.map(original => {
            const el = levelData.copy(original)
            levelElements.move(el, dx, dy, drag.originals.length > 1) //moving one portal end leaves the other, moving several moves them whole
            return el
        })
    },

    vertexPreview(drag) { //the shape's world points with the dragged vertex at the mouse, and why it can't be made
        const points = drag.points.map(p => ({ x: p.x, y: p.y }))
        points[drag.index] = levelEditor.smartPoint(levelEditor.mouse(), drag)
        return { points, error: levelElements.checkPoints(points, levelData.find(levelEditor.data, drag.id)) }
    },
    vertexDragCopy(drag) { //a copy of the shape as it would be after a vertex or curve handle drag, to outline with its curves
        const el = levelData.copy(levelData.find(levelEditor.data, drag.id))
        if (drag.kind === "curveHandle") {
            el.handles[drag.index] = levelEditor.curveHandle(drag)
        } else {
            levelElements.setPoints(el, levelEditor.vertexPreview(drag).points)
            if (drag.isNew && el.handles) el.handles.splice(drag.index, 0, null)
        }
        return el
    },
    curveHandle(drag) { //the handle the mouse is on, it points from the vertex to the mouse, the other end mirrors
        const el = levelData.find(levelEditor.data, drag.id)
        const p = levelElements.points(el)[drag.index]
        const mouse = levelEditor.mouse()
        const round = n => Math.round(n * 1000) / 1000
        return [round((mouse.x - p.x) * drag.side), round((mouse.y - p.y) * drag.side)]
    },
    toggleCurve(index) { //a corner becomes a smooth curve through the vertex, a curve becomes a corner
        const el = levelEditor.vertexElement()
        const isCurved = !!(el.handles || [])[index]
        levelEditor.edit(`${isCurved ? "corner" : "curve"} vertex ${index} ${levelEditor.describe([el])}`, () => {
            el.handles = el.handles || []
            el.handles[index] = isCurved ? null : levelElements.autoHandle(el, index)
            for (let i = 0; i < el.vertices.length; i++) el.handles[i] = el.handles[i] || null //no holes in the saved list
            return [el.id]
        })
        levelEditor.vertex.active = index
    },

    //*********************************************************************
    // picking, click an element for a ref prop like a constraint's block, or to link it to a button
    //*********************************************************************
    canPick(el) {
        const picking = levelEditor.picking
        const owner = picking && levelData.find(levelEditor.data, picking.id)
        if (!el || !owner) return false
        return picking.isLink ? levelElements.isRefTo(el, "link", owner) && (!levelElements.isLinkFull(el) || levelElements.isLinkedTo(el, owner)) : levelElements.isRefTo(owner, picking.key, el)
    },
    linkTo(el, source) { //link el to a trigger, already linked to another one it's linked to both and on while either is (orLink), two is the most
        if (levelElements.isLinkedTo(el, source)) return
        if (levelElements.isLinkFull(el)) return simulation.inGameConsole(`<em>//${levelEditor.escape(levelEditor.describe([el]))} already has 2 links, unlink one first</em>`)
        const isOr = el.link && !el.orLink && levelElements.types[el.type]?.props.some(prop => prop.key === "orLink")
        levelEditor.edit(`${isOr ? "or link" : "link"} ${levelEditor.describe([el])} to ${levelEditor.describe([source])}`, () => {
            el[isOr ? "orLink" : "link"] = source.id
            return [el.id]
        })
    },
    placeBossSpot(point) { //click on the canvas in place() mode, snaps to grid (alt frees) and stays in place mode for more spots
        const el = levelEditor.picking && levelData.find(levelEditor.data, levelEditor.picking.id)
        if (!el || !Array.isArray(el.spots)) {
            levelEditor.picking = null
            return levelEditor.renderRight()
        }
        const p = levelEditor.snapPoint(point)
        levelEditor.edit(`${levelEditor.describe([el])} add spot ${levelEditor.formatValue(p.x)}, ${levelEditor.formatValue(p.y)}`, () => {
            el.spots.push([p.x, p.y])
            return [el.id]
        })
        levelEditor.renderRight()
    },
    pick(el) {
        const picking = levelEditor.picking
        const isPickable = levelEditor.canPick(el)
        levelEditor.picking = null
        const owner = levelData.find(levelEditor.data, picking.id)
        if (isPickable) {
            if (picking.isLink) {
                levelEditor.linkTo(el, owner)
            } else {
                const prop = levelEditor.findProp(picking.key, owner)
                levelEditor.edit(`${levelEditor.describe([owner])}.${picking.key} = ${el.id}`, () => {
                    if (picking.isNew && picking.key === "body" && !picking.isPlaced) { //pinned where it was clicked
                        Object.assign(owner, levelEditor.snapPoint(levelEditor.mouse()))
                        levelElements.types[owner.type].attach(owner, levelEditor.data, el)
                    } else if (prop?.write) prop.write(owner, el.id)
                    else owner[picking.key] = el.id
                    return [owner.id]
                })
                if (picking.isNew) levelEditor.pickJointEnd(owner)
            }
        } else if (picking.isLink && el && owner && el !== owner && levelElements.isRefTo(el, "link", owner)) { //full, says why
            levelEditor.linkTo(el, owner)
        }
        levelEditor.renderRight()
    },

    //*********************************************************************
    // drawing a path, the add menu's path button, a point each click
    //*********************************************************************
    pathClick(point, button) {
        const points = levelEditor.pathDraw.points
        if (button === 2) return levelEditor.finishPath(false)
        const snapped = levelEditor.snapPoint(point)
        const reach = levelEditor.px(10)
        const isNear = p => p && Math.hypot(p.x - point.x, p.y - point.y) < reach
        if (points.length > 2 && isNear(points[0])) return levelEditor.finishPath(true)
        if (points.length > 1 && isNear(points[points.length - 1])) return levelEditor.finishPath(false)
        points.push(snapped)
        levelEditor.pathDraw.handles.push(null)
        levelEditor.drag = { kind: "pathHandle", button, index: points.length - 1, screen: { x: simulation.mouse.x, y: simulation.mouse.y } } //dragging before letting go curves it
    },
    pathHandle(drag) { //while drawing, the point's handle points from it to the mouse, unsnapped
        const p = levelEditor.pathDraw.points[drag.index]
        const mouse = levelEditor.mouse()
        const round = n => Math.round(n * 1000) / 1000
        return [round(mouse.x - p.x), round(mouse.y - p.y)]
    },
    drawingPath() { //the path being drawn so far as a path, with the line to the mouse, and the handle being dragged
        const draw = levelEditor.pathDraw
        const drag = levelEditor.drag
        const isDragging = drag && drag.kind === "pathHandle" && Math.hypot(simulation.mouse.x - drag.screen.x, simulation.mouse.y - drag.screen.y) >= 4
        const points = isDragging ? draw.points : draw.points.concat(levelEditor.snapPoint(levelEditor.mouse()))
        const handles = draw.handles.map((h, i) => isDragging && i === drag.index ? levelEditor.pathHandle(drag) : h)
        return { type: "path", x: 0, y: 0, vertices: points.map(p => [p.x, p.y]), handles, isClosed: false }
    },
    finishPath(isClosed) {
        const draw = levelEditor.pathDraw || { points: [], handles: [] }
        const { points, handles } = draw
        levelEditor.pathDraw = null
        levelEditor.renderLeft()
        if (draw.forId) levelEditor.renderRight()
        if (points.length < (isClosed ? 3 : 2)) return
        const type = levelElements.types.path
        const owner = draw.forId && levelData.find(levelEditor.data, draw.forId)
        const prop = owner && levelEditor.findProp(draw.forKey, owner)
        const el = levelElements.create("path", { isClosed: isClosed, handles: handles.some(Boolean) ? handles : [], ...type.styles[isClosed ? "closed" : "open"], ...prop?.pathStyle }) //a ref prop's pathStyle, like a train's thin black track
        levelElements.setPoints(el, points)
        if (owner && levelElements.isRefTo(owner, draw.forKey, el)) { //drawn for a ref prop, like a buzzsaw's path, it's linked in the same undo step
            levelEditor.edit(`draw ${levelEditor.describe([el])} for ${levelEditor.describe([owner])}`, data => {
                levelData.add(data, el)
                if (prop?.write) prop.write(owner, el.id)
                else owner[draw.forKey] = el.id
                return [el.id, owner.id]
            })
            return levelEditor.select([owner.id])
        }
        levelEditor.edit(`draw ${levelEditor.describe([el])}`, data => [levelData.add(data, el).id])
        levelEditor.select([el.id])
    },
    drawPathPreview() { //the points so far and a line to the mouse, the first point is bigger, clicking it closes the path, curved points show their handle
        const path = levelEditor.drawingPath()
        const points = levelEditor.pathDraw.points
        levelEditor.outline(path, levelEditor.colors.select, 2, [6, 4])
        ctx.lineWidth = levelEditor.px(2)
        ctx.strokeStyle = levelEditor.colors.select
        path.handles.forEach((h, i) => { if (h) levelEditor.drawCurveHandle(points[i], h) })
        points.forEach((p, i) => {
            ctx.beginPath()
            ctx.arc(p.x, p.y, levelEditor.px(i === 0 ? 7 : 4), 0, 2 * Math.PI)
            ctx.fillStyle = i === 0 ? "rgba(0,170,255,0.3)" : "#fff"
            ctx.fill()
            ctx.stroke()
        })
    },

    //*********************************************************************
    // vertex editing, the vertices button or V, for the selected map or block
    // a dot on each vertex to drag, and a smaller dot in the middle of each edge that adds a vertex when dragged
    //*********************************************************************
    vertexElement() {
        const vertex = levelEditor.vertex
        const el = vertex && levelData.find(levelEditor.data, vertex.id)
        return el && levelElements.isVertexEditable(el) ? el : null
    },
    vertexAt(point) { //{ index, isNew, point } for the vertex or edge dot under point
        const el = levelEditor.vertexElement()
        if (!el) return null
        const reach = levelEditor.px(8)
        const points = levelElements.points(el)
        const near = p => Math.abs(p.x - point.x) < reach && Math.abs(p.y - point.y) < reach
        const index = points.findIndex(near)
        if (index !== -1) return { index, isNew: false }
        for (const [i, h] of (el.handles || []).entries()) { //a curved vertex's handle ends
            if (!h) continue
            for (const side of [1, -1]) if (near({ x: points[i].x + side * h[0], y: points[i].y + side * h[1] })) return { index: i, side }
        }
        const segments = levelElements.pathSegments(el)
        for (let i = 0; i < segments.length; i++) {
            const middle = levelElements.cubicAt(segments[i], 0.5) //on the curve, the middle of a straight edge
            if (near(middle)) return { index: i + 1, isNew: true, point: middle }
        }
        return null
    },
    setVertices(points, label) { //for the selected shape, from the sides buttons or typed vertices, label(summary) is its history label
        const el = levelEditor.vertexElement()
        if (!el) return
        const picked = levelElements.points(el)[levelEditor.vertex.active]
        const error = levelElements.checkPoints(points, el)
        levelEditor.vertex.error = error
        levelEditor.vertex.text = levelElements.pathText(el, "\n")
        if (error) return levelEditor.renderRight()
        if (!levelEditor.edit(label(levelEditor.describe([el])), () => {
            if (el.handles && points.length !== levelElements.points(el).length) el.handles = [] //typed a different number of vertices, they're corners again
            levelElements.setPoints(el, points)
            return [el.id]
        })) levelEditor.renderRight()
        levelEditor.pickVertex(picked)
    },
    pickVertex(point) { //highlights the vertex at point, or none, its index changes when others are added or removed
        const el = levelEditor.vertexElement()
        if (el) levelEditor.vertex.active = point ? levelElements.points(el).findIndex(p => Math.hypot(p.x - point.x, p.y - point.y) < 0.01) : -1 //saved vertices are rounded
    },
    drawCurveHandle(p, h) { //a line through a curved vertex with a small square at each end
        const size = levelEditor.px(3.5)
        ctx.beginPath()
        ctx.moveTo(p.x - h[0], p.y - h[1])
        ctx.lineTo(p.x + h[0], p.y + h[1])
        ctx.stroke()
        ctx.beginPath()
        for (const side of [1, -1]) ctx.rect(p.x + side * h[0] - size, p.y + side * h[1] - size, 2 * size, 2 * size)
        ctx.fillStyle = "#fff"
        ctx.fill()
        ctx.stroke()
    },
    drawVertices(el) {
        const points = levelElements.points(el)
        const size = levelEditor.px(5)
        ctx.lineWidth = levelEditor.px(1.5)
        ctx.strokeStyle = levelEditor.colors.select
        for (const [i, h] of (el.handles || []).entries()) if (h && points[i]) levelEditor.drawCurveHandle(points[i], h)
        ctx.beginPath()
        for (const s of levelElements.pathSegments(el)) { //edge dots, on the curve for curved ones
            const { x, y } = levelElements.cubicAt(s, 0.5)
            ctx.moveTo(x + size * 0.6, y)
            ctx.arc(x, y, size * 0.6, 0, 2 * Math.PI)
        }
        ctx.fillStyle = "rgba(255,255,255,0.6)"
        ctx.fill()
        ctx.stroke()
        points.forEach((p, i) => {
            ctx.beginPath()
            ctx.arc(p.x, p.y, size, 0, 2 * Math.PI)
            ctx.fillStyle = i === levelEditor.vertex.active ? levelEditor.colors.select : "#fff"
            ctx.fill()
            ctx.stroke()
        })
    },

    //*********************************************************************
    // commands, run by buttons with data-command and data-arg, and by keys
    // keys are written like "mod+shift+z", mod is ctrl or ⌘
    //*********************************************************************
    commands: {
        //history
        undo: { label: "undo", keys: ["mod+z"], run: () => levelEditor.undo() },
        redo: { label: "redo", keys: ["mod+shift+z", "mod+y"], run: () => levelEditor.redo() },
        rewind: { label: "rewind to here", run: index => levelEditor.rewind(Number(index)) },
        history: { //the list of every change in the inspector, click one to go back to it
            label: "history, click a step to go back to it", run(isOpen) {
                levelEditor.isHistoryOpen = isOpen === undefined || isOpen === "" ? !levelEditor.isHistoryOpen : !!isOpen
                if (levelEditor.isHistoryOpen) levelEditor.isAnalysisShown = false //it takes the inspector's place, like the analysis
                levelEditor.renderRight()
            },
        },
        //view, tools, and testing
        drawType: {
            label: "switch between map and block, for the shapes and right mouse or ctrl drag drawing", keys: ["c"], run(type) { //no type switches to the other one
                levelEditor.drawType = type || (levelEditor.drawType === "map" ? "block" : "map")
                for (const button of document.querySelectorAll('#level-editor-left .le-shape[data-command="preset"]')) { //the shapes redraw as solid maps or outlined blocks
                    button.innerHTML = levelEditor.shapeIcon(button.dataset.arg)
                    button.title = levelEditor.shapeTip(button.dataset.arg)
                }
            },
        },
        ruler: {
            label: "ruler, drag from where the player stands, it shows how far a jump reaches, click again or esc clears it", run() { //turns on for the next left drag, or clears an active ruler
                if (levelEditor.isMeasuring || levelEditor.measure) {
                    levelEditor.isMeasuring = false
                    levelEditor.measure = null
                } else {
                    levelEditor.isMeasuring = true
                }
                levelEditor.renderStatus()
            },
        },
        smartSnap: {
            label: "snap maps, blocks, and platforms to each other's edges and middles, hold alt to place freely", run() {
                levelEditor.isSmartSnap = !levelEditor.isSmartSnap
                levelEditor.remember("levelEditorSmartSnap", levelEditor.isSmartSnap)
                levelEditor.renderStatus()
            },
        },
        grid: {
            label: "grid lines", run() {
                levelEditor.isGridShown = !levelEditor.isGridShown
                levelEditor.remember("levelEditorGridShown", levelEditor.isGridShown)
                levelEditor.renderStatus()
            },
        },
        panels: { //hide the panels to see the level like a player does
            label: "hide or show the editor panels", keys: ["tab"], run() {
                levelEditor.isPanelsHidden = !levelEditor.isPanelsHidden
                if (levelEditor.isPanelsHidden) levelEditor.closeSeedInspector()
                levelEditor.updatePanels()
            },
        },
        invincible: { //the simulation menu's invincible button, on to start, remembered
            label: "invincible", run() {
                levelEditor.isInvincible = !levelEditor.isInvincible
                if (levelEditor.isFullTest && levelEditor.clearRun && levelEditor.isInvincible) levelEditor.clearRun.usedInvincibility = true
                levelEditor.remember("levelEditorInvincible", levelEditor.isInvincible)
                levelEditor.updatePanels()
                levelEditor.renderLeft()
            },
        },
        testSpawning: { //the simulation menu's mobs button, mobs and power ups, a quick test running starts again with or without them
            label: "mobs", run() {
                levelEditor.isTestSpawning = !levelEditor.isTestSpawning
                levelEditor.remember("levelEditorMobs", levelEditor.isTestSpawning)
                if (levelEditor.isTesting) levelEditor.restart()
                levelEditor.renderLeft()
            },
        },
        testGuns: {
            label: "guns", run() {
                levelEditor.isTestGuns = !levelEditor.isTestGuns
                levelEditor.remember("levelEditorGuns", levelEditor.isTestGuns)
                if (levelEditor.isFullTest) levelEditor.restart()
                levelEditor.renderLeft()
            },
        },
        testAutopilot: {
            label: "let autopilot play this export and choose power ups", run() {
                if (!levelEditor.isFullTest) return
                const isOn = !autopilot.isRequested() //on, or still downloading, see js/autopilot-loader.js
                levelEditor.savedAutopilot ??= { isOn: autopilot.isRequested(), isAutoChoose: tech.isAutopilotChoose }
                tech.isAutopilotChoose = isOn || levelEditor.savedAutopilot.isAutoChoose
                autopilot.set(isOn)
                levelEditor.renderLeft()
            },
        },
        ghost: { //camera mode, the status bar's ghost and the simulation menu's ghost button
            label: "ghost: the player hides, WASD or the arrows fly the view anywhere through walls, shift is faster, again drops the player in the middle of the view", keys: ["g"], run() {
                if (levelEditor.isFullTest) return //a run has a player
                levelEditor.setCamera(!levelEditor.isCamera)
                if (levelEditor.isCamera) simulation.inGameConsole(`<em>//ghost: WASD or the arrows fly, shift is faster, G drops the player in the middle</em>`)
                levelEditor.renderLeft()
            },
        },
        setLoadout: { //experiment's start in the editor, see build.startExperiment(), the level starts with this field, guns, and tech
            label: "set the field, guns, and tech you have as this level's loadout, opening the level and test start with it, with nothing it's cleared", run() {
                if (!m.alive || build.isExperimentSelection) return
                const loadout = levelEditor.loadoutOf()
                const isSame = JSON.stringify(loadout) === JSON.stringify(levelEditor.data.loadout)
                if (levelEditor.isFullTest && levelEditor.savedLoadout) levelEditor.savedLoadout = levelEditor.savedSetup() //after the test the editor keeps what was set
                levelEditor.isKeepingTest = true //the loadout isn't the level's elements, so the test keeps going
                try {
                    if (!isSame) levelEditor.edit(loadout ? "set loadout" : "clear loadout", data => { data.loadout = loadout })
                } finally {
                    levelEditor.isKeepingTest = false
                }
                simulation.inGameConsole(`<em>//${loadout ? `loadout set: ${levelEditor.escape(levelData.loadoutText(loadout))}` : "loadout cleared, the level starts with nothing"}</em>`)
                levelEditor.renderLeft()
            },
        },
        experiment: { //the simulation menu's experiment button, the same as Y in testing mode
            label: "experiment: pick guns, fields, and tech", run() {
                if (!m.alive || simulation.paused || build.isExperimentSelection) return
                if (levelEditor.clearRun) levelEditor.clearRun.usedTesting = true //a clear check with picked tech is assisted
                if (simulation.testing) {
                    simulation.testing = false
                    simulation.loop = simulation.normalLoop
                    if (simulation.isConstructionMode) document.getElementById("construct").style.display = "none"
                    simulation.inGameConsole("", 0)
                }
                simulation.paused = true
                build.isExperimentSelection = true
                build.populateGrid()
                document.getElementById("experiment-grid").style.display = "grid"
                Object.assign(document.body.style, { overflowY: "scroll", overflowX: "hidden", cursor: "auto" })
                mouseMove.unlock()
            },
        },
        levelZoom: { //the status bar's magnifying glass
            label: "the level's own zoom, what it uses in a run", run: () => levelEditor.zoomTo(levelEditor.data.zoom),
        },
        fit: { //the selection, or with nothing selected the whole level, fills the view
            label: "fit the selection in the view, or the whole level with nothing selected", run() {
                const elements = levelEditor.selected().length ? levelEditor.selected() : levelEditor.data.elements.filter(el => !levelElements.isCode(el))
                if (!elements.length) return
                const b = levelElements.unionBounds(elements)
                const view = levelEditor.openArea()
                levelEditor.zoomTo(1.15 * Math.max(b.height * canvas.height / view.height, b.width * canvas.height / view.width, 400)) //fits the part of the screen the panels don't cover
                const toWorld = (view.x + view.width / 2 - canvas.width / 2) / simulation.zoom //from the middle of the screen to the middle of the open area
                const toWorldY = (view.y + view.height / 2 - canvas.height / 2) / simulation.zoom
                levelEditor.pan = { x: b.x + b.width / 2 - toWorld - m.pos.x, y: b.y + b.height / 2 - toWorldY - m.pos.y }
            },
        },
        timeScale: { //the simulation menu's game speed
            label: "game speed", run(scale) {
                levelEditor.timeScale = Number(scale) || 1
                levelEditor.isTimeStopped = false
                levelEditor.renderLeft()
            },
        },
        timeStop: { //the simulation menu's pause button and the game's pause key, see keyDown(), a speed button or this again starts time
            label: "pause", run() {
                levelEditor.isTimeStopped = !levelEditor.isTimeStopped
                levelEditor.renderLeft()
            },
        },
        debugDraw: { //the simulation menu's draw toggles, see drawDebug()
            label: "draw", run(name) {
                if (levelEditor.debugDraw.has(name)) levelEditor.debugDraw.delete(name)
                else levelEditor.debugDraw.add(name)
                levelEditor.remember("levelEditorDebugDraw", [...levelEditor.debugDraw])
                levelEditor.renderLeft()
            },
        },
        test: { //start restarts the level at the spawn with blocks back in place, and mobs and power ups if mobs is on, stop restarts it without them
            label: "quick test: back to the entrance with blocks where they started, mobs and power ups if mobs is on, again to stop", run() {
                levelEditor.isTesting = !levelEditor.isTesting || levelEditor.isFullTest
                if (levelEditor.isFullTest) return levelEditor.stopFullTest()
                levelEditor.renderLeft()
                levelEditor.restart()
            },
        },
        seedInspector: { //pure forecast of what a seed gives this map, see levelEditor.seedForecast()
            label: "seed inspector: preview what a seed gives this map in tests and training runs, its mobs, boss, and starting gun, and the gun, field, and tech choices", run(seedText) {
                if ((seedText === undefined || seedText === null || seedText === "") && typeof seedRng !== "undefined" && seedRng.isInspectorOpen()) {
                    seedRng.closeInspector()
                    return
                }
                levelEditor.openSeedInspector(seedText)
            },
        },
        fullTest: { //the export JS, everything a run would do
            label: "full test: plays the javascript export writes, exactly what the game would load, mobs and power ups always spawn, editing anything stops it", keys: ["v"], run() {
                if (levelEditor.isFullTest) return levelEditor.stopFullTest()
                if (levelEditor.whole) { //what's typed is what gets tested
                    const error = levelEditor.applyWholeCode(document.querySelector("#level-editor-code textarea").value)
                    if (error) return levelEditor.showCodeError(error)
                    levelEditor.clearCodeError()
                }
                levelEditor.run("closeCode") //prevents a hidden panel from swallowing Escape
                levelEditor.closeSeedInspector() //commits any pending seed edit and closes the popover before Escape stops fullTest
                levelEditor.setCamera(false, false) //a run has a player
                levelEditor.isFullTest = true
                levelEditor.isPanelsHidden = true //see the level like a player, tab shows them, stopping shows them again
                levelEditor.updatePanels()
                levelEditor.isTesting = false
                levelEditor.drag = null
                levelEditor.picking = null
                levelEditor.pathDraw = null
                levelEditor.vertex = null
                levelEditor.renderLeft()
                levelEditor.restart()
            },
        },
        //selecting and changing what's selected
        deselect: {
            label: "deselect", keys: ["escape"], run() {
                levelEditor.drag = null
                if (typeof seedRng !== "undefined" && seedRng.isInspectorOpen()) return seedRng.closeInspector() //esc closes the seed popover first
                const code = document.getElementById("level-editor-code")
                if (code?.classList?.contains?.("le-open")) return levelEditor.run("closeCode") //esc closes the modal panel first
                if (levelEditor.isHistoryOpen) return levelEditor.run("history", false) //then the history
                if (levelEditor.isAnalysisShown) return levelEditor.run("closeAnalysis") //then the analysis
                if (levelEditor.isMeasuring || levelEditor.measure) return levelEditor.run("ruler") //then the ruler
                if (levelEditor.isFullTest) return levelEditor.run("fullTest") //then stops full test or quick test
                if (levelEditor.isTesting) return levelEditor.run("test")
                if (levelEditor.picking) { //then stops picking
                    levelEditor.picking = null
                    return levelEditor.renderRight()
                }
                if (levelEditor.pathDraw) { //then stops drawing a path
                    const isForRef = !!levelEditor.pathDraw.forId
                    levelEditor.pathDraw = null
                    if (isForRef) levelEditor.renderRight()
                    return levelEditor.renderLeft()
                }
                if (levelEditor.vertex) { //esc leaves vertex editing first
                    levelEditor.vertex = null
                    return levelEditor.renderRight()
                }
                levelEditor.select([])
            },
        },
        selectAll: { label: "select all", keys: ["mod+a"], run: () => levelEditor.select(levelEditor.data.elements.map(el => el.id)) },
        delete: {
            label: "delete", keys: ["delete", "backspace"], run(isCut = false) {
                if (levelEditor.pathDraw) return levelEditor.pathDraw.points.pop() && levelEditor.pathDraw.handles.pop() //the last point of the path being drawn
                const vertexEl = levelEditor.vertexElement()
                if (vertexEl && levelEditor.vertex.active !== -1) { //while editing vertices, delete removes the clicked vertex
                    const index = levelEditor.vertex.active
                    const points = levelElements.points(vertexEl)
                    points.splice(index, 1)
                    const error = levelElements.checkPoints(points, vertexEl)
                    if (error) return simulation.inGameConsole(`<em>//shape ${error}</em>`)
                    levelEditor.edit(`remove vertex ${index} ${levelEditor.describe([vertexEl])}`, () => {
                        levelElements.setPoints(vertexEl, points)
                        if (vertexEl.handles) vertexEl.handles.splice(index, 1)
                        return [vertexEl.id]
                    })
                    levelEditor.vertex.active = -1
                    return
                }
                const elements = levelEditor.selected().filter(el => !levelEditor.isSingleton(el) && (!isCut || levelEditor.isCopyable(el)))
                const ids = elements.map(el => el.id)
                if (!ids.length) return
                levelEditor.edit(`delete ${levelEditor.describe(elements)}`, data => levelEditor.removeElements(data, ids))
            },
        },
        copy: { label: "copy", keys: ["mod+c"], run: () => { levelEditor.clipboard = levelEditor.selected().filter(levelEditor.isCopyable).map(levelData.copy) } },
        cut: {
            label: "cut", keys: ["mod+x"], run() {
                levelEditor.clipboard = levelEditor.withPins(levelEditor.selected()).filter(levelEditor.isCopyable).map(levelData.copy)
                levelEditor.commands.delete.run(true)
            },
        },
        paste: { //the copied elements' top left corner goes to the mouse
            label: "paste", keys: ["mod+v"], run(where) { //"view" from the inspector's ⌘V, the copies' middle goes to the middle of the view
                if (!levelEditor.clipboard.length) return
                const box = levelElements.boundsOf(levelEditor.clipboard.flatMap(el => levelElements.points(el)))
                if (where === "view") {
                    const to = levelEditor.snapPoint(levelEditor.viewCenter())
                    return levelEditor.paste("paste", levelEditor.clipboard, to.x - levelEditor.snap(box.x + box.width / 2), to.y - levelEditor.snap(box.y + box.height / 2))
                }
                const to = levelEditor.snapPoint(levelEditor.mouse())
                levelEditor.paste("paste", levelEditor.clipboard, to.x - levelEditor.snap(box.x), to.y - levelEditor.snap(box.y))
            },
        },
        vertices: {
            label: "edit vertices", keys: ["v"], run() {
                const selected = levelEditor.selected()
                if (levelEditor.vertex) {
                    levelEditor.vertex = null
                } else if (selected.length === 1 && levelElements.isVertexEditable(selected[0])) {
                    levelEditor.vertex = { id: selected[0].id, active: -1, error: "", text: "" }
                }
                levelEditor.renderRight()
            },
        },
        sides: { //adds a vertex just before the highlighted one, or removes the highlighted one, the others stay where they are, with none highlighted it splits the longest edge, or removes the one that changes the shape least
            label: "sides", run(change) {
                const el = levelEditor.vertexElement()
                if (!el) return
                const points = levelElements.points(el)
                const n = points.length
                const isAdd = Number(change) > 0
                if (isAdd ? n >= levelElements.vertexLimit : n <= 3) return
                const isPicked = !!points[levelEditor.vertex.active]
                let index = levelEditor.vertex.active
                if (!isPicked) {
                    let best = Infinity
                    for (let i = 0; i < n; i++) {
                        const a = points[(i + n - 1) % n]
                        const p = points[i]
                        const b = points[(i + 1) % n]
                        const score = isAdd ? -Math.hypot(b.x - p.x, b.y - p.y) : Math.abs(levelElements.polygonArea([a, p, b])) //the area removing p cuts off
                        if (score < best - 0.01) { //the first of equal ones
                            best = score
                            index = isAdd ? i + 1 : i
                        }
                    }
                }
                if (isAdd) {
                    const a = points[(index + n - 1) % n]
                    const b = points[index % n]
                    points.splice(index, 0, { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 })
                } else {
                    points.splice(index, 1)
                }
                levelEditor.setVertices(points, summary => `${isAdd ? "add" : "remove"} vertex ${index} ${summary}`)
                if (isPicked && !isAdd && !levelEditor.vertex.error) levelEditor.pickVertex(points[index % points.length]) //the one after it, so minus can keep going from there
            },
        },
        roundCorners: { //a map rectangle's corners cut off, by the size typed in roundCorners(30)
            label: "round the corners by this much, half the shorter side is the most", run() {
                const el = levelEditor.roundable()
                if (!el) return
                const max = levelElements.maxCorner(el)
                const size = levelEditor.cornerSizeOf(el)
                if (max < 1 || size <= 0 || size > max) return simulation.inGameConsole("<em>//shape too thin to round</em>")
                const points = levelElements.roundPoints(levelElements.points(el), size)
                const error = levelElements.checkPoints(points, el)
                if (error) return simulation.inGameConsole(`<em>//shape ${error}</em>`)
                if (levelEditor.vertex) Object.assign(levelEditor.vertex, { active: -1, error: "" })
                levelEditor.edit(`round corners ${levelEditor.describe([el])} ${levelEditor.formatValue(size)}`, () => {
                    levelElements.setPoints(el, points)
                    return [el.id]
                })
                levelEditor.renderRight()
            },
        },
        scale: { //the selection grows or shrinks around its middle, see levelElements.scale()
            label: "make it this many times as big, shift to shrink it by the same amount", run(factor) {
                const elements = levelEditor.selectedParts()
                if (!elements.some(levelElements.isScalable)) return
                const size = factor === undefined || factor === "" ? levelEditor.scaleFactor : Number(factor)
                if (!Number.isFinite(size) || size <= 0 || size === 1) return
                const error = elements.map(el => levelElements.checkScale(el, size)).find(Boolean)
                if (error) return simulation.inGameConsole(`<em>//shape ${error}</em>`)
                const b = levelElements.unionBounds(elements)
                const center = elements.length === 1 ? levelElements.pivot(elements[0]) : { x: b.x + b.width / 2, y: b.y + b.height / 2 }
                const all = levelEditor.withPins(elements)
                levelEditor.edit(`scale ${levelEditor.describe(elements)} ${levelEditor.formatValue(size)}`, () => {
                    for (const el of all) levelElements.scale(el, size, center)
                    return all.map(el => el.id)
                })
            },
        },
        rotate: { //the selection turns around its middle, one element around its own pivot, see levelElements.rotate()
            label: "rotate clockwise, shift for counterclockwise", run(degrees) {
                const elements = levelEditor.selectedParts()
                if (!elements.length || !elements.some(levelElements.isRotatable)) return
                const turn = degrees === undefined || degrees === "" ? levelEditor.rotateDegrees : Number(degrees)
                if (!Number.isFinite(turn) || !turn) return
                let center
                if (elements.length === 1) {
                    center = levelElements.pivot(elements[0])
                } else {
                    const b = levelElements.boundsOf(elements.flatMap(el => levelElements.points(levelElements.bounds(el))))
                    center = levelEditor.snapPoint({ x: b.x + b.width / 2, y: b.y + b.height / 2 })
                }
                const all = levelEditor.withPins(elements)
                levelEditor.edit(`rotate ${levelEditor.describe(elements)} ${turn}°`, () => {
                    for (const el of all) levelElements.rotate(el, turn, center)
                    return all.map(el => el.id)
                })
            },
        },
        flip: { //"x" mirrors left and right, "y" up and down, a selection of many flips as a whole
            label: "flip", run(axis) {
                const elements = levelEditor.selectedParts()
                if (!elements.length) return
                const b = levelElements.boundsOf(elements.flatMap(el => levelElements.points(el)))
                const center = elements.length === 1 ? levelElements.pivot(elements[0]) : { x: b.x + b.width / 2, y: b.y + b.height / 2 }
                const all = levelEditor.withPins(elements)
                levelEditor.edit(`flip ${axis === "x" ? "↔" : "↕"} ${levelEditor.describe(elements)}`, () => {
                    for (const el of all) levelElements.flip(el, axis, center)
                    return all.map(el => el.id)
                })
            },
        },
        arrange: { //"top" draws them over the other drawings in their layer, "bottom" under, it's their order in the list
            label: "draw order", run(where) {
                const ids = levelEditor.selectedParts().map(el => el.id) //code runs in list order, moving it would change what it does
                if (!ids.length) return
                levelEditor.edit(`${levelEditor.describe(levelEditor.selected())} to the ${where}`, data => {
                    const moving = data.elements.filter(el => ids.includes(el.id))
                    const rest = data.elements.filter(el => !ids.includes(el.id))
                    data.elements = where === "top" ? rest.concat(moving) : moving.concat(rest)
                    return [] //drawing follows the list order each frame, nothing needs rebuilding, so blocks and controls stay where they are
                })
            },
        },
        align: { //lines up the selection's edges or middles with the outermost one
            label: "align", run(edge) {
                const elements = levelEditor.selectedParts()
                if (elements.length < 2) return
                const boxes = elements.map(el => levelElements.bounds(el))
                const all = levelElements.unionBounds(elements)
                const target = { left: all.x, right: all.x + all.width, center: all.x + all.width / 2, top: all.y, bottom: all.y + all.height, middle: all.y + all.height / 2 }[edge]
                const moved = new Set(elements.map(el => el.id))
                levelEditor.edit(`align ${edge} ${levelEditor.describe(elements)}`, () => {
                    elements.forEach((el, i) => {
                        const b = boxes[i]
                        const at = { left: b.x, right: b.x + b.width, center: b.x + b.width / 2, top: b.y, bottom: b.y + b.height, middle: b.y + b.height / 2 }[edge]
                        const isX = ["left", "right", "center"].includes(edge)
                        const dx = isX ? target - at : 0, dy = isX ? 0 : target - at
                        levelElements.move(el, dx, dy, true)
                        for (const pin of levelEditor.withPins([el]).slice(1)) {
                            if (moved.has(pin.id)) continue
                            moved.add(pin.id)
                            levelElements.move(pin, dx, dy, true)
                        }
                    })
                    return [...moved]
                })
            },
        },
        group: { //clicking one selects them all, like a room's pieces
            label: "group, clicking one selects them all, ungroup to edit one", run() {
                const elements = levelEditor.selected()
                const groups = new Set(elements.map(el => el.group).filter(Boolean))
                levelEditor.edit(`${groups.size ? "ungroup" : "group"} ${levelEditor.describe(elements)}`, data => {
                    if (groups.size) { //every piece of those groups, even ones not selected, like one picked in the explorer
                        for (const el of data.elements) if (groups.has(el.group)) delete el.group
                    } else {
                        const id = levelEditor.newGroupId(data)
                        for (const el of elements) el.group = id
                    }
                    return []
                })
                levelEditor.renderRight()
            },
        },
        editElementCode: { //the info box's code button: its code in the big code panel, apply runs it instead of what its settings make
            label: "edit its code, apply runs it instead of the settings above", run() {
                const el = levelEditor.selected().length === 1 ? levelEditor.selected()[0] : null
                if (!el || !levelElements.isCodeEditable(el)) return
                levelEditor.openWholeCode(el.id)
            },
        },
        revertElementCode: { //back to the code its settings make
            label: "back to the code its settings make", run() {
                const el = levelEditor.selected()[0]
                if (!el || !el.edited) return
                levelEditor.edit(`revert code ${levelEditor.describe([el])}`, () => {
                    delete el.edited
                    return [el.id]
                })
                levelEditor.renderRight()
            },
        },
        round: { //switch selected fills between rect, circle, and ellipse, where it is, its color, layer, and group stay
            label: "rect, circle, or ellipse", run(typeName) {
                const rounds = levelEditor.selected().filter(el => levelElements.types[el.type]?.rounds?.includes(typeName) && el.type !== typeName)
                if (!rounds.length) return
                const ids = rounds.map(el => el.id)
                levelEditor.edit(`${levelEditor.describe(rounds)} to ${typeName}`, data => {
                    data.elements = data.elements.map(el => {
                        if (!ids.includes(el.id)) return el
                        const shared = { color: el.color, layer: el.layer, link: el.link, orLink: el.orLink, runs: el.runs, isStartsOn: el.isStartsOn, delay: el.delay, ...(el.group ? { group: el.group } : {}) }
                        return { ...levelElements.create(typeName, { ...shared, ...levelElements.roundShape(el, typeName) }), id: el.id }
                    })
                    return ids
                })
                levelEditor.renderRight()
            },
        },
        triggerMode: { //switch selected buttons, scales, and toggles between them, where it is and its links stay
            label: "button, scale, or toggle", run(typeName) {
                const triggers = levelEditor.selected().filter(el => levelElements.types[el.type]?.modes?.includes(typeName) && el.type !== typeName)
                if (!triggers.length) return
                const ids = triggers.map(el => el.id)
                levelEditor.edit(`${levelEditor.describe(triggers)} to ${typeName}`, data => {
                    data.elements = data.elements.map(el => ids.includes(el.id) ? { ...levelElements.create(typeName, levelElements.triggerMode(el, typeName)), id: el.id } : el)
                    return ids
                })
                levelEditor.renderRight()
            },
        },
        levelKind: { //the level info box's training | progression, one or the other, training to start
            label: "training or progression", run(kind) {
                const isTraining = kind === "training"
                if (kind !== "training" && kind !== "progression" || levelEditor.data.isTraining === isTraining) return
                levelEditor.edit(`level.isTraining = ${isTraining}`, data => { data.isTraining = isTraining })
                levelEditor.applyLevelProps()
                levelEditor.renderRight()
                levelEditor.renderLeft() //load's level pool button and simulation's test row depend on isTraining
            },
        },
        laserStyle: { //switch selected lasers between a beam and an arc, a color that's still the other one's starting color changes with it
            label: "beam or arc", run(style) {
                const styles = levelElements.laserStyles
                const lasers = levelEditor.selected().filter(el => el.type === "laser" && el.style !== style)
                if (!lasers.length || !Object.hasOwn(styles, style)) return
                levelEditor.edit(`${levelEditor.describe(lasers)} to ${style}`, () => {
                    for (const el of lasers) {
                        if (el.color === styles[el.style]) el.color = styles[style]
                        el.style = style
                    }
                    return lasers.map(el => el.id)
                })
                levelEditor.renderRight()
            },
        },
        gate: { //switch selected logic elements between and, or, not, and timer, where it is and its links stay
            label: "and, or, not, or timer", run(name) {
                const gates = levelEditor.selected().filter(el => levelElements.types[el.type]?.isGate && levelElements.gateName(el) !== name)
                if (!gates.length || !Object.hasOwn(levelElements.gates, name)) return
                levelEditor.edit(`${levelEditor.describe(gates)} to ${name}`, () => {
                    for (const el of gates) el.gate = name
                    return gates.map(el => el.id)
                })
                levelEditor.renderRight()
            },
        },
        keyColor: { //switch selected keys and keyholes between yellow, pink, and teal
            label: "yellow, pink, or teal", run(color) {
                const items = levelEditor.selected().filter(el => (el.type === "key" || el.type === "keyhole") && el.color !== color)
                if (!items.length || !levelElements.keyColors.includes(color)) return
                levelEditor.edit(`${levelEditor.describe(items)}.color = ${color}`, () => {
                    for (const el of items) el.color = color
                    return items.map(el => el.id)
                })
                levelEditor.renderRight()
            },
        },
        zoneShape: { //switch selected zones between box and circle, keeping the middle and size
            label: "box or circle", run(shape) {
                const isCircle = shape === "circle"
                if (shape !== "box" && shape !== "circle") return
                const zones = levelEditor.selected().filter(el => el.type === "zone" && !!el.isCircle !== isCircle)
                if (!zones.length) return
                levelEditor.edit(`${levelEditor.describe(zones)} to ${shape}`, () => {
                    for (const el of zones) levelElements.types.zone.setCircle(el, isCircle)
                    return zones.map(el => el.id)
                })
                levelEditor.renderRight()
            },
        },
        bossType: { //switch selected bosses between boss and 2nd boss, where it is, its spots, vetoes, links, and group stay
            label: "boss or 2nd boss", run(typeName) {
                const bosses = levelEditor.selected().filter(el => levelElements.bossModes.includes(el.type) && el.type !== typeName)
                if (!bosses.length || !levelElements.bossModes.includes(typeName)) return
                const ids = bosses.map(el => el.id)
                levelEditor.edit(`${levelEditor.describe(bosses)} to ${levelElements.nameOf(typeName)}`, data => {
                    data.elements = data.elements.map(el => {
                        if (!ids.includes(el.id)) return el
                        const shared = { x: el.x, y: el.y, spots: el.spots.map(s => s.slice()), veto: el.veto.slice(), link: el.link, orLink: el.orLink, runs: el.runs, delay: el.delay, ...(el.group ? { group: el.group } : {}) }
                        return { ...levelElements.create(typeName, shared), id: el.id }
                    })
                    return ids
                })
                levelEditor.renderRight()
            },
        },
        mobType: { //switch selected random mob spawners between mob, small mobs, and group, where it is, its chance, links, and group stay
            label: "mob, small mobs, or group", run(typeName) {
                const mobs = levelEditor.selected().filter(el => levelElements.mobModes.includes(el.type) && el.type !== typeName)
                if (!mobs.length || !levelElements.mobModes.includes(typeName)) return
                const ids = mobs.map(el => el.id)
                levelEditor.edit(`${levelEditor.describe(mobs)} to ${levelElements.nameOf(typeName)}`, data => {
                    data.elements = data.elements.map(el => {
                        if (!ids.includes(el.id)) return el
                        const shared = { x: el.x, y: el.y, chance: el.chance, link: el.link, orLink: el.orLink, runs: el.runs, delay: el.delay, ...(el.group ? { group: el.group } : {}) }
                        return { ...levelElements.create(typeName, shared), id: el.id }
                    })
                    return levelEditor.dropWrongRefs(data, ids) //a rope only holds one mob
                })
                levelEditor.renderRight()
            },
        },
        shape: { //switch selected map and blocks to the other one
            label: "map or block", run(typeName) {
                const shapes = levelEditor.selected().filter(el => levelElements.groups.shape.includes(el.type) && el.type !== typeName)
                if (!shapes.length) return
                const ids = shapes.map(el => el.id)
                levelEditor.edit(`${levelEditor.describe(shapes)} to ${typeName}`, data => {
                    data.elements = data.elements.map(el => {
                        if (!ids.includes(el.id)) return el
                        const shared = { friction: el.friction, restitution: el.restitution, surface: el.surface, isBeltTopOnly: el.isBeltTopOnly, beltSpeed: el.beltSpeed, beltGrip: el.beltGrip, beltLook: el.beltLook, ...(el.group ? { group: el.group } : {}) } //and its group
                        return { ...levelElements.create(typeName, { ...levelElements.shapeGeometry(el), ...shared }), id: el.id }
                    })
                    return levelEditor.dropWrongRefs(data, ids)
                })
            },
        },
        collide: { //the inspector's collides checks, and other category lists like a zone's affects ("affects:mob"), toggles one for everything selected that has it, mixed turns it on for all
            label: "collides with it, the other side has to collide back too", run(arg) {
                const [key, name] = arg.includes(":") ? arg.split(":") : ["collides", arg]
                const elements = levelEditor.selected().filter(el => levelElements.types[el.type]?.props.some(prop => prop.kind === "mask" && prop.key === key))
                if (!elements.length) return
                const isOn = !elements.every(el => levelElements.collision.has(el[key], name))
                levelEditor.edit(`${levelEditor.describe(elements)}.${key} ${isOn ? "+" : "-"} ${name}`, () => {
                    for (const el of elements) el[key] = levelElements.collision.toggle(el[key], name, isOn)
                    return elements.map(el => el.id)
                })
                levelEditor.renderRight()
            },
        },
        veto: { //a veto list's pick or a crossed out name, "mobVeto:slasher" is the level's mob veto, "veto:hydraBoss" the selected boss's
            label: "crosses it out, or brings it back", run(arg) {
                const [key, name] = arg.split(":")
                const isLevel = levelElements.level.props.some(prop => prop.key === key && prop.kind === "veto")
                const owner = isLevel ? levelEditor.data : levelEditor.selected().length === 1 ? levelEditor.selected()[0] : null
                const prop = levelEditor.findProp(key, owner)
                if (!prop || prop.kind !== "veto") return
                const isVetoing = !owner[key].includes(name)
                if (isVetoing && levelElements.vetoBlocks(prop, owner[key], name)) return levelEditor.renderRight()
                levelEditor.edit(`${isLevel ? "level" : levelEditor.describe([owner])}.${key} ${isVetoing ? "+" : "-"} ${name}`, () => {
                    owner[key] = isVetoing ? [...owner[key], name] : owner[key].filter(other => other !== name)
                    return isLevel ? [] : [owner.id]
                })
                levelEditor.renderRight()
            },
        },
        spawnPool: { //a pool list's pick or chip, like "name:starter", "name:tier:tier 1", or "name:clear" on a mob nest
            label: "adds or removes a possible spawn", run(arg) {
                const split = arg.indexOf(":")
                if (split === -1) return
                const key = arg.slice(0, split)
                const value = arg.slice(split + 1)
                const isLevel = levelElements.level.props.some(prop => prop.key === key && prop.kind === "pool")
                const owner = isLevel ? levelEditor.data : levelEditor.selected().length === 1 ? levelEditor.selected()[0] : null
                const prop = levelEditor.findProp(key, owner)
                if (!prop || prop.kind !== "pool") return
                const who = isLevel ? "level" : levelEditor.describe([owner])
                if (value === "clear") {
                    if (!owner[key].length) return levelEditor.renderRight()
                    levelEditor.edit(`${who}.${key} = ${prop.empty || "random"}`, () => {
                        owner[key] = []
                        return isLevel ? [] : [owner.id]
                    })
                    return levelEditor.renderRight()
                }
                if (value.startsWith("tier:")) {
                    const tierLabel = value.slice(5)
                    const tier = prop.tiers().find(([label]) => label === tierLabel)
                    if (!tier) return levelEditor.renderRight()
                    const tierNames = tier[1]
                    const allIn = tierNames.every(name => owner[key].includes(name))
                    levelEditor.edit(`${who}.${key} ${allIn ? "-" : "+"} ${tierLabel}`, () => {
                        owner[key] = allIn
                            ? owner[key].filter(name => !tierNames.includes(name))
                            : [...owner[key], ...tierNames.filter(name => !owner[key].includes(name))]
                        return isLevel ? [] : [owner.id]
                    })
                    return levelEditor.renderRight()
                }
                const allowed = prop.tiers().some(([, names]) => names.includes(value))
                if (!allowed && !owner[key].includes(value)) return levelEditor.renderRight()
                const isAdding = !owner[key].includes(value)
                levelEditor.edit(`${who}.${key} ${isAdding ? "+" : "-"} ${value}`, () => {
                    owner[key] = isAdding ? [...owner[key], value] : owner[key].filter(other => other !== value)
                    return isLevel ? [] : [owner.id]
                })
                levelEditor.renderRight()
            },
        },
        //adding
        addTab: { //open one of the add menu's lists, or close it if it's the one open
            label: "open a list", run(name) {
                levelEditor.addTab = levelEditor.addTab === name ? "" : name
                levelEditor.remember("levelEditorAddTab", levelEditor.addTab)
                const part = document.querySelector("#level-editor-left [data-add-lists]")
                if (part) part.innerHTML = levelEditor.addLists()
            },
        },
        add: { //an element from an add menu, in the middle of the view, "powerUp:heal" uses the type's preset("heal"), or drag it onto the level
            label: "add", run(arg) {
                const [typeName, preset] = arg.split(":")
                if (typeName === "joint" && levelEditor.selectedHolds().length) return levelEditor.commands.addJoint.run(preset)
                if (typeName === "rope" && levelEditor.selectedHolds(levelElements.ropeHolds).length) return levelEditor.commands.addRope.run()
                levelEditor.place(levelEditor.creation("add", arg))
            },
        },
        drawPath: { //click to add points, click the first point to close it, click the last point, enter, or right click to finish
            label: "draw a path, click to add points, click the first point to close it, enter or right click to finish", run() {
                if (levelEditor.pathDraw) return levelEditor.finishPath(false)
                levelEditor.pathDraw = { points: [], handles: [] } //handles like a path's, a point dragged while clicking is curved
                levelEditor.select([])
                levelEditor.renderLeft()
            },
        },
        finishPath: { label: "finish the path", keys: ["enter"], run: () => levelEditor.pathDraw && levelEditor.finishPath(false) },
        preset: { //a common shape from levelElements.presets, as map, or block when the right button draws blocks, in the middle of the view, or drag it onto the level
            label: "shape", run: name => levelEditor.place(levelEditor.creation("preset", name)),
        },
        placeSpot: { //click anywhere on the map to place alternate boss spawn spots, esc or right click stops
            label: "click on the map to place boss spots, esc or right click stops", run() {
                const el = levelEditor.selected()[0]
                levelEditor.picking = levelEditor.picking?.isSpot ? null : (el && Array.isArray(el.spots) ? { id: el.id, isSpot: true } : null)
                levelEditor.renderRight()
            },
        },
        focusSpot: { //pan the camera to one of the selected boss's extra spots
            label: "go to this spot", run(index) {
                const el = levelEditor.selected()[0]
                const spot = el && Array.isArray(el.spots) && el.spots[Number(index)]
                if (!spot) return
                levelEditor.pan = { x: spot[0] - m.pos.x, y: spot[1] - m.pos.y }
            },
        },
        removeSpot: {
            label: "remove this spot", run(index) {
                const el = levelEditor.selected()[0]
                if (!el || !Array.isArray(el.spots)) return
                levelEditor.edit(`${levelEditor.describe([el])} remove spot ${Number(index) + 2}`, () => {
                    el.spots.splice(Number(index), 1)
                    return [el.id]
                })
                levelEditor.renderRight()
            },
        },
        blockForce: { //a force on the selected blocks or constrained buzzsaws, its settings show in the info box, off keeps them for next time
            label: "keeps pushing it, the way and how hard are in its info box, steady or back and forth like a sine wave, on a constraint it swings", run() {
                const targets = levelEditor.selected().filter(el => el.type === "block" || (el.type === "buzzsaw" && levelElements.isConstrained(el)))
                if (!targets.length) return
                const isOn = !targets.every(el => el.hasForce)
                levelEditor.edit(`${levelEditor.describe(targets)}.force ${isOn ? "on" : "off"}`, () => {
                    for (const el of targets) el.hasForce = isOn
                    return targets.map(el => el.id)
                })
                levelEditor.renderRight()
            },
        },
        constrain: { //a constraint from a point above the selected block or buzzsaw, drag the point where it goes
            label: "hold it with a Matter.js constraint to a point in the level", run() {
                const el = levelEditor.selected()[0]
                if (!el || (el.type !== "block" && el.type !== "buzzsaw")) return
                const c = levelElements.center(el)
                const anchor = levelEditor.snapPoint({ x: c.x, y: c.y - 200 })
                const constraint = levelElements.create("constraint", { x: anchor.x, y: anchor.y, body: el.id, length: Math.round(c.y - anchor.y) })
                levelEditor.edit(`add ${levelEditor.describe([constraint])}`, data => [levelData.add(data, constraint).id])
                levelEditor.select([constraint.id])
            },
        },
        addJoint: { //a hinge, slider, or weld on the selected block, to the level, or between two selected blocks
            label: "attach it with a joint, to the level, or two selected blocks to each other, its info box switches between hinge, slider, and weld", run(kind) {
                const type = levelElements.types.joint
                const holds = levelEditor.selectedHolds()
                if (!holds.length) return
                const [body, anchor] = holds.reverse() //the one on top moves
                const el = levelElements.create("joint", { ...type.preset(type.names.includes(kind) ? kind : "hinge"), ...levelElements.pinPoint(holds), body: body.id, anchor: anchor ? anchor.id : null })
                levelEditor.edit(`add ${levelEditor.describe([el])}`, data => [levelData.add(data, el).id])
                levelEditor.select([el.id])
                levelEditor.pickJointEnd(el)
            },
        },
        addRope: { //a rope on the selected block, to the level, or between two selected blocks
            label: "hang it on a rope from the level, or tie two selected blocks together, its info box can run it over pulleys or wind it in and out", run() {
                const holds = levelEditor.selectedHolds(levelElements.ropeHolds)
                if (!holds.length) return
                const [body, anchor] = holds.reverse() //like a joint, the one on top is its body
                const el = levelElements.create("rope")
                levelElements.types.rope.hang(el, body, anchor, levelEditor.data)
                levelEditor.edit(`add ${levelEditor.describe([el])}`, data => [levelData.add(data, el).id])
                levelEditor.select([el.id])
                levelEditor.pickJointEnd(el)
            },
        },
        jointKind: { //switch selected joints between hinge, slider, and weld, limits still at the other kind's start change with it
            label: "hinge, slider, or weld", run(kind) {
                const kinds = levelElements.jointKinds
                const joints = levelEditor.selected().filter(el => el.type === "joint" && el.kind !== kind)
                if (!joints.length || !Object.hasOwn(kinds, kind)) return
                levelEditor.edit(`${levelEditor.describe(joints)} to ${kind}`, () => {
                    for (const el of joints) {
                        if (el.min === kinds[el.kind].min && el.max === kinds[el.kind].max) Object.assign(el, { min: kinds[kind].min, max: kinds[kind].max })
                        el.kind = kind
                    }
                    return joints.map(el => el.id)
                })
                levelEditor.renderRight()
            },
        },
        levelCode: { //the level info box's code button, the level code in the big code panel, see levelData.runCode()
            label: "javascript that runs when the level starts, after everything in it is made, and each game cycle in its //level.custom and //level.customTopLayer parts", run() {
                levelEditor.openWholeCode("level")
            },
        },
        deleteLevelCode: {
            label: "delete the level code", run: () => levelEditor.applyLevelCode(""),
        },
        editCode: {
            label: "edit the code, ⌘enter applies", run(id) {
                const el = levelData.find(levelEditor.data, Number(id) || levelEditor.selection[0])
                if (!el) return
                levelEditor.openWholeCode(el.id)
            },
        },
        applyCode: { //the code panel's apply button
            label: "apply, the level runs again", run() {
                const error = levelEditor.applyWholeCode(document.querySelector("#level-editor-code textarea").value)
                if (error) levelEditor.showCodeError(error)
                else levelEditor.clearCodeError()
            },
        },
        codeNext: { //an element's setup and every cycle lines are in different places
            label: "go to the next place its code is", run() {
                const ranges = levelEditor.whole?.ranges
                if (!ranges?.length) return
                levelEditor.whole.rangeIndex = (levelEditor.whole.rangeIndex + 1) % ranges.length
                levelEditor.jumpToLine(ranges[levelEditor.whole.rangeIndex].start)
            },
        },
        //picking and linking
        pick: { //click an element for a ref prop of the selected element
            label: "pick it by clicking it, esc stops", run(key) {
                const el = levelEditor.selected()[0]
                levelEditor.picking = levelEditor.picking ? null : el ? { id: el.id, key } : null
                levelEditor.renderRight()
            },
        },
        drawRef: { //draw a new path for a ref prop of the selected element, like a buzzsaw's path, it's picked when the path is finished
            label: "draw a new path for it, click to add points, click the first point to close it, enter or right click to finish, then it's linked, esc stops", run(key) {
                const el = levelEditor.selected()[0]
                if (levelEditor.pathDraw) return levelEditor.finishPath(false)
                if (!el) return
                levelEditor.picking = null
                levelEditor.pathDraw = { points: [], handles: [], forId: el.id, forKey: key }
                levelEditor.renderLeft()
                levelEditor.renderRight()
            },
        },
        pickLink: { //click an element to link it to the selected button or toggle
            label: "link something by clicking it, esc stops, linking something already linked to another makes it on while either is, linking another trigger makes it only on while both are", run() {
                const el = levelEditor.selected()[0]
                levelEditor.picking = levelEditor.picking ? null : el ? { id: el.id, isLink: true } : null
                levelEditor.renderRight()
            },
        },
        forceLink: { //"4:on" holds link source 4 on, "4:auto" lets it go, not saved or undone, full test ignores it
            label: "hold it on or off while editing", run(arg) {
                const [id, state] = String(arg).split(":")
                if (state === "auto") levelData.forced.delete(Number(id))
                else levelData.forced.set(Number(id), state === "on")
                levelEditor.renderRight()
            },
        },
        unlink: { //from the selected trigger
            label: "unlink", run(id) {
                const el = levelData.find(levelEditor.data, Number(id))
                const source = levelEditor.selected()[0]
                if (!el) return
                levelEditor.edit(`unlink ${levelEditor.describe([el])}`, () => {
                    if (source && el.orLink === source.id) el.orLink = null
                    else el.link = null
                    levelElements.tidyLinks(el)
                    return [el.id]
                })
                levelEditor.renderRight()
            },
        },
        //explorer
        jumpTo: { //the explorer, select it and go to it
            label: "select it and go to it", run(id) {
                const el = levelData.find(levelEditor.data, Number(id))
                if (!el) return
                const b = levelElements.bounds(el)
                levelEditor.pan = { x: b.x + b.width / 2 - m.pos.x, y: b.y + b.height / 2 - m.pos.y }
                levelEditor.select([el.id])
            },
        },
        hide: { //"group:map" or "id:12", hidden elements aren't built while editing
            label: "hide while editing, tests show it", run(arg) {
                levelEditor.applyView("hide", arg)
            },
        },
        lock: { //"group:map" or "id:12", the mouse goes through locked elements
            label: "the mouse goes through it, the explorer still selects it", run(arg) {
                levelEditor.applyView("lock", arg)
            },
        },
        clearExplorerView: { //show every hidden element and unlock every locked one
            label: "show and unlock all", run() {
                const unhidden = levelEditor.data ? levelEditor.data.elements.filter(levelEditor.isHidden).map(el => el.id) : []
                levelEditor.hiddenGroups.clear()
                levelEditor.hiddenIds.clear()
                levelEditor.lockedGroups.clear()
                levelEditor.lockedIds.clear()
                levelEditor.saveExplorerView()
                levelEditor.renderExplorer()
                if (unhidden.length && !levelEditor.isTesting && !levelEditor.isFullTest) levelEditor.refresh(unhidden)
                if (unhidden.length) levelEditor.countProblems()
            },
        },
        exploreMore: { //a group with more than 100 elements shows 100 more each click
            label: "show more", run(groupId) {
                levelEditor.exploreLimits[groupId] = (levelEditor.exploreLimits[groupId] || 100) + 100
                levelEditor.renderExplorer()
            },
        },
        //analysis
        analyze: { //the analysis in the inspector, click a line to go to what it's about
            label: "issues, the level checked against the standard levels", run(isOpen) {
                levelEditor.isAnalysisShown = isOpen === undefined || isOpen === "" ? !levelEditor.isAnalysisShown : !!isOpen
                if (levelEditor.isAnalysisShown) {
                    levelEditor.analysisReport = levelEditor.runAnalysis()
                    levelEditor.isHistoryOpen = false
                }
                levelEditor.renderRight()
            },
        },
        closeAnalysis: {
            label: "back to what's selected", run() {
                levelEditor.isAnalysisShown = false
                levelEditor.renderRight()
            },
        },
        pickMobTier: { //the mob tier warning, back to the level's settings with mob tier's list open
            label: "pick the level's mob tier", run() {
                levelEditor.isAnalysisShown = false
                levelEditor.select([]) //the info box shows the level with nothing selected
                levelEditor.renderRight()
                const field = document.querySelector('#level-editor-right [data-key="mobTier"]')
                if (!field) return
                field.focus()
                try {
                    field.showPicker() //opens the list, it needs the click that ran this
                } catch (error) { } //an older browser just focuses it
            },
        },
        fixProblem: { //an analysis line that adding something fixes, like no boss, adds it somewhere sensible, goes to it, and keeps the analysis open
            label: "add it", run(typeName) {
                levelEditor.isAnalysisJump = true
                levelEditor.place(levelEditor.creation("add", typeName, levelEditor.fixSpot(typeName) || undefined))
                const id = levelEditor.selection[0]
                if (id !== undefined) levelEditor.run("jumpTo", id)
                levelEditor.isAnalysisJump = false
                levelEditor.countProblems(0)
            },
        },
        repairProblem: { //an analysis line's fix, "ground:4,7" sets elements 4 and 7 on the map, see levelAnalysis.repair()
            label: "fix it", run(arg) {
                const [kind, list] = String(arg).split(":")
                const report = levelEditor.analysisReport = levelEditor.runAnalysis()
                const repair = report.sections.some(section => section.lines.some(line => line.repair === kind && line.ids?.join(",") === list))
                if (!repair) {
                    levelEditor.renderRight()
                    return
                }
                const ids = list.split(",").map(Number)
                const elements = ids.map(id => levelData.find(levelEditor.data, id))
                const label = { ground: "onto the ground", lift: "out of the map", delete: "delete" }[kind]
                if (!label) return
                levelEditor.edit(`${kind === "delete" ? "delete" : "move"} ${levelEditor.describe(elements)}${kind === "delete" ? "" : ` ${label}`}`, data => {
                    if (kind === "delete") return levelEditor.removeElements(data, ids)
                    for (const el of ids.map(id => levelData.find(data, id))) {
                        if (kind === "ground") levelEditor.toGround(data, el)
                        else levelEditor.liftOut(data, el)
                    }
                    return ids
                })
                levelEditor.isAnalysisJump = true //the issues stay open for the next line
                if (kind !== "delete") levelEditor.select(ids)
                levelEditor.isAnalysisJump = false
                levelEditor.countProblems(0)
            },
        },
        jumpProblem: { //an analysis line, select what it's about and go to it, more than one goes to the next each click
            label: "go to it", run(arg) {
                const ids = String(arg).split(",").map(Number).filter(id => levelData.find(levelEditor.data, id))
                if (!ids.length) return
                const index = ((levelEditor.analysisCursor.get(arg) ?? -1) + 1) % ids.length
                levelEditor.analysisCursor.set(arg, index)
                levelEditor.isAnalysisJump = true
                levelEditor.run("jumpTo", ids[index])
                levelEditor.isAnalysisJump = false
            },
        },
        //levels, export, and import
        code: {
            label: "level as javascript", run() {
                levelEditor.openPanel(`${levelData.functionName(levelEditor.data.name)}()`, levelData.code(levelEditor.data))
            },
        },
        copyPanel: {
            label: "copy", run() {
                const panel = document.getElementById("level-editor-code")
                levelEditor.copy(panel.querySelector("textarea").value, panel.querySelector("[data-code-name]").textContent)
            },
        },
        downloadPanel: { //the export as a file, a backup that doesn't depend on the clipboard
            label: "save it as a .js file", run() {
                const panel = document.getElementById("level-editor-code")
                const name = panel.querySelector("[data-code-name]").textContent.replace(/\W/g, "") || "level"
                const link = document.createElement("a")
                link.href = URL.createObjectURL(new Blob([panel.querySelector("textarea").value], { type: "text/javascript" }))
                link.download = `${name}.js`
                link.click()
                setTimeout(() => URL.revokeObjectURL(link.href), 1000)
            },
        },
        closeCode: {
            label: "close", run() {
                const panel = document.getElementById("level-editor-code")
                levelEditor.keepCodeDraft()
                levelEditor.whole = null
                levelEditor.codeEditing = null
                levelEditor.fileRequest++
                levelEditor.pendingImport = null
                panel.classList.remove("le-open")
            }
        },
        importLevel: {
            label: "paste a level's javascript to import it as a new local level", run() {
                levelEditor.openPanel("", "", "", "import")
            },
        },
        importText: { //the import panel's import button, a level with javascript asks first, see confirmImport()
            label: "import the pasted javascript as a new local level", run(source) {
                const text = typeof source === "string" ? source : document.querySelector("#level-editor-code textarea").value
                if (!text.trim()) return
                const backup = levelEditor.backupOf(text) //a file from back up all, every level in it
                if (backup) {
                    levelEditor.pendingImport = { text, backup }
                    const parts = backup.levels.flatMap(d => levelData.codeParts(d).map(part => ({ ...part, where: `${d.name}: ${part.where}` })))
                    if (parts.length) return levelEditor.confirmImport(parts)
                    return levelEditor.run("importRun")
                }
                let data
                try {
                    data = levelData.dataOf(text) //nothing runs yet
                } catch (error) {
                    console.error(error)
                    return simulation.inGameConsole(`<em>//couldn't import that, ${levelEditor.escape(error.message)}</em>`)
                }
                levelEditor.pendingImport = { text, data }
                const parts = data ? levelData.codeParts(data) : [{ where: "the whole level, importing runs it to read its map", code: text }] //no level editor line, it's all code
                if (parts.length) return levelEditor.confirmImport(parts)
                levelEditor.run("importRun")
            },
        },
        importRun: { //the import warning's run button, or a level with no javascript
            label: "run its javascript and import it, only for code from people you trust", run() {
                const pending = levelEditor.pendingImport
                if (!pending) return
                levelEditor.pendingImport = null
                if (pending.backup) return levelEditor.restoreBackup(pending.backup)
                let imported = pending.data
                let isCaptured = false
                if (!imported) {
                    try {
                        ({ data: imported, isCaptured } = levelData.fromText(pending.text))
                    } catch (error) {
                        console.error(error)
                        simulation.inGameConsole(`<em>//couldn't import that, ${levelEditor.escape(error.message)}</em>`)
                        return levelEditor.restart() //running the code cleared the world
                    }
                }
                levelEditor.importData(imported, isCaptured ? ", only the map and blocks, the code had no level editor data" : "")
            },
        },
        importNoCode: { //the import warning's other way, nothing runs
            label: "import it without its javascript: the map, blocks, mobs, power ups, and elements with their settings", run() {
                const pending = levelEditor.pendingImport
                if (!pending) return
                levelEditor.pendingImport = null
                if (pending.backup) return levelEditor.restoreBackup({ ...pending.backup, levels: pending.backup.levels.map(d => levelData.withoutCode(d)) }, ", without their javascript")
                let imported
                try {
                    imported = levelData.withoutCode(pending.data || levelData.sourceData(pending.text))
                } catch (error) {
                    console.error(error)
                    return simulation.inGameConsole(`<em>//couldn't import that, ${levelEditor.escape(error.message)}</em>`)
                }
                levelEditor.importData(imported, ", without its javascript")
            },
        },
        importBack: { //the import warning's back button, the pasted text is still there
            label: "back to the import box", run() {
                const text = levelEditor.pendingImport ? levelEditor.pendingImport.text : ""
                levelEditor.openPanel("", text, "", "import")
            },
        },
        openFile: { //the load menu's import file button, picks a file and imports it
            label: "import a level from a .js or .txt file", run: () => document.getElementById("level-editor-import-file").click(),
        },
        newLevel: { label: "a new level with ground, an entrance, and an exit", run: () => levelEditor.setData(levelData.blank(levelData.freeName("untitled"))) },
        duplicateLevel: { //a copy of this level to experiment on, it opens the copy
            label: "fork, a copy of this level under a new name, then edit the copy", run() {
                levelEditor.flush()
                const copy = levelData.copy(levelEditor.data)
                copy.name = levelData.freeName(`${levelEditor.data.name}-copy`)
                levelEditor.setData(copy)
                simulation.inGameConsole(`<em>//forked as ${levelEditor.escape(copy.name)}</em>`)
            },
        },
        load: { label: "load", run: arg => levelEditor.load(arg) },
        saveVersion: {
            label: "save a version of the level to go back to later, it stays after the editor closes", run() {
                const field = document.querySelector("#level-editor-right [data-version-name]")
                const label = field ? field.value.trim() : ""
                if (field) field.value = ""
                if (!levelEditor.saveVersion(label || "saved")) simulation.inGameConsole(`<em>//no version saved, ${levelEditor.versions()[0] && levelEditor.versionText(levelEditor.versions()[0].data) === levelEditor.versionText(levelEditor.data) ? "it's the same as the newest one" : "storage is full"}</em>`)
                levelEditor.updateHistoryButtons()
            },
        },
        restoreVersion: {
            label: "go back to this version, undo comes back", run(index) {
                const version = levelEditor.versions()[Number(index)]
                if (!version) return
                let data
                try {
                    data = levelData.normalize(levelData.copy({ ...version.data, name: levelEditor.data.name }))
                } catch (error) {
                    return simulation.inGameConsole(`<em>//couldn't read that version, ${levelEditor.escape(error.message)}</em>`)
                }
                if (levelEditor.edit(`restore ${levelEditor.versionTime(version.time)} ${version.label}`, current => {
                    for (const key of Object.keys(current)) delete current[key]
                    Object.assign(current, data)
                    return "all"
                })) {
                    levelEditor.select([], true) //the history stays open
                    levelEditor.applyLevelProps()
                    levelEditor.restart(true, true)
                }
            },
        },
        deleteLevel: {
            label: "delete level", run(name) {
                const changes = levelEditor.changesOf(name) //one nobody changed goes without asking, like a copy of a written level that was only looked at, otherwise it says what changed
                if (changes.length && !confirm(`delete ${name}?\n\nchanged since it was made:\n${changes.slice(0, 6).join("\n")}${changes.length > 6 ? `\n… ${changes.length - 6} more` : ""}`)) return
                if (name === levelEditor.data.name) {
                    levelEditor.run("closeCode")
                    levelEditor.closeSeedInspector(false)
                    clearTimeout(levelEditor.saveTimer)
                    levelEditor.saveTimer = null //switching levels must not save the deleted level again
                }
                levelData.store.remove(name)
                if (name === levelEditor.data.name) {
                    const next = levelData.store.names()[0]
                    levelEditor.setData(next ? levelData.store.get(next) : levelData.blank(levelData.freeName("untitled")))
                } else {
                    levelEditor.renderLeft()
                }
            },
        },
        pool: { //in or out of the random level pool, without opening it
            label: "add it to the random level pool for runs, or take it out", run() {
                if (levelEditor.data.isTraining) return //only progression levels, the button is off
                const pool = localSettings.levelPool
                const name = levelEditor.data.name
                pool.added = levelEditor.isInPool() ? pool.added.filter(n => n !== name) : pool.added.concat(name)
                if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
                simulation.inGameConsole(levelEditor.isInPool() ? `<em>//${name} is in the level pool</em>` : `<em>//${name} is out of the level pool</em>`)
                levelEditor.renderLeft()
            },
        },
        levelDefaults: { //the level properties most written levels use, the name stays
            label: "typical level properties", run() {
                const defaults = levelElements.level.defaults()
                levelEditor.edit("level properties to default", data => {
                    Object.assign(data, defaults, { mobVeto: data.mobVeto }) //which mobs it vetoes isn't a look
                    return []
                })
                levelEditor.applyLevelProps()
            },
        },
    },
    run(name, arg) {
        levelEditor.commands[name].run(arg)
    },
    keyCombo(event) {
        return (event.ctrlKey || event.metaKey ? "mod+" : "") + (event.shiftKey ? "shift+" : "") + event.key.toLowerCase()
    },
    keyText(combo) { //for tooltips
        const isMac = /Mac|iPhone|iPad/.test(navigator.platform)
        return combo.replace("mod+", isMac ? "⌘" : "ctrl+").replace("shift+", isMac ? "⇧" : "shift+").toUpperCase()
    },
    tip(name) {
        const command = levelEditor.commands[name]
        return command.keys ? `${command.label}  ${levelEditor.keyText(command.keys[0])}` : command.label
    },
    isTyping(target) { //keys go to a field being typed in, not the game or the editor's keys, menus and buttons don't keep them
        return !!target.matches?.("textarea, select, input:not([type=checkbox]):not([type=color])") || !!target.closest?.("select") || !!target.isContentEditable //an open list's option too, so esc closes the list
    },
    keyDown(event) {
        levelEditor.isFree = event.altKey
        levelEditor.isShift = event.shiftKey
        if (!levelEditor.isActive || simulation.paused || levelEditor.isTyping(event.target) || event.target.closest?.("#seed-inspector")) return
        const combo = levelEditor.keyCombo(event)
        if (!combo.includes("mod+") && event.code === input.key.pause && !levelEditor.isFullTest) { //full test pauses like a run
            event.preventDefault()
            event.stopImmediatePropagation() //the pause menu doesn't also open
            if (!event.repeat) levelEditor.run("timeStop")
            return
        }
        if (!combo.includes("mod+") && Object.values(input.key).includes(event.code)) return //a key the player set for the game, like jump, stays a game key
        for (const name of Object.keys(levelEditor.commands)) {
            const keys = levelEditor.commands[name].keys
            if (keys && keys.includes(combo)) {
                event.preventDefault()
                event.stopImmediatePropagation() //game keys don't also run
                levelEditor.run(name)
                return
            }
        }
    },
    unstack(el, also = []) { //power ups spawned in the same spot lag while the game pushes them apart, so a new one moves 25 in a random direction until it has its own spot
        if (levelElements.types[el.type]?.group !== "powerUp" || el.type === "debris") return
        const isTaken = () => levelEditor.data.elements.concat(also).some(other => other !== el && levelElements.types[other.type]?.group === "powerUp" && other.type !== "debris" && other.x === el.x && other.y === el.y)
        const steps = [[25, 0], [-25, 0], [0, 25], [0, -25], [25, 25], [25, -25], [-25, 25], [-25, -25]]
        for (let i = 0; i < 50 && isTaken(); i++) {
            const [dx, dy] = steps[Math.floor(Math.random() * steps.length)]
            levelElements.move(el, dx, dy)
        }
    },
    paste(label, elements, dx, dy) {
        if (!elements.length) return
        const copies = elements.map(original => {
            const el = levelData.copy(original)
            levelElements.move(el, dx, dy, true)
            return el
        })
        for (const el of copies) levelEditor.unstack(el, copies)
        const ids = []
        levelEditor.edit(`${label} ${levelEditor.describe(copies)}`, data => {
            for (const el of copies) ids.push(levelData.add(data, el).id)
            const newIds = new Map(elements.map((original, i) => [original.id, ids[i]])) //a copied button and door stay linked to each other, not to the originals
            const newGroups = new Map() //copies of a group are their own group
            for (const el of copies) {
                for (const key of levelElements.refKeys(el)) if (newIds.has(el[key])) el[key] = newIds.get(el[key])
                if (el.edited?.names) {
                    el.edited.names = Object.fromEntries(Object.entries(el.edited.names).map(([id, name]) => [newIds.get(Number(id)) ?? id, name]))
                }
                if (el.group) {
                    if (!newGroups.has(el.group)) newGroups.set(el.group, levelEditor.newGroupId(data))
                    el.group = newGroups.get(el.group)
                }
            }
            return ids
        })
        levelEditor.select(ids)
    },
    async load(arg) { //"local:name" opens a local level, "written:name" and "more:name" copy a written level into a new local level
        const split = arg.indexOf(":")
        const source = arg.slice(0, split)
        const name = arg.slice(split + 1)
        if (source === "local") {
            if (name !== levelEditor.data.name && levelData.store.has(name)) levelEditor.setData(levelData.store.get(name))
            return
        }
        const list = document.querySelector('#level-editor-left [data-section="load-written"]') //the "levels" list closes after a pick, like a dropdown
        if (list) list.open = false
        const open = levelEditor.openSections()
        open["load-written"] = false //now, the toggle event comes later than a redraw from setData()
        levelEditor.remember("levelEditorSections", open)
        try {
            if (source === "more") await level.loadMoreLevels()
            levelEditor.flush()
            const data = levelData.capture(name)
            levelEditor.setData(data)
            simulation.inGameConsole(`<span class='color-var'>levelData</span>.capture(<span class='color-text'>"${name}"</span>) <em>//as ${data.name}</em>`)
        } catch (error) {
            console.error(error)
            simulation.inGameConsole(`<em>//couldn't load ${name}</em>`)
            levelEditor.restart() //capture cleared the world
        }
    },

    //*********************************************************************
    // drawing, runs each cycle as an ephemera, after the map is drawn
    //*********************************************************************
    colors: {
        select: "rgb(0,170,255)",
        pick: "rgb(255,120,0)",
        hover: "rgba(0,170,255,0.6)",
        guide: "rgba(106,102,152,0.6)", //lavender, cyan is only for selected
        grid: "rgba(90,85,150,0.1)", //lavender gray lines, like the panels' on
        axis: "rgba(106,102,152,0.45)",
        snap: "rgba(214,40,140,0.85)", //smart snap guides, magenta so they don't look like the selection
        fix: "#c62a2a", //the analysis' colors, the same as --le-fix, --le-warn, and --le-ok in style.css
        warn: "#c26a00",
        ok: "#2f8a55",
    },
    frame() {
        levelEditor.applyTimeScale()
        if (levelEditor.isFullTest && levelEditor.clearRun && !simulation.paused) {
            levelEditor.clearRun.cycles++ //full test's time, it's always 1×
            levelEditor.clearRun.usedAutopilot ||= autopilot.isOn
            levelEditor.clearRun.usedTesting ||= simulation.testing //T still works in full test, it makes the clear assisted
        }
        if (!levelEditor.isActive || levelEditor.isFullTest) return //JS test looks like a run
        if (levelEditor.debugDraw.size) levelEditor.drawDebug()
        const point = levelEditor.mouse()
        const drag = levelEditor.drag
        const hover = drag || levelEditor.pathDraw || levelEditor.picking?.isSpot || !levelEditor.isMouseOnCanvas ? null : levelEditor.elementAt(point, !!levelEditor.picking && !levelEditor.picking.isLink)
        levelEditor.hoverId = hover ? hover.id : null
        if (levelEditor.picking?.isSpot) {
            if (levelEditor.isMouseOnCanvas) levelEditor.drawSpotPreview(point)
        } else if (levelEditor.picking) { //what can be picked, and the one under the mouse
            for (const el of levelEditor.data.elements) if (levelEditor.canPick(el)) levelEditor.outline(el, levelEditor.colors.pick, el === hover ? 3 : 1.5, el === hover ? [] : [6, 4])
        }
        if (levelEditor.isGridShown) levelEditor.drawGrid()
        if (levelEditor.isCamera) { //where the player drops when ghost mode ends, the middle of the view, red when that's inside the map and the player would stay where it was
            const to = levelEditor.viewCenter()
            ctx.beginPath()
            ctx.arc(to.x, to.y, 30, 0, 2 * Math.PI)
            ctx.setLineDash([6, 6])
            ctx.lineWidth = levelEditor.px(1.5)
            ctx.strokeStyle = Matter.Query.point(map, to).length ? "rgba(255,0,60,0.5)" : "rgba(0,0,0,0.35)"
            ctx.stroke()
            ctx.setLineDash([])
        }
        levelEditor.drawGuides()
        levelEditor.drawLights()
        levelEditor.drawProblems()
        if (hover && !levelEditor.selection.includes(hover.id)) {
            levelEditor.outline(hover, levelEditor.colors.hover, 1.5)
            if (hover.group) for (const el of levelEditor.data.elements) if (el.group === hover.group && el !== hover) levelEditor.outline(el, levelEditor.colors.hover, 1.5, [6, 4]) //the rest of its group, dashed, they select together
        }
        const isDragging = drag && (drag.kind === "move" || drag.kind === "handle" || drag.kind === "vertex" || drag.kind === "curveHandle")
        for (const el of levelEditor.selected()) levelEditor.outline(el, levelEditor.colors.select, 3, isDragging ? [9, 5] : []) //thick, so it shows on the dark map
        if (drag && drag.kind === "curveHandle") {
            const el = levelEditor.vertexDragCopy(drag)
            levelEditor.outline(el, levelEditor.colors.select, 2, [], "rgba(0,170,255,0.15)")
            levelEditor.drawVertices(el)
        } else if (drag && drag.kind === "vertex") {
            const { error } = levelEditor.vertexPreview(drag)
            levelEditor.outline(levelEditor.vertexDragCopy(drag), error ? levelEditor.colors.fix : levelEditor.colors.select, 2, [], error ? "rgba(255,0,0,0.15)" : "rgba(0,170,255,0.15)")
            if (error) { //on a light box so it shows over the map
                const x = point.x + levelEditor.px(14)
                const y = point.y + levelEditor.px(22)
                ctx.font = `${levelEditor.px(12)}px monospace`
                ctx.textAlign = "left" //other drawing can leave it centered
                ctx.textBaseline = "alphabetic"
                ctx.fillStyle = "rgba(255,255,255,0.85)"
                ctx.fillRect(x - levelEditor.px(3), y - levelEditor.px(12), ctx.measureText(error).width + levelEditor.px(6), levelEditor.px(16))
                ctx.fillStyle = levelEditor.colors.fix
                ctx.fillText(error, x, y)
            }
        } else if (isDragging) {
            for (const el of levelEditor.dragPreview(drag)) {
                levelEditor.outline(el, levelEditor.colors.select, 2, [], "rgba(0,170,255,0.15)")
                if (drag.handle === "aim") levelElements.types[el.type].overlay(el) //the arrow follows the mouse
            }
        } else if (levelEditor.vertexElement()) {
            levelEditor.drawVertices(levelEditor.vertexElement())
        } else if (levelEditor.selection.length === 1) {
            levelEditor.drawHandles(levelEditor.selected()[0])
        }
        if (drag && (drag.kind === "draw" || drag.kind === "box")) levelEditor.drawDragRect(drag)
        if (levelEditor.pathDraw && levelEditor.pathDraw.points.length) levelEditor.drawPathPreview()
        const palette = levelEditor.paletteDrag
        if (palette && palette.isDragging && levelEditor.isMouseOnCanvas) { //where an add button being dragged would go
            const made = levelEditor.creation(palette.command, palette.arg, point)
            if (made) for (const el of made.elements) levelEditor.outline(el, levelEditor.colors.select, 2, [6, 4], "rgba(0,170,255,0.15)")
        }
        if (drag && drag.kind === "measure") levelEditor.measure.end = levelEditor.smartPoint(point, drag)
        if (drag) levelEditor.drawSnapGuides(drag)
        if (levelEditor.measure) levelEditor.drawMeasure(levelEditor.measure)
        if (levelEditor.isMouseOnCanvas) levelEditor.drawLabel(point)
        if (hover && !drag && levelEditor.problems.has(hover.id)) levelEditor.drawTip(point, levelEditor.problems.get(hover.id))
        levelEditor.updateStatusMouse(point)
        levelEditor.drawMinimap()
        levelEditor.drawSelectionMap()
    },
    //*********************************************************************
    // simulation menu, measure tool, and physics numbers
    //*********************************************************************
    debugLayers: [ //[name, tooltip], drawn over the level by drawDebug(), in the order of their buttons
        ["bounds", "each body's axis aligned bounding box, it stretches with velocity, and its center of mass and angle"],
        ["wireframe", "every body's outline, map, blocks, mobs, the player, power ups, and bullets, and every constraint, its two points and the line between them"],
        // ["constraints", "every Matter constraint, its two points and the line between them"], //wireframe draws constraints now, see drawDebug()
        // ["centers", "each body's center of mass and angle"], //bounds draws centers now, see drawDebug()
        ["collisions", "contact points between bodies touching this frame, bigger dots are pushing or hitting harder"],
    ],
    applyTimeScale() { //slow motion and 2× time are simulation.speed, stopped is the game's time stop
        const isOn = levelEditor.isActive && !levelEditor.isFullTest
        const isStopped = isOn && levelEditor.isTimeStopped
        const scale = isOn && !isStopped ? levelEditor.timeScale : 1
        if (isStopped) {
            m.immuneCycle = m.cycle + 10 //like m.timeStop(), nothing hurts while it's stopped
            m.freezeTime()
            levelEditor.isTimeFrozen = true
        } else if (levelEditor.isTimeFrozen) {
            levelEditor.isTimeFrozen = false
            m.wakeCheck()
        }
        if (scale !== 1) {
            simulation.speed = scale
            levelEditor.isTimeScaled = true
        } else if (levelEditor.isTimeScaled) { //only undo its own speed
            levelEditor.isTimeScaled = false
            simulation.speed = 1
        }
    },
    drawDebug() {
        const layers = levelEditor.debugDraw
        const bodies = Composite.allBodies(engine.world)
        const width = levelEditor.px(1)
        if (layers.has("bounds")) {
            ctx.beginPath()
            for (const who of bodies) ctx.rect(who.bounds.min.x, who.bounds.min.y, who.bounds.max.x - who.bounds.min.x, who.bounds.max.y - who.bounds.min.y)
            ctx.lineWidth = width
            ctx.strokeStyle = "rgba(255,0,200,0.35)"
            ctx.stroke()
        }
        if (layers.has("wireframe")) {
            ctx.beginPath()
            for (const who of bodies) {
                for (let i = who.parts.length > 1 ? 1 : 0; i < who.parts.length; i++) {
                    const v = who.parts[i].vertices
                    ctx.moveTo(v[0].x, v[0].y)
                    for (let j = 1; j < v.length; j++) ctx.lineTo(v[j].x, v[j].y)
                    ctx.lineTo(v[0].x, v[0].y)
                }
            }
            ctx.lineWidth = width
            ctx.strokeStyle = "rgba(0,200,120,0.9)"
            ctx.stroke()
        }
        if (layers.has("bounds")) { //centers, the old centers layer is part of bounds now
            ctx.beginPath()
            for (const who of bodies) {
                const r = levelEditor.px(3)
                ctx.moveTo(who.position.x + r, who.position.y)
                ctx.arc(who.position.x, who.position.y, r, 0, 2 * Math.PI)
                ctx.moveTo(who.position.x, who.position.y)
                ctx.lineTo(who.position.x + levelEditor.px(12) * Math.cos(who.angle), who.position.y + levelEditor.px(12) * Math.sin(who.angle))
            }
            ctx.lineWidth = width
            ctx.strokeStyle = "rgba(0,0,0,0.7)"
            ctx.stroke()
        }
        if (layers.has("wireframe")) { //constraints, the old constraints layer is part of wireframe now, it shows ones from code too
            ctx.beginPath()
            for (const c of Composite.allConstraints(engine.world)) {
                const a = c.isJoint ? Matter.Joint.pointA(c) : c.bodyA ? Vector.add(c.bodyA.position, c.pointA) : c.pointA
                const b = c.isJoint ? Matter.Joint.pointB(c) : c.bodyB ? Vector.add(c.bodyB.position, c.pointB) : c.pointB
                ctx.moveTo(a.x, a.y)
                for (const p of c.over || []) ctx.lineTo(p.x, p.y) //a rope's bends
                ctx.lineTo(b.x, b.y)
                ctx.moveTo(a.x + levelEditor.px(3), a.y)
                ctx.arc(a.x, a.y, levelEditor.px(3), 0, 2 * Math.PI)
                ctx.moveTo(b.x + levelEditor.px(3), b.y)
                ctx.arc(b.x, b.y, levelEditor.px(3), 0, 2 * Math.PI)
            }
            ctx.lineWidth = levelEditor.px(1.5)
            ctx.strokeStyle = "rgba(120,0,255,0.8)"
            ctx.stroke()
        }
        if (layers.has("collisions")) {
            ctx.beginPath()
            for (const pair of engine.pairs.list) {
                if (!pair.isActive) continue
                const r = levelEditor.px(2.5) * levelEditor.contactSize(pair.impulse)
                for (const support of pair.collision.supports) {
                    ctx.moveTo(support.x + r, support.y)
                    ctx.arc(support.x, support.y, r, 0, 2 * Math.PI)
                }
            }
            ctx.fillStyle = "rgba(255,0,0,0.9)"
            ctx.fill()
        }
    },
    contactSize(impulse) { //scales a contact's dot by its force, 1 is the player standing still in normal gravity, landing a full jump is about 30 times that and reaches 6
        const standing = 5 * simulation.gDefault * simulation.delta ** 2 //the player's mass is 5
        const force = impulse / standing
        return Math.max(1 / 3, Math.min(6, force ** (force > 1 ? 0.54 : 1 / 3))) //lighter contacts shrink slower than harder ones grow
    },
    jumpReach() { //how high and far the player jumps, measured in headless Chrome on flat ground: 390 high standing, 570 long running at full speed
        const force = (m.jumpForce / 0.42) * (5 / player.mass) //tech and field changes, the jump's starting speed goes with it
        const gravity = levelEditor.data.gravity || 1
        return { height: 390 * force * force / gravity, distance: 570 * force / gravity }
    },
    canReach(start, end) { //could a jump from standing at start land at end, as high as a jump goes for half its distance, then falling
        const { height, distance } = levelEditor.jumpReach()
        const across = Math.abs(end.x - start.x)
        const reach = across <= distance / 2 ? height : height * (1 - ((across - distance / 2) / (distance / 2)) ** 2)
        return start.y - end.y <= reach
    },
    drawMeasure({ start, end }) { //the ruler, its numbers, and the jump arc from its start
        const px = levelEditor.px
        const { height, distance } = levelEditor.jumpReach()
        const isReach = levelEditor.canReach(start, end)
        ctx.lineWidth = px(1.5)
        ctx.strokeStyle = levelEditor.colors.guide
        ctx.setLineDash([px(6), px(5)])
        ctx.beginPath() //how far a jump reaches both ways: as high as a jump goes for half its distance, then falling, past where it lands
        const reach = across => across <= distance / 2 ? height : height * (1 - ((across - distance / 2) / (distance / 2)) ** 2)
        for (const side of [-1, 1]) {
            for (let i = 0; i <= 40; i++) {
                const across = 1.5 * distance * i / 40
                const x = start.x + side * across
                const y = start.y - reach(across)
                if (i === 0) ctx.moveTo(x, y)
                else ctx.lineTo(x, y)
            }
        }
        ctx.stroke()
        ctx.setLineDash([])
        ctx.beginPath() //the ruler
        ctx.moveTo(start.x, start.y)
        ctx.lineTo(end.x, end.y)
        ctx.lineWidth = px(2)
        ctx.strokeStyle = isReach ? levelEditor.colors.ok : levelEditor.colors.fix
        ctx.stroke()
        for (const p of [start, end]) {
            ctx.beginPath()
            ctx.arc(p.x, p.y, px(4), 0, 2 * Math.PI)
            ctx.fillStyle = "#fff"
            ctx.fill()
            ctx.stroke()
        }
        const f = levelEditor.formatValue
        const dx = end.x - start.x
        const dy = end.y - start.y
        const lines = [
            `dx ${f(dx)}  dy ${f(dy)}  d ${f(Number(Math.hypot(dx, dy).toFixed(1)))}  θ ${f(Number((Math.atan2(-dy, dx) * 180 / Math.PI).toFixed(1)))}°`,
            `jump ≈${Math.round(height)} up  ≈${Math.round(distance)} across  ${isReach ? "reach ✓" : "reach ✗"}`,
        ]
        ctx.font = `${px(12)}px monospace`
        ctx.textAlign = "left"
        ctx.textBaseline = "alphabetic"
        const width = Math.max(...lines.map(line => ctx.measureText(line).width))
        const screenX = (end.x + m.transX - canvas.width2) * simulation.zoom + canvas.width2
        const x = screenX + (width + px(20)) * simulation.zoom < canvas.width - 300 ? end.x + px(10) : end.x - px(10) - width //left of the end near the inspector
        const y = end.y - px(10)
        ctx.fillStyle = "rgba(255,255,255,0.85)"
        ctx.fillRect(x - px(4), y - px(13), width + px(8), px(36))
        ctx.fillStyle = "#000"
        ctx.fillText(lines[0], x, y)
        ctx.fillStyle = isReach ? levelEditor.colors.ok : levelEditor.colors.fix
        ctx.fillText(lines[1], x, y + px(16))
    },
    stepDiff(index) { //what a history step changed, for its tooltip
        const steps = levelEditor.history.steps
        if (index === 0 || !steps[index - 1]) return "the level as it was opened"
        const lines = levelEditor.diffLines(JSON.parse(steps[index - 1].json), JSON.parse(steps[index].json))
        return lines.length > 12 ? lines.slice(0, 12).concat(`… ${lines.length - 12} more`).join("\n") : lines.join("\n") || "no change"
    },
    diffLines(before, after) { //what's different between two copies of a level, like #4.width 100 → 150, not names or code names, they're bookkeeping
        const isBookkeeping = key => key === "name" || key === "codeName" || key === "codeNameCounts" || key === "nextId"
        const short = value => {
            const text = Array.isArray(value) ? `[${value.length}]` : JSON.stringify(value)
            return text === undefined ? "-" : text.length > 24 ? text.slice(0, 23) + "…" : text
        }
        const lines = []
        for (const key of Object.keys({ ...before, ...after })) { //level properties
            if (key === "elements" || isBookkeeping(key)) continue
            if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) lines.push(`level.${key} ${short(before[key])} → ${short(after[key])}`)
        }
        const old = new Map(before.elements.map(el => [el.id, el]))
        const now = new Map(after.elements.map(el => [el.id, el]))
        for (const [id, el] of now) {
            const was = old.get(id)
            if (!was) {
                lines.push(`+ ${levelElements.nameOf(el.type)} #${id}`)
                continue
            }
            for (const key of Object.keys({ ...was, ...el })) {
                if (key !== "codeName" && JSON.stringify(was[key]) !== JSON.stringify(el[key])) lines.push(`#${id}.${key} ${short(was[key])} → ${short(el[key])}`)
            }
        }
        for (const [id, el] of old) if (!now.has(id)) lines.push(`- ${levelElements.nameOf(el.type)} #${id}`)
        return lines
    },
    drawLights() { //a small light over each link source and what it runs, green while on, an orange ring while the editor holds it, see forceLink
        const px = levelEditor.px
        const r = px(4.5)
        for (const el of levelEditor.data.elements) {
            const isSource = levelElements.isLinkSource(el)
            if (!isSource && !el.link && !el.orLink) continue
            if (levelEditor.isHidden(el)) continue
            let isOn
            if (isSource) isOn = levelData.sourceState(el.id)
            else if (levelElements.isToggleLink(el)) {
                const runtime = levelData.runtimes.get(el.id)
                isOn = runtime && runtime.latch ? runtime.latch.isOn : el.isStartsOn !== false
            } else {
                const state = levelData.linkState(el, 1) //depth 1 skips its delay line, which would count this as a frame
                isOn = state === null ? null : el.runs === "off" || el.runs === "while off" || (el.type === "map" && el.on === "disappears") ? !state : state
            }
            if (isOn === null) continue
            const b = levelElements.bounds(el)
            const x = b.x + b.width / 2
            const y = b.y - px(10)
            ctx.beginPath()
            ctx.arc(x, y, r, 0, 2 * Math.PI)
            ctx.fillStyle = isOn ? levelEditor.colors.ok : "rgba(255,255,255,0.8)"
            ctx.fill()
            ctx.lineWidth = px(1.5)
            ctx.strokeStyle = levelData.forced.has(el.id) ? levelEditor.colors.pick : "rgba(0,0,0,0.45)"
            ctx.stroke()
        }
    },
    drawProblems() { //what the analysis found, outlined where it is, red to fix, orange to look at
        for (const [id, lines] of levelEditor.problems) {
            const el = levelData.find(levelEditor.data, id)
            if (!el || levelEditor.isHidden(el)) continue
            levelEditor.outline(el, lines.some(line => line.status === "fix") ? levelEditor.colors.fix : levelEditor.colors.warn, 2, [8, 5])
        }
    },
    drawTip(point, lines) { //the analysis lines about the element under the mouse, above it on a light box
        ctx.font = `${levelEditor.px(12)}px monospace`
        ctx.textAlign = "left"
        ctx.textBaseline = "alphabetic"
        const texts = lines.map(line => `${line.status} ${line.label}${line.text ? `, ${line.text}` : ""}`)
        const x = point.x + levelEditor.px(14)
        let y = point.y - levelEditor.px(18) - levelEditor.px(16) * (texts.length - 1)
        const width = Math.max(...texts.map(text => ctx.measureText(text).width))
        ctx.fillStyle = "rgba(255,255,255,0.9)"
        ctx.fillRect(x - levelEditor.px(4), y - levelEditor.px(13), width + levelEditor.px(8), levelEditor.px(16) * texts.length + levelEditor.px(4))
        texts.forEach((text, i) => {
            ctx.fillStyle = lines[i].status === "fix" ? levelEditor.colors.fix : levelEditor.colors.warn
            ctx.fillText(text, x, y)
            y += levelEditor.px(16)
        })
    },
    drawSpotPreview(point) { //dashed boss circle + connector following the cursor while placing spots
        const el = levelData.find(levelEditor.data, levelEditor.picking.id)
        if (!el || !Array.isArray(el.spots)) return
        const p = levelEditor.snapPoint(point)
        const radius = el.type === "secondaryBoss" ? 85 : 80
        const label = levelElements.nameOf(el.type)
        ctx.save()
        ctx.setLineDash([12, 8])
        ctx.beginPath()
        ctx.moveTo(el.x, el.y)
        ctx.lineTo(p.x, p.y)
        ctx.lineWidth = 2
        ctx.strokeStyle = "rgba(160,0,60,0.55)"
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(p.x, p.y, radius, 0, 2 * Math.PI)
        ctx.fillStyle = "rgba(200,0,60,0.12)"
        ctx.fill()
        ctx.stroke()
        ctx.setLineDash([])
        ctx.font = `${el.type === "secondaryBoss" ? 27 : 32}px monospace`
        ctx.textAlign = "center"
        ctx.textBaseline = "middle"
        ctx.fillStyle = "rgba(0,0,0,0.65)"
        ctx.fillText(`${label} ${el.spots.length + 2}`, p.x, p.y)
        ctx.font = `${levelEditor.px(12)}px monospace`
        ctx.textAlign = "left"
        ctx.textBaseline = "alphabetic"
        ctx.fillStyle = "rgba(0,0,0,0.7)"
        ctx.fillText(`${levelEditor.formatValue(p.x)}, ${levelEditor.formatValue(p.y)} · click to place, esc to stop`, p.x + levelEditor.px(14), p.y - levelEditor.px(10))
        ctx.restore()
    },
    drawGrid() {
        let step = levelEditor.grid
        while (step * simulation.zoom < 10) step *= 4 //lines at least 10 pixels apart
        const { x: left, y: top, width, height } = levelEditor.viewBounds()
        const right = left + width
        const bottom = top + height
        ctx.beginPath()
        for (let x = Math.ceil(left / step) * step; x < right; x += step) {
            ctx.moveTo(x, top)
            ctx.lineTo(x, bottom)
        }
        for (let y = Math.ceil(top / step) * step; y < bottom; y += step) {
            ctx.moveTo(left, y)
            ctx.lineTo(right, y)
        }
        ctx.lineWidth = levelEditor.px(1)
        ctx.strokeStyle = levelEditor.colors.grid
        ctx.stroke()
        ctx.beginPath() //0, 0
        ctx.moveTo(0, top)
        ctx.lineTo(0, bottom)
        ctx.moveTo(left, 0)
        ctx.lineTo(right, 0)
        ctx.strokeStyle = levelEditor.colors.axis
        ctx.stroke()
    },
    drawGuides() { //each type's editor only drawing, like how far a platform travels
        ctx.lineWidth = levelEditor.px(1.5)
        ctx.strokeStyle = levelEditor.colors.guide
        ctx.setLineDash([levelEditor.px(6), levelEditor.px(6)])
        for (const el of levelEditor.data.elements) {
            const type = levelElements.types[el.type]
            if (type && type.overlay && !levelEditor.isHidden(el)) type.overlay(el)
        }
        ctx.setLineDash([])
    },
    outline(el, strokeStyle, width, dash = [], fillStyle = "") {
        ctx.beginPath()
        if (el.type === "laser") {
            ctx.moveTo(el.x, el.y)
            ctx.lineTo(el.x2, el.y2)
        } else {
            const points = levelElements.types[el.type]?.outlinePoints?.(el) || levelElements.points(el) //a path's curves
            ctx.moveTo(points[0].x, points[0].y)
            for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y)
            if (!levelElements.isOpen(el)) ctx.closePath()
        }
        if (fillStyle) {
            ctx.fillStyle = fillStyle
            ctx.fill()
        }
        ctx.lineWidth = levelEditor.px(width)
        ctx.strokeStyle = strokeStyle
        ctx.setLineDash(dash.map(levelEditor.px))
        ctx.stroke()
        ctx.setLineDash([])
    },
    drawHandles(el) {
        const size = levelEditor.px(8)
        ctx.beginPath()
        for (const h of levelElements.handles(el)) ctx.rect(h.x - size / 2, h.y - size / 2, size, size)
        ctx.fillStyle = "#fff"
        ctx.fill()
        ctx.lineWidth = levelEditor.px(1.5)
        ctx.strokeStyle = levelEditor.colors.select
        ctx.stroke()
        const turn = levelEditor.rotateHandle(el)
        if (turn) { //round, on a short line from the top
            ctx.beginPath()
            ctx.moveTo(turn.x, turn.y + size / 2)
            ctx.lineTo(turn.x, turn.y + levelEditor.px(28))
            ctx.stroke()
            ctx.beginPath()
            ctx.arc(turn.x, turn.y, size / 2 + levelEditor.px(1), 0, 2 * Math.PI)
            ctx.fill()
            ctx.stroke()
        }
    },
    drawDragRect(drag) {
        const isDraw = drag.kind === "draw"
        const rect = levelEditor.dragRect(drag, isDraw)
        ctx.fillStyle = isDraw ? (levelEditor.drawType === "map" ? "rgba(68,68,68,0.5)" : "rgba(140,140,140,0.5)") : "rgba(0,170,255,0.08)"
        ctx.fillRect(rect.x, rect.y, rect.width, rect.height)
        ctx.lineWidth = levelEditor.px(1.5)
        ctx.strokeStyle = levelEditor.colors.select
        ctx.setLineDash(isDraw ? [] : [levelEditor.px(5), levelEditor.px(5)])
        ctx.strokeRect(rect.x, rect.y, rect.width, rect.height)
        ctx.setLineDash([])
    },
    drawSnapGuides(drag) { //what the drag lined up with, see snapGuides()
        let b
        if (drag.kind === "move" || (drag.kind === "handle" && drag.handle !== "rotate" && drag.handle !== "aim")) b = levelElements.unionBounds(levelEditor.dragPreview(drag))
        else if (drag.kind === "draw") b = levelEditor.dragRect(drag)
        else if (drag.kind === "vertex") b = { ...levelEditor.vertexPreview(drag).points[drag.index], width: 0, height: 0 }
        else if (drag.kind === "measure") b = { ...levelEditor.measure.end, width: 0, height: 0 }
        else return
        const lines = levelEditor.snapGuides(drag, b)
        if (!lines.length) return
        const pad = levelEditor.px(12) //a little past both ends
        ctx.beginPath()
        for (const line of lines) {
            if (line.axis === "x") {
                ctx.moveTo(line.value, line.from - pad)
                ctx.lineTo(line.value, line.to + pad)
            } else {
                ctx.moveTo(line.from - pad, line.value)
                ctx.lineTo(line.to + pad, line.value)
            }
        }
        ctx.lineWidth = levelEditor.px(1)
        ctx.strokeStyle = levelEditor.colors.snap
        ctx.setLineDash([levelEditor.px(4), levelEditor.px(3)])
        ctx.stroke()
        ctx.setLineDash([])
    },
    drawLabel(point) { //snapped position by the mouse, and the size of a rect being drawn
        const drag = levelEditor.drag
        let text
        if (drag && drag.kind === "draw") {
            const rect = levelEditor.dragRect(drag)
            text = `${rect.width} × ${rect.height}`
        } else if (drag && drag.kind === "vertex") {
            const p = levelEditor.smartPoint(point, drag)
            text = `${levelEditor.formatValue(p.x)}, ${levelEditor.formatValue(p.y)}`
        } else if (drag && drag.kind === "handle" && drag.handle === "rotate") {
            text = `${levelEditor.dragTurn(drag)}°`
        } else if (drag && drag.kind === "handle" && drag.handle === "aim") {
            text = `${levelEditor.dragPreview(drag)[0].angle}°`
        } else if (drag && (drag.kind === "move" || drag.kind === "handle")) {
            const el = levelEditor.dragPreview(drag)[0]
            const f = levelEditor.formatValue
            const p = levelEditor.smartPoint(point, drag)
            text = el.width !== undefined && !el.vertices ? `${f(el.x)}, ${f(el.y)}  ${f(el.width)} × ${f(el.height)}` : drag.kind === "handle" ? `${f(p.x)}, ${f(p.y)}` : `${f(el.x)}, ${f(el.y)}`
        } else { //where the mouse is shows in the status bar
            return
        }
        ctx.font = `${levelEditor.px(12)}px monospace`
        ctx.textAlign = "left" //other drawing can leave it centered
        ctx.textBaseline = "alphabetic"
        ctx.fillStyle = "rgba(0,0,0,0.7)"
        ctx.fillText(text, point.x + levelEditor.px(14), point.y - levelEditor.px(10))
    },

    //*********************************************************************
    // panels, the left one has tools and menus, the right one shows what's selected
    // add a menu to the left panel by adding to levelEditor.sections
    //*********************************************************************
    sections: [ //{ id, title, isClosed, render() }, without a title it's always shown, with one it can be folded, isClosed starts it folded
        {
            id: "load",
            title: "load",
            note: () => levelEditor.storageText(), //how much of localStorage is used, on the right of its title
            render: () => `<div class="le-load-box"><div class="le-load" data-load-local></div></div>
                <div class="le-load-box"><div class="le-grid le-sixths le-flush-x">${levelEditor.button("newLevel", "new", "", false, undefined, { className: "le-third" })}${levelEditor.button("importLevel", "import text", "", false, undefined, { className: "le-third" })}${levelEditor.button("openFile", "import file", "", false, undefined, { className: "le-third" })}${levelEditor.button("duplicateLevel", "fork", "", false, undefined, { className: "le-third" })}${levelEditor.button("pool", levelEditor.isInPool() ? "in level pool" : "+ level pool", "", levelEditor.isInPool(), levelEditor.data.isTraining ? "only progression levels go in the level pool, training levels are in the title page's training menu" : undefined, { className: "le-third", disabled: levelEditor.data.isTraining })}${levelEditor.button("code", "export", "", false, undefined, { className: "le-third" })}</div>
                <div class="le-load-bottom"><div class="le-load" data-load-written></div><a class="le-button le-site-link" href="https://whyisthisnotavalable.github.io/n-vote/" target="_blank" rel="noopener" title="n-vote, a fan site for n-gon maps: upload your export, download other players' maps, and rate them. import a download here to play it, maps are javascript, so only run ones you trust"><span class="site-link-name">n-vote</span><span class="le-site-note">upload, download</span></a></div></div>`, //two boxes with the panel's gray between them: the local levels, then the buttons, then the local levels, then new, import, the pool, and export, then the written levels, filled in when it opens, see renderLoadList(), with the fan site for sharing levels on the same row as its title
        },
        {
            id: "simulation",
            title: "simulation",
            render: () => { //quick test plays the elements, full test plays the export javascript like a run, the settings it ignores are grayed out while it runs
                const isExport = levelEditor.isFullTest
                const exportNote = isExport ? ", full test ignores this" : ""
                const play = `<svg class="le-play" viewBox="0 0 12 12" aria-hidden="true"><polygon points="2.5,1.5 10.5,6 2.5,10.5"/></svg>` //green outlines, so it doesn't look like a menu's arrow
                const stop = `<svg class="le-stop" viewBox="0 0 12 12" aria-hidden="true"><rect x="1.5" y="1.5" width="9" height="9"/></svg>` //as big as play
                //quick test, off for now, it may come back, it went under the top row:
                //<div class="le-grid le-two le-run le-flush-x">${levelEditor.button("test", levelEditor.isTesting ? `${stop} stop` : `${play} quick test`, "", levelEditor.isTesting)}${levelEditor.button("fullTest", isExport ? `${stop} stop` : `${play} full test`, "", isExport)}</div>
                //and guns, after invincible, full test always gives every gun now: ${levelEditor.button("testGuns", "guns", "", levelEditor.isTestGuns, "start full test with every gun and full ammo, changing this restarts the test")}
                //and mobs, only quick test used it, the last button after guns: ${levelEditor.button("testSpawning", "mobs", "", levelEditor.isTestSpawning || isExport, `quick test spawns mobs and power ups${isExport ? ", full test always does" : ""}`, { disabled: isExport })}
                return `<div class="le-grid le-two le-test-settings le-flush-x le-flush-top">${levelEditor.button("seedInspector", "seed inspector", "", typeof seedRng !== "undefined" && seedRng.isInspectorOpen(), undefined, { className: "le-run" })}${levelEditor.button("fullTest", `<span class="le-run-label">${isExport ? `${stop} stop` : `${play} test`}</span>${levelEditor.keyCap("fullTest")}`, "", isExport, undefined, { className: "le-run" })}</div>
            ${isExport ? `<div class="le-grid le-one le-flush-x">${levelEditor.button("testAutopilot", "autopilot", "", autopilot.isRequested())}</div>` : ""}
            <div class="le-grid le-sixths le-flush-x">${levelEditor.debugLayers.map(([name, tip]) => levelEditor.button("debugDraw", name, name, levelEditor.debugDraw.has(name), tip + exportNote, { disabled: isExport, className: "le-third" })).join("")}${levelEditor.button("experiment", "experiment", "", false, levelEditor.loadoutTip(), { className: "le-half" })}${levelEditor.button("invincible", "invincible", "", levelEditor.isInvincible, "the player takes no damage, in test too, the health bars hide", { className: "le-half" })}</div>
            <div class="le-grid le-time le-flush-x le-flush-bottom">${[0.1, 0.5, 1, 2].map(scale => levelEditor.button("timeScale", `${scale}×`, scale, !levelEditor.isTimeStopped && levelEditor.timeScale === scale, `game speed${exportNote}`, { disabled: isExport })).join("")}${levelEditor.button("timeStop", `<span class="le-run-label">pause</span><span class="pause-hint le-key-cap"><strong class="key-input-train" data-control-key="pause">${input.cleanKeyText(input.key.pause)}</strong></span>`, "", levelEditor.isTimeStopped, `everything but the player freezes, you can still edit, this again or a speed starts it${exportNote}`, { disabled: isExport })}</div>`
            },
        },
        {
            id: "add",
            title: "add",
            render: () => { //spots, a boss, and a 2nd boss are all a level needs for mobs, and starting, random, and debris for power ups, they show the power ups they can be
                const main = { startingPowerUps: ["gun", "tech", "ammo", "heal"], randomPowerUp: ["heal", "ammo"], debris: ["block", "heal", "ammo"] }
                return `<div class="le-add-box">
                        <div class="le-shapes le-flush-x">${levelElements.presets.map((preset, i) => (i === 6 ? levelEditor.button("drawType", levelEditor.keyCap("drawType"), "", false, levelEditor.tip("drawType"), { className: "le-shape le-draw-type" }) : "") + levelEditor.button("preset", levelEditor.shapeIcon(preset.name), preset.name, false, levelEditor.shapeTip(preset.name), { className: "le-shape" })).join("")}</div>
                        <div class="le-grid le-tall le-flush-x">${["mobSpot", "boss", "secondaryBoss"].map(name => levelEditor.addButton(name, `${levelElements.types[name].label}<br>${levelEditor.mobExamplesHtml(name)}`)).join("")}</div>
                        <div class="le-grid le-tall le-flush-x">${Object.entries(main).map(([name, orbs]) => levelEditor.addButton(name, `${levelElements.types[name].label}<br><span class="le-options">[${orbs.map(levelEditor.orb).join("")}]</span>`)).join("")}</div>
                        <div class="le-shapes le-draws le-flush-x">${levelEditor.recentAddsHtml()}</div>
                    </div>
                    <div class="le-add-box" data-add-lists>${levelEditor.addLists()}</div>`
            },
        },
        {
            id: "explorer",
            title: "explorer",
            isClosed: true,
            render: () => `<div class="le-explore-head"><input class="le-explore-search" data-explore-search value="${levelEditor.escape(levelEditor.exploreSearch)}" placeholder="search" title="search by type, #id, or position" spellcheck="false" autocomplete="off"><span class="le-explore-col" title="${levelEditor.escape(levelEditor.tip("hide"))}">hide</span><span class="le-explore-col" title="${levelEditor.escape(levelEditor.tip("lock"))}">lock</span></div>
                <div class="le-explorer" data-explorer>${levelEditor.explorerHtml()}</div>`,
        },
        // { //the help menu, off for now, levelEditor.help and helpHtml() are kept for when it comes back
        //     id: "help",
        //     title: "help",
        //     isClosed: true,
        //     render: () => levelEditor.helpHtml(),
        // },
    ],
    openPanel(name, text, html, mode = "") { //the code panel in the middle of the screen, html shows instead of the text when there is some, copy always copies the text, mode "import" is a box to paste into, "code" edits a code element, "confirm" is the import warning
        levelEditor.fileRequest++
        const panel = document.getElementById("level-editor-code")
        const isConfirm = mode === "confirm"
        if (!isConfirm && mode !== "import") levelEditor.pendingImport = null //back keeps it for the import box
        const textarea = panel.querySelector("textarea")
        const report = panel.querySelector(".le-report")
        panel.querySelector(".le-panel-error")?.remove() //the last code's error
        textarea.value = text
        textarea.parentElement.hidden = !!html //the box and its colors
        textarea.hidden = !!html
        levelEditor.colorPanel()
        const isImport = mode === "import"
        const isEditable = isImport || mode === "code"
        textarea.readOnly = !isEditable
        textarea.placeholder = isImport ? "paste a level's javascript, like export JS writes" : ""
        report.hidden = !html
        report.innerHTML = html || ""
        const nameEl = panel.querySelector("[data-code-name]")
        nameEl.textContent = name
        nameEl.hidden = !name
        panel.querySelector('[data-command="copyPanel"]').hidden = isEditable || isConfirm || !html
        panel.querySelector('[data-command="downloadPanel"]').hidden = isEditable || !!html
        panel.querySelector('[data-command="importText"]').hidden = !isImport
        panel.querySelector('[data-command="applyCode"]').hidden = mode !== "code"
        panel.querySelector('[data-command="codeNext"]').hidden = true //setCodeFocus() shows it
        for (const command of ["importBack", "importNoCode", "importRun"]) panel.querySelector(`[data-command="${command}"]`).hidden = !isConfirm
        levelEditor.closeSeedInspector()
        panel.classList.add("le-open")
        report.scrollTop = 0
        if (isEditable) {
            textarea.focus()
            textarea.setSelectionRange(0, 0) //from the top
            textarea.scrollTop = 0
        }
    },
    seedForecast(seed) { //what a seed does for this map in tests and training runs (level.withSeed()), not a whole run, see seedRng.inspectMap()
        const data = levelEditor.data
        return seedRng.inspectMap(seed, { isTraining: data.isTraining, isEditor: true, depth: levelData.testLevelsCleared(data), mobTier: data.mobTier, loadout: data.loadout, elements: data.elements })
    },
    updateSeedInspectorButton() {
        const btn = document.querySelector?.('#level-editor-left [data-command="seedInspector"]')
        if (btn) btn.classList?.toggle?.("le-on", typeof seedRng !== "undefined" && seedRng.isInspectorOpen())
    },
    closeSeedInspector(commit = true) {
        if (typeof seedRng !== "undefined" && seedRng.isInspectorOpen()) seedRng.closeInspector(commit)
    },
    refreshSeedInspector() { //keep the open seed inspector in sync when undo/redo, mobTier, testLevelsCleared, training/progression, loadout, or boss spots change
        if (typeof seedRng !== "undefined") seedRng.refreshInspector?.()
    },
    openSeedInspector(seedText) { //shared #seed-inspector popover, scoped to this map's seed and map forecast
        const data = levelEditor.data
        if (!data || typeof seedRng === "undefined") return
        const initial = String((seedText !== undefined && seedText !== null && seedText !== "" ? seedText : data.seed) ?? "").trim()
        const commit = value => {
            const trimmed = String(value ?? "").trim()
            if (levelEditor.data && levelEditor.data.seed !== trimmed) {
                levelEditor.setLevelProp("seed", trimmed)
            }
        }
        seedRng.openInspector(initial, {
            placeholder: "random",
            showPrevious: false,
            title: "seedInspector",
            note: "// tests &amp; training",
            noteTitle: "for tests and training runs, not progression runs",
            generateTitle: "generate a new random seed for this level",
            clearTitle: "clear the level's seed so it starts random",
            getValue: () => levelEditor.data?.seed ?? "",
            getReport: trimmed => trimmed ? levelEditor.seedForecast(trimmed) : null,
            onCommit: commit, //one undo step per edit, not per keystroke
            onOpen: () => levelEditor.updateSeedInspectorButton(),
            onClose: () => levelEditor.updateSeedInspectorButton(),
        })
    },
    confirmImport(parts) { //the import warning: a pasted level's javascript doesn't run until the player reads it and says so, levelEditor.pendingImport is the level
        const flags = levelData.codeFlags(parts.map(part => part.code).join("\n"))
        const html = `<div class="le-import-warning">this level has javascript, it can do anything a web page can, only run code from people you trust</div>`
            + (flags.length ? `<div class="le-import-flags">look closely at what it does with ${flags.map(flag => `<code>${levelEditor.escape(flag)}</code>`).join(", ")}</div>` : "")
            + parts.map(part => `<div class="le-report-section">${levelEditor.escape(part.where)}</div><pre class="le-import-code">${levelEditor.highlight(part.code)}</pre>`).join("")
        levelEditor.openPanel("import level: run its javascript?", "", html, "confirm")
    },
    importData(imported, note = "") { //imports always get their own local level, the open level is saved first
        const data = levelData.normalize(levelData.copy(imported))
        data.name = levelData.freeName(data.name || "imported")
        levelEditor.setData(data)
        simulation.inGameConsole(`<em>//imported ${data.elements.length} elements as ${levelEditor.escape(data.name)}${note}</em>`)
    },
    //*********************************************************************
    // the code panel shows the whole level as one piece of javascript, opened at what it's for, see levelData.codeLines() and levelData.splitCode()
    //*********************************************************************
    whole: null, //the open panel, { base: the lines it opened from, text, focus: an element's id or "level", ranges: [{ start, end }] its lines, rangeIndex }
    codeDraft: null, //{ text: what the code was, draft: what was typed }, closing keeps what wasn't applied
    openWholeCode(focus) {
        const panel = document.getElementById("level-editor-code")
        const base = levelData.codeLines(levelEditor.data, true)
        const text = base.map(line => line.text).join("\n")
        const draft = levelEditor.codeDraft?.text === text ? levelEditor.codeDraft.draft : text
        levelEditor.codeDraft = null
        levelEditor.codeEditing = "whole"
        levelEditor.openPanel(`${levelData.functionName(levelEditor.data.name)}()`, draft, "", "code")
        levelEditor.whole = { base, text, focus, ranges: [], rangeIndex: 0, lines: draft.split("\n") }
        levelEditor.setCodeFocus(draft)
        panel.querySelector("textarea").focus()
        levelEditor.jumpToLine(levelEditor.whole.ranges[0]?.start ?? levelEditor.levelCodeLine(base))
    },
    levelCodeLine: base => Math.max(0, base.findIndex(line => line.text.trim() === "//level code") + 1),
    setCodeFocus(text) { //which lines are what the panel opened for, where they are in text
        const whole = levelEditor.whole
        const match = levelData.diffLines(whole.base.map(line => line.text), text.split("\n"))
        const ranges = []
        match.forEach((at, line) => {
            if (at === -1 || whole.base[at].owner !== whole.focus) return
            const last = ranges[ranges.length - 1]
            if (last && last.end === line) last.end = line + 1
            else ranges.push({ start: line, end: line + 1 })
        })
        whole.ranges = ranges
        whole.rangeIndex = 0
        whole.lines = text.split("\n")
        document.querySelector('#level-editor-code [data-command="codeNext"]').hidden = ranges.length < 2
    },
    trackCodeFocus(text) { //its lines stay marked as typing moves them, called on each input
        const whole = levelEditor.whole
        if (!whole) return
        const before = whole.lines
        const after = text.split("\n")
        let start = 0
        while (start < before.length && start < after.length && before[start] === after[start]) start++
        let tail = 0
        while (tail < before.length - start && tail < after.length - start && before[before.length - 1 - tail] === after[after.length - 1 - tail]) tail++
        const changedEnd = before.length - tail
        const delta = after.length - before.length
        for (const range of whole.ranges) {
            if (range.end <= start) continue
            if (range.start >= changedEnd) {
                range.start += delta
                range.end += delta
            } else {
                range.end = Math.max(range.start + 1, range.end + delta)
            }
        }
        whole.lines = after
    },
    jumpToLine(line) {
        const box = document.querySelector("#level-editor-code textarea")
        const lines = box.value.split("\n")
        const at = lines.slice(0, line).reduce((sum, text) => sum + text.length + 1, 0)
        box.setSelectionRange(at, at)
        box.focus()
        box.scrollTop = Math.max(0, line * parseFloat(getComputedStyle(box).lineHeight) - box.clientHeight / 3)
        box.scrollLeft = 0
        levelEditor.colorPanel()
    },
    setCodeText(text) { //changes what's in the box so ⌘Z in it can still go back, without taking the focus, then ⌘Z stays the level's undo
        const box = document.querySelector("#level-editor-code textarea")
        if (box.value === text) return
        const { selectionStart: caret, scrollTop, scrollLeft } = box
        if (document.activeElement !== box) {
            box.value = text
            box.scrollTop = scrollTop
            box.scrollLeft = scrollLeft
            return
        }
        box.select()
        if (!document.execCommand?.("insertText", false, text) || box.value !== text) box.value = text
        box.setSelectionRange(Math.min(caret, text.length), Math.min(caret, text.length))
        box.scrollTop = scrollTop
        box.scrollLeft = scrollLeft
    },
    refreshWholeCode() { //the level changed and the panel has nothing unapplied, it shows the code now
        const whole = levelEditor.whole
        if (!whole || levelEditor.isApplyingCode) return
        const box = document.querySelector("#level-editor-code textarea")
        if (box.value !== whole.text) return //what's typed wins, splitCode() only changes the lines it touched
        whole.base = levelData.codeLines(levelEditor.data, true)
        whole.text = whole.base.map(line => line.text).join("\n")
        levelEditor.setCodeText(whole.text)
        levelEditor.setCodeFocus(whole.text)
        levelEditor.colorPanel()
    },
    keepCodeDraft() {
        const whole = levelEditor.whole
        const box = document.querySelector("#level-editor-code textarea")
        levelEditor.codeDraft = whole && box.value !== whole.text ? { text: whole.text, draft: box.value } : null
    },
    clearCodeError() {
        document.querySelector("#level-editor-code .le-panel-error")?.remove()
    },
    applySplit(data, split, names) { //what typing changed, into the level's data, returns the ids that changed
        const ids = []
        data.typedCode = split.typed.filter(block => { //a line typed under an element that one of its settings writes is that setting, like a checkbox
            const el = block.part === "setup" && typeof block.after === "number" && levelData.find(data, block.after)
            if (!el || el.edited || !levelElements.isCodeEditable(el)) return true
            const isSetting = levelData.typedIsSetting(el, names.names.get(el.id), names.context, block.lines)
            if (isSetting) ids.push(el.id)
            return !isSetting
        })
        for (const [owner, parts] of split.owners) {
            const text = levelEditor.partsText({ setup: parts.setup.join("\n"), custom: parts.custom.join("\n"), top: parts.top.join("\n") })
            if (owner === "level") {
                data.levelCode = text.split("\n").some(line => line.trim() && !line.trim().startsWith("//")) ? text : ""
                continue
            }
            const el = levelData.find(data, owner)
            if (!el) continue
            ids.push(el.id)
            if (levelElements.isCode(el)) {
                el.code = parts.setup.join("\n")
                continue
            }
            levelData.syncSettings(el, names.names.get(el.id), names.context, text)
            const made = levelData.sectionsText(levelElements.types[el.type].code(el, names.names.get(el.id), names.context))
            const refs = Object.fromEntries(levelData.editedRefs(data, el).map(other => [other, names.names.get(other)]).filter(([, refName]) => refName))
            if (levelData.sortedLines(text) === levelData.sortedLines(levelEditor.partsText(levelEditor.partsOf(made)))) delete el.edited
            else el.edited = { name: names.names.get(el.id), text, names: refs }
        }
        return ids.concat(levelEditor.removeElements(data, split.removed.filter(id => {
            const el = levelData.find(data, id)
            return el && !levelEditor.isSingleton(el)
        })))
    },
    dropWrongRefs(data, ids) { //after these changed type, a constraint can't hold map and a rope can't hold a group, so it goes in the same undo step, returns every id to rebuild
        const changed = new Set(ids)
        const removed = []
        for (const el of data.elements) {
            for (const key of levelElements.refKeys(el)) {
                const target = ids.includes(el[key]) && levelData.find(data, el[key])
                if (!target || levelElements.isRefTo(el, key, target)) continue
                if (el.type === "rope" && key === "anchor") levelElements.types.rope.tie(el, key, null, data) //a joint or rope to a block that's map now is to the level
                else if (levelElements.types[el.type]?.rebuildWithRefs && !(el.type === "joint" && key === "anchor")) removed.push(el.id)
                else el[key] = null
                changed.add(el.id)
            }
        }
        data.elements = data.elements.filter(el => !removed.includes(el.id))
        return [...changed]
    },
    removeElements(data, ids) { //removes them and what can't stay without them, returns every id to rebuild
        ids = ids.slice()
        const left = [] //a buzzsaw stays when its path goes, it's rebuilt without it
        for (const el of data.elements) { //constraints go with the block they hold
            if (!levelElements.types[el.type]?.rebuildWithRefs || ids.includes(el.id) || !levelElements.holdKeys(el).some(key => ids.includes(el[key]))) continue
            if (levelElements.types[el.type].outlivesRefs) left.push(el.id)
            else ids.push(el.id)
        }
        levelData.keepTypedPlace(data, ids)
        data.elements = data.elements.filter(el => !ids.includes(el.id))
        for (const el of data.elements) { //links to a deleted button go away
            let unlinked = false
            for (const key of levelElements.refKeys(el)) if (ids.includes(el[key])) {
                el[key] = null
                unlinked = true
            }
            levelElements.tidyLinks(el)
            if (unlinked && !left.includes(el.id)) left.push(el.id)
        }
        return [...ids, ...left]
    },
    isApplyingCode: false,
    applyWholeCode(text) { //the panel's text into the level, code that can't be read returns why and changes nothing, what's typed stays in the box either way
        const whole = levelEditor.whole
        if (!whole || text === whole.text) return ""
        try {
            Function(`"use strict"; return {\n${text}\n}`) //only reads it, nothing runs
        } catch (error) {
            return error.message
        }
        const split = levelData.splitCode(whole.base, text)
        const names = levelData.codeNames(levelEditor.data)
        const candidate = levelData.copy(levelEditor.data)
        levelEditor.applySplit(candidate, split, names)
        const problem = levelEditor.sharedProblem(candidate)
        if (problem) return problem
        levelEditor.isApplyingCode = true
        const isChanged = levelEditor.edit("edit code", data => levelEditor.applySplit(data, split, names))
        levelEditor.isApplyingCode = false
        whole.base = levelData.codeLines(levelEditor.data, true)
        whole.text = whole.base.map(line => line.text).join("\n")
        levelEditor.setCodeText(whole.text)
        levelEditor.setCodeFocus(whole.text)
        levelEditor.colorPanel()
        if (isChanged) levelEditor.restart(true, true) //the level's code runs when it starts
        levelEditor.renderRight()
        if (split.restored) simulation.inGameConsole(`<em>//${split.restored} line${split.restored === 1 ? "" : "s"} the editor writes came back, change them in the level's or element's settings</em>`)
        return ""
    },
    partsOf(text) { //{ setup, custom, top } text from code with the comment lines that start each part, without them, or the blank lines around each
        const sections = levelData.sectionsOf(text || "")
        const setup = levelEditor.trimLines(sections.setup)
        if (setup[0]?.trim().startsWith(levelData.zones.setup)) setup.shift()
        return { setup: levelEditor.trimLines(setup).join("\n"), custom: levelEditor.trimLines(sections.custom).join("\n"), top: levelEditor.trimLines(sections.top).join("\n") }
    },
    partsText(parts) { //the three parts back to one text with their comment lines, like the info box shows and el.edited and data.levelCode keep
        const lines = text => levelEditor.trimLines(String(text).split("\n").map(line => line.replace(/^(\s*)\/\/level\.custom/, "$1// level.custom"))) //a comment typed like a part's start can't start one
        return levelData.sectionsText({ setup: lines(parts.setup), custom: lines(parts.custom), top: lines(parts.top) })
    },
    trimLines(lines) { //without blank lines at the start and end
        let start = 0
        let end = lines.length
        while (start < end && !lines[start].trim()) start++
        while (end > start && !lines[end - 1].trim()) end--
        return lines.slice(start, end)
    },
    copy(text, name) {
        navigator.clipboard.writeText(text).then(() => simulation.inGameConsole(`<em>//copied ${levelEditor.escape(name)}</em>`), () => simulation.inGameConsole(`<em>//copy failed</em>`))
    },
    keyCap(command) { //a command's first key, styled like the keys in the pause menu
        return `<span class="pause-hint le-key-cap"><strong class="key-input-train">${levelEditor.keyText(levelEditor.commands[command].keys[0])}</strong></span>`
    },
    isInPool() {
        return !!localSettings.levelPool && !levelEditor.data.isTraining && localSettings.levelPool.added.includes(levelEditor.data.name) //a training level stays out, see level.poolableLevels()
    },
    roundTips: { //a fill's shape buttons
        fill: "a rect around it, an ellipse's turn goes away",
        circle: "a circle in the middle, as big as it is on average",
        ellipse: "an ellipse that fits it, with a radius each way and an angle",
    },
    elementGroups() { //the add menu's level elements by kind, each has its own button and list, types not listed go in the last
        const groups = [
            { title: "draw", names: ["fill", "path", "text", "drip", ...Object.keys(levelElements.decorations)] }, //exit fill comes with fill, it's a named preset
            { title: "triggers", names: ["button", "logic", "keyhole", "zone", "key", "mobClear", "tripwire", "target"] }, //two columns, left is button, keyhole, key, tripwire, right is logic, zone, mob clear, target
            { title: "elements", names: ["laser", "slime", "heat", "buzzsaw", "boost", "mover", "transport", "elevator", "train", "door", "oneWay", "spinner", "joint", "rope", "chain", "vanish", "portal", "fizzler", "wind", "gravityZone", "dispenser"] }, //common ones first, then platforms, portal and fizzler together, the rarely used last
        ]
        const listed = new Set(groups.flatMap(group => group.names))
        groups[groups.length - 1].names.push(...levelElements.groups.element.filter(name => !listed.has(name) && !levelElements.types[name].isAddedAs))
        return groups.map(group => ({ ...group, names: group.names.filter(name => levelElements.types[name]) }))
    },
    addTabs: [["elements", "element", () => levelEditor.elementList("elements")], ["powerUps", "power up", () => levelEditor.powerUpList()], ["mobs", "mob", () => levelEditor.mobList()], ["triggers", "trigger", () => levelEditor.elementList("triggers")], ["draw", "draw", () => levelEditor.elementList("draw")], ["bosses", "boss", () => levelEditor.bossList()]], //[name, button text, its list]
    addLists() { //six buttons in two rows that open their list under them, one at a time, a list's buttons can be clicked or dragged onto the level
        const open = levelEditor.addTabs.find(([name]) => name === levelEditor.addTab)
        return `<div class="le-grid le-flush-x">${levelEditor.addTabs.map(([name, text]) => levelEditor.button("addTab", text, name, name === levelEditor.addTab, `${name === levelEditor.addTab ? "close" : "open"} the ${text} list`, { className: "le-add-tab" })).join("")}</div>${open ? `<div class="le-add-list">${open[2]()}</div>` : ""}`
    },
    addGroup(title, items) { //a titled part of a list, or no title for one that doesn't need it
        return `${title ? `<div class="le-label le-load-header">${title}</div>` : ""}<div class="le-grid le-add-grid le-flush-x">${items.join("")}</div>`
    },
    addItem(command, arg, picture, text, tip) { //one of a list's buttons, using it puts it in the recent row, see setRecentAdd()
        return levelEditor.button(command, `${picture}<span>${levelEditor.escape(text)}</span>`, arg, command === "drawPath" && !!levelEditor.pathDraw, tip, { className: "le-add-item" })
    },
    drawBasics: ["fill", "path", "text", "fill:exit fill"], //the first two rows of the draw list, the general ones, the ready made ones go under a graphics title
    elementList(title) { //one kind of level element, and each named preset like exit fill
        const item = arg => {
            const [name, preset] = arg.split(":")
            const type = levelElements.types[name]
            if (preset) return levelEditor.addItem("add", arg, levelEditor.elementIcon(arg), preset, (type.tips && type.tips[preset]) || `add ${preset}`)
            return levelEditor.addItem(type.addCommand || "add", name, levelEditor.elementIcon(name), type.label, type.tip || `add ${type.label}`)
        }
        const args = levelEditor.elementGroups().find(group => group.title === title).names.flatMap(name => [name, ...(levelElements.types[name].names || []).map(preset => `${name}:${preset}`)])
        if (title !== "draw") return levelEditor.addGroup("", args.map(item))
        return levelEditor.addGroup("", levelEditor.drawBasics.map(item)) + levelEditor.addGroup("graphics", args.filter(arg => !levelEditor.drawBasics.includes(arg)).map(item))
    },
    addButton(name, text) { //its tooltip is the type's tip
        const type = levelElements.types[name]
        const command = type.addCommand || "add"
        const isOn = command === "drawPath" && !!levelEditor.pathDraw
        return levelEditor.button(command, text || type.label, name, isOn, type.tip || `add ${type.label}`)
    },
    powerUpList() { //every power up with its orb
        const type = levelElements.types.powerUp
        return levelEditor.addGroup("", type.names.map(name => levelEditor.addItem("add", `powerUp:${name}`, levelEditor.orb(name), name, type.tips[name] || name)))
    },
    namedMobGroups(tiers) { //a titled part for each tier that has any, with their pictures
        return tiers.map((names, i) => names.length ? levelEditor.addGroup(`tier ${i}`, names.map(levelEditor.namedMobItem)) : "").join("")
    },
    namedMobItem(name) {
        return levelEditor.addItem("add", `namedMob:${name}`, (levelEditor.mobIcons || {})[name] || "", name, name)
    },
    bossList() { //every boss by tier, then the ones made for one level
        return levelEditor.namedMobGroups(spawn.bossTier) + levelEditor.addGroup("level", spawn.levelBossList.map(levelEditor.namedMobItem))
    },
    mobList() { //a random group and a nest, then every mob by tier
        const random = ["mobGroup", "nest"].map(name => levelEditor.addItem("add", name, levelEditor.elementIcon(name), levelElements.types[name].label, levelElements.types[name].tip))
        return levelEditor.addGroup("random", random) + levelEditor.namedMobGroups(spawn.tier)
    },
    recall(key, fallback) { //an editor setting saved with remember(), or fallback, localStorage can be blocked, older saves are plain text
        try {
            const text = localStorage.getItem(key)
            if (text === null) return fallback
            try {
                return JSON.parse(text)
            } catch (error) {
                return text
            }
        } catch (error) {
            return fallback
        }
    },
    remember(key, value) { //an editor setting for next time, like the camera mode or which menus are open
        try {
            localStorage.setItem(key, JSON.stringify(value))
        } catch (error) { }
    },
    openSections() { //which sections are folded, remembered for next time
        return levelEditor.recall("levelEditorSections", {}) || {}
    },
    escape(text) {
        return String(text).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    },
    button(command, text, arg = "", isOn = false, title = levelEditor.tip(command), { className = "", disabled = false } = {}) { //className adds classes, like le-half, le-third, or le-shape
        return `<button class="le-button${isOn ? " le-on" : ""}${className ? ` ${className}` : ""}" data-command="${command}" data-arg="${levelEditor.escape(arg)}" title="${levelEditor.escape(title)}"${disabled ? " disabled" : ""}>${text}</button>`
    },
    renderLeft() {
        const open = levelEditor.openSections()
        document.getElementById("level-editor-left").innerHTML = levelEditor.sections.map(section => section.title ?
            `<details class="le-section" data-section="${section.id}"${open[section.id] ?? !section.isClosed ? " open" : ""}><summary>${section.title}${section.note ? `<span class="le-summary-note" data-section-note>${section.note()}</span>` : ""}</summary><div class="le-details">${section.render()}</div></details>` :
            `<div class="le-section">${section.render()}</div>`).join("")
        levelEditor.updateHistoryButtons()
        if (document.querySelector('#level-editor-left [data-section="load"]').open) levelEditor.renderLoadList()
        levelEditor.renderStatus()
    },
    renderStatus() { //the bar along the bottom, like VS Code's: tab hide, grid, snap, and the ruler, zoom, fit, and ghost, and the mouse, then on the right the analysis and history, flush with the window's edge
        document.getElementById("level-editor-status").innerHTML = `<button class="le-status-item le-status-tab" data-command="panels" title="${levelEditor.escape(levelEditor.tip("panels"))}">${levelEditor.keyCap("panels")} hide</button>
            <span class="le-status-item" title="snap size, hold alt to place freely"><input class="le-number" aria-label="grid size" data-setting="grid" value="${levelEditor.grid}" spellcheck="false"><span class="le-segment">${levelEditor.button("grid", "grid", "", levelEditor.isGridShown)}${levelEditor.button("smartSnap", "snap", "", levelEditor.isSmartSnap)}${levelEditor.button("ruler", levelEditor.toolIcon("measure"), "", levelEditor.isMeasuring || !!levelEditor.measure)}</span></span>
            <span class="le-status-item">${levelEditor.button("levelZoom", levelEditor.statusIcon("zoom"), "", false, undefined, { className: "le-icon-button" })}<input class="le-number" aria-label="editor zoom" data-setting="zoom" value="${Math.round(levelEditor.zoomScale)}" spellcheck="false" title="the editor's zoom, the wheel zooms too"><span class="le-segment">${levelEditor.button("fit", "fit")}${levelEditor.button("ghost", levelEditor.statusIcon("ghost"), "", levelEditor.isCamera, undefined, { disabled: levelEditor.isFullTest })}</span>${levelEditor.keyCap("ghost")}</span>
            <span class="le-status-mouse" data-status-mouse title="where the mouse is"><span class="le-status-mouse-x" data-status-x></span><span class="le-status-mouse-comma" data-status-comma></span><span class="le-status-mouse-y" data-status-y></span></span>
            <span class="le-status-item le-status-right">
                <button class="le-button le-status-unsaved" data-command="code" data-status-unsaved${levelData.store.isFailing ? "" : " hidden"} title="the browser wouldn't save the level, storage is full or blocked, export it and copy it somewhere safe">not saved, export a backup</button>
                <button class="le-button le-status-problems${levelEditor.problemIsFix ? " le-status-fix" : ""}${levelEditor.isAnalysisShown ? " le-on" : ""}" data-command="analyze" data-status-problems title="${levelEditor.escape(levelEditor.tip("analyze"))}">${levelEditor.problemText}</button>
            </span>
            <span class="le-status-item">${levelEditor.keyCap("undo")}<span class="le-segment le-history-box">${levelEditor.button("undo", levelEditor.arrowIcon("undo"))}${levelEditor.button("redo", levelEditor.arrowIcon("redo"))}${levelEditor.button("history", "history", "", levelEditor.isHistoryOpen)}</span></span>`
        levelEditor.statusMouse = ""
        levelEditor.updateHistoryButtons()
        levelEditor.countProblems(0)
    },
    updateSaveWarning(isFailing) { //levelData.store.onChange, the status bar warns while the level can't be saved
        const warning = document.querySelector?.("[data-status-unsaved]")
        if (warning) warning.hidden = !isFailing
    },
    selectedHolds(types = levelElements.jointHolds) { //one or two selected blocks a joint can hold, or mobs too for a rope, more is too many to guess, in list order, so the last is on top
        const selected = levelEditor.data.elements.filter(el => levelEditor.selection.includes(el.id) && types.includes(el.type))
        return selected.length > 2 ? [] : selected
    },
    pickJointEnd(el, isPlaced = true) { //a new joint or rope with no block picks one with the next click, then a weld picks its other block, not isPlaced: its pin goes where the block is clicked
        const key = !el.body ? "body" : el.kind === "weld" && !el.anchor ? "anchor" : ""
        if (!key) return
        levelEditor.picking = { id: el.id, key, isNew: true, isPlaced }
        simulation.inGameConsole(`<em>//click ${key === "body" ? el.kind ? `a block for the ${el.kind}` : "a block or mob for the rope" : "the block to weld it to, esc leaves it welded to the level"}</em>`)
        levelEditor.renderRight()
    },
    jointCalls() { //add each kind of joint or a rope to what's selected
        return Object.entries(levelElements.jointKinds).map(([kind, { tip }]) => levelEditor.codeCall("addJoint", `${kind}()`, kind, false, tip)).join(" ") + " " + levelEditor.ropeCall()
    },
    ropeCall() { //only a rope, a mob can't have joints
        return levelEditor.codeCall("addRope", "rope()", "", false, levelElements.types.rope.tip)
    },
    withPins(elements) { //and the joints on these that move with them, not one that's also on something staying put, a rope only when both its blocks move
        const ids = new Set(elements.map(el => el.id))
        return elements.concat(levelEditor.data.elements.filter(el => !ids.has(el.id) && ids.has(el.body) && (ids.has(el.anchor) ? ["joint", "rope"].includes(el.type) : el.type === "joint" && !el.anchor)))
    },
    creation(command, arg, at) { //what an add button makes, its middle at at, snapped, or 100 above the middle of the view, for clicking and dragging onto the level
        const view = levelEditor.viewCenter()
        const center = levelEditor.snapPoint(at || (levelEditor.isCamera ? view : { x: view.x, y: view.y - 100 })) //above the player, not on top of it where it's hard to see, in camera mode in the middle
        if (command === "preset") {
            const preset = levelElements.presets.find(p => p.name === arg)
            if (!preset) return null
            const typeName = levelEditor.drawType
            const [w, h] = preset.size
            const x = levelEditor.snap(center.x - w / 2)
            const y = levelEditor.snap(center.y - h / 2)
            const elements = preset.rects ?
                preset.rects(w, h).map(([rx, ry, rw, rh]) => levelElements.create(typeName, { x: x + rx, y: y + ry, width: rw, height: rh })) :
                [levelElements.create(typeName)]
            if (!preset.rects) levelElements.setPoints(elements[0], preset.points(w, h).map(([px, py]) => ({ x: x + px, y: y + py })))
            return { elements, label: `add ${arg} ` }
        }
        const [typeName, preset] = arg.split(":")
        const type = levelElements.types[typeName]
        if (!type) return null
        const { type: makes = typeName, ...values } = type.addsAs || (preset && type.preset ? type.preset(preset, levelEditor.data) : {})
        const el = levelElements.create(makes, values)
        if (at || values.x === undefined || values.y === undefined) { //clicking a preset with a place leaves it there, like the exit fill around the exit
            const b = levelElements.bounds(el)
            levelElements.move(el, center.x - levelEditor.snap(b.x + b.width / 2), center.y - levelEditor.snap(b.y + b.height / 2), true)
        }
        return { elements: [el], isPlaced: !!at, label: `add ${preset ? `${preset} ` : type.addsAs ? `${type.label} ` : ""}` }
    },
    fixSpot(typeName) { //where an analysis fix puts what it adds: on top of a map piece, as far from the entrance as written levels keep it, and apart from others like it
        const data = levelEditor.data
        const context = levelAnalysis.context(data, {})
        const norms = levelAnalysis.norms
        const tops = data.elements.filter(el => el.type === "map").map(el => levelElements.bounds(el)).filter(b => b.width > 60)
        if (!tops.length) return null
        const isBoss = typeName === "boss" || typeName === "secondaryBoss"
        const lift = isBoss ? 100 : typeName === "mobSpot" ? 60 : 40 //above the ground by about its size
        const fromEnter = norms.near[typeName] || (levelElements.types[typeName]?.group === "mob" ? norms.near.mob : 300)
        const apart = isBoss ? norms.bossApart : 300
        const others = data.elements.filter(el => el.type === typeName || (isBoss && (el.type === "boss" || el.type === "secondaryBoss")))
        const total = tops.reduce((sum, b) => sum + b.width, 0)
        let best = null
        let bestScore = -1
        for (let i = 0; i < 300; i++) { //random spots along the tops of the map, wider pieces get more, the best one that isn't in the map wins
            let r = Math.random() * total
            const b = tops.find(top => (r -= top.width) < 0) || tops[0]
            const point = { x: Math.round(b.x + 30 + Math.random() * (b.width - 60)), y: b.y - lift }
            if (levelAnalysis.inMap(context, point)) continue
            const enter = context.spawn ? Math.hypot(point.x - context.spawn.x, point.y - context.spawn.y) / fromEnter : 1
            const near = others.length ? Math.min(...others.map(el => Math.hypot(point.x - el.x, point.y - el.y))) / apart : 1
            const score = Math.min(enter, near, 1) + 0.001 * Math.random() //far enough is enough, then any spot that is
            if (score > bestScore) {
                best = point
                bestScore = score
            }
        }
        return best
    },
    groundFor(context, point, lift) { //point moved straight up out of the map, then down onto the first surface under it, lift above it, or null with nothing under it
        let p = { ...point }
        for (let i = 0; i < 40 && levelAnalysis.inMap(context, p); i++) p.y -= 25 //up out of the map, it can be stacked pieces
        const y = levelAnalysis.surfaceBelow(context, { x: p.x, y: p.y - 5 })
        return y === null ? null : { x: p.x, y: y - lift }
    },
    toGround(data, el) { //the issues' "ground" fix: an entrance, exit, mob, boss, or power up resting on the map, its other boss spots too
        const context = levelAnalysis.context(data, {})
        context.ground = context.ground.filter(g => g !== el) //not the doors' own bumps
        if (el.type === "spawn" || el.type === "exit") context.ground = context.of("map").slice()
        const lift = el.type === "spawn" ? 40 : el.type === "exit" ? 20 : el.type === "boss" || el.type === "secondaryBoss" ? 100 : el.type === "mobSpot" ? 60 : 40 //where its floor is, like fixSpot()
        const at = el.type === "exit" ? { x: el.x + 50, y: el.y } : el.type === "debris" ? { x: el.x + el.width / 2, y: el.y } : { x: el.x, y: el.y }
        const to = levelEditor.groundFor(context, at, lift)
        if (to) levelElements.move(el, to.x - at.x, to.y - at.y)
        if (Array.isArray(el.spots)) el.spots = el.spots.map(([x, y]) => {
            const spot = levelAnalysis.inMap(context, { x, y }) && levelEditor.groundFor(context, { x, y }, lift)
            return spot ? [spot.x, spot.y] : [x, y]
        })
    },
    liftOut(data, el) { //the issues' "lift" fix: a block moved up until it's out of the map
        const maps = data.elements.filter(m => m.type === "map")
        for (let i = 0; i < 600 && levelAnalysis.overlapping([el], maps).length; i++) levelElements.move(el, 0, -5)
    },
    place(made) { //adds what creation() made as one undo step and selects it
        if (!made) return
        for (const el of made.elements) {
            levelEditor.unstack(el, made.elements)
            if (made.isPlaced) levelElements.types[el.type].attach?.(el, levelEditor.data) //a joint holds the block it's dropped on
        }
        const ids = []
        levelEditor.edit(`${made.label}${levelEditor.describe(made.elements)}`, data => {
            for (const el of made.elements) ids.push(levelData.add(data, el).id)
            return ids
        })
        levelEditor.select(ids)
        const joint = made.elements.length === 1 && levelEditor.selected()[0]
        if (joint?.type === "joint" || joint?.type === "rope") levelEditor.pickJointEnd(joint, made.isPlaced)
    },
    explorerGroups: [ //folded explorer groups in order, entrance and exit list flat above them
        { id: "map", label: "map" },
        { id: "block", label: "block" },
        { id: "mob", label: "mob" },
        { id: "element", label: "element" },
        { id: "draw", label: "draw" },
        { id: "powerUp", label: "power up" },
        { id: "code", label: "code" },
    ],
    explorerGroup(el) { //which explorer group an element belongs to ("core" lists flat at the top)
        const type = levelElements.types[el.type]
        if (!type) return "element"
        if (type.group === "core") return "core"
        if (el.type === "map" || el.type === "block") return el.type
        if (type.group === "mob") return "mob"
        if (type.isDrawing) return "draw"
        if (type.group === "powerUp") return "powerUp"
        if (type.isCode || type.group === "code") return "code"
        return "element"
    },
    toggleView(groups, ids, arg, forced, canApply = () => true) { //the explorer's hide and lock, returns the ids it changed, or null if forced already matched
        const [kind, key] = String(arg).split(":")
        const value = kind === "group" ? key : Number(key)
        if (kind !== "group") {
            const el = levelData.find(levelEditor.data, value)
            if (el && !canApply(el)) return null
            const group = el && levelEditor.explorerGroup(el)
            const isInherited = !!group && groups.has(group)
            const has = ids.has(value) || isInherited
            const next = forced === undefined ? !has : !!forced
            if (next === has) return null
            if (!next && isInherited) { //unhide or unlock this one while keeping the rest of its group hidden or locked
                groups.delete(group)
                for (const other of levelEditor.data.elements) {
                    if (other.id !== value && levelEditor.explorerGroup(other) === group && canApply(other)) ids.add(other.id)
                }
                ids.delete(value)
            } else if (next) {
                ids.add(value)
            } else {
                ids.delete(value)
            }
            levelEditor.renderExplorer()
            return [value]
        }
        const has = groups.has(value)
        const next = forced === undefined ? !has : !!forced
        if (next === has) return null
        if (next) groups.add(value)
        else groups.delete(value)
        levelEditor.renderExplorer()
        return levelEditor.data.elements.filter(el => levelEditor.explorerGroup(el) === key && canApply(el)).map(el => el.id)
    },
    applyView(command, arg, forced) { //shared by clicks and column drag-painting for hide and lock
        if (command === "hide") {
            const ids = levelEditor.toggleView(levelEditor.hiddenGroups, levelEditor.hiddenIds, arg, forced, levelEditor.isHideable)
            if (!ids) return
            levelEditor.saveExplorerView()
            levelEditor.select(levelEditor.selection.filter(id => !levelEditor.isHidden(levelData.find(levelEditor.data, id))))
            if (!levelEditor.isTesting && !levelEditor.isFullTest) levelEditor.refresh(ids)
            levelEditor.countProblems() //the analysis notes hidden elements
        } else if (command === "lock") {
            const ids = levelEditor.toggleView(levelEditor.lockedGroups, levelEditor.lockedIds, arg, forced)
            if (!ids) return
            levelEditor.saveExplorerView()
            levelEditor.select(levelEditor.selection.filter(id => !levelEditor.isLocked(levelData.find(levelEditor.data, id))))
        }
    },
    explorerViews: ["hiddenGroups", "hiddenIds", "lockedGroups", "lockedIds"],
    saveExplorerView() { //each level remembers what the explorer hides and locks, apart from its data, so it isn't exported or undone
        const key = levelData.store.viewPrefix + levelEditor.data.name
        const view = {}
        for (const name of levelEditor.explorerViews) if (levelEditor[name].size) view[name] = [...levelEditor[name]]
        if (Object.keys(view).length) levelEditor.remember(key, view)
        else levelData.store.write(key, null)
    },
    loadExplorerView() { //when a level opens
        const view = levelEditor.recall(levelData.store.viewPrefix + levelEditor.data.name, null)
        const isGroup = id => levelEditor.explorerGroups.some(group => group.id === id)
        const isElement = id => !!levelData.find(levelEditor.data, id)
        for (const name of levelEditor.explorerViews) {
            const saved = Array.isArray(view?.[name]) ? view[name] : []
            levelEditor[name] = new Set(saved.filter(name.endsWith("Groups") ? isGroup : isElement))
        }
    },
    explorerHtml() { //column header once at the top, entrance and exit flat, then elements folded by group, with quiet dot-matrix hide/lock cells
        const data = levelEditor.data
        if (!data) return ""
        const open = levelEditor.openSections()
        const search = levelEditor.exploreSearch.trim().toLowerCase()
        const cellContent = command => `<span class="le-explore-dot" aria-hidden="true"></span>${levelEditor.explorerIcon(command)}`
        const cell = (command, arg, isOn, isInherited, isPartial) => {
            const classes = ["le-explore-toggle"]
            if (isInherited) classes.push("le-inherited")
            if (isPartial) classes.push("le-partial")
            const base = levelEditor.tip(command)
            const title = isInherited ? `${command === "hide" ? "hidden" : "locked"} by its group · ${base}` :
                isPartial ? `some ${command === "hide" ? "hidden" : "locked"} · ${base}` : base
            return levelEditor.button(command, cellContent(command), arg, isOn, title, { className: classes.join(" ") })
        }
        const toggles = (arg, canHide, isHidden, isLocked, flags = {}) => `${canHide ? cell("hide", arg, isHidden, flags.inheritedHide, flags.partialHide) : `<span class="le-explore-blank" aria-hidden="true">—</span>`}${cell("lock", arg, isLocked, flags.inheritedLock, flags.partialLock)}`
        const rowText = el => {
            const type = levelElements.types[el.type]
            return type && type.isCode ? levelElements.codeTitle(el) : levelElements.summary(el)
        }
        const matchesSearch = (el, groupLabel) => {
            if (!search) return true
            const type = levelElements.types[el.type]
            const label = type ? type.label : el.type
            return `${groupLabel} ${el.type} ${label} ${rowText(el)} #${el.id}`.toLowerCase().includes(search)
        }
        const rowHtml = el => {
            const groupId = levelEditor.explorerGroup(el)
            const isHiddenSelf = levelEditor.hiddenIds.has(el.id)
            const isLockedSelf = levelEditor.lockedIds.has(el.id)
            const inheritedHide = !isHiddenSelf && levelEditor.hiddenGroups.has(groupId)
            const inheritedLock = !isLockedSelf && levelEditor.lockedGroups.has(groupId)
            const rowClasses = ["le-explore-row"]
            if (levelEditor.selection.includes(el.id)) rowClasses.push("le-selected")
            if (levelEditor.isHidden(el)) rowClasses.push("le-is-hidden")
            else if (levelEditor.isLocked(el)) rowClasses.push("le-is-locked")
            return `<div class="${rowClasses.join(" ")}">
                <button class="le-button le-explore-name" data-command="jumpTo" data-arg="${el.id}" title="select it and go to it">${levelEditor.escape(rowText(el))} <span class="le-id">#${el.id}</span></button>${toggles(`id:${el.id}`, levelEditor.isHideable(el), isHiddenSelf, isLockedSelf, { inheritedHide, inheritedLock })}</div>`
        }
        const byGroup = new Map([["core", []], ...levelEditor.explorerGroups.map(group => [group.id, []])])
        for (const el of data.elements) byGroup.get(levelEditor.explorerGroup(el)).push(el)
        const coreOrder = levelElements.groups.core
        const core = byGroup.get("core")
            .slice()
            .sort((a, b) => coreOrder.indexOf(a.type) - coreOrder.indexOf(b.type))
            .filter(el => matchesSearch(el, ""))
            .map(rowHtml)
            .join("")
        const groups = levelEditor.explorerGroups.map(group => {
            const list = byGroup.get(group.id)
            if (!list.length) return ""
            const matches = list.filter(el => matchesSearch(el, group.label))
            if (!matches.length) return ""
            const shown = matches.slice(0, levelEditor.exploreLimits[group.id] || 100) //a big level's maps would be a long list, show more lists more
            const rows = shown.map(rowHtml).join("")
            const more = matches.length > shown.length ? `<div class="le-row">${levelEditor.button("exploreMore", `show more (${matches.length - shown.length} left)`, group.id)}</div>` : ""
            const canHide = list.some(levelEditor.isHideable)
            const isGroupHidden = levelEditor.hiddenGroups.has(group.id)
            const isGroupLocked = levelEditor.lockedGroups.has(group.id)
            const partialHide = canHide && !isGroupHidden && list.some(el => levelEditor.hiddenIds.has(el.id))
            const partialLock = !isGroupLocked && list.some(el => levelEditor.lockedIds.has(el.id))
            const summaryClass = isGroupHidden ? ` class="le-is-hidden"` : isGroupLocked ? ` class="le-is-locked"` : ""
            return `<details class="le-explore-group" data-section="explore-${group.id}"${open[`explore-${group.id}`] || search ? " open" : ""}><summary${summaryClass}><span class="le-explore-type">${levelEditor.escape(group.label)} <span class="le-id">${search ? `${matches.length} of ` : ""}${list.length}</span></span>${toggles(`group:${group.id}`, canHide, isGroupHidden, isGroupLocked, { partialHide, partialLock })}</summary>${rows}${more}</details>`
        }).join("")
        const hiddenCount = data.elements.filter(levelEditor.isHidden).length
        const lockedCount = data.elements.filter(levelEditor.isLocked).length
        const statusParts = [hiddenCount && `${hiddenCount} hidden`, lockedCount && `${lockedCount} locked`].filter(Boolean)
        const status = statusParts.length ? `<div class="le-explore-status">${levelEditor.button("clearExplorerView", `${statusParts.join(" · ")} ×`, "", false, "show and unlock all", { className: "le-explore-clear" })}</div>` : ""
        return status + core + groups
    },
    renderExplorer() { //after changes and selecting, only while it's open
        const box = document.querySelector("#level-editor-left [data-explorer]")
        if (!box || !box.closest("details").open) return
        box.innerHTML = levelEditor.explorerHtml()
    },
    updatePanels() { //tab hides the panels, a hint says how to get them back, invincible hides the health bars and the left panel moves up
        document.body.classList.toggle("le-panels-hidden", levelEditor.isActive && levelEditor.isPanelsHidden)
        document.body.classList.toggle("le-invincible", levelEditor.isActive && levelEditor.isInvincible)
        document.body.classList.toggle("le-export-guns", levelEditor.isActive && levelEditor.isFullTest && levelEditor.isPanelsHidden)
        document.body.classList.toggle("le-full-test", levelEditor.isActive && levelEditor.isFullTest)
        const hint = document.getElementById("level-editor-hint")
        if (hint) hint.innerHTML = `${levelEditor.isFullTest ? "full test · " : ""}${levelEditor.keyCap("panels")} show`
        const stopHint = document.getElementById("level-editor-stop-hint")
        if (stopHint) stopHint.innerHTML = `${levelEditor.keyCap("deselect")} stop` //esc stops the test, see the deselect command
    },
    updateStatusMouse(point) { //each frame, only touches the page when it changes
        const isShown = levelEditor.isMouseOnCanvas
        const x = isShown ? String(Math.round(point.x)) : ""
        const y = isShown ? String(Math.round(point.y)) : ""
        const text = isShown ? `${x}, ${y}` : ""
        if (text === levelEditor.statusMouse) return
        levelEditor.statusMouse = text
        const span = document.querySelector("#level-editor-status [data-status-mouse]")
        if (!span) return
        span.querySelector("[data-status-x]").textContent = x
        span.querySelector("[data-status-comma]").textContent = isShown ? ", " : ""
        span.querySelector("[data-status-y]").textContent = y
    },
    countProblems(delay = 2000) { //background analysis waits for edits to settle; explicit checks can run immediately
        clearTimeout(levelEditor.problemTimer)
        levelEditor.problemTimer = setTimeout(() => {
            const button = document.querySelector("#level-editor-status [data-status-problems]")
            if (!button || !levelEditor.data) return
            const report = levelEditor.analysisReport = levelEditor.runAnalysis()
            const counts = levelAnalysis.counts(report)
            levelEditor.problems = new Map()
            for (const section of report.sections) {
                for (const line of section.lines) {
                    if (line.status !== "fix" && line.status !== "warn") continue
                    for (const id of line.ids || []) {
                        if (!levelEditor.problems.has(id)) levelEditor.problems.set(id, [])
                        levelEditor.problems.get(id).push(line)
                    }
                }
            }
            const parts = [counts.fix && `${counts.fix} fix`, counts.warn && `${counts.warn} warn`].filter(Boolean)
            button.textContent = levelEditor.problemText = parts.length ? parts.join(" · ") : "✓ ready" //kept, so redrawing the bar doesn't blank it
            levelEditor.problemIsFix = !!counts.fix
            button.classList.toggle("le-status-fix", levelEditor.problemIsFix)
            if (levelEditor.isAnalysisShown) levelEditor.renderRight() //it's up to date as the level changes
        }, delay)
    },
    updateHistoryButtons() {
        const history = levelEditor.history
        const undo = document.querySelector(`#level-editor-status [data-command="undo"]`)
        const redo = document.querySelector(`#level-editor-status [data-command="redo"]`)
        if (undo) undo.disabled = history.index === 0
        if (redo) redo.disabled = history.index === history.steps.length - 1
        const list = document.querySelector("#level-editor-right [data-history]")
        if (list && levelEditor.isHistoryOpen) { //only the lists, so the version name being typed stays
            const scroll = list.scrollTop
            list.innerHTML = levelEditor.historyList()
            list.scrollTop = scroll
            const versions = document.querySelector("#level-editor-right [data-versions]")
            if (versions) versions.innerHTML = levelEditor.versionList()
        }
    },
    historyList() { //newest at the top, undone steps are grey and can be redone
        const history = levelEditor.history
        return history.steps.map((step, i) => `<button class="le-history-line${i === history.index ? " le-current" : ""}${i > history.index ? " le-undone" : ""}" data-command="rewind" data-arg="${i}" title="${levelEditor.escape(step.label)}">${levelEditor.escape(step.label)}</button>`).reverse().join("")
    },
    inspectHistory() { //the history in the inspector, this session's steps, then saved versions that stay after the editor closes
        return `<div class="le-row"><span class="le-name">history</span><span class="le-fill"></span><span class="le-segment">${levelEditor.button("history", "×", "", false, "back to what's selected")}</span></div>
            <div class="le-analysis-section">//this session</div>
            <div class="le-history-lines le-history-steps" data-history>${levelEditor.historyList()}</div>
            <div class="le-analysis-section">//saved versions</div>
            <div class="le-history-save"><button type="button" class="le-code-call le-code-call-fn" data-command="saveVersion" title="${levelEditor.escape(levelEditor.tip("saveVersion"))}">save</button><span class="le-code-paren">(</span><span class="le-quote">"</span><input class="le-version-name" data-version-name placeholder="name" spellcheck="false" autocomplete="off" maxlength="60" aria-label="version name"><span class="le-quote">"</span><span class="le-code-paren">)</span></div>
            <div class="le-history-lines" data-versions>${levelEditor.versionList()}</div>`
    },
    storageText() { //how much of localStorage is used, it's shared with settings and checkpoints
        const used = levelData.store.used()
        const quota = levelData.store.quota
        const size = n => n < 100000 ? `${Math.ceil(n / 1000)} kB` : `${Number((n / 1000000).toFixed(1))} MB`
        return `<span class="le-storage${used > 0.8 * quota ? " le-storage-full" : ""}" title="saved in your browser, shared with settings and checkpoints">${size(used)} of ${size(quota)}</span>`
    },
    renderLoadList() {
        const current = levelEditor.data.name
        const open = levelEditor.openSections()
        const pairs = items => items.length ? `<div class="le-load-pairs">${items.join("")}</div>` : "" //local levels, untitled, the storage used is on load's title, each with its delete button, apart so the × is clearly its own
        const titled = (title, items) => items.length ? `<div class="le-label le-load-header">${title}</div><div class="le-grid le-load-grid le-flush-x">${items.join("")}</div>` : ""
        levelEditor.flush() //so the level being edited counts
        const sorted = names => names.slice().sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base", numeric: true }))
        const written = (source, names) => sorted(names).map(name => levelEditor.button("load", name, `${source}:${name}`))
        const hidden = ["template", "testing", "null"]
        document.querySelector("#level-editor-left [data-load-local]").innerHTML =
            pairs(sorted(levelData.store.names()).map(name => `<span class="le-pair">${levelEditor.button("load", name, `local:${name}`, name === current)}${levelEditor.button("deleteLevel", "×", name)}</span>`))
        const note = document.querySelector('#level-editor-left [data-section="load"] [data-section-note]')
        if (note) note.innerHTML = levelEditor.storageText()
        document.querySelector("#level-editor-left [data-load-written]").innerHTML =
            `<details class="le-load-group" data-section="load-written"${open["load-written"] ? " open" : ""}><summary>levels</summary>${ //written levels fold away
            titled("n-gon", written("written", Object.keys(level.maps).filter(name => !hidden.includes(name)))) +
            titled("community", written("more", level.communityLevels)) +
            titled("training", written("more", level.trainingLevels)) +
            titled("other", written("written", ["testing"])) //the level.maps.testing sandbox
            }</details>`
    },

    //*********************************************************************
    // inspector, the right panel, the selected element's properties written like code
    //*********************************************************************
    renderRight() {
        const elements = levelEditor.selected()
        const panel = document.getElementById("level-editor-right")
        if (levelEditor.isHistoryOpen) {
            panel.innerHTML = levelEditor.inspectHistory()
        } else if (levelEditor.isAnalysisShown) {
            panel.innerHTML = levelEditor.inspectAnalysis()
        } else if (elements.length === 1) {
            panel.innerHTML = levelEditor.inspectElement(elements[0])
        } else if (elements.length > 1) {
            panel.innerHTML = levelEditor.inspectMany(elements)
        } else {
            panel.innerHTML = levelEditor.inspectLevel()
        }
        levelEditor.inspected = levelEditor.isHistoryOpen ? "history" : levelEditor.isAnalysisShown ? "analysis" : elements.map(el => `${el.id}:${el.type}`).join()
        levelEditor.inspectedRows = levelEditor.shownRows(elements)
        document.querySelector('#level-editor-status [data-command="history"]')?.classList.toggle("le-on", levelEditor.isHistoryOpen)
        document.querySelector('#level-editor-status [data-command="analyze"]')?.classList.toggle("le-on", levelEditor.isAnalysisShown)
        levelEditor.renderExplorer()
    },
    refreshRight() { //redraws, or while a field has focus only updates the values, so typing and arrow keys aren't interrupted
        if (levelEditor.isHistoryOpen) return //updateHistoryButtons() updates its lists
        const elements = levelEditor.selected()
        const panel = document.getElementById("level-editor-right")
        if (elements.map(el => `${el.id}:${el.type}`).join() !== levelEditor.inspected || !panel.contains(document.activeElement)) return levelEditor.renderRight()
        if (levelEditor.shownRows(elements) !== levelEditor.inspectedRows) { //a change showed or hid rows, like effects' time rows, redraw and stay in the same field
            const focused = document.activeElement
            const key = focused.dataset?.key
            const owner = focused.dataset?.owner || ""
            levelEditor.renderRight()
            const again = key && [...panel.querySelectorAll("[data-key]")].find(input => input.dataset.key === key && (input.dataset.owner || "") === owner)
            if (again) again.focus()
            return
        }
        levelEditor.refreshFields(panel)
    },
    shownRows(elements) { //which props the inspector shows, so a change that shows or hides one redraws it
        if (levelEditor.isHistoryOpen || levelEditor.isAnalysisShown) return ""
        const owners = elements.length ? elements : [levelEditor.data]
        return owners.map(owner => levelEditor.propsOf(owner).filter(prop => !prop.isShown || prop.isShown(owner)).map(prop => prop.key).join()).join("|")
    },
    setBoolButton(button, value, isMixed = false) { //true, false, or mixed in the inspector's code style
        button.classList.toggle("is-on", !isMixed && !!value)
        button.classList.toggle("le-mixed", isMixed)
        button.setAttribute("aria-pressed", isMixed ? "mixed" : String(!!value))
        button.textContent = isMixed ? "mixed" : value ? "true" : "false"
        button.title = isMixed ? "mixed, some are on and some are off, click to turn it on for all" : "click to toggle"
    },
    refreshFields(root = document.getElementById("level-editor-right")) { //new values in the fields, except the one being typed in, the level properties are in the inspector with nothing selected
        for (const input of root.querySelectorAll("[data-key]")) {
            if (input.matches?.(".le-code-bool")) {
                if (input.dataset.owner === "many") {
                    const elements = levelEditor.selected()
                    const prop = elements.length && levelEditor.findProp(input.dataset.key, elements[0])
                    if (!prop) continue
                    const value = levelEditor.manyValue(elements, prop)
                    levelEditor.setBoolButton(input, value, value === undefined)
                } else {
                    const owner = levelEditor.ownerOf(input)
                    const prop = owner && levelEditor.findProp(input.dataset.key, owner)
                    if (!prop) continue
                    levelEditor.setBoolButton(input, levelEditor.propValue(owner, prop))
                }
                continue
            }
            if (input === document.activeElement || input.dataset.owner === "many") continue
            const owner = levelEditor.ownerOf(input)
            const prop = owner && levelEditor.findProp(input.dataset.key, owner)
            if (!prop) continue
            const value = levelEditor.propValue(owner, prop)
            input.value = levelEditor.formatValue(value)
            if (input.matches(".le-value")) input.style.width = levelEditor.fieldWidth(input.value || input.placeholder)
            const swatch = input.parentElement.querySelector("[data-swatch]")
            if (swatch) swatch.value = levelEditor.hexColor(value)
        }
        const corners = root.querySelector("[data-corner-size]") //its default follows the size
        if (corners && corners !== document.activeElement) levelEditor.revertField(corners)
        const js = root.querySelector(".le-js-view")
        const elements = levelEditor.selected()
        if (elements.length === 1 && Array.isArray(elements[0].spots)) {
            for (const input of root.querySelectorAll("[data-spot]")) {
                if (input === document.activeElement) continue
                const [i, axis] = input.dataset.spot.split(":").map(Number)
                const spot = elements[0].spots[i]
                if (!spot) continue
                input.value = levelEditor.formatValue(spot[axis])
                input.style.width = levelEditor.fieldWidth(input.value)
            }
        }
        if (js && elements.length === 1) js.innerHTML = levelEditor.highlight(levelData.elementCode(levelEditor.data, elements[0]))
    },
    ownerOf(input) { //the level for level property fields, or the selected element
        if (input.dataset.owner === "level") return levelEditor.data
        const elements = levelEditor.selected()
        return elements.length === 1 ? elements[0] : null
    },
    propsOf(owner) {
        return owner === levelEditor.data ? levelElements.level.props : levelElements.types[owner.type]?.props || []
    },
    findProp(key, owner) {
        return owner ? levelEditor.propsOf(owner).find(prop => prop.key === key) : null
    },
    hexColor(value) { //for a color picker, which only takes #rrggbb
        const context = levelEditor.colorContext || (levelEditor.colorContext = document.createElement("canvas").getContext("2d"))
        context.fillStyle = "#000"
        context.fillStyle = String(value)
        const style = context.fillStyle
        if (style.startsWith("#")) return style
        const rgb = style.match(/\d+/g) || [0, 0, 0]
        return "#" + rgb.slice(0, 3).map(n => Number(n).toString(16).padStart(2, "0")).join("")
    },
    pickedColor(hex, old) { //the picker only does #rrggbb, so a see-through color like a shadow keeps its alpha
        const alpha = String(old).startsWith("rgba") ? Number((String(old).match(/[\d.]+/g) || [])[3]) : 1
        if (!(alpha < 1)) return hex
        const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16))
        return `rgba(${r},${g},${b},${alpha})`
    },
    previewColor(input, hex) { //shows a color while the picker is open, without an undo step, endPreview() puts the old one back before setProp() saves it
        const owners = input.dataset.owner === "many" ? levelEditor.selected() : [levelEditor.ownerOf(input)].filter(Boolean)
        const key = input.dataset.key
        if (!owners.length) return
        const preview = levelEditor.preview
        if (!preview || preview.key !== key || preview.owners.length !== owners.length || preview.owners.some((owner, i) => owner !== owners[i])) levelEditor.preview = { owners, key, values: owners.map(owner => owner[key]) }
        input.value = levelEditor.pickedColor(hex, levelEditor.preview.values[0])
        for (const owner of owners) owner[key] = input.value
        levelEditor.applyPreview(owners)
    },
    endPreview() {
        const preview = levelEditor.preview
        if (!preview) return
        levelEditor.preview = null
        preview.owners.forEach((owner, i) => { owner[preview.key] = preview.values[i] })
        levelEditor.applyPreview(preview.owners.filter(owner => owner === levelEditor.data || levelData.find(levelEditor.data, owner.id)))
    },
    applyPreview(owners) {
        if (levelEditor.isFullTest) return //the color shows once editing goes back to elements
        if (owners[0] === levelEditor.data) return levelData.applySettings(levelEditor.data)
        const ids = owners.map(owner => owner.id).filter(id => !levelEditor.isCodeChange([id])) //code only runs with the whole level, its preview would start the level over each time
        if (ids.length) levelData.rebuild(ids)
    },
    propValue(owner, prop) {
        return prop.read ? prop.read(owner) : owner[prop.key]
    },
    codeValue(value) { //a value written like code, for history labels
        return typeof value === "string" ? `"${value}"` : levelEditor.formatValue(value)
    },
    formatValue(value) {
        return typeof value === "number" ? String(Number(value.toFixed(6))) : String(value ?? "")
    },
    propKey(owner, prop) { //its name, the mouse over it shows what it does
        const tip = levelElements.tipOf(owner === levelEditor.data ? "level" : owner.type, prop)
        const scrub = prop.kind === "number" ? " le-scrub" : "" //drag it left or right to change the number
        return `<span class="color-var${scrub}"${tip ? ` title="${levelEditor.escape(tip)}"` : ""}>${prop.label || prop.key}</span><span class="color-symbol">:</span>`
    },
    propsCode(owners, props) { //their props as inline code fields
        return props.map(prop => levelEditor.fieldFor(owners, prop)).join("")
    },
    fieldFor(owners, prop) { //a prop written like code, for one owner or several, data-owner says which: "level", "many", or the selected element
        const isMany = owners.length > 1
        const owner = owners[0]
        const value = isMany ? levelEditor.manyValue(owners, prop) : levelEditor.propValue(owner, prop)
        const isMixed = isMany && value === undefined
        const key = levelEditor.propKey(owner, prop)
        const data = `aria-label="${levelEditor.escape(prop.label || prop.key)}" data-key="${prop.key}"${isMany ? ` data-owner="many"` : owner === levelEditor.data ? ` data-owner="level"` : ""}`
        let input
        if (prop.kind === "bool") {
            const state = isMixed ? " le-mixed" : value ? " is-on" : ""
            const text = isMixed ? "mixed" : value ? "true" : "false"
            const pressed = isMixed ? "mixed" : value ? "true" : "false"
            const tip = isMixed ? "mixed, some are on and some are off, click to turn it on for all" : "click to toggle"
            input = `<button type="button" class="le-code-bool${state}" ${data} aria-pressed="${pressed}" title="${tip}">${text}</button>`
        } else if (prop.kind === "select") {
            const options = typeof prop.options === "function" ? prop.options(owner) : prop.options
            const empty = isMixed || !options.includes(value) ? `<option value="" selected>${prop.emptyLabel || ""}</option>` : ""
            input = `<select ${data}>${empty}${options.map(option => `<option${option === value ? " selected" : ""}>${option}</option>`).join("")}</select>`
        } else if (prop.kind === "mask") {
            return levelEditor.maskField(owners, prop)
        } else if (prop.kind === "veto") { //only for one, sharedProps() leaves vetoes out
            return levelEditor.vetoField(owner, prop)
        } else if (prop.kind === "pool") { //only for one, sharedProps() leaves pools out
            return levelEditor.poolField(owner, prop)
        } else if (prop.kind === "ref") { //another element by id, from a list or picked by clicking it, only for one, sharedProps() leaves refs out
            const options = levelEditor.data.elements.filter(other => levelElements.isRefTo(owner, prop.key, other))
            const pick = levelEditor.codeCall("pick", "pick()", prop.key, !!(levelEditor.picking && levelEditor.picking.key === prop.key))
            const draw = prop.types.includes("path") ? ` ${levelEditor.codeCall("drawRef", "draw()", prop.key, levelEditor.pathDraw?.forKey === prop.key)}` : ""
            input = `<select ${data}><option value="">null</option>${options.map(other => `<option value="${other.id}"${other.id === value ? " selected" : ""} title="${levelEditor.escape(levelElements.summary(other))}">${other.type} #${other.id}</option>`).join("")}</select> ${pick}${draw}`
        } else {
            const isText = prop.kind === "text" || prop.kind === "color"
            const text = isMixed ? "" : levelEditor.formatValue(value)
            const placeholder = isMixed ? "mixed" : prop.placeholder || ""
            input = `${isText ? `<span class="le-quote">"</span>` : ""}<input class="le-value${isText ? " le-text" : ""}" ${data} value="${levelEditor.escape(text)}"${placeholder ? ` placeholder="${levelEditor.escape(placeholder)}"` : ""} style="width: ${levelEditor.fieldWidth(text || placeholder)}" spellcheck="false" autocomplete="off">${isText ? `<span class="le-quote">"</span>` : ""}`
            if (prop.kind === "color") input = `<input type="color" class="le-swatch" aria-label="${levelEditor.escape(prop.label || prop.key)} color picker" data-swatch value="${levelEditor.hexColor(isMixed ? "#000" : value)}" title="pick a color">${input}`
        }
        return `<div class="le-prop">${key} ${input}<span class="color-symbol">,</span></div>`
    },
    maskField(elements, prop) { //collides: [player map body], each name toggles, only the names that can collide back with all of them, or prop.names, like a zone's affects
        const choices = prop.names || levelElements.collision.names.filter(name => elements.every(el => levelElements.collision.isBack(el.type, name)))
        const arg = name => prop.key === "collides" ? name : `${prop.key}:${name}`
        const chips = choices.map(name => {
            const count = elements.filter(el => levelElements.collision.has(el[prop.key], name)).length
            const state = count === elements.length ? " le-on" : count ? " le-mixed" : ""
            return `<button class="le-chip${state}" data-command="collide" data-arg="${arg(name)}" title="${prop.names ? name : `cat.${name}`}${count && count < elements.length ? ", mixed, click to turn it on for all" : ""}">${name}</button>`
        }).join("")
        return `<div class="le-prop le-mask"><span class="color-var" title="${levelEditor.escape(levelElements.tipOf(elements[0].type, prop))}">${prop.label || prop.key}</span><span class="color-symbol">: [</span>${chips}<span class="color-symbol">],</span></div>`
    },
    vetoField(owner, prop) { //veto: [hydraBoss] list▾, crossed out like collides' names, click one to bring it back, the inline list crosses out or brings back what's picked, a tier's last one can't be vetoed
        const veto = owner[prop.key]
        const icons = levelEditor.mobIcons || {}
        const chips = veto.map(name => `<button class="le-chip" data-command="veto" data-arg="${prop.key}:${levelEditor.escape(name)}" title="vetoed, click to bring it back">${Object.hasOwn(icons, name) ? icons[name] : ""}${levelEditor.escape(name)}</button>`).join("")
        const options = prop.tiers().map(([label, names]) => `<optgroup label="${label}">${names.map(name => {
            const blocked = levelElements.vetoBlocks(prop, veto, name)
            return `<option value="${name}"${veto.includes(name) ? ` class="le-vetoed" title="vetoed, pick it to bring it back"` : ""}${blocked ? ` disabled title="${levelEditor.escape(blocked)}"` : ""}>${icons[name] || ""}<span>${name}</span></option>`
        }).join("")}</optgroup>`).join("")
        return `<div class="le-prop le-mask">${levelEditor.propKey(owner, prop)}<span class="color-symbol"> [</span>${chips}<span class="color-symbol">]</span> <select aria-label="${levelEditor.escape(prop.label || prop.key)}" class="le-inline-add le-rich-list" data-veto="${prop.key}" title="${levelEditor.escape(levelElements.tipOf(owner === levelEditor.data ? "level" : owner.type, prop))}"><option value="">list</option>${options}</select><span class="color-symbol">,</span></div>`
    },
    poolField(owner, prop) { //name: [starter grower] list▾, possible spawns, click one to remove it, empty defaults to random, the inline list adds or removes mobs (or a whole tier)
        const list = owner[prop.key]
        const icons = levelEditor.mobIcons || {}
        const empty = prop.empty || "random"
        const chips = list.length
            ? list.map(name => `<button class="le-chip le-on" data-command="spawnPool" data-arg="${prop.key}:${levelEditor.escape(name)}" title="possible spawn, click to remove">${Object.hasOwn(icons, name) ? icons[name] : ""}${levelEditor.escape(name)}</button>`).join("")
            : `<span class="le-comment" title="empty, defaults to ${levelEditor.escape(empty)}">${levelEditor.escape(empty)}</span>`
        const options = [
            ...(list.length ? [`<option value="clear" title="remove all and default to ${levelEditor.escape(empty)}">clear (${levelEditor.escape(empty)})</option>`] : []),
            ...prop.tiers().map(([label, names]) => {
                const allIn = names.length > 1 && names.every(name => list.includes(name))
                const groupAll = names.length > 1 ? `<option value="tier:${levelEditor.escape(label)}"${allIn ? ` class="le-picked" title="all ${levelEditor.escape(label)} ${prop.noun}s are in the list, pick to remove them"` : ` title="add all ${levelEditor.escape(label)} ${prop.noun}s"`}>all ${levelEditor.escape(label)}</option>` : ""
                return `<optgroup label="${levelEditor.escape(label)}">${groupAll}${names.map(name => {
                    const isPicked = list.includes(name)
                    return `<option value="${name}"${isPicked ? ` class="le-picked" title="in list, pick it to remove"` : ` title="pick it to add to possible spawns"`}>${icons[name] || ""}<span>${name}</span></option>`
                }).join("")}</optgroup>`
            }),
        ].join("")
        return `<div class="le-prop le-mask">${levelEditor.propKey(owner, prop)}<span class="color-symbol"> [</span>${chips}<span class="color-symbol">]</span> <select aria-label="${levelEditor.escape(prop.label || prop.key)}" class="le-inline-add le-rich-list" data-pool="${prop.key}" title="${levelEditor.escape(levelElements.tipOf(owner === levelEditor.data ? "level" : owner.type, prop))}"><option value="">list</option>${options}</select><span class="color-symbol">,</span></div>`
    },
    fieldWidth(text) { //as wide as its text, it's monospace, a little extra for the caret, an empty one is 2 wide to click
        const length = String(text).length
        return `${length ? Math.min(26, length + 0.25) : 2}ch`
    },
    codeHeader(title, comment = "", right = "", isEmpty = false) { //title { // #id   switch▾
        return `<div class="le-row"><span><span class="le-name">${title}</span> <span class="color-symbol">{</span>${isEmpty ? ` <span class="color-symbol">}</span>` : ""}${comment ? ` <span class="le-comment">// ${comment}</span>` : ""}</span><span class="le-fill"></span>${right}</div>`
    },
    inspectCode(el) { //the code, click it or edit to change it in the code panel
        const runtime = levelData.runtimes.get(el.id)
        return `${levelEditor.hotkeys(false, true)}<div class="le-row"><span><span class="le-name">code</span> <span class="le-comment">// #${el.id}</span></span></div>
            <pre class="le-code-view" data-command="editCode" title="edit the code">${levelEditor.escape(el.code) || " "}</pre>
            ${runtime && runtime.error ? `<div class="le-error">//${levelEditor.escape(runtime.error.message)}</div>` : ""}
            <div class="le-actions le-flush-x le-flush-bottom"><div class="le-grid le-even">${levelEditor.button("editCode", "edit code")}</div></div>`
    },
    inspectElement(el) {
        const type = levelElements.types[el.type]
        if (type && type.isCode) return levelEditor.inspectCode(el)
        const runtime = levelData.runtimes.get(el.id)
        const isShape = levelElements.groups.shape.includes(el.type)
        const isKey = el.type === "key" || el.type === "keyhole"
        const isBoss = levelElements.bossModes.includes(el.type)
        const isMobMode = levelElements.mobModes.includes(el.type)
        const isVertexEditable = levelElements.isVertexEditable(el)
        const shapes = isShape ? levelEditor.switchRow("shape", levelElements.groups.shape, el.type) :
            isKey ? levelEditor.switchRow("keyColor", levelElements.keyColors, el.color) :
                el.type === "zone" ? levelEditor.switchRow("zoneShape", ["box", "circle"], el.isCircle ? "circle" : "box") :
                    isBoss ? levelEditor.switchRow("bossType", levelElements.bossModes, el.type, name => levelElements.types[name].tip, name => levelElements.nameOf(name)) :
                        isMobMode ? levelEditor.switchRow("mobType", levelElements.mobModes, el.type, name => levelElements.types[name].tip, name => name === "smallMobs" ? "small" : levelElements.nameOf(name)) :
                            type?.rounds ? levelEditor.switchRow("round", type.rounds, el.type, name => levelEditor.roundTips[name], name => name === "fill" ? "rect" : name) :
                                el.type === "laser" ? levelEditor.switchRow("laserStyle", Object.keys(levelElements.laserStyles), el.style, name => name === "arc" ? "electricity, it hits a little wider than a beam" : "a dashed beam") :
                                    el.type === "joint" ? levelEditor.switchRow("jointKind", Object.keys(levelElements.jointKinds), el.kind, name => levelElements.jointKinds[name].tip) :
                                    type?.modes ? levelEditor.switchRow("triggerMode", type.modes, el.type, name => levelElements.types[name].tip) :
                                        type?.isGate ? levelEditor.switchRow("gate", Object.keys(levelElements.gates), levelElements.gateName(el), name => levelElements.gates[name].tip) : ""
        const props = type ? type.props : []
        const isVertexMode = levelEditor.vertexElement() === el
        const hasForceToggle = el.type === "block" || (el.type === "buzzsaw" && levelElements.isConstrained(el))
        const forceKeys = new Set(["force", "forceAngle", "forceMode", "forcePeriod"])
        const shown = props.filter(prop => (!prop.isShown || prop.isShown(el)) && !(hasForceToggle && forceKeys.has(prop.key)))
        const settings = levelEditor.propsCode([el], shown)
        const isTypeSwitch = isShape || isBoss || isMobMode || type?.rounds || type?.modes //a different type writes all different code, so edited code stays what it is
        return `${levelEditor.hotkeys(levelEditor.isCopyable(el), !(type && type.isSingleton))}
            <div class="le-code">${levelEditor.codeHeader(levelElements.nameOf(el.type), `#${el.id}`, el.edited && isTypeSwitch ? "" : shapes)}
                ${el.edited ? `<div class="le-prop le-comment le-wrap">//its code is edited, these change it too</div>` : ""}${settings}
                ${(type?.levelProps || []).map(key => levelEditor.fieldFor([levelEditor.data], levelEditor.findProp(key, levelEditor.data))).join("")}
                ${isVertexEditable ? (isVertexMode ? levelEditor.inspectVertices(el) : `<div class="le-prop">${levelEditor.codeCall("vertices", "vertices()", "", false)}<span class="color-symbol">,</span>${el.vertices ? ` <span class="le-comment">// [${el.vertices.length}]</span>` : ""}</div>`) : ""}
                ${levelEditor.isRoundable(el) ? `<div class="le-prop">${levelEditor.codeCallField("roundCorners", levelEditor.cornerSizeOf(el), `aria-label="corner size" data-corner-size`)}<span class="color-symbol">,</span></div>` : ""}
                ${levelEditor.transformLines([el])}
                ${levelEditor.orderLine([el])}
                ${el.type === "block" || el.type === "buzzsaw" ? levelEditor.inspectConstraints(el) + levelEditor.inspectJoints(el) : levelElements.ropeMobs.includes(el.type) ? levelEditor.inspectJoints(el, "ropes") : ""}
                ${hasForceToggle ? levelEditor.inspectForce(el, props.filter(prop => forceKeys.has(prop.key) && (!prop.isShown || prop.isShown(el)))) : ""}
                ${Array.isArray(el.spots) ? levelEditor.inspectSpots(el) : ""}
                ${levelElements.isLinkSource(el) ? levelEditor.inspectLinks(el) : ""}
            <span class="color-symbol">}</span></div>
            ${isVertexMode && levelEditor.vertex.error ? `<div class="le-error">//${levelEditor.escape(levelEditor.vertex.error)}</div>` : ""}
            ${runtime && runtime.error ? `<div class="le-error">//${levelEditor.escape(runtime.error.message)}</div>` : ""}
            ${levelEditor.actionRows([
                el.group ? levelEditor.button("group", "ungroup", "", true, "it's in a group, picked on its own from the explorer, ungroup takes the whole group apart") : "",
            ])}
            ${levelEditor.codeArea(el)}`
    },
    levelKindTips: { //the level info box's training | progression
        training: "training levels - single play, scripted, puzzles, linear path, set tech/guns/field",
        progression: "progression levels - repeatable, random, combat oriented, tech progression, easy traversal along multiple paths.",
    },
    switchRow(command, names, current, tip, text = name => name) { //dropdown at the top right of the info box that switches what it is, like map / block or training / progression
        const isMixed = !names.includes(current)
        const title = tip ? names.map(name => tip(name).startsWith(text(name)) ? tip(name) : `${text(name)}: ${tip(name)}`).join("\n") : levelEditor.tip(command)
        const options = (isMixed ? `<option value="" selected>mixed</option>` : "") +
            names.map(name => `<option value="${levelEditor.escape(name)}"${name === current ? " selected" : ""}${tip ? ` title="${levelEditor.escape(tip(name))}"` : ""}>${levelEditor.escape(text(name))}</option>`).join("")
        return `<select class="le-switch${isMixed ? " le-mixed" : ""}" aria-label="${levelEditor.escape(levelEditor.tip(command))}" data-switch="${command}" title="${levelEditor.escape(title)}">${options}</select>`
    },
    codeCall(command, text, arg = "", isOn = false, title = levelEditor.tip(command)) { //inline code-style action button, like settings' seedInspector()
        return `<button type="button" class="le-code-call${isOn ? " is-on" : ""}" data-command="${command}" data-arg="${levelEditor.escape(arg)}" aria-pressed="${!!isOn}" title="${levelEditor.escape(title)}">${text}</button>`
    },
    codeCallField(command, value, attributes, title = levelEditor.tip(command)) { //a codeCall() with a number to type in its parentheses, like rotate(90)
        const text = levelEditor.formatValue(value)
        return `<button type="button" class="le-code-call le-code-call-fn" data-command="${command}" title="${levelEditor.escape(title)}">${command}</button><span class="le-code-paren">(</span><input class="le-value le-call-arg" ${attributes} value="${levelEditor.escape(text)}" style="width: ${levelEditor.fieldWidth(text)}" spellcheck="false" autocomplete="off"><span class="le-code-paren">)</span>`
    },
    inspectLinks(el) { //what this trigger turns on and off, plus its test state, inline in the inspector's code style
        const linked = levelEditor.data.elements.filter(other => levelElements.isLinkedTo(other, el))
        const free = levelEditor.data.elements.filter(other => !linked.includes(other) && other.type !== "map" && !levelElements.isLinkFull(other) && levelElements.isRefTo(other, "link", el)) //maps link with pick() or from their own inspector, a level has too many to list
        const forced = levelData.forced.has(el.id) ? (levelData.forced.get(el.id) ? "on" : "off") : "auto"
        const tips = { auto: "it turns on and off by itself, like in a run", on: "hold it on while editing and quick testing, to try what it runs without walking to it", off: "hold it off while editing and quick testing" }
        const chips = linked.map(other => `<button type="button" class="le-chip le-on le-link-chip" data-command="unlink" data-arg="${other.id}" title="${levelEditor.escape(levelElements.summary(other))} — click to unlink">${levelEditor.escape(levelElements.nameOf(other.type))} <span class="le-id">#${other.id}</span><span class="le-chip-x" aria-hidden="true">×</span></button>`).join("")
        const pick = levelEditor.codeCall("pickLink", "pick()", "", !!(levelEditor.picking && levelEditor.picking.isLink))
        const add = free.length ? ` <select aria-label="add link" class="le-inline-add" data-link-to="${el.id}" title="pick an element from the list to link"><option value="">list</option>${free.map(other => `<option value="${other.id}">${levelEditor.escape(levelElements.summary(other))} #${other.id}</option>`).join("")}</select>` : ""
        const states = ["auto", "on", "off"].map(name => `<button type="button" class="le-code-opt${forced === name ? " is-on" : ""}" data-command="forceLink" data-arg="${el.id}:${name}" aria-pressed="${forced === name}" title="${tips[name]}">${name}</button>`).join("")
        return `<div class="le-prop le-mask"><span class="color-var" title="elements this trigger turns on and off">links</span><span class="color-symbol">: [</span>${chips}<span class="color-symbol">]</span> ${pick}${add}<span class="color-symbol">,</span></div>
            <div class="le-prop"><span class="color-var" title="hold this trigger on or off while editing and quick testing">testState</span><span class="color-symbol">: [</span><span class="le-code-opts">${states}</span><span class="color-symbol">],</span></div>`
    },
    inspectSpots(el) { //other places a boss could spawn, inline in the inspector's code style with editable coordinates and map click-to-place
        const place = levelEditor.codeCall("placeSpot", "place()", "", !!(levelEditor.picking && levelEditor.picking.isSpot))
        if (!el.spots.length) {
            return `<div class="le-prop"><span class="color-var" title="other places this boss could spawn at random">spots</span><span class="color-symbol">: []</span> ${place}<span class="color-symbol">,</span></div>`
        }
        const field = (i, axis, value) => {
            const text = levelEditor.formatValue(value)
            return `<input class="le-value" aria-label="spot ${i + 2} ${axis ? "y" : "x"}" data-spot="${i}:${axis}" value="${levelEditor.escape(text)}" style="width: ${levelEditor.fieldWidth(text)}" spellcheck="false" autocomplete="off">`
        }
        const rows = el.spots.map(([x, y], i) => `<div class="le-prop le-spot-row"><span class="color-symbol">[</span>${field(i, 0, x)}<span class="color-symbol">, </span>${field(i, 1, y)}<span class="color-symbol">],</span> <button type="button" class="le-spot-remove" data-command="removeSpot" data-arg="${i}" title="remove spot ${i + 2}">×</button> <button type="button" class="le-spot-jump" data-command="focusSpot" data-arg="${i}" title="go to spot ${i + 2}">// ${i + 2}</button></div>`).join("")
        return `<div class="le-prop"><span class="color-var" title="other places this boss could spawn at random">spots</span><span class="color-symbol">: [</span></div>
            ${rows}
            <div class="le-prop"><span class="color-symbol">]</span> ${place}<span class="color-symbol">,</span></div>`
    },
    inspectConstraints(el) { //constraints attached to this block or buzzsaw, plus add() to attach a new one
        const attached = levelEditor.data.elements.filter(other => other.type === "constraint" && (other.body === el.id || other.anchor === el.id))
        const chips = attached.map(other => `<button type="button" class="le-chip le-on" data-command="jumpTo" data-arg="${other.id}" title="${levelEditor.escape(levelElements.summary(other))} — click to select">#${other.id}</button>`).join("")
        const add = levelEditor.codeCall("constrain", "add()", "", false)
        return `<div class="le-prop le-mask"><span class="color-var" title="Matter.js constraints attached to this element">constraints</span><span class="color-symbol">: [</span>${chips}<span class="color-symbol">]</span> ${add}<span class="color-symbol">,</span></div>`
    },
    inspectJoints(el, label = "joints") { //the same for joints, or only a mob's ropes
        const attached = levelEditor.data.elements.filter(other => ["joint", "rope"].includes(other.type) && (other.body === el.id || other.anchor === el.id))
        const chips = attached.map(other => `<button type="button" class="le-chip le-on" data-command="jumpTo" data-arg="${other.id}" title="${levelEditor.escape(levelElements.summary(other))} — click to select">${other.kind || "rope"} #${other.id}</button>`).join("")
        return `<div class="le-prop le-mask"><span class="color-var" title="hinges, sliders, welds, and ropes attached to this element">${label}</span><span class="color-symbol">: [</span>${chips}<span class="color-symbol">]</span> ${label === "ropes" ? levelEditor.ropeCall() : levelEditor.jointCalls()}<span class="color-symbol">,</span></div>`
    },
    inspectForce(el, forceProps) { //force() toggle on blocks and constrained buzzsaws, expanding its settings inline when on
        const toggle = levelEditor.codeCall("blockForce", "force()", "", !!el.hasForce)
        if (!el.hasForce) return `<div class="le-prop">${toggle}<span class="color-symbol">,</span></div>`
        const fields = levelEditor.propsCode([el], forceProps)
        return `<div class="le-prop">${toggle} <span class="color-symbol">{</span></div><div class="le-sub-props">${fields}</div><div class="le-prop"><span class="color-symbol">},</span></div>`
    },
    inspectVertices(el) { //vertices() highlighted on, sides buttons for maps and blocks, and the vertices to edit as text, an x y pair on each line
        const count = levelElements.points(el).length
        const toggle = levelEditor.codeCall("vertices", "vertices()", "", true)
        const sides = levelElements.groups.shape.includes(el.type) || levelElements.types[el.type]?.hasSides ?
            `<span class="le-segment">${levelEditor.button("sides", "−", "-1", false, "remove the highlighted vertex, or with none highlighted the one that changes the shape least")}<span class="le-count">${count}</span>${levelEditor.button("sides", "+", "1", false, "add a vertex just before the highlighted one, or with none highlighted in the middle of the longest edge")}</span>` :
            `<span class="le-comment">// [${count}]</span>`
        const curveHint = levelElements.types[el.type]?.hasCurves ? `<div class="le-prop le-comment le-wrap">//double click a vertex to curve it or make it a corner, drag its handle's squares to bend it</div>` : ""
        const text = levelEditor.vertex.error ? levelEditor.vertex.text : levelElements.pathText(el, "\n")
        const rows = Math.min(12, Math.max(3, text.split("\n").length)) //more scroll, or drag its corner
        return `<div class="le-prop">${toggle} ${sides}</div>${curveHint}
            <div class="le-prop"><textarea class="le-path" data-vertices rows="${rows}" spellcheck="false" title="x y pairs around the center, like spawn.mapVertex">${levelEditor.escape(text)}</textarea></div>`
    },
    transformLines(elements) { //scale(2), rotate(90) and flip(↔) flip(↕) as code calls inside { ... }
        const lines = []
        if (elements.some(levelElements.isScalable)) {
            lines.push(`<div class="le-prop">${levelEditor.codeCallField("scale", levelEditor.scaleFactor, `aria-label="scale factor" data-scale-factor`)}<span class="color-symbol">,</span></div>`)
        }
        if (elements.some(levelElements.isRotatable)) {
            lines.push(`<div class="le-prop">${levelEditor.codeCallField("rotate", levelEditor.rotateDegrees, `aria-label="rotate degrees" data-rotate-degrees`, "rotate clockwise by this many degrees, shift for counterclockwise")}<span class="color-symbol">,</span></div>`)
        }
        const canFlip = !elements.every(el => levelElements.isCode(el)) &&
            !elements.every(el => el.type === "constraint" || el.type === "rope") &&
            (elements.length >= 2 || levelElements.canFlip(elements[0]))
        if (canFlip) {
            lines.push(`<div class="le-prop"><button type="button" class="le-code-call" data-command="flip" data-arg="x" title="mirror left and right">flip(<span class="le-code-arg">↔</span>)</button> <button type="button" class="le-code-call" data-command="flip" data-arg="y" title="mirror up and down">flip(<span class="le-code-arg">↕</span>)</button><span class="color-symbol">,</span></div>`)
        }
        return lines.join("")
    },
    sharedProps(elements) { //props every selected element has, to change them all at once
        const first = levelElements.types[elements[0].type]?.props || []
        return first.filter(prop => prop.kind !== "ref" && prop.kind !== "veto" && prop.kind !== "pool" && elements.every(el => levelEditor.findProp(prop.key, el)?.kind === prop.kind && (!prop.isShown || prop.isShown(el))))
    },
    manyValue(elements, prop) { //their value if they all match, or undefined
        const values = elements.map(el => levelEditor.propValue(el, levelEditor.findProp(prop.key, el)))
        return values.every(value => value === values[0]) ? values[0] : undefined
    },
    actionRows(lines, isLast = false) { //the inspector's bottom buttons, touching, each line split evenly, isLast reaches the inspector's bottom edge
        const rows = lines.filter(Boolean).map(line => `<div class="le-grid le-even">${line}</div>`).join("")
        return rows ? `<div class="le-actions le-flush-x${isLast ? " le-flush-bottom" : ""}">${rows}</div>` : ""
    },
    isDrawing(elements) { //all drawing elements (isDrawing types), only they show to top and to bottom
        return elements.every(el => levelElements.types[el.type]?.isDrawing)
    },
    elementCodeText(el) { //what the info box's code box starts with: its edited code, or what its settings make, without the link's if
        const { names, context } = levelData.codeNames(levelEditor.data)
        return levelData.sectionsText(levelData.typeCode(el, names.get(el.id), context))
    },
    sharedProblem(candidate) { //why this change would stop the level's one function from being read, like declaring a variable another element declares, a problem it already has doesn't block fixing it
        return levelData.codeProblem(levelEditor.data) ? "" : levelData.codeProblem(candidate)
    },
    applyElementCode(id, text) { //from the code panel, code that can't be read returns why and changes nothing, code the same as its settings make isn't edited
        const el = levelData.find(levelEditor.data, id)
        if (!el) return ""
        const { names, context } = levelData.codeNames(levelEditor.data)
        const name = names.get(el.id)
        const refs = Object.fromEntries(levelData.editedRefs(levelEditor.data, el).map(other => [other, names.get(other)]).filter(([, refName]) => refName)) //id: the name it has now, export renames them if they change
        try {
            levelData.editedFunction(text, Object.values(refs), levelElements.isLinkSource(el) ? name : "") //only reads it, nothing runs
        } catch (error) {
            return error.message
        }
        const candidate = { ...levelEditor.data, elements: levelEditor.data.elements.map(other => other === el ? { ...el, edited: { name, text, names: refs } } : other) }
        const problem = levelEditor.sharedProblem(candidate)
        if (problem) return problem
        const made = levelData.sectionsText(levelElements.types[el.type].code(el, name, context))
        levelEditor.edit(`edit code ${levelEditor.describe([el])}`, () => {
            if (text.trim() === made.trim()) delete el.edited
            else el.edited = { name, text, names: refs }
            return [el.id]
        })
        levelEditor.renderRight()
        return ""
    },
    showCodeError(message) { //the code panel's red line under its name, until it closes or applies
        const panel = document.getElementById("level-editor-code")
        let line = panel.querySelector(".le-panel-error")
        if (!line) {
            line = document.createElement("div")
            line.className = "le-error le-panel-error"
            panel.querySelector(".le-panel-box").before(line)
        }
        line.textContent = `//can't run this: ${message}`
    },
    codeArea(el) { //the info box's bottom: edit code and revert, then the code it runs
        const buttons = levelElements.isCodeEditable(el) ? `<div class="le-grid le-even le-flush-x le-code-buttons">${levelEditor.button("editElementCode", "edit code")}${levelEditor.button("revertElementCode", "revert", "", false, el.edited ? undefined : "nothing to revert, its code is what its settings make", { disabled: !el.edited })}</div>` : ""
        return `${buttons}<pre class="le-js-view">${levelEditor.highlight(levelData.elementCode(levelEditor.data, el))}</pre>`
    },
    colorPanel() { //the code panel's colors, like the info box's code box, once a frame at most, pasted levels can be long
        if (levelEditor.isPanelColoring) return
        levelEditor.isPanelColoring = true
        requestAnimationFrame(() => {
            levelEditor.isPanelColoring = false
            for (const box of document.querySelectorAll("#level-editor-code textarea")) {
                if (!box.offsetParent) continue //hidden
                const colors = box.previousElementSibling
                colors.innerHTML = levelEditor.highlight(box.value) + "\n" + levelEditor.codeFocusBands(box)
                colors.scrollTop = box.scrollTop
                colors.scrollLeft = box.scrollLeft
            }
        })
    },
    codeFocusBands(box) { //the lines the panel opened for, behind the text
        const ranges = levelEditor.whole?.ranges
        if (!ranges) return ""
        const height = parseFloat(getComputedStyle(box).lineHeight)
        const top = parseFloat(getComputedStyle(box).paddingTop)
        return ranges.map(range => `<span class="le-code-focus" style="top:${top + range.start * height}px;height:${(range.end - range.start) * height}px"></span>`).join("")
    },
    highlight(text) { //javascript in the editor's code colors, --le-code in style.css: comments, strings, numbers, keywords, and function calls, the rest stays plain, html to put in a pre
        const pattern = /(\/\/.*|\/\*[\s\S]*?(?:\*\/|$))|("(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?|`(?:[^`\\]|\\.)*`?)|(\b\d+(?:\.\d+)?(?:e-?\d+)?\b|\b(?:true|false|null|undefined)\b)|(\b(?:const|let|var|if|else|for|while|do|return|function|new|this|of|in|break|continue|typeof|switch|case)\b)|([A-Za-z_$][\w$]*(?=\s*\())/g
        const kinds = ["le-hl-comment", "le-hl-string", "le-hl-number", "le-hl-keyword", "le-hl-call"]
        let html = ""
        let last = 0
        for (const match of text.matchAll(pattern)) {
            html += levelEditor.escape(text.slice(last, match.index))
            html += `<span class="${kinds[match.slice(1).findIndex(Boolean)]}">${levelEditor.escape(match[0])}</span>`
            last = match.index + match[0].length
        }
        return html + levelEditor.escape(text.slice(last))
    },
    hotkeys(isCopyable, isDeletable) { //cut, copy, and paste's keys on the left, delete's on the right, drawn like the other key caps, clicking one does it too
        const cap = (command, text, arg = "") => `<button class="pause-hint le-key-cap le-hotkey" data-command="${command}" data-arg="${arg}" title="${command}"><strong class="key-input-train">${text}</strong></button>`
        const keys = (isCopyable ? [cap("cut", levelEditor.keyText("mod+x")), cap("copy", levelEditor.keyText("mod+c")), cap("paste", levelEditor.keyText("mod+v"), "view")] : []).join("")
        return isCopyable || isDeletable ? `<div class="le-hotkeys"><span class="le-hotkey-group">${keys}</span>${isDeletable ? cap("delete", "DEL") : ""}</div>` : ""
    },
    orderLine(elements) { //draw order for drawing elements, inline code calls inside { ... }
        if (!levelEditor.isDrawing(elements)) return ""
        return `<div class="le-prop">${levelEditor.codeCall("arrange", "toTop()", "top", false, "above the other drawings in its layer, it moves to the end of the list, layer says under or over the player")} ${levelEditor.codeCall("arrange", "toBottom()", "bottom", false, "below the other drawings in its layer, it moves to the start of the list, layer says under or over the player")}<span class="color-symbol">,</span></div>`
    },
    alignButtons() { //each lines the selection up with its outermost edge or its middle, see alignIcon()
        return ["left", "center", "right", "top", "middle", "bottom"].map(edge => levelEditor.button("align", levelEditor.alignIcon(edge), edge, false, `align ${edge}${edge === "center" || edge === "middle" ? "s" : " edges"}`)).join("")
    },
    inspectMany(elements) {
        const isShapes = elements.every(el => levelElements.groups.shape.includes(el.type)) && elements.every(el => !el.edited)
        const isKeys = elements.every(el => el.type === "key" || el.type === "keyhole")
        const isZones = elements.every(el => el.type === "zone")
        const isBosses = elements.every(el => levelElements.bossModes.includes(el.type)) && elements.every(el => !el.edited)
        const isMobModes = elements.every(el => levelElements.mobModes.includes(el.type)) && elements.every(el => !el.edited)
        const topSwitch = isShapes ? levelEditor.switchRow("shape", levelElements.groups.shape, elements.every(el => el.type === elements[0].type) ? elements[0].type : "") :
            isKeys ? levelEditor.switchRow("keyColor", levelElements.keyColors, elements.every(el => el.color === elements[0].color) ? elements[0].color : "") :
                isZones ? levelEditor.switchRow("zoneShape", ["box", "circle"], elements.every(el => !!el.isCircle === !!elements[0].isCircle) ? (elements[0].isCircle ? "circle" : "box") : "") :
                    isBosses ? levelEditor.switchRow("bossType", levelElements.bossModes, elements.every(el => el.type === elements[0].type) ? elements[0].type : "", name => levelElements.types[name].tip, name => levelElements.nameOf(name)) :
                        isMobModes ? levelEditor.switchRow("mobType", levelElements.mobModes, elements.every(el => el.type === elements[0].type) ? elements[0].type : "", name => levelElements.types[name].tip, name => name === "smallMobs" ? "small" : levelElements.nameOf(name)) : ""
        const props = levelEditor.sharedProps(elements)
        const transforms = levelEditor.transformLines(elements)
        const order = levelEditor.orderLine(elements)
        const joint = elements.length === 2 && levelEditor.selectedHolds(levelElements.ropeHolds).length === 2 ? `<div class="le-prop">${levelEditor.selectedHolds().length === 2 ? levelEditor.jointCalls() : levelEditor.ropeCall()}<span class="color-symbol">,</span></div>` : ""
        const hasBody = props.length > 0 || !!transforms || !!order || !!joint
        return `<canvas class="le-minimap" data-selection-map title="what's selected, click to fit it in the view"></canvas>${levelEditor.hotkeys(elements.some(levelEditor.isCopyable), elements.some(el => !levelEditor.isSingleton(el)))}<div class="le-code">${levelEditor.codeHeader("selected", String(elements.length), topSwitch, !hasBody)}${hasBody ? `${levelEditor.propsCode(elements, props)}${transforms}${order}${joint}<span class="color-symbol">}</span>` : ""}</div>
            ${levelEditor.actionRows([
            levelEditor.alignButtons(),
            levelEditor.button("group", elements.some(el => el.group) ? "ungroup" : "group", "", elements.some(el => el.group)),
        ], true)}`
    },
    inspectAnalysis() { //the analysis in the inspector, each line about elements goes to them when clicked
        const report = levelEditor.analysisReport || levelEditor.runAnalysis()
        const escape = levelEditor.escape
        const selected = new Set(levelEditor.selection)
        const clear = `<div class="le-analysis-section">//clear check</div>${levelEditor.clearLine()}`
        const lines = clear + report.sections.map(section => `<div class="le-analysis-section">//${escape(section.title)}</div>` + section.lines.map(line => {
            const ids = line.ids || []
            const body = `<span class="le-analysis-status">${line.status}</span> <span class="le-analysis-label">${escape(line.label)}</span>${line.value ? ` <span class="le-analysis-value">${escape(line.value)}</span>` : ""}${line.text ? `<span class="le-analysis-text">${escape(line.text)}</span>` : ""}`
            const isCurrent = ids.some(id => selected.has(id))
            if (!ids.length && line.command && levelEditor.commands[line.command]) { //clicking runs what fixes it, like experiment for no loadout
                return `<button class="le-analysis-line le-${line.status}" data-command="${line.command}" title="${escape(levelEditor.tip(line.command))}">${body}</button>`
            }
            if (!ids.length && line.add && levelElements.types[line.add]) { //clicking adds what fixes it
                const label = levelElements.types[line.add].label
                return `<button class="le-analysis-line le-${line.status}" data-command="fixProblem" data-arg="${line.add}" title="add ${escape(label)} in the middle of the view">${body}<span class="le-analysis-add">+ ${escape(label)}</span></button>`
            }
            const it = ids.length > 1 ? "them" : "it"
            const repair = line.repair && ids.length ? `<button class="le-analysis-repair le-${line.status}" data-command="repairProblem" data-arg="${line.repair}:${ids.join(",")}" title="one undo step">↳ ${{ ground: `move ${it} onto the ground`, lift: `lift ${it} out of the map`, delete: `delete ${it}` }[line.repair]}</button>` : ""
            return ids.length ?
                `<button class="le-analysis-line le-${line.status}${isCurrent ? " le-current" : ""}" data-command="jumpProblem" data-arg="${ids.join(",")}" title="go to it${ids.length > 1 ? `, ${ids.length} of them, click again for the next` : ""}">${body}</button>${repair}` :
                `<div class="le-analysis-line le-${line.status}">${body}</div>`
        }).join("")).join("")
        return `<div class="le-row"><span class="le-name">issues</span><span class="le-fill"></span><span class="le-segment">${levelEditor.button("closeAnalysis", "×")}</span></div>
            <div class="le-analysis">${lines}</div>`
    },
    applyLevelCode(text) { //code that can't be read returns why and changes nothing, the level starts again to run it, nothing but comments is no code
        try {
            levelData.editedFunction(text) //only reads it, nothing runs
        } catch (error) {
            return error.message
        }
        const problem = levelEditor.sharedProblem({ ...levelEditor.data, levelCode: text })
        if (problem) return problem
        const isEmpty = !text.split("\n").some(line => line.trim() && !line.trim().startsWith("//"))
        if (levelEditor.edit(isEmpty ? "delete level code" : "edit level code", data => {
            data.levelCode = isEmpty ? "" : text
            return []
        })) levelEditor.restart(true, true) //the level's code runs when it starts
        levelEditor.renderRight()
        return ""
    },
    levelCodeArea() { //the level info box's bottom: edit code, which edits it in the code panel, delete above its code once it has some, and default for the level properties
        const code = levelEditor.data.levelCode
        const defaults = levelEditor.button("levelDefaults", "default")
        if (!code.trim()) return `<div class="le-grid le-even le-flush-x le-flush-bottom le-code-buttons">${levelEditor.button("levelCode", "edit code")}${defaults}</div>`
        return `<div class="le-grid le-even le-flush-x le-code-buttons">${levelEditor.button("levelCode", "edit code")}${levelEditor.button("deleteLevelCode", "delete", "", false, "delete the level code")}${defaults}</div>
            <pre class="le-js-view">${levelEditor.highlight(code)}</pre>`
    },
    levelCodeLinks() { //code pieces from imports and older levels, and elements with edited code, each selects it
        const pieces = levelEditor.data.elements.filter(el => levelElements.isCode(el))
        const edited = levelEditor.data.elements.filter(el => el.edited)
        const row = (el, text) => {
            const runtime = levelData.runtimes.get(el.id)
            return `<button class="le-code-link${runtime && runtime.error ? " le-code-link-error" : ""}" data-command="jumpTo" data-arg="${el.id}" title="${runtime && runtime.error ? levelEditor.escape(runtime.error.message) : "select it and go to it"}"><span>${levelEditor.escape(text)}</span><span class="le-id">#${el.id}</span></button>`
        }
        return (pieces.length ? `<div class="le-prop le-comment le-wrap">//imported code, it runs in its place in the level</div>${pieces.map(el => row(el, levelElements.codeTitle(el))).join("")}` : "") +
            (edited.length ? `<div class="le-prop le-comment le-wrap">//elements with edited code</div>${edited.map(el => row(el, levelElements.nameOf(el.type))).join("")}` : "")
    },
    minimap: { key: null, layer: null, bounds: null, height: 0 }, //the level info box's map of the whole level, its map drawing is kept until the map changes
    minimapBounds() { //around the open space the entrance is in, with a margin, so a room inside huge walls, like a training level, isn't a speck, an open level is all of its map
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
        for (const who of map) {
            minX = Math.min(minX, who.bounds.min.x)
            minY = Math.min(minY, who.bounds.min.y)
            maxX = Math.max(maxX, who.bounds.max.x)
            maxY = Math.max(maxY, who.bounds.max.y)
        }
        const spawn = levelEditor.data.elements.find(el => el.type === "spawn") || m.spawnPos
        const doors = [spawn, { x: level.exit.x + 50, y: level.exit.y - 30 }].filter(p => Number.isFinite(p.x) && Number.isFinite(p.y))
        if (minX === Infinity) {
            if (!doors.length) return { x: -1000, y: -1000, width: 2000, height: 2000 }
            minX = Math.min(...doors.map(p => p.x)) - 1000
            maxX = Math.max(...doors.map(p => p.x)) + 1000
            minY = Math.min(...doors.map(p => p.y)) - 1000
            maxY = Math.max(...doors.map(p => p.y)) + 1000
        }
        const cell = Math.max(100, Math.sqrt((maxX - minX) * (maxY - minY) / 5000)) //about 5000 cells at most
        const columns = Math.ceil((maxX - minX) / cell)
        const rows = Math.ceil((maxY - minY) / cell)
        const index = (i, j) => j * columns + i
        const seen = new Uint8Array(columns * rows) //1 open and reached, 2 map
        const isMap = (i, j) => Matter.Query.point(map, { x: minX + (i + 0.5) * cell, y: minY + (j + 0.5) * cell }).length > 0
        const stack = []
        for (const p of doors) { //the doors' cells are open even if the cell's middle is in the floor
            const i = Math.floor((p.x - minX) / cell)
            const j = Math.floor((p.y - minY) / cell)
            if (i >= 0 && j >= 0 && i < columns && j < rows && !seen[index(i, j)]) {
                seen[index(i, j)] = 1
                stack.push([i, j])
            }
        }
        let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity
        while (stack.length) {
            const [i, j] = stack.pop()
            left = Math.min(left, i)
            right = Math.max(right, i)
            top = Math.min(top, j)
            bottom = Math.max(bottom, j)
            for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const a = i + di, b = j + dj
                if (a < 0 || b < 0 || a >= columns || b >= rows || seen[index(a, b)]) continue
                if (isMap(a, b)) {
                    seen[index(a, b)] = 2
                    continue
                }
                seen[index(a, b)] = 1
                stack.push([a, b])
            }
        }
        if (left !== Infinity) { //the open space, one cell more on each side so its walls show
            minX += (left - 1) * cell
            maxX = minX + (right - left + 3) * cell
            minY += (top - 1) * cell
            maxY = minY + (bottom - top + 3) * cell
        }
        const pad = 0.04 * Math.max(maxX - minX, maxY - minY) + 50
        return { x: minX - pad, y: minY - pad, width: maxX - minX + 2 * pad, height: maxY - minY + 2 * pad }
    },
    minimapColors: new Map(), //one entry per fallback, shared by both previews
    minimapColor(style, fallback) { //the level's color, unless it's too faint to see on the minimap's background, like a level that hides its map
        const background = levelEditor.data.background
        const cached = levelEditor.minimapColors.get(fallback)
        if (cached && cached.style === style && cached.background === background) return cached.color
        const contrast = levelAnalysis.contrast(style, background)
        const color = contrast !== null && contrast < 1.5 ? fallback : style
        levelEditor.minimapColors.set(fallback, { style, background, color })
        return color
    },
    traceBodies(c, list, view) { //every body's outline in one path, a compound body's parts without its hull
        for (const who of list) {
            if (view && !Matter.Bounds.overlaps(who.bounds, view)) continue
            const parts = who.parts
            const count = parts?.length || 1
            for (let partIndex = count > 1 ? 1 : 0; partIndex < count; partIndex++) {
                const part = parts?.[partIndex] || who
                const v = part.vertices
                c.moveTo(v[0].x, v[0].y)
                for (let i = 1; i < v.length; i++) c.lineTo(v[i].x, v[i].y)
                c.closePath()
            }
        }
    },
    minimapPoint(canvas, event) { //the level point under a click on the minimap, the panel's zoom doesn't matter since both are measured on screen
        const map = levelEditor.minimap
        const rect = canvas.getBoundingClientRect()
        const sx = (event.clientX - rect.left) / rect.width * map.cssWidth
        const sy = (event.clientY - rect.top) / rect.height * map.height
        return { x: map.bounds.x + (sx - map.offset.x) / map.scale, y: map.bounds.y + (sy - map.offset.y) / map.scale }
    },
    drawMinimap() { //each frame while the level info box shows, the kept drawing of the map, then blocks, the view, and the player
        const canvas = document.querySelector("#level-editor-right [data-minimap]")
        if (!canvas) return
        const width = canvas.clientWidth
        if (!width) return
        const data = levelEditor.data
        const mm = levelEditor.minimap
        const dpr = window.devicePixelRatio || 1
        const key = `${map.length}:${map[0]?.id}:${map[map.length - 1]?.id}:${data.mapColor}:${data.background}` //the map was rebuilt, a linked piece came or went, or its colors changed
        const step = levelEditor.history.steps[levelEditor.history.index] //and after every change
        if (mm.key !== key || mm.step !== step || mm.cssWidth !== width || mm.dpr !== dpr || !mm.layer) {
            mm.step = step
            const bounds = levelEditor.minimapBounds()
            const height = Math.round(Math.max(50, Math.min(150, width * bounds.height / bounds.width)))
            const scale = Math.min(width / bounds.width, height / bounds.height)
            Object.assign(mm, { key, cssWidth: width, dpr, bounds, height, scale, offset: { x: (width - bounds.width * scale) / 2, y: (height - bounds.height * scale) / 2 } })
            canvas.style.height = `${height}px` //and inspectLevel() gives a new canvas this height, a redrawn info box would otherwise stretch the kept drawing to the css height
            const layer = mm.layer || (mm.layer = document.createElement("canvas"))
            layer.width = Math.round(width * dpr)
            layer.height = Math.round(height * dpr)
            const c = layer.getContext("2d")
            c.fillStyle = data.background
            c.fillRect(0, 0, layer.width, layer.height)
            c.setTransform(dpr * scale, 0, 0, dpr * scale, dpr * (mm.offset.x - bounds.x * scale), dpr * (mm.offset.y - bounds.y * scale))
            c.beginPath()
            levelEditor.traceBodies(c, map)
            c.fillStyle = levelEditor.minimapColor(data.mapColor, "#444")
            c.fill()
        }
        const pixels = { width: Math.round(width * dpr), height: Math.round(mm.height * dpr) }
        if (canvas.width !== pixels.width || canvas.height !== pixels.height) Object.assign(canvas, pixels)
        const c = canvas.getContext("2d")
        c.setTransform(1, 0, 0, 1, 0, 0)
        c.clearRect(0, 0, canvas.width, canvas.height)
        c.drawImage(mm.layer, 0, 0)
        c.setTransform(dpr * mm.scale, 0, 0, dpr * mm.scale, dpr * (mm.offset.x - mm.bounds.x * mm.scale), dpr * (mm.offset.y - mm.bounds.y * mm.scale))
        c.beginPath() //blocks and platforms move, so they're drawn each frame
        levelEditor.traceBodies(c, body)
        levelEditor.traceBodies(c, composite)
        c.fillStyle = levelEditor.minimapColor(data.blockColor, "rgba(140,140,140,0.85)")
        c.fill()
        const door = (x, y, bottom, top, style) => { //the entrance and exit's arch, a rectangle with a rounded top, like level.enter.draw(), at least 9 pixels wide so a big level's doors don't vanish
            const k = Math.max(1, 9 / (100 * mm.scale))
            const cx = x + 50
            const at = (dx, dy) => [cx + (dx - 50) * k, y + bottom + (dy - bottom) * k] //grows from the middle of the floor
            c.beginPath()
            c.moveTo(...at(0, bottom))
            c.lineTo(...at(0, -80))
            c.bezierCurveTo(...at(0, top), ...at(100, top), ...at(100, -80))
            c.lineTo(...at(100, bottom))
            c.closePath()
            c.fillStyle = style
            c.fill()
        }
        door(level.enter.x, level.enter.y, 30, -170, "#999") //the game's entrance is #ccc, darker so it shows on the minimap's background
        door(level.exit.x, level.exit.y, level.exit.bottomOffset, -170, "#6cd0d0") //the game's exit is a faint cyan, level.exit.fill, a stronger one so it shows
        const view = levelEditor.viewBounds()
        c.lineWidth = 1 / mm.scale
        c.strokeStyle = levelEditor.colors.select
        c.strokeRect(view.x, view.y, view.width, view.height)
        if (!levelEditor.isCamera) { //the player's head, like m.draw(): a circle, and a little eye circle toward the mouse joined to its edge by a line
            const r = Math.max(30, 4.5 / mm.scale)
            c.save()
            c.translate(m.pos.x, m.pos.y)
            c.rotate(m.angle)
            c.beginPath()
            c.arc(0, 0, r, 0, 2 * Math.PI)
            c.fillStyle = "#fff"
            c.fill()
            c.arc(r / 2, 0, r * 0.15, 0, 2 * Math.PI) //no moveTo, so the path draws the line from the head's edge to the eye, like the game's
            c.strokeStyle = "#333"
            c.lineWidth = 1 / mm.scale
            c.stroke()
            c.restore()
        }
    },
    drawSelectionMap() { //each frame while several are selected, a close up of them: the map and blocks around them faded, and their outlines in the selection's cyan
        const canvas = document.querySelector("#level-editor-right [data-selection-map]")
        if (!canvas) return
        const width = canvas.clientWidth
        const elements = levelEditor.selected()
        if (!width || !elements.length) return
        const b = levelElements.unionBounds(elements)
        const pad = 0.12 * Math.max(b.width, b.height) + 40
        const bounds = { x: b.x - pad, y: b.y - pad, width: b.width + 2 * pad, height: b.height + 2 * pad }
        const height = Math.round(Math.max(50, Math.min(150, width * bounds.height / bounds.width)))
        const scale = Math.min(width / bounds.width, height / bounds.height)
        const dpr = window.devicePixelRatio || 1
        const pixels = { width: Math.round(width * dpr), height: Math.round(height * dpr) }
        if (canvas.width !== pixels.width || canvas.height !== pixels.height) Object.assign(canvas, pixels)
        if (canvas.style.height !== `${height}px`) canvas.style.height = `${height}px` //a new canvas could match the old one's pixels and keep the css height
        const data = levelEditor.data
        const c = canvas.getContext("2d")
        c.setTransform(1, 0, 0, 1, 0, 0)
        c.fillStyle = data.background
        c.fillRect(0, 0, canvas.width, canvas.height)
        const view = { min: { x: bounds.x - (width / scale - bounds.width) / 2, y: bounds.y - (height / scale - bounds.height) / 2 } } //what the canvas shows, wider than bounds on one side
        view.max = { x: view.min.x + width / scale, y: view.min.y + height / scale }
        c.setTransform(dpr * scale, 0, 0, dpr * scale, -dpr * view.min.x * scale, -dpr * view.min.y * scale)
        c.globalAlpha = 0.35 //the level faded, so what's selected stands out
        c.beginPath()
        levelEditor.traceBodies(c, map, view)
        c.fillStyle = levelEditor.minimapColor(data.mapColor, "#444")
        c.fill()
        c.beginPath()
        levelEditor.traceBodies(c, body, view)
        levelEditor.traceBodies(c, composite, view)
        c.fillStyle = levelEditor.minimapColor(data.blockColor, "rgba(140,140,140,0.85)")
        c.fill()
        c.globalAlpha = 1
        c.lineWidth = 1.5 / scale
        c.lineJoin = "round"
        for (const el of elements) { //like outline(), on this canvas
            c.beginPath()
            if (el.type === "laser") {
                c.moveTo(el.x, el.y)
                c.lineTo(el.x2, el.y2)
            } else {
                const points = levelElements.types[el.type]?.outlinePoints?.(el) || levelElements.points(el)
                if (!points.length) continue
                c.moveTo(points[0].x, points[0].y)
                for (let i = 1; i < points.length; i++) c.lineTo(points[i].x, points[i].y)
                if (!levelElements.isOpen(el)) c.closePath()
            }
            if (!levelElements.isOpen(el) && el.type !== "laser") {
                c.fillStyle = "rgba(0,170,255,0.25)"
                c.fill()
            }
            c.strokeStyle = levelEditor.colors.select
            c.stroke()
        }
    },
    minimapTeleport(canvas, event) { //a click on the minimap, the player goes there, or up out of the map if that's in it
        const point = levelEditor.minimapPoint(canvas, event)
        const context = levelAnalysis.context(levelEditor.data, {})
        for (let i = 0; i < 80 && levelAnalysis.inMap(context, point); i++) point.y -= 25
        levelEditor.teleport(point)
    },
    inspectLevel() { //nothing selected, the minimap, the level's properties, code pieces and elements with edited code to go to, then its code at the bottom
        const height = levelEditor.minimap.height ? ` style="height: ${levelEditor.minimap.height}px"` : "" //the kept drawing's height, see drawMinimap()
        return `<canvas class="le-minimap" data-minimap${height} title="the whole level, click to go there"></canvas>
            <div class="le-code">${levelEditor.codeHeader("level", "", levelEditor.switchRow("levelKind", ["training", "progression"], levelEditor.data.isTraining ? "training" : "progression", name => levelEditor.levelKindTips[name]))}${levelEditor.propsCode([levelEditor.data], levelElements.level.props.filter(prop => !prop.isShown || prop.isShown(levelEditor.data)))}<span class="color-symbol">}</span></div>
            ${levelEditor.nameError ? `<div class="le-error">//name not changed: ${levelEditor.escape(levelEditor.nameError)}</div>` : ""}
            ${levelData.codeError ? `<div class="le-error">//${levelEditor.escape(levelData.codeError.message)}</div>` : ""}
            ${levelEditor.levelCodeLinks()}
            ${levelEditor.levelCodeArea()}`
    },
    revertField(input) {
        if (input.matches && input.matches("[data-vertices]") && levelEditor.vertexElement()) {
            levelEditor.vertex.error = ""
            input.value = levelElements.pathText(levelEditor.vertexElement(), "\n")
            return
        }
        if (input.dataset?.rotateDegrees !== undefined) {
            input.value = levelEditor.formatValue(levelEditor.rotateDegrees)
            input.style.width = levelEditor.fieldWidth(input.value)
            return
        }
        if (input.dataset?.scaleFactor !== undefined) {
            input.value = levelEditor.formatValue(levelEditor.scaleFactor)
            input.style.width = levelEditor.fieldWidth(input.value)
            return
        }
        if (input.dataset?.cornerSize !== undefined) {
            const el = levelEditor.roundable()
            if (!el) return
            input.value = levelEditor.formatValue(levelEditor.cornerSizeOf(el))
            input.style.width = levelEditor.fieldWidth(input.value)
            return
        }
        if (input.dataset?.spot) {
            const el = levelEditor.selected().length === 1 ? levelEditor.selected()[0] : null
            const [i, axis] = input.dataset.spot.split(":").map(Number)
            if (el?.spots?.[i]) {
                input.value = levelEditor.formatValue(el.spots[i][axis])
                input.style.width = levelEditor.fieldWidth(input.value)
            }
            return
        }
        if (!input.dataset || !input.dataset.key) return
        if (input.dataset.owner === "many") { //back to their shared value, or blank
            const elements = levelEditor.selected()
            const prop = elements.length && levelEditor.findProp(input.dataset.key, elements[0])
            const value = prop && levelEditor.manyValue(elements, prop)
            if (prop && !input.matches?.(".le-code-bool")) {
                input.value = value === undefined ? "" : levelEditor.formatValue(value)
                if (input.matches?.(".le-value")) input.style.width = levelEditor.fieldWidth(input.value || input.placeholder)
            }
            return
        }
        const owner = levelEditor.ownerOf(input)
        const prop = levelEditor.findProp(input.dataset.key, owner)
        if (prop && !input.matches?.(".le-code-bool")) {
            input.value = levelEditor.formatValue(levelEditor.propValue(owner, prop))
            if (input.matches?.(".le-value")) input.style.width = levelEditor.fieldWidth(input.value || input.placeholder)
        }
    },
    toggleBool(button) { //true/false/mixed toggle button in the inspector
        const next = button.getAttribute("aria-pressed") !== "true" //false and mixed both turn on
        levelEditor.setBoolButton(button, next)
        levelEditor.setProp(button)
    },
    readValue(input, prop) { //{ value } from a field, or null if it isn't one
        if (prop.kind === "bool") return { value: input.getAttribute?.("aria-pressed") === "true" }
        if (prop.kind === "ref") return { value: input.value === "" ? null : Number(input.value) }
        if (prop.kind === "number") {
            let value = Number(input.value)
            if (input.value.trim() === "" || !Number.isFinite(value)) return null
            if (prop.isInt) value = Math.round(value)
            if (prop.min !== undefined) value = Math.max(prop.min, value)
            if (prop.max !== undefined) value = Math.min(prop.max, value)
            return { value }
        }
        if (prop.kind === "select" && input.value === "") return null //mixed
        return { value: input.value }
    },
    setManyProp(input) { //one field for every selected element
        const key = input.dataset.key
        const elements = levelEditor.selected()
        const prop = elements.length && levelEditor.findProp(key, elements[0])
        const read = prop && levelEditor.readValue(input, prop)
        if (!read) return levelEditor.revertField(input)
        levelEditor.edit(`${levelEditor.describe(elements)}.${key} = ${levelEditor.codeValue(read.value)}`, () => {
            for (const el of elements) {
                const own = levelEditor.findProp(key, el)
                if (own.write) {
                    own.write(el, read.value)
                } else {
                    el[key] = read.value
                }
            }
            return elements.map(el => el.id)
        })
        levelEditor.refreshRight()
    },
    setRotateDegrees(input) { //commit the typed degrees in rotate(90), reverting if invalid
        const value = Number(input.value)
        if (input.value.trim() === "" || !Number.isFinite(value)) {
            levelEditor.revertField(input)
            return false
        }
        levelEditor.rotateDegrees = value
        input.value = levelEditor.formatValue(value)
        input.style.width = levelEditor.fieldWidth(input.value)
        return true
    },
    setScaleFactor(input) { //commit the typed size in scale(2), reverting if it isn't above 0
        const value = Number(input.value)
        const isValid = Number.isFinite(value) && value > 0
        if (isValid) levelEditor.scaleFactor = value
        levelEditor.revertField(input)
        return isValid
    },
    isRoundable: el => el.type === "map" && levelElements.isRectangle(el), //shows roundCorners(), rounded it has more than 4 sides
    roundable() { //the one selected map rectangle, or null
        const selected = levelEditor.selected()
        return selected.length === 1 && levelEditor.isRoundable(selected[0]) ? selected[0] : null
    },
    cornerSizeOf(el) { //what was typed for this one, as much as fits, or a quarter of its shorter side
        const max = levelElements.maxCorner(el)
        if (levelEditor.cornerSize?.id === el.id) return Number(Math.min(levelEditor.cornerSize.size, max).toFixed(3))
        return Number(Math.min(max, Math.max(1, Math.round(max / 2))).toFixed(3))
    },
    setCornerSize(input) { //commit the typed size in roundCorners(30), reverting if it isn't at least 1
        const el = levelEditor.roundable()
        const size = Number(input.value)
        const isValid = !!el && Number.isFinite(size) && size >= 1
        if (isValid) levelEditor.cornerSize = { id: el.id, size }
        levelEditor.revertField(input) //shows what fits
        return isValid
    },
    setSpot(input) { //from an inline [x, y] field in a boss's spots list
        const el = levelEditor.selected().length === 1 ? levelEditor.selected()[0] : null
        const [i, axis] = input.dataset.spot.split(":").map(Number)
        const value = Number(input.value)
        if (!el?.spots?.[i] || input.value.trim() === "" || !Number.isFinite(value)) return levelEditor.revertField(input)
        levelEditor.edit(`${levelEditor.describe([el])} spot ${i + 2}.${axis ? "y" : "x"} = ${levelEditor.formatValue(value)}`, () => {
            el.spots[i][axis] = value
            return [el.id]
        })
        levelEditor.refreshRight()
    },
    stepSpot(input, direction) { //arrow keys in an inline boss spot field
        const step = Math.max(1, levelEditor.grid) * direction
        const value = Number(input.value)
        input.value = levelEditor.formatValue(Number(((Number.isFinite(value) ? value : 0) + step).toFixed(6)))
        input.style.width = levelEditor.fieldWidth(input.value)
        levelEditor.setSpot(input)
    },
    setProp(input) { //from a field, for the selected element, or the level for level property fields
        if (input.dataset.owner === "many") return levelEditor.setManyProp(input)
        const key = input.dataset.key
        const owner = levelEditor.ownerOf(input)
        const prop = levelEditor.findProp(key, owner)
        if (!prop) return
        const read = levelEditor.readValue(input, prop)
        if (!read) return levelEditor.revertField(input) //not a number, put the old value back
        const value = read.value
        if (owner === levelEditor.data) {
            levelEditor.setLevelProp(key, value)
            if (prop.kind === "number" && input.isConnected && levelEditor.scrub?.input !== input) levelEditor.revertField(input)
            return
        }
        const el = owner
        levelEditor.edit(`${levelEditor.describe([el])}.${key} = ${levelEditor.codeValue(value)}`, () => {
            if (prop.write) {
                prop.write(el, value)
            } else {
                el[key] = value
            }
            if (key === "link" || key === "orLink") levelElements.tidyLinks(el) //like unlink, orLink moves up when link is cleared
            return [el.id]
        })
        levelEditor.refreshRight()
        if (prop.kind === "number" && input.isConnected && levelEditor.scrub?.input !== input) levelEditor.revertField(input) //the field shows what it was set to, like a minimum, not what was typed
    },
    setLevelProp(key, value) {
        const data = levelEditor.data
        if (key === "name") {
            levelEditor.nameError = ""
            if (value !== data.name) {
                levelEditor.flush()
                levelEditor.nameError = levelData.nameProblem(value)
                if (!levelEditor.nameError && !levelData.store.rename(data.name, value)) levelEditor.nameError = "couldn't save it under the new name, storage is full or blocked, the old name is kept"
                if (!levelEditor.nameError) {
                    const clears = levelEditor.clears() //its clear check goes with it, see clearHash()
                    if (clears[data.name]) {
                        clears[value] = clears[data.name]
                        delete clears[data.name]
                        levelEditor.remember("levelEditorClears", clears)
                    }
                    data.name = value
                    level.levels = [value]
                    document.title = "n-gon: " + level.levelAnnounce() //the browser tab, otherwise it waits for the next test
                    levelEditor.renderLoadList() //the local levels list
                }
            }
            return levelEditor.renderRight()
        }
        if (key === "seed") value = value.trim()
        levelEditor.edit(`level.${key} = ${levelEditor.codeValue(value)}`, () => {
            data[key] = value
            return []
        })
        levelEditor.applyLevelProps()
        if (levelEditor.isTesting && ["seed", "mobTier", "testLevelsCleared"].includes(key)) levelEditor.restart()
    },
    stepProp(input, direction) { //arrow keys in a number field
        const prop = levelEditor.findProp(input.dataset.key, input.dataset.owner === "many" ? levelEditor.selected()[0] : levelEditor.ownerOf(input))
        if (!prop || prop.kind !== "number") return
        const step = (prop.isGrid ? Math.max(1, levelEditor.grid) : prop.step || 1) * direction
        const value = Number(input.value)
        input.value = levelEditor.formatValue(Number(((Number.isFinite(value) ? value : 0) + step).toFixed(6)))
        if (input.matches?.(".le-value")) input.style.width = levelEditor.fieldWidth(input.value || input.placeholder)
        levelEditor.setProp(input)
    },
    scrubStart(event) { //mouse down on a number field or its name, dragging left or right changes it, a click on the field still types
        const target = event.target
        const input = target.matches("input.le-value") ? target : target.matches(".le-scrub") ? target.parentElement.querySelector("input.le-value") : null
        if (!input || event.button !== 0) return
        const prop = levelEditor.findProp(input.dataset.key, input.dataset.owner === "many" ? levelEditor.selected()[0] : levelEditor.ownerOf(input))
        if (!prop || prop.kind !== "number") return
        if (target !== input) event.preventDefault() //the name doesn't select its text
        const value = Number(input.value)
        levelEditor.scrub = {
            input, prop, x: event.clientX, isScrubbing: false,
            key: input.dataset.key, owner: input.dataset.owner || "", panel: input.closest("#level-editor-left, #level-editor-right"),
            start: input.value.trim() !== "" && Number.isFinite(value) ? value : 0, //mixed starts at 0, like the arrow keys
            startStep: levelEditor.history.steps[levelEditor.history.index],
        }
    },
    scrubMove(event) {
        const scrub = levelEditor.scrub
        if (!scrub) return
        const moved = event.clientX - scrub.x
        if (!scrub.isScrubbing) {
            if (Math.abs(moved) < 4) return //a click, or a small wobble while clicking into the field
            scrub.isScrubbing = true
            if (document.activeElement && document.activeElement !== document.body) document.activeElement.blur() //finishes typing, the field shows the dragged value
            document.body.classList.add("le-scrubbing")
        }
        if (!scrub.input.isConnected) { //the inspector redrew, the same field is a new input
            scrub.input = [...scrub.panel.querySelectorAll("input.le-value")].find(input => input.dataset.key === scrub.key && (input.dataset.owner || "") === scrub.owner)
            if (!scrub.input) return levelEditor.scrubEnd()
        }
        const step = scrub.prop.isGrid ? Math.max(1, levelEditor.grid) : scrub.prop.step || 1
        const steps = Math.round(moved / (scrub.prop.isGrid ? 8 : 3)) * (event.shiftKey ? 10 : 1) //grid steps are big, so they take more pixels, shift is 10×
        let next = Number((scrub.start + steps * step).toFixed(6))
        if (scrub.prop.isInt) next = Math.round(next)
        if (scrub.prop.min !== undefined) next = Math.max(scrub.prop.min, next)
        if (scrub.prop.max !== undefined) next = Math.min(scrub.prop.max, next)
        const text = levelEditor.formatValue(next)
        if (text === scrub.input.value) return
        scrub.input.value = text
        scrub.input.style.width = levelEditor.fieldWidth(text)
        levelEditor.setProp(scrub.input)
    },
    scrubEnd() { //one undo step for the whole drag, named for where it ended up
        const scrub = levelEditor.scrub
        levelEditor.scrub = null
        if (!scrub || !scrub.isScrubbing) return
        document.body.classList.remove("le-scrubbing")
        const history = levelEditor.history
        const from = history.steps.indexOf(scrub.startStep) //gone if the history limit dropped it, then the steps stay
        if (from < 0 || history.index <= from) return
        const isBack = history.steps[history.index].json === scrub.startStep.json //dragged back to where it started
        history.steps.splice(from + 1, history.index - from - (isBack ? 0 : 1))
        history.index = isBack ? from : from + 1
        levelEditor.updateHistoryButtons()
    },
})

//*********************************************************************
// events
//*********************************************************************
{
    levelData.store.onChange = levelEditor.updateSaveWarning //the status bar warns while the level can't be saved
    levelData.onError = () => { //an error while the level runs shows in the issues count, and in the info box if it's showing that element
        if (!levelEditor.isActive) return
        levelEditor.countProblems(0)
        levelEditor.refreshRight()
    }
    //during a run #dmg covers the canvas, so mouse events land on either one
    const isGameSurface = target => target.id === "canvas" || target.id === "dmg"
    document.body.addEventListener("mousedown", event => { //capture, before the body's listener, so a left click edits instead of firing
        if (isGameSurface(event.target)) levelEditor.mouseDown(event)
    }, true)
    window.addEventListener("wheel", event => {
        if (isGameSurface(event.target)) levelEditor.wheel(event)
    }, { passive: false })
    window.addEventListener("mousemove", event => {
        levelEditor.isMouseOnCanvas = isGameSurface(event.target)
        levelEditor.mouseMove(event)
    })
    document.documentElement.addEventListener("mouseleave", () => { levelEditor.isMouseOnCanvas = false })
    window.addEventListener("mouseup", levelEditor.mouseUp)
    window.addEventListener("mousemove", event => levelEditor.scrubMove(event))
    window.addEventListener("mouseup", () => levelEditor.scrubEnd())
    window.addEventListener("keydown", levelEditor.keyDown, true) //capture, so it runs before the game's keys, which were added first
    window.addEventListener("keyup", event => {
        levelEditor.isFree = event.altKey
        levelEditor.isShift = event.shiftKey
    })
    window.addEventListener("beforeunload", () => levelEditor.flush())

    for (const button of document.querySelectorAll?.("#level-editor-code button[data-command]") || []) {
        const name = button.dataset.command
        const tip = levelEditor.commands[name] && levelEditor.tip(name)
        if (tip && !button.title) button.title = name === "applyCode" || name === "importText" ? `${tip}  ${levelEditor.keyText("mod+enter")}` : tip
    }
    for (const id of ["level-editor-left", "level-editor-right", "level-editor-code", "level-editor-status"]) {
        const panel = document.getElementById(id)
        //the panels aren't part of the game, so clicks don't fire and typing doesn't move the player
        panel.addEventListener("mousedown", event => event.stopPropagation())
        panel.addEventListener("keydown", event => {
            if (event.key === "Escape") levelEditor.revertField(event.target) //put the saved value back before blur commits it
            if (event.key === "Escape" && id === "level-editor-code") levelEditor.run("closeCode")
            if (event.key === "Enter" && event.target.matches("[data-version-name]")) levelEditor.run("saveVersion") //enter saves a named version
            if (event.key === "Enter" && event.target.matches("[data-rotate-degrees]")) {
                if (levelEditor.setRotateDegrees(event.target)) {
                    levelEditor.run("rotate", event.shiftKey ? -levelEditor.rotateDegrees : levelEditor.rotateDegrees)
                }
            }
            if (event.key === "Enter" && event.target.matches("[data-scale-factor]") && levelEditor.setScaleFactor(event.target)) {
                levelEditor.run("scale", event.shiftKey ? 1 / levelEditor.scaleFactor : levelEditor.scaleFactor)
            }
            if (event.key === "Enter" && event.target.matches("[data-corner-size]") && levelEditor.setCornerSize(event.target)) levelEditor.run("roundCorners")
            if (id === "level-editor-code" && event.target.matches("textarea") && !event.target.readOnly) { //typing code
                if (event.key === "Tab") {
                    event.preventDefault()
                    event.target.setRangeText("    ", event.target.selectionStart, event.target.selectionEnd, "end")
                    levelEditor.colorPanel()
                }
                if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                    event.preventDefault()
                    levelEditor.run(levelEditor.codeEditing && !document.querySelector('#level-editor-code [data-command="applyCode"]').hidden ? "applyCode" : "importText")
                }
            }
            if (event.key === "Escape" || (event.key === "Enter" && !event.target.matches?.("textarea:not([readonly])"))) event.target.blur() //enter types a new line in editable textareas like the code and vertices boxes
            if (levelEditor.isTyping(event.target)) event.stopPropagation() //after clicking a menu or button, WASD still moves the player
        })
        panel.addEventListener("click", event => { //a menu summary clicked with the mouse lets go of focus, so the field key (space) doesn't toggle it again
            const el = document.activeElement
            if (event.detail !== 0 && panel.contains(el) && el.matches("summary")) el.blur()
        })
        panel.addEventListener("click", event => {
            const bool = event.target.closest("button.le-code-bool[data-key]")
            if (bool) {
                if (event.detail !== 0) bool.blur() //like menus, so the field key (space) doesn't toggle it again
                levelEditor.toggleBool(bool)
                return
            }
            if (levelEditor.isExplorePaintClick) {
                levelEditor.isExplorePaintClick = false
                if (event.target.closest("summary")) event.preventDefault()
                return
            }
            const button = event.target.closest("button[data-command], pre[data-command]")
            if (!button) return
            if (button.closest("summary")) event.preventDefault() //the explorer's hide and lock don't fold their type
            if (levelEditor.isPaletteClick) return //it was dragged onto the level
            if (event.detail !== 0) button.blur() //like menus, so the field key (space) doesn't press it again
            if (button.matches(".le-add-item")) levelEditor.setRecentAdd(button.dataset.arg)
            if (button.dataset.command === "rotate" && !button.dataset.arg) {
                const degInput = button.parentElement?.querySelector?.("[data-rotate-degrees]")
                if (degInput && !levelEditor.setRotateDegrees(degInput)) return
            }
            if (button.dataset.command === "scale") { //shift shrinks by as much as it grows
                const input = button.parentElement?.querySelector?.("[data-scale-factor]")
                if (input && !levelEditor.setScaleFactor(input)) return
                levelEditor.run("scale", event.shiftKey ? 1 / levelEditor.scaleFactor : levelEditor.scaleFactor)
                return
            }
            if (button.dataset.command === "roundCorners") {
                const input = button.parentElement?.querySelector?.("[data-corner-size]")
                if (input && !levelEditor.setCornerSize(input)) return
            }
            const rawArg = button.dataset.command === "rotate" && !button.dataset.arg ? levelEditor.rotateDegrees : button.dataset.arg
            const isBackward = event.shiftKey && button.dataset.command === "rotate" //shift turns counterclockwise
            levelEditor.run(button.dataset.command, isBackward ? -Number(rawArg) : rawArg)
        })
    }
    const left = document.getElementById("level-editor-left")
    left.addEventListener("toggle", event => {
        const section = event.target.dataset.section
        if (section === "load" && event.target.open) levelEditor.renderLoadList()
        if (section === "explorer" && event.target.open) levelEditor.renderExplorer()
        if (section) {
            const open = levelEditor.openSections()
            open[section] = event.target.open
            levelEditor.remember("levelEditorSections", open)
        }
    }, true) //toggle doesn't bubble
    document.getElementById("level-editor-left").addEventListener("mousedown", event => { //an add button can be dragged onto the level, and explorer hide/lock cells paint down their column
        if (event.button === 0) {
            const toggle = event.target.closest('.le-explore-toggle[data-command="hide"], .le-explore-toggle[data-command="lock"]')
            if (toggle) {
                event.preventDefault()
                const command = toggle.dataset.command
                const arg = toggle.dataset.arg
                const value = !(toggle.classList.contains("le-on") || toggle.classList.contains("le-inherited"))
                levelEditor.explorePaint = { command, value, seen: new Set([arg]) }
                levelEditor.isExplorePaintClick = true
                levelEditor.applyView(command, arg, value)
                return
            }
        }
        const button = event.button === 0 && event.target.closest('button[data-command="add"], button[data-command="preset"]')
        levelEditor.paletteDrag = button ? { command: button.dataset.command, arg: button.dataset.arg, x: event.clientX, y: event.clientY, isDragging: false, isListed: button.matches(".le-add-item") } : null
    })
    window.addEventListener("mousemove", event => {
        const paint = levelEditor.explorePaint
        if (paint) {
            if (event.buttons !== undefined && !(event.buttons & 1)) {
                levelEditor.explorePaint = null
                levelEditor.isExplorePaintClick = false
            } else {
                const toggle = event.target.closest?.('.le-explore-toggle[data-command]')
                if (toggle && toggle.dataset.command === paint.command && !paint.seen.has(toggle.dataset.arg)) {
                    paint.seen.add(toggle.dataset.arg)
                    levelEditor.applyView(paint.command, toggle.dataset.arg, paint.value)
                }
            }
        }
        const palette = levelEditor.paletteDrag
        if (palette && !palette.isDragging && Math.hypot(event.clientX - palette.x, event.clientY - palette.y) > 6) palette.isDragging = true
    })
    window.addEventListener("blur", () => {
        levelEditor.explorePaint = null
        levelEditor.isExplorePaintClick = false
        levelEditor.paletteDrag = null
    })
    window.addEventListener("mouseup", () => {
        if (levelEditor.explorePaint) {
            levelEditor.explorePaint = null
            setTimeout(() => { levelEditor.isExplorePaintClick = false }, 0)
        }
        const palette = levelEditor.paletteDrag
        levelEditor.paletteDrag = null
        if (!palette || !palette.isDragging) return
        levelEditor.isPaletteClick = true //the click after letting go isn't another add
        setTimeout(() => { levelEditor.isPaletteClick = false }, 0)
        if (levelEditor.isMouseOnCanvas) {
            if (palette.isListed) levelEditor.setRecentAdd(palette.arg)
            levelEditor.place(levelEditor.creation(palette.command, palette.arg, levelEditor.mouse()))
        }
    }, true)
    document.getElementById("level-editor-right").addEventListener("mouseover", event => { //a history step's tooltip is what it changed, worked out when it's first hovered
        const step = event.target.closest?.('[data-command="rewind"]')
        if (step && !step.dataset.diff) {
            step.dataset.diff = "1"
            step.title = `${step.title}\n\n${levelEditor.stepDiff(Number(step.dataset.arg))}`
        }
    })
    const onSettingChange = event => { //the left panel and the status bar, which has grid and zoom
        if (event.target.dataset.key) levelEditor.setProp(event.target)
        if (event.target.dataset.setting === "grid") {
            const size = Number(event.target.value)
            if (Number.isFinite(size) && size >= 1) levelEditor.grid = Math.round(size)
            levelEditor.remember("levelEditorGrid", levelEditor.grid)
            event.target.value = levelEditor.grid
        }
        if (event.target.dataset.setting === "zoom") {
            const value = Number(event.target.value)
            if (Number.isFinite(value) && value > 0) levelEditor.zoomTo(value)
            event.target.value = Math.round(levelEditor.zoomScale)
        }
    }
    left.addEventListener("change", onSettingChange)
    document.getElementById("level-editor-status").addEventListener("change", onSettingChange)
    const right = document.getElementById("level-editor-right")
    right.addEventListener("mousedown", event => { //the selection's close up, click to fit them in the view
        if (event.button === 0 && event.target.closest?.("[data-selection-map]")) levelEditor.run("fit")
    })
    right.addEventListener("mousedown", event => { //the minimap, click to go there
        const canvas = event.target.closest?.("[data-minimap]")
        if (!canvas || event.button !== 0) return
        event.preventDefault()
        levelEditor.minimapTeleport(canvas, event)
    })
    document.getElementById("level-editor-code").addEventListener("input", event => { //its colors follow what's typed
        if (levelEditor.whole && event.target.matches("textarea")) levelEditor.trackCodeFocus(event.target.value)
        levelEditor.colorPanel()
    })
    document.getElementById("level-editor-code").addEventListener("scroll", event => { //the code panel's colors scroll with it, right away
        if (!event.target.matches?.("textarea")) return
        const colors = event.target.previousElementSibling
        colors.scrollTop = event.target.scrollTop
        colors.scrollLeft = event.target.scrollLeft
    }, true)
    right.addEventListener("change", event => {
        const input = event.target
        if (input.tagName === "SELECT") input.blur() //so WASD and space still go to the game after picking from any inspector list
        if (input.dataset.switch) { //inspector header mode switcher (shape, levelKind, triggerMode, etc.)
            if (input.value) levelEditor.run(input.dataset.switch, input.value)
            return
        }
        if (input.dataset.linkTo && input.value) { //the button's link list
            const button = levelData.find(levelEditor.data, Number(input.dataset.linkTo))
            const el = levelData.find(levelEditor.data, Number(input.value))
            if (button && el) levelEditor.linkTo(el, button)
            return levelEditor.renderRight()
        }
        if (input.dataset.veto) { //a veto list, what's picked is crossed out or brought back
            if (input.value) levelEditor.run("veto", `${input.dataset.veto}:${input.value}`)
            return
        }
        if (input.dataset.pool) { //a pool list, what's picked is added or removed
            if (input.value) levelEditor.run("spawnPool", `${input.dataset.pool}:${input.value}`)
            return
        }
        if (input.dataset.rotateDegrees !== undefined) return levelEditor.setRotateDegrees(input)
        if (input.dataset.scaleFactor !== undefined) return levelEditor.setScaleFactor(input)
        if (input.dataset.cornerSize !== undefined) return levelEditor.setCornerSize(input)
        if (input.dataset.spot) return levelEditor.setSpot(input)
        if (input.dataset.key) levelEditor.setProp(input)
        if (input.matches("[data-vertices]")) {
            const el = levelEditor.vertexElement()
            if (!el) return
            const { points, error } = levelElements.parsePath(el, input.value)
            if (error) { //keep what was typed so it can be fixed
                levelEditor.vertex.error = error
                levelEditor.vertex.text = input.value
                return levelEditor.renderRight()
            }
            levelEditor.setVertices(points, summary => `edit vertices ${summary}`)
        }
    })
    document.getElementById("level-editor-import-file").addEventListener("change", event => { //import file, reads the file and imports it
        const file = event.target.files[0]
        event.target.value = "" //the same file can be opened again
        if (!file) return
        const request = ++levelEditor.fileRequest
        file.text().then(text => {
            if (request !== levelEditor.fileRequest) return
            levelEditor.run("importText", text)
        }).catch(error => {
            if (request === levelEditor.fileRequest) simulation.inGameConsole(`<em>//couldn't read the file: ${levelEditor.escape(error.message)}</em>`)
        })
    })
    for (const panel of [left, right]) { //fields are in both panels, the level properties are in the inspector with nothing selected
        panel.addEventListener("mousedown", levelEditor.scrubStart)
        panel.addEventListener("input", event => {
            if (event.target.matches("[data-explore-search]")) { //lists only what matches, as it's typed
                levelEditor.exploreSearch = event.target.value
                levelEditor.renderExplorer()
            }
            if (event.target.matches(".le-value")) event.target.style.width = levelEditor.fieldWidth(event.target.value || event.target.placeholder)
            if (event.target.matches("[data-swatch]")) { //the color picker fills in the text next to it, and the level shows it right away
                const text = event.target.parentElement.querySelector("[data-key]")
                levelEditor.previewColor(text, event.target.value)
                text.style.width = levelEditor.fieldWidth(text.value)
            }
        })
        panel.addEventListener("change", event => {
            if (event.target.matches("[data-swatch]")) { //once the picker closes, so it's one undo step
                levelEditor.endPreview()
                levelEditor.setProp(event.target.parentElement.querySelector("[data-key]"))
            }
        })
        panel.addEventListener("focusout", event => {
            if (event.target.matches("[data-swatch]") && levelEditor.preview) { //closed without a change, put the color back
                levelEditor.endPreview()
                levelEditor.refreshFields(panel)
            }
        })
        panel.addEventListener("keydown", event => {
            if (event.target.matches("input.le-value") && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
                event.preventDefault()
                const direction = (event.key === "ArrowUp" ? 1 : -1) * (event.shiftKey ? 10 : 1)
                if (event.target.dataset.rotateDegrees !== undefined) {
                    const value = Number(event.target.value)
                    event.target.value = levelEditor.formatValue(Number(((Number.isFinite(value) ? value : levelEditor.rotateDegrees) + direction).toFixed(6)))
                    levelEditor.setRotateDegrees(event.target)
                } else if (event.target.dataset.scaleFactor !== undefined) { //steps of 0.1, or 1 with shift
                    const value = Number(event.target.value)
                    event.target.value = Number(((Number.isFinite(value) ? value : levelEditor.scaleFactor) + direction / 10).toFixed(6))
                    levelEditor.setScaleFactor(event.target)
                } else if (event.target.dataset.cornerSize !== undefined) {
                    const value = Number(event.target.value)
                    const el = levelEditor.roundable()
                    event.target.value = (Number.isFinite(value) ? value : (el ? levelEditor.cornerSizeOf(el) : 1)) + direction
                    levelEditor.setCornerSize(event.target)
                } else if (event.target.dataset.spot) levelEditor.stepSpot(event.target, direction)
                else levelEditor.stepProp(event.target, direction)
            }
        })
    }
}
