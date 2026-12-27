"use strict";
let body = []; //non static bodies
let map = []; //all static bodies
let cons = []; //all constraints between a point and a body
let consBB = []; //all constraints between two bodies
let composite = [] //rotors and other map elements that don't fit
const moreLevels = {} //populated on demand by level2.js
const level = {
    fallMode: "",
    defaultZoom: 1400,
    onLevel: -1,
    levelsCleared: 0,
    isFlipped: false,
    isFlipping: false,
    uniqueLevels: ["initial", "reservoir", "factory", "interferometer", "reactor", "subway", "final"], //see level.populateLevels:   (initial, ... , (reservoir, factory, or interferometer), reactor, ... , subway, final)    added later
    playableLevels: ["labs", "rooftops", "skyscrapers", "warehouse", "highrise", "office", "aerie", "satellite", "sewers", "testChamber", "pavilion", "lock", "towers", "flocculation", "gravitron", "substructure", "corridor", "furnace", "superstructure", "HVAC", "chute", "refinery"], //, "vault"
    communityLevels: ["gauntlet", "stronghold", "basement", "crossfire", "vats", "run", "ngon", "house", "perplex", "coliseum", "tunnel", "islands", "temple", "dripp", "biohazard", "staircase", "fortress", "commandeer", "clock", "buttonbutton", "downpour", /* "superNgonBros", */ "underpass", "ruins", "ace", "crimsonTowers", "LaunchSite", "shipwreck", "unchartedCave", "arena", "soft", "flappyGon", "rings", "trial", "zenith", "archipelago", "vents", "intervals", "turbine", "terminal", "conduit", "voltage", "lake", "ballast"],
    trainingLevels: ["walk", "crouch", "jump", "hold", "throw", "throwAt", "deflect", "heal", "fire", "nailGun", "tech", "shotGun", "superBall", "matterWave", "missile", "stack"], //, "mine", "grenades", "harpoon"
    trainingSecondPart: "nailGun", //the tutorial's basics are the levels before this one, a tutorial run ends here until the player has finished them once, see nextLevel() and localSettings.isTrainingBasicsDone
    communityProgressionLevels: ["stronghold", "ngon", "vats", "perplex", "dripp", "vents", "ballast", "crossfire", "coliseum", "commandeer", "downpour", "LaunchSite", "zenith", "turbine"], //community levels flagged as progression, every other one is a training level, see isTrainingLevel()
    isCommunityTraining: false, //the training run is a level picked in chooseCommunityTraining(), not the tutorial levels
    levels: [],
    moreLevelsPromise: null,
    pendingTransfers: null,
    start() {
        saveGame.autosave() //the previous level is already cleared, so this is the state a loaded save starts from
        pathFinding.clear()
        level.exit.isWaitingToLeave = false
        level.trainingMobTier = null
        spawn.randomMobPositions.length = 0
        spawn.isHigherTierMobSpawned = false
        level.surfacePortals.length = 0
        level.setConstraints()
        if (levelEditor.isActive) { //every level start while the level editor is open is its level, see js/level-editor.js
            levelEditor.startLevel()
        } else if (level.levelsCleared === 0 && !level.isCommunityTraining) { //this code only runs on the first level, a community training level is set up like the training levels after walk
            const isTestingSetup = false //false for normal runs and releases
            if (!isTestingSetup) {
                level.load(simulation.isTraining ? level.levels[level.onLevel] : "initial")
            } else { //testing setup
                // simulation.enableConstructMode()  //used to build maps in testing mode
                // simulation.setZoom(600) //zoom way in to see details
                // tech.duplicateChance += 1
                // powerUps.setPowerUpMode(); //needed after adjusting duplication chance
                // simulation.isHorizontalFlipped = false
                // level.levelsCleared = 6
                // level.updateDifficulty()
                // simulation.isCheating = true
                // tech.giveTech("performance")
                // m.coyoteCycles = 120
                // powerUps.research.changeRerolls(100000)
                // tech.addJunkTechToPool(0.5)
                // m.couplingChange(100)
                //1 standing wave  2 perfect diamagnetism  3 negative mass  4 molecular assembler  5 plasma torch
                // 6 time dilation  7 metamaterial cloaking  8 pilot wave  9 wormhole 10 grappling hook 11 portal
                m.setField(8)
                // simulation.molecularMode = 2; //0 spores, 1 missiles, 2 ice IX, 3 drones, 4 needles
                // m.energy = m.maxEnergy = 10
                // m.damageDone *= 30

                m.maxHealth = m.health = 10
                // m.displayHealth();
                // m.immuneCycle = Infinity //you can't take damage
                // m.maxEnergy = m.energy = 10

                // 0 nail gun  1 shotgun  2 super balls 3 wave 4 missiles 5 grenades  6 spores
                // 7 drones  8 foam  9 harpoon  10 mine  11 laser 12 sword
                b.giveGuns(6) //the first gun is the active one
                b.guns[6].ammo = 1000000
                b.giveGuns(5)
                b.guns[5].ammo = 1000000
                b.giveGuns(1)
                b.guns[1].ammo = 1000000

                powerUps.research.changeRerolls(5)

                // for (let i = 0; i < 25; i++) tech.giveTech() //random tech, to fill the pause menu
                tech.giveTech("hydrostatic equilibrium")
                tech.giveTech("chemotaxis")
                tech.giveTech("siphonaptera")
                // tech.giveTech("ice-VII")
                // tech.giveTech("nail-bot")
                // tech.giveTech("replication")
                // tech.giveTech("scrap bots")
                // tech.giveTech("quantum Zeno effect")
                // tech.giveTech("renormalization")
                // tech.giveTech("empty set")
                // level.constraint.find(c => c.description === "slow bots").effect()
                // simulation.isHorizontalFlipped = true
                // localSettings.levelsClearedLastGame = 5 //triggers tech to spawn on initial level
                // level.load("superstructure")
                level.maps.testing()

                // spawn.starter(870, -60, 42)

                // powerUps.spawn(-115, -433, "instructions", false);
                // requestAnimationFrame(() => { powerUps.spawnDelay("tech", 4); });
                // spawn.randomGroup(1300, -200, Infinity);
                // spawn.nodeGroup(1300, -200, 'starter');
                // spawn.quasarBoss(1300, -500)
                for (let i = 0; i < 1; i++) spawn.roundwormBoss(1300 + 10 * i, -400)
                // for (let i = 0; i < 3; i++) spawn.starter(2400 + 200 * i, -200)
                // for (const [x, y] of [[1300, -150], [3000, -600], [4000, -450]]) spawn.starter(x, y) //out of sight from the entrance
                // for (let i = 0; i < 1; i++) spawn.sucker(1300 + 300 * i, -200)

                // for (let i = 0; i < 3; i++) spawn.sneaker(1300 + 250 * i, -500)
                // for (const x of [600, 3000, 4000, 5000]) powerUps.directSpawn(x, -400, "ammo", false); spawn.snakeBoss(2300, -600) //or kingSnakeBoss
                // spawn.AStarBoss3(2300, -600)
                // spawn.AStarBoss(2300, -600)
                // spawn.sneakBoss(1500, -500)
                // spawn.hopperBoss(1300, -500)
                // spawn.metronomeBoss(1300, -500)
                // spawn.mirrorBoss2(1300, -500)
                // spawn.mirrorBoss(1300, -500)
                // spawn.zoomer(2300, -500)
                // spawn.floodFillBoss(1300, -500)
                // spawn.historyBoss(1300, -500)
                // spawn.stingrayBoss3(1300, -500)
                // level.constraint.find(c => c.description === "mobs regenerate").effect()
                // level.defaultZoom = 600 //zoom in close
                // simulation.zoomTransition(level.defaultZoom)

                //lore testing
                // localSettings.isTrainingNotAttempted = true
                // simulation.isCheating = false //true;
                // for (let i = 0; i < 5; i++) tech.giveTech("undefined")
                // lore.techCount = 1
                // level.levelsCleared = 10
                // localSettings.loreCount = 1 //this sets what conversation is heard
                // localSettings.levelsClearedLastGame = 10
                // if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
                // level.onLevel = -1 //this sets level.levels[level.onLevel] = undefined which is required to run the conversation
                // level.maps.null()
                // localSettings.isHuman = true
                // mobs.mobDeaths = 200 //to prevent pacifist mode
                // for (let i = 0; i < 13; i++) level.nextLevel(); //jump to final boss
                // lore.unlockTesting();
                // tech.giveTech("tinker"); //show junk tech in experiment mode
                // m.storeTech()
                // powerUps.spawn(m.pos.x, m.pos.y, "difficulty", false);
                // for (let i = 0; i < 3; i++) localSettings.difficultyCompleted[i] = true
                // localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
            }
        } else {
            spawn.setSpawnList(); //picks a couple mobs types for a themed random mob spawns
            if (spawn.isPacifistStarters()) spawn.pickList = ["starter", "starter"] //pacifist lore run, regular mobs are all starters
            // spawn.pickList = ["focuser", "focuser"]
            if (level.isCommunityTraining) {
                if (level.levelsCleared === 0) { //started from the title page's training menu, like after walk
                    level.levelsCleared = 1
                    level.updateDifficulty()
                }
                const name = level.levels[level.onLevel]
                const local = level.localData(name)
                const localSeed = local?.seed ? String(local.seed).trim() : ""
                if (localSeed && typeof seedRng !== "undefined") seedRng.init(localSeed) //so loadout tech (e.g. marginal utility) sees the map's seed
                level.communityTrainingLoadout(name, localSeed ? seedRng.make(`${localSeed}:loadout`) : null) //its own stream, so the gun doesn't shift the map's Math.random, see seedRng.inspectMap()
                level.withSeed(localSeed, () => {
                    level.applyMobTier(Number(local?.mobTier) || 1) //each one stands alone, so its random mobs are any two of its tier, 1 until it's picked, not the run's order that starts on starters
                    level.load(name)
                    spawn.higherTierMobAtLevelStart()
                })
            } else {
                const levelSeed = !simulation.isTraining
                    ? `${seedRng.seed}:level:${level.levelsCleared}:${level.levels[level.onLevel]}`
                    : ""
                level.withLevelSeed(levelSeed, () => {
                    level.load(level.levels[level.onLevel]); //picks the current map from level.maps or moreLevels
                    spawn.higherTierMobAtLevelStart()
                })
            }
            if (!simulation.isCheating && !build.isExperimentRun && !simulation.isTraining && !saveGame.isResuming) {
                localSettings.runCount += level.levelsCleared //track the number of total runs locally
                if (level.levelsCleared === 1) localSettings.runsPlayed++ //a run counts once it leaves the initial level
                localSettings.mostLevelsCleared = Math.max(localSettings.mostLevelsCleared, level.levelsCleared)
                if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
            }
            saveGame.isResuming = false
        }
        setupCanvas()
        simulation.setupCamera(player.position);
        simulation.setZoom();
        level.addToWorld(); //add bodies to game engine
        simulation.draw.setPaths();
        simulation.draw.updateLineOfSightSetting();
        b.respawnBots();
        m.resetHistory();
        simulation.removeEphemera("stuck", true) //a stuck check from the last level shouldn't move the player on this one
        level.deliverTransfers();

        m.fieldCDcycle = m.cycle + 15;
        tech.isDeathTechTriggered = false
        if (tech.isNoDeath) { //needed for quantum Zeno effect
            if (m.health < 0) {
                if (tech.isDeathAvoid && powerUps.research.count > 0 && !tech.isDeathAvoidedThisLevel) {
                    m.health = 0.01
                    tech.isDeathAvoidedThisLevel = true
                    powerUps.research.changeRerolls(-1)
                    simulation.inGameConsole(`<span class='color-var'>m</span>.<span class='color-r'>research</span><span class='color-symbol'>--</span><br>${powerUps.research.count}`)
                    setTimeout(function () {
                        powerUps.spawnDelay("heal", 16, 8);//(type, count, delay = 2, location = m.pos) {
                    }, 800);
                    simulation.ephemera.push({
                        levelsCleared: level.levelsCleared,
                        do() {
                            m.timeStop(Math.random() < 0.1 ? "#00cccc55" : "#ccc")
                            if (m.health > Math.min(0.7 * m.maxHealth, 99) || this.levelsCleared !== level.levelsCleared) {
                                m.wakeCheck(false); //unpause time
                                simulation.removeEphemera(this);
                                simulation.wipe = function () { //set wipe to normal
                                    ctx.clearRect(0, 0, canvas.width, canvas.height);
                                }
                            }
                        },
                    });
                    simulation.wipe = function () { //set wipe to have trails
                        ctx.fillStyle = "rgba(255,255,255,0.3)";
                        ctx.fillRect(0, 0, canvas.width, canvas.height);
                    }
                } else {
                    m.health = 0;
                    m.displayHealth();
                    requestAnimationFrame(() => { m.death(); });
                }
            } else if (tech.isEigenstate && m.eigen.health[m.eigen.state === 0 ? 1 : 0] < 0) { //check other state health
                m.health = 0;
                m.displayHealth();
                requestAnimationFrame(() => { m.death(); });

                // m.death()//this shouldn't kill, it will just eject eigen state tech
                // m.eigen.deathCount++
                // m.eigen.isAlive[m.eigen.state] = false
                // m.eigen.swap()
                // simulation.inGameConsole(`<em>//your other state died</em>`)
                // simulation.inGameConsole(`<span class='color-var'>m</span>.eigen.isAlive<span class='color-symbol'>[</span>m.eigen.state<span class='color-var'>]</span> <span class='color-var'>=</span> false `)
                // // m.addHealth(1)
                // for (let i = 0; i < tech.tech.length; i++) {
                //     if (tech.tech[i].name === "eigenstate") {
                //         powerUps.ejectTech(i)
                //         break
                //     }
                // }
            }
        }
        tech.isDeathAvoidedThisLevel = false;
        if (tech.foreverDroneCount) {
            if (tech.isDroneRadioactive) {
                for (let i = 0; i < tech.foreverDroneCount * 0.25; i++) {
                    b.droneRadioactive({ x: m.pos.x + 30 * (Math.random() - 0.5), y: m.pos.y + 30 * (Math.random() - 0.5) }, 5)
                    bullet[bullet.length - 1].endCycle = Infinity
                }
            } else {
                for (let i = 0; i < tech.foreverDroneCount; i++) {
                    b.drone({ x: m.pos.x + 30 * (Math.random() - 0.5), y: m.pos.y + 30 * (Math.random() - 0.5) }, 5)
                    bullet[bullet.length - 1].endCycle = Infinity
                }
            }
        }
        if (tech.isDarkMatter) spawn.darkMatter()
        for (let i = 0; i < tech.wimpCount; i++) {
            spawn.WIMP()
            mob[mob.length - 1].isDecoupling = true //so you can find it to remove
            for (let j = 0, len = 7; j < len; j++) powerUps.spawn(level.exit.x + 100 * (Math.random() - 0.5), level.exit.y - 100 + 100 * (Math.random() - 0.5), "research", false)
        }

        if (m.plasmaBall) m.plasmaBall.fire()
        if (!simulation.isTraining && localSettings.entanglement && localSettings.entanglement.levelName === level.levels[level.onLevel]) {
            const flip = localSettings.entanglement.isHorizontalFlipped === simulation.isHorizontalFlipped ? 1 : -1
            powerUps.directSpawn(flip * localSettings.entanglement.position.x, localSettings.entanglement.position.y, "entanglement", false);
        }
        if (m.fieldMode === 8) {
            Matter.Body.setPosition(m.fieldUpgrades[8].collider, m.pos);
            m.fieldPosition = { x: m.pos.x, y: m.pos.y }
            m.lastFieldPosition = { x: m.pos.x, y: m.pos.y }
        }
        if (tech.isBlockDup) {
            tech.blockDupCount = 0
            simulation.inGameConsole(`<span class='color-var'>duplicationChance</span> <span class='color-symbol'>=</span> 0 //for anyon`);
        }
        //translate wire
        if (tech.wire && tech.wire.segments.length) {
            const radius = 80 + 60 * Math.random()
            const angleStep = 0.1 + 0.2 * Math.random()
            let angle = 0
            for (let i = 0; i < tech.wire.segments.length; i++) {
                angle += angleStep
                tech.wire.segments[i].x = m.pos.x + radius * Math.cos(angle)
                tech.wire.segments[i].y = m.pos.y + radius * Math.sin(angle)
                tech.wire.segments[i].oldX = m.pos.x + radius * Math.cos(angle)
                tech.wire.segments[i].oldY = m.pos.y + radius * Math.sin(angle)

            }
        }
        if (tech.isEigenstate) m.eigen.reset(false)

        level.newLevelOrPhase()
        if (tech.isDigitalPet) {
            for (let i = 0, len = simulation.ephemera.length; i < len; i++) {
                if (simulation.ephemera[i].name === 'tamagotchi') {
                    simulation.inGameConsole(`digital pet report:`);
                    simulation.inGameConsole(`<strong>hunger</strong> = ${simulation.ephemera[i].hunger.toFixed(0)}`);
                    simulation.inGameConsole(`<strong>energy</strong> = ${simulation.ephemera[i].energy.toFixed(0)}`);
                    simulation.inGameConsole(`<strong>cleanliness</strong> = ${simulation.ephemera[i].cleanliness.toFixed(0)}`);
                    simulation.inGameConsole(`your digital pet has brought you something!`);

                    // console.log(simulation.ephemera[i])
                    //I think 340 is max for each stat?
                    if (simulation.ephemera[i].hunger + simulation.ephemera[i].energy + simulation.ephemera[i].cleanliness > 900) {
                        powerUps.spawnDelay("tech", 1);
                    } else if (Math.random() < 0.33) {
                        if (simulation.ephemera[i].hunger > 300) {
                            powerUps.spawnDelay("heal", 20);
                        } else {
                            powerUps.spawnDelay("heal", 3);
                        }
                    } else if (Math.random() < 0.5) {
                        if (simulation.ephemera[i].energy > 300) {
                            powerUps.spawnDelay("research", 9);
                        } else {
                            powerUps.spawnDelay("research", 2);
                        }
                    } else {
                        if (simulation.ephemera[i].cleanliness > 300) {
                            powerUps.spawnDelay("ammo", 15);
                        } else {
                            powerUps.spawnDelay("ammo", 4);
                        }
                    }

                    break;
                }
            }

        }

        if (tech.isAusterity && b.inventory.length === 0) {
            m.damageDone *= 1.4
            simulation.inGameConsole(`<strong>1.40x</strong> <strong class='color-d'>damage</strong> <em>//from austerity</em>`, 360)
        }
        if (tech.isEmptySet && m.coupling === 0 && powerUps.qubit.count === 0 && powerUps.research.count === 0) {
            tech.emptySetCount++
            m.damageDone *= 1.15
            tech.duplication += 0.03
            powerUps.setPowerUpMode(); //needed after adjusting duplication chance
            simulation.inGameConsole(`<strong>1.15x</strong> <strong class='color-d'>damage</strong>, <strong>+3%</strong> <strong class='color-dup'>duplication</strong> <em>//empty set (${Math.pow(1.15, tech.emptySetCount).toFixed(2)}x, +${3 * tech.emptySetCount}%)</em>`, 360)
        }
        if (tech.isAmalgam && b.inventory.length > 0) {
            const which = b.guns[b.inventory[b.inventory.length - 1]].name
            simulation.inGameConsole(`<span class='color-var'>b</span><span class='color-symbol'>.</span>removeGun<span class='color-symbol'>("${which}")</span> <em>//converted to 3 bots</em>`);
            b.removeGun(which)

            for (let i = 0; i < 3; i++) b.randomBot()
        }

        if (tech.zeitgeistRemoveName) {
            for (let i = 0; i < tech.tech.length; i++) {
                if (tech.tech[i].name === tech.zeitgeistRemoveName) {
                    powerUps.ejectTech(i, true)

                }
            }
        }

        if (simulation.isTraining) {
            simulation.difficultyMode = 1
            if (level.isCommunityTraining) document.title = "n-gon - " + level.levels[level.onLevel] //the browser tab
        } else {
            simulation.inGameConsole(`<span class='color-var'>level</span>.onLevel <span class='color-symbol'>=</span> "<span class='color-text'>${level.levels[level.onLevel]}</span>"`);
            document.title = "n-gon: " + level.levelAnnounce();
        }
    },
    localData(name) { //a local level's saved editor data, null for other levels
        return Object.hasOwn(level.localMaps, name) && levelData.store.has(name) ? levelData.store.levels[name] : null
    },
    isTrainingLevel(name) { //community and local levels are training levels unless they're flagged progression, a local level by isTraining: false in its data
        if (Object.hasOwn(level.localMaps, name)) return level.localData(name)?.isTraining !== false
        return level.communityLevels.includes(name) && !level.communityProgressionLevels.includes(name)
    },
    communityTrainingLevels() { //local and built in training levels, the picker's order
        return level.localLevels().concat(level.communityLevels).filter(name => level.isTrainingLevel(name))
    },
    chooseCommunityTraining(door = null) { //opened by the title page's community button or a finished community training level's exit
        const isTitle = !door
        if (isTitle) {
            if (typeof seedRng !== "undefined") seedRng.closeInspector()
            if (typeof levelPoolMenu !== "undefined") levelPoolMenu.close()
            if (typeof controlsMenu !== "undefined") controlsMenu.close()
            if (level.isTrainingMenuOpen()) return level.closeTrainingMenu() //the community button again closes it
            for (const details of document.querySelectorAll('details[name="front-page-group"]')) details.open = false //one title page menu at a time
        } else {
            simulation.paused = true
            simulation.isChoosing = true //stops p from un pausing on key down
            document.body.style.cursor = "auto"
            mouseMove.unlock()
            requestAnimationFrame(() => { //dims the paused game behind the menu
                ctx.fillStyle = "rgba(150,150,150,0.9)"
                ctx.fillRect(0, 0, canvas.width, canvas.height)
            })
        }
        const names = level.communityTrainingLevels()
        const local = names.filter(name => Object.hasOwn(level.localMaps, name))
        const community = names.filter(name => !Object.hasOwn(level.localMaps, name))
        levelPoolMenu.localThumbnails = {} //local levels can change in the level editor
        const section = (label, list, { showThumbnails = true, note = "" } = {}) => {
            const heading = `<div class="training-picker-title"><span><span class="color-var">${label}</span><span class="color-symbol">${list.length ? ": [" : ": [],"}</span>${note ? ` <span class="le-comment">// ${note}</span>` : ""}</span></div>`
            if (!list.length) return heading
            const buttons = list.map(name => `<button type="button" class="training-picker-level" data-level="${name}">${showThumbnails ? levelPoolMenu.thumbnail(name) : ""}<span class="level-chip-name">${name}</span></button>`)
            return `${heading}<div class="training-picker-levels${showThumbnails ? "" : " training-picker-tutorial-levels"}">${buttons.join("")}</div><div class="level-menu-end color-symbol">],</div>`
        }
        const importButton = `<button type="button" class="le-code-call training-picker-import">import()</button>`
        const exitButton = isTitle
            ? `<button type="button" class="le-code-call level-menu-close training-picker-close" title="close (Esc)" aria-label="close">×</button>`
            : `<button type="button" class="le-code-call training-picker-exit">exit()</button>`
        const grid = document.getElementById("choose-grid")
        grid.classList.add("choose-grid-no-images")
        grid.classList.remove("choose-grid")
        grid.style.pointerEvents = "auto"
        grid.innerHTML = `<div class="training-picker level-code-menu">
            <div class="level-menu-header">
                <div class="level-menu-bar">
                    <span class="level-menu-title"><span class="color-var">community</span> <span class="color-symbol">{</span> ${levelPoolMenu.siteLink}</span>
                    <span class="level-menu-bar-right">
                        ${importButton}
                        ${exitButton}
                    </span>
                </div>
            </div>
            ${section("local", local)}
            ${section("communityTraining", community, { note: "single play, scripted, puzzles, linear path, set tech/guns/field" })}
            ${section("communityProgression", level.communityProgressionLevels, { note: levelPoolMenu.progressionNote })}
            ${section("trainingTutorial", level.trainingLevels, { showThumbnails: false })}
            <div class="color-symbol">}</div>
        </div>`
        const play = name => {
            if (isTitle) level.closeTrainingMenu()
            else level.endRun(false)
            simulation.startGame(false, true, name)
        }
        grid.querySelector(".training-picker-import").addEventListener("click", () => {
            if (isTitle) level.closeTrainingMenu()
            level.openEditorImport(isTitle)
        })
        grid.querySelector(".training-picker-close")?.addEventListener("click", () => level.closeTrainingMenu())
        grid.querySelector(".training-picker-exit")?.addEventListener("click", () => {
            level.closeTrainingMenu() //keep the level paused while fading to the title
            door.isWaitingToLeave = true //the door doesn't reopen the menu while the run fades out
            level.trainingFadeOut(500)
        })
        for (const button of grid.querySelectorAll(".training-picker-level")) button.addEventListener("click", () => play(button.dataset.level))
        grid.scrollTop = 0
        grid.style.transitionDuration = isTitle ? "0s" : "0.25s" //pops up like the title page's other menus, fades in over a paused level
        grid.style.opacity = "1"
        grid.style.visibility = "visible"
    },
    isTrainingMenuOpen() { //tracks the title page community/training picker
        const grid = document.getElementById("choose-grid")
        return simulation.onTitlePage && grid.style.visibility === "visible" && !!grid.querySelector(".training-picker")
    },
    closeTrainingMenu() { //hide the picker without resuming gameplay
        const grid = document.getElementById("choose-grid")
        grid.style.transitionDuration = "0s" //closes right away like the title page's other menus
        grid.style.opacity = "0"
        grid.style.visibility = "hidden"
        grid.style.pointerEvents = "none"
    },
    endRun(showTitle = true) { //back to the title page right away, without a fade; pass false when immediately starting another run
        levelPoolMenu.close()
        simulation.paused = true
        simulation.isChoosing = false
        Composite.clear(engine.world, false)
        Engine.clear(engine)
        if (showTitle) {
            simulation.splashReturn()
        } else {
            levelEditor.close()
            simulation.clearTimeouts()
        }
    },
    async openEditorImport(isTitle = false) { //the picker's import button, a shortcut that ends the training run and opens the level editor's import panel
        if (!isTitle) level.endRun()
        await levelEditor.open()
        if (levelEditor.isActive) levelEditor.run("importLevel")
    },
    trainingMobTier: null, //set only while playing or testing a standalone training map
    applyMobTier(tier) { //a training level's random mobs are this tier, its random bosses and groups at most tier 4, the only ones there are
        level.trainingMobTier = tier
        const list = spawn.tier[tier]
        spawn.pickList = [list[Math.floor(Math.random() * list.length)], list[Math.floor(Math.random() * list.length)]]
    },
    isUsingLocalSeed: false, //true while level.withSeed() builds a local/editor map with its own seed
    isBuildingLevel: false, //true while level.withLevelSeed() scopes Math.random during level construction
    withLevelSeed(seedText, build) { //run build() with Math.random seeded by seedText, leaving run-wide mob/boss/draft streams untouched
        const isSeeded = typeof seedText === "string" && seedText !== ""
        if (!isSeeded) return build(false)
        const random = Math.random
        const wasBuilding = level.isBuildingLevel
        if (typeof seedRng !== "undefined") {
            Math.random = seedRng.make(seedText)
        } else {
            let seed = Math.abs(Math.hash(seedText))
            Math.random = () => {
                seed = (seed * 9301 + 49297) % 233280
                return seed / 233280
            }
        }
        level.isBuildingLevel = true
        try {
            return build(true)
        } finally {
            Math.random = random
            level.isBuildingLevel = wasBuilding
        }
    },
    withSeed(seedText, build, { restore = false } = {}) { //run build() with seedRng, Math.seed, and Math.random seeded by seedText; training/editor maps keep the new seedRng state for drafts unless restore: true is passed (mid-run levels use withLevelSeed())
        const isSeeded = typeof seedText === "string" && seedText !== ""
        if (!isSeeded) return build(false)
        const random = Math.random
        const savedSeed = Math.seed
        const savedInitialSeed = Math.initialSeed
        const savedRng = restore && typeof seedRng !== "undefined" ? seedRng.state() : null
        const savedSpawn = restore ? {
            tier: spawn.tier.map(list => list.slice()),
            bossTier: spawn.bossTier.map(list => list.slice()),
            bossTierIndex: spawn.bossTierIndex.slice(),
            pickList: spawn.pickList.slice(),
            fullPickList: spawn.fullPickList.slice(),
        } : null
        const keepInitialSeed = typeof levelEditor !== "undefined" && levelEditor.isActive
        const wasLocalSeed = level.isUsingLocalSeed
        if (typeof seedRng !== "undefined") {
            seedRng.init(seedText)
            if (keepInitialSeed || restore) Math.initialSeed = savedInitialSeed
            if (typeof b !== "undefined" && b.guns) for (let i = 0; i < b.guns.length; i++) b.guns[i].isRecentlyShown = false
            if (typeof m !== "undefined" && m.fieldUpgrades) for (let i = 0; i < m.fieldUpgrades.length; i++) m.fieldUpgrades[i].isRecentlyShown = false
            if (typeof tech !== "undefined" && tech.tech) for (let i = 0; i < tech.tech.length; i++) tech.tech[i].isRecentlyShown = false
            Math.random = seedRng.make(seedText)
        } else {
            Math.seed = Math.abs(Math.hash(seedText))
            let seed = Math.seed
            Math.random = () => { //Math.seededRandom's numbers, only while the level is built
                seed = (seed * 9301 + 49297) % 233280
                return seed / 233280
            }
        }
        level.isUsingLocalSeed = true
        try {
            level.trainingMobTier = null
            if (!spawn.defaultLists) spawn.defaultLists = { tier: spawn.tier.map(list => list.slice()), bossTier: spawn.bossTier.map(list => list.slice()) }
            spawn.defaultLists.tier.forEach((list, i) => spawn.tier[i].splice(0, Infinity, ...list))
            spawn.defaultLists.bossTier.forEach((list, i) => spawn.bossTier[i].splice(0, Infinity, ...list))
            spawn.bossTierIndex = spawn.bossTierIndex.map(() => 0)
            spawn.setMobTypeSpawnOrder(0)
            for (let depth = 1; depth <= level.levelsCleared; depth++) spawn.setSpawnList(depth)
            return build(true)
        } finally {
            Math.random = random
            Math.seed = savedSeed
            level.isUsingLocalSeed = wasLocalSeed
            if (savedRng) seedRng.restore(savedRng)
            if (savedSpawn) {
                savedSpawn.tier.forEach((list, i) => spawn.tier[i].splice(0, Infinity, ...list))
                savedSpawn.bossTier.forEach((list, i) => spawn.bossTier[i].splice(0, Infinity, ...list))
                spawn.bossTierIndex = savedSpawn.bossTierIndex
                spawn.pickList = savedSpawn.pickList
                spawn.fullPickList = savedSpawn.fullPickList
            }
        }
    },
    communityTrainingLoadout(name, random = null) { //each community training level starts fresh: its own loadout, or a random gun with 3x ammo, random picks it for a seeded map
        const loadout = level.localData(name)?.loadout || null
        levelEditor.giveLoadout(loadout)
        if (!loadout) b.giveGuns("random", 66, random)
        m.addHealth(Infinity)
        m.energy = m.maxEnergy
    },
    loadMoreLevels() {
        if (typeof moreLevels.walk === "function") return Promise.resolve(moreLevels)
        if (level.moreLevelsPromise) return level.moreLevelsPromise

        level.moreLevelsPromise = new Promise((resolve, reject) => {
            const script = document.createElement("script")
            script.src = "js/level2.js"
            script.onload = () => {
                if (typeof moreLevels.walk === "function") {
                    resolve(moreLevels)
                } else {
                    level.moreLevelsPromise = null
                    reject(new Error("level2.js loaded without registering its maps"))
                }
            }
            script.onerror = () => {
                level.moreLevelsPromise = null
                reject(new Error("failed to load level2.js"))
            }
            document.head.appendChild(script)
        })
        return level.moreLevelsPromise
    },
    load(name) {
        const mapCollection = [level.maps, level.localMaps, moreLevels].find(maps => typeof maps[name] === "function")
        if (!mapCollection) throw new Error(`unknown level: ${name}`)
        const map = mapCollection === moreLevels && level.communityLevels.includes(name) ? levelCode.communityLevel(name) : mapCollection[name] //community levels use read-only stand-ins for saves and settings
        map.call(level)
    },
    newLevelOrPhase() { //runs on each new level but also on final boss phases
        //used for generalist and pigeonhole principle
        tech.cancelTechCount = 0
        tech.tokamakHealCount = 0
        tech.buffedGun++
        if (tech.buffedGun > b.inventory.length - 1) tech.buffedGun = 0;
        if ((tech.isGunCycle || tech.isGunChoice) && (b.activeGun !== null && b.activeGun !== undefined) && b.inventory.length) {
            b.inventoryGun = tech.buffedGun;
            simulation.switchGun();
        }
        // if (tech.isGunChoice && Number.isInteger(tech.buffedGun) && b.inventory.length) {
        //     var gun = b.guns[b.inventory[tech.buffedGun]].name
        //     simulation.inGameConsole(`pigeonhole principle: <strong>${(1 + 0.4 * Math.max(0, b.inventory.length)).toFixed(2)}x</strong> <strong class='color-d'>damage</strong> for <strong class="highlight">${gun}</strong>`, 600);
        // }
        if (tech.isSwitchReality && level.levelsCleared !== 0) {
            simulation.inGameConsole(`simulation.amplitude <span class='color-symbol'>=</span> ${Math.random()}`);
            m.switchWorlds("many-worlds")
            simulation.trails()
            powerUps.spawn(player.position.x + 50, player.position.y - Math.random() * 50, "tech", false);
        }
        if (tech.isHealLowHealth) {
            const len = tech.isEnergyHealth ? 5 * Math.max(0, m.maxEnergy - m.energy) : 5 * Math.max(0, m.maxHealth - m.health)
            // for (let i = 0; i < len; i++) powerUps.spawn(player.position.x + 90 * (Math.random() - 0.5), player.position.y + 90 * (Math.random() - 0.5), "heal", false);
            powerUps.spawnDelay("heal", Math.floor(len), 8);
        }
        const phaseDivisor = level.levels[level.onLevel] === "final" ? 5 : 1
        if (tech.interestRate > 0) {
            const researchPercent = Math.round(100 * tech.interestRate)
            const couplingAndQubitPercent = Math.round(researchPercent * 5 / 18)
            for (const [type, balance, percent] of [["research", powerUps.research.count, researchPercent], ["coupling", m.coupling, couplingAndQubitPercent], ["qubit", powerUps.qubit.count, couplingAndQubitPercent]]) {
                if (balance <= 0) continue
                const amount = Math.ceil(balance * percent / (100 * phaseDivisor))
                powerUps.spawnDelay(type, amount, 4)
                const label = type === "qubit" ? "qubits" : `<span class='color-${type === "research" ? "r" : "coupling"}'>${type}</span>`
                simulation.inGameConsole(`${(percent / phaseDivisor).toFixed(0)}<span class='color-symbol'>%</span> <span class='color-m'>interest</span> on ${label} <span class='color-symbol'>=</span> ${amount}`)
            }
        }
        if (tech.interestRateGuns && b.inventory.length) {
            const rate = tech.interestRateGuns / phaseDivisor
            if (rate > 0) {
                let a = 0
                for (let i = 0; i < b.inventory.length; i++) {
                    const gun = b.guns[b.inventory[i]]
                    let ratio = gun.ammo / gun.ammoPack
                    if (Number.isFinite(ratio)) a += ratio
                }
                //     actual code that determines ammo you get from ammo power ups        name.ammo += Math.ceil(2 * (Math.random() + Math.random()) * name.ammoPack * couplingExtraAmmo)
                a *= rate / b.inventory.length / 2
                a = Math.ceil(a)
                simulation.inGameConsole(`${(rate * 100).toFixed(0)}<span class='color-symbol'>%</span> <span class='color-m'>interest</span> on <span class='color-ammo'>ammo</span> <span class='color-symbol'>=</span> ${a}`)
                powerUps.spawnDelay("ammo", a, 4);
            }
        }
        if (tech.isEjectOld) {
            let index = null //find oldest tech that you have
            for (let i = 0; i < tech.tech.length; i++) {
                if (tech.tech[i].count > 0 && !tech.tech[i].isInstant) {
                    index = i
                }
            }
            if (index !== null) { //eject it
                const effect = Math.pow(1.1, tech.tech[index].count)
                simulation.inGameConsole(`<strong>${(effect).toFixed(2)}x</strong> <strong class='color-d'>damage</strong> <em>//from obsolescence</em>`, 360)
                m.damageDone *= effect
                powerUps.ejectTech(index)
            }
        }
    },
    collectTransfers() {
        //Loading rebuilds temporary bullets; only the checkpoint's queue should arrive.
        if (saveGame.isResuming || simulation.onTitlePage || !m.alive) return;
        const queue = level.pendingTransfers || { heals: 0, spores: 0, drones: [], worms: [], fleas: [] };
        if (tech.isHealAttract) {
            for (const orb of powerUp) if (orb.name === "heal") queue.heals++;
        }
        if (tech.isDronesTravel) {
            for (const shot of bullet) {
                if (shot.isDrone && shot.endCycle !== Infinity) {
                    queue.drones.push({ isImproved: !!shot.isImproved, scale: shot.scale || 0, endCycle: shot.endCycle });
                } else if (shot.isSpore) {
                    queue.spores++;
                } else if (shot.wormSize) {
                    queue.worms.push({ isIncendiary: !!shot.isIncendiary });
                } else if (shot.isFlea) {
                    queue.fleas.push({ isIncendiary: !!shot.isIncendiary, radius: shot.fleaRadius });
                }
            }
        }
        level.pendingTransfers = queue.heals || queue.spores || queue.drones.length || queue.worms.length || queue.fleas.length ? queue : null;
    },
    deliverTransfers() {
        //One worker per destination; unfinished arrivals remain in the saved queue.
        for (let i = simulation.ephemera.length - 1; i >= 0; i--) {
            if (simulation.ephemera[i].name === "level transfers") simulation.ephemera.splice(i, 1);
        }
        const queue = level.pendingTransfers;
        if (!queue) return;
        const onLevel = level.onLevel;
        simulation.ephemera.push({
            name: "level transfers",
            do() {
                if (!m.alive || onLevel !== level.onLevel || queue !== level.pendingTransfers) {
                    simulation.removeEphemera(this);
                    return;
                }
                if (simulation.paused || simulation.isChoosing || m.isTimeDilated) return;
                const where = { x: level.enter.x + 50, y: level.enter.y - 60 };
                const position = () => ({ x: where.x + 100 * (Math.random() - 0.5), y: where.y + 120 * (Math.random() - 0.5) });
                if (queue.heals > 0) {
                    queue.heals--;
                    powerUps.directSpawn(where.x + 100 * (Math.random() - 0.5), where.y + 100 * (Math.random() - 0.5), "heal");
                }
                if (queue.drones.length) {
                    const drone = queue.drones.shift();
                    const pos = { x: where.x + 50 * (Math.random() - 0.5), y: where.y + 50 * (Math.random() - 0.5) };
                    if (tech.isDroneRadioactive) {
                        b.droneRadioactive(pos, 0);
                        if (drone.scale) bullet[bullet.length - 1].size = drone.scale;
                    } else {
                        b.drone(pos, 0);
                        const who = bullet[bullet.length - 1];
                        if (drone.isImproved) who.isImproved = true;
                        if (drone.scale) {
                            who.scale = drone.scale;
                            Matter.Body.scale(who, who.scale, who.scale);
                        }
                        who.endCycle = drone.endCycle + 300;
                    }
                }
                if (queue.spores > 0) {
                    queue.spores--;
                    b.spore(position());
                }
                if (queue.worms.length) {
                    const worm = queue.worms.shift();
                    b.worm(position());
                    if (worm.isIncendiary) b.incendiaryWorm(bullet[bullet.length - 1]);
                }
                if (queue.fleas.length) {
                    const flea = queue.fleas.shift();
                    const speed = 6 + 3 * Math.random();
                    const angle = 2 * Math.PI * Math.random();
                    b.flea(position(), { x: speed * Math.cos(angle), y: speed * Math.sin(angle) }, flea.radius);
                    if (flea.isIncendiary) b.incendiaryFlea(bullet[bullet.length - 1], flea.radius);
                }
                if (!queue.heals && !queue.spores && !queue.drones.length && !queue.worms.length && !queue.fleas.length) {
                    level.pendingTransfers = null;
                    simulation.removeEphemera(this);
                }
            }
        });
    },
    trainingText(say) {
        simulation.lastLogTime = 0; //clear previous messages
        simulation.isTextLogOpen = true
        simulation.inGameConsole(`<span style="font-size: 120%;line-height: 120%;"><span style="color:#51f;">supervised.learning</span>(<span style="color:#777; font-size: 80%;">${(Date.now() / 1000).toFixed(0)} s</span>)<span class='color-symbol'>:</span><br>${say}</span>`, Infinity, true)
        simulation.isTextLogOpen = false
    },
    trainingBackgroundColor: "#e1e1e1",
    custom() { },
    customTopLayer() { },
    updateDifficulty() {
        simulation.difficulty = level.levelsCleared * simulation.difficultyMode
        if (simulation.isTraining) {
            simulation.difficulty = 1
            simulation.difficultyMode = 1
        }
        simulation.healScale = 1 / (1 + simulation.difficulty * 0.043) //a higher denominator makes for lower heals // m.health += heal * simulation.healScale;
        if (simulation.difficultyMode === 1) {
            simulation.accelScale = 1.1
            simulation.CDScale = 0.9
        } else {
            simulation.accelScale = Math.min(6, Math.pow(1.024, simulation.difficulty))
            simulation.CDScale = Math.max(0.15, Math.pow(0.964, simulation.difficulty))
        }
    },
    constraintIndex: 0,
    constraintPopUp() {
        //pause
        if (!simulation.paused) {
            simulation.paused = true;
            simulation.isChoosing = true; //stops p from un pausing on key down

            document.body.style.cursor = "auto";
            document.getElementById("choose-grid").style.pointerEvents = "auto";
            document.getElementById("choose-grid").style.transitionDuration = "0s";
        }
        //build level info
        document.getElementById("choose-grid").classList.add('choose-grid-no-images')
        document.getElementById("choose-grid").classList.remove('choose-grid')
        document.getElementById("choose-grid").style.gridTemplateColumns = "auto"//"450px"
        let text = `<div class="constraint-module metallic-sparkle">${level.constraintDescription1}</div>`
        text += `<div class="choose-grid-module" id = "choose-unPause" style="font-size: 1em;text-align: center;padding: 13px;">continue</div>`

        document.getElementById("choose-grid").innerHTML = text
        //show level info
        document.getElementById("choose-grid").style.opacity = "1"
        document.getElementById("choose-grid").style.transitionDuration = "0.25s"; //how long is the fade in on
        document.getElementById("choose-grid").style.visibility = "visible"
        document.getElementById("choose-unPause").addEventListener("click", () => {
            level.unPause()
            document.body.style.cursor = "none";
            document.getElementById("choose-grid").classList.add('choose-grid-no-images');
            document.getElementById("choose-grid").classList.remove('choose-grid');

        });
        mouseMove.unlock()
        requestAnimationFrame(() => {
            ctx.fillStyle = `rgba(150,150,150,0.9)`; //`rgba(221,221,221,0.6)`;
            ctx.fillRect(0, 0, canvas.width, canvas.height);
        });
    },
    resetConstraints() { //restore canonical constraint order, reset cursor, and shuffle from the run's seed
        if (!level.defaultConstraints) level.defaultConstraints = level.constraint.slice()
        level.constraint.splice(0, Infinity, ...level.defaultConstraints)
        level.constraintIndex = 0
        seedRng.resetStream("constraints")
        seedRng.shuffle("constraints", level.constraint)
    },
    setConstraints() {
        //Reset the previous level's constraint before selecting the next one.
        level.constraintDescription1 = ""
        for (let i = 0; i < level.constraint.length; i++) {
            level.constraint[i].remove()
        }
        if (level.levels[level.onLevel] !== "final" && level.levels[level.onLevel] !== "null" && level.levels[level.onLevel] !== "initial" && !simulation.isTraining && !levelEditor.isActive && m.alive && level.levelsCleared) { //the level editor isn't a run, it sets levelsCleared to test mobs
            if (simulation.difficultyOptions.isConstraint && level.constraint.length) {
                //Advance through the shuffled constraints once per level.
                level.constraint[level.constraintIndex].effect()
                //generate text to describe the active constraints for the pause menu
                level.constraintDescription1 = level.constraint[level.constraintIndex].description
                level.constraintIndex++
                if (level.constraintIndex > level.constraint.length - 1) level.constraintIndex = 0
                document.getElementById("right-HUD-constraint").style.display = "block";
                // level.constraintPopUp()
                //animate making constraint HUD bigger then smaller
                if (!localSettings.isHideHUD) {
                    requestAnimationFrame(() => {
                        //grow and get bright
                        document.getElementById("right-HUD-constraint").style.opacity = 1
                        document.getElementById("right-HUD-constraint").style.fontSize = "23px"
                        document.getElementById("right-HUD-constraint").style.top = "9px"
                        setTimeout(() => {
                            if (m.alive) {
                                //fade to background
                                document.getElementById("right-HUD-constraint").style.opacity = 0.35
                                document.getElementById("right-HUD-constraint").style.fontSize = "20px"
                                document.getElementById("right-HUD-constraint").style.top = "12px"
                            }
                        }, 5000);
                    });
                }
            } else {
                document.getElementById("right-HUD-constraint").style.display = "none";
            }
        } else {
            document.getElementById("right-HUD-constraint").style.display = "none";
        }
        //update HUD with constraints
        if (level.constraintDescription1) simulation.inGameConsole(`level<span class='color-symbol'>.</span>constraint<span class='color-symbol'>.</span>description<span class='color-symbol'>:</span> "<span style="color:#624;background-color: rgba(255, 215, 241, 0.4);border-radius:6px;padding:3px;">${level.constraintDescription1}</span>"`)
        document.getElementById("right-HUD-constraint").innerHTML = level.constraintDescription1

        if (level.constraintDescription1) {
            document.getElementById("right-HUD").style.top = "57px"; //make room for tech list in "right-HUD"
        } else {
            document.getElementById("right-HUD").style.top = "15px";
        }
    },
    announceText(x, y, isCentered = false) {  //max width around 900-1000
        let xAdjusted = x
        // simulation.draw.font.drawString('abcdefghijklmnopqrstuvwxyzdnasijfnibdiasbfuyabndkjbsdufdbaisfbkadsbfkusbfdkuhbsdfubdsaifbadosifbiousadbfiuasdbfiuasdbifubasi', x, y)
        if (!localSettings.isHideHUD) {
            if (level.constraintDescription1) {
                simulation.draw.font.word = new Path2D()
                if (isCentered) xAdjusted -= level.constraintDescription1.length * 29 / 2
                simulation.draw.font.drawString(level.constraintDescription1, xAdjusted, y)
                simulation.ephemera.push({
                    count: 300, //cycles before it self removes
                    do() {
                        ctx.beginPath()
                        const a = this.count > 280 ? Math.min((300 - this.count) * 0.05, 1) : Math.min(this.count / 20, 1)
                        // ctx.strokeStyle = "#444"
                        // ctx.lineWidth = 6
                        // ctx.stroke(simulation.draw.font.word)
                        ctx.strokeStyle = `rgba(255, 83, 177,${a})`
                        ctx.lineWidth = 3  //Math.min(3, (360 - this.count) * 0.01)  //Math.floor(4 + 2 * Math.sin(simulation.cycle * 0.13));
                        ctx.stroke(simulation.draw.font.word)
                        this.count--
                        if (this.count < 0) {
                            simulation.removeEphemera(this)
                        }
                    },
                })
            } else {
                simulation.draw.font.word = new Path2D()
                if (isCentered) xAdjusted -= level.levels[level.onLevel].length * 29 / 2
                simulation.draw.font.drawString(level.levels[level.onLevel], xAdjusted, y)
                simulation.ephemera.push({
                    count: 240, //cycles before it self removes
                    do() {
                        ctx.strokeStyle = `rgba(255, 255, 255,${Math.min(this.count / 20, 1)})`
                        ctx.lineWidth = 3
                        ctx.beginPath()
                        ctx.stroke(simulation.draw.font.word)
                        this.count--
                        if (this.count < 0) simulation.removeEphemera(this)
                    },
                })
            }
        }
    },
    isTrainingAnnounced: false,
    announceTextTraining(x, y, text, color = `rgb(200, 200, 200)`) {  //max width around 900-1000
        let xAdjusted = x - text.length * 29 / 2
        // simulation.draw.font.drawString('abcdefghijklmnopqrstuvwxyzdnasijfnibdiasbfuyabndkjbsdufdbaisfbkadsbfkusbfdkuhbsdfubdsaifbadosifbiousadbfiuasdbfiuasdbifubasi', x, y)
        simulation.draw.font.word = new Path2D()
        simulation.draw.font.drawString(text, xAdjusted, y)
        simulation.removeEphemera("announceTextTraining", true)
        simulation.ephemera.push({
            name: "announceTextTraining",
            onLevel: level.levels[level.onLevel],
            do() {
                if (!m.alive || this.onLevel !== level.levels[level.onLevel]) {
                    simulation.removeEphemera(this)
                    return
                }
                ctx.strokeStyle = color
                ctx.lineWidth = 3// + Math.random()
                ctx.beginPath()
                ctx.stroke(simulation.draw.font.word)
            },
        })
        const trainingIndex = level.trainingLevels.indexOf(level.levels[level.onLevel])
        if (trainingIndex > 0 && typeof lore !== "undefined") { //walk handles its own intro and voice timing
            const delay = level.isTrainingAnnounced ? 0 : 500
            level.isTrainingAnnounced = true
            if (text) {
                const speaker = trainingIndex % 2 === 0 ? lore.miriam : lore.anand
                lore.sayTraining(speaker, text, delay)
            } else if (lore.trainingTimeout) { //cancel only if it hasn't started yet; let an active sentence finish
                clearTimeout(lore.trainingTimeout)
                lore.trainingTimeout = null
            }
        }
    },
    inGameText(x, y, text, count = 240, color = `rgb(200, 200, 200)`) {  //max width around 900-1000
        let xAdjusted = x - text.length * 29 / 2
        // simulation.draw.font.drawString('abcdefghijklmnopqrstuvwxyzdnasijfnibdiasbfuyabndkjbsdufdbaisfbkadsbfkusbfdkuhbsdfubdsaifbadosifbiousadbfiuasdbfiuasdbifubasi', x, y)
        simulation.draw.font.word = new Path2D()
        simulation.draw.font.drawString(text, xAdjusted, y)
        simulation.ephemera.push({
            name: "in game text",
            onLevel: level.levels[level.onLevel],
            count: count,
            do() {
                count--
                if (count < 0 || !m.alive || this.onLevel !== level.levels[level.onLevel]) simulation.removeEphemera(this)
                ctx.strokeStyle = color
                ctx.lineWidth = 3// + Math.random()
                ctx.beginPath()
                ctx.stroke(simulation.draw.font.word)
            },
        })
    },
    constraintDescription1: "", //used in pause menu and console
    constraint: [ //harder when (simulation.difficultyOptions.isStrongerConstraints)
        {
            description: "blocks attack",
            effect() {
                this.remove();
                this.blockAttackEffect = {
                    name: "blocks attack",
                    nextCycle: 0,
                    do() {
                        if (!m.alive || m.isTimeDilated || simulation.cycle < this.nextCycle) return;
                        this.nextCycle = simulation.cycle + 30;
                        if (!body.length) return;
                        const attached = new Set();
                        for (const constraint of Matter.Composite.allConstraints(engine.world)) {
                            if (constraint.bodyA) attached.add(constraint.bodyA);
                            if (constraint.bodyB) attached.add(constraint.bodyB);
                        }
                        for (let i = body.length - 1; i >= 0; i--) {
                            const block = body[i];
                            if (b.isMineBlock(block)) { //mines go off instead of turning on you
                                block.detonate();
                                continue;
                            }
                            if (block.isNotHoldable || block.isInvulnerable || block.isImmutable || block.isStatic || attached.has(block)) continue;
                            if (block === m.holdingTarget) m.drop();
                            Matter.Composite.remove(engine.world, block);
                            spawn.blockMob(block.position.x, block.position.y, block, 0, simulation.difficultyOptions.isStrongerConstraints);
                            body.splice(i, 1);
                        }
                    }
                };
                // First runs after the map is built, then checks new blocks twice a second.
                simulation.ephemera.push(this.blockAttackEffect);
            },
            remove() {
                if (this.blockAttackEffect) {
                    simulation.removeEphemera(this.blockAttackEffect);
                    this.blockAttackEffect = null;
                }
            }
        },
        {
            description: `field drains energy`,
            effect() {
                simulation.ephemera.push({
                    levelName: level.levels[level.onLevel],
                    do() {
                        if (level.levels[level.onLevel] === this.levelName) {
                            if (input.field) {
                                m.energy -= (simulation.difficultyOptions.isStrongerConstraints) ? 0.024 : 0.012
                                if (m.energy < 0) m.energy = 0
                            }
                        } else {
                            simulation.removeEphemera(this);
                        }
                    },
                })
            },
            remove() { }
        },
        {
            description: "lower fire rate",
            effect() {
                level.isSlowFireRate = true
                b.setFireCD()
            },
            remove() {
                level.isSlowFireRate = false
                b.setFireCD()
            }
        },
        {
            description: "exploding blocks",
            effect() {
                simulation.ephemera.push({
                    time: 0,
                    levelName: level.levels[level.onLevel],
                    do() {
                        if (level.levels[level.onLevel] === this.levelName) {
                            //check if player is touching a block and give them explode status
                            const hits = Matter.Query.collides(player, body)
                            for (let i = 0; i < hits.length; i++) {
                                //hits[i].bodyA.inertia !== Infinity checks if it's not the player
                                let who = hits[i].bodyA
                                if (who.inertia !== Infinity && !who.isNotHoldable && !who.isInvulnerable && !who.isImmutable && !who.isExplodingConstraintTimer) {
                                    who.isExplodingConstraintTimer = 120 - 20 * (simulation.difficultyOptions.isStrongerConstraints)
                                }
                                who = hits[i].bodyB
                                if (who.inertia !== Infinity && !who.isNotHoldable && !who.isInvulnerable && !who.isImmutable && !who.isExplodingConstraintTimer) {
                                    who.isExplodingConstraintTimer = 120 - 20 * (simulation.difficultyOptions.isStrongerConstraints)
                                }
                            }
                            for (let i = 0; i < body.length; i++) {
                                if (body[i].isExplodingConstraintTimer) {
                                    //draw explosion timer
                                    ctx.beginPath();
                                    const v = body[i].vertices;
                                    ctx.moveTo(v[0].x, v[0].y);
                                    for (let i = 1; i < v.length; ++i) ctx.lineTo(v[i].x, v[i].y);
                                    ctx.lineTo(v[0].x, v[0].y);
                                    ctx.fillStyle = `rgba(255,80,30,${0.4 + 0.5 * Math.random()})`
                                    ctx.fill();

                                    // explode blocks when they are out of time
                                    if (!m.isTimeDilated) body[i].isExplodingConstraintTimer--
                                    if (body[i].isExplodingConstraintTimer === 0) {
                                        // if (body[i] === m.holdingTarget) m.drop()
                                        // b.explosion(body[i].position, 20 + 300 * Math.pow(body[i].mass, 0.25));
                                        // Matter.Composite.remove(engine.world, body[i]);
                                        // body.splice(i, 1);

                                        if (body[i] === m.holdingTarget) m.drop()
                                        const size = 20 + 300 * Math.pow(body[i].mass, 0.25) + 60 * (simulation.difficultyOptions.isStrongerConstraints)
                                        const x = body[i].position.x
                                        const y = body[i].position.y
                                        const onLevel = level.onLevel //prevent explosions in the next level
                                        Matter.Composite.remove(engine.world, body[i]);
                                        body.splice(i, 1);
                                        i--;
                                        simulation.nextStep(() => {
                                            if (onLevel === level.onLevel) b.explosionHostile({ x: x, y: y }, size);
                                        })
                                    }
                                }
                            }
                        } else {
                            simulation.removeEphemera(this);
                        }
                    },
                })
            },
            remove() {
            }
        },
        {
            description: "hallucinations",
            effect() {
                requestAnimationFrame(() => {
                    spawn.hallucinationMob()
                    if (simulation.difficultyOptions.isStrongerConstraints) {
                        spawn.hallucinationMob()
                        spawn.hallucinationMob()
                    }
                    // spawn.hallucinationPowerUp()
                })
            },
            remove() {
            }
        },
        {
            description: "reduced healing",
            effect() {
                level.isLowHeal = true
            },
            remove() {
                level.isLowHeal = false
            }
        },
        {
            description: "no health bar",
            effect() {
                level.isHideHealth = true
                document.getElementById("health").style.display = "none"
                document.getElementById("health-bg").style.display = "none"
            },
            remove() {
                level.isHideHealth = false
                if (tech.isEnergyHealth) {
                    document.getElementById("health").style.display = "none"
                    document.getElementById("health-bg").style.display = "none"
                } else if (!level.isHideHealth) {
                    document.getElementById("health").style.display = "inline"
                    document.getElementById("health-bg").style.display = "inline"
                }
            }
        },
        {
            description: "reduced energy regen",
            effect() {
                level.isReducedRegen = (simulation.difficultyOptions.isStrongerConstraints) ? 0.3 : 0.6
            },
            remove() {
                level.isReducedRegen = 1
            }
        },
        {
            description: "lower max health",
            effect() {
                level.isReducedHealth = true
                m.setMaxHealth()
            },
            remove() {
                if (level.isReducedHealth) {
                    level.isReducedHealth = false
                    m.setMaxHealth()
                    m.addHealth(level.reducedHealthLost / simulation.healScale);
                    level.reducedHealthLost = 0
                } else {
                    level.isReducedHealth = false
                }
            }
        },
        {
            description: "spawn wimps",
            effect() {
                simulation.ephemera.push({
                    time: 0,
                    levelName: level.levels[level.onLevel],
                    do() {
                        this.time++
                        if (simulation.difficultyOptions.isStrongerConstraints) this.time++
                        if (level.levels[level.onLevel] === this.levelName) {
                            if (this.time > 3400 && !(this.time % 840) && level.constraintDescription1 === "spawn wimps") spawn.WIMP(level.enter.x, level.enter.y)
                        } else {
                            simulation.removeEphemera(this);
                        }
                    },
                })
            },
            remove() {
            }
        },
        {
            description: "low damage after power ups",
            effect() {
                level.isNoDamage = true
                level.noDamageCycle = 0
            },
            remove() {
                level.isNoDamage = false
                level.noDamageCycle = 0
            }
        },
        {
            description: "taking damage heals mobs",
            effect() {
                level.isMobHealPlayerDamage = true
            },
            remove() {
                level.isMobHealPlayerDamage = false
            }
        },
        {
            description: "mobs regenerate",
            effect() {
                this.remove();
                level.mobRegenCycles = simulation.difficultyOptions.isStrongerConstraints ? 180 : 300 //recover 80% of damage over 5s, 3s when stronger
                this.regenEffect = {
                    name: "mobs regenerate",
                    do() {
                        if (m.isTimeDilated) return;
                        for (let i = 0; i < mob.length; i++) {
                            const who = mob[i]
                            if (who.regenPool > 0 && who.alive) {
                                const heal = Math.min(who.regenRate, who.regenPool)
                                who.regenPool -= heal
                                if (who.health < 1) who.health = Math.min(1, who.health + heal)
                                if (who.drawBody) continue //its hitbox isn't what it looks like
                                //green outline while healing
                                ctx.beginPath();
                                const v = who.vertices;
                                ctx.moveTo(v[0].x, v[0].y);
                                for (let j = 1; j < v.length; ++j) ctx.lineTo(v[j].x, v[j].y);
                                ctx.lineTo(v[0].x, v[0].y);
                                ctx.lineWidth = 4
                                ctx.strokeStyle = `rgba(0,255,100,${Math.min(0.7, 0.15 + 4 * who.regenPool)})`
                                ctx.stroke();
                            }
                        }
                    }
                };
                simulation.ephemera.push(this.regenEffect);
            },
            remove() {
                level.mobRegenCycles = 0
                if (this.regenEffect) {
                    simulation.removeEphemera(this.regenEffect);
                    this.regenEffect = null;
                }
            }
        },
        {
            description: "death heals mobs",
            effect() {
                level.isMobDeathHeal = true
            },
            remove() {
                level.isMobDeathHeal = false
            }
        },
        {
            description: "freeze on death",
            effect() {
                level.isMobDeathFreeze = true
            },
            remove() {
                level.isMobDeathFreeze = false
            }
        },
        {
            description: "more shielded mobs",
            effect() {
                level.isMobShields = true
            },
            remove() {
                level.isMobShields = false
            }
        },
        {
            description: "higher JUNK chance",
            effect() {
                level.junkAdded = (simulation.difficultyOptions.isStrongerConstraints) ? 0.6 : 0.3
            },
            remove() {
                level.junkAdded = 0
            }
        },
        {
            description: "fewer choices",
            effect() {
                level.fewerChoices = (simulation.difficultyOptions.isStrongerConstraints) ? 2 : 1
            },
            remove() {
                level.fewerChoices = 0
            }
        },
        {
            description: "power ups in stasis",
            effect() {
                level.isNextLevelPowerUps = true
                //remove all current power ups
                for (let i = powerUp.length - 1; i > -1; i--) {
                    powerUps.powerUpStorage.push({ name: powerUp[i].name, size: powerUp[i].size })
                    Matter.Composite.remove(engine.world, powerUp[i]);
                    powerUp.splice(i, 1)
                }
            },
            remove() {
                level.isNextLevelPowerUps = false
                if (powerUps.powerUpStorage.length) {
                    const delay = 10
                    let i = 0
                    let cycle = () => {
                        if (powerUps.powerUpStorage.length && m.alive && powerUp.length < 300) {
                            simulation.nextStep(cycle);
                            if (!simulation.paused && !simulation.isChoosing) {
                                if (!(m.cycle % delay)) {
                                    const location = (simulation.difficultyOptions.isStrongerConstraints) ? level.exit : m.pos
                                    const where = { x: location.x + 70 * (Math.random() - 0.5), y: location.y + 70 * (Math.random() - 0.5) }

                                    powerUps.directSpawn(where.x, where.y, powerUps.powerUpStorage[i].name, true, powerUps.powerUpStorage[i].size);
                                    powerUps.powerUpStorage.splice(i, 1);
                                }
                            }
                        } else {
                            powerUps.powerUpStorage = []
                        }
                    }
                    simulation.nextStep(cycle);
                }
            }
        },
        {
            description: "mobs respawn",
            effect() {
                level.isMobRespawn = true
            },
            remove() {
                level.isMobRespawn = false
            }
        },
        {
            description: "mobs reproduce",
            effect() {
                this.remove();
                const isNormalMob = who => who.alive && who.isDropPowerUp && !who.isBoss && !who.shield && !who.isMobBullet && who.collisionFilter.category !== cat.mobBullet
                this.reproduceEffect = {
                    name: "mobs reproduce",
                    maxMobs: null, //starting normal-mob population, captured on the first cycle after the map's mobs have spawned
                    cooldown: simulation.difficultyOptions.isStrongerConstraints ? 420 : 600,
                    count: 0,
                    do() {
                        if (!m.alive || m.isTimeDilated) return;
                        if (this.maxMobs === null) this.maxMobs = mob.filter(isNormalMob).length
                        if (++this.count < this.cooldown) return;
                        //copy a random normal mob that is far from the player
                        const parents = mob.filter(who => isNormalMob(who) && who.spawnName && Vector.magnitudeSquared(Vector.sub(who.position, m.pos)) > 1200 * 1200)
                        if (!parents.length || mob.filter(isNormalMob).length >= this.maxMobs) { //try again in 1 second
                            this.count -= 60
                            return
                        }
                        const parent = parents[Math.floor(Math.random() * parents.length)]
                        spawn[parent.spawnName](parent.position.x + 10 * (Math.random() - 0.5), parent.position.y + 10 * (Math.random() - 0.5), ...parent.spawnArgs)
                        for (let i = 1; i < 4; i++) {
                            simulation.drawList.push({
                                x: parent.position.x,
                                y: parent.position.y,
                                radius: parent.radius + 15 * i,
                                color: `rgba(255,255,255,${0.6 / i})`,
                                time: 20 * i
                            });
                        }
                        this.count = 0
                        this.cooldown += 60 //wait 1 second longer after each copy
                    }
                };
                simulation.ephemera.push(this.reproduceEffect);
            },
            remove() {
                if (this.reproduceEffect) {
                    simulation.removeEphemera(this.reproduceEffect);
                    this.reproduceEffect = null;
                }
            }
        },
        {
            description: "no duplication",
            effect() {
                level.isNoDuplicate = true
            },
            remove() {
                level.isNoDuplicate = false
            }
        },
        {
            description: "higher ammo cost",
            effect() {
                level.is2xAmmo = true
            },
            remove() {
                level.is2xAmmo = false
            }
        },
        {
            description: "lower max energy",
            effect() {
                level.isReducedEnergy = true
                m.setMaxEnergy()
            },
            remove() {
                if (level.isReducedEnergy) {
                    level.isReducedEnergy = false
                    m.setMaxEnergy()
                } else {
                    level.isReducedEnergy = false
                }
            }
        },
        {
            description: "slow bots",
            effect() {
                requestAnimationFrame(() => {
                    level.isSlowBots = true
                    b.clearPermanentBots();
                    b.respawnBots();
                });
            },
            remove() {
                if (level.isSlowBots) {
                    requestAnimationFrame(() => {
                        level.isSlowBots = false
                        b.clearPermanentBots();
                        b.respawnBots();
                    });
                } else {
                    level.isSlowBots = false
                }
            }
        },
        {
            description: "blurry choices",
            effect() {
                level.blurryChoices = true
            },
            remove() {
                level.blurryChoices = false
            }
        },
    ],
    isMobShields: false,
    junkAdded: 0,
    isNextLevelPowerUps: false,
    isMobRespawn: false,
    fewerChoices: 0,
    blurryChoices: false,
    isNoDuplicate: false,
    is2xAmmo: false,
    isReducedEnergy: false,
    isSlowBots: false,
    isMobDeathFreeze: false,
    isMobDeathHeal: false,
    isMobHealPlayerDamage: false,
    mobRegenCycles: 0, //0 when the mobs regenerate constraint is off
    isNoDamage: false,
    noDamageCycle: 0,
    reducedHealthLost: 0,
    isReducedHealth: false,
    isReducedRegen: 1,
    isHideHealth: false,
    isSlowFireRate: false,
    isNoPause: false,
    isLowHeal: false,
    levelAnnounce() {
        const cheating = simulation.isCheating ? "(testing)" : ""
        if (level.levelsCleared === 0) {
            return `initial ${cheating}`;
        } else {
            return `${level.levelsCleared} ${level.levels[level.onLevel]} ${cheating}`
        }
    },
    announceMobTypes() {
        simulation.inGameConsole(`spawn<span class='color-symbol'>.</span>${spawn.pickList[0]}<span class='color-symbol'>(</span>x<span class='color-symbol'>,</span>y<span class='color-symbol'>)</span> //Tier ${level.trainingMobTier ?? spawn.mobTierSpawnOrder[level.levelsCleared - 1]}`)
        simulation.inGameConsole(`spawn<span class='color-symbol'>.</span>${spawn.pickList[1]}<span class='color-symbol'>(</span>x<span class='color-symbol'>,</span>y<span class='color-symbol'>)</span> //Tier ${level.trainingMobTier ?? spawn.mobTierSpawnOrder[level.levelsCleared]}`)
    },
    disableExit: false,
    trainingFadeOut(fadeTime = 0) { //the end of a training run, fades out and goes back to the title page, fadeTime in ms for a quick fade, 0 is #fade-out's slow 3s fade and a 6s wait
        level.disableExit = true
        const fade = document.getElementById("fade-out")
        if (fadeTime) fade.style.transition = `opacity ${fadeTime}ms`
        document.getElementById("health").style.display = "none"
        document.getElementById("health-bg").style.display = "none"
        document.getElementById("defense-bar").style.display = "none"
        document.getElementById("text-log").style.display = "none"
        fade.style.opacity = 1; //slowly fades out
        setTimeout(function () {
            fade.style.transition = "" //back to its usual speed
            level.disableExit = false;
            level.endRun()
        }, fadeTime ? fadeTime + 100 : 6000);
    },
    startTutorial() { //the title page's tutorial button, it continues at the guns once the basics are done
        if (level.isTrainingMenuOpen()) level.closeTrainingMenu()
        simulation.startGame(false, true, localSettings.isTrainingBasicsDone ? level.trainingSecondPart : "walk")
    },
    isTutorialNeeded() { //false once the player shows they know the game: finished the tutorial, won a run, unlocked testing, rebound a key, or built a map in the level editor
        if (localSettings.isTrainingDone || powerUps.difficulty.highestCompleted() !== null) return false
        if (localSettings.loreCount > 0) return false //testing mode is unlocked
        if (input.isRebound()) return false
        return !levelData.store.names().some(name => !levelData.store.isBlank(name)) //opening the editor saves a blank level, so only a level with something in it counts
    },
    updateTutorialButton() { //the title page's tutorial button shows until level.isTutorialNeeded() says the player knows the game
        const isShown = simulation.onTitlePage !== false && level.isTutorialNeeded()
        document.getElementById("tutorial-button").style.display = isShown ? "inline" : "none"
    },
    trainingBasicsDone() { //the first time a tutorial run finishes the basics, a pop up like the initial level's training choice: start the standard game or continue the tutorial at the guns
        localSettings.isTrainingBasicsDone = true
        localSettings.isTrainingNotAttempted = false
        if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
        simulation.paused = true
        simulation.isChoosing = true //stops p from un pausing on key down
        document.body.style.cursor = "auto"
        mouseMove.unlock()
        const grid = document.getElementById("choose-grid")
        grid.classList.add("choose-grid-no-images")
        grid.classList.remove("choose-grid")
        grid.style.gridTemplateColumns = "350px"
        grid.style.pointerEvents = "auto"
        grid.innerHTML = `
            <h2 style="margin: 4px 0 2px; text-align: center; letter-spacing: 5px; color: #fff; font-size: 1.15em;">tutorial complete</h2>
            <div class="choose-grid-module" id = "choose-unPause" style = "font-size: 1em; padding:10px;color:#333;">
                <h2 style="text-align: center; letter-spacing: 7px;">play</h2>
                Begin the <strong>standard game</strong> where
                <br>you progress through <strong>13</strong> random
                <br>levels and beat the final boss.
            </div>
            <div class="choose-grid-module" id = "choose-training" style = "font-size: 1em; padding:10px;color:#333;">
                <h2 style="text-align: center;letter-spacing: 5px;">training</h2>
                Continue the <strong>tutorial</strong> to learn
                <br>how to fight with ${powerUps.orb.gun()}.
            </div>`
        grid.style.opacity = "1"
        grid.style.transitionDuration = "0.25s" //how long is the fade in on
        grid.style.visibility = "visible"
        document.getElementById("choose-unPause").addEventListener("click", () => {
            grid.style.pointerEvents = "none"
            level.endRun(false)
            simulation.startGame()
        })
        document.getElementById("choose-training").addEventListener("click", () => {
            grid.style.pointerEvents = "none"
            level.unPause()
            document.body.style.cursor = "none"
            level.nextLevel() //the basics are done now, so it goes on to the first gun level
        })
        requestAnimationFrame(() => { //dims the paused level behind the pop up
            ctx.fillStyle = "rgba(150,150,150,0.9)"
            ctx.fillRect(0, 0, canvas.width, canvas.height)
        })
    },
    nextLevel() {
        let countMax
        if (levelEditor.isActive) return levelEditor.reachedExit() //the exit doesn't leave while editing, in full test reaching it clears the level
        if (level.isCommunityTraining && level.onLevel >= level.levels.length - 1 && !level.disableExit) return level.chooseCommunityTraining(level.exit) //finishing a community training level opens the picker again
        if (!level.disableExit) {
            level.levelsCleared++;
            level.onLevel++; //cycles map to next level
            level.updateDifficulty()

            if (simulation.isTraining) {
                level.levelsCleared = 1 //to control the difficulty of mobs
                if (level.onLevel > level.levels.length - 1) { //if all training levels are completed
                    if (!localSettings.isTrainingDone) { //hides the title page's tutorial button
                        localSettings.isTrainingDone = true
                        if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
                    }
                    level.trainingFadeOut()
                    return
                }
                if (level.levels[level.onLevel] === level.trainingSecondPart && !localSettings.isTrainingBasicsDone) { //a new player's tutorial ends after the basics, with a choice to play or keep training
                    level.onLevel-- //continuing calls nextLevel() again
                    level.trainingBasicsDone()
                    return
                }
                if (level.levels[level.onLevel - 1] === level.trainingSecondPart && !localSettings.isTrainingGunsAttempted) { //made it past the first gun level, like crouch for the basics, so the initial level stops offering training
                    localSettings.isTrainingGunsAttempted = true
                    if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
                }
            } else {
                if (level.onLevel > level.levels.length - 1) level.onLevel = 0;
            }
            //reset lost tech display
            for (let i = 0; i < tech.tech.length; i++) {
                if (tech.tech[i].isLost) tech.tech[i].isLost = false;
            }
            simulation.updateTechHUD();
            simulation.clearNow = true; //triggers in simulation.clearMap to remove all physics bodies and setup for new map

            //pop up new level info screen for a few seconds    //|| level.levels[level.onLevel] === "subway"
            if (!localSettings.isHideHUD && m.alive && (level.levels[level.onLevel] === "final" || level.levels[level.onLevel] === "reactor")) {
                // if (!localSettings.isHideHUD && m.alive) {
                //pause
                if (!simulation.paused) {
                    simulation.paused = true;
                    simulation.isChoosing = true; //stops p from un pausing on key down
                }

                //build level info
                document.getElementById("choose-grid").style.gridTemplateColumns = "250px"
                let text = `<div class="card-background" style="height:auto; border: none; background-color: transparent; line-height: 160%; background-color: var(--card-color); font-size: 1.15em;"> <div class="card-text">`
                for (let i = 0; i < level.levels.length; i++) {
                    if (i < level.levelsCleared) {
                        text += `<div style="user-select: none;">${level.levels[i]}</div>`
                    } else if (i === level.levelsCleared) {
                        text += `<div class="unblur" style="user-select: none;"><strong>${level.levels[i]}</strong></div>`
                        // ${spawn.mobTypeSpawnOrder[level.levelsCleared]} Tier ${spawn.mobTierSpawnOrder[level.levelsCleared]}
                        // <br>${spawn.mobTypeSpawnOrder[level.levelsCleared - 1]} Tier ${spawn.mobTierSpawnOrder[level.levelsCleared - 1]}`
                    } else {
                        text += `<div class= "blur-text" style="user-select: none;">${level.levels[i]}</div>` //blurry text
                        // `spawn<span class='color-symbol'>.</span><span class='color-symbol'>(</span>x<span class='color-symbol'>,</span>y<span class='color-symbol'>)</span>`
                    }
                }
                text += `</div></div>`

                document.getElementById("choose-grid").innerHTML = text
                //show level info
                document.getElementById("choose-grid").style.opacity = "1"
                document.getElementById("choose-grid").style.transitionDuration = "0.25s"; //how long is the fade in on
                document.getElementById("choose-grid").style.visibility = "visible"
                simulation.draw.cons();
                simulation.draw.body();
                level.customTopLayer();
                let count = countMax = simulation.testing ? 0 : 240
                let start
                let newLevelDraw = now => {
                    start ??= now
                    count = countMax - 1 - Math.floor((now - start) / simulation.delta) //the same 4 seconds on any display
                    if (count > 0) {
                        requestAnimationFrame(newLevelDraw);
                    } else { //unpause
                        if (m.immuneCycle < m.cycle + 15) m.immuneCycle = m.cycle + 30; //player is immune to damage for 30 cycles
                        if (simulation.paused) requestAnimationFrame(cycle);
                        if (m.alive) simulation.paused = false;
                        simulation.isChoosing = false; //stops p from un pausing on key down
                        build.unPauseGrid()
                        document.getElementById("choose-grid").style.opacity = "0"
                        document.getElementById("choose-grid").style.visibility = "hidden"
                    }
                    //draw
                    simulation.wipe();
                    m.look();
                    simulation.camera();
                    const scale = 15
                    ctx.setLineDash([scale * (countMax - count), scale * count]);
                    simulation.draw.wireFrame();
                    ctx.setLineDash([]);
                    ctx.restore();
                    simulation.drawCursor();
                }
                requestAnimationFrame(newLevelDraw);
            }
        }
    },
    unPause() {
        if (m.immuneCycle < m.cycle + 15) m.immuneCycle = m.cycle + 30; //player is immune to damage for 30 cycles
        if (simulation.paused) requestAnimationFrame(cycle);
        if (m.alive) simulation.paused = false;
        simulation.isChoosing = false; //stops p from un pausing on key down
        build.unPauseGrid()
        document.getElementById("choose-grid").style.opacity = "0"
        document.getElementById("choose-grid").style.visibility = "hidden"
        mouseMove.lock()
    },
    localMaps: {}, //player made levels from the level editor, name: function that builds it, kept up to date by levelData.store
    localLevels() {
        return Object.keys(level.localMaps)
    },
    poolableLevels: names => names.filter(name => !level.isTrainingLevel(name)), //only progression levels go in the level pool, a training level added before it was one stays out
    randomLevelPool() { //the levels shuffled into the middle of a run, set in the level pool in the training menu
        const pool = localSettings.levelPool || { banned: [], added: [] }
        const levels = level.playableLevels.filter(name => !pool.banned.includes(name))
            .concat(level.poolableLevels(level.communityLevels).filter(name => pool.added.includes(name)))
            .concat(level.poolableLevels(level.localLevels()).filter(name => pool.added.includes(name)))
        return levels.length ? levels : level.playableLevels.slice(0) //the menu keeps at least one level, this is just in case
    },
    populateLevels(trainingStart = "walk") {
        let pick //run a second time if URL is loaded
        const typedSeed = typeof seedRng !== "undefined" ? seedRng.getSelectedSeed() : ""
        if (typeof seedRng !== "undefined") {
            if (typedSeed && typedSeed !== seedRng.seed) {
                seedRng.init(typedSeed)
            } else if (!seedRng.seed) {
                seedRng.init(seedRng.resolveInputSeed())
            }
            seedRng.resetStream("levels")
        } else {
            if (typedSeed) Math.initialSeed = typedSeed
            else Math.initialSeed = String(Math.initialSeed ?? "")
            Math.seed = Math.abs(Math.hash(Math.initialSeed)) //update randomizer seed
        }
        const levelRand = typeof seedRng !== "undefined" ? seedRng.stream("levels") : Math.seededRandom
        level.isCommunityTraining = false

        if (simulation.isTraining) {
            simulation.isHorizontalFlipped = false
            if (Object.hasOwn(level.localMaps, trainingStart) || level.communityLevels.includes(trainingStart)) {
                level.levels = [trainingStart]
                level.isCommunityTraining = true
            } else {
                level.levels = level.trainingLevels.slice()
                if (simulation.isCommunityMaps) level.levels.push("diamagnetism")
            }
        } else {
            const pool = level.randomLevelPool()
            const includeEndpoints = !build.isExperimentSelection || (build.hasExperimentalMode && !simulation.isCheating) //experimental mode is endless, unless you only have an experiment Tech
            if (typeof seedRng !== "undefined") {
                const route = seedRng.buildLevelRoute(pool, level.playableLevels, levelRand, includeEndpoints)
                simulation.isHorizontalFlipped = route.isHorizontalFlipped
                level.levels = route.levels
            } else {
                simulation.isHorizontalFlipped = pool.some(name => !level.playableLevels.includes(name)) ? false : levelRand() < 0.5
                level.levels = seededShuffle(pool.slice(0), levelRand)
                while (level.levels.length < 9) {
                    const more = seededShuffle(pool.slice(0), levelRand)
                    if (more.length > 1 && more[0] === level.levels[level.levels.length - 1]) more.push(more.shift())
                    level.levels = level.levels.concat(more)
                }
                level.levels.length = 9
                pick = ["interferometer", "factory", "reservoir"]
                level.levels.splice(6, 0, "reactor")
                level.levels.push(pick[Math.floor(levelRand() * pick.length)])
                if (includeEndpoints) {
                    level.levels.unshift("initial")
                    level.levels.push("subway", "final")
                }
            }
        }
    },
    // direction names the adjacent source region. Left/right flip horizontally;
    // above/below flip vertically. Coordinates and dimensions are world units.
    // Optional reflection opacity and tint opacity range from 0 to 1.
    // Tint covers the mirror rectangle; its color defaults to green.
    // Only reflects source pixels currently on the canvas. Place mirrors where
    // the camera keeps their source visible, with enough zoom-out that it cannot go past the player.
    // another issue is with multiple mirrors we don't want them drawing each other, the call order of multiple level.mirrors in the level should fix it if it's one sided
    mirror(x, y, width, height, direction = "right", opacity = 1, tintOpacity = 0, tintColor = "#040") {
        if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) {
            throw new RangeError("mirror requires finite coordinates and positive dimensions");
        }
        if (!["right", "left", "above", "below"].includes(direction)) {
            throw new RangeError('mirror direction must be "right", "left", "above", or "below"');
        }
        if (![opacity, tintOpacity].every(value => Number.isFinite(value) && value >= 0 && value <= 1)) {
            throw new RangeError("mirror opacity and tint opacity must be numbers between 0 and 1");
        }
        const horizontal = direction === "right" || direction === "left";
        const sourceX = x + (direction === "right" ? width : direction === "left" ? -width : 0);
        const sourceY = y + (direction === "below" ? height : direction === "above" ? -height : 0);
        const effect = {
            name: "mirror",
            opacity,
            tintOpacity,
            onLevel: level.onLevel,
            do() {
                if (!m.alive || this.onLevel !== level.onLevel) {
                    simulation.removeEphemera(this);
                    return;
                }
                const { opacity, tintOpacity } = this;
                if (localSettings.isHideHUD) return; //performance mode, checked every frame so the pause menu toggle applies right away
                if (simulation.isTimeSkipping || simulation.draw.isLineOfSight()) return; //mirrors copy the canvas, which doesn't work with line of sight
                if (opacity === 0 && tintOpacity === 0) return;

                // The camera translates/scales world coordinates; the source
                // rectangle for drawImage must use canvas bitmap pixels.
                const camera = ctx.getTransform();
                const pixelWidth = camera.a * width;
                const pixelHeight = camera.d * height;
                if (pixelWidth <= 0 || pixelHeight <= 0) return;
                const pixelX = camera.a * x + camera.e;
                const pixelY = camera.d * y + camera.f;
                // Cull the destination, not the source. Keep the ephemera alive
                // so drawing resumes as soon as the mirror reenters the camera.
                if (pixelX >= canvas.width || pixelY >= canvas.height ||
                    pixelX + pixelWidth <= 0 || pixelY + pixelHeight <= 0) return;

                ctx.save();
                ctx.beginPath();
                ctx.rect(x, y, width, height);
                ctx.clip();
                ctx.globalAlpha = opacity;
                // Fade out the destination too: transparent reflected pixels must gradually replace the map.
                if (opacity > 0 && opacity < 1) {
                    ctx.globalCompositeOperation = "destination-out";
                    ctx.fillStyle = "#000";
                    ctx.fillRect(x, y, width, height);
                    // Add the weighted reflection without attenuating the remaining destination a second time.
                    ctx.globalCompositeOperation = "lighter";
                } else {
                    ctx.globalCompositeOperation = "copy";
                }
                ctx.translate(x + (horizontal ? width : 0), y + (horizontal ? 0 : height));
                ctx.scale(horizontal ? -1 : 1, horizontal ? 1 : -1);
                if (opacity > 0) {
                    ctx.drawImage(canvas,
                        camera.a * sourceX + camera.e, camera.d * sourceY + camera.f,
                        pixelWidth, pixelHeight, 0, 0, width, height);
                }
                if (tintOpacity > 0) {
                    ctx.globalCompositeOperation = "source-over";
                    ctx.globalAlpha = tintOpacity;
                    ctx.fillStyle = tintColor;
                    ctx.fillRect(0, 0, width, height);
                }
                ctx.restore();
                ctx.beginPath();
            },
        };
        // Ephemera runs backwards, so mirrors draw after ordinary effects.
        simulation.ephemera.unshift(effect);
        return effect;
    },
    // Independent copy for testing new mirror techniques.
    // reflectionScale below 1 shrinks the scene by sampling a larger adjacent area.
    // verticalOffset shifts the image inside the fixed mirror: positive down, negative up (world units).
    mirrorExperimental(x, y, width, height, direction = "right", opacity = 1, tintOpacity = 0, tintColor = "#040", reflectionScale = 1, verticalOffset = 0) {
        if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) {
            throw new RangeError("mirrorExperimental requires finite coordinates and positive dimensions");
        }
        if (!["right", "left", "above", "below"].includes(direction)) {
            throw new RangeError('mirrorExperimental direction must be "right", "left", "above", or "below"');
        }
        if (![opacity, tintOpacity].every(value => Number.isFinite(value) && value >= 0 && value <= 1)) {
            throw new RangeError("mirrorExperimental opacity and tint opacity must be numbers between 0 and 1");
        }
        if (!Number.isFinite(reflectionScale) || reflectionScale <= 0) {
            throw new RangeError("mirrorExperimental reflectionScale must be a positive number");
        }
        if (!Number.isFinite(verticalOffset)) {
            throw new RangeError("mirrorExperimental verticalOffset must be a finite number");
        }
        const horizontal = direction === "right" || direction === "left";
        const sourceWidth = width / reflectionScale;
        const sourceHeight = height / reflectionScale;
        // Keep the sampled area against the mirror edge and centered along that edge.
        const sourceX = horizontal
            ? x + (direction === "right" ? width : -sourceWidth)
            : x + (width - sourceWidth) / 2;
        const sourceY = horizontal
            ? y + (height - sourceHeight) / 2
            : y + (direction === "below" ? height : -sourceHeight);
        const effect = {
            name: "mirrorExperimental",
            opacity,
            tintOpacity,
            onLevel: level.onLevel,
            do() {
                if (!m.alive || this.onLevel !== level.onLevel) {
                    simulation.removeEphemera(this);
                    return;
                }
                const { opacity, tintOpacity } = this;
                if (localSettings.isHideHUD) return; //performance mode, checked every frame so the pause menu toggle applies right away
                if (simulation.isTimeSkipping || simulation.draw.isLineOfSight()) return; //mirrors copy the canvas, which doesn't work with line of sight
                if (opacity === 0 && tintOpacity === 0) return;

                // The camera translates/scales world coordinates; the source
                // rectangle for drawImage must use canvas bitmap pixels.
                const camera = ctx.getTransform();
                const pixelWidth = camera.a * width;
                const pixelHeight = camera.d * height;
                if (pixelWidth <= 0 || pixelHeight <= 0) return;
                const pixelX = camera.a * x + camera.e;
                const pixelY = camera.d * y + camera.f;
                // Cull the destination, not the source. Keep the ephemera alive
                // so drawing resumes as soon as the mirror reenters the camera.
                if (pixelX >= canvas.width || pixelY >= canvas.height ||
                    pixelX + pixelWidth <= 0 || pixelY + pixelHeight <= 0) return;

                ctx.save();
                ctx.beginPath();
                ctx.rect(x, y, width, height);
                ctx.clip();
                ctx.globalAlpha = opacity;
                // Fade out the destination too: transparent reflected pixels must gradually replace the map.
                if (opacity > 0 && opacity < 1) {
                    ctx.globalCompositeOperation = "destination-out";
                    ctx.fillStyle = "#000";
                    ctx.fillRect(x, y, width, height);
                    // Add the weighted reflection without attenuating the remaining destination a second time.
                    ctx.globalCompositeOperation = "lighter";
                } else {
                    ctx.globalCompositeOperation = "copy";
                }
                ctx.translate(x + (horizontal ? width : 0), y + (horizontal ? 0 : height));
                ctx.scale(horizontal ? -1 : 1, horizontal ? 1 : -1);
                if (opacity > 0) {
                    ctx.drawImage(canvas,
                        camera.a * sourceX + camera.e, camera.d * sourceY + camera.f,
                        camera.a * sourceWidth, camera.d * sourceHeight,
                        0, horizontal ? verticalOffset : -verticalOffset, width, height);
                }
                if (tintOpacity > 0) {
                    ctx.globalCompositeOperation = "source-over";
                    ctx.globalAlpha = tintOpacity;
                    ctx.fillStyle = tintColor;
                    ctx.fillRect(0, 0, width, height);
                }
                ctx.restore();
                ctx.beginPath();
            },
        };
        // Ephemera runs backwards, so mirrors draw after ordinary effects.
        simulation.ephemera.unshift(effect);
        return effect;
    },
    // Experimental pixelated mirror; keep the standard mirror implementation independent.
    // Same parameters as mirror, followed by pixel block size in world units and
    // glitch probability: 0 never skips a draw cycle, 1 always skips it.
    mirrorPixel(x, y, width, height, direction = "right", opacity = 1, tintOpacity = 0, tintColor = "#040", pixelSize = 8, glitch = 0) {
        if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) {
            throw new RangeError("mirrorPixel requires finite coordinates and positive dimensions");
        }
        if (!["right", "left", "above", "below"].includes(direction)) {
            throw new RangeError('mirrorPixel direction must be "right", "left", "above", or "below"');
        }
        if (![opacity, tintOpacity].every(value => Number.isFinite(value) && value >= 0 && value <= 1)) {
            throw new RangeError("mirrorPixel opacity and tint opacity must be numbers between 0 and 1");
        }
        if (!Number.isFinite(pixelSize) || pixelSize < 1) {
            throw new RangeError("mirrorPixel pixel size must be at least 1 world unit");
        }
        if (!Number.isFinite(glitch) || glitch < 0 || glitch > 1) {
            throw new RangeError("mirrorPixel glitch must be a number between 0 and 1");
        }
        // Allocate once per mirror. Each buffer pixel becomes a visible block;
        // world-unit sizing keeps the block pattern stable as the camera zooms.
        const buffer = document.createElement("canvas");
        buffer.width = Math.max(1, Math.ceil(width / pixelSize));
        buffer.height = Math.max(1, Math.ceil(height / pixelSize));
        const bufferCtx = buffer.getContext("2d");
        const horizontal = direction === "right" || direction === "left";
        const sourceX = x + (direction === "right" ? width : direction === "left" ? -width : 0);
        const sourceY = y + (direction === "below" ? height : direction === "above" ? -height : 0);
        const effect = {
            name: "mirrorPixel",
            onLevel: level.onLevel,
            do() {
                if (!m.alive || this.onLevel !== level.onLevel) {
                    simulation.removeEphemera(this);
                    return;
                }
                if (localSettings.isHideHUD) return; //performance mode, checked every frame so the pause menu toggle applies right away
                if (simulation.isTimeSkipping || simulation.draw.isLineOfSight()) return; //mirrors copy the canvas, which doesn't work with line of sight
                if (opacity === 0 && tintOpacity === 0) return;

                // The camera translates/scales world coordinates; the source
                // rectangle for drawImage must use canvas bitmap pixels.
                const camera = ctx.getTransform();
                const pixelWidth = camera.a * width;
                const pixelHeight = camera.d * height;
                if (pixelWidth <= 0 || pixelHeight <= 0) return;
                const pixelX = camera.a * x + camera.e;
                const pixelY = camera.d * y + camera.f;
                // Cull the destination, not the source. Keep the ephemera alive
                // so drawing resumes as soon as the mirror reenters the camera.
                if (pixelX >= canvas.width || pixelY >= canvas.height ||
                    pixelX + pixelWidth <= 0 || pixelY + pixelHeight <= 0) return;

                // A glitch cycle leaves the already-drawn map visible. Skip both
                // reflection and tint, without updating the small canvas.
                if (glitch > 0 && Math.random() < glitch) return;

                ctx.save();
                ctx.beginPath();
                ctx.rect(x, y, width, height);
                ctx.clip();
                ctx.globalAlpha = opacity;
                // Opaque mirrors replace the map; translucent ones reveal it.
                ctx.globalCompositeOperation = opacity < 1 ? "source-over" : "copy";
                ctx.translate(x + (horizontal ? width : 0), y + (horizontal ? 0 : height));
                ctx.scale(horizontal ? -1 : 1, horizontal ? 1 : -1);
                if (opacity > 0) {
                    // Clear first so clipped/offscreen source pixels never retain
                    // an old frame. No pixel readback or per-pixel JavaScript loop.
                    bufferCtx.clearRect(0, 0, buffer.width, buffer.height);
                    bufferCtx.drawImage(canvas,
                        camera.a * sourceX + camera.e, camera.d * sourceY + camera.f,
                        pixelWidth, pixelHeight, 0, 0, buffer.width, buffer.height);
                    ctx.imageSmoothingEnabled = false;
                    ctx.drawImage(buffer, 0, 0, buffer.width, buffer.height,
                        0, 0, width, height);
                }
                if (tintOpacity > 0) {
                    ctx.globalCompositeOperation = "source-over";
                    ctx.globalAlpha = tintOpacity;
                    ctx.fillStyle = tintColor;
                    ctx.fillRect(0, 0, width, height);
                }
                ctx.restore();
                ctx.beginPath();
            },
        };
        // Ephemera runs backwards, so mirrors draw after ordinary effects.
        simulation.ephemera.unshift(effect);
        return effect;
    },
    flipHorizontal() {
        const flipX = (who) => {
            for (let i = 0, len = who.length; i < len; i++) {
                Matter.Body.setPosition(who[i], {
                    x: -who[i].position.x,
                    y: who[i].position.y
                })
            }
        }
        flipX(map)
        flipX(body)
        flipX(mob)
        mobs.flipIdlePositions("x")
        flipX(powerUp)
        for (let i = 0, len = cons.length; i < len; i++) {
            cons[i].pointA.x *= -1
            cons[i].pointB.x *= -1
        }
        for (let i = 0, len = consBB.length; i < len; i++) {
            consBB[i].pointA.x *= -1
            consBB[i].pointB.x *= -1
        }
        level.exit.x = -level.exit.x - 100 //minus the 100 because of the width of the graphic
    },
    flipVertical() {
        const flipY = (who) => {
            for (let i = 0, len = who.length; i < len; i++) {
                Matter.Body.setPosition(who[i], { x: who[i].position.x, y: -who[i].position.y - player.position.y })
            }
        }
        flipY(map)
        flipY(body)
        flipY(mob)
        mobs.flipIdlePositions("y", -player.position.y)
        flipY(powerUp)
        Matter.Body.setPosition(player, { x: player.position.x, y: -2 * player.position.y })

        // for (let i = 0, len = cons.length; i < len; i++) {
        //     cons[i].pointA.x *= -1
        //     cons[i].pointB.x *= -1
        // }
        // for (let i = 0, len = consBB.length; i < len; i++) {
        //     consBB[i].pointA.x *= -1
        //     consBB[i].pointB.x *= -1
        // }
        // level.exit.x = -level.exit.x - 100 //minus the 100 because of the width of the graphic
    },
    exitCount: 0,
    setPosToSpawn(xPos, yPos) {
        m.spawnPos.x = m.pos.x = xPos;
        m.spawnPos.y = m.pos.y = yPos;
        level.enter.x = m.spawnPos.x - 50;
        level.enter.y = m.spawnPos.y + 20;
        m.transX = m.transSmoothX = canvas.width2 - m.pos.x;
        m.transY = m.transSmoothY = canvas.height2 - m.pos.y;
        m.Vx = m.spawnVel.x;
        m.Vy = m.spawnVel.y;
        player.force.x = 0;
        player.force.y = 0;
        Matter.Body.setPosition(player, m.spawnPos);
        Matter.Body.setVelocity(player, m.spawnVel);
        //makes perfect diamagnetism tech: Lenz's law show up in the right spot at the start of a level
        m.fieldPosition = {
            x: m.pos.x,
            y: m.pos.y
        }
        m.fieldAngle = m.angle
    },
    // Optional mirror doors. Legacy enter/exit remain independent.
    // mirrorDoors: {
    //     enter: {
    //         enabled: false,
    //         x: 0, y: 0, width: 75, height: 175,
    //         direction: "right",
    //         isInsideMirror: true,
    //         hasLaunchVelocity: false,
    //         blocker: null,
    //         fadeStartTime: null,
    //         fadeTintOpacity: 0,
    //         // Position is the door's top-left corner; spawn centered, 50 units above its bottom.
    //         set(x, y, direction = "right", width = 75, height = 175, opacity = 0.95, tintOpacity = 0.1, tintColor = "#040", launchSpeed = 5) {
    //             if (![x, y, width, height, launchSpeed].every(Number.isFinite) || width <= 0 || height <= 0 || launchSpeed < 0) {
    //                 throw new RangeError("mirror entrance requires finite coordinates, positive dimensions, and nonnegative launch speed");
    //             }
    //             if (direction !== "left" && direction !== "right") throw new RangeError('mirror entrance direction must be "left" or "right"');
    //             if (![opacity, tintOpacity].every(value => Number.isFinite(value) && value >= 0 && value <= 1)) {
    //                 throw new RangeError("mirror entrance opacities must be between 0 and 1");
    //             }
    //             if (this.blocker) {
    //                 Matter.Composite.remove(engine.world, this.blocker);
    //                 const index = map.indexOf(this.blocker);
    //                 if (index !== -1) map.splice(index, 1);
    //             }
    //             Object.assign(this, {
    //                 enabled: true, x, y, width, height, direction, opacity, tintOpacity, tintColor,
    //                 isInsideMirror: true, hasLaunchVelocity: true, blocker: null,
    //                 fadeStartTime: null, fadeTintOpacity: 0,
    //             });
    //             level.setPosToSpawn(x + width / 2, y + height - 50);
    //             // const vx = (direction === "left" ? -1 : 1) * launchSpeed;
    //             // Matter.Body.setVelocity(player, { x: vx, y: player.velocity.y });
    //             // m.Vx = vx;
    //             return this;
    //         },
    //         update() {
    //             if (!this.enabled || !m.alive) return;
    //             if (!this.isInsideMirror) {
    //                 // Elapsed time keeps the fade at ten seconds regardless of frame rate.
    //                 const remaining = Math.max(0, 1 - (performance.now() - this.fadeStartTime) / 10000);
    //                 this.opacity = remaining;
    //                 this.tintOpacity = this.fadeTintOpacity * remaining;
    //                 if (remaining === 0) this.enabled = false;
    //                 return;
    //             }
    //             // Wait until the whole compound player body clears the rectangle,
    //             // rather than closing around the player's center or head.
    //             const bounds = player.bounds;
    //             const overlaps = bounds.max.x > this.x && bounds.min.x < this.x + this.width &&
    //                 bounds.max.y > this.y && bounds.min.y < this.y + this.height;
    //             if (overlaps) {
    //                 if (!this.hasLaunchVelocity) {
    //                     Matter.Body.setVelocity(player, {
    //                         x: this.direction === "left" ? -5 : 5,
    //                         y: player.velocity.y,
    //                     });
    //                     this.hasLaunchVelocity = true;
    //                 }
    //             } else {
    //                 this.isInsideMirror = false;
    //                 this.opacity = 1;
    //                 this.fadeStartTime = performance.now();
    //                 this.fadeTintOpacity = this.tintOpacity;
    //                 // Add solid terrain and refresh the map drawing once, so the
    //                 // closed doorway remains visible as the reflection fades away.
    //                 spawn.mapRectNow(this.x, this.y, this.width, this.height);
    //                 this.blocker = map[map.length - 1];
    //             }
    //         },
    //         opacity: 0.95, tintOpacity: 0.1, tintColor: "#040",
    //         draw() { level.mirrorDoors.drawDoor(this); },
    //     },
    //     exit: {
    //         enabled: false,
    //         x: 0, y: 0, width: 75, height: 175,
    //         direction: "left",
    //         isInsideMirror: false,
    //         hasExited: false,
    //         triggerPadding: 15,
    //         blocker: null,
    //         removeBlocker() {
    //             if (!this.blocker) return;
    //             Matter.Composite.remove(engine.world, this.blocker);
    //             const index = composite.indexOf(this.blocker);
    //             if (index !== -1) composite.splice(index, 1);
    //             this.blocker = null;
    //         },
    //         // Like enter.set, but configuring an exit never moves the player.
    //         set(x, y, direction = "left", width = 75, height = 175, opacity = 0.95, tintOpacity = 0.1, tintColor = "#040") {
    //             if (![x, y, width, height].every(Number.isFinite) || width <= 0 || height <= 0) {
    //                 throw new RangeError("mirror exit requires finite coordinates and positive dimensions");
    //             }
    //             if (direction !== "left" && direction !== "right") throw new RangeError('mirror exit direction must be "left" or "right"');
    //             if (![opacity, tintOpacity].every(value => Number.isFinite(value) && value >= 0 && value <= 1)) {
    //                 throw new RangeError("mirror exit opacities must be between 0 and 1");
    //             }
    //             Object.assign(this, {
    //                 enabled: true, x, y, width, height, direction, opacity, tintOpacity, tintColor,
    //                 isInsideMirror: false, hasExited: false,
    //             });
    //             this.removeBlocker();
    //             // Collision-only terrain: keep it out of map's draw path and
    //             // addToWorld(), which would replace its special collision mask.
    //             this.blocker = Matter.Bodies.rectangle(x + width / 2, y + height / 2, width, height, {
    //                 isStatic: true,
    //                 restitution: 1,
    //                 collisionFilter: { category: cat.map, mask: 0xffffffff & ~cat.player },
    //             });
    //             composite.push(this.blocker);
    //             Matter.Composite.add(engine.world, this.blocker);
    //             return this;
    //         },
    //         update() {
    //             if (!this.enabled || this.hasExited || !m.alive) return;
    //             this.isInsideMirror = true;
    //             // Ignore invisible sensors and allow some room around the visible
    //             // mirror. Matter.js resting contact can leave the player's solid
    //             // body slightly outside the exact doorway rectangle.
    //             const padding = this.triggerPadding;
    //             const parts = player.parts;
    //             for (let i = parts.length > 1 ? 1 : 0; i < parts.length; i++) {
    //                 const part = parts[i];
    //                 if (part.isSensor) continue;
    //                 const bounds = part.bounds;
    //                 if (bounds.min.x < this.x - padding || bounds.max.x > this.x + this.width + padding ||
    //                     bounds.min.y < this.y - padding || bounds.max.y > this.y + this.height + padding) {
    //                     this.isInsideMirror = false;
    //                     break;
    //                 }
    //             }
    //             if (this.isInsideMirror && !level.disableExit && !level.isFlipping && !simulation.clearNow) {
    //                 this.hasExited = true;
    //                 level.nextLevel();
    //             }
    //         },
    //         opacity: 0.95, tintOpacity: 0.1, tintColor: "#040",
    //         draw() { level.mirrorDoors.drawDoor(this); },
    //     },
    //     reset() {
    //         this.enter.enabled = false;
    //         this.enter.isInsideMirror = true;
    //         this.enter.hasLaunchVelocity = false;
    //         this.enter.blocker = null;
    //         this.enter.fadeStartTime = null;
    //         this.enter.fadeTintOpacity = 0;
    //         this.exit.enabled = false;
    //         this.exit.removeBlocker();
    //         this.exit.isInsideMirror = false;
    //         this.exit.hasExited = false;
    //     },
    //     update() {
    //         if (this.enter.enabled) this.enter.update();
    //         if (this.exit.enabled) this.exit.update();
    //     },
    //     drawEntrance() { if (this.enter.enabled) this.enter.draw(); },
    //     drawExit() { if (this.exit.enabled) this.exit.draw(); },
    //     draw() {
    //         if (localSettings.isHideHUD || simulation.isTimeSkipping) return;
    //         this.drawEntrance();
    //         this.drawExit();
    //     },
    //     drawDoor(door) {
    //         if (!door.enabled || localSettings.isHideHUD || simulation.isTimeSkipping) return;
    //         const { x, y, width, height, direction, opacity, tintOpacity, tintColor } = door;
    //         if (width <= 0 || height <= 0 || (opacity === 0 && tintOpacity === 0)) return;
    //         const camera = ctx.getTransform();
    //         const pixelX = camera.a * x + camera.e;
    //         const pixelY = camera.d * y + camera.f;
    //         const pixelWidth = camera.a * width;
    //         const pixelHeight = camera.d * height;
    //         if (pixelWidth <= 0 || pixelHeight <= 0 || pixelX >= canvas.width ||
    //             pixelY >= canvas.height || pixelX + pixelWidth <= 0 || pixelY + pixelHeight <= 0) return;

    //         // Reflect the adjacent region on the door's outward-facing side.
    //         // This is a direct draw pass: no ephemera, buffers, or cache.
    //         ctx.save();
    //         ctx.beginPath();
    //         ctx.rect(x, y, width, height);
    //         ctx.clip();
    //         ctx.globalAlpha = opacity;
    //         if (opacity > 0 && opacity < 1) {
    //             ctx.globalCompositeOperation = "destination-out";
    //             ctx.fillStyle = "#000";
    //             ctx.fillRect(x, y, width, height);
    //             ctx.globalCompositeOperation = "lighter";
    //         } else {
    //             ctx.globalCompositeOperation = "copy";
    //         }
    //         ctx.translate(x + width, y);
    //         ctx.scale(-1, 1);
    //         if (opacity > 0) {
    //             ctx.globalAlpha = opacity;
    //             ctx.drawImage(canvas, pixelX + (direction === "left" ? -pixelWidth : pixelWidth), pixelY, pixelWidth, pixelHeight,
    //                 0, 0, width, height);
    //         }
    //         if (tintOpacity > 0) {
    //             ctx.globalAlpha = tintOpacity;
    //             ctx.globalCompositeOperation = "source-over";
    //             ctx.fillStyle = tintColor;
    //             ctx.fillRect(0, 0, width, height);
    //         }
    //         ctx.restore();
    //         ctx.beginPath();
    //     },
    // },
    // mirrorDoorsDraw() { level.mirrorDoors.draw(); },
    enter: {
        x: 0,
        y: 0,
        draw() {
            ctx.beginPath();
            ctx.moveTo(level.enter.x, level.enter.y + 30);
            ctx.lineTo(level.enter.x, level.enter.y - 80);
            ctx.bezierCurveTo(level.enter.x, level.enter.y - 170, level.enter.x + 100, level.enter.y - 170, level.enter.x + 100, level.enter.y - 80);
            ctx.lineTo(level.enter.x + 100, level.enter.y + 30);
            ctx.lineTo(level.enter.x, level.enter.y + 30);
            ctx.fillStyle = "#ccc";
            ctx.fill();
        }
    },
    exit: {
        x: 0,
        y: 0,
        isDrawPending: false,
        isInverted: false,
        reflection: null,
        mirrorOpacity: 1,
        bottomOffset: 20, // Distance below exit.y to the drawn bottom edge.
        chargeThreshold: 176,
        fill: "rgba(0,180,180,0.2)",
        isWaitingToLeave: false, //doesn't charge or hold the player until they step out, like after leaving the training menu
        // Video feedback band: this slice of the arch redraws last frame's arch, shifted sideways,
        // so echoes stream across it and fade. top and bottom are fractions of the arch height,
        // offsetX and offsetY are world units per cycle (offsetX positive is away from the reflected edge,
        // offsetY positive is down), zoom scales each echo around the arch center (below 1 shrinks into
        // a tunnel, above 1 grows), gain is how much of each echo survives (0 to <1).
        // Set to null to turn it off. pickFeedback() sets it for each level.
        feedback: null,
        feedbackPresets: [
            { top: 0, bottom: 1, offsetX: 25, offsetY: 1, zoom: 0.97, gain: 0.7 },
            { top: 0, bottom: 1, offsetX: 20, offsetY: 0, zoom: 1, gain: 0.9 },
            { top: 0, bottom: 1, offsetX: -15, offsetY: -20, zoom: 1, gain: 0.8 },
            { top: 0, bottom: 1, offsetX: 2, offsetY: 0, zoom: 1, gain: 0.9 },
            { top: 0, bottom: 1, offsetX: 0, offsetY: -10, zoom: 0.9, gain: 0.7 },
            { top: 0, bottom: 1, offsetX: -10, offsetY: 0, zoom: 1.1, gain: 0.7 },
            { top: 0, bottom: 1, offsetX: 0, offsetY: 0, zoom: 1.03, gain: 0.98 },
            { top: 0, bottom: 1, offsetX: -1, offsetY: -1, zoom: 1.24, gain: 0.6 },
            { top: 0, bottom: 1, offsetX: 0, offsetY: 0, zoom: 1, gain: 0.9 },
        ],
        pickFeedback() {
            // Half of levels have no feedback; the rest get a random preset.
            const presets = this.feedbackPresets;
            this.feedback = Math.random() < 0.5 ? null : { ...presets[Math.floor(Math.random() * presets.length)] };
        },
        feedbackCanvas: null,
        ripple: null, // Wave state for the outline stroke; cleared by clearMap.
        buildRipple(bottomOffset) {
            // Resample the stroke (up the left side, over the arch, down the right side)
            // into evenly spaced points relative to exit.x, exit.y.
            const spacing = 6;
            const bezier = (a, b, c, d, t) => {
                const u = 1 - t;
                return u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
            };
            const dense = [{ x: 0, y: bottomOffset }];
            for (let i = 0; i <= 60; i++) dense.push({ x: bezier(0, 0, 50, 50, i / 60), y: bezier(-80, -148, -148, -148, i / 60) });
            const lengths = [0];
            for (let i = 1; i < dense.length; i++) lengths.push(lengths[i - 1] + Math.hypot(dense[i].x - dense[i - 1].x, dense[i].y - dense[i - 1].y));
            const halfLength = lengths[lengths.length - 1];
            const segments = Math.max(2, Math.round(halfLength / spacing));
            const half = [];
            for (let k = 0, j = 1; k <= segments; k++) {
                const target = halfLength * k / segments;
                while (j < dense.length - 1 && lengths[j] < target) j++;
                const t = (target - lengths[j - 1]) / (lengths[j] - lengths[j - 1] || 1);
                half.push({ x: dense[j - 1].x + (dense[j].x - dense[j - 1].x) * t, y: dense[j - 1].y + (dense[j].y - dense[j - 1].y) * t });
            }
            // Mirror the left half so both sides share the exact top-center point.
            const points = half.concat(half.slice(0, -1).reverse().map(p => ({ x: 100 - p.x, y: p.y })));
            const n = points.length;
            const ripple = {
                bottomOffset, cycle: -1, wasInside: false, isActive: false, pushes: [], bulge: 0,
                rippleSpread: 0, waveSpeed: 0, damping: 0, // Randomized per mirror by updateRipple.
                px: new Float32Array(n), py: new Float32Array(n), nx: new Float32Array(n), ny: new Float32Array(n),
                h: new Float32Array(n), v: new Float32Array(n), curvature: new Float32Array(n),
            };
            for (let i = 0; i < n; i++) {
                const prev = points[Math.max(0, i - 1)];
                const next = points[Math.min(n - 1, i + 1)];
                const tx = next.x - prev.x;
                const ty = next.y - prev.y;
                const length = Math.hypot(tx, ty) || 1;
                ripple.px[i] = points[i].x;
                ripple.py[i] = points[i].y;
                ripple.nx[i] = ty / length; // Outward normal: the path runs clockwise on screen.
                ripple.ny[i] = -tx / length;
            }
            return ripple;
        },

        updateRipple() {

            //saved perfect settings
            // const waveSpeed = 0.04; // Must stay below 1 for stability. Travel speed scales with its square root.
            // const stiffness = 0.005; // Pulls the surface back to its rest shape.
            // const damping = 0.97;
            // const substeps = 2; // Whole number; higher is faster travel around the outline.
            // const viscosity = 0.005; // Smooths out short zigzags while long waves travel on.
            // const maxHeight = 70; //raise this if crest are getting flat by large impulse
            // const rippleFrequency = 0.5; // Radians per cycle. Wavelength ≈ 2π·√waveSpeed·substeps / rippleFrequency points (6px each).
            // const rippleDecay = 20; // Cycles for a splash's bobbing to fade to about a third; sets how many crests follow.
            // const rippleSpread = 1.7; // Width of the splash in points; keep it well under the wavelength or crests cancel.
            // const splashStrength = 0.75; // Scales the enter and leave impulses.

            //randomizes settings for variation around perfect
            // 1D spring-chain wave along the outline. The bottom ends stay pinned to the floor.
            // Splashes oscillate in place for a while, sending trains of sine ripples both ways.
            const waveSpeed = 0.03; // Must stay below 1 for stability. Travel speed scales with its square root.
            const rippleSpread = 1.7; // Width of the splash in points; keep it well under the wavelength or crests cancel.
            const damping = 0.95; // Lowest damping; each mirror adds up to 0.04 for a 0.95 to 0.99 range.
            const splashStrength = 0.65; // Scales the enter and leave impulses.
            const stiffness = 0.005; // Pulls the surface back to its rest shape.
            const substeps = 2//2; // Whole number; higher is faster travel around the outline.
            const viscosity = 0.005; // Smooths out short zigzags while long waves travel on.
            const maxHeight = 70; //raise this if crest are getting flat by large impulse
            const rippleFrequency = 0.5; // Radians per cycle. Wavelength ≈ 2π·√waveSpeed·substeps / rippleFrequency points (6px each).
            const rippleDecay = 15; // Cycles for a splash's bobbing to fade to about a third; sets how many crests follow.

            let r = this.ripple;
            if (!r || r.bottomOffset !== this.bottomOffset) {
                r = this.ripple = this.buildRipple(this.bottomOffset);
                r.rippleSpread = rippleSpread + (Math.random() - 0.5); // Each new mirror gets its own splash width, ±0.5.
                r.waveSpeed = waveSpeed + 0.05 * Math.random(); // And its own travel speed, 0.03 to 0.08.
                r.damping = damping + 0.04 * Math.random(); // And its own damping, 0.95 to 0.99.
            }
            if (r.cycle === simulation.cycle) return r.isActive ? r : null; // Step once per game cycle.
            r.cycle = simulation.cycle;
            // Track crossings of the arch itself, not the exit's charge zone: that zone ignores falling
            // players, so a jump in from above would only splash on landing, at a standstill.
            const archX = (player.position.x - this.x - 50) / 50;
            const archY = player.position.y - this.y;
            const isInside = archY <= this.bottomOffset && (archY >= -80 ? Math.abs(archX) < 1 : archX * archX + ((archY + 80) / 68) ** 2 < 1);
            if (!r.isActive && isInside === r.wasInside) return null; // Settled with no new splash.
            const { h, v, curvature } = r;
            const n = h.length;
            const addWave = (index, amount, spread) => {
                // Gaussian bump in velocity; wide bumps stay smooth on the coarse outline.
                const reach = Math.ceil(3 * spread);
                for (let j = -reach; j <= reach; j++) {
                    const k = index + j;
                    if (k > 0 && k < n - 1) v[k] += amount * Math.exp(-j * j / (2 * spread * spread));
                }
            };
            if (isInside !== r.wasInside) {
                // Poke the outline where the player's head crosses it.
                r.wasInside = isInside;
                let nearest = 1;
                let best = Infinity;
                for (let i = 1; i < n - 1; i++) {
                    const dx = this.x + r.px[i] - m.pos.x;
                    const dy = this.y + r.py[i] - m.pos.y;
                    const distance = dx * dx + dy * dy;
                    if (distance < best) {
                        best = distance;
                        nearest = i;
                    }
                }
                //player speed is generally 5-6 at walking speed and 1-2 and crouching speed
                // Vertical motion counts half, so drops through the arch splash no harder than walking in.
                const verticalWeight = 0.3;
                const speed = Math.min(Math.hypot(player.velocity.x, verticalWeight * player.velocity.y), 12); // Cap keeps crests under maxHeight.
                const enterImpulse = - 6 * Math.random() - 2.5 * speed; // Negative pushes inward.
                const leaveImpulse = 2 * Math.random() + 0.4 * speed;
                r.pushes.push({ index: nearest, impulse: splashStrength * (isInside ? enterImpulse : leaveImpulse), age: 0, bob: 0 });
                r.isActive = true;
            }
            for (let p = r.pushes.length - 1; p >= 0; p--) {
                // Each splash bobs at full strength right away and fades, like a stone dropped in a pond.
                // Pushing by the change in the bob, rather than the bob itself, makes the pushes sum to
                // zero once the bob ends, so only ripples leave, not a slow bulge.
                const push = r.pushes[p];
                const isDone = ++push.age >= 5 * rippleDecay;
                const bob = isDone ? 0 : Math.exp(-push.age / rippleDecay) * Math.sin(rippleFrequency * push.age);
                addWave(push.index, push.impulse * (bob - push.bob), r.rippleSpread);
                push.bob = bob;
                if (isDone) r.pushes.splice(p, 1);
            }
            if (!r.isActive) return null;
            let peak = 0;
            for (let step = 0; step < substeps; step++) {
                for (let i = 1; i < n - 1; i++) curvature[i] = v[i - 1] - 2 * v[i] + v[i + 1];
                for (let i = 1; i < n - 1; i++) v[i] = (v[i] + r.waveSpeed * (h[i - 1] - 2 * h[i] + h[i + 1]) - stiffness * h[i] + viscosity * curvature[i]) * r.damping;
                for (let i = 1; i < n - 1; i++) h[i] = Math.max(-maxHeight, Math.min(maxHeight, h[i] + v[i]));
            }
            r.bulge = 0; // Farthest outward reach, so the reflection can cover it.
            for (let i = 1; i < n - 1; i++) {
                peak = Math.max(peak, Math.abs(h[i]), Math.abs(v[i]));
                r.bulge = Math.max(r.bulge, h[i]);
            }
            if (peak < 0.02 && r.pushes.length === 0) {
                // Settled: fall back to the exact bezier stroke.
                h.fill(0);
                v.fill(0);
                r.isActive = false;
                return null;
            }
            return r;
        },
        traceOutline(ripple) {
            // Open path up the left side, over the arch, and down the right side.
            const { x, y, bottomOffset } = this;
            if (!ripple) {
                ctx.moveTo(x, y + bottomOffset);
                ctx.lineTo(x, y - 80);
                ctx.bezierCurveTo(x, y - 148, x + 50, y - 148, x + 50, y - 148);
                ctx.bezierCurveTo(x + 50, y - 148, x + 100, y - 148, x + 100, y - 80);
                ctx.lineTo(x + 100, y + bottomOffset);
                return;
            }
            // Push each outline point along its outward normal by the wave height,
            // then curve through segment midpoints so the surface has no corners.
            const { px, py, nx, ny, h } = ripple;
            let controlX = x + px[1] + nx[1] * h[1];
            let controlY = y + py[1] + ny[1] * h[1];
            ctx.moveTo(x + px[0], y + py[0]);
            for (let i = 2; i < h.length; i++) {
                const nextX = x + px[i] + nx[i] * h[i];
                const nextY = y + py[i] + ny[i] * h[i];
                ctx.quadraticCurveTo(controlX, controlY, (controlX + nextX) / 2, (controlY + nextY) / 2);
                controlX = nextX;
                controlY = nextY;
            }
            ctx.lineTo(controlX, controlY);
        },
        drawAndCheck(isFinalPass = false, isInverted = false) {
            // Level scripts request the exit early; render it after the world is drawn.
            if (!isFinalPass) this.isInverted = isInverted;
            if (!isFinalPass && !simulation.isTimeSkipping) {
                this.isDrawPending = true;
                return;
            }
            this.isDrawPending = false;
            const { x, y, bottomOffset } = this;
            const verticalSign = this.isInverted ? -1 : 1;
            const isInside =
                !this.isInverted && // Inverted decorative exits keep their existing non-triggering behavior.
                player.position.x > x &&
                player.position.x < x + 100 &&
                player.position.y > y - 250 &&
                player.position.y < y + 35 &&
                !level.isFlipping;
            const waitForObjectives = (isInside || level.exitCount >= this.chargeThreshold) &&
                typeof autopilot !== "undefined" && autopilot.isOn && autopilot.holdExitForObjectives();
            if (!isInside) this.isWaitingToLeave = false
            const canCharge = isInside && player.velocity.y < 0.15 && !this.isWaitingToLeave;
            if (waitForObjectives) {
                level.exitCount = 0
            } else if (canCharge) {
                level.exitCount += m.health < 0 ? 0.5 : 2
            } else if (level.exitCount > 0) {
                level.exitCount -= 2
            }
            if (canCharge && m.immuneCycle < m.cycle + 1) m.immuneCycle = m.cycle + 1; //player is immune to damage while standing in the exit

            // Separate grounded slowdown zone: outer quarters ramp down to a stopped center half.
            if (m.onGround && isInside && !waitForObjectives && !this.isWaitingToLeave) {
                const slowdown = Math.max(0, (Math.abs(player.position.x - (x + 50)) - 25) / 25);
                Matter.Body.setVelocity(player, { x: player.velocity.x * slowdown, y: player.velocity.y * slowdown });
                player.force.x += (x + 50 - player.position.x) * player.mass * 0.0005;
            }

            const chargeProgress = Math.max(0, Math.min(1, level.exitCount / this.chargeThreshold));
            const ripple = this.isInverted || localSettings.isHideHUD ? null : this.updateRipple(); // Performance mode: no ripples.
            ctx.beginPath();
            if (this.isInverted) {
                ctx.moveTo(x, y + verticalSign * bottomOffset);
                ctx.lineTo(x, y - verticalSign * 80);
                ctx.bezierCurveTo(x, y - verticalSign * 170, x + 100, y - verticalSign * 170, x + 100, y - verticalSign * 80);
                ctx.lineTo(x + 100, y + verticalSign * bottomOffset);
            } else {
                this.traceOutline(ripple); // The fill and reflection follow the rippling stroke.
            }
            ctx.closePath();
            // Original exit fill (restore these two lines to undo the reflection test).
            // ctx.fillStyle = "#0ff";
            // ctx.fill();

            // Reflect an adjacent area on the player's side, zooming out as the exit charges.
            // The final pass makes the current frame's player, map, and bullets available.
            const transform = localSettings.isHideHUD ? null : ctx.getTransform();
            if (!transform || transform.a <= 0 || transform.d === 0 || transform.b !== 0 || transform.c !== 0) {
                this.reflection = null; // Resume from the player's current side when reflections are enabled.
                ctx.fillStyle = this.fill;
                ctx.fill();
            } else {
                const top = y - (this.isInverted ? bottomOffset : 170);
                const screenX = x * transform.a + transform.e;
                const screenWidth = 100 * transform.a;
                const height = 170 + bottomOffset;
                // Canvas pixels run downward even when the world camera is vertically inverted.
                const drawY = transform.d < 0 ? top + height : top;
                const screenY = drawY * transform.d + transform.f;
                const screenHeight = height * Math.abs(transform.d);
                const side = player.position.x <= x + 50 ? -1 : 1;
                let reflection = this.reflection;
                if (!reflection || reflection.x !== x || reflection.y !== top || reflection.onLevel !== level.onLevel) {
                    reflection = this.reflection = { x, y: top, onLevel: level.onLevel, side, nextSide: side, start: null };
                }
                // Finish each fade before starting another, even if the player changes sides rapidly.
                const fadeCycles = 9; // Entire side-switch transition: 0.15 seconds at 60 cycles/second.
                if (level.exitCount > 0) {
                    // Hold the currently displayed side while the player charges the exit.
                    reflection.nextSide = reflection.side;
                    reflection.start = null;
                }
                if (reflection.start !== null && simulation.cycle - reflection.start >= fadeCycles) {
                    reflection.side = reflection.nextSide;
                    reflection.start = null;
                }
                if (level.exitCount <= 0 && reflection.start === null && side !== reflection.side) {
                    reflection.nextSide = side;
                    reflection.start = simulation.cycle;
                }
                let opacity = Math.max(0, Math.min(1, this.mirrorOpacity));
                if (reflection.start !== null) {
                    const progress = (simulation.cycle - reflection.start) / fadeCycles;
                    opacity *= Math.abs(2 * progress - 1);
                    if (progress >= 0.5) reflection.side = reflection.nextSide;
                }
                if (screenX < canvas.width && screenX + screenWidth > 0 && screenY < canvas.height && screenY + screenHeight > 0) {
                    const reflectionScale = 1 - 0.99 * chargeProgress; // 1 normally, 0.1 at full charge.
                    const sourceWidth = screenWidth / reflectionScale;
                    const sourceHeight = screenHeight / reflectionScale;
                    // Grow the drawn area past the arch by the ripple's outward reach (world units),
                    // sampling proportionally more so the image keeps the same scale.
                    const pad = ripple ? Math.ceil(ripple.bulge) + 2 : 0;
                    const sourcePadX = pad * sourceWidth / 100;
                    const sourcePadY = pad * sourceHeight / height;
                    ctx.save();
                    ctx.clip(); // Keep the reflection inside the curved, rippling path.
                    ctx.translate(x + 100, drawY);
                    ctx.scale(-1, transform.d < 0 ? -1 : 1);
                    if (opacity > 0) {
                        ctx.globalAlpha = opacity;
                        if (opacity < 1) {
                            ctx.globalCompositeOperation = "destination-out";
                            ctx.fillStyle = "#000";
                            ctx.fillRect(-pad, -pad, 100 + 2 * pad, height + 2 * pad);
                            ctx.globalCompositeOperation = "lighter";
                        } else {
                            ctx.globalCompositeOperation = "copy";
                        }
                        ctx.drawImage(canvas,
                            screenX + (reflection.side < 0 ? -sourceWidth : screenWidth) - sourcePadX,
                            screenY + (screenHeight - sourceHeight) / 2 - sourcePadY, sourceWidth + 2 * sourcePadX, sourceHeight + 2 * sourcePadY,
                            -pad, -pad, 100 + 2 * pad, height + 2 * pad);
                    }
                    ctx.globalCompositeOperation = "source-over";
                    const feedback = this.feedback;
                    if (feedback && feedback.gain > 0 && !simulation.isExtraStep && typeof document !== "undefined") { //an extra step isn't on the canvas
                        // The buffer holds the arch in door space, so camera movement doesn't smear it.
                        let buffer = this.feedbackCanvas;
                        if (!buffer) buffer = this.feedbackCanvas = document.createElement("canvas");
                        const bufferHeight = 2 * Math.ceil(height);
                        if (buffer.width !== 200 || buffer.height !== bufferHeight) {
                            buffer.width = 200;
                            buffer.height = bufferHeight;
                            reflection.hasFeedback = false;
                        }
                        ctx.save();
                        ctx.setTransform(1, 0, 0, 1, 0, 0); // The arch clip stays; work in screen pixels.
                        if (reflection.hasFeedback) {
                            // Band fractions are measured from the arch top in world space.
                            const bandStart = transform.d < 0 ? 1 - feedback.bottom : feedback.top;
                            ctx.beginPath();
                            ctx.rect(screenX, screenY + bandStart * screenHeight, screenWidth, (feedback.bottom - feedback.top) * screenHeight);
                            ctx.clip();
                            ctx.globalAlpha = Math.min(0.99, feedback.gain);
                            // Echoes drift away from the edge the reflection comes from, across the arch.
                            const shiftX = reflection.side * (feedback.offsetX || 0) * transform.a;
                            const shiftY = (feedback.offsetY || 0) * transform.d; // Follows world down, even with the camera flipped.
                            const zoom = feedback.zoom > 0 ? feedback.zoom : 1;
                            const echoWidth = screenWidth * zoom;
                            const echoHeight = screenHeight * zoom;
                            ctx.drawImage(buffer, 0, 0, buffer.width, buffer.height,
                                screenX + (screenWidth - echoWidth) / 2 + shiftX, screenY + (screenHeight - echoHeight) / 2 + shiftY, echoWidth, echoHeight);
                        }
                        ctx.restore();
                        const bufferCtx = buffer.getContext("2d");
                        bufferCtx.clearRect(0, 0, buffer.width, buffer.height);
                        bufferCtx.drawImage(canvas, screenX, screenY, screenWidth, screenHeight, 0, 0, buffer.width, buffer.height);
                        reflection.hasFeedback = true;
                    }
                    ctx.globalAlpha = 1; // Let the RGBA color alone control tint opacity.
                    ctx.fillStyle = this.fill;
                    ctx.fillRect(-pad, -pad, 100 + 2 * pad, height + 2 * pad); // The same arch clip also bounds the cyan tint.
                    ctx.restore();
                }
            }

            if (this.isInverted) return;

            ctx.beginPath();
            this.traceOutline(ripple);
            ctx.setLineDash([]); // Solid sides reach the bottom edge without a dash gap.
            if (m.health < 0) {
                ctx.strokeStyle = "#f00"
                ctx.lineWidth = 6 + 10 * chargeProgress
            } else {
                ctx.strokeStyle = "#033"
                ctx.lineWidth = 2
            }
            ctx.stroke();

            if (waitForObjectives || level.exitCount < this.chargeThreshold) return;
            level.exitCount = 0;

            // First-run players without a weapon (at base difficulty or below) get the tutorial choice; otherwise advance.
            const isGunsNext = localSettings.isTrainingBasicsDone && !localSettings.isTrainingGunsAttempted //finished the tutorial's basics, so training continues at the guns
            if (simulation.isChoosing || !m.alive || simulation.isTraining || simulation.isCheating || b.inventory.length !== 0 || level.levelsCleared !== 0 || simulation.difficultyMode > 2 || !(localSettings.isTrainingNotAttempted || isGunsNext)) {
                level.nextLevel();
                return;
            }
            const grid = document.getElementById("choose-grid");
            //pause
            if (!simulation.paused) {
                simulation.paused = true;
                simulation.isChoosing = true; //stops p from un pausing on key down

                document.body.style.cursor = "auto";
                grid.style.pointerEvents = "auto";
                grid.style.transitionDuration = "0s";
            }
            //build level info
            grid.classList.add('choose-grid-no-images');
            grid.classList.remove('choose-grid');
            grid.style.gridTemplateColumns = "350px"
            grid.innerHTML = `
                            <div class="choose-grid-module" id = "choose-training" style = "font-size: 1em; padding:10px;color:#333;">
                                <h2 style="text-align: center;letter-spacing: 5px;">training</h2>
                                ${isGunsNext ? `Continue the <strong>tutorial</strong> to learn
                                <br>how to fight with ${powerUps.orb.gun()}.` : `Begin the <strong>tutorial</strong> where you learn
                                <br>how to use ${powerUps.orb.field()} and ${powerUps.orb.gun()}.`}
                            </div>
                            <div class="choose-grid-module" id = "choose-unPause" style = "font-size: 1em; padding:10px;color:#333;">
                                <h2 style="text-align: center; letter-spacing: 7px;">play</h2>
                                Begin the <strong>standard game</strong> where
                                <br>you progress through <strong>13</strong> random
                                <br>levels and beat the final boss.
                            </div>`
            //show level info
            grid.style.opacity = "1"
            grid.style.transitionDuration = "0.25s"; //how long is the fade in on
            grid.style.visibility = "visible"
            document.getElementById("choose-training").addEventListener("click", async (event) => {
                const trainingChoice = event.currentTarget
                trainingChoice.style.pointerEvents = "none"
                try {
                    await level.loadMoreLevels()
                } catch (error) {
                    trainingChoice.style.pointerEvents = "auto"
                    console.error(error)
                    return
                }
                level.unPause()
                document.body.style.cursor = "none";
                simulation.isTraining = true
                simulation.difficultyOptions = powerUps.difficulty.normalize({})
                powerUps.difficulty.updateScale()
                powerUps.difficulty.setDamageAndDefense(false)
                if (m.fieldMode !== 0 || tech.tech.some(t => t.count > 0)) {
                    levelEditor.giveLoadout(null) //start the tutorial with default equipment, like from the title page
                }
                m.coupling = 0
                powerUps.qubit.count = 0
                powerUps.qubit.damageCount = 0
                powerUps.boost.endCycle = 0
                tech.healMaxEnergyBonus = 0
                m.couplingChange()
                m.setMaxEnergy(false)
                powerUps.research.count = 0
                level.levelsCleared--;
                level.onLevel--
                simulation.isHorizontalFlipped = false
                level.levels = level.trainingLevels.slice(0) //copy array, not by just by assignment
                if (isGunsNext) level.onLevel = level.levels.indexOf(level.trainingSecondPart) - 1 //nextLevel() goes to the first gun level
                level.nextLevel()
                //reset hide image style
                grid.classList.add('choose-grid-no-images');
                grid.classList.remove('choose-grid');
            });
            document.getElementById("choose-unPause").addEventListener("click", () => {
                level.unPause()
                document.body.style.cursor = "none";
                level.nextLevel()
                //reset hide image style
                grid.classList.add('choose-grid-no-images');
                grid.classList.remove('choose-grid');
            });
            mouseMove.unlock()
            requestAnimationFrame(() => {
                ctx.fillStyle = `rgba(150,150,150,0.9)`; //`rgba(221,221,221,0.6)`;
                ctx.fillRect(0, 0, canvas.width, canvas.height);
            });
        },
    },
    addToWorld() { //needs to be run to put bodies into the world
        for (let i = 0; i < map.length; i++) {
            map[i].collisionFilter.category = cat.map;
            map[i].collisionFilter.mask = map[i].collisionMask ?? (cat.player | cat.map | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet); //collisionMask is a map piece's own mask, like one only the player hits
            Matter.Body.setStatic(map[i], true); //make static
            Composite.add(engine.world, map[i]); //add to world
        }
    },
    setMapPart(who, isThere) { //adds or takes away a map piece while the level runs, like a platform a button makes appear
        if (!who.isOutOfMap === isThere) return
        who.isOutOfMap = !isThere
        if (isThere) {
            map.push(who)
            Composite.add(engine.world, who)
        } else {
            const index = map.indexOf(who)
            if (index !== -1) map.splice(index, 1)
            Composite.remove(engine.world, who)
        }
        simulation.draw.setPaths() //update map graphics
    },
    spinner(x, y, width, height, density = 0.001, angle = 0, frictionAir = 0.001, angularVelocity = 0) {
        x += width / 2
        y += height / 2
        const who = body[body.length] = Bodies.rectangle(x, y, width, height, {
            isSpinner: true,
            collisionFilter: {
                category: cat.body,
                mask: cat.player | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet
            },
            isNotHoldable: true,
            frictionAir: frictionAir,
            friction: 1,
            frictionStatic: 1,
            restitution: 0,
        });
        Matter.Body.setAngle(who, angle)
        Matter.Body.setAngularVelocity(who, angularVelocity);
        Matter.Body.setDensity(who, density)
        Composite.add(engine.world, who); //add to world
        who.classType = "map" //counts as part of the level, so its wobble doesn't do block damage to mobs

        const constraint = Constraint.create({ //fix rotor in place, but allow rotation
            pointA: {
                x: who.position.x,
                y: who.position.y
            },
            bodyB: who,
            stiffness: 1,
            damping: 1
        });
        Composite.add(engine.world, constraint);
        return constraint
    },
    rotor(x, y, width, height, density = 0.001, angle = 0, frictionAir = 0.001, angularVelocity = 0, rotationForce = 0.0005) {
        return level.pinRotor(Bodies.rectangle(x + width / 2, y + height / 2, width, height, level.rotorOptions(frictionAir, rotationForce)), density, angle, angularVelocity)
    },
    rotorVertex(x, y, vector, density = 0.001, angle = 0, frictionAir = 0.001, angularVelocity = 0, rotationForce = 0.0005) { //like rotor, but any convex shape, vector is like spawn.mapVertex's "x y  x y  x y", x, y is its center of area, where it's pinned
        return level.pinRotor(Matter.Bodies.fromVertices(x, y, Vertices.fromPath(vector), level.rotorOptions(frictionAir, rotationForce)), density, angle, angularVelocity)
    },
    rotorOptions(frictionAir, rotationForce) { //for rotor and rotorVertex
        return {
            isRotor: true,
            collisionFilter: {
                category: cat.body,
                mask: cat.player | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet
            },
            isNotHoldable: true,
            frictionAir: frictionAir,
            friction: 1,
            frictionStatic: 1,
            restitution: 0,
            rotationForce: rotationForce,
        }
    },
    pinRotor(who, density, angle, angularVelocity) { //adds a rotor's body to the level, pinned where it is, so it only turns
        body[body.length] = who
        Matter.Body.setAngle(who, angle)
        Matter.Body.setAngularVelocity(who, angularVelocity);

        Matter.Body.setDensity(who, density)
        const constraint = Constraint.create({ //fix rotor in place, but allow rotation
            pointA: {
                x: who.position.x,
                y: who.position.y
            },
            bodyB: who,
            stiffness: 1,
            damping: 1
        });
        Composite.add(engine.world, constraint);
        who.center = {
            x: who.position.x,
            y: who.position.y
        }
        who.rotate = function () {
            if (!m.isTimeDilated) {
                Matter.Body.applyForce(this, {
                    x: this.position.x + 100,
                    y: this.position.y + 100
                }, {
                    x: this.rotationForce * this.mass,
                    y: 0
                })
            } else {
                Matter.Body.setAngularVelocity(this, 0);
            }
        }
        who.drawDot = function () {
            ctx.fillStyle = "#233"
            ctx.beginPath();
            ctx.arc(this.center.x, this.center.y, 9, 0, 2 * Math.PI);
            ctx.fill();
        }
        Composite.add(engine.world, who); //add to world
        who.classType = "map" //counts as part of the level, so its wobble doesn't do block damage to mobs
        return who
    },
    boost(x, y, launchHeight = 1000, angle = Math.PI / 2) {
        let query, who //launchHeight is how high the player will be flung above y
        if (angle !== Math.PI / 2) { //angle !== 3 * Math.PI / 2
            angle *= -1
            who = map[map.length] = Matter.Bodies.fromVertices(x + 50, y + 35, Vertices.fromPath("80 40 -80 40 -50 -40 50 -40"), {
                collisionFilter: {
                    category: cat.body,
                    mask: cat.player | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet //cat.player | cat.map | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet
                },
                query() {
                    // check for collisions
                    const rayVector = Vector.add(this.position, Vector.rotate({ x: 100, y: 0 }, angle))
                    query = (who) => {
                        const list = Matter.Query.ray(who, this.position, rayVector, 100)
                        if (list.length > 0 && !list[0].bodyA.isDarkMatter) {
                            Matter.Body.setVelocity(list[0].bodyA, Vector.rotate({ x: 1.21 * Math.sqrt(Math.abs(launchHeight)), y: 0 }, angle));
                        }
                    }
                    query(body)
                    query(mob)
                    query(bullet)
                    query(powerUp)
                    //player collision
                    if (Matter.Query.rayAny([player], this.position, rayVector, 100)) {
                        Matter.Body.setVelocity(player, Vector.rotate({ x: 1.21 * Math.sqrt(Math.abs(launchHeight)), y: 0 }, angle));
                        m.buttonCD_jump = 0; // reset short jump counter to prevent short jumps on boosts
                        m.hardLandCD = 0 // disable hard landing
                    }

                    //draw
                    const v1 = this.vertices[0]
                    const v2 = this.vertices[1]
                    let unit = Vector.rotate({ x: 60, y: 0 }, angle)
                    let v3 = Vector.add(v2, unit)
                    let v4 = Vector.add(v1, unit)
                    ctx.beginPath();
                    ctx.moveTo(v1.x, v1.y)
                    ctx.lineTo(v2.x, v2.y)
                    ctx.lineTo(v3.x, v3.y)
                    ctx.lineTo(v4.x, v4.y)
                    ctx.fillStyle = "rgba(200,0,255,0.05)";
                    ctx.fill()
                    unit = Vector.rotate({ x: 20, y: 0 }, angle)
                    v3 = Vector.add(v2, unit)
                    v4 = Vector.add(v1, unit)
                    ctx.beginPath();
                    ctx.moveTo(v1.x, v1.y)
                    ctx.lineTo(v2.x, v2.y)
                    ctx.lineTo(v3.x, v3.y)
                    ctx.lineTo(v4.x, v4.y)
                    ctx.fillStyle = "rgba(200,0,255,0.15)";
                    ctx.fill()
                },
            });
            Matter.Body.rotate(who, angle + Math.PI / 2);
            return who
        } else {
            who = map[map.length] = Matter.Bodies.fromVertices(x + 50, y + 35, Vertices.fromPath("120 40 -120 40 -50 -40 50 -40"), {
                collisionFilter: {
                    category: cat.body,
                    mask: cat.player | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet //cat.player | cat.map | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet
                },
                boostBounds: {
                    min: {
                        x: x,
                        y: y - 20
                    },
                    max: {
                        x: x + 100,
                        y: y
                    }
                },
                query() {
                    // check for collisions
                    query = (who) => {
                        const list = Matter.Query.region(who, this.boostBounds)
                        if (list.length > 0 && !list[0].isDarkMatter) {
                            Matter.Body.setVelocity(list[0], {
                                x: list[0].velocity.x + (Math.random() - 0.5) * 2.5, //add a bit of horizontal drift to reduce endless bounces
                                y: -1.21 * Math.sqrt(Math.abs(launchHeight)) //give a upwards velocity
                            });
                        }
                    }
                    query(body)
                    query(mob)
                    query(bullet)
                    query(powerUp)
                    //player collision
                    if (Matter.Query.region([player], this.boostBounds).length > 0 && !input.down) {
                        m.buttonCD_jump = 0; // reset short jump counter to prevent short jumps on boosts
                        m.hardLandCD = 0 // disable hard landing
                        if (player.velocity.y > 26) {
                            Matter.Body.setVelocity(player, {
                                x: player.velocity.x,
                                y: -15 //gentle bounce if coming down super fast
                            });
                        } else {
                            Matter.Body.setVelocity(player, {
                                x: player.velocity.x + (Math.random() - 0.5) * 2.5,
                                y: -1.21 * Math.sqrt(Math.abs(launchHeight)) //give an upwards velocity that will put the player that the height desired
                            });
                        }
                    }

                    //draw
                    ctx.fillStyle = "rgba(200,0,255,0.15)";
                    ctx.fillRect(this.boostBounds.min.x, this.boostBounds.min.y - 10, 100, 30);
                    ctx.fillStyle = "rgba(200,0,255,0.05)";
                    ctx.fillRect(this.boostBounds.min.x, this.boostBounds.min.y - 50, 100, 70);
                },
            });
            return who
        }
    },
    elevator(x, y, width, height, maxHeight, force = 0.003, friction = { up: 0.01, down: 0.2 }, isAtTop = false, isSmoothStop = false) { //isSmoothStop slows down to stop at the top, instead of a hard stop that flings the player up
        x += width / 2
        y += height / 2
        maxHeight += height / 2
        const yTravel = maxHeight - y
        force += simulation.g
        const who = body[body.length] = Bodies.rectangle(x, isAtTop ? maxHeight : y, width, height, {
            collisionFilter: {
                category: cat.body, //cat.map,
                mask: cat.player | cat.body | cat.bullet | cat.mob | cat.mobBullet //| cat.powerUp
            },
            inertia: Infinity, //prevents rotation
            isNotHoldable: true,
            friction: 1,
            frictionStatic: 1,
            restitution: 0,
            frictionAir: 0.001,
            holdX: x,
            travel(isAutoRestart) { //rise to the top, then fall back down, and rise again if isAutoRestart
                if (this.isUp) { //moving up still with high air friction
                    const left = this.position.y - maxHeight //how far it still has to rise
                    //smooth stop: the fastest it can go and still stop at the top, slowing down at most 60% as hard as gravity pulls, so the player stays on
                    const brake = isSmoothStop ? Math.min(left, Math.sqrt(2 * 0.6 * simulation.g * simulation.delta * simulation.delta * Math.max(0, left))) : Infinity
                    if (-this.velocity.y >= brake) {
                        this.force.y -= simulation.g * this.mass //undo gravity, it follows the brake speed
                        Matter.Body.setVelocity(this, { x: 0, y: -brake });
                    } else {
                        this.force.y -= force * this.mass //hard force propels up, even with high friction
                    }
                    if (this.position.y < maxHeight || (isSmoothStop && left < 1)) { //switch to down mode
                        this.isUp = false
                        this.frictionAir = friction.down
                        //adds a hard jerk at the top of vertical motion because it's fun, unless isSmoothStop, then it's already stopped
                        Matter.Body.setPosition(this, { x: this.holdX, y: maxHeight });
                        Matter.Body.setVelocity(this, { x: 0, y: 0 });
                    }
                } else if (this.position.y + 10 * this.velocity.y > y) { //free falling down, with only air friction
                    //slow down early to avoid a jerky stop that can pass through blocks
                    Matter.Body.setVelocity(this, { x: 0, y: this.velocity.y * 0.7 });
                    if (isAutoRestart && this.position.y + this.velocity.y > y) { //switch to up mode
                        this.isUp = true
                        this.frictionAir = friction.up
                    }
                }
                Matter.Body.setVelocity(this, { x: 0, y: this.velocity.y });
            },
            move(isOn = true) { //goes up and down on its own, while off it finishes its trip and waits at the bottom
                if (!m.isTimeDilated) this.travel(isOn)
                //edge limits
                if (this.position.y < maxHeight) {
                    Matter.Body.setPosition(this, { x: this.holdX, y: maxHeight });
                } else if (this.position.y > y) {
                    Matter.Body.setPosition(this, { x: this.holdX, y: y });
                    if (!isOn) this.force.y -= this.mass * simulation.g; //waiting at the bottom, undoing force of gravity like moveOnTouch
                }
                // hold horizontal position
                Matter.Body.setPosition(this, { x: this.holdX, y: this.position.y });
            },
            moveOnTouch(isOn = true) { //waits at the bottom until the player touches it, while off touching it doesn't start it
                if (!m.isTimeDilated) this.travel(false)
                //draw line to show how far to will extend
                ctx.beginPath();
                ctx.moveTo(x, y + height / 2);
                ctx.lineTo(x, maxHeight - height / 2);
                ctx.strokeStyle = `rgba(0,0,0,0.2)`
                ctx.lineWidth = "2"
                ctx.stroke();

                //draw body
                ctx.beginPath();
                ctx.moveTo(this.vertices[0].x, this.vertices[0].y);
                for (let j = 1; j < this.vertices.length; j++) {
                    ctx.lineTo(this.vertices[j].x, this.vertices[j].y);
                }
                ctx.lineTo(this.vertices[0].x, this.vertices[0].y);
                ctx.lineWidth = "2"
                ctx.strokeStyle = `#333`
                ctx.fillStyle = `rgba(200,200,200,1)`
                //edge limits
                if (this.position.y < maxHeight) {
                    Matter.Body.setPosition(this, { x: this.holdX, y: maxHeight });
                } else if (this.position.y > y) {
                    ctx.fillStyle = `rgba(255,255,255,${0.5 + 0.15 * Math.random()})`
                    Matter.Body.setPosition(this, { x: this.holdX, y: y });
                    //undoing force of gravity
                    this.force.y -= this.mass * simulation.g;
                    if (isOn && Matter.Query.collides(this, [player]).length) {
                        this.isUp = true
                        this.frictionAir = friction.up
                    }
                }
                ctx.fill();
                ctx.stroke();
                // hold horizontal position
                Matter.Body.setPosition(this, { x: this.holdX, y: this.position.y });
            },
            constraint: null,
            addConstraint() {
                this.constraint = Constraint.create({
                    pointA: {
                        x: this.position.x,
                        y: this.position.y
                    },
                    bodyB: this,
                    stiffness: 0.01,
                    damping: 0.3
                });
                Composite.add(engine.world, this.constraint);
            },
            removeConstraint() {
                Composite.remove(engine.world, this.constraint, true)
            },
            drawTrack() {
                ctx.fillStyle = "#ccc"
                ctx.fillRect(this.holdX, y, 5, yTravel)
            }
        });
        Matter.Body.setDensity(who, 0.01) //10x density for added stability
        Composite.add(engine.world, who); //add to world
        who.classType = "map" //still collides like a block, but counts as part of the level like a door, so it doesn't do block damage when it rams mobs
        return who
    },
    toggle(x, y, isOn = false, isLockOn = false) {
        spawn.mapVertex(x + 65, y + 2, "70 10 -70 10 -40 -10 40 -10"); //toggle platform
        map[map.length - 1].restitution = 0;
        map[map.length - 1].friction = 1; //
        map[map.length - 1].frictionStatic = 1;
        const width = 120
        const height = 15
        body[body.length] = Bodies.rectangle(x + width / 2, y + height / 2, width, height, { friction: 0.05, frictionAir: 0.01 });
        let flip = body[body.length - 1];
        flip.collisionFilter.category = cat.body
        flip.collisionFilter.mask = cat.player | cat.body
        flip.isNotHoldable = true
        flip.restitution = 0
        Matter.Body.setDensity(flip, 0.003)
        if (isOn) {
            Matter.Body.setAngle(flip, (0.25 - 0.5) * Math.PI)
        } else {
            Matter.Body.setAngle(flip, (-0.25 - 0.5) * Math.PI)
        }
        cons[cons.length] = Constraint.create({
            pointA: {
                x: x + 65,
                y: y - 5
            },
            bodyB: flip,
            stiffness: 1,
            length: 0
        });
        Composite.add(engine.world, [cons[cons.length - 1]]);
        Composite.add(engine.world, flip); //add to world
        flip.classType = "body"
        return {
            flip: flip,
            isOn: isOn,
            query() {
                const limit = {
                    right: (-0.25 - 0.5) * Math.PI,
                    left: (0.25 - 0.5) * Math.PI
                }
                if (flip.angle < limit.right) {
                    Matter.Body.setAngle(flip, limit.right)
                    Matter.Body.setAngularVelocity(flip, 0);
                    if (!isLockOn) this.isOn = false
                } else if (flip.angle > limit.left) {
                    Matter.Body.setAngle(flip, limit.left)
                    Matter.Body.setAngularVelocity(flip, 0);
                    this.isOn = true
                }
                if (this.isOn) {
                    ctx.beginPath();
                    ctx.moveTo(flip.vertices[0].x, flip.vertices[0].y);
                    for (let j = 1; j < flip.vertices.length; j++) {
                        ctx.lineTo(flip.vertices[j].x, flip.vertices[j].y);
                    }
                    ctx.lineTo(flip.vertices[0].x, flip.vertices[0].y);
                    ctx.fillStyle = "#3df"
                    ctx.fill();
                    ctx.lineWidth = 1;
                    ctx.strokeStyle = color.blockS;
                    ctx.stroke();
                }
            },
        }
    },
    keyColors: ["#FEF8A4", "#d688a8", "#3fb0a1"],
    // keyColors: ["#FEF8A4", "#ba7491", "#76a49e"],
    key(x, y, color = "#FEF8A4") {//color must be hex 6 long to work with opacity trick on glow
        //turquoise "#4f9989"      wine "#b64373"     banana "#FEF8A4"
        const keyVertices = Vertices.fromPath("37.5 0  25 21.65  -25 21.65  -37.5 0  -25 -21.65  25 -21.65")
        const key = body[body.length] = Bodies.fromVertices(x, y, keyVertices, {
            collisionFilter: {
                category: cat.body,
                mask: cat.player | cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet
            },
            friction: 0.05,
            frictionAir: 0.001,
            isKey: true,
            isImmutable: true,
            color: color,
            draw() {
                const vertices = this.vertices
                ctx.beginPath()
                ctx.moveTo(vertices[0].x, vertices[0].y)
                for (let i = 1; i < vertices.length; i++) {
                    ctx.lineTo(vertices[i].x, vertices[i].y)
                }
                ctx.closePath()
                ctx.fillStyle = this.color
                ctx.fill()
                const glowAlpha = Math.floor(0x10 + 0x08 * Math.random()).toString(16).padStart(2, "0")
                ctx.strokeStyle = this.color + glowAlpha
                ctx.lineWidth = 10
                ctx.stroke()
                ctx.lineWidth = 25
                ctx.stroke()
                ctx.lineWidth = 60
                ctx.stroke()
                // ctx.lineWidth = 130
                // ctx.stroke()
            },
            drawTop() {
                //random vertices
                const vertices = this.vertices
                const unitVectorLength = 3
                let unit = Vector.rotate({ x: unitVectorLength, y: 0 }, 2 * Math.PI * Math.random())
                ctx.beginPath()
                ctx.moveTo(vertices[0].x + unit.x, vertices[0].y + unit.y)
                for (let i = 1; i < vertices.length; i++) {
                    unit = Vector.rotate({ x: unitVectorLength, y: 0 }, 2 * Math.PI * Math.random())
                    ctx.lineTo(vertices[i].x + unit.x, vertices[i].y + unit.y)
                }
                ctx.closePath()
                // ctx.strokeStyle = this.color + "aa"
                // ctx.lineWidth = 3
                // ctx.stroke()
                ctx.fillStyle = this.color + "99"
                ctx.fill()
            }
        });
        Composite.add(engine.world, key);
        key.classType = "body"
        return key
    },
    keyButton(x, y, color = "#FEF8A4") {
        //turquoise "#4f9989"      wine "#b64373"     banana "#FEF8A4"
        const width = 80
        const setButtonMapProperties = () => {
            map[map.length - 1].restitution = 0;
            map[map.length - 1].friction = 1;
            map[map.length - 1].frictionStatic = 1;
        }
        spawn.mapVertex(x + width / 2, y + 6, "70 14 -70 14 -70 -14 70 -14"); //top at y - 8 where the key sits, bottom at y + 20, level with the cradle walls' bottoms
        setButtonMapProperties();

        const cradleCenterX = x + width / 2 + 2;
        const cradleHalfGap = 30;
        const cradleSideHalfWidth = 20;
        const cradleY = y - 1;
        spawn.mapVertex(cradleCenterX - cradleHalfGap - cradleSideHalfWidth, cradleY, "-45 10 -45 -10 -25 -40 1 -40 30 10");
        setButtonMapProperties();
        spawn.mapVertex(cradleCenterX + cradleHalfGap + cradleSideHalfWidth, cradleY, "45 10 45 -10 25 -40 -1 -40 -30 10");
        setButtonMapProperties();

        const buttonLeftX = x + 2;
        const buttonCenterX = buttonLeftX + width / 2;
        const sensorHalfWidth = 30;
        return {
            isUp: true,
            color: color,
            min: {
                x: buttonCenterX - sensorHalfWidth,
                y: y - 11
            },
            max: {
                x: buttonCenterX + sensorHalfWidth,
                y: y - 10
            },
            width: width,
            query() {
                const list = Matter.Query.region(body, this)
                let key = null
                for (let i = 0; i < list.length; i++) {
                    if (list[i].isKey) {
                        if (list[i].color === this.color) {
                            if (key === null) key = list[i]
                        } else {
                            Matter.Body.setVelocity(list[i], {
                                x: (Math.random() - 0.5) * 15,
                                y: -8 - 10 * Math.random()
                            })
                        }
                    }
                }
                if (key === null || key === m.holdingTarget) {
                    this.isUp = true;
                } else {
                    if (this.isUp === true) {
                        //snap into place
                        if (key.bounds.max.x - key.bounds.min.x < 150 && key.bounds.max.y - key.bounds.min.y < 150) {
                            Matter.Body.setPosition(key, {
                                x: buttonCenterX,
                                y: key.position.y
                            })
                            Matter.Body.setAngle(key, 0);
                            Matter.Body.setAngularVelocity(key, 0);
                        }
                        Matter.Body.setVelocity(key, { x: 0, y: 0 });
                    }
                    this.isUp = false;
                }
            },
            queryPlayer() {
                if (Matter.Query.region([player], this).length === 0) {
                    this.isUp = true;
                } else {
                    this.isUp = false;
                }
            },
            draw() {
                // ctx.fillStyle = this.color
                // if (this.isUp) {
                //     ctx.fillRect(buttonLeftX, this.min.y - 10, this.width, 20)
                // } else {
                //     // ctx.fillRect(buttonLeftX, this.min.y - 3, this.width, 25)
                // }
            },
            buttonStatus() {
                const flickerAlpha = Math.floor(0x20 + 0x30 * Math.random()).toString(16).padStart(2, "0")
                const flickerColor = this.color + flickerAlpha
                ctx.fillStyle = this.color + "bb"
                if (this.isUp) ctx.fillRect(buttonLeftX, this.min.y - 15, this.width, 25)

                ctx.save();
                ctx.beginPath();
                ctx.arc(buttonCenterX, this.min.y - 30, 64, 0, 2 * Math.PI);
                if (this.isUp) {
                    // ctx.strokeStyle = flickerColor;
                    // ctx.lineWidth = 1;
                    // ctx.stroke();
                } else {
                    ctx.fillStyle = flickerColor;
                    ctx.fill();
                }
                ctx.restore();
            }
        }
    },
    button(x, y, width = 126, isSpawnBase = true, isInvertedVertical = false, color = "hsl(0, 100%, 70%)") {
        if (isSpawnBase) { //its wide side goes 2 into the floor (or ceiling) under it, so no thin line shows between them, moved so its narrow side stays put, Matter centers a shape on its center of mass
            if (isInvertedVertical) {
                const bottom = Matter.Bodies.fromVertices(x + 65, y - 3, Vertices.fromPath("100 -10 -100 -10 -70 10 70 10")).bounds.max.y
                spawn.mapVertex(x + 65, y - 3, "103 -12 -103 -12 -70 10 70 10");
                Matter.Body.translate(map[map.length - 1], { x: 0, y: bottom - map[map.length - 1].bounds.max.y })
            } else {
                const top = Matter.Bodies.fromVertices(x + 65, y + 2, Vertices.fromPath("100 10 -100 10 -70 -10 70 -10")).bounds.min.y
                spawn.mapVertex(x + 65, y + 2, "103 12 -103 12 -70 -10 70 -10");
                Matter.Body.translate(map[map.length - 1], { x: 0, y: top - map[map.length - 1].bounds.min.y })
            }
            map[map.length - 1].restitution = 0;
            map[map.length - 1].friction = 1;
            map[map.length - 1].frictionStatic = 1;
        }
        const top = isInvertedVertical ? y - 1 : y - 11 //sensor strip on top of the base, or under it when upside down
        const drawOffset = isInvertedVertical ? { up: 0, down: -12 } : { up: -10, down: -3 }
        return {
            isUp: false,
            min: { x: x + 2, y: top },
            max: { x: x + width, y: top + 1 },
            width: width,
            height: 20,
            snapBlock(list) { //center a block that just pressed the button and stop it
                if (list[0].bounds.max.x - list[0].bounds.min.x < 150 && list[0].bounds.max.y - list[0].bounds.min.y < 150) { //not too big of a block
                    Matter.Body.setPosition(list[0], { x: this.min.x + width / 2, y: list[0].position.y }) //teleport block to the center of the button
                }
                Matter.Body.setVelocity(list[0], { x: 0, y: 0 });
            },
            query() { //pressed by blocks or the player
                const list = Matter.Query.region(body, this)
                if (list.length === 0 && Matter.Query.region([player], this).length === 0) {
                    this.isUp = true;
                } else {
                    if (this.isUp === true && list.length > 0) this.snapBlock(list)
                    this.isUp = false;
                }
            },
            queryRemove() { //pressed by blocks or the player, and deletes the block that pressed it
                const list = Matter.Query.region(body, this)
                if (list.length === 0 && Matter.Query.region([player], this).length === 0) {
                    this.isUp = true;
                } else {
                    if (this.isUp === true && list.length > 0 && !list[0].isImmutable) {
                        Matter.Composite.remove(engine.world, list[0]);
                        const index = body.indexOf(list[0])
                        if (index > -1) body.splice(index, 1);
                    }
                    this.isUp = false;
                }
            },
            queryPlayer() {
                this.isUp = Matter.Query.region([player], this).length === 0
            },
            draw() {
                ctx.fillStyle = color
                if (this.isUp) {
                    ctx.fillRect(this.min.x, this.min.y + drawOffset.up, this.width, 20)
                } else {
                    ctx.fillRect(this.min.x, this.min.y + drawOffset.down, this.width, 25)
                }
            }
        }
    },
    scale(x, y, width = 189, mass = 6) { //a trigger shaped like a taller, wider level.button, an amber pad that's on while at least mass sits on it, stacks count, the player is 5 and a 50 × 50 block is 2.5, the gauge on its base fills as weight goes on, run query() and draw() in level.custom, it draws its gauge over the map itself with an ephemera
        const half = width / 2
        const lift = 10 //how much taller its base is than a button's, its bottom is in the same place
        const h = 10 + lift / 2 //half its base's height
        const run = 3 * h //the slope's width, as steep as a button's
        const outline = (extra = 0) => `${half + 7 + run * (1 + extra / (2 * h))} ${h + extra} ${-half - 7 - run * (1 + extra / (2 * h))} ${h + extra} ${-half - 7} ${-h} ${half + 7} ${-h}` //the sloped base, like a button's, extra goes on its bottom, the slopes keep going
        const topY = Matter.Bodies.fromVertices(x + half + 2, y + 2 - lift / 2, Vertices.fromPath(outline())).bounds.min.y //where its top is without the extra, Matter centers a shape on its center of mass
        spawn.mapVertex(x + half + 2, y + 2 - lift / 2, outline(2)) //2 into the floor under it, so no thin line shows between them
        const base = map[map.length - 1]
        Matter.Body.translate(base, { x: 0, y: topY - base.bounds.min.y }) //its top stays put
        base.restitution = 0;
        base.friction = 1;
        base.frictionStatic = 1;
        const top = { min: { x: x + 2, y: y - 11 - lift }, max: { x: x + width, y: y - 10 - lift } } //on top of the base, like a button's sensor strip
        const scale = {
            isOn: false,
            load: 0, //the mass on it
            query() {
                const on = new Set(Matter.Query.region(body, top).filter(who => !who.isStatic))
                if (Matter.Bounds.overlaps(player.bounds, top) && Matter.Query.region([player], top).length) on.add(player)
                for (const who of Matter.Query.region(mob, top)) if (who.alive) on.add(who)
                if (on.size) { //what rests on those, a few layers up a stack
                    const pairs = engine.pairs.list
                    for (let pass = 0; pass < 4; pass++) {
                        const added = on.size
                        for (let i = 0; i < pairs.length; i++) {
                            const pair = pairs[i]
                            if (!pair.isActive || pair.isSensor) continue
                            const a = pair.bodyA.parent, b = pair.bodyB.parent
                            if (on.has(a) && !on.has(b) && !b.isStatic && b.position.y < a.position.y) on.add(b)
                            else if (on.has(b) && !on.has(a) && !a.isStatic && a.position.y < b.position.y) on.add(a)
                        }
                        if (on.size === added) break
                    }
                }
                let load = 0
                for (const who of on) if (who === player || body.includes(who) || mob.includes(who)) load += who.mass
                this.load = load
                this.isOn = load >= mass
            },
            color() { return this.isOn ? "hsl(130, 60%, 55%)" : "hsl(40, 100%, 62%)" },
            draw() { //the pad, amber and up like a button, green and pressed down while on
                ctx.fillStyle = this.color()
                ctx.fillRect(x + 2, (this.isOn ? y - 14 : y - 21) - lift, width, this.isOn ? 25 : 20)
            },
            drawGauge() { //on the base's face, over the map, it fills as weight goes on, the tick at its end is enough
                const mid = y + 2 - lift / 2 //the middle of the base's face
                ctx.fillStyle = "rgba(255,255,255,0.14)"
                ctx.fillRect(x + 8, mid - 3, width - 12, 6)
                ctx.fillStyle = this.color()
                ctx.fillRect(x + 8, mid - 3, (width - 12) * Math.min(1, this.load / mass), 6)
                ctx.fillStyle = "rgba(255,255,255,0.6)"
                ctx.fillRect(x + width - 6, mid - 5, 2, 10)
            },
            gauge: { //an ephemera, they're drawn after the map, it goes away with its base when the level changes
                name: "scale gauge",
                do() {
                    if (!map.includes(base)) return simulation.removeEphemera(this)
                    scale.drawGauge()
                },
            },
            remove() { simulation.removeEphemera(scale.gauge) }, //for the editor
        }
        simulation.ephemera.push(scale.gauge)
        return scale
    },
    cleared(x, y, width, height, who = "box", staysOn = true) { //a trigger that's on once no mobs are left, who is "box" for mobs in the box, "level" for every mob, or "bosses", run query() in level.custom
        const box = { min: { x: x, y: y }, max: { x: x + width, y: y + height } }
        const counts = target => target.alive && !target.shield && !target.isMobBullet && target.collisionFilter.category !== cat.mobBullet && !target.isZombie && target.collisionFilter.mask !== 0 && (who !== "bosses" || target.isBoss) //not shields, bullets, your zombies, or mobs that can't touch anything, like dark matter, WIMPs, and hallucinations
        return {
            isOn: false,
            query() {
                if (staysOn && this.isOn) return
                const list = who === "box" ? Matter.Query.region(mob, box) : mob
                this.isOn = !list.some(counts)
            },
        }
    },
    delay(cycles) { //a link that answers late, state(isOn) is what isOn was cycles ago, so a laser linked to a button turns on and off a second after it with 60, call it every cycle
        return {
            changes: [], //[cycle, isOn] each time the link changed, the oldest one still in effect first
            last: null,
            initial: null, //how it starts, before the link has a past that old
            state(isOn) {
                isOn = !!isOn
                const now = simulation.cycle
                if (this.initial === null) this.initial = isOn
                if (isOn !== this.last) {
                    this.changes.push([now, isOn])
                    this.last = isOn
                }
                while (this.changes.length > 1 && this.changes[1][0] <= now - cycles) this.changes.shift()
                return this.changes[0][0] <= now - cycles ? this.changes[0][1] : this.initial
            },
        }
    },
    latch(isOn = true) { //toggles between on and off each time its link turns on, call state(isOn) every cycle
        return {
            isOn: !!isOn,
            wasOn: null,
            state(input) {
                input = !!input
                if (this.wasOn === false && input) this.isOn = !this.isOn
                this.wasOn = input
                return this.isOn
            },
        }
    },
    vanish(x, y, width, height, isVertical = false) { //platform that shrinks away after the player touches it, then comes back
        const block = body[body.length] = Bodies.rectangle(x + width / 2, y + height / 2, width, height, {
            collisionFilter: {
                category: cat.map,
                mask: cat.player | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet
            },
            isNotHoldable: true,
            isNonStick: true, //this keep sporangium from sticking
            isTouched: false,
            fadeTime: 10 + Math.ceil(0.25 * width),
            fadeCount: 0,
            isThere: true,
            returnTime: 120,
            returnCount: 0,
            setSize(size) { //shrink around the center, setVertices keeps the body's position
                const w = isVertical ? width : width * size
                const h = isVertical ? height * size : height
                Matter.Body.setVertices(this, [{ x: -w / 2, y: -h / 2 }, { x: w / 2, y: -h / 2 }, { x: w / 2, y: h / 2 }, { x: -w / 2, y: h / 2 }])
            },
            query() {
                if (this.isThere) {
                    if (this.isTouched) {
                        if (!m.isTimeDilated) {
                            this.fadeCount--
                            this.setSize(Math.max(this.fadeCount / this.fadeTime, 0.03))
                        }
                        if (this.fadeCount < 1) { //take it out of the world and the body array until it returns, so it can't block lasers, vision, or get drawn while gone
                            this.isThere = false
                            this.isTouched = false
                            this.returnCount = this.returnTime
                            this.setSize(1)
                            Matter.Composite.remove(engine.world, this);
                            const index = body.indexOf(this)
                            if (index > -1) body.splice(index, 1);
                        }
                    } else if (Matter.Query.collides(this, [player]).length) {
                        this.isTouched = true
                        this.fadeCount = this.fadeTime;
                    }
                } else if (!m.isTimeDilated) {
                    this.returnCount--
                    if (this.returnCount < 1) {
                        if (Matter.Query.collides(this, [player]).length) {
                            this.returnCount = 15 //wait for the player to move out of the way
                        } else {
                            //delete any overlapping blocks, but not level parts like doors or other vanishes
                            const blocks = Matter.Query.collides(this, body)
                            for (let i = 0; i < blocks.length; i++) {
                                const who = (blocks[i].bodyA === this ? blocks[i].bodyB : blocks[i].bodyA).parent //the other body, it can be either side of the pair
                                if (who !== m.holdingTarget && !who.isNotHoldable && !who.isImmutable) {
                                    Matter.Composite.remove(engine.world, who);
                                    const index = body.indexOf(who)
                                    if (index > -1) body.splice(index, 1);
                                }
                            }
                            this.isThere = true
                            Composite.add(engine.world, this);
                            body.push(this)
                        }
                    }
                }
                ctx.beginPath();
                const v = this.vertices;
                ctx.moveTo(v[0].x, v[0].y);
                for (let i = 1; i < v.length; ++i) ctx.lineTo(v[i].x, v[i].y);
                ctx.closePath();
                if (this.isThere) {
                    ctx.fillStyle = "#586370"
                    ctx.fill();
                } else { //outline fades in while it's gone
                    ctx.strokeStyle = `rgba(88, 99, 112,${1 - Math.sqrt(this.returnCount / this.returnTime)})`
                    ctx.lineWidth = 1
                    ctx.stroke();
                }
            },
        });
        Matter.Body.setStatic(block, true); //make static
        Composite.add(engine.world, block); //add to world
        return block
    },
    door(x, y, width, height, distance, speed = 1) {
        x = x + width / 2
        y = y + height / 2
        const doorBlock = body[body.length] = Bodies.rectangle(x, y, width, height, {
            collisionFilter: {
                category: cat.body,//cat.map,
                mask: cat.player | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet //cat.player | cat.map | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet
            },
            inertia: Infinity, //prevents rotation
            isNotHoldable: true,
            friction: 1,
            frictionStatic: 1,
            restitution: 0,
            isClosing: false,
            openClose() {
                if (!m.isTimeDilated) {
                    if (this.isClosing) {
                        if (this.position.y < y) { //try to close
                            if ( //if clear of stuff
                                Matter.Query.collides(this, [player]).length === 0 &&
                                Matter.Query.collides(this, body).length < 2 && //the door is in body, so it always collides with itself
                                Matter.Query.collides(this, mob).length === 0
                            ) {
                                Matter.Body.setPosition(this, { x: this.position.x, y: Math.min(y, this.position.y + speed) })
                            }
                        }
                    } else if (this.position.y > y - distance) { //try to open
                        Matter.Body.setPosition(this, { x: this.position.x, y: Math.max(y - distance, this.position.y - speed) })
                    }
                }
            },
            isClosed() {
                return this.position.y > y - 1
            },
            draw() {
                ctx.fillStyle = "#666"
                ctx.beginPath();
                const v = this.vertices;
                ctx.moveTo(v[0].x, v[0].y);
                for (let i = 1; i < v.length; ++i) ctx.lineTo(v[i].x, v[i].y);
                ctx.lineTo(v[0].x, v[0].y);
                ctx.fill();
            }
        });
        Matter.Body.setStatic(doorBlock, true); //make static
        Composite.add(engine.world, doorBlock); //add to world
        doorBlock.classType = "body"
        return doorBlock
    },
    doorMap(x, y, width, height, distance, speed = 20, addToWorld = true) { //for doors that use line of sight
        x = x + width / 2
        y = y + height / 2
        const door = map[map.length] = Bodies.rectangle(x, y, width, height, {
            collisionFilter: {
                category: cat.map,
                mask: cat.player | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet,
            },
            inertia: Infinity, //prevents rotation
            isNotHoldable: true,
            friction: 1,
            frictionStatic: 1,
            restitution: 0,
            isClosing: false,
            openClose(isSetPaths = false) {
                if (!m.isTimeDilated) {
                    if (this.isClosing) {
                        if (this.position.y < y) { //try to close
                            if ( //if clear of stuff
                                Matter.Query.collides(this, [player]).length === 0 &&
                                Matter.Query.collides(this, body).length === 0 &&
                                Matter.Query.collides(this, mob).length === 0
                            ) {
                                this.moveTo(Math.min(y, this.position.y + speed))
                                if (isSetPaths) simulation.draw.requestMapPathRebuild()
                            }
                        }
                    } else if (this.position.y > y - distance) { //try to open
                        this.moveTo(Math.max(y - distance, this.position.y - speed))
                        if (isSetPaths) simulation.draw.requestMapPathRebuild()
                    }
                }
            },
            moveTo(newY) { //mines stuck to the door ride along with it
                const dy = newY - this.position.y
                for (let i = 0; i < body.length; i++) {
                    const who = body[i]
                    if (who.attachedMap === this && who.isStatic) {
                        Matter.Body.setPosition(who, { x: who.position.x, y: who.position.y + dy })
                    }
                }
                Matter.Body.setPosition(this, { x: this.position.x, y: newY })
            },
            isClosed() {
                return this.position.y > y - 1
            },
            draw() {
                ctx.fillStyle = "#666"
                ctx.beginPath();
                const v = this.vertices;
                ctx.moveTo(v[0].x, v[0].y);
                for (let i = 1; i < v.length; ++i) ctx.lineTo(v[i].x, v[i].y);
                ctx.lineTo(v[0].x, v[0].y);
                ctx.fill();
            }
        });

        Matter.Body.setStatic(door, true); //make static
        if (addToWorld) Composite.add(engine.world, door); //add to world
        door.classType = "map"
        return door
    },
    portalExit: { //how things leave a portal, see level.portal()
        //straight out at the speed you went in (6 to 50), speed along the portal is lost
        straight: { measure: "total", scale: 1, min: 6, max: 50, boost: 0, keepSlide: false, spread: 0 },
        //straight out at 21 to 61, faster when you are falling fast as you go in, speed along the portal is lost
        //blocks come out rotated a bit randomly so they don't get stuck endlessly in vertical portals
        launch: { measure: "fall", scale: 0.8, min: 10, max: 50, boost: 11, keepSlide: false, spread: 0.5 },
    },
    portalExitSettings(unit, exit, depth = 0) { //fills in the exit settings left out, see level.portal()
        const up = Math.max(0, -unit.y) //1 for a portal facing straight up
        return Object.assign({
            measure: "into",
            scale: 1 - 0.2 * up, //lose some speed on the way up, so portal loops don't gain energy
            min: 6 + 4 * up,
            max: 50,
            boost: 11 * up, //extra lift to fight gravity
            keepSlide: true,
            spread: 0,
            depth: depth,
        }, exit)
    },
    portalExitVelocity(v, from, to) { //velocity v going into portal end from, comes out of portal end to, ends need a unit and exit settings
        const exit = to.exit
        const measured = exit.measure === "total" ? Vector.magnitude(v) : exit.measure === "fall" ? v.y : -Vector.dot(v, from.unit)
        let velocity = Vector.mult(to.unit, Math.max(exit.min, Math.min(exit.max, exit.scale * measured)) + exit.boost)
        if (exit.keepSlide) { //flip the slide direction if needed so falling into a sideways portal still falls out of a sideways portal
            const slideFrom = Vector.perp(from.unit)
            const slideTo = Vector.perp(to.unit)
            const slide = Vector.dot(v, slideFrom) * (Vector.dot(slideFrom, slideTo) < 0 ? -1 : 1)
            velocity = Vector.add(velocity, Vector.mult(slideTo, slide))
        }
        return velocity
    },
    portalBringDarkMatter() { //dark matter jumps to the player after they go through a portal, unless MACHO wants it away from them
        if (tech.isNotDarkMatter) return
        for (let i = 0; i < mob.length; i++) {
            if (mob[i].isDarkMatter) {
                Matter.Body.setPosition(mob[i], player.position)
                Matter.Body.setVelocity(mob[i], { x: 0, y: 0 })
            }
        }
    },
    portalExtent(who, axis) { //how far the solid parts of who reach along axis from its position, bounds can't be used because they stretch with velocity
        let min = Infinity
        let max = -Infinity
        for (let i = who.parts.length > 1 ? 1 : 0; i < who.parts.length; i++) {
            if (who.parts[i].isSensor && who.parts.length > 1) continue //like the player's jump sensor, which sinks into slopes
            const vertices = who.parts[i].vertices
            for (let j = 0; j < vertices.length; j++) {
                const d = (vertices[j].x - who.position.x) * axis.x + (vertices[j].y - who.position.y) * axis.y
                if (d < min) min = d
                if (d > max) max = d
            }
        }
        return { min, max }
    },
    //exitA and exitB set how the player and blocks leave portal A and portal B, they are plain objects with any of:
    //  measure: which incoming speed sets the exit speed, "into" the portal, "total" speed, or "fall" (downward speed)
    //  scale, min, max, boost: exit speed = clamp(scale * measured speed, min, max) + boost, fired straight out of the portal
    //  keepSlide: also keep the speed along the portal face
    //  spread: random angle added to the exit direction of blocks
    //  depth: how far behind the portal face things come out, defaults to the middle of the hole behind portals that face left, right, up or down
    //leave them out for real momentum, what goes in comes out, with some extra lift for portals that face up
    //level.portalExit has the settings the original portals used
    portal(centerA, angleA, centerB, angleB, exitA, exitB) {
        const width = 50
        const height = 150
        const mapWidth = 200
        const unitA = Matter.Vector.rotate({ x: 1, y: 0 }, angleA)
        const unitB = Matter.Vector.rotate({ x: 1, y: 0 }, angleB)
        const makeExit = (unit, exit) => {
            const isStraight = Math.abs(unit.x) < 1e-6 || Math.abs(unit.y) < 1e-6 //facing left, right, up or down
            return level.portalExitSettings(unit, exit, isStraight ? 0.5 * mapWidth : 0)
        }
        const isTouching = (portal, who) => Matter.Bounds.overlaps(portal.bounds, who.bounds) && Matter.Query.collides(portal, [who]).length > 0
        const exitVelocity = (who, from, to) => level.portalExitVelocity(who.velocity, from, to)
        const halfSize = (who, axis) => {
            const extent = level.portalExtent(who, axis)
            return 0.5 * (extent.max - extent.min)
        }
        const exitPosition = (who, to) => {
            if (halfSize(who, Vector.perp(to.unit)) > 0.5 * height + 5) { //too big for the hole behind the portal, so come out clear of the portal face
                return Vector.add(to.portal.position, Vector.mult(to.unit, halfSize(who, to.unit) + 5))
            }
            return Vector.sub(to.portal.position, Vector.mult(to.unit, to.exit.depth))
        }
        const bulletExit = { measure: "into", scale: 1, min: 0, max: Infinity, boost: 0, keepSlide: true } //bullets keep their speed exactly
        const isTouchingSoon = (portal, who) => { //bullets are caught a step early, before map around the portal can stop them and change their speed
            if (!Matter.Bounds.overlaps(portal.bounds, who.bounds)) return false //Matter stretches bounds by velocity, so this also covers where it's going
            if (Matter.Query.collides(portal, [who]).length > 0) return true
            for (let i = 0; i < who.vertices.length; i++) {
                if (Matter.Vertices.contains(portal.vertices, { x: who.vertices[i].x + who.velocity.x, y: who.vertices[i].y + who.velocity.y })) return true
            }
            return false
        }
        const inFrontOf = (to) => Vector.add(to.portal.position, Vector.add(Vector.mult(to.unit, 50 + 150 * Math.random()), Vector.mult(Vector.perp(to.unit), 150 * (Math.random() - 0.5))))
        const draw = function () {
            ctx.beginPath(); //portal
            let v = this.vertices;
            ctx.moveTo(v[0].x, v[0].y);
            for (let i = 1; i < v.length; ++i) ctx.lineTo(v[i].x, v[i].y);
            ctx.fillStyle = this.portal ? simulation.draw.mapColor(this.color) : this.color //the block behind the portal looks like the map
            ctx.fill();
        }
        const query = function (isRemoveBlocks = false) {
            const to = this.portalPair
            if (!isTouching(this, player)) {
                if (player.isInPortal === this) player.isInPortal = null
            } else if (player.isInPortal !== this) { //touching player    //&& !(player.scale > 1)
                if (m.buttonCD_jump === m.cycle) player.force.y = 0 // undo a jump right before entering the portal
                m.buttonCD_jump = 0 //disable short jumps when letting go of jump key
                player.isInPortal = to
                if (m.immuneCycle < m.cycle + 30) m.immuneCycle = m.cycle + 30; //player is immune to damage for 30 cycles, not m.collisionImmuneCycles so Pauli exclusion doesn't trigger
                const velocity = exitVelocity(player, this, to)
                simulation.translatePlayerAndCamera(exitPosition(player, to))
                Matter.Body.setVelocity(player, velocity);
                level.portalBringDarkMatter()
                if (tech.isHealAttract) { //send nearby heals out of the other portal
                    for (let i = 0; i < powerUp.length; i++) {
                        if (powerUp[i].name === "heal" && Vector.magnitudeSquared(Vector.sub(powerUp[i].position, this.portal.position)) < 1000000) {
                            Matter.Body.setPosition(powerUp[i], inFrontOf(to));
                        }
                    }
                }
                if (tech.foreverDroneCount) { //send drones out of the other portal
                    for (let i = 0; i < bullet.length; i++) {
                        if (bullet[i].endCycle === Infinity) Matter.Body.setPosition(bullet[i], inFrontOf(to));
                    }
                }
            }
            for (let i = body.length - 1; i > -1; i--) {
                const who = body[i]
                if (who === m.holdingTarget) continue
                if (!isTouching(this, who)) {
                    if (who.isInPortal === this) who.isInPortal = null
                } else if (who.isInPortal !== this) { //touching this portal, but for the first time
                    if (isRemoveBlocks && !who.isInvulnerable && !who.isImmutable) {
                        Matter.Composite.remove(engine.world, who);
                        body.splice(i, 1);
                        continue
                    }
                    who.isInPortal = to
                    const velocity = exitVelocity(who, this, to)
                    Matter.Body.setPosition(who, exitPosition(who, to));
                    Matter.Body.setVelocity(who, to.exit.spread ? Vector.rotate(velocity, to.exit.spread * (Math.random() - 0.5)) : velocity);
                }
            }
            for (let i = 0; i < bullet.length; i++) { //bullets fly into the hole behind the portal, since the block there doesn't stop them
                const who = bullet[i]
                if (who.botType || who.isInHole || who.drawStringFlip !== undefined) continue //not bots, bullets that already went through a wormhole, or harpoons and hooks tied to the player
                if (!isTouchingSoon(this, who)) {
                    if (who.isInPortal === this) who.isInPortal = null
                } else if (who.isInPortal !== this) {
                    who.isInPortal = to
                    //keep the bullet's speed exactly, and its place along the portal so a spread of shots stays spread out
                    const velocity = level.portalExitVelocity(who.velocity, this, { unit: to.unit, exit: bulletExit })
                    const slideFrom = Vector.perp(this.unit)
                    const slideTo = Vector.perp(to.unit)
                    const offset = Vector.dot(Vector.sub(who.position, this.portal.position), slideFrom) * (Vector.dot(slideFrom, slideTo) < 0 ? -1 : 1)
                    Matter.Body.setAngle(who, who.angle + Math.atan2(velocity.y, velocity.x) - Math.atan2(who.velocity.y, who.velocity.x)) //turn with the velocity, so missiles and nails point the new way
                    //keep the rotated shape inside the opening, moving edge shots inward just enough to fit
                    const slideExtent = level.portalExtent(who, slideTo)
                    const minAcross = -0.5 * height - slideExtent.min + 3
                    const maxAcross = 0.5 * height - slideExtent.max - 3
                    const across = minAcross <= maxAcross ? Math.max(minAcross, Math.min(maxAcross, offset)) : 0.5 * (minAcross + maxAcross)
                    //measure the rotated shape so it comes out clear of the map around the portal face
                    Matter.Body.setPosition(who, Vector.add(Vector.add(to.portal.position, Vector.mult(to.unit, 3 - level.portalExtent(who, to.unit).min)), Vector.mult(slideTo, across)))
                    Matter.Body.setVelocity(who, velocity)
                }
            }
        }

        const portalA = composite[composite.length] = Bodies.rectangle(centerA.x, centerA.y, width, height, {
            isSensor: true,
            collisionFilter: { category: cat.map, mask: 0 },
            angle: angleA,
            color: "hsla(197, 100%, 50%,0.7)",
            draw: draw,
        });
        const portalB = composite[composite.length] = Bodies.rectangle(centerB.x, centerB.y, width, height, {
            isSensor: true,
            collisionFilter: { category: cat.map, mask: 0 },
            angle: angleB,
            color: "hsla(29, 100%, 50%, 0.7)",
            draw: draw
        });
        const mapA = composite[composite.length] = Bodies.rectangle(centerA.x - 0.5 * unitA.x * mapWidth, centerA.y - 0.5 * unitA.y * mapWidth, mapWidth, height + 10, {
            collisionFilter: {
                category: cat.map,
                mask: cat.powerUp | cat.mob | cat.mobBullet //the player, blocks, and bullets go into the hole behind the portal
            },
            unit: unitA,
            exit: makeExit(unitA, exitA),
            angle: angleA,
            color: color.map,
            draw: draw,
            query: query,
        });
        Matter.Body.setStatic(mapA, true); //make static
        Composite.add(engine.world, mapA); //add to world

        const mapB = composite[composite.length] = Bodies.rectangle(centerB.x - 0.5 * unitB.x * mapWidth, centerB.y - 0.5 * unitB.y * mapWidth, mapWidth, height + 10, {
            collisionFilter: {
                category: cat.map,
                mask: cat.powerUp | cat.mob | cat.mobBullet //the player, blocks, and bullets go into the hole behind the portal
            },
            unit: unitB,
            exit: makeExit(unitB, exitB),
            angle: angleB,
            color: color.map,
            draw: draw,
            query: query,
        });
        Matter.Body.setStatic(mapB, true); //make static
        Composite.add(engine.world, mapB); //add to world

        mapA.portal = portalA
        mapB.portal = portalB
        mapA.portalPair = mapB
        mapB.portalPair = mapA
        const pair = [portalA, portalB, mapA, mapB]
        pair.query = (isRemoveBlocks = false) => { //teleport the player, blocks, and bullets, call once per cycle in level.custom
            mapA.query(isRemoveBlocks)
            mapB.query(isRemoveBlocks)
        }
        pair.draw = () => { //call in level.customTopLayer
            portalA.draw()
            portalB.draw()
            mapA.draw()
            mapB.draw()
        }
        return pair
    },
    surfacePortals: [], //surface portals in this level, engine.js runs them during each physics step
    //prototype portal pair that sits flat on the map, so it doesn't need a hole behind it
    //things that land on it are caught in collisionStart before the map pushes back, so they keep their speed
    //exitA and exitB work like level.portal(), place ends with place() or placeAlongRay() and call draw() in level.customTopLayer
    //set isBulletPass to let bullets through, onPlayerExit() to react after the player comes out, and onPowerUpEnter(who, to) to catch power ups, see the portal field
    surfacePortal(exitA, exitB) {
        const fullHalf = 75 //half the width of a portal
        const smallestHalf = 25 //portals can shrink to fit small faces, down to 50 long at any size
        const makeEnd = (color, exitGiven) => ({ color, exitGiven, isPlaced: false })
        const pair = {
            ends: [makeEnd("hsla(197, 100%, 50%,", exitA), makeEnd("hsla(29, 100%, 50%,", exitB)],
            pending: [], //things going through a portal after this physics step, { who, velocity, from }
            isBulletPass: false,
            onPlayerExit: null,
            onPowerUpEnter: null, //if set, power ups that go in are handed to this instead of coming out
            place(index, position, angle, half = fullHalf) {
                const end = this.ends[index]
                end.isPlaced = true
                end.half = half
                end.placedCycle = simulation.cycle //for the opening animation in draw()
                end.position = { x: position.x, y: position.y }
                end.angle = angle
                end.unit = Vector.rotate({ x: 1, y: 0 }, angle) //points out of the portal
                end.tangent = Vector.perp(end.unit) //points along the portal
                end.exit = level.portalExitSettings(end.unit, end.exitGiven)
                const reach = { //a box around the portal for quick checks
                    x: Math.abs(end.tangent.x) * (half + 10) + Math.abs(end.unit.x) * 60,
                    y: Math.abs(end.tangent.y) * (half + 10) + Math.abs(end.unit.y) * 60
                }
                end.bounds = { min: Vector.sub(end.position, reach), max: Vector.add(end.position, reach) }
            },
            placeAlongRay(index, start, target, size = 1) { //put a portal end on the first map face hit by the ray from start toward target, returns false if it doesn't fit, size scales the portal
                const largestHalf = fullHalf * size
                const ray = Vector.mult(Vector.normalise(Vector.sub(target, start)), 8000)
                const end = Vector.add(start, ray)
                const rayBounds = { min: { x: Math.min(start.x, end.x), y: Math.min(start.y, end.y) }, max: { x: Math.max(start.x, end.x), y: Math.max(start.y, end.y) } }
                let hit = null //the closest face the ray crosses, t is how far along the ray and s is how far along the face
                for (let i = 0; i < map.length; i++) {
                    if (!Matter.Bounds.overlaps(rayBounds, map[i].bounds)) continue
                    const parts = map[i].parts
                    for (let p = parts.length > 1 ? 1 : 0; p < parts.length; p++) {
                        const v = parts[p].vertices
                        for (let j = 0; j < v.length; j++) {
                            const a = v[j]
                            const b = v[(j + 1) % v.length]
                            const face = Vector.sub(b, a)
                            const denominator = Vector.cross(ray, face)
                            if (denominator === 0) continue //parallel
                            const toA = Vector.sub(a, start)
                            const t = Vector.cross(toA, face) / denominator
                            const s = Vector.cross(toA, ray) / denominator
                            if (t >= 0 && t <= 1 && s >= 0 && s <= 1 && (!hit || t < hit.t)) hit = { t, s, a, b }
                        }
                    }
                }
                if (!hit) return false
                const length = Vector.magnitude(Vector.sub(hit.b, hit.a))
                if (length < 2 * smallestHalf - 0.02) return false //the face is too small
                const tangent = Vector.normalise(Vector.sub(hit.b, hit.a))
                let unit = Vector.perp(tangent)
                if (Vector.dot(unit, ray) > 0) unit = Vector.neg(unit) //point out of the face, back toward the ray
                //find the open stretches of the face near where the ray hit, then fit the biggest portal it can in the one closest to the aim
                //the face is blocked where another map piece covers it, or where the other portal is
                const other = this.ends[1 - index]
                const isOtherOnFace = other.isPlaced && Vector.dot(other.unit, unit) > 0.99 && Math.abs(Vector.dot(Vector.sub(hit.a, other.position), unit)) < 5
                const otherAlong = isOtherOnFace ? Vector.dot(Vector.sub(other.position, hit.a), tangent) : 0
                const isSolid = (point) => Matter.Query.point(map, point).length > 0
                const isOpen = (along) => {
                    if (isOtherOnFace && Math.abs(along - otherAlong) < other.half) return false
                    const point = Vector.add(hit.a, Vector.mult(tangent, along))
                    return !isSolid(Vector.add(point, Vector.mult(unit, 5))) && !isSolid(Vector.add(point, Vector.mult(unit, 40)))
                }
                const aim = hit.s * length
                const step = 5
                const first = Math.max(0, aim - 400)
                const last = Math.min(length, aim + 400)
                const samples = [] //every step along the face near the aim, and both ends of that stretch
                for (let along = first; along < last; along += step) samples.push(along)
                samples.push(last)
                let best = null
                let openStart = null
                let openEnd = null
                for (let i = 0; i <= samples.length; i++) {
                    if (i < samples.length && isOpen(samples[i])) {
                        if (openStart === null) openStart = samples[i]
                        openEnd = samples[i]
                    } else if (openStart !== null) { //an open stretch from openStart to openEnd
                        const half = Math.min(largestHalf, 0.5 * (openEnd - openStart)) //shrink to fit, down to 50 long
                        if (half >= smallestHalf - 0.01) {
                            const center = Math.max(openStart + half, Math.min(openEnd - half, aim)) //nudged to fit
                            const distance = Math.abs(center - aim)
                            if (!best || distance < best.distance || (distance === best.distance && half > best.half)) best = { center, half, distance }
                        }
                        openStart = null
                    }
                }
                if (!best) return false
                this.place(index, Vector.add(hit.a, Vector.mult(tangent, best.center)), Math.atan2(unit.y, unit.x), best.half)
                return true
            },
            isOver(who, end, low, high) { //is who centered over the portal and small enough to fit both portals, with its closest edge between low and high from the portal face
                const offset = Vector.sub(who.position, end.position)
                const along = level.portalExtent(who, end.tangent)
                if (along.max - along.min > 2 * end.half + 16) return false //too big for this portal
                const to = this.ends[end === this.ends[0] ? 1 : 0]
                const alongExit = level.portalExtent(who, to.tangent)
                if (alongExit.max - alongExit.min > 2 * to.half + 16) return false //too big to come out of the other portal
                if (Math.abs(Vector.dot(offset, end.tangent) + 0.5 * (along.min + along.max)) > end.half - 15) return false //the middle of who isn't over the portal
                const edge = Vector.dot(offset, end.unit) + level.portalExtent(who, end.unit).min
                return edge > low && edge < high
            },
            isNearFace(collision, end, reach) { //is a contact point on the portal, up to reach deep
                for (let i = 0; i < collision.supports.length; i++) {
                    const offset = Vector.sub(collision.supports[i], end.position)
                    const depth = Vector.dot(offset, end.unit)
                    if (Math.abs(Vector.dot(offset, end.tangent)) < end.half + 5 && depth > -reach && depth < 10) return true
                }
                return false
            },
            canUseBlock(who) {
                return !who.isStatic && who !== m.holdingTarget
            },
            canUse(who) {
                if (who === player) return true
                if (who.classType === "body") return this.canUseBlock(who) && body.includes(who)
                if (who.collisionFilter.category === cat.powerUp) return powerUp.includes(who)
                return this.isBulletPass && !who.botType && !who.isInHole && who.drawStringFlip === undefined && bullet.includes(who) //not bots, bullets that already went through a wormhole, or harpoons and hooks tied to the player
            },
            enter(who, velocity, from) {
                for (let i = 0; i < this.pending.length; i++) {
                    if (this.pending[i].who === who) return
                }
                this.pending.push({ who, velocity: { x: velocity.x, y: velocity.y }, from })
            },
            collide(event) { //runs at the start of collisionStart, before the map pushes back
                if (!this.ends[0].isPlaced || !this.ends[1].isPlaced) return
                const pairs = event.pairs
                for (let i = pairs.length - 1; i > -1; i--) {
                    let part = pairs[i].bodyA
                    let other = pairs[i].bodyB
                    if (!other.isStatic) {
                        part = pairs[i].bodyB
                        other = pairs[i].bodyA
                    }
                    if (!other.isStatic || other.isSensor || part.isStatic) continue
                    const who = part.parent
                    for (let j = 0; j < 2; j++) {
                        const end = this.ends[j]
                        const into = -Vector.dot(who.velocity, end.unit)
                        const reach = Math.max(60, into + 10) //fast things like bullets can sink deeper in one step
                        if (into > 0 && this.isNearFace(pairs[i].collision, end, reach) && this.isOver(who, end, -reach, 10) && this.canUse(who)) {
                            this.enter(who, who.velocity, end)
                            pairs[i].isActive = false //the map doesn't push back
                            pairs.splice(i, 1) //and it doesn't count as landing
                            break
                        }
                    }
                }
            },
            update() { //runs after each physics step
                if (!this.ends[0].isPlaced || !this.ends[1].isPlaced) {
                    this.pending.length = 0
                    return
                }
                for (let j = 0; j < 2; j++) { //things already resting on a portal fall in, like when a portal is placed under them
                    const end = this.ends[j]
                    if (Matter.Bounds.overlaps(end.bounds, player.bounds) && Vector.dot(player.velocity, end.unit) < 0.5 && this.isOver(player, end, -8, 3)) this.enter(player, player.velocity, end)
                    for (let i = 0; i < body.length; i++) {
                        if (this.canUseBlock(body[i]) && Matter.Bounds.overlaps(end.bounds, body[i].bounds) && Vector.dot(body[i].velocity, end.unit) < 0.5 && this.isOver(body[i], end, -8, 3)) this.enter(body[i], body[i].velocity, end)
                    }
                    for (let i = 0; i < powerUp.length; i++) {
                        if (Matter.Bounds.overlaps(end.bounds, powerUp[i].bounds) && Vector.dot(powerUp[i].velocity, end.unit) < 0.5 && this.isOver(powerUp[i], end, -8, 3)) this.enter(powerUp[i], powerUp[i].velocity, end)
                    }
                    if (this.isBulletPass) { //bullets that pass through the map, like foam, never touch the portal, so check if they crossed it this step
                        for (let i = 0; i < bullet.length; i++) {
                            const who = bullet[i]
                            if (who.collisionFilter.mask & cat.map || who.botType || who.isInHole || who.drawStringFlip !== undefined) continue
                            const now = Vector.sub(who.position, end.position)
                            if (Vector.dot(now, end.unit) < 0 && Vector.dot(Vector.sub(who.positionPrev, end.position), end.unit) >= 0 && Math.abs(Vector.dot(now, end.tangent)) < end.half) this.enter(who, who.velocity, end)
                        }
                    }
                }
                for (let i = 0; i < this.pending.length; i++) this.teleport(this.pending[i])
                this.pending.length = 0
            },
            bulletExit: { measure: "into", scale: 1, min: 0, max: Infinity, boost: 0, keepSlide: true }, //bullets keep their speed exactly
            teleport({ who, velocity, from }) {
                const to = this.ends[from === this.ends[0] ? 1 : 0]
                const along = level.portalExtent(who, to.tangent)
                const out = level.portalExtent(who, to.unit)
                let across = -0.5 * (along.min + along.max) //centered on the portal
                if (this.onPowerUpEnter && who.collisionFilter.category === cat.powerUp && powerUp.includes(who) && powerUps.canCollect(who)) {
                    this.onPowerUpEnter(who, to)
                    return
                }
                const isBullet = bullet.includes(who) //power ups come out like blocks
                if (isBullet) { //bullets keep their place along the portal, so a spread of shots stays spread out
                    const flip = Vector.dot(from.tangent, to.tangent) < 0 ? -1 : 1 //matches how the slide speed flips
                    const room = Math.max(0, to.half - 0.5 * (along.max - along.min))
                    across += Math.max(-room, Math.min(room, flip * Vector.dot(Vector.sub(who.position, from.position), from.tangent)))
                }
                const where = Vector.add(to.position, Vector.add(Vector.mult(to.unit, 3 - out.min), Vector.mult(to.tangent, across))) //just in front of the portal
                if (isBullet) {
                    const exitVelocity = level.portalExitVelocity(velocity, from, { unit: to.unit, exit: this.bulletExit })
                    Matter.Body.setPosition(who, where)
                    Matter.Body.setAngle(who, who.angle + Math.atan2(exitVelocity.y, exitVelocity.x) - Math.atan2(velocity.y, velocity.x)) //turn with the velocity, so missiles and nails point the new way
                    Matter.Body.setVelocity(who, exitVelocity)
                    return
                }
                if (who === player) {
                    m.buttonCD_jump = 0 //disable short jumps when letting go of jump key
                    if (m.immuneCycle < m.cycle + 30) m.immuneCycle = m.cycle + 30; //not m.collisionImmuneCycles so Pauli exclusion doesn't trigger
                    simulation.translatePlayerAndCamera(where)
                    level.portalBringDarkMatter()
                } else {
                    Matter.Body.setPosition(who, where)
                }
                Matter.Body.setVelocity(who, level.portalExitVelocity(velocity, from, to))
                if (who === player && this.onPlayerExit) this.onPlayerExit()
            },
            draw() {
                for (let j = 0; j < 2; j++) {
                    const end = this.ends[j]
                    if (!end.isPlaced) continue
                    ctx.save()
                    ctx.translate(end.position.x, end.position.y)
                    ctx.rotate(end.angle)
                    const opening = Math.min(1, Math.max(0, (simulation.cycle - end.placedCycle) / 10)) //new portals grow to full size over 10 cycles
                    const half = end.half * (1 - (1 - opening) * (1 - opening)) //ease out
                    const glow = ctx.createLinearGradient(0, 0, 70, 0)
                    glow.addColorStop(0, end.color + "0.45)")
                    glow.addColorStop(1, end.color + "0)")
                    ctx.fillStyle = glow
                    ctx.fillRect(0, -half, 70, 2 * half)
                    ctx.fillStyle = end.color + "0.95)"
                    ctx.fillRect(-4, -half, 9, 2 * half)
                    ctx.restore()
                }
            },
            flipVertical() { //for levels that flip the map upside down by turning every y into -y, see flipAndRemove() in interferometer and gravitron
                this.pending.length = 0
                for (let j = 0; j < 2; j++) {
                    const end = this.ends[j]
                    if (!end.isPlaced) continue
                    const placedCycle = end.placedCycle
                    this.place(j, { x: end.position.x, y: -end.position.y }, -end.angle, end.half) //a floor portal becomes a ceiling portal
                    end.placedCycle = placedCycle //don't replay the opening animation
                }
            },
            viewRadius: 2000, //how far behind each portal you can see out of the other one
            isViewOn: true, //draw the views through the portals, the portal field turns this on and off with ↑↓↑↓↑
            isViewInMapOnly: false, //false: the view covers whatever is behind the portal, like a window, true: only where the map is
            drawViews() { //behind each portal, show the area in front of the other portal
                //the part of that area on screen is copied from the canvas like level.mirror(), with every effect
                //the part off screen is redrawn with simple shapes, see drawShapes()
                if (!this.ends[0].isPlaced || !this.ends[1].isPlaced || !simulation.draw.mapPath) return
                const camera = ctx.getTransform() //world to canvas pixels
                const toWorld = camera.inverse()
                //the copy stays 3 pixels inside the canvas edge, where drawImage blurs in transparent pixels from outside the canvas
                //and the redraw reaches 3 pixels further under the copy, so their soft clip edges overlap instead of leaving a thin gap
                const screenRect = inset => [[inset, inset], [canvas.width - inset, inset], [canvas.width - inset, canvas.height - inset], [inset, canvas.height - inset]].map(([x, y]) => toWorld.transformPoint(new DOMPoint(x, y)))
                const copyScreen = screenRect(3)
                const redrawScreen = screenRect(6)
                const screenBounds = { min: { x: Math.min(redrawScreen[0].x, redrawScreen[2].x), y: Math.min(redrawScreen[0].y, redrawScreen[2].y) }, max: { x: Math.max(redrawScreen[0].x, redrawScreen[2].x), y: Math.max(redrawScreen[0].y, redrawScreen[2].y) } }
                const viewScreen = screenRect(-1) //include the full viewport and a pixel of room at its edges
                const viewBounds = { min: { x: Math.min(...viewScreen.map(p => p.x)), y: Math.min(...viewScreen.map(p => p.y)) }, max: { x: Math.max(...viewScreen.map(p => p.x)), y: Math.max(...viewScreen.map(p => p.y)) } }
                for (let j = 0; j < 2; j++) {
                    const from = this.ends[j] //the view is drawn behind this portal
                    const to = this.ends[1 - j] //of the area in front of this portal
                    //the view can reach this far from any point along the opening, even when its face is offscreen
                    const reach = this.viewRadius + from.half + 1
                    if (from.position.x + reach < viewBounds.min.x || from.position.x - reach > viewBounds.max.x || from.position.y + reach < viewBounds.min.y || from.position.y - reach > viewBounds.max.y) continue
                    //a point at some depth behind "from" matches the point that far in front of "to", and the offset along the portal flips like the slide speed in level.portalExitVelocity()
                    //so the linear part L turns from.unit into -to.unit and from.tangent into flip * to.tangent
                    const flip = Vector.dot(from.tangent, to.tangent) < 0 ? -1 : 1
                    const L00 = -to.unit.x * from.unit.x + flip * to.tangent.x * from.tangent.x
                    const L01 = -to.unit.x * from.unit.y + flip * to.tangent.x * from.tangent.y
                    const L10 = -to.unit.y * from.unit.x + flip * to.tangent.y * from.tangent.x
                    const L11 = -to.unit.y * from.unit.y + flip * to.tangent.y * from.tangent.y
                    //"back" maps the area in front of "to" back behind "from", L is a rotation or a reflection so its inverse is its transpose
                    const back = new DOMMatrix([L00, L01, L10, L11, from.position.x - (L00 * to.position.x + L10 * to.position.y), from.position.y - (L01 * to.position.x + L11 * to.position.y)])
                    const ahead = back.inverse() //maps behind "from" to in front of "to"
                    const opening = Math.min(1, Math.max(0, (simulation.cycle - from.placedCycle) / 10)) //match the opening animation in draw()
                    //the view is what the player could see looking through "from", see sightOutline(), it grows in with the portal's opening animation
                    const outline = this.sightOutline(from, to, ahead, this.viewRadius * (1 - (1 - opening) * (1 - opening)))
                    if (!outline) continue
                    const zone = new Path2D()
                    zone.moveTo(outline[0].x, outline[0].y)
                    for (let i = 1; i < outline.length; i++) zone.lineTo(outline[i].x, outline[i].y)
                    zone.closePath()
                    const lineBack = Vector.sub(from.position, Vector.mult(from.unit, 4)) //start just behind the portal line, so it stays visible
                    const behindLine = new Path2D()
                    behindLine.moveTo(lineBack.x + 5000 * from.tangent.x, lineBack.y + 5000 * from.tangent.y)
                    behindLine.lineTo(lineBack.x - 5000 * from.tangent.x, lineBack.y - 5000 * from.tangent.y)
                    behindLine.lineTo(lineBack.x - 5000 * from.tangent.x - 5000 * from.unit.x, lineBack.y - 5000 * from.tangent.y - 5000 * from.unit.y)
                    behindLine.lineTo(lineBack.x + 5000 * from.tangent.x - 5000 * from.unit.x, lineBack.y + 5000 * from.tangent.y - 5000 * from.unit.y)
                    behindLine.closePath()
                    const behind = rect => { //a part of the canvas, as the area in front of "to" mapped behind "from"
                        const path = new Path2D()
                        for (let i = 0; i < 4; i++) {
                            const point = back.transformPoint(rect[i])
                            if (i === 0) {
                                path.moveTo(point.x, point.y)
                            } else {
                                path.lineTo(point.x, point.y)
                            }
                        }
                        path.closePath()
                        return path
                    }
                    const source = outline.map(point => ahead.transformPoint(new DOMPoint(point.x, point.y))) //the area being shown, in front of "to"
                    const sourceBounds = { min: { x: Math.min(...source.map(p => p.x)), y: Math.min(...source.map(p => p.y)) }, max: { x: Math.max(...source.map(p => p.x)), y: Math.max(...source.map(p => p.y)) } }
                    const isAllOnScreen = source.every(p => p.x > screenBounds.min.x && p.x < screenBounds.max.x && p.y > screenBounds.min.y && p.y < screenBounds.max.y)

                    ctx.save()
                    ctx.clip(zone) //what the player could see through the portal
                    ctx.clip(behindLine)
                    if (this.isViewInMapOnly) ctx.clip(simulation.draw.mapPath) //only where it overlaps the map
                    //off screen part, redrawn first so the copy covers the overlap
                    if (!isAllOnScreen) {
                        ctx.save()
                        const zoneBounds = { min: { x: Math.min(...outline.map(p => p.x)), y: Math.min(...outline.map(p => p.y)) }, max: { x: Math.max(...outline.map(p => p.x)), y: Math.max(...outline.map(p => p.y)) } }
                        const offScreen = new Path2D() //everything in the zone outside the redraw edge
                        offScreen.rect(zoneBounds.min.x - 10, zoneBounds.min.y - 10, zoneBounds.max.x - zoneBounds.min.x + 20, zoneBounds.max.y - zoneBounds.min.y + 20)
                        offScreen.addPath(behind(redrawScreen))
                        ctx.clip(offScreen, "evenodd")
                        ctx.clearRect(zoneBounds.min.x - 10, zoneBounds.min.y - 10, zoneBounds.max.x - zoneBounds.min.x + 20, zoneBounds.max.y - zoneBounds.min.y + 20) //show the background
                        ctx.setTransform(camera.multiply(back)) //draw the world in front of "to" behind "from"
                        this.drawShapes(sourceBounds)
                        ctx.restore()
                    }
                    //on screen part, copied from the canvas
                    //replace what's there, even with transparent pixels where the background shows through
                    //"copy" would leave the soft clip edge partly transparent, so erase and add like level.mirror(), which blends the edge with what's under it
                    ctx.save()
                    ctx.clip(behind(copyScreen))
                    ctx.globalCompositeOperation = "destination-out"
                    ctx.fillStyle = "#000"
                    ctx.fill(zone)
                    ctx.globalCompositeOperation = "lighter"
                    ctx.setTransform(camera.multiply(back).multiply(toWorld)) //canvas pixels in front of "to" land behind "from"
                    ctx.drawImage(canvas, 0, 0)
                    ctx.restore()
                    ctx.fillStyle = from.color + "0.12)" //tint the view with this portal's color
                    ctx.fill(zone)
                    ctx.restore()
                }
            },
            sightOutline(from, to, ahead, radius) { //what the player could see by looking through "from", as points behind "from", or null if the player is behind it
                //rays from the player's eye through "from" carry on through "to", so cast them from the eye moved through the portals, starting where they leave "to"
                //each ray stops at the first map edge, or after radius, and it's empty if the map blocks it on the way from the eye to "from"
                const eye = m.pos
                if (Vector.dot(Vector.sub(eye, from.position), from.unit) < 2) return null
                const eyeAhead = ahead.transformPoint(new DOMPoint(eye.x, eye.y)) //the eye moved through the portals, it ends up behind "to"
                const flip = Vector.dot(from.tangent, to.tangent) < 0 ? -1 : 1 //a point s along "from" is flip * s along "to"
                const edgesIn = (minX, minY, maxX, maxY) => { //map edges with bounds inside the box, as [ax, ay, bx, by]
                    const edges = []
                    for (let i = 0; i < map.length; i++) {
                        const bounds = map[i].bounds
                        if (bounds.max.x < minX || bounds.min.x > maxX || bounds.max.y < minY || bounds.min.y > maxY) continue
                        const parts = map[i].parts
                        for (let p = parts.length > 1 ? 1 : 0; p < parts.length; p++) {
                            const v = parts[p].vertices
                            for (let k = 0; k < v.length; k++) {
                                const a = v[k]
                                const b = v[(k + 1) % v.length]
                                edges.push(a.x, a.y, b.x, b.y)
                            }
                        }
                    }
                    return edges
                }
                const firstHit = (edges, sx, sy, ex, ey) => { //fraction along the segment to the first edge it crosses, 1 if none
                    let best = 1
                    const dx = ex - sx
                    const dy = ey - sy
                    for (let k = 0; k < edges.length; k += 4) {
                        const ax = edges[k], ay = edges[k + 1], fx = edges[k + 2] - ax, fy = edges[k + 3] - ay
                        const denominator = dx * fy - dy * fx
                        if (denominator === 0) continue
                        const t = ((ax - sx) * fy - (ay - sy) * fx) / denominator
                        if (t <= 0 || t >= best) continue
                        const u = ((ax - sx) * dy - (ay - sy) * dx) / denominator
                        if (u >= 0 && u <= 1) best = t
                    }
                    return best
                }
                const aheadEdges = edgesIn(to.position.x - radius, to.position.y - radius, to.position.x + radius, to.position.y + radius)
                const ends = [Vector.add(from.position, Vector.mult(from.tangent, from.half)), Vector.sub(from.position, Vector.mult(from.tangent, from.half))]
                const eyeEdges = edgesIn(Math.min(eye.x, ends[0].x, ends[1].x), Math.min(eye.y, ends[0].y, ends[1].y), Math.max(eye.x, ends[0].x, ends[1].x), Math.max(eye.y, ends[0].y, ends[1].y))
                //where to cast rays: evenly across the portal, plus just to each side of map corners, so shadow edges are sharp
                const offsets = []
                for (let i = 0; i <= 60; i++) offsets.push(from.half * (2 * i / 60 - 1))
                const addCorner = (x, y, line, eyePoint) => { //the ray from eyePoint through x, y crosses the portal at this offset
                    const dx = x - eyePoint.x
                    const dy = y - eyePoint.y
                    const toward = dx * line.unit.x + dy * line.unit.y
                    if (Math.abs(toward) < 1e-9) return
                    const t = ((line.position.x - eyePoint.x) * line.unit.x + (line.position.y - eyePoint.y) * line.unit.y) / toward
                    if (t <= 0) return
                    const along = (eyePoint.x + t * dx - line.position.x) * line.tangent.x + (eyePoint.y + t * dy - line.position.y) * line.tangent.y
                    const offset = line === to ? flip * along : along
                    if (Math.abs(offset) < from.half) offsets.push(offset - 0.01, offset + 0.01)
                }
                for (let k = 0; k < aheadEdges.length; k += 4) { //corners in front of "to"
                    const x = aheadEdges[k], y = aheadEdges[k + 1]
                    if ((x - to.position.x) * to.unit.x + (y - to.position.y) * to.unit.y > 0) addCorner(x, y, to, eyeAhead)
                }
                for (let k = 0; k < eyeEdges.length; k += 4) addCorner(eyeEdges[k], eyeEdges[k + 1], from, eye) //corners between the eye and "from"
                offsets.sort((a, b) => a - b)
                const points = [] //in front of "to", then moved behind "from" at the end
                for (let i = 0; i < offsets.length; i++) {
                    const onFrom = Vector.add(from.position, Vector.mult(from.tangent, offsets[i]))
                    const onTo = Vector.add(to.position, Vector.mult(to.tangent, flip * offsets[i]))
                    if (i === 0) points.push(onTo)
                    const nearFrom = Vector.add(onFrom, from.unit) //stop just in front of the portal, not at its own wall
                    if (firstHit(eyeEdges, eye.x, eye.y, nearFrom.x, nearFrom.y) < 1) { //the map blocks the eye from this part of the portal
                        points.push(onTo)
                    } else {
                        const direction = Vector.normalise(Vector.sub(onTo, eyeAhead))
                        const start = Vector.add(onTo, direction)
                        const end = Vector.add(onTo, Vector.mult(direction, radius))
                        const t = firstHit(aheadEdges, start.x, start.y, end.x, end.y)
                        points.push({ x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t })
                    }
                    if (i === offsets.length - 1) points.push(onTo)
                }
                const back = ahead.inverse()
                return points.map(point => back.transformPoint(new DOMPoint(point.x, point.y)))
            },
            drawShapes(bounds) { //a simple redraw of the world inside bounds, for views of areas off screen
                //only draws, it doesn't call any game drawing functions, since many of those also change the game, like m.draw() moving the legs
                //drawn in the same order as simulation.normalLoop(): power ups, mobs, blocks, player, portals, map, bullets
                const isNear = who => Matter.Bounds.overlaps(bounds, who.bounds)
                const addShape = (who) => {
                    const vertices = who.vertices
                    ctx.moveTo(vertices[0].x, vertices[0].y)
                    for (let i = 1; i < vertices.length; i++) ctx.lineTo(vertices[i].x, vertices[i].y)
                    ctx.closePath()
                }
                ctx.globalAlpha = 0.4 * Math.sin(simulation.cycle * 0.15) + 0.6 //power ups, with the same pulsing opacity as powerUps.drawCircle()
                for (let i = 0; i < powerUp.length; i++) {
                    if (!isNear(powerUp[i])) continue
                    ctx.beginPath()
                    if (powerUp[i].isDuplicated) {
                        addShape(powerUp[i])
                    } else {
                        ctx.arc(powerUp[i].position.x, powerUp[i].position.y, Math.min(powerUp[i].cycle, powerUp[i].size), 0, 2 * Math.PI) //reads the grow-in, powerUps.draw() advances it
                    }
                    ctx.fillStyle = powerUp[i].color
                    ctx.fill()
                }
                ctx.globalAlpha = 1
                ctx.lineWidth = 2
                for (let i = mob.length - 1; i > -1; i--) { //mobs, last to first like mobs.drawDefault()
                    if (!isNear(mob[i])) continue
                    if (mob[i].drawBody) {
                        mob[i].drawBody()
                        continue
                    }
                    ctx.beginPath()
                    addShape(mob[i])
                    ctx.fillStyle = mob[i].fill
                    ctx.fill()
                    if (mob[i].stroke !== "transparent") {
                        ctx.strokeStyle = mob[i].stroke
                        ctx.stroke()
                    }
                    if (mob[i].drawDetails) mob[i].drawDetails()
                }
                ctx.beginPath() //blocks
                for (let i = 0; i < body.length; i++) if (isNear(body[i])) addShape(body[i])
                ctx.fillStyle = color.block
                ctx.fill()
                ctx.strokeStyle = color.blockS
                ctx.stroke()
                if (isNear(player)) { //the player's body and front leg, from the last time m.draw() ran
                    ctx.save()
                    ctx.translate(m.pos.x, m.pos.y)
                    ctx.scale(player.scale, player.scale)
                    ctx.save()
                    ctx.scale(m.flipLegs, 1)
                    ctx.beginPath()
                    ctx.moveTo(m.hip.x, m.hip.y)
                    ctx.lineTo(m.knee.x, m.knee.y)
                    ctx.lineTo(m.foot.x, m.foot.y)
                    ctx.strokeStyle = "#333"
                    ctx.lineWidth = 5
                    ctx.stroke()
                    ctx.restore()
                    ctx.rotate(m.angle)
                    ctx.beginPath()
                    ctx.arc(0, 0, 30, 0, 2 * Math.PI)
                    ctx.fillStyle = m.bodyGradient
                    ctx.fill()
                    ctx.lineWidth = 2
                    ctx.strokeStyle = "#333"
                    ctx.stroke()
                    ctx.restore()
                }
                this.draw() //portals, drawn in m.hold()
                ctx.fillStyle = color.map //map, drawn on top of everything so far by simulation.draw.drawMapPath()
                ctx.fill(simulation.draw.mapPath)
                ctx.beginPath() //bullets, drawn after the map
                for (let i = 0; i < bullet.length; i++) if (isNear(bullet[i])) addShape(bullet[i])
                ctx.fillStyle = color.bullet
                ctx.fill()
            },
        }
        simulation.ephemera.unshift({ //ephemera run backwards, so this draws after almost everything else
            name: "portal views",
            do() {
                if (!level.surfacePortals.includes(pair)) {
                    simulation.removeEphemera(this)
                } else if (pair.isViewOn && !simulation.isTimeSkipping && !localSettings.isHideHUD && !simulation.draw.isLineOfSight()) {
                    pair.drawViews() //views don't work with line of sight
                }
            },
        })
        level.surfacePortals.push(pair)
        return pair
    },
    drip(x, yMin, yMax, period = 100, color = "hsla(160, 100%, 35%, 0.5)") {
        return {
            x: x,
            y: yMin,
            period: period,
            dropCycle: 0,
            speed: 0,
            draw() {
                if (!m.isTimeDilated) {
                    if (this.dropCycle < simulation.cycle) { //reset
                        this.dropCycle = simulation.cycle + this.period + Math.floor(40 * Math.random())
                        this.y = yMin
                        this.speed = 1
                    } else { //fall
                        this.speed += 0.35 //acceleration from gravity
                        this.y += this.speed
                    }
                }
                if (this.y < yMax) { //draw
                    ctx.fillStyle = color //"hsla(160, 100%, 35%,0.75)"
                    ctx.beginPath();
                    ctx.arc(this.x, this.y, 8, 0, 2 * Math.PI);
                    ctx.fill();
                }
            }
        }
    },
    decorationWrap(value, size) { //value % size, always from 0 to size, a negative speed moves it the other way instead of out of its box
        return ((value % size) + size) % size
    },
    decorationRandom(i) { //the same number from 0 to 1 for the same i, so a decoration needs no saved particles and stays put
        const s = Math.sin(i * 12.9898) * 43758.5453
        return s - Math.floor(s)
    },
    decorationKinds: { //what level.decoration() can draw, each is (d, t), d is { x, y, width, height, color }, t is cycles times its speed, counts are capped so a big one stays cheap
        rain(d, t) {
            const rnd = level.decorationRandom
            const count = Math.min(250, Math.ceil(d.width * d.height / 2200))
            const fall = d.height + 40
            ctx.strokeStyle = d.color
            ctx.lineWidth = 2.5
            ctx.beginPath()
            for (let i = 0; i < count; i++) {
                const top = d.y + level.decorationWrap(rnd(i + 0.5) * fall + t * (14 + 8 * rnd(i + 0.3)), fall) - 40
                const x = d.x + rnd(i) * d.width
                ctx.moveTo(x, Math.max(d.y, top))
                ctx.lineTo(x, Math.max(d.y, Math.min(d.y + d.height, top + 30)))
            }
            ctx.stroke()
        },
        snow(d, t) {
            const rnd = level.decorationRandom
            const count = Math.min(250, Math.ceil(d.width * d.height / 3000))
            ctx.fillStyle = d.color
            ctx.beginPath()
            for (let i = 0; i < count; i++) {
                const x = d.x + level.decorationWrap(rnd(i) * d.width + 18 * Math.sin(t * 0.02 + i), d.width)
                const y = d.y + level.decorationWrap(rnd(i + 0.5) * d.height + t * (0.7 + rnd(i + 0.3)), d.height)
                const radius = 3 + 4 * rnd(i + 0.7)
                ctx.moveTo(x + radius, y)
                ctx.arc(x, y, radius, 0, 2 * Math.PI)
            }
            ctx.fill()
        },
        sparks(d, t) { //rising from the bottom and fading
            const rnd = level.decorationRandom
            const count = Math.min(90, Math.ceil(d.width / 5))
            ctx.fillStyle = d.color
            ctx.beginPath()
            for (let i = 0; i < count; i++) { //one fill for all of them, they shrink away instead of each fading
                const life = level.decorationWrap(t * 0.007 * (0.6 + rnd(i + 0.2)) + rnd(i), 1)
                const size = 9 * (1 - life) + 0.5
                ctx.rect(d.x + rnd(i + 0.1) * d.width + 24 * life * Math.sin(life * 7 + i), d.y + d.height - life * d.height, size, size)
            }
            ctx.fill()
        },
        steam(d, t) { //puffs that rise, grow, and fade
            const count = Math.min(14, Math.ceil(d.height / 35))
            ctx.fillStyle = d.color
            for (let i = 0; i < count; i++) {
                const life = level.decorationWrap(t * 0.004 + i / count, 1)
                ctx.globalAlpha = 1 - life
                ctx.beginPath()
                ctx.arc(d.x + d.width / 2 + d.width * 0.25 * life * Math.sin(life * 5 + i), d.y + d.height - life * (d.height - d.width * 0.3) - d.width * 0.1, d.width * (0.1 + 0.2 * life), 0, 2 * Math.PI)
                ctx.fill()
            }
        },
        vent(d) { //a frame with slats across it
            if (!d.path) {
                d.path = new Path2D()
                const count = Math.max(2, Math.min(16, Math.round(d.height / 24)))
                for (let i = 0; i < count; i++) d.path.rect(d.x + 8, d.y + (i + 0.3) * d.height / count, d.width - 16, 0.42 * d.height / count)
            }
            ctx.fillStyle = "rgba(0,0,0,0.1)"
            ctx.fillRect(d.x, d.y, d.width, d.height)
            ctx.fillStyle = d.color
            ctx.fill(d.path)
            ctx.strokeStyle = d.color
            ctx.lineWidth = 4
            ctx.strokeRect(d.x, d.y, d.width, d.height)
        },
        truss(d) { //a steel girder along its longer side
            if (!d.path) {
                d.path = new Path2D()
                const isAcross = d.width >= d.height
                const length = isAcross ? d.width : d.height
                const thick = isAcross ? d.height : d.width
                const point = (along, across) => isAcross ? [d.x + along, d.y + across] : [d.x + across, d.y + along]
                const line = (a, b) => {
                    d.path.moveTo(...point(...a))
                    d.path.lineTo(...point(...b))
                }
                const count = Math.max(1, Math.min(40, Math.round(length / Math.max(thick, 10))))
                const bay = length / count
                line([0, 0], [length, 0])
                line([0, thick], [length, thick])
                for (let i = 0; i <= count; i++) line([i * bay, 0], [i * bay, thick])
                for (let i = 0; i < count; i++) line(i % 2 ? [i * bay, thick] : [i * bay, 0], i % 2 ? [(i + 1) * bay, 0] : [(i + 1) * bay, thick])
            }
            ctx.strokeStyle = d.color
            ctx.lineWidth = 4
            ctx.stroke(d.path)
        },
        piston(d, t) { //a rod pumping up and down out of a cylinder at the bottom
            const middle = d.x + d.width / 2
            const cylinder = d.height * 0.4
            const travel = d.height * 0.3 * (0.5 + 0.5 * Math.sin(t * 0.06))
            const headY = d.y + travel
            ctx.fillStyle = d.color
            ctx.beginPath() //one fill, so see through parts don't get darker where they overlap
            ctx.rect(middle - d.width * 0.1, headY, d.width * 0.2, d.y + d.height - cylinder - headY) //the rod
            ctx.rect(d.x + d.width * 0.1, headY - 4, d.width * 0.8, Math.max(8, d.height * 0.08)) //its head
            ctx.rect(d.x + d.width * 0.2, d.y + d.height - cylinder, d.width * 0.6, cylinder) //the cylinder
            ctx.rect(d.x, d.y + d.height - 10, d.width, 10) //its base
            ctx.fill()
            ctx.fillStyle = "rgba(255,255,255,0.1)"
            ctx.fillRect(d.x + d.width * 0.28, d.y + d.height - cylinder, d.width * 0.08, cylinder - 10) //a shine
        },
        belt(d, t) { //a drive belt on a big pulley and a small one, the small one spins faster
            const big = Math.min(d.height / 2, d.width * 0.3)
            const small = big * 0.6
            const y = d.y + d.height / 2
            const left = d.x + big
            const right = d.x + d.width - small
            const lean = Math.asin((big - small) / (right - left)) //the belt's straight parts touch each pulley where it's perpendicular to the radius
            const top = lean - Math.PI / 2
            const travel = t * 1.6 //how far the belt has moved
            ctx.fillStyle = d.color
            ctx.beginPath()
            for (const [x, radius] of [[left, big], [right, small]]) { //one fill, each pulley with a hub and lightening holes cut out
                ctx.moveTo(x + radius, y)
                ctx.arc(x, y, radius, 0, 2 * Math.PI)
                ctx.moveTo(x + radius * 0.14, y)
                ctx.arc(x, y, radius * 0.14, 0, 2 * Math.PI)
                for (let i = 0; i < 4; i++) {
                    const angle = travel / radius + i * Math.PI / 2
                    const holeX = x + radius * 0.56 * Math.cos(angle)
                    const holeY = y + radius * 0.56 * Math.sin(angle)
                    ctx.moveTo(holeX + radius * 0.16, holeY)
                    ctx.arc(holeX, holeY, radius * 0.16, 0, 2 * Math.PI)
                }
            }
            ctx.fill("evenodd")
            ctx.beginPath()
            ctx.arc(right, y, small, top, -top)
            ctx.arc(left, y, big, -top, 2 * Math.PI + top)
            ctx.closePath()
            ctx.strokeStyle = d.color
            ctx.lineWidth = Math.max(2, big * 0.09)
            ctx.stroke() //the belt
            ctx.lineWidth = Math.max(1, big * 0.04)
            ctx.setLineDash([2, 8]) //its teeth
            ctx.lineDashOffset = -travel
            ctx.stroke()
            ctx.setLineDash([])
        },
        waves(d, t) { //three see through layers of water
            const step = Math.max(15, d.width / 150)
            ctx.fillStyle = d.color
            ctx.globalAlpha = 0.45
            for (let layer = 0; layer < 3; layer++) {
                const top = d.y + 10 + layer * Math.min(30, d.height / 4)
                ctx.beginPath()
                ctx.moveTo(d.x, d.y + d.height)
                for (let x = 0; x <= d.width + step; x += step) {
                    const at = Math.min(x, d.width)
                    ctx.lineTo(d.x + at, top + 7 * Math.sin(at * 0.015 + t * 0.03 * (layer % 2 ? -1 : 1) + layer * 2))
                }
                ctx.lineTo(d.x + d.width, d.y + d.height)
                ctx.fill()
            }
        },
        fan(d, t) {
            const radius = Math.min(d.width, d.height) / 2
            const x = d.x + d.width / 2
            const y = d.y + d.height / 2
            const turn = t * 0.12
            ctx.fillStyle = d.color
            ctx.beginPath()
            for (let i = 0; i < 5; i++) {
                const angle = turn + i * 2 * Math.PI / 5
                ctx.moveTo(x, y)
                ctx.ellipse(x + 0.52 * radius * Math.cos(angle), y + 0.52 * radius * Math.sin(angle), 0.42 * radius, 0.16 * radius, angle, 0, 2 * Math.PI)
            }
            ctx.moveTo(x + 0.14 * radius, y)
            ctx.arc(x, y, 0.14 * radius, 0, 2 * Math.PI)
            ctx.fill()
            ctx.strokeStyle = d.color
            ctx.lineWidth = Math.max(2, 0.06 * radius)
            ctx.beginPath()
            ctx.arc(x, y, radius * 0.97, 0, 2 * Math.PI)
            ctx.stroke()
        },
        gear(d, t) {
            const radius = Math.min(d.width, d.height) / 2
            const x = d.x + d.width / 2
            const y = d.y + d.height / 2
            const teeth = 12
            ctx.fillStyle = d.color
            ctx.beginPath()
            for (let i = 0; i < teeth * 4; i++) { //each tooth is up, across, down, and across
                const angle = t * 0.012 + i * Math.PI / (teeth * 2)
                const at = i % 4 < 2 ? radius : radius * 0.78
                ctx.lineTo(x + at * Math.cos(angle), y + at * Math.sin(angle))
            }
            ctx.closePath()
            ctx.moveTo(x + radius * 0.3, y)
            ctx.arc(x, y, radius * 0.3, 0, 2 * Math.PI, true) //the hole, the other way around
            ctx.fill()
        },
        beacon(d, t) { //a warning light that pulses, its glow is see through circles, not a shadow
            const radius = Math.min(d.width, d.height) / 2
            const x = d.x + d.width / 2
            const y = d.y + d.height / 2
            const pulse = 0.5 + 0.5 * Math.sin(t * 0.08)
            ctx.fillStyle = d.color
            ctx.globalAlpha = 0.12 * pulse
            ctx.beginPath()
            ctx.arc(x, y, radius, 0, 2 * Math.PI)
            ctx.fill()
            ctx.globalAlpha = 0.25 * pulse
            ctx.beginPath()
            ctx.arc(x, y, radius * 0.62, 0, 2 * Math.PI)
            ctx.fill()
            ctx.globalAlpha = 0.35 + 0.65 * pulse
            ctx.beginPath()
            ctx.arc(x, y, radius * 0.28, 0, 2 * Math.PI)
            ctx.fill()
        },
        panel(d, t) { //a computer's blinking lights
            const rnd = level.decorationRandom
            const columns = Math.max(1, Math.min(20, Math.floor(d.width / 24)))
            const rows = Math.max(1, Math.min(14, Math.floor(d.height / 24)))
            ctx.fillStyle = "rgba(0,0,0,0.12)"
            ctx.fillRect(d.x, d.y, d.width, d.height)
            ctx.fillStyle = d.color
            for (const isLit of [true, false]) { //one fill each for on and off
                ctx.globalAlpha = isLit ? 1 : 0.15
                ctx.beginPath()
                for (let i = 0; i < columns * rows; i++) {
                    const isOn = rnd(i * 7.1 + Math.floor(t / (20 + 90 * rnd(i)))) > 0.5
                    if (isOn === isLit) ctx.rect(d.x + (i % columns + 0.5) * d.width / columns - 4, d.y + (Math.floor(i / columns) + 0.5) * d.height / rows - 4, 8, 8)
                }
                ctx.fill()
            }
        },
        grate(d) { //diagonal mesh in a frame
            if (!d.path) {
                d.path = new Path2D() //a path that crosses itself is slow to stroke, so each direction is its own
                d.path2 = new Path2D()
                const gap = Math.max(28, (d.width + d.height) / 40) //a wider mesh in a giant box, not thousands of lines
                for (let at = gap; at < d.width + d.height; at += gap) { //each line stops at the edges, so nothing needs clipping
                    const startDown = Math.max(0, at - d.width)
                    const endAcross = Math.max(0, at - d.height)
                    d.path.moveTo(d.x + at - startDown, d.y + startDown)
                    d.path.lineTo(d.x + endAcross, d.y + at - endAcross)
                    d.path2.moveTo(d.x + d.width - at + startDown, d.y + startDown)
                    d.path2.lineTo(d.x + d.width - endAcross, d.y + at - endAcross)
                }
            }
            ctx.strokeStyle = d.color
            ctx.lineWidth = 2
            ctx.stroke(d.path)
            ctx.stroke(d.path2)
            ctx.lineWidth = 6
            ctx.strokeRect(d.x, d.y, d.width, d.height)
        },
        stripes(d) { //hazard stripes
            if (!d.path) {
                d.path = new Path2D()
                const size = Math.max(40, (d.width + d.height) / 120) //wider stripes in a giant box, not thousands of them
                for (let at = -d.height; at < d.width; at += 2 * size) {
                    d.path.moveTo(d.x + at, d.y + d.height)
                    d.path.lineTo(d.x + at + size, d.y + d.height)
                    d.path.lineTo(d.x + at + size + d.height, d.y)
                    d.path.lineTo(d.x + at + d.height, d.y)
                    d.path.closePath()
                }
            }
            ctx.beginPath()
            ctx.rect(d.x, d.y, d.width, d.height)
            ctx.clip()
            ctx.fillStyle = "rgba(0,0,0,0.12)"
            ctx.fillRect(d.x, d.y, d.width, d.height)
            ctx.fillStyle = d.color
            ctx.fill(d.path)
        },
        pipe(d) { //along its longer side, with joints
            const isAcross = d.width >= d.height
            const length = isAcross ? d.width : d.height
            const thick = isAcross ? d.height : d.width
            ctx.fillStyle = d.color
            ctx.fillRect(d.x, d.y, d.width, d.height)
            ctx.fillStyle = "rgba(255,255,255,0.1)" //a shine along it
            if (isAcross) ctx.fillRect(d.x, d.y + thick * 0.2, d.width, thick * 0.18)
            else ctx.fillRect(d.x + thick * 0.2, d.y, thick * 0.18, d.height)
            ctx.fillStyle = "rgba(0,0,0,0.08)"
            const count = Math.max(1, Math.round(length / 200))
            for (let i = 0; i <= count; i++) {
                const at = (length - 14) * i / count
                if (isAcross) ctx.fillRect(d.x + at, d.y - 3, 14, d.height + 6)
                else ctx.fillRect(d.x - 3, d.y + at, d.width + 6, 14)
            }
        },
        wires(d, t) { //hanging from its top corners, height is how far they sag, if it doesn't move it keeps one path
            const { count = 3, thickness = 2.5, spread = 7, droop = 0.2, sway = 3, tilt = 0, isClamps = false } = d.options
            const wires = Math.max(1, Math.min(12, Math.round(count)))
            const isStill = !sway || !d.speed
            const write = (path, time) => {
                for (let i = 0; i < wires; i++) {
                    const swing = sway * Math.sin(time * 0.02 + i * 2)
                    const y = d.y + i * spread
                    path.moveTo(d.x, y)
                    path.quadraticCurveTo(d.x + d.width / 2 + swing * 3, y + tilt / 2 + 2 * d.height * Math.max(0, 1 - i * droop) + swing, d.x + d.width, y + tilt)
                }
                if (isClamps) { //a bracket holding each end
                    const height = (wires - 1) * spread + 12
                    path.rect(d.x - 6, d.y - 6, 12, height)
                    path.rect(d.x + d.width - 6, d.y + tilt - 6, 12, height)
                }
            }
            ctx.strokeStyle = d.color
            ctx.lineWidth = thickness
            if (isStill) {
                if (!d.path) {
                    d.path = new Path2D()
                    write(d.path, 0)
                }
                ctx.stroke(d.path)
            } else {
                ctx.beginPath()
                write(ctx, t)
                ctx.stroke()
            }
        },
        grass(d, t) { //blades swaying from the bottom
            const rnd = level.decorationRandom
            const count = Math.min(220, Math.ceil(d.width / 6))
            ctx.strokeStyle = d.color
            ctx.lineWidth = 2
            ctx.beginPath()
            for (let i = 0; i < count; i++) {
                const x = d.x + (i + rnd(i)) * d.width / count
                const height = Math.min(150, d.height) * (0.4 + 0.6 * rnd(i + 0.5)) //long blades are slow to paint, a taller box doesn't make them longer
                const sway = 0.3 * height * (rnd(i + 0.2) - 0.5) + 5 * Math.sin(t * 0.03 + x * 0.02)
                ctx.moveTo(x, d.y + d.height)
                ctx.quadraticCurveTo(x, d.y + d.height - height * 0.6, x + sway, d.y + d.height - height)
            }
            ctx.stroke()
        },
        vines(d, t) { //hanging from the top, with leaves
            const rnd = level.decorationRandom
            const count = Math.max(1, Math.min(14, Math.round(d.width / 50)))
            ctx.strokeStyle = d.color
            ctx.fillStyle = d.color
            ctx.lineWidth = 2.5
            for (let i = 0; i < count; i++) {
                const x = d.x + (i + 0.5) * d.width / count
                const length = d.height * (0.45 + 0.55 * rnd(i + 0.3))
                const place = at => ({ x: x + at * at * 14 * Math.sin(t * 0.02 + i) + 6 * Math.sin(at * 7 + i), y: d.y + at * length })
                ctx.beginPath()
                ctx.moveTo(x, d.y)
                for (let step = 1; step <= 10; step++) {
                    const { x: px, y: py } = place(step / 10)
                    ctx.lineTo(px, py)
                }
                ctx.stroke()
                ctx.beginPath()
                for (let step = 1; step <= 5; step++) {
                    const { x: px, y: py } = place(step / 5)
                    const side = step % 2 ? 7 : -7
                    ctx.moveTo(px + side + 6, py)
                    ctx.ellipse(px + side, py, 6, 3.5, side > 0 ? 0.5 : -0.5, 0, 2 * Math.PI)
                }
                ctx.fill()
            }
        },
    },
    decoration(kind, x, y, width, height, color, speed = 1, options = {}) { //something only drawn, for looks, call draw() in level.custom to go under the player or level.customTopLayer to go over, see level.decorationKinds
        const d = { x, y, width, height, color, speed, options } //what it can keep between frames goes on here, like a path
        const drawKind = Object.hasOwn(level.decorationKinds, kind) ? level.decorationKinds[kind] : () => { }
        return {
            draw() {
                const view = ctx.getTransform() //skip it while it's off screen, what it draws past its box counts too, like tilted wires
                const pad = 50 + view.a * (Math.abs(options.tilt || 0) + (options.spread || 0) * (options.count || 0))
                if (!view.b && !view.c && (view.a * (x + width) + view.e < -pad || view.a * x + view.e > canvas.width + pad || view.d * (y + height) + view.f < -pad || view.d * y + view.f > canvas.height + pad)) return
                ctx.save()
                ctx.setLineDash([])
                drawKind(d, simulation.cycle * speed)
                ctx.restore()
            },
        }
    },
    pushBody(who, strength = 1, angle = 0, period = 0) { //call do() each cycle in level.custom, strength 1 is as strong as gravity for any size of body, angle is radians counterclockwise, 0 is right, with a period it's a sine wave that goes both ways, on a constraint it swings, a heavy enough block carries the player standing on it, see m.carryOnBlock()
        const x = Math.cos(angle)
        const y = -Math.sin(angle)
        return {
            do() {
                if (m.isTimeDilated) return
                const push = strength * who.mass * simulation.g * (period ? Math.sin(2 * Math.PI * simulation.cycle / period) : 1)
                who.force.x += x * push
                who.force.y += y * push
            },
        }
    },
    surface(who, type = "slippery") { //call do() in level.custom and draw() in level.customTopLayer, gives a map piece or block slippery (ice) or sticky (mud) footing for the player and blocks without changing player.js
        const isStanding = () => m.onGround && (m.standingOn === who || m.standingOn?.parent === who)
        const parts = who.parts && who.parts.length > 1 ? who.parts.slice(1) : [who]
        const targetFriction = type === "slippery" ? 0 : 1
        const applyFriction = () => { //Matter uses min(friction), so 0 makes blocks slide freely on it
            who.friction = who.frictionStatic = targetFriction
            for (let i = 0; i < parts.length; i++) parts[i].friction = parts[i].frictionStatic = targetFriction
        }
        applyFriction()
        return {
            do() {
                if (who.isOutOfMap || (who.classType === "body" && !body.includes(who))) return
                if (who.friction !== targetFriction) applyFriction() //Matter.Body.setStatic(who, true) resets friction to 1 when map joins the world
                if (isStanding()) {
                    const vx = m.side(player.velocity) //along whatever they're standing on, it could be a wall or ceiling in a gravity zone
                    let push = m.side(player.force)
                    if (type === "slippery") {
                        const maxSpeed = (m.Fx / player.mass) * simulation.delta * simulation.delta / 0.11 //matches normal groundControl() top walking speed
                        const isTurning = push * vx < 0
                        push *= isTurning ? 0.12 : 0.28 //hard to turn around on ice, low traction starting up too
                        if (Math.abs(vx) >= maxSpeed && push * vx > 0) push = 0 //never accelerate faster than normal walk speed on ice
                        m.setForce(push, m.down(player.force))
                        const clampedVx = Math.max(-maxSpeed, Math.min(maxSpeed, vx))
                        const slide = m.toWorld(clampedVx * 0.96, m.down(player.velocity) * 0.96) //cancels groundControl's 0.92 stop friction while keeping speed at or below normal max
                        m.moverX = slide.x
                        m.moverY = slide.y
                        const dir = m.walkDirection()
                        m.Vx = dir ? dir * Math.max(2, Math.abs(vx) * 0.5) : 0 //legs plant while coasting, push in the held direction while steering
                    } else if (type === "sticky") {
                        const down = m.down(player.force)
                        m.setForce(push * 0.55, down < 0 ? down * 0.85 : down) //slightly heavier jump off sticky surfaces
                        const whoVx = m.side(who.velocity)
                        m.setVelocity(whoVx + (vx - whoVx) * 0.78, m.down(player.velocity))
                    }
                }
                if (type === "sticky" && !m.isTimeDilated) { //Matter uses min(friction), so normal blocks (0.05) need explicit damping to stick
                    const hits = Matter.Query.collides(who, body)
                    for (let i = 0; i < hits.length; i++) {
                        const other = (hits[i].bodyA === who || hits[i].bodyA.parent === who ? hits[i].bodyB : hits[i].bodyA).parent
                        if (other === who || other.isStatic || other.isMover || other === m.holdingTarget) continue
                        if (!Matter.Detector.canCollide(who.collisionFilter, other.collisionFilter)) continue
                        Matter.Body.setVelocity(other, {
                            x: who.velocity.x + (other.velocity.x - who.velocity.x) * 0.78,
                            y: who.velocity.y + (other.velocity.y - who.velocity.y) * 0.88,
                        })
                        Matter.Body.setAngularVelocity(other, other.angularVelocity * 0.78)
                    }
                }
            },
            draw() {
                if (who.isOutOfMap || (who.classType === "body" && !body.includes(who))) return
                ctx.beginPath()
                for (let p = 0; p < parts.length; p++) {
                    const v = parts[p].vertices
                    if (!v.length) continue
                    ctx.moveTo(v[0].x, v[0].y)
                    for (let i = 1; i < v.length; i++) ctx.lineTo(v[i].x, v[i].y)
                    ctx.closePath()
                }
                if (type === "slippery") {
                    ctx.fillStyle = "rgba(150, 225, 255, 0.35)"
                    ctx.strokeStyle = "rgba(210, 245, 255, 0.7)"
                } else {
                    ctx.fillStyle = "rgba(110, 75, 45, 0.38)"
                    ctx.strokeStyle = "rgba(65, 42, 24, 0.55)"
                }
                ctx.lineWidth = 2
                ctx.fill()
                ctx.stroke()
            },
        }
    },
    //consider switching coordinate system to starting and ending points to make angled wind easier
    wind(x, y, width, height, velocity = { x: 10, y: 0 }, isFloat = false) {
        return {
            x: x,
            y: y,
            height: height,
            width: width,
            velocity: velocity,
            isFloat: isFloat,
            a: { x: x, y: y + height / 2 },
            b: { x: x + width, y: y + height / 2 },
            do() { //push the player, blocks, mobs, and power ups
                if (Matter.Query.rayAny([player], this.a, this.b, height)) {
                    //5 is normal player mass, so if player has more mass they are gonna go slower
                    player.force.x += this.velocity.x * 5 * (m.crouch ? 0.3 : 1) * (m.onGround ? 0.5 : 1)
                    player.force.y += this.velocity.y * 5 * (m.crouch ? 0.4 : 1)
                    if (this.isFloat) m.addGravity(-1.05)
                    if (player.speed > 30) Matter.Body.setVelocity(player, Vector.mult(player.velocity, 0.97));
                }
                let hit = Matter.Query.ray(body, this.a, this.b, height)
                for (let i = 0; i < hit.length; i++) {
                    hit[i].body.force.x += this.velocity.x * hit[i].body.mass
                    hit[i].body.force.y += this.velocity.y * hit[i].body.mass
                    if (this.isFloat) hit[i].body.force.y -= 1.05 * hit[i].body.mass * simulation.g
                    if (hit[i].body.speed > 30) Matter.Body.setVelocity(hit[i].body, Vector.mult(hit[i].body.velocity, 0.97));

                }
                hit = Matter.Query.ray(mob, this.a, this.b, height)
                for (let i = 0; i < hit.length; i++) {
                    hit[i].body.force.x += this.velocity.x * hit[i].body.mass * 0.5
                    hit[i].body.force.y += this.velocity.y * hit[i].body.mass * 0.5
                }
                hit = Matter.Query.ray(powerUp, this.a, this.b, height)
                for (let i = 0; i < hit.length; i++) {
                    hit[i].body.force.x += this.velocity.x * hit[i].body.mass * 1
                    hit[i].body.force.y += this.velocity.y * hit[i].body.mass * 1
                    if (this.isFloat) {
                        hit[i].body.force.y -= 1.08 * hit[i].body.mass * simulation.g
                        hit[i].body.force.x += 0.001 * (Math.random() - 0.5) * hit[i].body.mass
                    }
                }
            },
            draw() {
                //draw background of zone
                ctx.fillStyle = "rgba(0,0,155,0.05)"
                ctx.fillRect(this.x, this.y, this.width, this.height)

            },
            particles: [],
        }
    },
    traceBeam(start, look, domains, reflections = 0, isMirror = () => true, reflectLength = 5000) { //{ path, best }: a ray from start toward look through domains (vertexCollision's), mirrored off each edge it hits, up to reflections times, while isMirror(who), each bounce reaching reflectLength, path is start, each bounce, then where it stops, best is the last hit (who is null if it hit nothing), the player's laser does the same
        const path = [start]
        let end = look
        if (reflections > 0) { //a hair past look, so an end placed right on a wall still hits it and bounces
            const length = Math.hypot(end.x - start.x, end.y - start.y)
            if (length) end = { x: end.x + 2 * (end.x - start.x) / length, y: end.y + 2 * (end.y - start.y) / length }
        }
        for (let i = 0; ; i++) {
            const from = path[path.length - 1]
            const best = vertexCollision(from, end, domains, i ? 0.0001 : 0) //a bounce doesn't hit the edge it starts on
            if (best.dist2 === Infinity) {
                path.push(end)
                return { path, best }
            }
            const hit = { x: best.x, y: best.y }
            path.push(hit)
            if (i >= reflections || !isMirror(best.who)) return { path, best }
            const nx = best.v2.y - best.v1.y //the edge's normal, mirror the beam across it
            const ny = best.v1.x - best.v2.x
            const n2 = nx * nx + ny * ny
            if (!n2) return { path, best }
            const dx = hit.x - from.x
            const dy = hit.y - from.y
            const k = 2 * (dx * nx + dy * ny) / n2
            const rx = dx - k * nx
            const ry = dy - k * ny
            const r = Math.hypot(rx, ry) || 1
            end = { x: hit.x + reflectLength * rx / r, y: hit.y + reflectLength * ry / r }
        }
    },
    laser(p1, p2, damage = 0.12, color = "#f00") {
        return {
            isOn: true,
            position: p1,
            look: p2,
            color: color,
            isArc: false, //set it for electricity instead of a beam, it hits a little wider, see hitsPlayer()
            arcHitWidth: 24, //a beam is one thin ray
            reflections: 0, //times it bounces off the map and blocks, like the player's laser, not off the player
            reflectLength: 5000, //how far each bounce reaches
            trace(isPlayerBlocking = !m.isCloak) { //{ path, best }: the beam from position, a point at each bounce, then where it stops, best is the last vertexCollision(), its who is the player when it stops on them
                return level.traceBeam(this.position, this.look, isPlayerBlocking ? [map, body, [playerBody, playerHead]] : [map, body], this.reflections, who => who !== playerBody && who !== playerHead, this.reflectLength)
            },
            hitsPlayer({ path, best }) {
                if (best.who === playerBody || best.who === playerHead) return true
                if (!this.isArc || m.isCloak) return false
                for (let i = 1; i < path.length; i++) { //only tests the player, a beam's vertexCollision() tests every body
                    if (Matter.Query.rayAny([player], path[i - 1], path[i], this.arcHitWidth)) return true
                }
                return false
            },
            hitSpot({ best }) { //where the damage shows, an arc can touch the player without its middle hitting
                return best.who === playerBody || best.who === playerHead ? best : player.position
            },
            hurtPlayer(trace) {
                const spot = this.hitSpot(trace)
                m.immuneCycle = m.cycle + m.collisionImmuneCycles + 60; //player is immune to damage for an extra second
                const dmg = damage * spawn.dmgToPlayerByLevelsCleared();
                m.takeDamage(dmg);
                simulation.drawList.push({ //add dmg to draw queue
                    x: spot.x,
                    y: spot.y,
                    radius: dmg * 1500,
                    color: "rgba(255,0,0,0.5)",
                    time: 20
                });
            },
            drawArc(path) { //jumps around its line every frame, about as wide as a beam, a see through stroke then a thin one, not a shadow
                ctx.beginPath()
                ctx.moveTo(path[0].x, path[0].y)
                for (let p = 1; p < path.length; p++) {
                    const start = path[p - 1]
                    const end = path[p]
                    const dx = end.x - start.x
                    const dy = end.y - start.y
                    const length = Math.hypot(dx, dy)
                    if (!length) continue
                    const segments = Math.max(2, Math.min(24, Math.round(length / 28)))
                    for (let i = 1; i < segments; i++) {
                        const jump = (Math.random() - 0.5) * 16 / length
                        ctx.lineTo(start.x + dx * i / segments - dy * jump, start.y + dy * i / segments + dx * jump)
                    }
                    ctx.lineTo(end.x, end.y)
                }
                ctx.strokeStyle = this.color
                ctx.globalAlpha = 0.3
                ctx.lineWidth = 7
                ctx.stroke()
                ctx.globalAlpha = 1
                ctx.lineWidth = 2.5
                ctx.stroke()
            },
            drawPath(path) { //strokes with whatever style is set
                ctx.beginPath();
                ctx.moveTo(path[0].x, path[0].y);
                for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
                ctx.stroke();
            },
            query() {
                if (!m.isTimeDilated) {
                    const trace = this.trace()
                    if (m.immuneCycle < m.cycle && this.hitsPlayer(trace)) this.hurtPlayer(trace)
                    if (this.isArc) {
                        this.drawArc(trace.path)
                        return
                    }
                    ctx.strokeStyle = this.color;
                    ctx.lineWidth = 5;
                    ctx.setLineDash([50 + 200 * Math.random(), 50 * Math.random()]);
                    this.drawPath(trace.path)
                    ctx.setLineDash([]);
                }
            },
            track(speed = 0.02, range = 1500, reach = Math.PI, isReset = false) { //run before query(), turns look around position toward the player, speed radians a frame, only while it sees them: in range, not cloaked, no map or block between, when it loses them it holds still, reach is radians each way from where it first pointed that it can turn, Math.PI is all the way around, it keeps its length, isReset turns it back to where it first pointed while it can't see the player or they're outside its reach
                if (m.isTimeDilated) return
                if (this.trackRest === undefined) {
                    this.trackRest = Math.atan2(this.look.y - this.position.y, this.look.x - this.position.x)
                    this.trackLength = Math.hypot(this.look.x - this.position.x, this.look.y - this.position.y)
                    this.trackTurn = 0 //radians from trackRest
                }
                const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)) //-PI to PI
                const dx = player.position.x - this.position.x
                const dy = player.position.y - this.position.y
                const isSeen = !m.isCloak && dx * dx + dy * dy < range * range && !Matter.Query.rayAny(map, this.position, player.position) && !Matter.Query.rayAny(body, this.position, player.position)
                const want = wrap(Math.atan2(dy, dx) - this.trackRest)
                if (isReset && (!isSeen || Math.abs(want) > reach)) { //back to where it first pointed, the way it came
                    this.trackTurn -= Math.max(-speed, Math.min(speed, this.trackTurn))
                } else if (isSeen) {
                    if (reach >= Math.PI) { //all the way around, the short way
                        this.trackTurn = wrap(this.trackTurn + Math.max(-speed, Math.min(speed, wrap(want - this.trackTurn))))
                    } else { //stays inside its reach, never turning through the side it can't point
                        const goal = Math.max(-reach, Math.min(reach, want))
                        this.trackTurn += Math.max(-speed, Math.min(speed, goal - this.trackTurn))
                    }
                }
                const angle = this.trackRest + this.trackTurn
                this.look = { x: this.position.x + this.trackLength * Math.cos(angle), y: this.position.y + this.trackLength * Math.sin(angle) }
            },
            countDown: 0,
            countTotal: 690,
            countDelay: 630,
            motionQuery() {
                if (!m.isTimeDilated) {
                    const trace = this.trace()
                    if (this.countDown === 0) {
                        if (this.hitsPlayer(trace)) this.countDown = this.countTotal // hitting player
                        ctx.strokeStyle = `rgba(255,255,255,0.4)`;
                        ctx.lineWidth = 8 + 3 * Math.sin(simulation.cycle * 0.3);
                    } else if (this.countDown > this.countDelay) {
                        ctx.strokeStyle = `rgba(255,255,255,0.8)`;
                        ctx.lineWidth = 11;
                        this.countDown--
                    } else {
                        this.countDown--
                        if (m.immuneCycle < m.cycle && this.hitsPlayer(trace)) this.hurtPlayer(trace)
                        if (this.isArc) {
                            this.drawArc(trace.path)
                            return
                        }
                        ctx.strokeStyle = this.color;
                        ctx.lineWidth = 5;
                        ctx.setLineDash([50 + 200 * Math.random(), 50 * Math.random()]);
                    }
                    this.drawPath(trace.path)
                    ctx.setLineDash([]);
                }
            },
        }
    },
    tripwire(p1, p2, who = "player", isStaysOn = false) { //a beam that's on (isOn) while who breaks it, "player", "body", "mob", or several like "player body", run query() each cycle, it bounces off the map reflections times, anything else stops it, a cloaked player doesn't break it, isStaysOn stays on once broken, isVisible false hides it from the player, color and lineWidth are how it looks while off, on it's brighter and twice as wide
        const names = who.split(" ")
        return {
            isOn: false,
            position: p1,
            look: p2,
            who: names,
            isStaysOn,
            isVisible: true,
            color: "#ff3c3c",
            lineWidth: 1.5,
            reflections: 0,
            reflectLength: 5000,
            path: [p1, p2], //the beam last cycle
            breaks(body) { //body is one who breaks it
                if (body === playerBody || body === playerHead) return this.who.includes("player")
                if (body.classType === "body") return this.who.includes("body")
                return !!body.alive && !body.shield && !body.isMobBullet && body.collisionFilter.category !== cat.mobBullet && body.collisionFilter.mask !== 0 && this.who.includes("mob")
            },
            query() {
                if (!m.isTimeDilated && !(this.isStaysOn && this.isOn)) {
                    const solidMobs = mob.filter(who => who.alive && !who.shield && !who.isMobBullet && who.collisionFilter.category !== cat.mobBullet && who.collisionFilter.mask !== 0)
                    const { path, best } = level.traceBeam(this.position, this.look, m.isCloak ? [map, body, solidMobs] : [map, body, solidMobs, [playerBody, playerHead]], this.reflections, body => map.includes(body), this.reflectLength)
                    this.path = path
                    this.isOn = !!best.who && this.breaks(best.who)
                }
                if (!this.isVisible) return
                ctx.beginPath()
                ctx.moveTo(this.path[0].x, this.path[0].y)
                for (let i = 1; i < this.path.length; i++) ctx.lineTo(this.path[i].x, this.path[i].y)
                ctx.strokeStyle = this.color
                ctx.globalAlpha = this.isOn ? 0.7 : 0.25
                ctx.lineWidth = this.isOn ? 2 * this.lineWidth : this.lineWidth
                ctx.stroke()
                ctx.globalAlpha = 1
            },
        }
    },
    fizzler(p1, p2, width = 25) { //width is how wide the line that deletes blocks is
        return {
            isOn: true,
            position: p1,
            look: p2,
            width: width,
            query() {
                if (this.isOn && !m.isTimeDilated) {
                    const hits = Matter.Query.ray(body, this.position, this.look, this.width)
                    for (let i = hits.length - 1; i > -1; i--) {
                        const what = hits[i].bodyA
                        if (!what.isInvulnerable && !what.isNotHoldable && !what.isImmutable) {
                            simulation.drawList.push({ x: what.position.x, y: what.position.y, radius: 11, color: "rgba(0,160,255,0.7)", time: 10 });
                            if (what === m.holdingTarget) m.drop()
                            const index = body.indexOf(what)
                            if (index !== -1) body.splice(index, 1)
                            Matter.Composite.remove(engine.world, what);
                        }
                    }
                    //draw
                    ctx.beginPath();
                    ctx.moveTo(this.position.x, this.position.y);
                    ctx.lineTo(this.look.x, this.look.y);
                    // ctx.strokeStyle = "rgba(50,200,255,0.3)";
                    // ctx.lineWidth = 2 + 5 * Math.random()
                    // ctx.stroke();
                    ctx.strokeStyle = "rgba(50,160,255,0.17)";
                    ctx.lineWidth = this.width + 10 + this.width * Math.random() * Math.random(); //35 to 60 at the usual width of 25
                    ctx.stroke();

                    //draw random dots in the path
                    if (Math.random() < 0.05) {
                        const r = Math.random();
                        const spread = this.width + 35 //60 at the usual width of 25
                        const where = {
                            x: this.position.x + r * (this.look.x - this.position.x) + spread * (Math.random() - 0.5),
                            y: this.position.y + r * (this.look.y - this.position.y) + spread * (Math.random() - 0.5)
                        };
                        simulation.drawList.push({ x: where.x, y: where.y, radius: 6, color: "rgba(0,160,255,0.7)", time: 5 });
                    }
                }
            },
        }
    },
    oneWaySurfaces: new Map(), //only populated by oneWay(), no body collision filters are changed
    watchOneWay(platform, passing) {
        const surfaces = level.oneWaySurfaces
        surfaces.set(platform, passing)
        if (surfaces.size !== 1) return
        const update = pairs => {
            for (const pair of pairs) {
                const a = pair.bodyA.parent, b = pair.bodyB.parent
                const fromA = surfaces.get(a), fromB = surfaces.get(b)
                if (!fromA && !fromB) continue
                pair.isSensor = pair.bodyA.isSensor || pair.bodyB.isSensor || !!(fromA?.has(b) || fromB?.has(a))
            }
        }
        const start = event => update(event.pairs) //new pairs, before Matter resolves them
        const before = () => {
            const present = new Set(composite)
            for (const surface of surfaces.keys()) if (!present.has(surface)) surfaces.delete(surface)
            if (!surfaces.size) { //clearMap removed the last platform, ordinary levels keep no listener
                Matter.Events.off(engine, "beforeUpdate", before)
                Matter.Events.off(engine, "collisionStart", start)
                return
            }
            update(engine.pairs.list) //ongoing pairs, before the next physics step
        }
        Matter.Events.on(engine, "collisionStart", start)
        Matter.Events.on(engine, "beforeUpdate", before)
    },
    oneWay(x, y, width, height = 20, angle = Math.PI / 2) { //platform the player, blocks, mobs, and power ups go through from behind and land on from the front, angle is the way its front faces, counterclockwise like boost, Math.PI / 2 is up, hold down on it to drop through, run query() and draw() in level.custom
        //the player goes through by the platform taking cat.player out of its own mask, so each platform of a ladder lets the player through or not on its own
        //blocks, mobs, and power ups pass through only this platform via per-pair sensors, so overlapping platforms and original collision groups stay independent
        const center = { x: x + width / 2, y: y + height / 2 }
        const platform = composite[composite.length] = Bodies.rectangle(center.x, center.y, width, height, {
            angle: Math.PI / 2 - angle, //Matter turns clockwise, its front starts facing up
            collisionFilter: {
                category: cat.map,
                mask: cat.player | cat.body | cat.powerUp | cat.mob //bullets go through both ways
            },
            isNonStick: true,
            friction: 0.1,
        });
        Matter.Body.setStatic(platform, true);
        Composite.add(engine.world, platform);
        const front = { x: Math.cos(angle), y: -Math.sin(angle) } //out of the side things land on
        const face = height / 2 //how far the front is from the center
        const depth = who => { //how far a body's nearest and farthest points are in front of the center
            let min = Infinity, max = -Infinity
            const v = who.vertices
            for (let i = 0; i < v.length; i++) {
                const d = (v[i].x - center.x) * front.x + (v[i].y - center.y) * front.y
                if (d < min) min = d
                if (d > max) max = d
            }
            return { min, max }
        }
        const passing = new Set() //bodies going through right now
        level.watchOneWay(platform, passing)
        const reach = 40 //how far around the platform to look, so things coming toward it get through before they hit it
        const region = { min: { x: platform.bounds.min.x - reach, y: platform.bounds.min.y - reach }, max: { x: platform.bounds.max.x + reach, y: platform.bounds.max.y + reach } }
        const pass = who => {
            passing.add(who)
            if (who === player) {
                platform.collisionFilter.mask &= ~cat.player
            }
        }
        const stopPassing = who => {
            passing.delete(who)
            if (who === player) {
                platform.collisionFilter.mask |= cat.player
            }
        }
        const toward = who => who.velocity.x * front.x + who.velocity.y * front.y //moving out its front
        let dropCycle = 0 //the player dropped through until this cycle
        const seenCycle = new WeakMap() //the last cycle each body was near it
        return {
            platform,
            query() {
                //what each body near it should do: all of it behind the front and touching, it goes through, it can't be standing on it, like a head poking up into the next platform of a ladder
                //partly in front, it keeps going through if it was, until it's all the way in front, or it lands, decided when it first comes near, landing sinks in a little over a few cycles
                const seen = new Set()
                const decide = who => {
                    seen.add(who)
                    const isNew = seenCycle.get(who) !== simulation.cycle - 1
                    seenCycle.set(who, simulation.cycle)
                    const d = depth(who)
                    let isThrough
                    if (who === player && dropCycle > simulation.cycle) {
                        isThrough = true
                    } else if (d.max <= face + 1) {
                        const margin = 5 + who.speed //touching, or will be next cycle
                        isThrough = who.bounds.min.x < platform.bounds.max.x + margin && who.bounds.max.x > platform.bounds.min.x - margin && who.bounds.min.y < platform.bounds.max.y + margin && who.bounds.max.y > platform.bounds.min.y - margin
                    } else if (passing.has(who)) {
                        isThrough = d.min <= face - 1
                    } else {
                        isThrough = isNew && d.min - toward(who) < face - 10 //it was behind the front last cycle, it came through fast
                    }
                    if (isThrough) pass(who)
                    else stopPassing(who)
                }
                if (Matter.Bounds.overlaps(player.bounds, region)) {
                    if (input.down && m.onGround && m.standingOn === platform && !passing.has(player)) dropCycle = simulation.cycle + 15
                    decide(player)
                }
                const lists = [body, mob, powerUp]
                for (let i = 0; i < lists.length; i++) {
                    const near = Matter.Query.region(lists[i], region)
                    for (let j = 0; j < near.length; j++) decide(near[j])
                }
                for (const who of passing) if (!seen.has(who)) stopPassing(who) //out of reach
            },
            draw() {
                ctx.save()
                ctx.translate(center.x, center.y)
                ctx.rotate(platform.angle)
                ctx.fillStyle = "rgba(68,68,68,0.45)"
                ctx.fillRect(-width / 2, -height / 2, width, height)
                ctx.fillStyle = color.map
                ctx.fillRect(-width / 2, -height / 2, width, Math.min(5, height)) //the side things land on
                ctx.restore()
            },
            remove() { //the next physics step retires the removed platform and its watcher
                for (const who of passing) stopPassing(who)
            },
        }
    },
    sawTeeth(radius, teeth, depth = 0.78) { //a ring of slanted saw teeth, depth is how far in the gaps go
        const path = new Path2D()
        for (let i = 0; i < teeth; i++) {
            const angle = i * 2 * Math.PI / teeth
            const back = angle - 0.8 * 2 * Math.PI / teeth
            path.lineTo(depth * radius * Math.cos(back), depth * radius * Math.sin(back))
            path.lineTo(radius * Math.cos(angle), radius * Math.sin(angle))
        }
        path.closePath()
        return path
    },
    buzzsawLooks: { //how a buzzsaw draws, ctx is at its middle, saw.angle is its spin, saw.isOn is false while a link stops it, saw.shape(key, make) makes a Path2D once
        blade(saw) { //a gray saw blade
            const r = saw.radius
            const blade = saw.shape("blade", () => level.sawTeeth(r, Math.max(8, Math.round(r / 3.5))))
            ctx.rotate(saw.angle)
            ctx.fillStyle = saw.isOn ? "#555" : "#888"
            ctx.fill(blade)
            ctx.lineWidth = 2
            ctx.strokeStyle = "#000"
            ctx.stroke(blade)
        },
        rotor(saw) { //fast fan blades with no guard, they reach its edge
            const r = saw.radius
            ctx.beginPath()
            ctx.arc(0, 0, r, 0, 2 * Math.PI)
            ctx.fillStyle = saw.isOn ? "rgba(0,0,0,0.1)" : "rgba(0,0,0,0.04)" //the blur of the blades
            ctx.fill()
            const blades = saw.shape("rotor", () => {
                const path = new Path2D()
                for (let i = 0; i < 3; i++) {
                    const a = i * 2 * Math.PI / 3
                    const c = Math.cos(a), s = Math.sin(a)
                    const at = (along, side) => [along * c - side * s, along * s + side * c]
                    path.moveTo(...at(0.15 * r, -0.1 * r))
                    path.quadraticCurveTo(...at(0.65 * r, -0.34 * r), ...at(0.98 * r, -0.14 * r)) //the tips reach its edge, where it hurts
                    path.lineTo(...at(0.99 * r, 0.06 * r))
                    path.quadraticCurveTo(...at(0.55 * r, 0.04 * r), ...at(0.15 * r, 0.1 * r))
                    path.closePath()
                }
                return path
            })
            ctx.rotate(3 * saw.angle)
            ctx.fillStyle = saw.isOn ? "#555" : "#999"
            ctx.fill(blades)
            ctx.lineWidth = 1.5
            ctx.stroke(blades)
            ctx.beginPath()
            ctx.arc(0, 0, 0.2 * r, 0, 2 * Math.PI)
            ctx.fillStyle = "#222"
            ctx.fill()
        },
        spikes(saw) { //a spiked mine with a blinking light
            const r = saw.radius
            const mine = saw.shape("spikes", () => {
                const path = new Path2D()
                const spikes = Math.max(8, Math.round(r / 5))
                for (let i = 0; i < spikes; i++) {
                    const a = i * 2 * Math.PI / spikes
                    const w = 0.35 * Math.PI / spikes
                    path.lineTo(0.55 * r * Math.cos(a - w), 0.55 * r * Math.sin(a - w))
                    path.lineTo(r * Math.cos(a), r * Math.sin(a))
                    path.lineTo(0.55 * r * Math.cos(a + w), 0.55 * r * Math.sin(a + w))
                    path.arc(0, 0, 0.55 * r, a + w, a + 2 * Math.PI / spikes - w)
                }
                path.closePath()
                return path
            })
            ctx.rotate(saw.angle)
            ctx.fillStyle = saw.isOn ? "#444" : "#888"
            ctx.fill(mine)
            ctx.lineWidth = 2
            ctx.strokeStyle = "#000"
            ctx.stroke(mine)
            ctx.beginPath()
            ctx.arc(0, 0, 0.18 * r, 0, 2 * Math.PI)
            ctx.fillStyle = saw.isOn ? `rgba(255,0,0,${0.5 + 0.5 * Math.sin(m.cycle * 0.15)})` : "#555"
            ctx.fill()
            ctx.stroke()
        },
        plasma(saw) { //a flickering ball of magenta plasma
            const r = saw.radius
            const glow = saw.isOn ? 1 : 0.35
            ctx.beginPath()
            ctx.arc(0, 0, r, 0, 2 * Math.PI)
            ctx.fillStyle = `rgba(255,0,255,${0.12 * glow})`
            ctx.fill()
            ctx.beginPath()
            const bumps = 18
            for (let i = 0; i < bumps; i++) { //a lumpy edge that changes every frame
                const a = saw.angle + i * 2 * Math.PI / bumps
                const rr = r * (saw.isOn ? 0.68 + 0.22 * Math.random() : 0.75)
                ctx.lineTo(rr * Math.cos(a), rr * Math.sin(a))
            }
            ctx.closePath()
            ctx.fillStyle = `rgba(255,0,255,${0.35 * glow})`
            ctx.fill()
            ctx.beginPath()
            ctx.arc(0, 0, 0.4 * r, 0, 2 * Math.PI)
            ctx.fillStyle = `rgba(255,200,255,${0.9 * glow})`
            ctx.fill()
        },
        tesla(saw) { //a metal ball throwing arcs of electricity
            const r = saw.radius
            if (saw.isOn) {
                ctx.strokeStyle = "rgb(0,170,255)"
                ctx.lineWidth = Math.max(3, 0.07 * r)
                ctx.lineJoin = "round"
                ctx.beginPath()
                for (let i = 0; i < 5; i++) { //jagged bolts out to the edge, new every frame
                    const a = (i + 0.7 * Math.random()) * 2 * Math.PI / 5 //spread around, a little different each frame
                    ctx.moveTo(0.3 * r * Math.cos(a), 0.3 * r * Math.sin(a))
                    for (let step = 1; step <= 4; step++) {
                        const along = r * (0.3 + 0.7 * step / 4)
                        const bend = a + (step < 4 ? 0.5 * (Math.random() - 0.5) : 0)
                        ctx.lineTo(along * Math.cos(bend), along * Math.sin(bend))
                    }
                }
                ctx.stroke()
                ctx.beginPath()
                ctx.arc(0, 0, r, 0, 2 * Math.PI)
                ctx.lineWidth = 1
                ctx.strokeStyle = "rgba(0,200,255,0.3)"
                ctx.stroke()
            }
            ctx.beginPath()
            ctx.arc(0, 0, 0.32 * r, 0, 2 * Math.PI)
            ctx.fillStyle = saw.isOn ? "#444" : "#888"
            ctx.fill()
            ctx.lineWidth = 2
            ctx.strokeStyle = "#000"
            ctx.stroke()
            ctx.beginPath()
            ctx.arc(-0.1 * r, -0.1 * r, 0.08 * r, 0, 2 * Math.PI) //a shine
            ctx.fillStyle = "rgba(255,255,255,0.5)"
            ctx.fill()
        },
        vortex(saw) { //a dark swirl, like a small black hole
            const r = saw.radius
            ctx.beginPath()
            ctx.arc(0, 0, r, 0, 2 * Math.PI)
            ctx.fillStyle = "rgba(0,0,0,0.07)"
            ctx.fill()
            const arms = saw.shape("vortex", () => {
                const path = new Path2D()
                for (let k = 0; k < 4; k++) {
                    for (let t = 0; t <= 1.001; t += 0.1) {
                        const a = k * Math.PI / 2 + 2.6 * t
                        const rr = r * (0.28 + 0.72 * t)
                        if (t === 0) path.moveTo(rr * Math.cos(a), rr * Math.sin(a))
                        else path.lineTo(rr * Math.cos(a), rr * Math.sin(a))
                    }
                }
                return path
            })
            ctx.rotate(-2 * saw.angle)
            ctx.lineWidth = Math.max(2, 0.08 * r)
            ctx.strokeStyle = saw.isOn ? "rgba(0,0,0,0.5)" : "rgba(0,0,0,0.2)"
            ctx.stroke(arms)
            ctx.beginPath()
            ctx.arc(0, 0, 0.3 * r, 0, 2 * Math.PI)
            ctx.fillStyle = saw.isOn ? "#000" : "#555"
            ctx.fill()
        },
        field(saw) { //a field emitter's bubble, a hexagon core with arcs of energy around it
            const r = saw.radius
            const glow = saw.isOn ? 1 : 0.4
            ctx.beginPath()
            ctx.arc(0, 0, r, 0, 2 * Math.PI)
            ctx.fillStyle = `rgba(110,170,200,${0.2 * glow})`
            ctx.fill()
            ctx.lineWidth = Math.max(3, 0.1 * r)
            ctx.strokeStyle = `rgba(110,170,200,${0.8 * glow})`
            ctx.beginPath()
            for (let i = 0; i < 3; i++) {
                const a = saw.angle + i * 2 * Math.PI / 3
                ctx.moveTo(0.88 * r * Math.cos(a), 0.88 * r * Math.sin(a))
                ctx.arc(0, 0, 0.88 * r, a, a + 1.2)
            }
            ctx.stroke()
            ctx.rotate(-saw.angle)
            ctx.beginPath()
            for (let i = 0; i < 6; i++) ctx.lineTo(0.35 * r * Math.cos(i * Math.PI / 3), 0.35 * r * Math.sin(i * Math.PI / 3))
            ctx.closePath()
            ctx.fillStyle = saw.isOn ? "#333" : "#888"
            ctx.fill()
            ctx.lineWidth = 2
            ctx.strokeStyle = "#000"
            ctx.stroke()
        },
        laser(saw) { //a turret sweeping red beams out to its edge
            const r = saw.radius
            ctx.rotate(saw.angle)
            if (saw.isOn) {
                ctx.beginPath()
                for (let i = 0; i < 3; i++) {
                    const a = i * 2 * Math.PI / 3
                    ctx.moveTo(0.4 * r * Math.cos(a), 0.4 * r * Math.sin(a))
                    ctx.lineTo(r * Math.cos(a), r * Math.sin(a))
                }
                ctx.lineWidth = 2
                ctx.strokeStyle = "rgb(255,0,0)"
                ctx.stroke()
            }
            ctx.beginPath()
            for (let i = 0; i < 3; i++) { //a rounded triangle housing with an emitter at each corner
                const a = i * 2 * Math.PI / 3
                ctx.lineTo(0.45 * r * Math.cos(a), 0.45 * r * Math.sin(a))
                ctx.lineTo(0.3 * r * Math.cos(a + Math.PI / 3), 0.3 * r * Math.sin(a + Math.PI / 3))
            }
            ctx.closePath()
            ctx.fillStyle = saw.isOn ? "#444" : "#888"
            ctx.fill()
            ctx.lineWidth = 2
            ctx.strokeStyle = "#000"
            ctx.stroke()
            ctx.beginPath()
            ctx.arc(0, 0, 0.1 * r, 0, 2 * Math.PI)
            ctx.fillStyle = saw.isOn ? "rgb(255,0,0)" : "#555"
            ctx.fill()
        },
    },
    pathFollower(points, isLoop = false, start = 0) { //a spot that rides back and forth along points, [[x, y], ...], or around and around with isLoop, one point stays put, start is how far along it starts, travel(speed) moves it, for level.buzzsaw and level.train
        const route = isLoop && points.length > 2 ? [...points, points[0]] : points
        const lengths = [0] //how far along the route each point is
        for (let i = 1; i < route.length; i++) lengths.push(lengths[i - 1] + Math.hypot(route[i][0] - route[i - 1][0], route[i][1] - route[i - 1][1]))
        const total = lengths[lengths.length - 1]
        let segment = 0 //the part of the route it's on, it only moves a little each cycle
        const follower = {
            position: { x: route[0][0], y: route[0][1] },
            total, //the route's length
            along: 0, //how far along the route it is
            direction: 1, //-1 on its way back
            moveTo(along) {
                this.along = along
                while (segment < route.length - 2 && lengths[segment + 1] < along) segment++
                while (segment > 0 && lengths[segment] > along) segment--
                const next = Math.min(segment + 1, route.length - 1)
                const t = (along - lengths[segment]) / (lengths[next] - lengths[segment] || 1)
                this.position.x = route[segment][0] + t * (route[next][0] - route[segment][0])
                this.position.y = route[segment][1] + t * (route[next][1] - route[segment][1])
            },
            travel(speed) {
                if (!total) return
                let along = this.along + this.direction * speed
                if (isLoop) {
                    along = (along % total + total) % total
                } else if (along > total) {
                    along = Math.max(0, 2 * total - along)
                    this.direction = -1
                } else if (along < 0) {
                    along = Math.min(total, -along)
                    this.direction = 1
                }
                this.moveTo(along)
            },
        }
        follower.moveTo(Math.max(0, Math.min(total, start)))
        return follower
    },
    mapEdgeGeometry: (() => { //pure-math helpers on the global map array for mapEdgeFollower and mapHorizontalFollower
        const EPS = 0.5
        const polygonWinding = verts => {
            let area = 0
            for (let i = 0; i < verts.length; i++) {
                const a = verts[i]
                const b = verts[(i + 1) % verts.length]
                area += a.x * b.y - b.x * a.y
            }
            return area >= 0 ? 1 : -1
        }
        const edgeInfo = (body, i, dir = 1) => {
            const verts = body.vertices
            const w = polygonWinding(verts)
            const a = verts[i]
            const b = verts[(i + 1) % verts.length]
            const dx = b.x - a.x
            const dy = b.y - a.y
            const len = Math.hypot(dx, dy)
            const step = dir * w
            const start = step > 0 ? a : b
            const end = step > 0 ? b : a
            const nx = len ? w * (dy / len) : 0
            const ny = len ? -w * (dx / len) : 0
            return { a, b, start, end, dx, dy, len, nx, ny, step }
        }
        const pointInBody = (x, y, body) => {
            const verts = body.vertices
            if (!verts || verts.length < 3) return false
            if (body.bounds && (x < body.bounds.min.x - 1e-6 || x > body.bounds.max.x + 1e-6 || y < body.bounds.min.y - 1e-6 || y > body.bounds.max.y + 1e-6)) return false
            const w = polygonWinding(verts)
            for (let i = 0; i < verts.length; i++) {
                const a = verts[i]
                const b = verts[(i + 1) % verts.length]
                if (((b.x - a.x) * (y - a.y) - (b.y - a.y) * (x - a.x)) * w < -1e-6) return false
            }
            return true
        }
        const pointInMap = (x, y, excludeBody = null) => {
            if (typeof map === "undefined" || !map.length) return null
            for (const body of map) {
                if (body === excludeBody) continue
                if (pointInBody(x, y, body)) return body
            }
            return null
        }
        const projectToEdge = (x, y, a, b) => {
            const dx = b.x - a.x
            const dy = b.y - a.y
            const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)))
            return { x: a.x + t * dx, y: a.y + t * dy }
        }
        const raycastBody = (body, a, b, isEntering = true) => {
            const verts = body.vertices
            if (!verts || verts.length < 3) return null
            const rx = b.x - a.x
            const ry = b.y - a.y
            const minX = Math.min(a.x, b.x) - 1e-3
            const maxX = Math.max(a.x, b.x) + 1e-3
            const minY = Math.min(a.y, b.y) - 1e-3
            const maxY = Math.max(a.y, b.y) + 1e-3
            if (body.bounds && (maxX < body.bounds.min.x || minX > body.bounds.max.x || maxY < body.bounds.min.y || minY > body.bounds.max.y)) return null
            const w = polygonWinding(verts)
            let best = null
            for (let i = 0; i < verts.length; i++) {
                const p1 = verts[i]
                const p2 = verts[(i + 1) % verts.length]
                const ex = p2.x - p1.x
                const ey = p2.y - p1.y
                const len = Math.hypot(ex, ey)
                if (len < 1e-9) continue
                const nx = w * (ey / len)
                const ny = -w * (ex / len)
                const dot = rx * nx + ry * ny
                if (isEntering ? dot >= -1e-9 : dot <= 1e-9) continue
                const denom = rx * ey - ry * ex
                if (Math.abs(denom) < 1e-9) continue
                const ox = p1.x - a.x
                const oy = p1.y - a.y
                const t = (ox * ey - oy * ex) / denom
                const u = (ox * ry - oy * rx) / denom
                if (t < -1e-6 || t > 1 + 1e-6 || u < -1e-6 || u > 1 + 1e-6) continue
                const tc = Math.max(0, Math.min(1, t))
                if (!best || tc < best.t) {
                    best = { body, edge: i, a: p1, b: p2, t: tc, u: Math.max(0, Math.min(1, u)), x: a.x + tc * rx, y: a.y + tc * ry, nx, ny }
                }
            }
            return best
        }
        const raycastMap = (a, b, excludeBody = null, isEntering = true) => {
            if (typeof map === "undefined" || !map.length) return null
            let best = null
            for (const body of map) {
                if (body === excludeBody) continue
                const hit = raycastBody(body, a, b, isEntering)
                if (hit && (!best || hit.t < best.t)) best = hit
            }
            return best
        }
        const closestEdgePoint = (x, y, filter = null) => {
            if (typeof map === "undefined" || !map.length) return null
            let best = null
            let fallback = null
            for (const body of map) {
                const verts = body.vertices
                if (!verts || verts.length < 3) continue
                for (let i = 0; i < verts.length; i++) {
                    const info = edgeInfo(body, i, 1)
                    if (info.len < 1e-9) continue
                    const pt = projectToEdge(x, y, info.a, info.b)
                    const dist = Math.hypot(x - pt.x, y - pt.y)
                    if (pointInMap(pt.x + info.nx * EPS, pt.y + info.ny * EPS, body)) continue
                    const cand = { body, edge: i, pt, info, dist }
                    if (!fallback || dist < fallback.dist) fallback = cand
                    if (filter && !filter(info, pt)) continue
                    if (!best || dist < best.dist) best = cand
                }
            }
            return best || (filter ? null : fallback)
        }
        return { EPS, edgeInfo, pointInMap, projectToEdge, raycastBody, raycastMap, closestEdgePoint }
    })(),
    mapEdgeFollower(x, y, direction = 1) { //a spot that walks around the outside edge of the map, crossing touching pieces and turning into corners, for level.buzzsaw
        const { EPS, edgeInfo, projectToEdge, raycastMap, closestEdgePoint } = level.mapEdgeGeometry
        let dir = direction < 0 ? -1 : 1
        let body = null
        let edge = 0
        let attached = false
        const position = { x, y }
        const normal = { x: 0, y: -1 }
        const updateNormal = () => {
            if (!body) return
            const info = edgeInfo(body, edge, dir)
            normal.x = info.nx
            normal.y = info.ny
        }
        const follower = {
            position,
            normal,
            direction: dir,
            get body() { return body },
            reverse() {
                dir = -dir
                follower.direction = dir
            },
            snap(fromX = position.x, fromY = position.y) {
                const hit = closestEdgePoint(fromX, fromY)
                if (!hit) {
                    attached = false
                    body = null
                    return false
                }
                body = hit.body
                edge = hit.edge
                position.x = hit.pt.x
                position.y = hit.pt.y
                attached = true
                updateNormal()
                return true
            },
            travel(speed) {
                if (!(speed > 0) || typeof map === "undefined" || !map.length) return
                if (!attached || !map.includes(body)) {
                    if (!this.snap(position.x, position.y)) return
                }
                let rem = speed
                let steps = 0
                while (rem > 1e-4 && steps++ < 32) {
                    const info = edgeInfo(body, edge, dir)
                    if (info.len < 1e-9) {
                        edge = (edge + info.step + body.vertices.length) % body.vertices.length
                        continue
                    }
                    const ux = (info.end.x - info.start.x) / info.len
                    const uy = (info.end.y - info.start.y) / info.len
                    const distToEnd = Math.hypot(info.end.x - position.x, info.end.y - position.y)
                    const moveDist = Math.min(rem, distToEnd)
                    if (moveDist > 1e-6) {
                        const probeStart = { x: position.x + info.nx * EPS, y: position.y + info.ny * EPS }
                        const probeEnd = { x: probeStart.x + ux * moveDist, y: probeStart.y + uy * moveDist }
                        const hit = raycastMap(probeStart, probeEnd, body, true)
                        if (hit) {
                            const hitDist = hit.t * moveDist
                            const dx1 = info.b.x - info.a.x
                            const dy1 = info.b.y - info.a.y
                            const dx2 = hit.b.x - hit.a.x
                            const dy2 = hit.b.y - hit.a.y
                            const denom = dx1 * dy2 - dy1 * dx2
                            let corner
                            if (Math.abs(denom) > 1e-9) {
                                const ox = hit.a.x - info.a.x
                                const oy = hit.a.y - info.a.y
                                const s = (ox * dy2 - oy * dx2) / denom
                                corner = projectToEdge(info.a.x + s * dx1, info.a.y + s * dy1, hit.a, hit.b)
                            } else {
                                corner = projectToEdge(position.x + ux * hitDist, position.y + uy * hitDist, hit.a, hit.b)
                            }
                            position.x = corner.x
                            position.y = corner.y
                            body = hit.body
                            edge = hit.edge
                            rem -= Math.max(0, hitDist)
                            continue
                        }
                    }
                    if (rem < distToEnd - 1e-6) {
                        position.x += ux * rem
                        position.y += uy * rem
                        rem = 0
                        break
                    }
                    position.x = info.end.x
                    position.y = info.end.y
                    rem -= distToEnd
                    const verts = body.vertices
                    const nextEdge = (edge + info.step + verts.length) % verts.length
                    const nextInfo = edgeInfo(body, nextEdge, dir)
                    const a = { x: info.end.x + info.nx * EPS, y: info.end.y + info.ny * EPS }
                    let bx = info.nx + nextInfo.nx
                    let by = info.ny + nextInfo.ny
                    let blen = Math.hypot(bx, by)
                    if (blen < 0.01) {
                        bx = ux
                        by = uy
                        blen = 1
                    }
                    const mid = { x: info.end.x + (bx / blen) * (EPS * 1.5), y: info.end.y + (by / blen) * (EPS * 1.5) }
                    const nux = nextInfo.len ? (nextInfo.end.x - info.end.x) / nextInfo.len : 0
                    const nuy = nextInfo.len ? (nextInfo.end.y - info.end.y) / nextInfo.len : 0
                    const c = { x: info.end.x + nux * EPS + nextInfo.nx * EPS, y: info.end.y + nuy * EPS + nextInfo.ny * EPS }
                    const hit = raycastMap(a, mid, body, true) || raycastMap(mid, c, body, true)
                    if (hit) {
                        const pt = projectToEdge(info.end.x, info.end.y, hit.a, hit.b)
                        body = hit.body
                        edge = hit.edge
                        position.x = pt.x
                        position.y = pt.y
                    } else {
                        edge = nextEdge
                    }
                }
                updateNormal()
            },
        }
        if (typeof map !== "undefined" && map.length) follower.snap(x, y)
        return follower
    },
    mapHorizontalFollower(x, y, direction = 1) { //a spot that walks horizontally along a floor or ceiling and reverses when it hits a vertical wall or edge, for level.buzzsaw
        const { EPS, pointInMap, raycastBody, raycastMap, closestEdgePoint } = level.mapEdgeGeometry
        let dir = direction < 0 ? -1 : 1
        let support = 0 //+1 floor below, -1 ceiling above, 0 hovering (wall checks only)
        let attached = false
        const position = { x, y }
        const follower = {
            position,
            direction: dir,
            snap(fromX = position.x, fromY = position.y) {
                const hit = closestEdgePoint(fromX, fromY, info => Math.abs(info.ny) > 0.99)
                if (hit) {
                    position.x = hit.pt.x
                    position.y = hit.pt.y
                    support = hit.info.ny < 0 ? 1 : -1
                } else {
                    position.x = fromX
                    position.y = fromY
                    support = 0
                }
                attached = true
                return true
            },
            travel(speed) {
                if (!(speed > 0) || typeof map === "undefined" || !map.length) return
                if (!attached || (support !== 0 && !pointInMap(position.x, position.y + support * EPS))) {
                    this.snap(position.x, position.y)
                }
                let rem = speed
                let steps = 0
                while (rem > 1e-4 && steps++ < 16) {
                    const airY = position.y - support * EPS
                    const groundY = position.y + support * EPS
                    const targetX = position.x + dir * rem
                    const wallHit = raycastMap({ x: position.x, y: airY }, { x: targetX, y: airY }, null, true)
                    const wallDist = wallHit ? wallHit.t * rem : Infinity
                    let edgeDist = Infinity
                    if (support !== 0) {
                        let scanX = position.x
                        for (let s = 0; s < 16; s++) {
                            const sup = pointInMap(scanX + dir * 1e-3, groundY) || pointInMap(scanX, groundY)
                            if (!sup) {
                                edgeDist = Math.abs(scanX - position.x)
                                break
                            }
                            const exitHit = raycastBody(sup, { x: scanX, y: groundY }, { x: targetX, y: groundY }, false)
                            if (!exitHit) {
                                edgeDist = Infinity
                                break
                            }
                            const exitX = scanX + exitHit.t * (targetX - scanX)
                            if (pointInMap(exitX + dir * EPS, groundY)) {
                                scanX = exitX + dir * 1e-2
                            } else {
                                edgeDist = Math.abs(exitX - position.x)
                                break
                            }
                        }
                    }
                    const stopDist = Math.min(wallDist, edgeDist)
                    if (stopDist < rem) {
                        position.x += dir * stopDist
                        rem -= stopDist
                        dir = -dir
                        follower.direction = dir
                        if (stopDist < 1e-4) break
                    } else {
                        position.x = targetX
                        rem = 0
                        break
                    }
                }
            },
        }
        if (typeof map !== "undefined" && map.length) follower.snap(x, y)
        return follower
    },
    bodyFollower(x, y, radius = 40) { //a bouncy physics circle for a buzzsaw held by a constraint
        const who = composite[composite.length] = Bodies.circle(x, y, radius, {
            collisionFilter: {
                category: cat.body,
                mask: cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet
            },
            inertia: Infinity, //spin is visual, and constraints don't shake it
            isNotHoldable: true,
            isImmutable: true,
            friction: 0.01,
            frictionStatic: 0,
            frictionAir: 0.002,
            restitution: 0.9,
        })
        Composite.add(engine.world, who)
        return {
            body: who,
            position: who.position,
            direction: 1,
            travel() {
                if (!m.isTimeDilated) who.force.y += who.mass * simulation.g
            },
        }
    },
    buzzsaw(points, radius = 40, speed = 4, damage = 0.1, spin = 0.25, isLoop = false, start = 0, look = "blade") { //a spinning blade that rides back and forth along points, [[x, y], ...], or around and around with isLoop, or follows a follower like level.mapEdgeFollower / level.mapHorizontalFollower / level.bodyFollower, one point stays put, start is how far along it starts, look is one of level.buzzsawLooks, run query() in level.custom and draw() in level.customTopLayer, the map draws over it so it can come out of a wall
        const follower = !Array.isArray(points) && points && typeof points.travel === "function" ? points : level.pathFollower(points, isLoop, start)
        const shapes = {} //Path2Ds its look made, made the first time it's drawn
        const drawLook = level.buzzsawLooks[look] || level.buzzsawLooks.blade
        const saw = {
            position: follower.position,
            body: follower.body || null,
            radius,
            isOn: true,
            angle: 0,
            shape(key, make) { return shapes[key] || (shapes[key] = make()) },
            get direction() { return follower.direction }, //-1 on its way back, its spin turns around with it
            travel() { follower.travel(speed) },
            hitsPlayer() { //the player's body or head is inside or within reach of its middle, a little short of its teeth so a graze doesn't count
                const reach = 0.9 * radius
                const { x, y } = this.position
                if (x + reach < player.bounds.min.x || x - reach > player.bounds.max.x || y + reach < player.bounds.min.y || y - reach > player.bounds.max.y) return false
                for (const part of [playerBody, playerHead]) {
                    if (Matter.Vertices.contains(part.vertices, this.position)) return true
                    for (let i = 0; i < part.vertices.length; i++) {
                        const a = part.vertices[i]
                        const b = part.vertices[(i + 1) % part.vertices.length]
                        const dx = b.x - a.x
                        const dy = b.y - a.y
                        const t = Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / (dx * dx + dy * dy || 1)))
                        if (Math.hypot(x - a.x - t * dx, y - a.y - t * dy) < reach) return true
                    }
                }
                return false
            },
            query(isOn = true) { //isOn false stops it where it is and it doesn't hurt, for a button or toggle
                this.isOn = isOn
                if (m.isTimeDilated) return
                if (this.body) this.travel()
                if (!isOn) return
                this.angle += spin * this.direction
                if (!this.body) this.travel()
                if (m.immuneCycle < m.cycle && this.hitsPlayer()) {
                    m.immuneCycle = m.cycle + m.collisionImmuneCycles + 60; //player is immune to damage for an extra second, to get out of its way
                    const dmg = damage * spawn.dmgToPlayerByLevelsCleared();
                    m.takeDamage(dmg);
                    simulation.drawList.push({ //add dmg to draw queue
                        x: player.position.x,
                        y: player.position.y,
                        radius: dmg * 1500,
                        color: "rgba(255,0,0,0.5)",
                        time: 20
                    });
                }
            },
            draw() {
                ctx.save()
                ctx.translate(this.position.x, this.position.y)
                drawLook(this)
                ctx.restore()
            },
        }
        return saw
    },
    train(points, width = 200, height = 25, speed = 4, isLoop = false, start = 0, isSmoothStop = true) { //a platform the player can ride along points, [[x, y], ...], its middle on the path, back and forth, or around and around with isLoop, isSmoothStop false turns around hard at an upper end and jolts the player, run move() in level.custom and draw() in level.customTopLayer
        return level.pathTrain((x, y, options) => Bodies.rectangle(x, y, width, height, options), { x: 0, y: 0 }, points, speed, isLoop, start, isSmoothStop)
    },
    trainVertex(points, vector, speed = 4, isLoop = false, start = 0, isSmoothStop = true) { //like train, but any convex shape, vector is like spawn.mapVertex's "x y  x y  x y", 0 0 is the spot that rides on the path
        const vertices = Vertices.fromPath(vector)
        return level.pathTrain((x, y, options) => Matter.Bodies.fromVertices(x, y, vertices, options), Vertices.centre(vertices), points, speed, isLoop, start, isSmoothStop)
    },
    pathTrain(makeBody, offset, points, speed, isLoop, start, isSmoothStop) { //for train and trainVertex, offset is from the spot on the path to the body's center of area
        //it's a very heavy block steered by its velocity, so it moves in the physics step along with the player standing on it, they stay right on its top, and m.carryOnBlock() carries them, it goes through the map, and counts as part of the level like a door, so ramming mobs doesn't do block damage
        //moving a static body in level.custom instead puts it where it'll be after the player's physics, so it's drawn a step ahead of them, floating or sinking as far as it moved
        const follower = level.pathFollower(points, isLoop, start)
        const rise = (a, b) => { //how much of its speed is upward arriving at end a from b, 0 to 1
            const length = Math.hypot(a[0] - b[0], a[1] - b[1])
            return length ? Math.max(0, (b[1] - a[1]) / length) : 0
        }
        const ends = !isSmoothStop || isLoop && points.length > 2 || points.length < 2 ? [] : [ //it turns around at the ends, so it eases into and out of one it reaches going up, see move()
            { rise: rise(points[0], points[1]), distance: () => follower.along },
            { rise: rise(points[points.length - 1], points[points.length - 2]), distance: () => follower.total - follower.along },
        ].filter(end => end.rise > 0)
        const who = body[body.length] = makeBody(follower.position.x + offset.x, follower.position.y + offset.y, {
            collisionFilter: {
                category: cat.body,
                mask: cat.player | cat.body | cat.bullet | cat.mob | cat.mobBullet
            },
            inertia: Infinity, //stays level
            isNotHoldable: true,
            isImmutable: true, //tech can't destroy, split, grow, or freeze it
            friction: 1,
            frictionStatic: 1,
            restitution: 0,
            frictionAir: 0,
            isOn: true,
            move(isOn = true) { //isOn false stops it where it is, for a button or toggle
                this.isOn = isOn
                this.force.y -= this.mass * simulation.g //it floats, undoing simulation.gravity()
                if (m.isTimeDilated) return Matter.Body.setVelocity(this, { x: 0, y: 0 })
                const before = { x: follower.position.x, y: follower.position.y }
                //it never speeds up downward faster than 60% of gravity, so the player riding it doesn't float off going over a top or into a drop, then it catches up
                const mostDown = 0.6 * simulation.g * simulation.delta * simulation.delta
                let pace = speed
                const ease = 0.5 * mostDown //slows going up into an end, and speeds up leaving it, at half of mostDown, so turning around never needs more, otherwise it overshoots up while already going back sideways and loops
                for (const end of ends) pace = Math.min(pace, Math.max(ease, Math.sqrt(2 * ease * end.distance())) / end.rise)
                if (isOn) follower.travel(pace)
                const goal = Vector.add(Vector.sub(follower.position, before), Vector.mult(Vector.sub(Vector.add(before, offset), this.position), 0.2)) //where the path goes next, catching up if it fell behind or something pushed it
                if (goal.y - this.velocity.y > mostDown) goal.y = this.velocity.y + mostDown
                Matter.Body.setVelocity(this, goal) //the next physics step moves it
            },
            draw() { //the hub where it grabs the path
                const x = this.position.x - offset.x
                const y = this.position.y - offset.y
                ctx.beginPath()
                ctx.arc(x, y, hubRadius, 0, 2 * Math.PI)
                ctx.fillStyle = "#333"
                ctx.fill()
                ctx.beginPath()
                ctx.arc(x, y, hubRadius * 0.4, 0, 2 * Math.PI)
                ctx.fillStyle = this.isOn ? "#999" : "#555"
                ctx.fill()
            },
        })
        const hubRadius = Math.max(3, Math.min(10, (who.bounds.max.y - who.bounds.min.y) / 2 - 3))
        Matter.Body.setDensity(who, 0.05) //so heavy the player, blocks, and mobs barely push it
        Composite.add(engine.world, who)
        who.classType = "map" //still collides like a block, but counts as part of the level like a door, so it doesn't do block damage when it rams mobs
        return who
    },
    pullOn(who) { //which way a block or power up falls this cycle, and how hard, in times normal gravity, see gravityZone()
        if (who.zonePull && who.zonePull.cycle === m.cycle) return who.zonePull
        if (who === player) return { wayX: -m.standSin, wayY: m.standCos, scale: 1, x: -m.standSin, y: m.standCos } //toward their feet
        return { wayX: 0, wayY: 1, scale: 1, x: 0, y: 1 }
    },
    gravityZone(x, y, width, height, gravity = 0, angle = -Math.PI / 2, isPlayerRotate = true) { //gravity is times normal inside, 0 floats, negative falls up, it works on the player, blocks, and power ups, run do() in level.custom
        //angle is the way things fall, radians counterclockwise like boost, -Math.PI / 2 is down, 0 is right
        //any other way but down also turns the player to stand on what's that way, while their center is inside, so Math.PI / 2 walks on the ceiling with gravity 1
        //isPlayerRotate false doesn't turn them, it only pulls them that way like a block
        //where zones overlap their strengths add up, and the last turned one to run do() picks the way things fall
        const zone = { min: { x: x, y: y }, max: { x: x + width, y: y + height } }
        const snap = value => Math.abs(value) < 1e-12 ? 0 : value //exact for up, down, left, and right
        const way = { x: snap(Math.cos(angle)), y: snap(-Math.sin(angle)) }
        const standAngle = snap(Math.atan2(-way.x, way.y)) //how far the player turns, see m.standAngle
        //Turning and pull use the same center check. Only one adjacent zone owns the shared edge.
        const containsPlayerCenter = isPlayerRotate && standAngle !== 0 ?
            (px, py) => px >= zone.min.x && px < zone.max.x && py >= zone.min.y && py < zone.max.y : null
        const add = who => { //combine overlapping zones before the next physics step
            const was = level.pullOn(who)
            const { x: wayX, y: wayY } = standAngle === 0 ? { x: was.wayX, y: was.wayY } : way
            const scale = gravity + (was.scale - 1)
            who.zonePull = { cycle: m.cycle, wayX, wayY, scale, x: wayX * scale, y: wayY * scale }
            if (who === player) {
                //standGravity applies the whole pull after the player's direction has updated.
                who.zonePull.isDirected = standAngle !== 0 || !!was.isDirected
                return
            }
            who.force.x += (who.zonePull.x - was.x) * who.mass * simulation.g
            who.force.y += (who.zonePull.y - was.y) * who.mass * simulation.g
        }
        return {
            min: zone.min,
            max: zone.max,
            gravity,
            standAngle,
            isPlayerRotate,
            containsPlayerCenter,
            isOn: true,
            do(isOn = true) { //isOn false turns it off, for a button or toggle
                this.isOn = isOn
                const inside = isOn && (containsPlayerCenter ? containsPlayerCenter(player.position.x, player.position.y) : Matter.Bounds.overlaps(player.bounds, zone))
                if (!inside && m.standSource === this) m.standSource = null
                if (!isOn) return
                if (inside) {
                    if (containsPlayerCenter) m.standOn(this)
                    add(player)
                }
                if (!m.isTimeDilated) { //simulation.gravity() skips blocks and power ups while time is stopped
                    const blocks = Matter.Query.region(body, zone)
                    for (let i = 0; i < blocks.length; i++) if (!blocks[i].isStatic) add(blocks[i])
                    const ups = Matter.Query.region(powerUp, zone)
                    for (let i = 0; i < ups.length; i++) add(ups[i])
                }
            },
            draw() {
                ctx.fillStyle = gravity < 0 ? "rgba(255,90,0,0.06)" : "rgba(120,0,255,0.06)"
                ctx.fillRect(x, y, width, height)
                if (gravity === 1 && standAngle === 0 || !this.isOn) return
                //chevrons drifting the way things fall, faster with stronger gravity, none move at 0
                const sign = gravity < 0 ? -1 : 1
                const dx = sign * way.x, dy = sign * way.y
                const speed = gravity === 0 ? 0 : 0.4 + 0.6 * Math.min(3, Math.abs(gravity))
                const gap = 120
                const offset = (simulation.cycle * speed) % gap
                const centerX = x + width / 2, centerY = y + height / 2
                const along = Math.abs(dx) * width / 2 + Math.abs(dy) * height / 2 //from the center to the edges, the way they drift
                const across = Math.abs(dy) * width / 2 + Math.abs(dx) * height / 2
                const flip = dy < 0 ? -1 : 1 //count columns from the left either way up
                ctx.beginPath()
                for (let side = gap / 2 - across; side < across; side += gap) {
                    for (let down = offset - along - gap; down < along; down += gap) {
                        const cx = centerX + flip * side * dy + down * dx
                        const cy = centerY - flip * side * dx + down * dy
                        if (cx < x + 10 || cx > x + width - 10 || cy < y + 10 || cy > y + height - 10) continue
                        if (gravity === 0) { //floating, a small ring
                            ctx.moveTo(cx + 6, cy)
                            ctx.arc(cx, cy, 6, 0, 2 * Math.PI)
                        } else {
                            ctx.moveTo(cx - 10 * dy - 6 * dx, cy + 10 * dx - 6 * dy)
                            ctx.lineTo(cx + 4 * dx, cy + 4 * dy)
                            ctx.lineTo(cx + 10 * dy - 6 * dx, cy - 10 * dx - 6 * dy)
                        }
                    }
                }
                ctx.strokeStyle = gravity < 0 ? "rgba(255,90,0,0.25)" : "rgba(120,0,255,0.2)"
                ctx.lineWidth = 2
                ctx.stroke()
            },
        }
    },
    effectZone(zone, { force = 0, angle = Math.PI / 2, drag = 0, damage = 0, energy = 0, who = "player body mob bullet powerUp" } = {}) { //run do() in level.custom, draw() too if players should see it
        //zone is a box { min, max } (a body's bounds touching it is inside) or a circle { x, y, radius } (a body's center inside)
        //force 1 is as strong as gravity for any size of body, angle is radians counterclockwise, 0 is right
        //drag is the share of speed lost each cycle, 0.05 is thick air, 1 stops everything
        //damage and energy are per second, 0.1 damage is a tenth of the player's health, negative energy charges it
        //who is names like "player body mob bullet powerUp", the things it does them to
        const names = String(who).split(" ")
        const isCircle = zone.radius !== undefined
        const isIn = isCircle ? b => (b.position.x - zone.x) ** 2 + (b.position.y - zone.y) ** 2 < zone.radius ** 2 : b => Matter.Bounds.overlaps(b.bounds, zone)
        const push = { x: force * Math.cos(angle) * simulation.g, y: -force * Math.sin(angle) * simulation.g }
        const keep = Math.max(0, 1 - drag)
        const move = b => {
            if (force) {
                b.force.x += push.x * b.mass
                b.force.y += push.y * b.mass
            }
            if (keep !== 1) {
                Matter.Body.setVelocity(b, { x: b.velocity.x * keep, y: b.velocity.y * keep })
                if (b !== player) Matter.Body.setAngularVelocity(b, b.angularVelocity * keep)
            }
        }
        const lists = { body: () => body, mob: () => mob, bullet: () => bullet, powerUp: () => powerUp }
        const others = names.filter(name => lists[name])
        const isMoving = force !== 0 || keep !== 1
        const hit = damage / 6 //damage lands every 10 cycles, so its numbers don't flood the screen, the same per second
        return {
            isOn: true,
            do(isOn = true) { //isOn false turns it off, for a button or toggle
                this.isOn = isOn
                if (!isOn) return
                const isHit = damage > 0 && !(simulation.cycle % 10)
                if (names.includes("player") && isIn(player)) {
                    if (isMoving) move(player)
                    if (isHit && m.immuneCycle < m.cycle && !m.isCloak) m.takeDamage(hit * spawn.dmgToPlayerByLevelsCleared())
                    if (energy > 0) {
                        m.energy = Math.max(0, m.energy - energy / 60)
                    } else if (energy < 0 && m.energy < m.maxEnergy && !tech.isNoEnergyRegen) {
                        m.energy = Math.min(m.maxEnergy, m.energy - energy / 60)
                    }
                }
                if (m.isTimeDilated) return //stopped time stops it for everything but the player
                for (const name of others) {
                    const list = lists[name]()
                    for (let i = list.length - 1; i > -1; i--) { //backwards, damage can kill a mob
                        const b = list[i]
                        if (b.isStatic || !isIn(b)) continue
                        if (isMoving) move(b)
                        if (name === "mob" && isHit && b.alive) b.damage(hit, true)
                    }
                }
            },
            draw() { //a tint, red for damage, blue for draining energy, green for charging, with arrows drifting the way it pushes
                const color = damage > 0 ? "255,0,60" : energy > 0 ? "0,100,255" : energy < 0 ? "0,200,120" : "120,120,140"
                const shape = new Path2D()
                if (isCircle) shape.arc(zone.x, zone.y, zone.radius, 0, 2 * Math.PI)
                else shape.rect(zone.min.x, zone.min.y, zone.max.x - zone.min.x, zone.max.y - zone.min.y)
                ctx.fillStyle = `rgba(${color},${this.isOn ? 0.08 : 0.03})`
                ctx.fill(shape)
                if (!force || !this.isOn) return
                const center = isCircle ? zone : { x: (zone.min.x + zone.max.x) / 2, y: (zone.min.y + zone.max.y) / 2 }
                const reach = isCircle ? zone.radius : Math.hypot(zone.max.x - zone.min.x, zone.max.y - zone.min.y) / 2
                const gap = 120
                const offset = (simulation.cycle * (0.4 + 0.6 * Math.min(3, Math.abs(force)))) % gap
                const sign = force < 0 ? -1 : 1
                ctx.save()
                ctx.clip(shape)
                ctx.translate(center.x, center.y)
                ctx.rotate(-angle)
                ctx.beginPath()
                for (let along = -reach - gap; along < reach + gap; along += gap) {
                    for (let across = -reach; across < reach; across += gap) {
                        const ax = sign * (along + offset)
                        ctx.moveTo(ax - 6 * sign, across - 10)
                        ctx.lineTo(ax + 4 * sign, across)
                        ctx.lineTo(ax - 6 * sign, across + 10)
                    }
                }
                ctx.strokeStyle = `rgba(${color},0.25)`
                ctx.lineWidth = 2
                ctx.stroke()
                ctx.restore()
            },
        }
    },
    triggerZoom({ on = 0, onTime = 2, off = 0, offTime = 2 } = {}) { //run do(isOn) in level.custom, zooms to on when isOn turns true and to off when it turns false
        //on and off are zoom goals like level.defaultZoom, 1400 is normal, 0 doesn't zoom, times are seconds
        return {
            isOn: false,
            do(isOn) {
                isOn = !!isOn
                if (isOn === this.isOn) return
                this.isOn = isOn
                const goal = isOn ? on : off
                if (!(goal > 0)) return
                for (const effect of simulation.ephemera.filter(effect => effect.name === "zoom")) simulation.removeEphemera(effect) //the last zoom stops, so they don't pull against each other
                level.defaultZoom = goal
                simulation.zoomTransition(goal, 60 * (isOn ? onTime : offTime))
            },
        }
    },
    breakable(x, y, width, height, strength = 150) { //glass the player stands on, it cracks and shatters from fast blocks and bullets hitting it, strength is about how much momentum, run query() in level.custom
        //it's not in the map, so lasers and mobs can see through it
        const glass = composite[composite.length] = Bodies.rectangle(x + width / 2, y + height / 2, width, height, {
            collisionFilter: {
                category: cat.map,
                mask: cat.player | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet
            },
            isNonStick: true,
            friction: 0.1,
        });
        Matter.Body.setStatic(glass, true);
        Composite.add(engine.world, glass);
        const hitCycle = new WeakMap() //each body only hits once every 20 cycles, a block resting on it doesn't keep hitting
        const reach = 6
        let seed = Math.abs(Math.round(x * 7 + y * 13)) //cracks are the same every time
        const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
        const cracks = [] //each a line of points from a spot where it was hit
        const crack = (from, damage) => { //a few lines out from where it was hit, longer for harder hits, up to 60 lines so a strong pane under a nail gun doesn't get slow to draw
            if (cracks.length > 60) return
            const lines = 1 + Math.min(3, Math.floor(damage * 4))
            for (let i = 0; i < lines; i++) {
                const angle = random() * 2 * Math.PI
                const points = [{ x: from.x, y: from.y }]
                let px = from.x, py = from.y
                const steps = 2 + Math.floor(random() * 3)
                for (let j = 0; j < steps; j++) {
                    const a = angle + (random() - 0.5)
                    const length = 10 + random() * 30 * (0.5 + damage)
                    px = Math.max(x, Math.min(x + width, px + length * Math.cos(a)))
                    py = Math.max(y, Math.min(y + height, py + length * Math.sin(a)))
                    points.push({ x: px, y: py })
                }
                cracks.push(points)
            }
        }
        return {
            glass,
            health: 1,
            isBroken: false,
            hit(who, minSpeed, isBullet) {
                if (who.speed < minSpeed || (hitCycle.get(who) || -Infinity) > simulation.cycle) return
                hitCycle.set(who, simulation.cycle + 20)
                const momentum = who.mass * who.speed
                const damage = (isBullet ? 3 * Math.sqrt(momentum) : momentum) / strength //bullets' masses are all over the place, the square root keeps a shotgun from being 15 times a nail gun
                this.health -= damage
                const where = { x: Math.max(x, Math.min(x + width, who.position.x)), y: Math.max(y, Math.min(y + height, who.position.y)) }
                crack(where, damage)
                if (this.health <= 0) this.shatter()
            },
            shatter() {
                this.isBroken = true
                Matter.Composite.remove(engine.world, glass)
                const index = composite.indexOf(glass)
                if (index > -1) composite.splice(index, 1)
                const count = Math.min(40, 6 + Math.floor(width * height / 2500))
                for (let i = 0; i < count; i++) { //shards
                    simulation.drawList.push({
                        x: x + Math.random() * width,
                        y: y + Math.random() * height,
                        radius: 3 + 9 * Math.random(),
                        color: "rgba(180,220,255,0.7)",
                        time: 10 + Math.floor(20 * Math.random())
                    });
                }
            },
            query() {
                if (this.isBroken) return
                const region = { min: { x: glass.bounds.min.x - reach, y: glass.bounds.min.y - reach }, max: { x: glass.bounds.max.x + reach, y: glass.bounds.max.y + reach } }
                const bullets = Matter.Query.region(bullet, region)
                for (let i = 0; i < bullets.length && !this.isBroken; i++) this.hit(bullets[i], 3, true)
                const blocks = Matter.Query.region(body, region)
                for (let i = 0; i < blocks.length && !this.isBroken; i++) if (!blocks[i].isStatic) this.hit(blocks[i], 12, false)
            },
            draw() {
                if (this.isBroken) return
                ctx.fillStyle = "rgba(190,225,255,0.45)"
                ctx.fillRect(x, y, width, height)
                ctx.beginPath()
                ctx.moveTo(x + 0.2 * width, y + 0.15 * height) //a shine
                ctx.lineTo(x + 0.08 * width, y + 0.45 * height)
                for (const points of cracks) {
                    ctx.moveTo(points[0].x, points[0].y)
                    for (let i = 1; i < points.length; i++) ctx.lineTo(points[i].x, points[i].y)
                }
                ctx.strokeStyle = "rgba(255,255,255,0.8)"
                ctx.lineWidth = 2
                ctx.stroke()
                ctx.strokeStyle = "rgba(110,150,190,0.9)"
                ctx.lineWidth = 2
                ctx.strokeRect(x, y, width, height)
            },
        }
    },
    dispenser(x, y, width = 50, height = 50, period = 180, max = 3, angle = -Math.PI / 2, speed = 0) { //makes a width × height block at x, y every period cycles, until max of its blocks are in the level, width is across the chute and height is along it, angle is the way they come out, counterclockwise like boost, -Math.PI / 2 is down, speed launches them, run query() and draw() in level.custom, it isn't solid, blocks come out over it
        const blocks = [] //its blocks still in the level
        const halfW = width / 2
        const halfH = height / 2
        const turn = -angle - Math.PI / 2 //clockwise, the chute is drawn opening down, then turned to face angle
        const reach = { x: Math.abs(Math.cos(turn)) * halfW + Math.abs(Math.sin(turn)) * halfH, y: Math.abs(Math.sin(turn)) * halfW + Math.abs(Math.cos(turn)) * halfH } //half the turned block's bounds
        let count = period //cycles until the next block
        return {
            blocks,
            query(isOn = true) { //isOn false stops it, for a button or toggle
                for (let i = blocks.length - 1; i > -1; i--) if (!body.includes(blocks[i])) blocks.splice(i, 1) //fizzled, destroyed, or eaten by tech
                if (!isOn || blocks.length >= max || m.isTimeDilated) return
                count--
                if (count > 0) return
                const spot = { min: { x: x - reach.x, y: y - reach.y }, max: { x: x + reach.x, y: y + reach.y } }
                if (Matter.Query.region(body, spot).length || Matter.Query.region(mob, spot).length || Matter.Bounds.overlaps(player.bounds, spot)) { //wait for the spot to clear
                    count = 10
                    return
                }
                count = period
                spawn.bodyRect(x - halfW, y - halfH, width, height)
                const who = body[body.length - 1]
                if (this.collisionMask !== undefined) who.collisionFilter.mask = who.collisionMask = this.collisionMask //set this to change what its blocks bump into, the block keeps it after it's held
                Matter.Body.setAngle(who, turn) //lined up with the chute
                if (speed) Matter.Body.setVelocity(who, { x: speed * Math.cos(angle), y: -speed * Math.sin(angle) })
                blocks.push(who)
            },
            draw() { //a mount that isn't solid: a back plate, dashed sides open the way blocks go, the plate's bar is the time until the next one, and the next block fades in where it will show up
                const rx = halfW + 10 //across the chute
                const ry = halfH + 10 //along it
                const progress = blocks.length >= max ? 1 : 1 - Math.max(0, count) / period
                ctx.save()
                ctx.translate(x, y)
                ctx.rotate(turn) //+y is the way blocks come out
                ctx.fillStyle = "rgba(0,150,140,0.07)"
                ctx.fillRect(-rx, -ry, 2 * rx, 2 * ry)
                ctx.beginPath()
                ctx.moveTo(-rx, ry)
                ctx.lineTo(-rx, -ry)
                ctx.lineTo(rx, -ry)
                ctx.lineTo(rx, ry)
                ctx.setLineDash([8, 6])
                ctx.strokeStyle = "rgba(0,150,140,0.6)"
                ctx.lineWidth = 2
                ctx.stroke()
                ctx.setLineDash([])
                ctx.fillStyle = "rgba(0,150,140,0.45)"
                ctx.fillRect(-rx, -ry - 10, 2 * rx, 10) //the back plate, against a wall
                ctx.fillStyle = blocks.length >= max ? "rgba(255,255,255,0.35)" : "rgb(0,230,200)"
                ctx.fillRect(-rx + 4, -ry - 7, (2 * rx - 8) * progress, 4)
                ctx.fillRect(-rx - 2, ry - 2, 6, 4) //the corners of its mouth
                ctx.fillRect(rx - 4, ry - 2, 6, 4)
                if (blocks.length < max && progress > 0.5) { //the next block fades in
                    ctx.strokeStyle = `rgba(0,150,140,${(progress - 0.5) * 1.2})`
                    ctx.lineWidth = 2
                    ctx.strokeRect(-halfW, -halfH, width, height)
                }
                ctx.restore()
            },
            remove() { //its blocks go with it, for the editor
                for (const who of blocks) {
                    const index = body.indexOf(who)
                    if (index > -1) body.splice(index, 1)
                    Matter.Composite.remove(engine.world, who)
                    if (who === m.holdingTarget) m.drop()
                }
                blocks.length = 0
            },
        }
    },
    nest(x, y, name = "random", period = 300, max = 4, radius = 60) { //a mob that doesn't move and makes other mobs while it sees the player, until max of them are alive, name is a spawn mob name, a list of names, or "random" for one of the level's mob types
        mobs.spawn(x, y, 6, radius, "rgb(150,40,120)");
        const me = mob[mob.length - 1];
        me.stroke = "transparent"
        me.damageReduction = 0.25 //tougher than a normal mob
        me.frictionAir = 1
        me.leaveBody = false
        me.memory = 240
        me.seePlayerFreq = 20
        me.children = []
        me.nestCount = Math.floor(period / 2) //the first one comes sooner
        me.nestPeriod = period
        const anchor = { x, y }
        me.makeChild = function () {
            const list = Array.isArray(name) ? (name.length ? name : spawn.pickList) : !name || name === "random" ? spawn.pickList : [name]
            const names = list.filter(pick => typeof spawn[pick] === "function")
            if (!names.length) return
            const pick = names[Math.floor(Math.random() * names.length)]
            const angle = 2 * Math.PI * Math.random()
            const count = mob.length
            spawn[pick](x + (radius + 20) * Math.cos(angle), y + (radius + 20) * Math.sin(angle))
            if (mob.length === count) return //it didn't make one, don't adopt some other mob
            const child = mob[mob.length - 1]
            child.isDropPowerUp = false //no farming power ups from a nest
            child.leaveBody = false
            Matter.Body.setVelocity(child, { x: 8 * Math.cos(angle), y: 8 * Math.sin(angle) })
            this.children.push(child)
            simulation.drawList.push({ x: child.position.x, y: child.position.y, radius: 40, color: "rgba(150,40,120,0.3)", time: 12 });
        }
        me.do = function () {
            Matter.Body.setPosition(this, anchor) //it stays put
            Matter.Body.setVelocity(this, { x: 0, y: 0 })
            Matter.Body.setAngularVelocity(this, 0.005)
            this.seePlayerByDistOrLOS()
            this.checkStatus()
            if (!this.alive) return
            if (this.seePlayer.recall) this.healthBar1()
            for (let i = this.children.length - 1; i > -1; i--) if (!this.children[i].alive) this.children.splice(i, 1)
            if (this.seePlayer.recall && this.children.length < max) {
                this.nestCount--
                if (this.nestCount < 1) {
                    this.nestCount = this.nestPeriod
                    this.makeChild()
                }
            }
            //a glow that swells before the next mob, drawn after the mob, so it's over its body
            const grow = this.children.length < max ? 1 - Math.max(0, this.nestCount) / this.nestPeriod : 0
            ctx.beginPath()
            ctx.arc(this.position.x, this.position.y, radius * (0.25 + 0.4 * grow), 0, 2 * Math.PI)
            ctx.fillStyle = `rgba(255,120,220,${0.25 + 0.5 * grow})`
            ctx.fill()
        };
        return me
    },
    isHazardRise: false,
    hazard(x, y, width, height, damage = 0.0025) {
        return {
            min: { x: x, y: y },
            max: { x: x + width, y: y + height },
            width: width,
            height: height,
            maxHeight: height,
            isOn: true,
            opticalQuery() {
                if (this.isOn) {
                    //draw
                    ctx.fillStyle = `hsla(0, 100%, 50%,${0.6 + 0.4 * Math.random()})`
                    ctx.fillRect(this.min.x, this.min.y, this.width, this.height)
                    //collision with player
                    if (this.height > 0 && Matter.Query.region([player], this).length && !(m.isCloak)) {
                        if (m.immuneCycle < m.cycle) {
                            m.immuneCycle = m.cycle + m.collisionImmuneCycles;
                            m.takeDamage(damage * spawn.dmgToPlayerByLevelsCleared())
                            simulation.drawList.push({ //add dmg to draw queue
                                x: player.position.x,
                                y: player.position.y,
                                radius: damage * 1500 * spawn.dmgToPlayerByLevelsCleared(),
                                color: simulation.mobDmgColor,
                                time: 20
                            });
                        }
                    }
                }
            },
            query() {
                let powerUpCollide
                if (this.isOn) {
                    ctx.fillStyle = "hsla(160, 100%, 35%,0.75)"
                    const offset = 5 * Math.sin(simulation.cycle * 0.015)
                    ctx.fillRect(this.min.x, this.min.y + offset, this.width, this.height - offset)

                    if (this.height > 0 && Matter.Query.region([player], this).length) {
                        if (m.immuneCycle < m.cycle && !(simulation.stepCount % 5)) {
                            const DRAIN = 0.02 * (tech.isRadioactiveResistance ? 0.2 : 1)
                            if (m.energy > DRAIN) {
                                m.energy -= DRAIN
                                if (tech.isEnergyHealth && m.energy < 0) m.death()
                            } else {
                                m.takeDamage(5 * damage * (tech.isRadioactiveResistance ? 0.2 : 1) * spawn.dmgToPlayerByLevelsCleared())
                            }
                        }
                        //float
                        const vx = m.side(player.velocity), vy = m.down(player.velocity)
                        if (vy > 5) m.addGravity(-0.95)
                        const slowY = (vy > 0) ? Math.max(0.8, 1 - 0.002 * vy * vy) : Math.max(0.98, 1 - 0.001 * Math.abs(vy)) //down : up
                        m.setVelocity(Math.max(0.95, 1 - 0.036 * Math.abs(vx)) * vx, slowY * vy)
                        //undo 1/2 of gravity
                        m.addGravity(-0.5)

                    }
                    //float power ups
                    powerUpCollide = Matter.Query.region(powerUp, this)
                    for (let i = 0, len = powerUpCollide.length; i < len; i++) {
                        const diameter = 2 * powerUpCollide[i].size
                        const buoyancy = 1 - 0.2 * Math.max(0, Math.min(diameter, this.min.y - powerUpCollide[i].position.y + powerUpCollide[i].size)) / diameter
                        powerUpCollide[i].force.y -= buoyancy * 1.24 * powerUpCollide[i].mass * simulation.g;
                        Matter.Body.setVelocity(powerUpCollide[i], {
                            x: powerUpCollide[i].velocity.x,
                            y: 0.97 * powerUpCollide[i].velocity.y
                        });
                    }
                }
            },
            heatWarning(opacity = 0.1 + 0.07 * Math.random()) {
                //draw background
                ctx.fillStyle = `hsla(0, 100%, 45%,${opacity})`
                ctx.fillRect(this.min.x, this.min.y, this.width, this.height)

                //draw horizontal bars along top and bottom, to indicate where the heat is coming from
                // const h = 10
                // ctx.fillStyle = `hsla(0, 100%, 50%,0.3)`
                // ctx.fillRect(this.min.x, this.min.y, this.width, h)
                // ctx.fillRect(this.min.x, this.min.y - h + this.height, this.width, h)
            },
            heatQuery() {
                let hotBlocks
                if (this.isOn) {
                    //draw background
                    const opacity = 0.6 + 0.06 * Math.random()//(simulation.cycle % 6) ? 0.5 : 0.2 * Math.random()
                    ctx.fillStyle = `hsla(${0}, 100%, 43%,${opacity})`
                    ctx.fillRect(this.min.x, this.min.y, this.width, this.height)

                    //draw random vertical rectangles
                    const hue = 10 + 25 * Math.sin(simulation.cycle * 0.1) //360 is total circular space for hue
                    const width = Math.floor(0.25 * this.width * Math.random())
                    const x = this.min.x + (this.width - width) * Math.random()
                    ctx.fillStyle = `hsla(${hue}, 100%, 65%,0.5)`
                    ctx.fillRect(x, this.min.y, width, this.height)

                    //draw horizontal bars along top and bottom, to indicate where the heat is coming from
                    const h = 10
                    ctx.fillStyle = `hsla(0, 100%, ${70 + 20 * Math.random()}%,0.8)`
                    ctx.fillRect(this.min.x, this.min.y, this.width, h)
                    ctx.fillRect(this.min.x, this.min.y - h + this.height, this.width, h)

                    //collision with player
                    if (this.height > 0 && Matter.Query.region([player], this).length) {
                        if (m.immuneCycle < m.cycle && !(simulation.stepCount % 10)) {
                            m.takeDamage(10 * damage * spawn.dmgToPlayerByLevelsCleared())
                        }
                        //undo 1/2 of gravity if on the way up
                        if (m.down(player.velocity) < 0) m.addGravity(-0.5);
                    }

                    //float blocks
                    hotBlocks = Matter.Query.region(body, this)
                    for (let i = 0; i < hotBlocks.length; i++) {
                        hotBlocks[i].force.y -= (Math.max(1.04, 1.09 - 0.01 * i)) * simulation.g * hotBlocks[i].mass
                        if (hotBlocks[i].inertia !== Infinity) hotBlocks[i].torque += 0.00002 * hotBlocks[i].inertia * (Math.random() - 0.5) //Infinity torque on unrotatable bodies like chain links makes matter.js NaN their angle and crash
                        //push to sides
                        // if (hotBlocks[i].position.x > this.min.x + this.width / 2) {
                        //     hotBlocks[i].force.x += 0.00004 * hotBlocks[i].mass
                        // } else {
                        //     hotBlocks[i].force.x -= 0.00004 * hotBlocks[i].mass
                        // }
                    }
                }
            },
            levelRise(growRate = 1) { this.level(true, growRate) },
            levelFall(fallRate = 1) { this.level(false, fallRate) },
            level(isFill, growSpeed = 1) {
                if (!m.isTimeDilated) {
                    if (isFill) {
                        if (this.height < this.maxHeight) {
                            this.height += growSpeed
                            this.min.y -= growSpeed
                            this.max.y = this.min.y + this.height
                        }
                    } else if (this.height > 0) {
                        this.height -= growSpeed
                        this.min.y += growSpeed
                        this.max.y = this.min.y + this.height
                    }
                }
            }
        }
    },
    heatZone(x, y, width, height, { damage = 0.0006, burn = 160, cool = 600, warning = 240, start = 240 } = {}) { //furnace and refinery heat: it glows for warning cycles, burns for burn cycles, then cools for cool cycles, over and over, burn 0 burns for good once it starts, start is cycles until it first burns, run do() in level.customTopLayer
        const hazard = level.hazard(x, y, width, height, damage)
        hazard.isOn = false
        return {
            hazard,
            isBurning: false,
            countdown: Math.max(0, start), //cycles left in this phase
            burn, cool, warning,
            do(isOn = true, isCooling = false) { //isOn false keeps it out, it glows again before it burns, isCooling holds it cool, it burns again cool cycles after, like refinery's buttons
                if (!isOn || isCooling) {
                    this.isBurning = hazard.isOn = false
                    this.countdown = isCooling ? Math.max(this.cool, this.warning) : this.warning
                    return
                }
                if (m.isTimeDilated) { //stopped time stops its clock and damage
                    if (this.isBurning) hazard.heatWarning(0.6)
                    else if (this.countdown < this.warning && this.countdown >= 0) hazard.heatWarning(0.3 * (1 - this.countdown / this.warning))
                    return
                }
                if (this.isBurning) {
                    hazard.heatQuery()
                    if (this.burn > 0 && --this.countdown <= 0) {
                        this.isBurning = hazard.isOn = false
                        this.countdown = Math.max(this.cool, this.warning)
                    }
                    return
                }
                this.countdown--
                if (this.countdown < this.warning && this.countdown >= 0) hazard.heatWarning(0.3 * (1 - this.countdown / this.warning) + 0.06 * Math.random())
                if (this.countdown <= 0) {
                    this.isBurning = hazard.isOn = true
                    this.countdown = this.burn
                }
            },
        }
    },
    pushRiders(platform, spinDamping) { //mover and transport carry the player, blocks, mobs, and power ups touching them toward VxGoal
        const VxGoal = platform.VxGoal
        const isBelowGoal = (who) => (VxGoal > 0 && who.velocity.x < VxGoal) || (VxGoal < 0 && who.velocity.x > VxGoal)
        const canHit = (who) => Matter.Detector.canCollide(platform.collisionFilter, (who.parent || who).collisionFilter)
        const stoppingFriction = 0.5
        if (canHit(player) && Matter.Query.collides(platform, [jumpSensor]).length) {
            m.moverX = VxGoal
            if (isBelowGoal(player)) player.force.x += platform.pushForce * player.mass
            m.Vx = m.side(player.velocity) - VxGoal * m.standCos
        }
        const carry = (who, forceScale, isSpin) => {
            if (who.isMover || who.isDarkMatter || !canHit(who)) return
            if (isBelowGoal(who)) who.force.x += forceScale * platform.pushForce * who.mass
            Matter.Body.setVelocity(who, { x: VxGoal * (1 - stoppingFriction) + who.velocity.x * stoppingFriction, y: who.velocity.y });
            if (isSpin) Matter.Body.setAngularVelocity(who, who.angularVelocity * spinDamping)
        }
        const carryAll = (list, forceScale, isSpin) => {
            const hits = Matter.Query.collides(platform, list)
            for (let i = 0; i < hits.length; i++) { //the platform can be either side of the pair, and carry() skips it
                carry(hits[i].bodyA, forceScale, isSpin)
                carry(hits[i].bodyB, forceScale, isSpin)
            }
        }
        carryAll(body, 1, true)
        carryAll(mob, 1, true)
        carryAll(powerUp, 2, false)
    },
    mover(x, y, width, height, VxGoal = -6, force = VxGoal > 0 ? 0.0005 : -0.0005) {
        //VxGoal below 3 don't move well, maybe try adjusting the force
        x = x + width / 2
        y = y + height / 2
        const rect = map[map.length] = Bodies.rectangle(x, y, width, height, {
            collisionFilter: {
                category: cat.map,
                mask: cat.player | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet //cat.player | cat.map | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet
            },
            inertia: Infinity, //prevents rotation
            isNotHoldable: true,
            friction: 0,
            frictionStatic: 0,
            restitution: 0,
            isClosing: false,
            isMover: true,
            VxGoal: VxGoal,
            pushForce: force,
            push() {
                if (!m.isTimeDilated) level.pushRiders(this, 0.9)
            },
            draw() {
                ctx.beginPath();
                const v = this.vertices;
                ctx.moveTo(v[0].x + 2, v[0].y);
                // for (let i = 1; i < v.length; ++i) ctx.lineTo(v[i].x, v[i].y);
                ctx.lineTo(v[1].x - 2, v[1].y);
                ctx.strokeStyle = "#000"
                ctx.lineWidth = 4;
                ctx.setLineDash([40, 40]);
                ctx.lineDashOffset = (-simulation.cycle * this.VxGoal) % 80;
                ctx.stroke();
                ctx.setLineDash([]);
            },
        });
        Matter.Body.setStatic(rect, true); //make static
        return rect
    },
    transport(x, y, width, height, VxGoal = -6, force = VxGoal > 0 ? 0.0005 : -0.0005) {
        //horizontal moving platform
        //VxGoal below 3 don't move well, maybe try adjusting the force
        x = x + width / 2
        y = y + height / 2
        const rect = body[body.length] = Bodies.rectangle(x, y, width, height, {
            collisionFilter: {
                category: cat.body,
                mask: cat.player | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet //cat.player | cat.map | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet
            },
            inertia: Infinity, //prevents rotation
            isNotHoldable: true,
            friction: 0,
            frictionStatic: 0,
            restitution: 0,
            isClosing: false,
            isMover: true,
            VxGoal: VxGoal,
            pushForce: force,
            move() {
                if (!m.isTimeDilated) {
                    Matter.Body.setPosition(this, { x: this.position.x + this.VxGoal, y: this.position.y }); //horizontal movement
                    level.pushRiders(this, 0.8)
                }
            },
            draw() {
                ctx.beginPath();
                const v = this.vertices;
                ctx.moveTo(v[0].x, v[0].y);
                for (let i = 1; i < v.length; ++i) ctx.lineTo(v[i].x, v[i].y);
                ctx.lineTo(v[0].x, v[0].y);
                ctx.fillStyle = "#586370"
                ctx.fill();
            },
            isPlayerOn() {
                return Matter.Detector.canCollide(this.collisionFilter, player.collisionFilter) && Matter.Query.collides(this, [jumpSensor]).length > 0
            },
            changeDirection(isRight) {
                if (isRight) {
                    this.VxGoal = Math.abs(this.VxGoal)
                    this.pushForce = Math.abs(this.pushForce)
                    if (this.isPlayerOn()) player.force.x += this.trainKickPlayer * this.pushForce * player.mass
                } else {
                    this.VxGoal = -Math.abs(this.VxGoal)
                    this.pushForce = -Math.abs(this.pushForce)
                    if (this.isPlayerOn()) player.force.x += this.trainKickPlayer * this.pushForce * player.mass
                }
            },
            trainSpeed: Math.abs(VxGoal),
            trainKickPlayer: 12 * Math.abs(force),
            isSensing: false,
            stops: { left: x, right: x + 1000 }, //this should probably be reset in the level code for the actual train stops
            trainStop() {
                if (this.isMoving) {
                    this.move();
                    //oscillate back and forth
                    if (this.position.x < this.stops.left) {//stop
                        this.VxGoal = this.trainSpeed
                        this.pushForce = Math.abs(this.pushForce)
                        this.isMoving = false
                        this.isSensing = false
                        if (this.isPlayerOn()) player.force.x += this.trainKickPlayer * player.mass * (this.VxGoal > 0 ? 1 : -1)//give player a kick so they don't fall off
                    } else if (this.position.x > this.stops.right) {//stop
                        this.VxGoal = -this.trainSpeed
                        this.pushForce = -Math.abs(this.pushForce)
                        this.isMoving = false
                        this.isSensing = false
                        if (this.isPlayerOn()) player.force.x += this.trainKickPlayer * player.mass * (this.VxGoal > 0 ? 1 : -1)//give player a kick so they don't fall off
                    }
                } else if (this.isSensing) {
                    if (this.isPlayerOn()) {
                        this.isMoving = true
                        this.move(); //needs to move out of the stop range
                        if (this.isPlayerOn()) {
                            Matter.Body.setVelocity(player, { x: this.VxGoal, y: player.velocity.y });
                        }
                    } else if (this.position.x > this.stops.right && player.position.x < this.stops.left + 500) {//head to other stop if the player is far away
                        this.changeDirection(false) //go left
                        this.isMoving = true
                        this.move(); //needs to move out of the stop range
                    } else if (this.position.x < this.stops.left && player.position.x > this.stops.right - 500) {//head to other stop if the player is far away
                        this.changeDirection(true) //go right
                        this.isMoving = true
                        this.move(); //needs to move out of the stop range
                    }
                } else if (!this.isPlayerOn()) {//wait until player is off the train to start sensing
                    this.isSensing = true
                }
            },
        });
        Matter.Body.setStatic(rect, true); //make static
        Composite.add(engine.world, rect); //add to world
        rect.classType = "body"
        return rect
    },
    chain(x, y, angle = 0, isAttached = true, len = 15, radius = 20, stiffness = 1, damping = 1) {
        const gap = 2 * radius
        const unit = {
            x: Math.cos(angle),
            y: Math.sin(angle)
        }
        for (let i = 0; i < len; i++) {
            body[body.length] = Bodies.polygon(x + gap * unit.x * i, y + gap * unit.y * i, 12, radius, {
                inertia: Infinity,
                isNotHoldable: true
            });
            const who = body[body.length - 1]
            who.collisionFilter.category = cat.body;
            who.collisionFilter.mask = cat.player | cat.body | cat.bullet | cat.mob | cat.mobBullet
            Composite.add(engine.world, who); //add to world
            who.classType = "body"
        }
        for (let i = 1; i < len; i++) { //attach blocks to each other
            consBB[consBB.length] = Constraint.create({
                bodyA: body[body.length - i],
                bodyB: body[body.length - i - 1],
                stiffness: stiffness,
                damping: damping
            });
            Composite.add(engine.world, consBB[consBB.length - 1]);
        }
        cons[cons.length] = Constraint.create({ //pin first block to a point in space
            pointA: {
                x: x,
                y: y
            },
            bodyB: body[body.length - len],
            stiffness: 1,
            damping: damping
        });
        Composite.add(engine.world, cons[cons.length - 1]);
        if (isAttached) {
            cons[cons.length] = Constraint.create({ //pin last block to a point in space
                pointA: {
                    x: x + gap * unit.x * (len - 1),
                    y: y + gap * unit.y * (len - 1)
                },
                bodyB: body[body.length - 1],
                stiffness: 1,
                damping: damping
            });
            Composite.add(engine.world, cons[cons.length - 1]);
        }
    },
    //******************************************************************************************************************
    //******************************************************************************************************************
    //******************************************************************************************************************
    //******************************************************************************************************************
    initialPowerUps() {
        const isLorePortals = localSettings.loreCount === 6 //the final lore run starts with portals instead of a gun and a field, right away at any difficulty
        if (isLorePortals) {
            m.setField("portal")
            powerUps.isFieldSpawned = true //so the first boss doesn't drop a field that would replace portals
        }
        //wait to spawn power ups until unpaused
        //power ups don't spawn in experiment mode, so they don't get removed at the start of experiment mode
        const goal = simulation.cycle + 10
        function cycle() {
            if (simulation.cycle > goal) {
                const initSeed = (typeof seedRng !== "undefined" && seedRng.seed) ? `${seedRng.seed}:initialPowerUps` : ""
                level.withLevelSeed(initSeed, () => {
                    if (!isLorePortals) powerUps.spawnStartingPowerUps(2095 + 20 * (Math.random() - 0.5), -2200);
                    if (!simulation.difficultyOptions.isFewerAmmoHeal) {
                        powerUps.spawn(2095, -2300, "heal", false);
                        powerUps.spawn(2095, -2100, "heal", false);
                        if (simulation.difficultyMode <= 2) {
                            powerUps.spawn(2095, -2400, "heal", false);
                            powerUps.spawn(2095, -2550, "ammo", false);
                            powerUps.spawn(2095, -2120, "research", false);
                        }
                        if (simulation.difficultyMode === 1) {
                            powerUps.spawn(2095, -2600, "ammo", false);
                            powerUps.spawn(2095, -2120, "research", false);
                        }
                    }
                    if (!simulation.difficultyOptions.isFewerResearch) {
                        powerUps.spawn(2095, -2060, "research", false);
                    }
                    //spin the power ups to prevent them from stacking awkwardly
                    for (let i = 0; i < powerUp.length; i++) {
                        Matter.Body.setAngularVelocity(powerUp[i], 5 * (Math.random() - 0.5))
                    }
                })
            } else {
                requestAnimationFrame(cycle);
            }
        }
        requestAnimationFrame(cycle);
    },
    maps: {
        template() {
            // level.announceMobTypes()
            simulation.enableConstructMode()
            level.setPosToSpawn(0, -50); //normal spawn
            level.exit.x = 1500;
            level.exit.y = -1875;
            spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20); //bump for level entrance
            spawn.mapRect(level.exit.x, level.exit.y + 20, 100, 20); //bump for level exit
            level.defaultZoom = 1800
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "#d8dadf";
            // color.map = "#444" //custom map color

            level.custom = () => {
                level.exit.drawAndCheck();

                level.enter.draw();
            };
            level.customTopLayer = () => { };

            spawn.mapRect(-100, 0, 1000, 100);
            // powerUps.spawnStartingPowerUps(1475, -1175);
            // spawn.debris(750, -2200, 3700, 16); //16 debris per level
            // spawn.bodyRect(1540, -1110, 300, 25, 0.9);
            // spawn.randomSmallMob(1300, -70);
            // spawn.randomMob(2650, -975, 0.8);
            // spawn.randomGroup(1700, -900, 0.4);
            // spawn.randomLevelBoss(2200, -1300);
            // spawn.secondaryBossChance(100, -1500)
            powerUps.addResearchToLevel() //needs to run after mobs are spawned
        },
        testing() {
            // simulation.enableConstructMode() //tech.giveTech('motion sickness')  //used to build maps in testing mode
            // level.setPosToSpawn(6172, -230); //near exit spawn
            // spawn.mapRect(6100, -205, 300, 200); //something to stand on to get to exit fast
            level.setPosToSpawn(150, -450); //original spawn
            level.exit.x = 6507
            level.exit.y = -220

            // level.mirrorExperimental(-352, -650, 200, 250, "right", 1, 0.1, "#026", 0.5, 60);
            // level.mirrorExperimental(-150, -400, 1300, 550, "above", 0.3, 0, "#040", 0.6, 0);
            // level.mirrorPixel(-352, -650, 200, 250, "right", 1, 0.1, "#632", 8, 0.02);
            // level.mirror(-150, -900, 900, 250, "below", 1, 0.1, "#040");
            // level.mirror(750, 0, 3750, 800, "above", 1, 0.1, "#040");

            // spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20);
            // level.mirrorDoors.exit.set(6700, -375);
            //mirror entrance
            spawn.mapRect(-150, -650, 75, 75);
            // level.mirrorDoors.enter.set(-150, -575);


            document.body.style.backgroundColor = "#ddd";
            // color.map = "#444" //custom map color
            level.defaultZoom = 1500
            simulation.zoomTransition(level.defaultZoom)

            const mover = level.mover(2800, -300, 1000, 25); //x,y,width.height,VxGoal,force

            const train = level.transport(2900, -500, 500, 25, 8); //x,y,width.height,VxGoal,force
            const spinner = level.spinner(5730 - 250, -700 - 20, 500, 40, 0.003, 0, 0, 0.01); //centered at (5730, -700)
            // spawn.bodyRect(500, -500, 50, 50);
            const button = level.button(2535, -200)
            // spawn.bodyRect(250, -450, 50, 50); //block on button

            // const wind = []
            // wind.push(level.wind(975, -160, 600, 150, { x: 0.01, y: 0 }))
            // wind.push(level.wind(1750, -475, 75, 475, { x: 0, y: -0.01 }))
            // wind.push(level.wind(975, -825, 475, 75, { x: 0, y: -0.01 }))

            level.custom = () => {

                //oscillate back and forth
                if (train.position.x < 2000) {
                    train.changeDirection(true) //go right
                } else if (train.position.x > 4000) {
                    train.changeDirection(false) //go left
                }
                if (!button.isUp) train.move();

                mover.push();
                ctx.fillStyle = "#d4d4d4"
                ctx.fillRect(2500, -475, 200, 300)

                // ctx.fillStyle = "#ddd"
                // ctx.fillRect(-150, -1000, 6875, 1000);
                ctx.fillStyle = "rgba(0,255,255,0.1)";
                ctx.fillRect(6400, -550, 300, 350);
                // The mirror exit is checked by mirrorDoors.update().
                level.enter.draw();
                level.exit.drawAndCheck();
            };
            level.customTopLayer = () => {
                train.draw()
                mover.draw();
                button.query();
                button.draw();
                ctx.fillStyle = "#233"
                ctx.beginPath();
                ctx.arc(spinner.pointA.x, spinner.pointA.y, 9, 0, 2 * Math.PI);
                ctx.fill();
                ctx.fillStyle = "rgba(0,0,0,0.1)"
                ctx.fillRect(-150, -650, 900, 250)

                // for (let i = 0; i < wind.length; i++) wind[i].do()
            };

            // spawn.bodyRect(-150, -450, 100, 50);
            // spawn.bodyRect(-150, -600, 75, 150);
            spawn.bodyRect(775, -75, 50, 75);
            spawn.bodyRect(4250, -350, 250, 350); //about as a big a block as possible


            spawn.mapRect(-950, 0, 8200, 800); //ground
            spawn.mapRect(-950, -1200, 800, 1400); //left wall
            spawn.mapRect(-950, -1800, 3450, 800); //roof
            spawn.mapRect(2700, -1800, 4000, 800); //roof
            spawn.mapRect(-250, -400, 1000, 600); // shelf
            spawn.mapRect(-250, -1200, 1000, 550); // shelf roof
            // for (let i = 0; i < 10; ++i) powerUps.spawn(550, -800, "ammo", false);

            function blockDoor(x, y, blockSize = 58) {
                spawn.mapRect(x, y - 290, 40, 60); // door lip
                spawn.mapRect(x, y, 40, 50); // door lip
                for (let i = 0; i < 4; ++i) spawn.bodyRect(x + 5, y - 260 + i * blockSize, 30, blockSize);
            }

            spawn.mapRect(2500, -1200, 200, 750); //right wall
            // spawn.mapRect(2500, -200, 200, 300); //right wall
            spawn.mapRect(4500, -1200, 200, 650); //right wall
            spawn.mapRect(725, -325, 50, 375);


            blockDoor(4585, -310)
            spawn.mapRect(4500, -300, 200, 400); //right wall
            // spawn.mapRect(6400, -1200, 400, 750); //right wall
            spawn.mapRect(6400, -200, 400, 300); //right wall
            // Right wall with a walk-in mirror pocket (6700, -375, 75, 175).
            spawn.mapRect(6700, -1800, 800, 1425); //above the mirror
            spawn.mapRect(6775, -375, 725, 175); //back of the pocket
            spawn.mapRect(6700, -200, 800, 1000); //below the mirror

            spawn.mapVertex(2600, 25, "-600 0  -150 -300  150 -300  600 0");
            spawn.mapVertex(2600, -35, "-300 0  -150 -300  150 -300  300 0");
            spawn.mapVertex(2600, -1800, "-600 0  -150 300  150 300  600 0");
            //place to hide
            spawn.mapRect(4650, -300, 1150, 50);
            spawn.mapRect(5750, -300, 50, 200);
            spawn.mapRect(5575, -100, 50, 125);
            spawn.mapRect(5300, -275, 50, 175);
            spawn.mapRect(5050, -100, 50, 150);
            spawn.mapRect(4790, -275, 50, 175);
            spawn.mapRect(-950, -3250, 850, 1750);
            //roof
            spawn.mapRect(-175, -2975, 300, 1425);
            spawn.mapRect(75, -2650, 325, 1150);
            // spawn.mapRect(375, -2225, 250, 650);
            spawn.mapRect(4075, -2125, 700, 800);
            spawn.mapRect(4450, -2950, 675, 1550);
            spawn.mapRect(4875, -3625, 725, 2225);
            spawn.mapRect(5525, -4350, 1725, 2925);
            spawn.mapRect(7200, -5125, 300, 3900);
            spawn.mapRect(-1150, -9175, 700, 5750); ///wall to climb


            //???
            // m.addHealth(Infinity)

            // spawn.starter(1900, -500, 200) //big boy
            // spawn.starter(1900, -500, 100) //big boy
            // for (let i = 0; i < 10; ++i) spawn.launcher(1900, -500)
            // spawn.suckerBoss(1900, -500)
            // spawn.launcherBoss(3200, -500)
            // spawn.laserTargetingBoss(1700, -500)
            // spawn.powerUpBoss(1900, -500)
            // spawn.powerUpBossBaby(3200, -500)
            // spawn.dragonFlyBoss(1700, -500)
            // spawn.streamBoss(3200, -500)
            // spawn.pulsarBoss(1700, -500)
            // spawn.spawnerBossCulture(3200, -500)
            // spawn.grenadierBoss(1700, -500)
            // spawn.growBossCulture(3200, -500)
            // spawn.blinkBoss(1700, -500)
            // spawn.snakeSpitBoss(3200, -500)
            // spawn.laserBombingBoss(1700, -500)
            // spawn.launcherBoss(3200, -500)
            // spawn.blockBoss(1700, -500)
            // spawn.blinkBoss(3200, -500)
            // spawn.spiderBoss(1700, -500)
            // spawn.tetherBoss(1700, -500) //go to actual level?
            // spawn.revolutionBoss(1900, -500)
            // spawn.bomberBoss(1400, -500)
            // spawn.cellBossCulture(1600, -500)
            // spawn.shieldingBoss(1700, -500)

            // for (let i = 0; i < 10; ++i) spawn.bodyRect(1600 + 5, -500, 30, 40);
            // for (let i = 0; i < 4; i++) spawn.starter(1900, -500)
            // spawn.pulsar(1900, -500)
            // spawn.shield(mob[mob.length - 1], 1900, -500, 1);
            // mob[mob.length - 1].isShielded = true
            // spawn.nodeGroup(1200, 0, "grenadier")
            // spawn.blinkBoss(1200, -500)
            // spawn.suckerBoss(2900, -500)
            // spawn.randomMob(1600, -500)
        },
        null() {
            level.levels.pop(); //remove lore level from rotation

            level.setPosToSpawn(0, -50); //normal spawn
            // spawn.mapRect(level.enter.x, level.enter.y + 25, 100, 10);
            level.exit.x = 0;
            level.exit.y = 40000;
            level.defaultZoom = 1300
            simulation.zoomTransition(level.defaultZoom)
            // document.body.style.backgroundColor = "#aaa";
            document.body.style.backgroundColor = "#ddd";
            const updateMapColor = () => {
                color.map = localSettings.isHideHUD || simulation.draw.isLineOfSight() ? "#586363" : "transparent"
            }
            updateMapColor()
            // console.log(level.onLevel, level.levels)
            //start a conversation based on the number of conversations seen
            if (localSettings.loreCount > lore.conversation.length - 1) localSettings.loreCount = lore.conversation.length - 1; //repeat final conversation if lore count is too high
            if (!simulation.isCheating && localSettings.loreCount < lore.conversation.length) {
                lore.testSpeechAPI() //see if speech is working
                lore.chapter = localSettings.loreCount //set the chapter to listen to to be the lore level (you can't use the lore level because it changes during conversations)
                lore.sentence = 0 //what part of the conversation to start on
                lore.conversation[lore.chapter][lore.sentence]()
                localSettings.loreCount++ //hear the next conversation next time you win
                if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
            }

            // mirrorPixel(x, y, width, height, direction = "right", opacity = 1, tintOpacity = 0, tintColor = "#040", pixelSize = 8, glitch = 0) {
            // level.mirrorPixel(-500, 0, 1000, 175, "above", 1, 0, "#fff", 16, 0.01);
            // level.mirrorPixel(-1799, -1749, 3598, 950, "below", 1);
            // level.mirrorPixel(-1799, 799, 3598, 950, "above", 1);
            // level.mirrorPixel(-2749, -1749, 950, 3498, "right", 1); // Side mirrors span the ceiling and floor mirrors to fill the corners.
            // level.mirrorPixel(1799, -1749, 950, 3498, "left", 1);
            level.mirror(-500, 0, 1000, 175, "above", 1);
            level.mirror(-1799, -1749, 3598, 950, "below", 1);
            level.mirror(-1799, 799, 3598, 950, "above", 1);
            level.mirror(-2749, -1749, 950, 3498, "right", 1);  // Side mirrors span the ceiling and floor mirrors to fill the corners.
            level.mirror(1799, -1749, 950, 3498, "left", 1);

            // const hazardSlime = level.hazard(-1800, 150, 3600, 650, 0.004, "hsla(160, 100%, 35%,0.75)")
            level.isHazardRise = false //this is set to true to make the slime rise up
            const hazardSlime = level.hazard(-1800, -800, 3600, 1600, 0.004)
            hazardSlime.height -= 950
            hazardSlime.min.y += 950
            hazardSlime.max.y = hazardSlime.min.y + hazardSlime.height
            const circle = {
                x: 0,
                y: -500,
                radius: 50
            }
            level.custom = () => {
                updateMapColor()
                //draw wide line
                ctx.beginPath();
                ctx.moveTo(circle.x, -800)
                ctx.lineTo(circle.x, circle.y)
                ctx.lineWidth = 40;
                ctx.strokeStyle = lore.talkingColor //"#d5dddd" //"#bcc";
                ctx.globalAlpha = 0.03;
                ctx.stroke();
                ctx.globalAlpha = 1;
                //support pillar
                // ctx.fillStyle = "rgba(0,0,0,0.2)";
                // ctx.fillRect(-25, 175, 50, 1000);

                //draw circles
                ctx.beginPath();
                ctx.arc(circle.x, circle.y, circle.radius, 0, 2 * Math.PI);
                ctx.fillStyle = "#bcc"
                ctx.fill();
                ctx.lineWidth = 2;
                ctx.strokeStyle = "#abb";
                ctx.stroke();

                ctx.beginPath();
                ctx.arc(circle.x, circle.y, circle.radius / 8, 0, 2 * Math.PI);
                ctx.fillStyle = lore.talkingColor //"#dff"
                ctx.fill();

                // level.enter.draw();
            };
            let sway = {
                x: 0,
                y: 0
            }
            let phase = -Math.PI / 2
            level.customTopLayer = () => {
                ctx.fillStyle = "rgba(0,0,0,0.1)";
                ctx.fillRect(-1950, -950, 3900, 1900);
                //draw center circle lines
                ctx.beginPath();
                const step = Math.PI / 20
                const horizontalStep = 85
                if (simulation.isCheating) phase += 0.3 * Math.random() * Math.random() //(m.pos.x - circle.x) * 0.0005 //0.05 * Math.sin(simulation.cycle * 0.030)
                // const sway = 5 * Math.cos(simulation.cycle * 0.007)
                sway.x = sway.x * 0.995 + 0.005 * (m.pos.x - circle.x) * 0.05 //+ 0.04 * Math.cos(simulation.cycle * 0.01)
                sway.y = 2.5 * Math.sin(simulation.cycle * 0.015)
                for (let i = -19.5; i < 20; i++) {
                    const where = {
                        x: circle.x + circle.radius * Math.cos(i * step + phase),
                        y: circle.y + circle.radius * Math.sin(i * step + phase)
                    }
                    ctx.moveTo(where.x, where.y);
                    ctx.bezierCurveTo(sway.x * Math.abs(i) + where.x, where.y + 25 * Math.abs(i) + 60 + sway.y * Math.sqrt(Math.abs(i)),
                        sway.x * Math.abs(i) + where.x + horizontalStep * i, where.y + 25 * Math.abs(i) + 60 + sway.y * Math.sqrt(Math.abs(i)),
                        horizontalStep * i, -800);
                }
                ctx.lineWidth = 0.5;
                ctx.strokeStyle = "#899";
                ctx.stroke();
                hazardSlime.query();
                if (level.isHazardRise) hazardSlime.level(true)
                //draw wires
                // ctx.beginPath();
                // ctx.moveTo(-500, -800);
                // ctx.quadraticCurveTo(-800, -100, -1800, -375);
                // ctx.moveTo(-600, -800);
                // ctx.quadraticCurveTo(-800, -200, -1800, -325);
                // ctx.lineWidth = 1;
                // ctx.strokeStyle = "#9aa";
                // ctx.stroke();
            };


            spawn.mapRect(-3000, 800, 5000, 1200); //bottom
            spawn.mapRect(-2000, -2000, 5000, 1200); //ceiling
            spawn.mapRect(-3000, -2000, 1200, 3400); //left
            spawn.mapRect(1800, -1400, 1200, 3400); //right

            // spawn.mapRect(-500, 0, 1000, 50);
            spawn.mapRect(-500, 0, 1000, 175);//center platform
            // spawn.mapRect(-500, -25, 25, 50); //edge shelf
            // spawn.mapRect(475, -25, 25, 50); //edge shelf
        },
        initial() {
            let isWireless = false //the secret run has no wires, so level.custom removes the difficulty power up where spawn.wireHead() would
            if (level.levelsCleared === 0) { //if this is the 1st level of the game
                level.initialPowerUps()
                if (level.levelsCleared === 0) powerUps.directSpawn(-60, -950, "difficulty", false);

                if (!simulation.isCheating && !m.isShipMode && !build.isExperimentRun) {
                    if (!titlePage.isSecretRun) { //the title page easter egg drops the player in from above, without wires, see titlePage.secretStart() in js/title.js
                        spawn.wireFoot();
                        spawn.wireFootLeft();
                        spawn.wireKnee();
                        spawn.wireKneeLeft();
                        spawn.wireHead();
                    } else {
                        isWireless = true
                    }
                } else {
                    simulation.isCheating = true;
                }

                if (localSettings.levelsClearedLastGame < 3) {
                } else if (!build.isExperimentRun) {
                    simulation.trails(70)
                    //bonus power ups for clearing runs in the last game
                    if (!simulation.isCheating && localSettings.levelsClearedLastGame > 1) {
                        for (let i = 0; i < localSettings.levelsClearedLastGame / 3; i++) powerUps.spawn(2095 + 2 * Math.random(), -1270 - 50 * i, "tech", false); //spawn a tech for levels cleared in last game
                        simulation.inGameConsole(`for (let i <span class='color-symbol'>=</span> 0; i <span class='color-symbol'><</span> localSettings.levelsClearedLastGame <span class='color-symbol'>/</span> 3; i<span class='color-symbol'>++</span>)`);
                        simulation.inGameConsole(`{ powerUps.spawn(m.pos.x, m.pos.y, "tech") <em>//simulation superposition</em>}`);
                        localSettings.levelsClearedLastGame = 0 //after getting bonus power ups reset run history
                        if (localSettings.isAllowed) localStorage.setItem("localSettings", JSON.stringify(localSettings)); //update local storage
                    }
                }
                spawn.mapRect(2025, 0, 150, 50); //lid to floor hole
            } else {
                for (let i = 0; i < 60; i++) {
                    setTimeout(() => {
                        if (level.levels[level.onLevel] === "initial") spawn.sneaker(2100, -1500 - 50 * i);
                    }, 2000 + 500 * i);
                }
            }


            //pre-draw the complex letter path to save processing
            // simulation.draw.font.drawString('w', 450, -815)
            // simulation.draw.font.drawString('a s d', 395, -750)
            // simulation.draw.font.drawString('t', 380, -935)
            // simulation.draw.font.drawString('right mouse click', 1950, -940)

            // simulation.draw.font.drawString('fire and field', 1750, -860)
            // simulation.draw.font.drawString('abcdefghijklmnopqrstuvwxyz', 110, -350)
            //run this in the level.custom loop to draw the letters
            // ctx.strokeStyle = "#fff"
            // ctx.lineWidth = 3;
            // ctx.beginPath()
            // ctx.stroke(simulation.draw.font.word)

            const wires = new Path2D() //pre-draw the complex lighting path to save processing
            wires.moveTo(-150, -275)
            wires.lineTo(80, -275)
            wires.lineTo(80, -1000)
            wires.moveTo(-150, -265)
            wires.lineTo(90, -265)
            wires.lineTo(90, -1000)
            wires.moveTo(-150, -255)
            wires.lineTo(100, -255)
            wires.lineTo(100, -1000)
            wires.moveTo(-150, -245)
            wires.lineTo(1145, -245)
            wires.lineTo(1145, 0)
            wires.moveTo(-150, -235)
            wires.lineTo(1135, -235)
            wires.lineTo(1135, 0)
            wires.moveTo(-150, -225)
            wires.lineTo(1125, -225)
            wires.lineTo(1125, 0)
            wires.moveTo(-150, -215)
            wires.lineTo(460, -215)
            wires.lineTo(460, 0)
            wires.moveTo(-150, -205)
            wires.lineTo(450, -205)
            wires.lineTo(450, 0)
            wires.moveTo(-150, -195)
            wires.lineTo(440, -195)
            wires.lineTo(440, 0)

            wires.moveTo(1155, 0)
            wires.lineTo(1155, -450)
            wires.lineTo(1000, -450)
            wires.lineTo(1000, -1000)
            wires.moveTo(1165, 0)
            wires.lineTo(1165, -460)
            wires.lineTo(1010, -460)
            wires.lineTo(1010, -1000)
            wires.moveTo(1175, 0)
            wires.lineTo(1175, -470)
            wires.lineTo(1020, -470)
            wires.lineTo(1020, -1000)
            wires.moveTo(1185, 0)
            wires.lineTo(1185, -480)
            wires.lineTo(1030, -480)
            wires.lineTo(1030, -1000)
            wires.moveTo(1195, 0)
            wires.lineTo(1195, -490)
            wires.lineTo(1040, -490)
            wires.lineTo(1040, -1000)

            wires.moveTo(1625, -1000)
            wires.lineTo(1625, 0)
            wires.moveTo(1635, -1000)
            wires.lineTo(1635, 0)
            wires.moveTo(1645, -1000)
            wires.lineTo(1645, 0)
            wires.moveTo(1655, -1000)
            wires.lineTo(1655, 0)
            wires.moveTo(1665, -1000)
            wires.lineTo(1665, 0)

            wires.moveTo(1675, -465)
            wires.lineTo(2325, -465)
            wires.lineTo(2325, 0)
            wires.moveTo(1675, -455)
            wires.lineTo(2315, -455)
            wires.lineTo(2315, 0)
            wires.moveTo(1675, -445)
            wires.lineTo(2305, -445)
            wires.lineTo(2305, 0)
            wires.moveTo(1675, -435)
            wires.lineTo(2295, -435)
            wires.lineTo(2295, 0)

            wires.moveTo(2335, 0)
            wires.lineTo(2335, -710)
            wires.lineTo(2600, -710)
            wires.moveTo(2345, 0)
            wires.lineTo(2345, -700)
            wires.lineTo(2600, -700)
            wires.moveTo(2355, 0)
            wires.lineTo(2355, -690)
            wires.lineTo(2600, -690)

            // let isSpawnedWarp = false
            const tubeCycle = m.cycle + 300 //power ups fall down the tube for 5 seconds after the level starts, m.cycle isn't reset between runs
            level.custom = () => {
                if (isWireless && m.pos.x > 1300) { //past the head wire's breaking point, so the starting power ups can't be collected and then the difficulty changed to spawn them again
                    isWireless = false
                    for (let i = powerUp.length - 1; i > -1; i--) {
                        if (powerUp[i].name === "difficulty") {
                            Matter.Composite.remove(engine.world, powerUp[i]);
                            powerUp.splice(i, 1);
                        }
                    }
                }
                //push around power ups stuck in the tube wall
                if (!(simulation.cycle % 30)) {
                    for (let i = 0, len = powerUp.length; i < len; i++) {
                        if (powerUp[i].name === "instructions") {
                            if (simulation.isCheating) {
                                Matter.Composite.remove(engine.world, powerUp[i]);
                                powerUp.splice(i, 1);
                                break
                            }
                        } else if (powerUp[i].position.y < -1000) {
                            if (m.cycle > tubeCycle) { //still in the tube, move it out
                                Matter.Body.setPosition(powerUp[i], {
                                    x: 2075 + 50 * Math.random(),
                                    y: -900 + 100 * Math.random()
                                });
                            } else {
                                powerUp[i].force.x += 0.01 * (Math.random() - 0.5) * powerUp[i].mass
                            }
                        }

                    }
                }
                //draw binary number
                const binary = (localSettings.runCount >>> 0).toString(2)
                const height = 20
                const width = 8
                const yOff = -40 //-580
                let xOff = -130 //2622
                ctx.strokeStyle = "#bff"
                ctx.lineWidth = 1.5;
                ctx.beginPath()
                for (let i = 0; i < binary.length; i++) {
                    if (binary[i] === "0") {
                        ctx.moveTo(xOff, yOff)
                        ctx.lineTo(xOff, yOff + height)
                        ctx.lineTo(xOff + width, yOff + height)
                        ctx.lineTo(xOff + width, yOff)
                        ctx.lineTo(xOff, yOff)
                        xOff += 10 + width
                    } else {
                        ctx.moveTo(xOff, yOff)
                        ctx.lineTo(xOff, yOff + height)
                        xOff += 10
                    }
                }
                ctx.stroke();

                ctx.beginPath()
                ctx.strokeStyle = "#ccc"
                ctx.lineWidth = 5;
                ctx.stroke(wires);

                //squares that look like they keep the wires in place
                ctx.beginPath()
                ctx.rect(1600, -500, 90, 100)
                ctx.rect(-55, -285, 12, 100)
                ctx.rect(1100, -497, 8, 54)
                ctx.rect(2285, -200, 80, 10)
                ctx.rect(1110, -70, 100, 10)
                ctx.fillStyle = "#ccc"
                ctx.fill()

                //exit room
                ctx.fillStyle = "#f2f2f2"
                ctx.fillRect(2600, -600, 400, 300)

                // level.enter.draw();
                level.exit.drawAndCheck();

                //words, instructions
                // ctx.strokeStyle = "#fff"
                // ctx.lineWidth = 3;
                // ctx.beginPath()
                // ctx.stroke(simulation.draw.font.word)
            };

            level.customTopLayer = () => {
                //exit room glow
                ctx.fillStyle = "rgba(0,255,255,0.05)"
                ctx.fillRect(2600, -600, 400, 300)
                //draw shade for ceiling tech
                ctx.fillStyle = simulation.draw.mapColor("rgba(68, 68, 68,0.95)")
                ctx.fillRect(2030, -2800, 150, 1800);
                ctx.fillRect(2030, 0, 150, 1800);
                ctx.fillStyle = simulation.draw.mapColor("rgba(68, 68, 68,0.98)")
                // ctx.fillRect(-2750, -300, 2600, 125);
                ctx.fillRect(-2925, -2800, 2775, 2650);
            };
            level.setPosToSpawn(460, -100); //normal spawn
            // level.enter.x = -1000000; //hide enter graphic for first level by moving to the far left
            level.exit.x = 2800;
            level.exit.y = -325;
            level.exit.bottomOffset = 25; // Match the exit-room floor at y = -300.
            // spawn.mapRect(level.exit.x, level.exit.y + 25, 100, 100); //exit bump
            simulation.zoomScale = 1000 //1400 is normal
            level.defaultZoom = 1600
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "#e1e1e1";

            // spawn.mapRect(-2750, -2800, 2600, 4600); //left wall
            spawn.mapRect(-2750, -2800, 2600, 2515);
            spawn.mapRect(-3275, -185, 3125, 1985);
            requestAnimationFrame(() => { powerUps.directSpawn(-2315, -3050, "instructions", false); });
            spawn.mapRect(-3275, -2800, 400, 3250);
            spawn.mapRect(-2775, -575, 50, 25);
            spawn.mapRect(-2775, -950, 50, 25);
            spawn.mapRect(-2775, -1325, 50, 25);
            spawn.mapRect(-2775, -1700, 50, 25);
            spawn.mapRect(-2775, -2075, 50, 25);
            spawn.mapRect(-2775, -2450, 50, 25);

            spawn.mapRect(3000, -2800, 2600, 4600); //right wall
            // spawn.mapRect(-250, 0, 3600, 1800); //ground
            spawn.mapRect(-250, 0, 2300, 1800); //ground

            // Matter.Body.setVelocity(map[map.length - 1], { x: 10, y: -10 });
            spawn.mapRect(2150, 0, 1200, 1800); //ground
            spawn.mapRect(2025, -3, 25, 15); //lip on power up chamber
            spawn.mapRect(2150, -3, 25, 15); //lip on power up chamber

            // spawn.mapRect(-250, -2800, 3600, 1800); //roof
            spawn.mapRect(-250, -2800, 2300, 1800); //split roof
            map[map.length - 1].friction = 0
            map[map.length - 1].frictionStatic = 0
            spawn.mapRect(2150, -2800, 1200, 1800); //split roof
            map[map.length - 1].friction = 0
            map[map.length - 1].frictionStatic = 0
            spawn.mapRect(2025, -1010, 25, 13); //lip on power up chamber
            spawn.mapRect(2150, -1010, 25, 13); //lip on power up chamber

            spawn.mapRect(2600, -300, 500, 500); //exit shelf
            spawn.mapRect(2600, -1200, 500, 600); //exit roof
            spawn.mapRect(-95, -1100, 80, 110); //wire source
            spawn.mapRect(410, -10, 90, 20); //small platform for player

            spawn.bodyRect(2425, -120, 70, 50);
            spawn.bodyRect(2400, -100, 100, 60);
            spawn.bodyRect(2500, -150, 100, 130); //exit step
        },
        final() {
            // color.map = "rgba(0,0,0,0.8)"
            const slime = level.hazard(simulation.isHorizontalFlipped ? 150 - 860 : -150, -360, 880, 259) //x, y, width, height, damage = 0.002) {
            slime.height -= slime.maxHeight - 150 //start slime at zero
            slime.min.y += slime.maxHeight
            slime.max.y = slime.min.y + slime.height
            let finalBoss = null
            const isPacifistRun = mobs.isPacifist() && !simulation.isCheating //no final boss, just starters
            let isNullDoorOpen = false
            let pacifistCycles = 0
            const pacifistWin = () => { //a pacifist run has no boss to kill, so the run is won after 20 seconds
                if (isPacifistRun && !isNullDoorOpen && pacifistCycles !== null && ++pacifistCycles > 1200) {
                    pacifistCycles = null
                    spawn.winRun()
                }
            }

            // Match the cable-filled infrastructure of the initial level, scaled to this arena.
            // Each route continues into a wall so the visible room feels like one section of a larger machine.
            const wireBundles = []
            const addWireBundle = (points, count = 3, spacing = 10) => {
                const wires = new Path2D()
                const center = (count - 1) * 0.5
                for (let i = 0; i < count; i++) {
                    const offset = (i - center) * spacing
                    wires.moveTo(points[0].x + offset, points[0].y + offset)
                    for (let j = 1; j < points.length; j++) wires.lineTo(points[j].x + offset, points[j].y + offset)
                }
                wireBundles.push(wires)
            }
            addWireBundle([{ x: 720, y: -1190 }, { x: 900, y: -1190 }, { x: 900, y: -660 }, { x: 1580, y: -660 }, { x: 1580, y: 50 }], 4)
            addWireBundle([{ x: 586, y: -500 }, { x: 586, y: -360 }, { x: 1230, y: -360 }, { x: 1230, y: 50 }], 3)
            addWireBundle([{ x: 1780, y: -1600 }, { x: 1780, y: -1160 }, { x: 2440, y: -1160 }, { x: 2440, y: -762 }, { x: 2984, y: -762 }], 5)
            addWireBundle([{ x: 2780, y: -1600 }, { x: 2780, y: -850 }, { x: 2984, y: -850 }, { x: 2984, y: -762 }], 3)
            addWireBundle([{ x: 2984, y: -762 }, { x: 3860, y: -762 }, { x: 3860, y: -450 }], 5)
            addWireBundle([{ x: 3860, y: 50 }, { x: 3860, y: -450 }, { x: 4540, y: -450 }, { x: 4540, y: -1600 }], 4)
            addWireBundle([{ x: 5050, y: -1600 }, { x: 5050, y: -1110 }, { x: 5390, y: -1110 }], 3)
            addWireBundle([{ x: 5390, y: -720 }, { x: 4800, y: -720 }, { x: 4800, y: 50 }], 3)
            addWireBundle([{ x: 2100, y: 50 }, { x: 2100, y: -560 }, { x: 2984, y: -560 }, { x: 2984, y: -762 }], 5)

            //Keep the main junction route through the last phase and randomize the other eight.
            const removableWireOrder = [0, 1, 3, 4, 5, 6, 7, 8]
            for (let i = removableWireOrder.length - 1; i > 0; i--) {
                const j = Math.floor(Math.random() * (i + 1))
                const swap = removableWireOrder[i]
                removableWireOrder[i] = removableWireOrder[j]
                removableWireOrder[j] = swap
            }
            const wireDrawOrder = [2, ...removableWireOrder]
            const wireDrawRank = []
            for (let i = 0; i < wireDrawOrder.length; i++) wireDrawRank[wireDrawOrder[i]] = i

            const drawInfrastructure = () => {
                let visibleWireCount = wireBundles.length
                if (finalBoss) {
                    if (!finalBoss.alive || finalBoss.health <= 0) {
                        visibleWireCount = 0
                    } else if (finalBoss.health < 0.25) {
                        visibleWireCount = 3
                    } else if (finalBoss.health < 0.5) {
                        visibleWireCount = 5
                    } else if (finalBoss.health < 0.75) {
                        visibleWireCount = 7
                    }
                }
                const isWireVisible = index => wireDrawRank[index] < visibleWireCount

                ctx.save()
                if (simulation.isHorizontalFlipped) ctx.scale(-1, 1)
                ctx.strokeStyle = "#d0d0d0"
                ctx.lineWidth = 5
                for (let i = 0; i < visibleWireCount; i++) ctx.stroke(wireBundles[wireDrawOrder[i]])

                //Draw each bundle's clamps only while that bundle is still visible.
                ctx.fillStyle = "#d0d0d0"
                if (isWireVisible(0)) {
                    ctx.fillRect(850, -1235, 100, 90)
                    ctx.fillRect(1535, -710, 90, 100)
                    ctx.fillRect(1163, -690, 10, 60)
                    ctx.fillRect(1550, -188, 60, 10)
                }
                if (isWireVisible(2)) {
                    ctx.fillRect(1735, -1230, 90, 100)
                    ctx.fillRect(2109, -1190, 10, 60)
                    ctx.fillRect(2944, -802, 80, 80) //junction centered at (2984, -762)
                }
                if (isWireVisible(3)) ctx.fillRect(2735, -905, 90, 105)
                if (isWireVisible(4) || isWireVisible(5)) ctx.fillRect(3815, -505, 90, 105)
                if (isWireVisible(5)) {
                    ctx.fillRect(4495, -1210, 90, 105)
                    ctx.fillRect(4097, -480, 10, 60)
                }
                if (isWireVisible(6)) ctx.fillRect(5005, -1160, 90, 100)
                if (isWireVisible(7)) ctx.fillRect(4755, -770, 90, 105)
                if (isWireVisible(8)) ctx.fillRect(2065, -210, 70, 10)
                ctx.restore()
            }
            level.custom = () => {
                drawInfrastructure()
                pacifistWin()
                level.exit.drawAndCheck();
                level.enter.draw();

                //check for out of bounds mobs
                if (!(simulation.cycle % 180)) {
                    for (let i = 0; i < mob.length; i++) {
                        if (mob[i].isFinalBossMob && (mob[i].position.x < -200 || mob[i].position.x > 6000 || mob[i].position.y < -1600 || mob[i].position.y > 150)) {
                            // console.log(mob[i].position)
                            mob[i].death()
                            // Matter.Body.setPosition(mob[i], {
                            //     x: 3000 + 400 * (Math.random() - 0.5),
                            //     y: -1200
                            // });
                            // break
                        }
                    }
                }
            };
            level.customTopLayer = () => {
                slime.query();
                slime.levelRise(0.1)

                ctx.fillStyle = "rgba(0,255,255,0.1)"
                ctx.fillRect(5385, -550, 300, 250)
            };

            level.setPosToSpawn(0, -250); //normal spawn
            spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20);
            level.exit.x = 0;
            level.exit.y = -8000;

            level.defaultZoom = 2500
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "#ddd";

            for (let i = 0; i < 16; i++) powerUps.spawn(4600 + 40 * i, -30, "ammo");
            if (simulation.difficultyMode > 6) for (let i = 0; i < 8; i++) powerUps.spawn(4600 + 40 * i, -30, "ammo"); //extra ammo on why difficulty

            spawn.mapRect(-1950, 0, 8200, 1800); //ground
            spawn.mapRect(-1950, -1500, 1800, 1900); //left wall
            spawn.mapRect(-1950, -3300, 8200, 1800); //roof
            spawn.mapRect(-250, -200, 1000, 300); // shelf
            spawn.mapRect(-250, -1700, 1000, 1250); // shelf roof
            spawn.mapRect(705, -210, 25, 50);
            spawn.mapRect(725, -220, 25, 50);
            spawn.bodyRect(750, -125, 125, 125);
            spawn.bodyRect(875, -50, 50, 50);

            spawn.mapRect(5400, -1700, 400, 1150); //right wall
            spawn.mapRect(5400, -300, 400, 400); //right wall
            spawn.mapRect(5700, -3300, 1800, 5100); //right wall
            spawn.mapRect(5403, -650, 400, 450); //blocking exit
            map[map.length - 1].isBlockingExit = true //removed to open the door to null
            if (isPacifistRun) {
                for (let i = 0; i < 250; i++) spawn.starter(1000 + 4000 * Math.random(), -1500 * Math.random())
            } else {
                spawn.finalBoss(3000, -750)
                finalBoss = mob[mob.length - 1]
            }

            if (simulation.isHorizontalFlipped) { //flip the map horizontally
                level.flipHorizontal(); //only flips map,body,mob,powerUp,cons,consBB, exit

                level.setPosToSpawn(0, -250);
                level.custom = () => {
                    drawInfrastructure()
                    pacifistWin()
                    level.exit.drawAndCheck();
                    level.enter.draw();

                    //check for out of bounds mobs
                    if (!(simulation.cycle % 180)) {
                        for (let i = 0; i < mob.length; i++) {
                            if (mob[i].isFinalBossMob && (mob[i].position.x < -6000 || mob[i].position.x > 400 || mob[i].position.y < -1600 || mob[i].position.y > 150)) {
                                // console.log(mob[i].position)
                                mob[i].death()
                                // Matter.Body.setPosition(mob[i], {
                                //     x: -3000 + 400 * (Math.random() - 0.5),
                                //     y: -1200
                                // });
                                // break
                            }
                        }
                    }
                };
                level.customTopLayer = () => {
                    slime.query();
                    slime.levelRise(0.1)
                    ctx.fillStyle = "rgba(0,255,255,0.1)"
                    ctx.fillRect(-5385 - 300, -550, 300, 250)
                };
            }
            if (mobs.isPacifist() && localSettings.loreCount > 5 && !simulation.isCheating) {
                //open door for pacifist run on final lore chapter
                isNullDoorOpen = true
                if (simulation.isHorizontalFlipped) {
                    level.exit.x = -5500 - 100;
                } else {
                    level.exit.x = 5500;
                }
                level.exit.y = -320;
                const block = map.find(who => who.isBlockingExit)
                Matter.Composite.remove(engine.world, block);
                map.splice(map.indexOf(block), 1);
                simulation.draw.setPaths(); //redraw map draw path
                level.levels.push("null")
            }
        },

        subway() {
            level.announceText(0, -575, true)
            // simulation.enableConstructMode() //tech.giveTech('motion sickness')  //used to build maps in testing mode
            // m.maxHealth = m.health = 100
            // color.map = "#333" //custom map color
            document.body.style.backgroundColor = "#e3e3e3"//"#e3e3e3"//color.map//"#333"//"#000"
            level.defaultZoom = 1400
            simulation.zoomTransition(level.defaultZoom)
            level.setPosToSpawn(450 * (Math.random() < 0.5 ? 1 : -1), -300); //normal spawn
            // spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20); //entrance bump disabled for performance
            level.exit.x = 0;
            level.exit.y = -9000;
            // spawn.mapRect(level.exit.x, level.exit.y + 20, 100, 100); //exit bump disabled for performance
            const stationWidth = 9000
            let stationNumber = 0;
            let stationCustom = () => { }
            let stationCustomTopLayer = () => { }
            const train = []
            train.push(level.transport(1475, -200, 500, 25, 30))
            train[train.length - 1].isMoving = false
            train[train.length - 1].stops = { left: 1725, right: 7225 }
            train.push(level.transport(-1475 - 500, -200, 500, 25, -30))
            train[train.length - 1].isMoving = false
            train[train.length - 1].stops = { left: -7225, right: -1725 }

            const stationList = [] //use to randomize station order
            for (let i = 1, totalNumberOfStations = 10; i < totalNumberOfStations; ++i) stationList.push(i) //!!!! update station number when you add a new station
            seededShuffle(stationList, Math.random);
            // console.log(stationList)
            const totalStations = 3 //including the initial station and 2 stations with bosses (exit station is a repeat of the initial)
            stationList.splice(0, stationList.length - (totalStations - 1)); //remove all but 3 stations
            stationList.unshift(0) //add index zero to the front of the array for the starting station
            // console.log(stationList, "after splice")

            const stationsCleared = []
            let isExitOpen = false
            // let isTechSpawned = false
            let gatesOpenRight = -1
            let gatesOpenLeft = -1
            const infrastructure = (x, isInProgress = true) => {
                if (isInProgress) {
                    //randomize the mobs for each station
                    spawn.pickList.splice(0, 2);
                    let array = simulation.difficultyMode > 3 ? spawn.tier[4] : spawn.tier[3]
                    spawn.pickList.push(array[Math.floor(Math.random() * array.length)]);
                    array = spawn.tier[4]
                    spawn.pickList.push(array[Math.floor(Math.random() * array.length)]);

                    function removeAll(array) {
                        for (let i = 0; i < array.length; ++i) Matter.Composite.remove(engine.world, array[i]);
                    }
                    removeAll(map);
                    map = [];
                    removeAll(composite);
                    composite = []
                    //remove any powerUp that is too far from player
                    for (let i = 0; i < powerUp.length; ++i) {
                        if (Vector.magnitudeSquared(Vector.sub(player.position, powerUp[i].position)) > 9000000 && (!tech.isHealAttract || powerUp[i].name !== "heal")) { //remove any powerUp farther then 3000 pixels from player
                            Matter.Composite.remove(engine.world, powerUp[i]);
                            powerUp.splice(i--, 1)
                        }
                    }
                    //remove any mob that is too far from player
                    for (let i = 0; i < mob.length; ++i) {
                        if (Vector.magnitudeSquared(Vector.sub(player.position, mob[i].position)) > 4000000 && !mob[i].isDarkMatter) { //remove any mob farther then 2000 pixels from player
                            mob[i].removeConsBB()
                            mob[i].removeCons()
                            mob[i].dropCarriedPowerUps()
                            mob[i].leaveBody = false
                            mob[i].alive = false
                            Matter.Composite.remove(engine.world, mob[i]);
                            mob.splice(i--, 1)
                        }
                    }
                }
                const checkGate = (gate, gateButton) => {
                    if (gate) { //check status of buttons and gates
                        gate.isClosing = gateButton.isUp
                        gate.openClose(true);
                        if (gateButton.isUp) {
                            gateButton.query();
                            if (!gateButton.isUp) {
                                simulation.inGameConsole(`station gate opened`, 360);
                                if (stationNumber > 0) {
                                    if (!isExitOpen && gatesOpenRight < stationNumber) level.newLevelOrPhase() //run some new level tech effects
                                    gatesOpenRight = stationNumber
                                } else if (stationNumber < 0) {
                                    if (!isExitOpen && gatesOpenLeft > stationNumber) level.newLevelOrPhase() //run some new level tech effects
                                    gatesOpenLeft = stationNumber
                                } else { //starting station both doors open
                                    gatesOpenLeft = stationNumber
                                    gatesOpenRight = stationNumber
                                }
                                if (Math.abs(stationNumber) > 0 && ((Math.abs(stationNumber) + 1) % stationList.length) === 0) {
                                    // simulation.inGameConsole(`level exit opened`, 360);
                                    isExitOpen = true;
                                }
                            }
                        }
                        // gateButton.draw();
                        if (gateButton.isUp) {
                            //aura around button
                            ctx.beginPath();
                            ctx.ellipse(gateButton.min.x + gateButton.width * 0.5, gateButton.min.y + 6, 0.75 * gateButton.width, 0.5 * gateButton.width, 0, Math.PI, 0); //ellipse(x, y, radiusX, radiusY, rotation, startAngle, endAngle, counterclockwise)
                            ctx.fillStyle = `hsla(345, 100%, 80%,${0.1 + 0.4 * Math.random()})`
                            ctx.fill();
                            ctx.fillStyle = "hsl(345, 100%, 75%)"
                            ctx.fillRect(gateButton.min.x, gateButton.min.y - 10, gateButton.width, 25)
                            ctx.strokeStyle = "#000"//"rgba(255,255,255,0.2)"
                            ctx.lineWidth = 2
                            ctx.strokeRect(gateButton.min.x, gateButton.min.y - 10, gateButton.width, 25)
                        } else {
                            ctx.fillStyle = "hsl(345, 100%, 75%)"
                            ctx.fillRect(gateButton.min.x, gateButton.min.y, gateButton.width, 10)
                            ctx.strokeStyle = "#000"//"rgba(255,255,255,0.2)"
                            ctx.lineWidth = 2
                            ctx.strokeRect(gateButton.min.x, gateButton.min.y, gateButton.width, 10)
                        }
                    }
                }
                const stations = [ //update totalNumberOfStations as you add more stations
                    () => { //empty starting station
                        // console.log(stationNumber)
                        if (Math.abs(stationNumber) > 2) isExitOpen = true
                        // console.log(stationNumber, stationsCleared, stationsCleared[Math.abs(stationNumber)])
                        let gateButton, gateR, gateL
                        if (isExitOpen) {
                            level.exit.x = x - 50;
                            level.exit.y = -230;
                            gateButton = level.button(x - 62, -736, 125, false) //x, y, width = 126, isSpawnBase = true
                            gateButton.isUp = true
                            if (stationNumber > 0) {
                                gateR = level.doorMap(x + 1375, -525, 50, 375, 300, 20, false) //x, y, width, height, distance, speed = 20
                            } else {
                                gateL = level.doorMap(x - 1375, -525, 50, 375, 300, 20, false) //x, y, width, height, distance, speed = 20
                            }
                        } else {
                            gateButton = level.button(x - 62, -237, 125, false) //x, y, width = 126, isSpawnBase = true
                            gateButton.isUp = true
                            if (stationNumber === 0 && gatesOpenRight === -1 && gatesOpenLeft === -1) {
                                gateR = level.doorMap(x + 1375, -525, 50, 375, 300, 20, false) //x, y, width, height, distance, speed = 20
                                gateL = level.doorMap(x - 1375, -525, 50, 375, 300, 20, false) //x, y, width, height, distance, speed = 20
                                for (let i = 0; i < 10; ++i) powerUps.chooseRandomPowerUp(x + 800 * (Math.random() - 0.5), -300 - 100 * Math.random())//only spawn heal or ammo once at the first station
                            }
                        }

                        spawn.mapRect(x + -1400, -750, 3375, 100); //roof
                        spawn.mapRect(x + -1500, -210, 3000, 400);//station floor
                        // spawn.mapRect(x + -550, -220, 1125, 100); //floor
                        // spawn.mapRect(x + -475, -230, 975, 150);//floor
                        if (!isExitOpen) spawn.mapVertex(x + 0, -200, "400 0  -400 0  -300 -80  300 -80"); //Keep the starting-station platform.
                        // spawn.mapRect(x + -1350, -550, 50, 150);
                        // spawn.mapRect(x + 1300, -550, 50, 150);
                        stationCustom = () => { };
                        stationCustomTopLayer = () => {
                            checkGate(gateR, gateButton)
                            checkGate(gateL, gateButton)
                        };
                    },
                    () => { //portal maze
                        // const buttonsCoords = [{ x: x + 50, y: -1595 }, { x: x + 637, y: -2195 }, { x: x - 1487, y: -2145 }]
                        // const buttonsCoordsIndex = Math.floor(Math.random() * buttonsCoords.length) //pick a random element from the array
                        // if (isExitOpen) {
                        //     level.exit.x = buttonsCoords[buttonsCoordsIndex].x;
                        //     level.exit.y = buttonsCoords[buttonsCoordsIndex].y - 25;
                        // } else {
                        //     gateButton = level.button(buttonsCoords[buttonsCoordsIndex].x, buttonsCoords[buttonsCoordsIndex].y, 126, false) //x, y, width = 126, isSpawnBase = true
                        //     gateButton.isUp = true
                        //     if (stationNumber > gatesOpenRight) {
                        //         var gate = level.doorMap(x + 1375, -525, 50, 375, 300, 20, false) //x, y, width, height, distance, speed = 20
                        //     } else if (stationNumber < gatesOpenLeft) {
                        //         var gate = level.doorMap(x - 1375, -525, 50, 375, 300, 20, false) //x, y, width, height, distance, speed = 20
                        //     }
                        // }



                        // if (stationsCleared[stationNumber] ) {
                        //     var gate = level.doorMap(x + 1375, -525, 50, 375, 300, 20, false) //x, y, width, height, distance, speed = 20
                        //     var gate = level.doorMap(x - 1375, -525, 50, 375, 300, 20, false) //x, y, width, height, distance, speed = 20
                        // }

                        spawn.mapRect(x + -1500, -210, 3000, 400);//station floor
                        spawn.mapRect(x + -1775, -1600, 3400, 1000); //center pillar
                        spawn.mapRect(x + -4100, -3325, 8000, 700); //roof
                        spawn.mapRect(x + -4100, -3325, 325, 1500);
                        spawn.mapRect(x + 3500, -3325, 400, 1500);
                        spawn.mapRect(x + -225, -700, 450, 600); //lower portal blocks

                        //upper parts
                        spawn.mapRect(x + -1425, -2400, 1900, 50);
                        spawn.mapRect(x + -775, -2750, 575, 1045);
                        spawn.mapRect(x + 475, -1900, 450, 375);
                        spawn.mapRect(x + 2225, -2300, 125, 350);
                        spawn.mapRect(x + 2550, -2350, 700, 50);
                        spawn.mapRect(x + 1375, -2850, 125, 650);
                        spawn.mapRect(x + 600, -2200, 200, 195);
                        spawn.mapRect(x + -3500, -2275, 825, 75);
                        spawn.mapRect(x + -1550, -2150, 250, 250);
                        spawn.mapRect(x + -2575, -2450, 275, 345);

                        if (!stationsCleared[Math.abs(stationNumber % totalStations)]) {
                            if (Math.random() < 0.5) {
                                spawn.randomMobPositions.push(...[
                                    [x + 2850, -2425],
                                    [x + 2275, -2425],
                                    // [x + 2000, -2150],
                                    [x + 1650, -2150],
                                    // [x + 1000, -2475],
                                    [x + 725, -2450],
                                    // [x + 525, -2175],
                                    [x + 200, -1950],
                                    // [x + -25, -1825],
                                    [x + -975, -2000],
                                    // [x + -1500, -2225],
                                    [x + 1850, -2125],
                                    // [x + 225, -1975],
                                    [x + 25, -1950],
                                    // [x + 25, -1950],
                                ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                            } else {
                                spawn.randomMobPositions.push(...[
                                    [x + 250, -1850],
                                    [x + 225, -1950],
                                    // [x + 125, -2000],
                                    [x + 0, -1800],
                                    // [x + -1725, -2300],
                                    [x + -2025, -2175],
                                    // [x + -2050, -2250],
                                    [x + -2000, -2350],
                                    // [x + -2950, -2400],
                                    [x + -2775, -2400],
                                    // [x + -2425, -2550],
                                    [x + 1950, -2225],
                                    // [x + -2700, -2100],
                                    [x + -1925, -2175],
                                    // [x + -825, -2050],
                                ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                            }
                            const softBoss = [() => {
                                spawn.centipedeBoss(x + 500, -2500, 16, 16, 2, stationNumber > 0); //x, y, radius = 16, gridX = 16, gridY = 2, flipHead = false)
                            }, () => {
                                spawn.centipedeBoss(x + -2800, -2500, 16, 16, 2, stationNumber > 0);
                            }, () => {
                                spawn.centipedeBoss(x + 1300, -2125, 16, 16, 2, stationNumber > 0);
                            }]

                            softBoss[Math.floor(softBoss.length * Math.random())]()
                            for (let i = 0; i < mob.length; i++) {
                                mob[i].tier = 4  //make all mobs T5
                            }
                        }

                        const portal1 = level.portal({ x: x - 250, y: -310 }, Math.PI,
                            { x: x + -3750, y: -2100 }, 0, level.portalExit.straight, level.portalExit.straight)
                        const portal2 = level.portal({ x: x + 250, y: -310 }, 0,
                            { x: x + 3475, y: -2100 }, Math.PI, level.portalExit.straight, level.portalExit.straight)
                        const portal3 = level.portal({ x: x - 800, y: -2500 }, Math.PI,
                            { x: x - 175, y: -2500 }, 0, level.portalExit.straight, level.portalExit.straight)
                        const portal4 = level.portal({ x: x + 1275, y: -1700 }, Math.PI,
                            { x: x - 1275, y: -1700 }, 0, level.portalExit.straight, level.portalExit.straight)
                        stationCustom = () => {
                            portal1.query()
                            portal2.query()
                            portal3.query()
                            portal4.query()
                        }
                        stationCustomTopLayer = () => {
                            // checkGate(gate, gateButton)
                            portal1.draw();
                            portal2.draw();
                            portal3.draw();
                            portal4.draw();
                        }
                    },
                    () => { //opening and closing doors
                        // const buttonsCoords = [{ x: x - 800, y: -2245 }, { x: x + 250, y: -870 }, { x: x + 1075, y: -1720 }, { x: x - 1600, y: -1995 }]
                        // const buttonsCoordsIndex = Math.floor(Math.random() * buttonsCoords.length) //pick a random element from the array
                        // if (isExitOpen) {
                        //     level.exit.x = buttonsCoords[buttonsCoordsIndex].x;
                        //     level.exit.y = buttonsCoords[buttonsCoordsIndex].y - 25;
                        // } else {
                        //     gateButton = level.button(buttonsCoords[buttonsCoordsIndex].x, buttonsCoords[buttonsCoordsIndex].y, 126, false) //x, y, width = 126, isSpawnBase = true
                        //     gateButton.isUp = true
                        //     if (stationNumber > gatesOpenRight) {
                        //         var gate = level.doorMap(x + 1375, -525, 50, 375, 300, 20, false) //x, y, width, height, distance, speed = 20
                        //     } else if (stationNumber < gatesOpenLeft) {
                        //         var gate = level.doorMap(x - 1375, -525, 50, 375, 300, 20, false) //x, y, width, height, distance, speed = 20
                        //     }
                        // }

                        if (!stationsCleared[Math.abs(stationNumber % totalStations)]) {
                            if (Math.random() < 0.5) {
                                spawn.randomMobPositions.push(...[
                                    [x + 1125, -650],
                                    [x + 150, -950],
                                    // [x + 100, -975],
                                    [x + 75, -975],
                                    // [x + 275, -1225],
                                    [x + 825, -975],
                                    // [x + -50, -1625],
                                    [x + -950, -1550],
                                    // [x + -975, -1550],
                                    [x + -900, -2500],
                                    // [x + -975, -2550],
                                    [x + 675, -1950],
                                    // [x + 675, -2550],
                                    [x + 1225, -1825],
                                    // [x + -750, -2450],
                                    [x + -700, -825],
                                ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                            } else {
                                spawn.randomMobPositions.push(...[
                                    [x + -675, -675],
                                    [x + -575, -925],
                                    // [x + -425, -1100],
                                    [x + -225, -1225],
                                    // [x + -650, -1250],
                                    [x + -675, -775],
                                    // [x + 75, -1000],
                                    [x + -1100, -1575],
                                    // [x + -1250, -1850],
                                    [x + -1625, -2100],
                                    // [x + -700, -2500],
                                    [x + -375, -2550],
                                    // [x + 250, -2025],
                                    [x + 675, -2175],
                                    // [x + -1000, -2000],
                                    [x + -1550, -2325],
                                    // [x + -1725, -2425],
                                ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                            }
                            const softBoss = [() => {
                                spawn.caterpillarBoss(x - 775, -2575, 18, 24, 2, stationNumber > 0); //x, y, radius = 16, gridX = 16, gridY = 2, flipHead = false)
                            }, () => {
                                spawn.caterpillarBoss(x - 1200, -1600, 18, 24, 2, stationNumber > 0);
                            }, () => {
                                spawn.caterpillarBoss(x - 1250, -1325, 18, 24, 2, stationNumber > 0);
                            }, () => {
                                spawn.caterpillarBoss(x + 550, -2375, 18, 24, 2, stationNumber > 0);
                            }]
                            softBoss[Math.floor(softBoss.length * Math.random())]()
                            for (let i = 0; i < mob.length; i++) {
                                mob[i].tier = 3  //make all mobs T4
                            }
                        }

                        spawn.mapRect(x + -1500, -210, 3000, 400);//station floor
                        spawn.mapRect(x + -2550, -3200, 425, 1375);//roof left wall
                        spawn.mapRect(x + 2125, -3175, 450, 1375);//roof right wall
                        spawn.mapRect(x + -2550, -3200, 5125, 225);//roof

                        spawn.mapRect(x + -1325, -550, 1375, 50);//first floor roof/ground
                        spawn.mapRect(x + 775, -550, 675, 50);
                        spawn.mapRect(x + -200, -875, 1300, 50); //2nd floor roof/ground
                        spawn.mapRect(x + -125, -1125, 50, 275);
                        spawn.mapRect(x + -125, -1150, 800, 50); //3rd floor roof/ground
                        spawn.mapRect(x + -1450, -1475, 1600, 50);
                        spawn.mapRect(x + -1325, -1725, 800, 50); //4th floor roof/ground
                        spawn.mapRect(x + 50, -1725, 1350, 50);
                        spawn.mapRect(x + -1125, -2250, 700, 50);

                        spawn.mapRect(x, -525, 50, 150); //door cap for ground at ground y = -210
                        const door1 = level.doorMap(x + 12, -380, 25, 170, 140, 20, false) //x, y, width, height, distance, speed = 20
                        spawn.mapRect(x - 200, -525 - 340, 50, 150); //door cap for ground at ground y = -210
                        const door2 = level.doorMap(x - 188, -380 - 340, 25, 170, 140, 20, false) //x, y, width, height, distance, speed = 20
                        spawn.mapRect(x + 100, -525 - 940, 50, 150); //door cap for ground at ground y = -210
                        const door3 = level.doorMap(x + 112, -380 - 940, 25, 170, 140, 20, false) //x, y, width, height, distance, speed = 20
                        spawn.mapRect(x + 450, -3050, 50, 775);
                        const door4 = level.doorMap(x + 462, -2300, 25, 575, 520, 30, false) //x, y, width, height, distance, speed = 20

                        const portal1 = level.portal({
                            x: x + 2100,
                            y: -2100
                        }, Math.PI, { //right
                            x: x + -1275,
                            y: -650
                        }, 2 * Math.PI, level.portalExit.straight, level.portalExit.launch) //right

                        stationCustom = () => {
                            door1.isClosing = (simulation.cycle % 240) < 120
                            door1.openClose(true);
                            door2.isClosing = (simulation.cycle % 240) > 120
                            door2.openClose(true);
                            door3.isClosing = (simulation.cycle % 240) < 120
                            door3.openClose(true);
                            door4.isClosing = (simulation.cycle % 240) > 120
                            door4.openClose(true);
                            portal1.query()
                        }
                        stationCustomTopLayer = () => {
                            // checkGate(gate, gateButton)
                            portal1.draw();
                        }
                    },
                    () => { //slime
                        // const buttonsCoords = [{ x: x - 675, y: -895 }, { x: x - 750, y: -70 }, { x: x + 75, y: -570 },]
                        // const buttonsCoordsIndex = Math.floor(Math.random() * buttonsCoords.length) //pick a random element from the array
                        // if (isExitOpen) {
                        //     level.exit.x = buttonsCoords[buttonsCoordsIndex].x;
                        //     level.exit.y = buttonsCoords[buttonsCoordsIndex].y - 25;
                        // } else {
                        //     gateButton = level.button(buttonsCoords[buttonsCoordsIndex].x, buttonsCoords[buttonsCoordsIndex].y, 126, false) //x, y, width = 126, isSpawnBase = true
                        //     gateButton.isUp = true
                        //     if (stationNumber > gatesOpenRight) {
                        //         var gate = level.doorMap(x + 1375, -525, 50, 375, 300, 20, false) //x, y, width, height, distance, speed = 20
                        //     } else if (stationNumber < gatesOpenLeft) {
                        //         var gate = level.doorMap(x - 1375, -525, 50, 375, 300, 20, false) //x, y, width, height, distance, speed = 20
                        //     }
                        // }


                        spawn.mapRect(x + -1575, -2000, 3025, 100); //roof
                        // spawn.mapRect(x + -1575, -2200, 3025, 300); //roof
                        // spawn.mapRect(x + -1500, -210, 3000, 400);//station floor
                        spawn.mapRect(x + -1500, -210, 500, 350); //station floor left
                        spawn.mapRect(x + 1000, -210, 500, 350); //station floor right
                        spawn.mapRect(x + 900, -1250, 125, 1250);
                        spawn.mapRect(x - 1025, -1550, 125, 1625);
                        spawn.mapRect(x - 50, -1900, 100, 1500);
                        spawn.mapRect(x + -975, -1250, 200, 25);
                        spawn.mapRect(x + -950, -625, 150, 25);
                        spawn.mapRect(x - 925, -400, 250, 175);
                        spawn.mapRect(x - 725, -900, 225, 300);
                        spawn.mapRect(x + 325, -225, 325, 75);
                        spawn.mapRect(x + 400, -950, 275, 25);
                        spawn.mapRect(x + 775, -575, 200, 25);
                        spawn.mapRect(x + 0, -1225, 125, 25);
                        spawn.mapRect(x + 0, -575, 225, 175);
                        spawn.mapRect(x - 925, -75, 875, 150);
                        spawn.mapRect(x + 475, -1400, 75, 1250);

                        if (!stationsCleared[Math.abs(stationNumber % totalStations)]) {
                            if (Math.random() < 0.5) {
                                spawn.randomMobPositions.push(...[
                                    [x + -850, -450],
                                    [x + -850, -125],
                                    // [x + -725, -100],
                                    [x + 0, -100],
                                    // [x + 800, -50],
                                    [x + 50, -275],
                                    // [x + -300, -425],
                                    [x + -750, -475],
                                    // [x + -850, -775],
                                    [x + -650, -1000],
                                    // [x + -150, -1325],
                                    [x + -825, -1350],
                                    // [x + -375, -150],
                                ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                            } else {
                                spawn.randomMobPositions.push(...[
                                    [x + 350, -350],
                                    [x + 175, -700],
                                    // [x + 350, -1175],
                                    [x + 200, -1600],
                                    // [x + 500, -1675],
                                    [x + 425, -50],
                                    // [x + 725, -75],
                                    [x + 650, -700],
                                    // [x + 775, -1150],
                                    [x + 500, -1675],
                                    // [x + -150, -175],
                                    [x + -800, -150],
                                ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                            }
                            const softBoss = [() => {
                                spawn.larvaBoss(x - 794, -1032, 15, 16, 2, stationNumber > 0); //x, y, radius = 16, gridX = 16, gridY = 2, flipHead = false)
                            }, () => {
                                spawn.larvaBoss(x - 868, -177, 15, 16, 2, stationNumber > 0);
                            }, () => {
                                spawn.larvaBoss(x + 112, -1540, 15, 16, 2, stationNumber > 0);
                            }]
                            softBoss[Math.floor(softBoss.length * Math.random())]() // softBoss[2]()
                            for (let i = 0; i < mob.length; i++) {
                                mob[i].tier = 4  //make all mobs T4
                            }
                        }

                        const boost1 = level.boost(x - 1185, -225, 1400)
                        const boost2 = level.boost(x + 1100, -225, 1100)
                        const hazard1 = level.hazard(x - 900, -1225, 1800, 1225)
                        let isSlimeRiseUp = false
                        const drip = []
                        drip.push(level.drip(x - 900 + 1800 * Math.random(), -1900, 0, 100)) // drip(x, yMin, yMax, period = 100, color = "hsla(160, 100%, 35%, 0.5)") {
                        drip.push(level.drip(x - 900 + 1800 * Math.random(), -1900, 0, 150))
                        drip.push(level.drip(x - 900 + 1800 * Math.random(), -1900, 0, 70))
                        // drip.push(level.drip(x - 900 + 1800 * Math.random(), -1900, 0, 210))
                        // drip.push(level.drip(x - 900 + 1800 * Math.random(), -1900, 0, 67))
                        stationCustom = () => {
                            for (let i = 0; i < drip.length; i++) drip[i].draw()
                            // drip1.draw();
                            // drip2.draw();
                            // drip3.draw();
                        }
                        stationCustomTopLayer = () => {
                            // checkGate(gate, gateButton)

                            hazard1.query();
                            hazard1.level(isSlimeRiseUp, 1.5)
                            if (!(hazard1.height < hazard1.maxHeight)) {
                                isSlimeRiseUp = false
                            } else if (!(hazard1.height > 0)) {
                                isSlimeRiseUp = true
                            }
                            boost1.query();
                            boost2.query();
                        }
                    },
                    () => { //portal fling
                        // const buttonsCoords = [{ x: x + 775, y: -1695 }, { x: x - 775, y: -800 }, { x: x - 375, y: -2080 },]
                        // const buttonsCoordsIndex = Math.floor(Math.random() * buttonsCoords.length) //pick a random element from the array
                        // if (isExitOpen) {
                        //     level.exit.x = buttonsCoords[buttonsCoordsIndex].x;
                        //     level.exit.y = buttonsCoords[buttonsCoordsIndex].y - 25;
                        // } else {
                        //     gateButton = level.button(buttonsCoords[buttonsCoordsIndex].x, buttonsCoords[buttonsCoordsIndex].y, 126, false) //x, y, width = 126, isSpawnBase = true
                        //     gateButton.isUp = true
                        //     if (stationNumber > gatesOpenRight) {
                        //         var gate = level.doorMap(x + 1375, -525, 50, 375, 300, 20, false) //x, y, width, height, distance, speed = 20
                        //     } else if (stationNumber < gatesOpenLeft) {
                        //         var gate = level.doorMap(x - 1375, -525, 50, 375, 300, 20, false) //x, y, width, height, distance, speed = 20
                        //     }
                        // }
                        spawn.mapRect(x + -1600, -3450, 300, 1475); //roof
                        spawn.mapRect(x + -1600, -3450, 3225, 100);
                        spawn.mapRect(x + 1300, -3450, 325, 1525);

                        spawn.mapVertex(x + 400, -180, "-300 0   -300 -100   300 -100   400 0");
                        spawn.mapVertex(x - 400, -180, "300 0   300 -100   -300 -100   -400 0");
                        spawn.mapRect(x + -1500, -210, 1425, 350); //station floor left
                        spawn.mapRect(x + 75, -210, 1425, 350); //station floor right
                        spawn.mapRect(x + 75, -950, 50, 450);
                        spawn.mapRect(x + 125, -700, 1225, 200);
                        spawn.mapRect(x + -1325, -1775, 775, 175);
                        spawn.mapVertex(x + 445, -800, "-200 0   -200 -300   100 -300   185 0");
                        spawn.mapVertex(x - 310, -1880, "-185 0   -100 -400   400 -400   400 0");
                        spawn.mapVertex(x + -675, -725, "325 0  250 80  -250 80  -325 0  -250 -80  250 -80");
                        spawn.mapRect(x + 625, -1700, 750, 500);

                        if (!stationsCleared[Math.abs(stationNumber % totalStations)]) {
                            spawn.randomMobPositions.push(...[
                                [x + -750, -1925],
                                [x + -425, -2300],
                                // [x + -350, -2200],
                                [x + -275, -2175],
                                // [x + -375, -2175],
                                [x + 1075, -1850],
                                // [x + 925, -1775],
                                [x + 1150, -1800],
                                // [x + 1400, -2150],
                                [x + 925, -850],
                                // [x + 800, -800],
                                [x + 875, -825],
                                // [x + 1050, -900],
                                [x + 19050, -2925],
                                // [x + 17150, -3150],
                                [x + 17700, -3300],
                            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                            const softBoss = [() => {
                                spawn.roundwormBoss4(x - 900, -1400); //x, y, radius = 16, gridX = 16, gridY = 2, flipHead = false)
                            }, () => {
                                spawn.roundwormBoss4(x - 750, -2750); //x, y, radius = 16, gridX = 16, gridY = 2, flipHead = false)
                            }, () => {
                                spawn.roundwormBoss4(x + 950, -2000); //x, y, radius = 16, gridX = 16, gridY = 2, flipHead = false)
                            }]
                            softBoss[Math.floor(softBoss.length * Math.random())]()

                            for (let i = 0; i < mob.length; i++) {
                                mob[i].tier = 4  //make all mobs T4
                            }
                        }
                        const portal1 = level.portal({
                            x: x + 0,
                            y: -200
                        }, -Math.PI / 2, { //up
                            x: x + 200,
                            y: -900
                        }, -Math.PI / 2, level.portalExit.launch, level.portalExit.launch) //up
                        const portal2 = level.portal({
                            x: x + 1275,
                            y: -800
                        }, Math.PI, { //right
                            x: x + -1275,
                            y: -1875
                        }, 2 * Math.PI, level.portalExit.straight, level.portalExit.launch) //right

                        stationCustom = () => {
                            portal1.query(true)
                            portal2.query()
                        }
                        stationCustomTopLayer = () => {
                            // checkGate(gate, gateButton)
                            portal1.draw();
                            portal2.draw();
                        }
                    },
                    () => { //tower levels and squares
                        spawn.mapRect(x + -1500, -210, 3000, 400);//station floor
                        spawn.mapRect(x + -1625, -3950, 3225, 350);//roof
                        spawn.mapRect(x + 1300, -3850, 300, 2150); //roof wall
                        spawn.mapRect(x + -1625, -3950, 325, 2250); //roof wall
                        spawn.mapRect(x + -1050, -575, 1000, 75);
                        spawn.mapRect(x + 175, -575, 975, 75);
                        spawn.mapRect(x + -1050, -825, 150, 275);
                        spawn.mapRect(x + -900, -1200, 2275, 75);
                        spawn.mapRect(x + 125, -1425, 1250, 300);
                        spawn.mapRect(x + -925, -1775, 2100, 75);
                        spawn.mapRect(x + -100, -2050, 950, 350);
                        spawn.mapRect(x + -925, -2100, 100, 400);
                        spawn.mapRect(x + -700, -2375, 1225, 75);
                        spawn.mapRect(x + 650, -2375, 575, 75);
                        spawn.mapRect(x + -25, -2750, 350, 269);
                        spawn.mapRect(x + -950, -3125, 975, 75);
                        spawn.mapRect(x + 325, -3025, 900, 75);
                        spawn.bodyRect(x + -125, -1325, 225, 125, 0.3);
                        spawn.bodyRect(x + -225, -2100, 300, 50, 0.3);
                        spawn.bodyRect(x + -225, -2575, 100, 200, 0.3);
                        spawn.bodyRect(x + 850, -2575, 150, 200, 0.3);
                        spawn.bodyRect(x + 850, -1875, 75, 100, 0.3);
                        spawn.bodyRect(x + 500, -725, 175, 150, 0.3);
                        spawn.bodyRect(x + -925, -2250, 100, 150, 0.3);
                        spawn.bodyRect(x + -1050, -950, 150, 125, 0.3);

                        const mobPlacement = [
                            () => { //1st floor
                                spawn.randomMobPositions.push(...[
                                    [x + -775, -725],
                                    [x + -575, -700],
                                    // [x + -275, -700],
                                    [x + -125, -650],
                                    // [x + 250, -675],
                                    [x + 425, -650],
                                    // [x + 775, -650],
                                    [x + 1050, -675],
                                    // [x + 675, -950],
                                    [x + -625, -900],
                                    // [x + -750, -1400],
                                    [x + -500, -2025],
                                    // [x + -125, -3225],
                                ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                            },
                            () => { //2nd floor
                                spawn.randomMobPositions.push(...[
                                    [x + -950, -925],
                                    [x + -775, -1325],
                                    // [x + -450, -1500],
                                    [x + -325, -1250],
                                    // [x + 0, -1500],
                                    [x + 375, -1525],
                                    // [x + 750, -1550],
                                    [x + 1175, -1550],
                                    // [x + -875, -1350],
                                    [x + -875, -2375],
                                    // [x + 175, -2850],
                                    [x + 750, -2475],
                                ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                            },
                            () => {//3rd floor
                                spawn.randomMobPositions.push(...[
                                    [x + 1075, -2000],
                                    [x + 725, -2125],
                                    // [x + 350, -2125],
                                    [x + -325, -2000],
                                    // [x + -675, -1875],
                                    [x + -725, -2200],
                                    // [x + -675, -2575],
                                    [x + -425, -2675],
                                    // [x + -50, -2875],
                                    [x + 425, -2725],
                                    // [x + 1150, -2550],
                                    [x + 1150, -2175],
                                    // [x + 1000, -1900],
                                    [x + 500, -2550],
                                    // [x + 125, -2900],
                                ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                            },
                            () => {//all floors
                                spawn.randomMobPositions.push(...[
                                    [x + 1000, -850],
                                    [x + 300, -850],
                                    // [x + -450, -825],
                                    [x + -1025, -1125],
                                    // [x + -750, -1375],
                                    [x + -225, -1375],
                                    // [x + 625, -1525],
                                    [x + 1025, -1925],
                                    // [x + -425, -2100],
                                    [x + -400, -2650],
                                    // [x + 150, -3000],
                                    [x + 675, -3200],
                                    // [x + -550, -3300],
                                ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                            },
                        ]
                        if (!stationsCleared[Math.abs(stationNumber % totalStations)]) {
                            mobPlacement[Math.floor(Math.random() * mobPlacement.length)]()//different random mob placements, with mobs clustered to surprise player
                            const softBoss = [() => {
                                spawn.hydraBoss2(x + 800, -3300, 25, 5);
                            }, () => {
                                spawn.hydraBoss2(x + 775, -2650, 25, 5);
                            }, () => {
                                spawn.hydraBoss2(x - 400, -2075, 25, 5);
                            }]
                            softBoss[Math.floor(softBoss.length * Math.random())]()

                            for (let i = 0; i < mob.length; i++) {
                                if (mob[i].isBoss) {
                                    mob[i].tier = 4  //make all mobs T4
                                } else if (mob[i].swordVertex) {
                                    mob[i].damageReduction = 0.002
                                }
                            }
                        }
                        stationCustom = () => { }
                        stationCustomTopLayer = () => {
                            // checkGate(gate, gateButton)
                        }
                    },
                    () => { //jump pads and 6 sided platforms
                        spawn.mapRect(x + -1500, -210, 3000, 400);//station floor
                        spawn.mapRect(x + -3200, -3200, 300, 1400); //roof left wall
                        spawn.mapRect(x + 2600, -3200, 300, 1400);//roof right wall
                        spawn.mapRect(x + -3175, -3200, 6175, 225);//roof
                        if (Math.random() < 0.3) spawn.mapRect(x + -1350, -550, 150, 50); //wall ledge
                        if (Math.random() < 0.3) spawn.mapRect(x + 1175, -550, 200, 50); //wall ledge
                        spawn.mapVertex(x + 600, -900, "490 0  350 80  -350 80  -490 0  -350 -80  350 -80"); //hexagon but wide
                        spawn.mapVertex(x - 600, -750, "490 0  350 80  -350 80  -490 0  -350 -80  350 -80"); //hexagon but wide
                        spawn.mapVertex(x - 100, -1850, "-100 -300  0 -350  100 -300  100 300  0 350  -100 300"); //hexagon but tall
                        spawn.mapVertex(x + -600, -2000, "-150 -450 150 -450  150 450  0 525  -150 450"); //hexagon but big and tall and flat
                        spawn.mapVertex(x + 350, -1575, "-150 0  150 0  150 450  0 525  -150 450"); //hexagon but tall and flat top
                        spawn.mapVertex(x + 850, -1575, "-150 0  150 0  150 450  0 525  -150 450"); //hexagon but tall and flat top
                        spawn.mapVertex(x + -2050, -2350, "490 0  350 80  -350 80  -490 0  -350 -80  350 -80"); //left top corner hexagon but wide
                        spawn.mapVertex(x + 1700, -2450, "-100 -300  0 -350  100 -300  100 300  0 350  -100 300"); //hexagon but tall

                        const mobPlacement = [
                            () => { //rightish
                                spawn.randomMobPositions.push(...[
                                    [x + 2250, -2375],
                                    [x + 1950, -2825],
                                    // [x + 1275, -2775],
                                    [x + 1450, -2200],
                                    // [x + 825, -1950],
                                    [x + 400, -1875],
                                    // [x + -75, -2275],
                                    [x + -650, -2550],
                                    // [x + 1500, -2075],
                                    [x + 2125, -2650],
                                    // [x + 2075, -2250],
                                    [x + 1000, -2850],
                                    // [x + 750, -950],
                                    [x + -750, -1125],
                                    // [x + -1575, -2050],
                                ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                            },
                            () => { //leftish
                                spawn.randomMobPositions.push(...[
                                    [x + -2225, -2125],
                                    [x + -2675, -2125],
                                    // [x + -2600, -2600],
                                    [x + -2100, -2725],
                                    // [x + -1425, -2600],
                                    [x + -1375, -2050],
                                    // [x + -575, -2575],
                                    [x + -125, -2300],
                                    // [x + 350, -1925],
                                    [x + -350, -1050],
                                    // [x + -1000, -1000],
                                    [x + -700, -1300],
                                    // [x + 350, -1150],
                                    [x + -575, -2525],
                                    // [x + -1075, -2525],
                                ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                            },
                            () => {//centerish
                                spawn.randomMobPositions.push(...[
                                    [x + 25, -2275],
                                    [x + 300, -1975],
                                    // [x + 700, -1950],
                                    [x + 325, -1200],
                                    // [x + -225, -950],
                                    [x + -925, -975],
                                    // [x + -675, -2575],
                                    [x + -1425, -2175],
                                    // [x + 1575, -2075],
                                    [x + 2300, -2075],
                                    // [x + 425, -1925],
                                    [x + 125, -2175],
                                    // [x + -325, -2150],
                                    [x + -350, -950],
                                    // [x + 600, -325],
                                    [x + -600, -375],
                                ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                            },
                        ]
                        if (!stationsCleared[Math.abs(stationNumber % totalStations)]) {
                            mobPlacement[Math.floor(Math.random() * mobPlacement.length)]()//different random mob placements, with mobs clustered to surprise player
                            //    centipedeBoss(x, y, radius = 16, gridX = 16, gridY = 2, flipHead = false) {
                            const softBoss = [() => {
                                spawn.centipedeBoss(x - 2800, -2900, 25, 40, 3);
                            }, () => {
                                spawn.centipedeBoss(x - 400, -2450, 25, 30, 3);
                            },]
                            softBoss[Math.floor(softBoss.length * Math.random())]()

                            for (let i = 0; i < mob.length; i++) {
                                if (mob[i].isBoss) {
                                    mob[i].tier = 3  //make all mobs T4
                                    mob[i].accelMag *= 1.1
                                }
                            }
                        }
                        const boost1 = level.boost(x - 50, -225, 790)
                        const boost2 = level.boost(x + 550, -985, 900)
                        const boost3 = level.boost(x + -850, -835, 1900)
                        stationCustom = () => { }
                        stationCustomTopLayer = () => {
                            // checkGate(gate, gateButton)
                            boost1.query();
                            boost2.query();
                            boost3.query();
                        }
                    },
                    () => { //crouch tunnels
                        spawn.mapRect(x + -1500, -210, 3000, 400);//station floor
                        spawn.mapRect(x + -1575, -2200, 3025, 300); //roof
                        spawn.mapRect(x + -1100, -925, 100, 610);
                        spawn.mapRect(x + 900, -550, 100, 235);

                        spawn.mapRect(x + -1300, -575, 125, 75);
                        spawn.mapRect(x + -1100, -575, 375, 75);
                        spawn.mapRect(x + -925, -1300, 375, 125);
                        spawn.mapRect(x + -300, -1300, 620, 125);
                        spawn.mapRect(x + 450, -1400, 500, 225);
                        spawn.mapRect(x + 900, -550, 500, 50);
                        spawn.mapRect(x + 950, -925, 400, 270);
                        spawn.mapRect(x + 1250, -1250, 150, 75);
                        spawn.mapRect(x + -225, -525, 800, 210);
                        spawn.mapRect(x + -100, -1600, 300, 193);
                        spawn.mapRect(x + 925, -1250, 75, 75);
                        spawn.bodyRect(x + 200, -1475, 75, 175, 0.3);
                        spawn.bodyRect(x + -25, -625, 225, 100, 0.3);
                        spawn.bodyRect(x + -1000, -750, 125, 175, 0.3);
                        spawn.bodyRect(x + -625, -1450, 75, 150, 0.3);
                        spawn.bodyRect(x + -650, -300, 300, 75, 0.3);
                        if (!stationsCleared[Math.abs(stationNumber % totalStations)]) {
                            spawn.randomMobPositions.push(...[
                                [x + -750, -1425],
                                [x + -1050, -1100],
                                // [x + -825, -750],
                                [x + -500, -400],
                                // [x + 450, -650],
                                [x + 0, -725],
                                // [x + 300, -1350],
                                [x + 550, -1500],
                                // [x + 725, -1650],
                                [x + 900, -1550],
                                // [x + 1100, -1300],
                                [x + -1050, -1050],
                                // [x + -925, -350],
                                [x + 75, -1750],
                                // [x + 1000, -375],
                            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                            spawn.bounceBoss(x + 75, -975, 40, true)
                            for (let i = 0; i < mob.length; i++) {
                                if (mob[i].isBoss) {
                                    mob[i].tier = 4  //make all mobs T4
                                    // mob[i].accelMag *= 1.1
                                }
                            }
                        }
                        stationCustom = () => {
                            //out of bounds check for boss
                            if (!(simulation.cycle % 120)) {
                                for (let i = 0; i < mob.length; i++) {
                                    if (mob[i].isBoss && (mob[i].position.x < x - 1500 || mob[i].position.x > x + 1500)) {
                                        Matter.Body.setPosition(mob[i], { x: x, y: -800 });
                                    }
                                }
                            }
                        }
                        stationCustomTopLayer = () => {
                            // checkGate(gate, gateButton)
                            ctx.fillStyle = "rgba(0,0,0,0.08)"
                            ctx.fillRect(x + -225, -325, 800, 125);
                            ctx.fillRect(x + -100, -1425, 300, 125);
                            ctx.fillRect(x + 950, -675, 400, 125);
                            ctx.fillRect(x + -1100, -350, 100, 150);
                            ctx.fillRect(x + 900, -325, 100, 150);

                        }
                    },
                    () => {
                        let boosts //angled jumps
                        // const buttonsCoords = [{ x: x + 50, y: -1395 }, { x: x - 625, y: -2945 }, { x: x + 900, y: -2945 }]
                        // const buttonsCoordsIndex = Math.floor(Math.random() * buttonsCoords.length) //pick a random element from the array

                        spawn.mapRect(x + -1500, -210, 3000, 400);//station floor
                        boosts = []
                        boosts.push(level.boost(x - 311, -218, 1200, 1.85))
                        spawn.mapRect(x + -225, -525, 675, 375);
                        spawn.mapRect(x + -1350, -1175, 400, 675);
                        spawn.mapRect(x + -225, -2125, 675, 400);

                        // spawn.mapRect(x + -225, -1325, 675, 550);
                        spawn.mapRect(x + -225, -1400, 675, 650);

                        boosts.push(level.boost(x - 1335, -1200, 1800, 1))
                        boosts.push(level.boost(x + 1272, -1300, 1550, 2.75)) //far right
                        //high up walls
                        boosts.push(level.boost(x + 1455, -2048, 1450, 2.5))
                        spawn.mapRect(x + 1500, -3825, 325, 1900);
                        boosts.push(level.boost(x - 1555, -2048, 1450, 0.64))
                        // spawn.mapRect(x + -1625, -3975, 3450, 325);
                        spawn.mapRect(x + -1825, -4000, 325, 2150);
                        spawn.mapRect(x + -1825, -4070, 3650, 375);//roof

                        spawn.randomMobPositions.push(...[
                            [x + 100, -2125],
                        ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                        boosts.push(level.boost(x + 75, -2175, 2800))
                        spawn.mapRect(x + -100, -3900, 400, 400);
                        Matter.Body.setAngle(map[map.length - 1], map[map.length - 1].angle - Math.PI / 4);

                        spawn.mapRect(x + 225, -2950, 1100, 150);
                        spawn.mapRect(x + -1325, -2950, 1325, 150);

                        // if (isExitOpen) {
                        //     level.exit.x = buttonsCoords[buttonsCoordsIndex].x;
                        //     level.exit.y = buttonsCoords[buttonsCoordsIndex].y - 25;
                        // } else {
                        //     gateButton = level.button(buttonsCoords[buttonsCoordsIndex].x, buttonsCoords[buttonsCoordsIndex].y, 126, false) //x, y, width = 126, isSpawnBase = true
                        //     gateButton.isUp = true
                        //     if (stationNumber > gatesOpenRight) {
                        //         var gate = level.doorMap(x + 1375, -525, 50, 375, 300, 20, false) //x, y, width, height, distance, speed = 20
                        //     } else if (stationNumber < gatesOpenLeft) {
                        //         var gate = level.doorMap(x - 1375, -525, 50, 375, 300, 20, false) //x, y, width, height, distance, speed = 20
                        //     }
                        // }

                        if (!stationsCleared[Math.abs(stationNumber % totalStations)]) {
                            spawn.randomMobPositions.push(...[
                                [x + 350, -600],
                                [x + -25, -600],
                                // [x + 600, -300],
                                [x + 1050, -300],
                                // [x + 350, -1525],
                                // [x + -75, -1525],
                                // [x + -1075, -1275],
                                [x + -1350, -2050],
                                // [x + -50, -2250],
                                [x + -200, -3050],
                                // [x + -925, -3150],
                                // [x + 450, -3125],
                                // [x + 1075, -3025],
                                // [x + 750, -3125],
                                // [x + -725, -3125],
                            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                            // myriapodsBoss(where, num = 5, radius = 22, gridX = 14, gridY = 2) {
                            spawn.myriapodsBoss([{ x: -650, y: -1550 }, { x: x + 825, y: -1100 }, { x: x + -550, y: -825 }, { x: x + 800, y: -2400 }, { x: x + -650, y: -2500 }, { x: x + -675, y: -3225 }])
                        }
                        stationCustom = () => {
                            for (let i = 0; i < boosts.length; i++) {
                                boosts[i].query()
                            }
                        }
                        stationCustomTopLayer = () => {
                            // checkGate(gate, gateButton)
                            ctx.fillStyle = "rgba(0,0,0,0.08)"
                            ctx.fillRect(x - 225, -775, 675, 275);
                            ctx.fillRect(x - 225, -1750, 675, 375);
                        }
                    },
                    () => { //people movers
                        simulation.removeEphemera("zoom", true)//stop previous zooms
                        simulation.zoomTransition(2000)
                        // const buttonsCoords = [{ x: x - 65, y: -2045 }] //only one button location?
                        // const buttonsCoordsIndex = Math.floor(Math.random() * buttonsCoords.length) //pick a random element from the array

                        // console.log(stationNumber)
                        // if (isExitOpen) {
                        //     level.exit.x = buttonsCoords[buttonsCoordsIndex].x;
                        //     level.exit.y = buttonsCoords[buttonsCoordsIndex].y - 25;
                        // } else {
                        //     gateButton = level.button(buttonsCoords[buttonsCoordsIndex].x, buttonsCoords[buttonsCoordsIndex].y, 126, false) //x, y, width = 126, isSpawnBase = true
                        //     gateButton.isUp = true
                        //     if (stationNumber > gatesOpenRight) {
                        //         var gate = level.doorMap(x + 1375, -525, 50, 375, 300, 20, false) //x, y, width, height, distance, speed = 20
                        //     } else if (stationNumber < gatesOpenLeft) {
                        //         var gate = level.doorMap(x - 1375, -525, 50, 375, 300, 20, false) //x, y, width, height, distance, speed = 20
                        //     }
                        // }
                        const moverDirection = stationNumber > 0 ? 1 : -1
                        //floor 0
                        spawn.mapRect(x + -1500, -210, 3000, 400);//station floor
                        const movers = []
                        movers.push(level.mover(x + -1200, -220, 900, 50, 3 * moverDirection))
                        movers.push(level.mover(x + 300, -220, 900, 50, 3 * moverDirection))
                        spawn.mapRect(x + -4700, -7000, 700, 5200);//Left wall
                        spawn.mapRect(x + 4000, -7000, 500, 5200);//Right wall
                        const portals = []
                        portals.push(level.portal({ x: x - 315, y: -310 }, Math.PI, { x: x - 3985, y: -2110 }, 0, level.portalExit.straight, level.portalExit.straight))
                        spawn.mapRect(x - 1375, -1100, 2750, 300);
                        spawn.mapRect(x + -300, -525, 600, 550);

                        //floor 1 fast with jump in middle
                        movers.push(level.mover(x - 4000, -2025, 2700, 50, 30 * moverDirection))
                        movers.push(level.mover(x + 1300, -2025, 2700, 50, 30 * moverDirection))
                        portals.push(level.portal({ x: x + 3985, y: -2110 }, Math.PI, { x: x - 3985, y: -3410 }, 0, level.portalExit.straight, level.portalExit.straight))
                        spawn.mapRect(x + -500, -2050, 1000, 150);
                        spawn.mapRect(x + -4200, -2300, 1225, 125);
                        spawn.mapRect(x + 2675, -2350, 1625, 150);
                        //up mode triggered by player contact
                        const elevator0 = level.elevator(x - 1300, -1175, 175, 50, -1600, 0.011, { up: 0.01, down: 0.7 })
                        const elevator1 = level.elevator(x + 1125, -1175, 175, 50, -1600, 0.011, { up: 0.01, down: 0.7 })

                        //floor 2  slow with some things to jump on and mobs
                        portals.push(level.portal({ x: x + 3985, y: -3410 }, Math.PI, { x: x - 3985, y: -5110 }, 0, level.portalExit.straight, level.portalExit.straight))
                        movers.push(level.mover(x - 4000, -3325, 8000, 50, 7 * moverDirection))
                        if (Math.random() < 0.5) {
                            spawn.mapRect(x + 1125, -3625, 325, 200);
                            spawn.mapRect(x - 1350, -3600, 375, 175);
                            spawn.mapRect(x + 325, -3825, 325, 100);
                            spawn.mapRect(x - 675, -3800, 450, 75);
                            spawn.mapRect(x - 1775, -3900, 175, 400);
                            spawn.mapRect(x - 2100, -4275, 325, 775);
                            spawn.mapRect(x + 2625, -3700, 450, 125);
                            spawn.mapRect(x - 3350, -3335, 175, 50);
                            spawn.mapRect(x - 200, -3335, 500, 50);
                            spawn.mapRect(x + 3200, -3335, 325, 50);
                        } else {
                            spawn.mapRect(x + -325, -3550, 425, 125);
                            spawn.mapRect(x + -1100, -3750, 425, 75);
                            spawn.mapRect(x + -2175, -3500, 200, 200);
                            spawn.mapRect(x + 675, -3700, 175, 75);
                            spawn.mapRect(x + 2375, -3425, 275, 125);
                            spawn.mapRect(x + 1750, -3650, 275, 75);
                            spawn.mapRect(x + 1125, -3850, 175, 550);
                            spawn.mapRect(x + -3300, -4175, 675, 550);
                        }
                        spawn.mapRect(x + 3550, -3625, 550, 100);
                        spawn.mapRect(x + -4100, -3650, 325, 100);
                        if (!stationsCleared[Math.abs(stationNumber % totalStations)]) {
                            spawn.randomMobPositions.push(...[
                                [x + 3900, -3725],
                                [x + 3675, -3700],
                                // [x + 2075, -3400],
                                [x + 2500, -3500],
                                // [x + 1975, -3700],
                                [x + 1250, -3900],
                                // [x + 800, -3750],
                                [x + 2700, -4700],
                                [x + -75, -3650],
                                [x + 575, -3500],
                                // [x + -850, -3900],
                                [x + -2725, -4350],
                                // [x + -2975, -4300],
                                [x + -3950, -3675],
                                [x + -2950, -3450],
                                [x + -2075, -3575],
                                // [x + -1650, -3450],
                                [x + -2825, -4400],
                                // [x + -900, -4475],
                                [x + -75, -3575],
                                // [x + 3900, -3775],
                                [x + 2825, -3375],
                                // [x + 2075, -3425],
                                [x + 1525, -3425],
                                [x + 350, -3500],
                                [x + -1675, -3650],
                                [x + -3025, -3450],
                                [x + -3850, -3750],
                            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                            spawn.tetherBoss4(x + 0, -4000, { x: x, y: -4974 }, 150) // tetherBoss(x, y, constraint, radius = 90)
                        }

                        //floor 3 fast with bumps
                        spawn.mapRect(x + -4250, -7000, 8475, 325);//roof
                        portals.push(level.portal({ x: x + 3985, y: -5110 }, Math.PI, { x: x + 320, y: -310 }, 0, level.portalExit.straight, level.portalExit.straight))
                        movers.push(level.mover(x - 4000, -5025, 8000, 50, 50 * moverDirection))
                        if (Math.random() < 0.5) {
                            spawn.mapVertex(x - 2100, -5050, "-150 0   150 0   5 -150   -5 -150")
                            spawn.mapVertex(x - 0, -5100, "-500 0   500 0   25 -300   -25 -300")
                            spawn.mapVertex(x + 2100, -5050, "-300 0   300 0   100 -100   -100 -100")
                        } else {
                            spawn.mapVertex(x - 2100, -5050, "-100 0   100 0   25 -100   -25 -100")
                            spawn.mapVertex(x - 0, -5050, "-400 0   400 0   100 -100   -100 -100")
                            spawn.mapVertex(x + 2100, -5050, "-400 0   400 0   100 -100   -100 -100")
                        }
                        spawn.mapRect(x + 2000, -6700, 200, 1250);
                        spawn.mapRect(x + -100, -6700, 200, 1075);
                        spawn.mapRect(x + -2125, -6700, 50, 925);
                        // spawn.mapRect(x + -4150, -5325, 975, 125); //portal over hang
                        // spawn.mapRect(x + 3325, -5300, 850, 100);//portal over hang

                        stationCustom = () => {
                            for (let i = 0; i < movers.length; i++) movers[i].push();
                            for (let i = 0; i < portals.length; i++) {
                                portals[i].query()
                            }
                        }
                        stationCustomTopLayer = () => {
                            for (let i = 0; i < portals.length; i++) {
                                portals[i].draw();
                            }
                            elevator0.moveOnTouch()
                            elevator1.moveOnTouch()

                            //custom draw so you can see the mover tracks on subway map with the Line of sight graphics
                            ctx.strokeStyle = "#000"
                            ctx.lineWidth = 4;
                            ctx.setLineDash([40, 40]);
                            for (let i = 0; i < movers.length; i++) {
                                ctx.beginPath();
                                ctx.moveTo(movers[i].vertices[0].x + 2, movers[i].vertices[0].y - 3);
                                ctx.lineTo(movers[i].vertices[1].x - 2, movers[i].vertices[1].y - 3);
                                ctx.lineDashOffset = (-simulation.cycle * movers[i].VxGoal) % 80;
                                ctx.stroke();
                            }
                            ctx.setLineDash([]);
                            // checkGate(gate, gateButton)
                        }
                    },
                ]
                // console.log(stations, "stations")
                //update totalNumberOfStations to a higher number when adding new maps
                simulation.zoomTransition(level.defaultZoom)
                // spawn.randomHigherTierMob(1732, -2267)
                // stations[10]() //for testing a specific station
                spawn.randomMobPositions = []
                stations[stationList[Math.abs(stationNumber % stationList.length)]]() //*************** run this one when done testing individual stations
                spawn.randomMobFromArray()
                if (spawn.randomMobPositions.length) spawn.randomHigherTierMob(spawn.randomMobPositions[0].x, spawn.randomMobPositions[0].y) //next TIER mobs difficulty: one at each station with mobs, the positions are already shuffled
                // stations[7]()

                //add in standard station map infrastructure
                spawn.mapRect(x + -8000, 0, 16000, 800);//tunnel floor
                spawn.mapRect(x + 1500 - 200, -2000, 6400, 1500); //tunnel roof
                spawn.mapRect(x + -1500 - 6400 + 200, -2000, 6400, 1500); //tunnel roof

                // add debris so you can see how fast the train moves
                const debrisCount = 4
                const size = 18 + Math.random() * 25;
                const wide = 6400
                if (isInProgress) {
                    //adds new map elements to the level while the level is already running
                    for (let i = 0; i < map.length; ++i) {
                        map[i].collisionFilter.category = cat.map;
                        map[i].collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet;
                        Matter.Body.setStatic(map[i], true); //make static
                        Composite.add(engine.world, map[i]); //add to world
                    }
                    simulation.draw.setPaths()
                    simulation.draw.lineOfSightPrecalculation() //required precalculation for line of sight


                    //shift trains left/right, as you move left or right a train will jump over and become the train needed at the next station
                    let repositionTrain
                    let playerOnTrain
                    if (Math.abs(train[0].position.x - m.pos.x) > Math.abs(train[1].position.x - m.pos.x)) { //figure out which train the player is farthest from and move it
                        repositionTrain = train[0]
                        playerOnTrain = train[1]
                    } else {
                        repositionTrain = train[1]
                        playerOnTrain = train[0]
                    }
                    repositionTrain.isMoving = false
                    if (repositionTrain.position.x > playerOnTrain.position.x) { //decide if the train is moving left or right
                        Matter.Body.setPosition(repositionTrain, { x: -1725 + x, y: repositionTrain.position.y });
                        repositionTrain.changeDirection(false) //go left
                        repositionTrain.stops = { right: -1725 + x, left: -7225 + x }
                        for (let i = 0; i < debrisCount; ++i) spawn.bodyRect(x + -1500 - 6400 + 200 + Math.random() * wide, -35, size * (0.6 + Math.random()), size * (0.6 + Math.random()), 1);
                    } else {
                        Matter.Body.setPosition(repositionTrain, { x: 1725 + x, y: repositionTrain.position.y });
                        repositionTrain.changeDirection(true) //go right
                        repositionTrain.stops = { left: 1725 + x, right: 7225 + x }
                        for (let i = 0; i < debrisCount; ++i) spawn.bodyRect(x + 1500 - 200 + Math.random() * wide, -35, size * (0.6 + Math.random()), size * (0.6 + Math.random()), 1);
                    }
                } else {
                    for (let i = 0; i < debrisCount; ++i) spawn.bodyRect(x + -1500 - 6400 + 200 + Math.random() * wide, -35, size * (0.6 + Math.random()), size * (0.6 + Math.random()), 1);
                    for (let i = 0; i < debrisCount; ++i) spawn.bodyRect(x + 1500 - 200 + Math.random() * wide, -35, size * (0.6 + Math.random()), size * (0.6 + Math.random()), 1);
                }
                stationsCleared[Math.abs(stationNumber)] = true
            }
            infrastructure(0, false) //if this is run before the level starts, it needs a false
            const stationSeed = Math.floor(Math.random() * 4294967296) //draw during the seeded build, before stations start loading in the frame loop
            const enterStation = step => {
                stationNumber += step
                level.withLevelSeed(`${stationSeed}:station:${stationNumber}`, () => infrastructure(stationNumber * stationWidth))
            }

            level.custom = () => {
                for (let i = 0; i < train.length; i++)  train[i].trainStop()
                ctx.fillStyle = "rgba(0,0,0,0.1)"//"#ddd"
                ctx.fillRect(m.pos.x - 4000, m.pos.y - 4000, 8000, 8000)
                level.exit.drawAndCheck();
                // level.enter.draw();

                //track what station the player is in
                if (m.pos.x > 0.55 * stationWidth + stationNumber * stationWidth) {
                    enterStation(1)
                } else if (m.pos.x < -0.55 * stationWidth + stationNumber * stationWidth) {
                    enterStation(-1)
                }
                stationCustom()
            };
            level.customTopLayer = () => {
                for (let i = 0; i < train.length; i++) train[i].draw()
                stationCustomTopLayer()
                // Subway's moving map doors are the only deferred map-path rebuild callers.
                // Time skips batch their rebuild once after all skipped cycles.
                if (!simulation.isTimeSkipping) simulation.draw.flushMapPathRebuild();
            };
            level.isProcedural = true //only used in generating text for the level builder
            simulation.draw.lineOfSightPrecalculation() //required precalculation for line of sight
            simulation.draw.drawMapPath = simulation.draw.drawMapSight
        },
        reservoir() {
            if (simulation.isHorizontalFlipped) {
                level.announceText(700, 950, true)
            } else {
                level.announceText(-687, 950, true)
            }
            level.announceMobTypes()
            level.exit.x = 1700;
            level.exit.y = -4500;
            level.exit.bottomOffset = 25;
            level.setPosToSpawn(-500, 850); //normal spawn
            spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20);
            level.defaultZoom = 2300
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "#d8dadf";
            color.map = "#3d4240"
            powerUps.spawnStartingPowerUps(-575, -2925)
            //walls
            spawn.mapRect(-3500, -5000, 1500, 6500);
            spawn.mapRect(2000, -5000, 1500, 6500);
            spawn.mapRect(-2500, 1100, 5000, 400); //slime floor
            spawn.mapRect(-3500, -5475, 7000, 600); //top
            spawn.mapRect(-1925, -4900, 175, 375); //pipe
            spawn.mapRect(-1950, -4550, 225, 25); //pipe
            //top floor exit
            spawn.mapRect(1475, -4900, 50, 250);
            spawn.mapRect(1400, -4475, 650, 50);
            // ground
            spawn.mapVertex(-687, 1060, "700 0  -700 0  -450 -300  450 -300"); //left base
            spawn.mapVertex(863, 1060, "700 0  -700 0  -450 -300  450 -300"); //right base
            //entrance
            spawn.mapRect(-730, 525, 475, 50);
            spawn.mapRect(-730, 550, 50, 150);
            spawn.mapRect(-305, 550, 50, 500);
            spawn.bodyRect(-717, 700, 25, 100); //door
            spawn.bodyRect(-717, 800, 25, 100); //door
            //1st floor            //left
            spawn.mapVertex(-1125 + 437, -50, "490 0  350 80  -350 80  -490 0  -350 -80  350 -80");
            spawn.mapRect(-1225, -100, 1070, 100);
            if (Math.random() < 0.33) {
                spawn.mapVertex(-687, -1000, "-100 -300  0 -350  100 -300  100 300  0 350  -100 300");
            } else if (Math.random() < 0.5) {
                spawn.mapVertex(-687, -1000, "-150 -450  0 -525  150 -450  150 450  0 525  -150 450");
            } else {
                spawn.mapVertex(-687, -700, "-150 0  150 0  150 450  0 525  -150 450");
            }
            //right
            spawn.mapVertex(425 + 437, -50, "490 0  350 80  -350 80  -490 0  -350 -80  350 -80");
            spawn.mapRect(325, -100, 1070, 100);
            spawn.mapRect(175, 675, 425, 25);
            spawn.mapRect(1125, 225, 425, 25);
            spawn.mapRect(650, 450, 425, 25);
            if (Math.random() < 0.33) {
                spawn.mapVertex(855, -1000, "-100 -300  0 -350  100 -300  100 300  0 350  -100 300");
            } else if (Math.random() < 0.5) {
                spawn.mapVertex(855, -1000, "-150 -450  0 -525  150 -450  150 450  0 525  -150 450");
            } else {
                spawn.mapVertex(855, -700, "-150 0  150 0  150 450  0 525  -150 450");
            }
            //2nd floor
            spawn.mapVertex(-687, -1936, "-625 50  0 100  625 50  625 -50 -625 -50");
            spawn.mapVertex(855, -1936, "-625 50  0 100  625 50  625 -50 -625 -50");
            //2nd floor right building
            spawn.mapRect(550, -3050, 600, 75);
            spawn.bodyRect(-125, -2025, 475, 25);
            spawn.mapRect(-925, -2350, 675, 50);
            spawn.mapRect(-825, -2825, 425, 50);
            spawn.mapRect(-450, -3125, 50, 350);
            spawn.mapRect(-750, -3150, 350, 50);
            spawn.mapRect(-650, -3400, 250, 300);
            spawn.mapRect(-650, -3675, 200, 50);
            spawn.bodyRect(-375, -2150, 100, 150, 0.2);
            //2nd floor left pillar
            spawn.mapRect(-1400, -2625, 325, 25);
            spawn.mapRect(-1450, -3225, 425, 25);
            spawn.mapRect(-1512.5, -3825, 550, 25);

            spawn.randomMobPositions = [
                [1000, -275],
                [950, -1725],
                // [-725, -1775],
                [-200, -2075],
                [-550, -3500],
                // [375, -2125],
                [-700, -2450],
                [-1175, -2775],
                // [1025, -3200],
                [-525, -3750],
                // [1350, -2075],
                [1775, 1000],
                [-575, -2925, true]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()
            spawn.randomGroup(-400, -4400, 0);
            spawn.randomLevelBoss(825, -3500);
            spawn.secondaryBossChance(75, -1350)
            //spawn.randomHigherTierMob(955, -208)

            powerUps.addResearchToLevel() //needs to run after mobs are spawned
            const slime = level.hazard(-2000, -5000, 4000, 6060); //    hazard(x, y, width, height, damage = 0.003)
            slime.height -= slime.maxHeight - 60 //start slime at zero
            slime.min.y += slime.maxHeight
            slime.max.y = slime.min.y + slime.height
            const elevator1 = level.elevator(-1625, -90, 310, 800, -2000, 0.0025, { up: 0.1, down: 0.2 }) //x, y, width, height, maxHeight, force = 0.003, friction = { up: 0.01, down: 0.2 }) {
            const elevator2 = level.elevator(1175, -3050, 200, 250, -4475, 0.0025, { up: 0.12, down: 0.2 }) //x, y, width, height, maxHeight, force = 0.003, friction = { up: 0.01, down: 0.2 }) {
            let waterFallWidth = 0
            let waterFallX = 0
            let waterFallSmoothX = 0
            let isWaterfallFilling = false
            const riseRate = 0.30 + Math.min(1, simulation.difficulty * 0.005)
            const spinnerArray = []
            if (simulation.isHorizontalFlipped) { //flip the map horizontally
                spawn.mapVertex(584, -2500, "0 0  300 0  150 600  0 600");
                spawn.mapVertex(1116, -2500, "0 0  300 0  300 600  150 600");
                spawn.bodyRect(-200, -125, 625, 25);
                level.flipHorizontal(); //only flips map,body,mob,powerUp,cons,consBB, exit
                elevator1.holdX = -elevator1.holdX // flip the elevator horizontally
                elevator2.holdX = -elevator2.holdX // flip the elevator horizontally
                spinnerArray.push(level.spinner(-110, -3325, 45, 600, 0.003, 0, 0, 0.01)) //    spinner(x, y, width, height, density = 0.001, angle = 0, frictionAir = 0.001, angularVelocity = 0) {
                const boost1 = level.boost(-900, -2000, 790)
                level.setPosToSpawn(500, 850); //normal spawn
                level.custom = () => {
                    ctx.fillStyle = "#c0c3c9" ///!!!!!!!!!!   for flipped x:  newX = -oldX - width
                    ctx.fillRect(1468, -1975, 2, 1915) //elevator track
                    ctx.fillRect(-1274, -4460, 2, 1425) //elevator track
                    ctx.fillRect(1225, -3825, 25, 1850); //small pillar background
                    ctx.fillStyle = "#d0d4d6"
                    ctx.fillRect(275, -1925, 825, 2925) //large pillar background
                    ctx.fillRect(-1275, -1925, 825, 2925) //large pillar background
                    ctx.fillStyle = "#cff" //exit
                    ctx.fillRect(-2000, -4900, 525, 425)
                    level.exit.drawAndCheck();
                    level.enter.draw();
                };
                level.customTopLayer = () => {
                    boost1.query();
                    elevator1.move();
                    elevator2.move();
                    ctx.fillStyle = "#233"
                    ctx.beginPath(); //central dot on spinners
                    ctx.arc(spinnerArray[0].pointA.x, spinnerArray[0].pointA.y, 9, 0, 2 * Math.PI);
                    for (let i = 0, len = spinnerArray.length; i < len; i++) {
                        ctx.moveTo(spinnerArray[i].pointA.x, spinnerArray[i].pointA.y)
                        ctx.arc(spinnerArray[i].pointA.x, spinnerArray[i].pointA.y, 9, 0, 2 * Math.PI);
                    }
                    ctx.fill();
                    //shadow
                    ctx.fillStyle = "rgba(0,10,30,0.1)"
                    ctx.fillRect(-1150, -3000, 600, 1025);
                    ctx.fillRect(450, -3100, 300, 275);
                    ctx.fillRect(450, -3625, 200, 225);
                    ctx.fillRect(400, -2775, 425, 450);
                    ctx.fillRect(250, -2300, 675, 300);
                    slime.query();
                    if (isWaterfallFilling) {
                        if (slime.height < 5500) {
                            //draw slime fill
                            ctx.fillStyle = `hsla(160, 100%, 43%,${0.3 + 0.07 * Math.random()})`
                            ctx.fillRect(waterFallX, -5050, waterFallWidth, 6175 - slime.height)
                            if (!m.isTimeDilated) {
                                waterFallWidth = 0.98 * waterFallWidth + 4.7 * Math.random()
                                waterFallSmoothX = 0.98 * waterFallSmoothX + 3.5 * Math.random()
                                waterFallX = 1857 - waterFallSmoothX
                                ctx.fillRect(waterFallX + waterFallWidth * Math.random(), -5050, 4, 6175 - slime.height)
                                //push player down if they go under waterfall
                                if (player.position.x > waterFallX && player.position.x < waterFallX + waterFallWidth && player.position.y < slime.height) {
                                    Matter.Body.setVelocity(player, {
                                        x: player.velocity.x,
                                        y: player.velocity.y + 2
                                    });
                                }
                            }
                            slime.levelRise(riseRate)
                        }
                    } else if (Vector.magnitudeSquared(Vector.sub(player.position, level.enter)) > 100000) {
                        isWaterfallFilling = true
                    }
                };
            } else { //not flipped
                spawn.mapVertex(1116, -2500, "0 0  300 0  150 600  0 600");
                spawn.mapVertex(584, -2500, "0 0  300 0  300 600  150 600");
                if (Math.random() < 0.1) {
                    spinnerArray.push(level.spinner(65, -300, 40, 450, 0.003, Math.PI / 2))
                } else if (Math.random() < 0.25) {
                    spinnerArray.push(level.spinner(65, -500, 40, 500, 0.003, 0, 0, -0.015)) //    spinner(x, y, width, height, density = 0.001, angle = 0, frictionAir = 0.001, angularVelocity = 0) {
                    const r = 250
                    const hexagon = `${r} 0   ${r * Math.cos(5.236)} ${r * Math.sin(5.236)}    ${r * Math.cos(4.189)} ${r * Math.sin(4.189)}     ${-r} 0     ${r * Math.cos(2.0944)} ${r * Math.sin(2.0944)}      ${r * Math.cos(1.0472)} ${r * Math.sin(1.0472)}  `
                    Matter.Body.setVertices(spinnerArray[spinnerArray.length - 1].bodyB, Vertices.fromPath(hexagon))
                } else {
                    const W = 410;
                    const H = 30;
                    spawn.bodyRect(-120, -75, W, H, 1, spawn.propsIsNotHoldable)
                    let b = body[body.length - 1];
                    cons[cons.length] = Constraint.create({
                        pointA: {
                            x: b.position.x - (W / 2) + 50 - 211,
                            y: b.position.y - 1825
                        },
                        bodyB: b,
                        pointB: {
                            x: -(W / 2) + 50,
                            y: 0
                        },
                        damping: 0.01,
                        stiffness: 0.002,
                        length: 1800
                    });
                    cons[cons.length] = Constraint.create({
                        pointA: {
                            x: b.position.x + (W / 2) - 50 + 211,
                            y: b.position.y - 1825
                        },
                        bodyB: b,
                        pointB: {
                            x: (W / 2) - 50,
                            y: 0
                        },
                        damping: 0.01,
                        stiffness: 0.002,
                        length: 1800
                    });
                    Composite.add(engine.world, [cons[cons.length - 1], cons[cons.length - 2]])
                }

                spinnerArray.push(level.spinner(50, -3325, 45, 600, 0.003, 0, 0, 0.01)) //    spinner(x, y, width, height, density = 0.001, angle = 0, frictionAir = 0.001, angularVelocity = 0) {
                if (Math.random() < 0.5) {
                    const r = 200
                    const hexagon = `${r} 0   ${r * Math.cos(5.236)} ${r * Math.sin(5.236)}    ${r * Math.cos(4.189)} ${r * Math.sin(4.189)}     ${-r} 0     ${r * Math.cos(2.0944)} ${r * Math.sin(2.0944)}      ${r * Math.cos(1.0472)} ${r * Math.sin(1.0472)}  `
                    Matter.Body.setVertices(spinnerArray[spinnerArray.length - 1].bodyB, Vertices.fromPath(hexagon))
                }

                const boost1 = level.boost(800, -2000, 790)

                level.custom = () => {
                    ctx.fillStyle = "#c0c3c9"
                    ctx.fillRect(-1470, -1975, 2, 1915) //elevator track
                    ctx.fillRect(1276, -4460, 2, 1425) //elevator track
                    ctx.fillRect(-1250, -3825, 25, 1850); //small pillar background
                    ctx.fillStyle = "#d0d4d6"
                    ctx.fillRect(-1100, -1925, 825, 2925) //large pillar background
                    ctx.fillRect(450, -1925, 825, 2925) //large pillar background
                    ctx.fillStyle = "#cff" //exit
                    ctx.fillRect(1475, -4900, 525, 425)
                    level.exit.drawAndCheck();

                    level.enter.draw();
                };

                level.customTopLayer = () => {
                    boost1.query();
                    elevator1.move();
                    elevator2.move();

                    ctx.fillStyle = "#233"
                    ctx.beginPath(); //central dot on spinners
                    ctx.arc(spinnerArray[0].pointA.x, spinnerArray[0].pointA.y, 9, 0, 2 * Math.PI);
                    for (let i = 0, len = spinnerArray.length; i < len; i++) {
                        ctx.moveTo(spinnerArray[i].pointA.x, spinnerArray[i].pointA.y)
                        ctx.arc(spinnerArray[i].pointA.x, spinnerArray[i].pointA.y, 9, 0, 2 * Math.PI);
                    }
                    ctx.fill();
                    //shadow
                    ctx.fillStyle = "rgba(0,10,30,0.1)"
                    ctx.fillRect(550, -3000, 600, 1025);
                    ctx.fillRect(-750, -3100, 300, 275);
                    ctx.fillRect(-650, -3625, 200, 225);
                    ctx.fillRect(-825, -2775, 425, 450);
                    ctx.fillRect(-925, -2300, 675, 300);

                    slime.query();
                    if (isWaterfallFilling) {
                        if (slime.height < 5500) {
                            //draw slime fill
                            ctx.fillStyle = `hsla(160, 100%, 43%,${0.3 + 0.07 * Math.random()})`
                            ctx.fillRect(waterFallX, -5050, waterFallWidth, 6175 - slime.height)
                            if (!m.isTimeDilated) {
                                waterFallWidth = 0.98 * waterFallWidth + 4.7 * Math.random()
                                waterFallSmoothX = 0.98 * waterFallSmoothX + 3.5 * Math.random()
                                waterFallX = waterFallSmoothX - 1985
                                ctx.fillRect(waterFallX + waterFallWidth * Math.random(), -5050, 4, 6175 - slime.height)
                                //push player down if they go under waterfall
                                if (player.position.x > waterFallX && player.position.x < waterFallX + waterFallWidth && player.position.y < slime.height) {
                                    Matter.Body.setVelocity(player, {
                                        x: player.velocity.x,
                                        y: player.velocity.y + 2
                                    });
                                }
                            }
                            slime.levelRise(riseRate)
                        }
                    } else if (Vector.magnitudeSquared(Vector.sub(player.position, level.enter)) > 100000) {
                        isWaterfallFilling = true
                    }
                };
            }
        },
        reactor() {
            // if (simulation.isHorizontalFlipped) {
            //     level.announceText(650, -710, true)
            // } else {
            // }
            level.announceText(-550, -725, true)
            level.exit.x = 3500;
            level.exit.y = -32;
            level.exit.bottomOffset = 25;
            level.defaultZoom = 2000
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "#c3d6df" //"#d8dadf";
            color.map = "#303639";

            // level.mirror(-325, -1800, 550, 700, "right", 1, 0.1, "#040");
            // level.mirror(-325, -750, 550, 750, "right", 1, 0.1, "#040");
            // level.mirror(2750, -1800, 550, 1425, "left", 1, 0.1, "#040");

            // level.mirror(225, 0, 2525, 550, "above", 1, 0.1, "#040");
            // level.mirror(225, -2350, 2525, 550, "below", 1, 0.1, "#040");
            // //these go later to reflect the other mirrors
            // level.mirror(-325, -2350, 550, 2900, "right", 1, 0.1, "#040");
            // level.mirror(2750, -2350, 550, 2900, "left", 1, 0.1, "#040");


            // Extend 800 beyond the arena floor and ceiling.
            level.mirror(225, 0, 2525, 800, "above", 1, 0.15, "#040");
            level.mirror(225, -2600, 2525, 800, "below", 1, 0.15, "#040");
            // These draw later to reflect the other mirrors.
            //left side mirrors
            level.mirror(-775, -750, 1000, 1550, "right", 1, 0.15, "#040");
            const doorMirror = level.mirror(-775, -1110, 987, 360, "right", 1, 0.15, "#040");
            doorMirror.name = "mirrorDoor";
            const drawDoorMirror = doorMirror.do;
            doorMirror.do = function () {
                ctx.save();
                // Move both the reflected source and destination with the door.
                ctx.translate(0, doorIn.position.y + 930);
                drawDoorMirror.call(this);
                ctx.restore();
            };
            level.mirror(-775, -2600, 1000, 1500, "right", 1, 0.15, "#040");
            //right side mirrors
            const doorOutMirror = level.mirror(2762, -385, 1038, 410, "left", 1, 0.15, "#040");
            doorOutMirror.name = "mirrorDoor";
            const drawDoorOutMirror = doorOutMirror.do;
            doorOutMirror.do = function () {
                ctx.save();
                ctx.translate(0, doorOut.position.y + 180);
                drawDoorOutMirror.call(this);
                ctx.restore();
            };
            level.mirror(2750, -7, 1050, 807, "left", 1, 0.15, "#040");
            level.mirror(2750, -2600, 1050, 2225, "left", 1, 0.15, "#040");
            const reactorMirrors = simulation.ephemera.filter(effect => effect.name === "mirror" || effect.name === "mirrorDoor");
            let mirrorFadeCycles = 0;
            let isMirrorsFadingOut = false;
            const setMirrorFade = () => {
                for (const mirror of reactorMirrors) {
                    mirror.opacity = mirrorFadeCycles / 60;
                    mirror.tintOpacity = 0.15 * mirror.opacity;
                }
            };
            setMirrorFade();


            // powerUps.spawnStartingPowerUps(1475, -1175);
            // spawn.debris(750, -2200, 3700, 16); //16 debris per level
            const bossRandom = Math.random //keep the level build's generator for the fight triggered by the button
            const isCenter = Math.random() > 0.2  //20% chance to span the flock boss, which doesn't like the center block
            spawn.bodyRect(250, -70, 100, 70, 1);
            spawn.mapRect(-425, 0, 4500, 2100);
            spawn.mapRect(-475, -2825, 4500, 1025);
            // spawn.mapRect(1200, -1300, 600, 800);
            const a = 400 //side length
            const c = 100 //corner offset
            if (isCenter) {
                spawn.mapVertex(1487, -900, `${-a} ${-a + c}  ${-a + c} ${-a}   ${a - c} ${-a}  ${a} ${-a + c}   ${a} ${a - c}  ${a - c} ${a}  ${-a + c} ${a}  ${-a} ${a - c}`); //square with edges cut off
            }
            //entrance
            spawn.mapRect(-2025, -2825, 1250, 4925);
            spawn.mapRect(-900, -2825, 1125, 1725);
            spawn.mapRect(-900, -750, 1125, 2850);
            // spawn.mapRect(-325, -1250, 550, 300);
            //exit
            spawn.mapRect(3800, -2825, 1225, 4925);
            spawn.mapRect(2750, -2150, 1325, 1775);
            // spawn.mapRect(2750, -475, 550, 300);
            spawn.mapRect(2750, -7, 1050, 150); //exit room floor

            const doorIn = level.door(-313, -1110, 525, 360, 190, 2) //x, y, width, height, distance, speed = 1
            const doorOut = level.door(2762, -385, 525, 410, 190, 2) //x, y, width, height, distance, speed = 1
            doorIn.collisionFilter.category = cat.map;
            doorOut.collisionFilter.category = cat.map; // to prevent boson composite from letting the player skip the level
            // doorOut.isClosing = true
            let isDoorsLocked = false
            let isFightOver = false
            let isSpawnedBoss = false
            const removeMirrors = () => {
                for (let i = simulation.ephemera.length - 1; i >= 0; i--) {
                    if (simulation.ephemera[i].name === "mirror" || simulation.ephemera[i].name === "mirrorDoor") simulation.ephemera.splice(i, 1);
                }
                reactorMirrors.length = 0;
            }

            level.setPosToSpawn(-550, -800); //normal spawn
            spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20);

            const button = level.button(1400, 0)
            button.isUp = true

            level.custom = () => {
                //check for out of bounds mobs
                if (!(simulation.cycle % 180)) {
                    for (let i = 0; i < mob.length; i++) {
                        if ((mob[i].position.x < 0 || mob[i].position.x > 3000 || mob[i].position.y < -2000 || mob[i].position.y > 150) && !mob[i].isDarkMatter) {
                            Matter.Body.setPosition(mob[i], {
                                x: 1500 + 400 * (Math.random() - 0.5),
                                y: -1500 + 200 * (Math.random() - 0.5)
                            });
                        }
                    }
                }


                if (isDoorsLocked) {
                    if (player.position.x < -300) { //if player gets trapped inside starting room open up again
                        isDoorsLocked = false
                        doorIn.isClosing = false
                        isMirrorsFadingOut = true;
                    }
                }
                doorIn.openClose();
                doorOut.openClose();
                ctx.fillStyle = "#d5ebef"
                ctx.fillRect(2765, -375, 1050, 375)
                level.enter.draw();
                level.exit.drawAndCheck();
                button.draw();
                if (button.isUp) {
                    button.query();
                } else if (!isSpawnedBoss) {
                    if (player.position.x > 0) {
                        if (!doorOut.isClosed() || !doorIn.isClosed()) {
                            doorIn.isClosing = true
                            doorOut.isClosing = true
                            //block caught in a door
                            if (Matter.Query.collides(doorOut, body).length > 1 || Matter.Query.collides(doorIn, body).length > 1) {
                                button.isUp = true
                                doorIn.isClosing = false
                                doorOut.isClosing = false
                            }
                        } else {
                            isSpawnedBoss = true
                            isDoorsLocked = true

                            // // Extend 800 beyond the arena floor and ceiling.
                            // level.mirror(225, 0, 2525, 800, "above", 1, 0.15, "#040");
                            // level.mirror(225, -2600, 2525, 800, "below", 1, 0.15, "#040");
                            // // These draw later to reflect the other mirrors.
                            // // level.mirror(-775, -2600, 1000, 3400, "right", 1, 0.15, "#040");
                            // // level.mirror(2750, -2600, 1050, 3400, "left", 1, 0.15, "#040");
                            // level.mirror(-775, -2600, 1000, 1650, "right", 1, 0.15, "#040");
                            // level.mirror(-775, -750, 1000, 1550, "right", 1, 0.15, "#040");
                            // const doorMirror = level.mirror(-780, -950, 1000, 200, "right", 1, 0.15, "#040");
                            // if (doorMirror) { // Mirrors are disabled in performance mode.
                            //     doorMirror.name = "mirrorDoor";
                            //     const drawMirror = doorMirror.do;
                            //     doorMirror.do = function () {
                            //         ctx.save();
                            //         // Move both the reflected source and destination with the door.
                            //         ctx.translate(0, doorIn.position.y + 850);
                            //         drawMirror.call(this);
                            //         ctx.restore();
                            //     };
                            // }

                            for (let i = 0; i < 9; ++i) powerUps.spawn(1200 + 550 * Math.random(), -1700, "ammo")
                            for (let i = 0; i < 3; ++i) powerUps.spawn(1200 + 550 * Math.random(), -1700, "heal");
                            if (simulation.difficultyMode > 4) for (let i = 0; i < 8; i++) powerUps.spawn(1200 + 550 * Math.random(), -1700, "ammo"); //extra ammo on why difficulty
                            if (mobs.isPacifist() && !simulation.isCheating) {
                                for (let i = 0; i < 250; i++) spawn.starter(300 + 2400 * Math.random(), -1300 - 500 * Math.random())
                            } else {
                                const count = Math.ceil(Math.pow(simulation.difficultyMode, 0.6))
                                if (!isCenter) {
                                    spawn.flockBossChaos(1487, -1100)  //targeting player
                                } else if (bossRandom() < 0.2) {
                                    // spawn.timeBoss(1487 + 200 * 0, -1525, 60, false);
                                    spawn.sprayBoss(1487 + 200 * 0, -1525, 30, false)
                                    if (count > 1) spawn.bounceBoss(1300 + 200 * 1, -1525, 80, false);
                                    if (count > 2) spawn.mineBoss(1300 + 200 * 2, -1525, 50, false);
                                    if (count > 3) spawn.laserScanBoss(1300 + 200 * 3, -1525, 50, false);
                                } else {
                                    if (bossRandom() < 0.125) {
                                        for (let i = 0, len = count; i < len; ++i)spawn.laserScanBoss(1300 + 200 * i, -1525, 50, false);
                                    } else if (bossRandom() < 0.25) {
                                        for (let i = 0, len = count; i < len; ++i)spawn.timeBoss(1300 + 200 * i, -1525, 80, false);
                                    } else if (bossRandom() < 0.33) {
                                        for (let i = 0, len = count; i < len; ++i)spawn.bounceBoss(1300 + 200 * i, -1525, 80, false);
                                    } else if (bossRandom() < 0.5) {
                                        for (let i = 0, len = count; i < len; ++i)spawn.sprayBoss(1300 + 200 * i, -1525, 30, false)
                                    } else {
                                        for (let i = 0, len = count; i < len; ++i)spawn.mineBoss(1300 + 200 * i, -1525, 50, false);
                                    }
                                }
                            }
                        }
                    } else {
                        doorIn.isClosing = false
                    }
                } else if (!isFightOver && !(simulation.cycle % 180)) {
                    let isFoundBoss = false
                    for (let i = 0; i < mob.length; i++) {
                        if (mob[i].isBoss) {
                            isFoundBoss = true
                            break
                        }
                    }
                    if (!isFoundBoss) {
                        isFightOver = true
                        doorIn.isClosing = false
                        doorOut.isClosing = false
                        isMirrorsFadingOut = true;
                        // powerUps.spawnBossPowerUp(3600, -100)
                        powerUps.spawn(3650, -50, "tech")
                        if (!simulation.difficultyOptions.isFewerTech) powerUps.spawn(3650, -150, "tech")
                        powerUps.spawn(3650, -300, "tech")
                        // if (player.position.x < 2760 && player.position.x > 210) {}
                    }
                }
                if (isMirrorsFadingOut) {
                    mirrorFadeCycles = Math.max(0, mirrorFadeCycles - 1);
                    setMirrorFade();
                    if (mirrorFadeCycles === 0) {
                        removeMirrors();
                        isMirrorsFadingOut = false;
                    }
                } else if (reactorMirrors.length && !button.isUp && doorIn.isClosing && doorOut.isClosing) {
                    if (mirrorFadeCycles < 60) {
                        mirrorFadeCycles++;
                        setMirrorFade();
                    }
                } else if (!isSpawnedBoss && mirrorFadeCycles > 0) {
                    mirrorFadeCycles = 0;
                    setMirrorFade();
                }
            };

            level.customTopLayer = () => {
                doorIn.draw();
                doorOut.draw();
                ctx.fillStyle = "rgba(0,0,0,0.1)"
                ctx.fillRect(-775, -1100, 985, 350);
            };
            // }
        },
        chute() {
            level.announceMobTypes()
            level.announceText(905, 1513, true)
            level.setPosToSpawn(900, 1447);
            spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20);
            level.exit.x = -2610
            level.exit.y = -1605
            level.defaultZoom = 2500
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "#c3c5c8" //"#d6d2d1"//"#d0d5d5";//"#dcdcde"
            color.map = "#444647"
            level.fallMode = "position"; //must set level.fallModeBounds in this mode to prevent player getting stuck left or right
            level.fallModeBounds = { left: -2700, right: 2800 } //used with level.fallMode = "position";

            const lasers = []
            //entrance laser
            lasers.push(level.laser({ x: 550, y: 1227 }, { x: 550, y: 1496 }))
            lasers[lasers.length - 1].oscillate = function () {
                const angle = Math.PI / 2 + 0.3 * Math.sin(simulation.cycle * 0.02) //wiggle from -80 to -100 degrees down
                this.look = { x: this.position.x + 300 * Math.cos(angle), y: this.position.y + 300 * Math.sin(angle) }
            }

            //laser angle rotates 180 degrees down
            lasers.push(level.laser({ x: 1700, y: -647 }, { x: 1700, y: -647 })) //oscillating laser
            lasers[lasers.length - 1].oscillate = function () {
                const angle = Math.PI / 2 + 0.98 * Math.sin(simulation.cycle * 0.005) //oscillate around down
                this.look = { x: this.position.x + 1500 * Math.cos(angle), y: this.position.y + 1500 * Math.sin(angle) }
            }

            // laser angle rotates from down to 30 degrees down-right
            // lasers.push(level.laser({ x: 552, y: -2595 }, { x: 552, y: -2595 })) //oscillating laser
            // lasers[lasers.length - 1].oscillate = function () {
            //     const angle = Math.PI / 3 + Math.PI / 6 * Math.cos(simulation.cycle * 0.01)
            //     this.look = { x: this.position.x + 2500 * Math.cos(angle), y: this.position.y + 2500 * Math.sin(angle) }
            // }

            //laser angle rotates from -15.5 to -56.5 degrees down-right
            lasers.push(level.laser({ x: -2877, y: -1367 }, { x: -2860, y: -1367 })) //oscillating laser
            lasers[lasers.length - 1].oscillate = function () {
                const angle = (43 - 26 * Math.cos(simulation.cycle * 0.005)) * Math.PI / 180
                this.look = { x: this.position.x + 3000 * Math.cos(angle), y: this.position.y + 3000 * Math.sin(angle) }
            }

            const oscillationPeriod = 1000
            const movingLaserRigs = []
            function addMovingLaserRig(pathStart, pathEnd, laserLength, phaseOffset = 0) {
                const emitterRadius = 30
                const emitterDiameter = emitterRadius * 2
                const laserClearance = 0.5
                const endSlack = 12
                const pathVector = Vector.sub(pathEnd, pathStart)
                const pathLength = Vector.magnitude(pathVector)
                const pathDirection = Vector.normalise(pathVector)
                const minConstraintLength = endSlack
                const maxConstraintLength = pathLength - emitterDiameter - endSlack
                const phase = ((simulation.cycle + phaseOffset) % oscillationPeriod) / oscillationPeriod
                const progress = 1 - Math.abs(2 * phase - 1)
                const initialLeftLength = minConstraintLength + (maxConstraintLength - minConstraintLength) * progress
                const initialRightLength = minConstraintLength + (maxConstraintLength - minConstraintLength) * (1 - progress)
                const emitterCenter = Vector.add(pathStart, Vector.mult(pathDirection, emitterRadius + initialLeftLength))

                const emitter = body[body.length] = Bodies.circle(emitterCenter.x, emitterCenter.y, emitterRadius, {
                    density: 0.0005,
                    friction: 1,
                    frictionStatic: 1,
                    frictionAir: 0,
                    restitution: 0.5,
                    isNotHoldable: true,
                })
                emitter.collisionFilter.category = cat.body
                emitter.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet
                Composite.add(engine.world, emitter)
                emitter.classType = "body"

                const stiffness = 0.08
                const damping = 0.003
                const leftConstraint = cons[cons.length] = Constraint.create({
                    pointA: pathStart,
                    pointB: {
                        x: -emitterRadius * pathDirection.x,
                        y: -emitterRadius * pathDirection.y,
                    },
                    bodyB: emitter,
                    length: initialLeftLength,
                    stiffness: stiffness,
                    damping: damping,
                })
                Composite.add(engine.world, leftConstraint)
                const rightConstraint = cons[cons.length] = Constraint.create({
                    pointA: pathEnd,
                    pointB: {
                        x: emitterRadius * pathDirection.x,
                        y: emitterRadius * pathDirection.y,
                    },
                    bodyB: emitter,
                    length: initialRightLength,
                    stiffness: stiffness,
                    damping: damping,
                })
                Composite.add(engine.world, rightConstraint)

                const laser = level.laser({ x: 0, y: 0 }, { x: 0, y: 0 })
                function updateLaserPosition() {
                    const laserAngle = Math.PI / 2 + emitter.angle
                    const direction = { x: Math.cos(laserAngle), y: Math.sin(laserAngle) }
                    const nozzleDistance = emitterRadius + laserClearance
                    laser.position.x = emitter.position.x + nozzleDistance * direction.x
                    laser.position.y = emitter.position.y + nozzleDistance * direction.y
                    laser.look.x = laser.position.x + laserLength * direction.x
                    laser.look.y = laser.position.y + laserLength * direction.y
                }
                updateLaserPosition()
                laser.emitterBody = emitter
                laser.oscillate = function () {
                    const phase = ((simulation.cycle + phaseOffset) % oscillationPeriod) / oscillationPeriod
                    const progress = 1 - Math.abs(2 * phase - 1) // 0 → 1 → 0
                    leftConstraint.length = minConstraintLength + (maxConstraintLength - minConstraintLength) * progress
                    rightConstraint.length = minConstraintLength + (maxConstraintLength - minConstraintLength) * (1 - progress)
                    updateLaserPosition()
                }
                movingLaserRigs.push({ emitter, leftConstraint, rightConstraint })
                lasers.push(laser)
            }

            //vertical laser on a physics-driven block that follows a diagonal path
            const laserPathStart = { x: -2224, y: -2097 }
            const laserPathEnd = { x: -550, y: -2620 }
            const laserPathLength = 1200
            addMovingLaserRig(laserPathStart, laserPathEnd, laserPathLength)

            //vertical laser on a physics-driven block that follows the right diagonal path
            const rightLaserPathStart = { x: 552, y: -2620 }
            const rightLaserPathEnd = { x: 2199, y: -2120 }
            const rightLaserPathLength = 2000
            addMovingLaserRig(rightLaserPathStart, rightLaserPathEnd, rightLaserPathLength, oscillationPeriod / 2)

            const boosts = [
                // level.boost(-2500, 100, 1350, 1.2), //60 degrees up-right
                level.boost(2210, -2145, 1400, 2), //centered near 2306 on the roof, 45 degrees up-left
                level.boost(2984, -271, 1650, 1.69), //slightly left, lands near 2570, -1858
            ]

            const wind = []
            wind.push(level.wind(-350, -2425, 175, 4475, { x: 0, y: 0.001 }))//vertical left column
            wind.push(level.wind(175, -2425, 175, 4825, { x: 0, y: -0.001 }, true))//vertical right column
            wind.push(level.wind(-350, 2050, 700, 400, { x: 0.005, y: 0 }, true))//bottom right
            wind.push(level.wind(-375, -2450, 750, 375, { x: -0.002, y: 0 }))//top left


            const windDir = [
                { x: 260, y: -1192, direction: -Math.PI / 2 },
                { x: 260, y: 750, direction: -Math.PI / 2 },
                { x: -260, y: -1125, direction: Math.PI / 2 },
                { x: -260, y: 827, direction: Math.PI / 2 },
            ]
            function drawWindDirArrows() {
                ctx.save();
                ctx.beginPath();
                for (let i = 0; i < windDir.length; i++) {
                    ctx.save();
                    ctx.translate(windDir[i].x, windDir[i].y);
                    ctx.rotate(windDir[i].direction);
                    for (let j = 0; j < 2; j++) {
                        const x = -80 + 80 * j;
                        ctx.moveTo(x - 24, -40);
                        ctx.lineTo(x + 24, 0);
                        ctx.lineTo(x - 24, 40);
                    }
                    ctx.restore();
                }
                ctx.strokeStyle = "rgb(164, 179, 201)";
                ctx.lineWidth = 12;
                ctx.lineCap = "round";
                ctx.lineJoin = "round";
                ctx.stroke();
                ctx.restore();
            }
            level.custom = () => {
                for (let i = 0; i < boosts.length; i++) boosts[i].query()

                drawWindDirArrows();
                //diagonal laser paths
                // ctx.beginPath()
                // ctx.moveTo(laserPathStart.x, laserPathStart.y)
                // ctx.lineTo(laserPathEnd.x, laserPathEnd.y)
                // ctx.moveTo(rightLaserPathStart.x, rightLaserPathStart.y)
                // ctx.lineTo(rightLaserPathEnd.x, rightLaserPathEnd.y)
                // ctx.strokeStyle = "#a7a7a7"
                // ctx.lineWidth = 4
                // ctx.stroke()

                //draw the two working constraints on each laser-source block
                ctx.beginPath()
                for (let i = 0; i < movingLaserRigs.length; i++) {
                    const rig = movingLaserRigs[i]
                    const leftPoint = Vector.add(rig.emitter.position, Vector.rotate(rig.leftConstraint.pointB, rig.emitter.angle))
                    const rightPoint = Vector.add(rig.emitter.position, Vector.rotate(rig.rightConstraint.pointB, rig.emitter.angle))
                    ctx.moveTo(rig.leftConstraint.pointA.x, rig.leftConstraint.pointA.y)
                    ctx.lineTo(leftPoint.x, leftPoint.y)
                    ctx.moveTo(rig.rightConstraint.pointA.x, rig.rightConstraint.pointA.y)
                    ctx.lineTo(rightPoint.x, rightPoint.y)
                }
                ctx.strokeStyle = "rgba(0,0,0,0.25)"
                ctx.lineWidth = 2
                ctx.stroke()

                // for (let i = 0; i < lasers.length; i++) {
                for (let i = 0; i < lasers.length; i++) {
                    lasers[i].oscillate()
                    lasers[i].motionQuery()
                }
                //laser emitters
                ctx.fillStyle = color.map //"#999"
                ctx.beginPath()
                for (let i = 0; i < lasers.length; i++) {
                    if (!lasers[i].emitterBody) {
                        ctx.moveTo(lasers[i].position.x + 25, lasers[i].position.y)
                        ctx.arc(lasers[i].position.x, lasers[i].position.y, 25, 0, 2 * Math.PI)
                    }
                }
                ctx.fill()

                //exit room
                ctx.fillStyle = "#d5ebef"
                ctx.fillRect(-2800, -2000, 575, 450)
                level.exit.drawAndCheck();
                level.enter.draw();
            };
            level.customTopLayer = () => {
                if (!m.isTimeDilated) {
                    for (let i = 0; i < wind.length; i++) wind[i].do()
                }

                //wind glow
                // ctx.fillStyle = "rgba(0,0,155,0.05)"
                // ctx.fillRect(-350, -2450, 700, 4875);

                //shadows
                ctx.fillStyle = "rgba(0,0,0,0.07)"
                ctx.beginPath()
                ctx.rect(-525, -2550, 1050, 4975)
                ctx.rect(525, 1200, 535, 325)
                // ctx.rect(525, -675, 2250, 875)
                ctx.fill()
                ctx.fillStyle = "rgba(0,0,0,0.1)"
                ctx.beginPath()
                ctx.rect(1860, -990, 780, 140)
                ctx.rect(2200, -1525, 450, 325)
                ctx.rect(2225, -2075, 275, 250)
                ctx.rect(-1900, -110, 800, 320)
                ctx.rect(1490, 55, 420, 120)
                ctx.rect(-1129.5, -920, 325, 220)
                ctx.rect(-1412, -1700, 425, 150);

                ctx.fill()
                // ctx.fillRect(2225, -2075, 250, 250);
                // ctx.fillRect(2225, -1525, 400, 325);
                // ctx.fillRect(2125, -1000, 550, 175);



                //exit room glow
                // ctx.fillStyle = "rgba(0,255,255,0.05)"
                // ctx.fillRect(4005, 1975, 725, 400);
            };

            //center column
            // spawn.bodyRectCorner(0, -1150, 350, 2000, 100, [true, false, false, true]); //top with gap
            // spawn.bodyRectCorner(0, 1150, 350, 2000, 100, [false, true, true, false]); //bottom with gap
            if (Math.random() > 0.5) {
                spawn.bodyRectCorner(0, 0, 350, 4325, 100); // unbroken center column:
            } else {
                spawn.bodyRectCorner(0, -1193.75, 350, 1937.5, 100, [true, false, false, true]); //above gap
                spawn.bodyRectCorner(0, 1181.25, 350, 1962.5, 100, [false, true, true, false]); //below gap
            }

            //bottom turn around in wind elevator
            spawn.mapRect(-550, 2400, 1100, 200);//horizontal base
            spawn.mapVertex(-350, 2400, "-200 -200  200 200  -200 200");  //triangle bottom left
            spawn.mapVertex(350, 2400, "200 -200  -200 200  200 200");  //triangle bottom right

            //top turn around in wind elevator
            spawn.mapRect(-550, -2625, 1050, 200);//horizontal top
            spawn.mapVertex(-350, -2400, "-200 200  200 -200  -200 -200");  //triangle bottom left
            spawn.mapVertex(350, -2400, "200 200  -200 -200  200 -200");  //triangle bottom right

            //vertical wind elevator side walls
            //left walls
            spawn.bodyRectCorner(-453, -2200, 200, 700, 100, [false, true, false, false]);
            spawn.bodyRectCorner(-453, -1275, 200, 550, 100, [false, true, false, false]);
            spawn.bodyRectCorner(-453, -425, 200, 500, 100, [false, true, false, false]);
            spawn.mapRect(-550, 125, 200, 2425);

            //right walls
            spawn.mapRect(350, -2625, 200, 600);
            spawn.mapRect(350, -1625, 200, 475);
            spawn.mapRect(350, -675, 200, 575);
            spawn.mapRect(350, 325, 200, 900);
            spawn.mapRect(350, 1650, 200, 900);

            //floor 1 entrance
            spawn.bodyRectCorner(812, 1600, 900, 200, 200, [false, false, false, true]); // topRight: false, bottomRight: true, bottomLeft: true, topLeft: false
            spawn.mapRect(525, 1025, 725, 200);
            spawn.mapRect(1050, 1025, 200, 673);

            // floor 2
            //left
            spawn.mapRect(-2550, 125, 2200, 200);
            // spawn.mapVertex(-1775, 100, "625 0   75 0   200 -100   500 -100"); //ramp
            spawn.bodyRectCorner(-1500, -180, 925, 270, 60);
            spawn.mapRect(-1962.5, 115, 925, 100);
            spawn.mapRect(-2550, -200, 225, 525);




            //right
            spawn.bodyRectCorner(1650, 275, 2575, 200, 200, [false, false, false, true]);
            // spawn.mapRect(350, -250, 500, 150);
            // spawn.mapRect(2525, -250, 400, 150);
            spawn.mapRect(2525, -250, 590, 150);
            spawn.mapRect(2775, -150, 150, 350);

            spawn.mapVertex(2350, 180, "625 0   75 0   200 -100   500 -100"); //ramp
            spawn.mapVertex(1050, 180, "625 0   75 0   200 -100   500 -100"); //ramp
            spawn.bodyRectCorner(1700, -35, 525, 200, 50); // topRight: false, bottomRight: true, bottomLeft: true, topLeft: false
            spawn.mapRect(1437.5, 165, 525, 100);

            //floor 3
            //right
            spawn.bodyRectCorner(1587.4, -750, 2450, 200, 200, [false, false, false, true]);
            spawn.bodyRectCorner(2250, -1117, 900, 300, 60); //lowest
            spawn.mapRect(1800, -860, 900, 100);
            spawn.mapRect(2200, -1850, 450, 350);
            spawn.mapRect(2200, -2125, 300, 75);
            spawn.mapRect(2200, -2075, 75, 275);
            spawn.mapRect(875, -862, 725, 75);
            spawn.mapRect(925, -874, 625, 75);

            //tower connecting 2 and 3 on right
            // spawn.mapRect(2950, -550, 250, 25);
            // spawn.mapRect(2950, -1050, 250, 25);
            // spawn.mapRect(2950, -1550, 250, 25);
            // spawn.mapRect(2950, -2050, 250, 25);

            //left
            spawn.mapRect(-1475, -700, 1125, 200);
            spawn.bodyRectCorner(-967, -1000, 425, 250, 50);
            spawn.mapRect(-1179.5, -710, 425, 100);

            //floor 4
            //right
            spawn.bodyRectCorner(762, -1650, 800, 200, 200, [false, false, false, true]);
            //left
            spawn.bodyRectCorner(-1200, -1840, 525, 300, 50);
            spawn.mapRect(-1462.5, -1585, 525, 100);

            spawn.mapRect(-2825, -1585, 600, 50);//exit room floor
            spawn.mapRect(-2900, -2100, 675, 100); //exit room ceiling
            spawn.mapRect(-2900, -2100, 100, 550); //exit room left wall
            spawn.mapRect(-2325, -2100, 100, 325);
            spawn.mapRect(-2900, -1575, 2550, 200);

            //blocks
            //blocks in wind tunnels
            spawn.bodyRect(258, -760, 30, 40, 0.5)
            spawn.bodyRect(-298, 150, 50, 60, 0.5)
            spawn.bodyRect(-250, -1683, 20, 80, 0.5)
            spawn.bodyRect(258, -760, 40, 75, 0.5)
            spawn.bodyRect(-298, 150, 75, 75, 0.5)
            spawn.bodyRect(-250, -1683, 25, 100, 0.5)

            //mobs
            spawn.randomMobPositions = [
                [-1000, -25],
                [-1825, -425],
                [-2150, 0],
                [725, -350],
                [1625, -275],
                [2775, -425],
                [2425, -1400],
                [2400, -1975],
                [975, -1975],
                [-1225, -2200],
                [-1825, -1725],
                [-2425, -2200],
                [-800, -1700],
                [750, 50],
                [2300, -50],
                [3025, -1150],
                [700, -1425],
                [-1550, -1700],
                [-775, -1750],
                [-1075, -1250],
                [1375, -1025],
                [1825, -1400],
                [1100, -2650],
                [-1700, -700]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()

            //bosses
            if (Math.random() < 0.33) {
                spawn.randomLevelBoss(1670, Math.random() < 0.3 ? -450 : -1678);
            } else if (Math.random() < 0.5) {
                spawn.randomLevelBoss(-2217, -629);
            } else {
                spawn.randomLevelBoss(-1145, -2217);
            }
            if (Math.random() < 0.33) {
                spawn.secondaryBossChance(837, -1978);
            } else if (Math.random() < 0.5) {
                spawn.secondaryBossChance(-1840, -1859);
            } else {
                spawn.secondaryBossChance(845, -1246);
            }

            powerUps.chooseRandomPowerUp(-288, -776);
            powerUps.chooseRandomPowerUp(245, -1356);
            powerUps.chooseRandomPowerUp(261, 964);
            powerUps.chooseRandomPowerUp(-243, 1645);
            powerUps.chooseRandomPowerUp(150, 2221);
            powerUps.chooseRandomPowerUp(140, -2000);
            powerUps.chooseRandomPowerUp(-149, -2000);
            powerUps.spawnStartingPowerUps(255, 78)
            if (Math.random() < 0.5) powerUps.chooseRandomPowerUp(50, -2682);
            powerUps.addResearchToLevel() //needs to run after mobs are spawned
        },
        HVAC() {
            level.announceMobTypes()
            level.announceText(-4000, -900, true)
            level.setPosToSpawn(-4000, -975);
            spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20); //bump for level entrance
            level.exit.x = 4225;
            level.exit.y = 2330;
            level.defaultZoom = 2000
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "#c3c5c8" //"#d6d2d1"//"#d0d5d5";
            color.map = "#444647"

            const spinnerArray = []
            spinnerArray.push(level.spinner(-100, -775, 30, 600, 0.001, Math.PI / 2)) //spinner(x, y, width, height, density = 0.001, angle = 0, frictionAir = 0.001, angularVelocity = 0) {
            // spinnerArray.push(level.spinner(-100, 200, 50, 700))

            const fizzlers = []
            fizzlers.push(level.fizzler({ x: 4025, y: 1966 }, { x: 4025, y: 2382 }))

            let buttons = []
            buttons.push(level.button(-140, 480, 126, true, false, "hsl(330, 100%, 50%)"))
            buttons.push(level.button(4500, 2340, 126, true, false, "hsl(330, 100%, 50%)"))
            buttons.push(level.button(4360, 986, 126, true, false, "hsl(141, 100%, 38%)"))
            buttons[0].isUp = true
            buttons[1].isUp = true

            const shadowRegions = [
                { x: -1900, y: -375, width: 1400, height: 775, fade: 0 },
                { x: 350, y: -375, width: 2000, height: 775, fade: 0 },
                { x: 2967, y: -744, width: 725, height: 1150, fade: 0 }
            ]
            const drawShadowRegion = (region) => {
                const isInside = m.pos.x > region.x && m.pos.x < region.x + region.width && m.pos.y > region.y && m.pos.y < region.y + region.height
                region.fade = Math.max(0, Math.min(30, region.fade + (isInside ? 1 : -1)))
                const coverAlpha = 1 - region.fade / 35 //35 so it doesn't fade all the way out
                if (coverAlpha > 0) {
                    ctx.save()
                    ctx.globalAlpha = coverAlpha
                    ctx.fillStyle = simulation.draw.mapColor()
                    ctx.fillRect(region.x, region.y, region.width, region.height)
                    ctx.restore()
                }
            }
            const clearButtonBlocks = function (button) {
                for (const block of Matter.Query.region(body, button)) {
                    if (!block.isImmutable) {
                        if (m.holdingTarget === block) m.drop()
                        Matter.Composite.remove(engine.world, block);
                        const index = body.indexOf(block)
                        if (index !== -1) body.splice(index, 1);
                    }
                }
            }

            const wind = []
            const startingDrawIndex = 2 //if adding new wind update wind[2].isFloat  and other hard index
            wind.push(level.wind(2250, 750, 275, 250, { x: 0, y: -0.005 }))//vertical not drawn //middle in right junction merge
            // wind.push(level.wind(-600, -525, 1050, 1525, { x: 0, y: -0.0007 }))//vertical central area
            //left
            wind.push(level.wind(-2675, 550, 275, 225, { x: 0.02, y: -0.007 })) //corner not drawn
            wind.push(level.wind(-2650, -500, 250, 1050, { x: 0, y: 0.007 })) //vertical
            wind.push(level.wind(-2650, 550, 2050, 225, { x: 0.007, y: 0 }, true)) //horizontal
            //right
            wind.push(level.wind(450, 500, 3000, 525, { x: -0.007, y: 0 }, true)) //horizontal
            wind.push(level.wind(2350, -500, 150, 1000, { x: 0, y: 0.007 }, true))//vertical
            //far right
            // wind.push(level.wind(4450, -1900, 300, 2925, { x: -0.001, y: 0.007 }, true))//vertical
            // wind.push(level.wind(4450, 825, 145, 175, { x: -0.01, y: 0 }))//horizontal
            wind.push(level.wind(3881, 1150, 125, 1200, { x: 0, y: 0.007 }, true))//vertical

            const windDir = [
                { x: -2575, y: -70, direction: Math.PI / 2 },
                { x: -1540, y: 670, direction: 0 },
                { x: 1200, y: 670, direction: Math.PI },
                { x: 2960, y: 920, direction: Math.PI },
                { x: 2420, y: 40, direction: Math.PI / 2 },
                // { x: 4660, y: 630, direction: Math.PI / 2 },
                // { x: 4660, y: -1660, direction: Math.PI / 2 },
                { x: 3950, y: 1590, direction: Math.PI / 2 }
            ]
            function drawWindDirArrows() {
                ctx.save();
                ctx.beginPath();
                for (let i = 0; i < windDir.length; i++) {
                    ctx.save();
                    ctx.translate(windDir[i].x, windDir[i].y);
                    ctx.rotate(windDir[i].direction);
                    for (let j = 0; j < 2; j++) {
                        const x = -80 + 80 * j;
                        ctx.moveTo(x - 24, -40);
                        ctx.lineTo(x + 24, 0);
                        ctx.lineTo(x - 24, 40);
                    }
                    ctx.restore();
                }
                ctx.strokeStyle = "rgb(164, 179, 201)";
                ctx.lineWidth = 12;
                ctx.lineCap = "round";
                ctx.lineJoin = "round";
                ctx.stroke();
                ctx.restore();
            }
            level.custom = () => {
                //one button going up makes the other go down, and flips wind directions
                if (buttons[0].isUp || buttons[1].isUp) {
                    for (let i = 0; i < 2; i++) {
                        buttons[i].query()
                        if (buttons[i].waitForRelease) {
                            if (buttons[i].isUp) buttons[i].waitForRelease = false
                            //Keep intake active until this button clears and is pressed again.
                            buttons[i].isUp = true
                        }
                    }
                    if (!buttons[0].isUp || !buttons[1].isUp) {
                        clearButtonBlocks(buttons[2])
                        buttons[0].isUp = false
                        buttons[1].isUp = false
                        buttons[2].isUp = true //flip the other button up
                        level.inGameText(-70, 525, 'exhaust', 180)
                        for (let i = 0; i < wind.length; i++) {
                            wind[i].velocity.x *= -1
                            wind[i].velocity.y *= -1
                        }
                        for (let i = 0; i < windDir.length; i++) windDir[i].direction += Math.PI;
                        // wind[2].isFloat = true //vertical wind needs to flip float for good player movement
                        wind[3].velocity.y = -0.002
                    }
                } else if (buttons[2].isUp) {
                    buttons[2].query()
                    if (!buttons[2].isUp) {
                        clearButtonBlocks(buttons[0])
                        clearButtonBlocks(buttons[1])
                        buttons[0].waitForRelease = true
                        buttons[1].waitForRelease = true
                        buttons[0].isUp = true //flip the other buttons up
                        buttons[1].isUp = true //flip the other buttons up
                        level.inGameText(4390, -1880, 'intake', 180)
                        for (let i = 0; i < wind.length; i++) {
                            wind[i].velocity.x *= -1
                            wind[i].velocity.y *= -1
                        }
                        for (let i = 0; i < windDir.length; i++) windDir[i].direction += Math.PI;
                        // wind[2].isFloat = false //vertical wind needs to flip float for good player movement
                        wind[3].velocity.y = -0.002
                    }
                }
                for (let i = 0; i < buttons.length; i++) {
                    buttons[i].draw()
                }
                drawWindDirArrows();
                //supports
                ctx.fillStyle = "#bdbfc3" //"#c3c5c8"
                ctx.fillRect(-2400, -1175, 350, 625);
                ctx.fillRect(-3100, -1150, 350, 575);
                //exit room
                level.exit.drawAndCheck();
                level.enter.draw();
            };
            level.customTopLayer = () => {
                for (let i = 0; i < fizzlers.length; i++) fizzlers[i].query();
                if (!m.isTimeDilated) {
                    for (let i = 0; i < wind.length; i++) wind[i].do()
                }
                for (let i = startingDrawIndex; i < wind.length; i++) wind[i].draw()

                ctx.fillStyle = "#233"
                ctx.beginPath(); //central dot on spinners
                ctx.arc(spinnerArray[0].pointA.x, spinnerArray[0].pointA.y, 9, 0, 2 * Math.PI);
                for (let i = 0, len = spinnerArray.length; i < len; i++) {
                    ctx.moveTo(spinnerArray[i].pointA.x, spinnerArray[i].pointA.y)
                    ctx.arc(spinnerArray[i].pointA.x, spinnerArray[i].pointA.y, 9, 0, 2 * Math.PI);
                }
                ctx.fill();
                //shadows
                ctx.fillStyle = "rgba(0,0,0,0.13)"
                ctx.fillRect(-4450, -1350, 825, 475);
                ctx.fillRect(-1900, -725, 300, 150);
                ctx.fillStyle = "rgba(0,0,0,0.07)"
                ctx.fillRect(-4400, -800, 850, 225);
                // ctx.fillRect(3872, 825, 150, 200);
                //hidden passages
                for (let i = 0; i < shadowRegions.length; i++) drawShadowRegion(shadowRegions[i])

                //exit room glow
                ctx.fillStyle = "rgba(0,255,255,0.05)"
                ctx.fillRect(4005, 1975, 725, 400);
            };

            //outline of map
            spawn.mapRect(-6000, -4800, 13000, 2000);
            spawn.mapRect(-6000, -2875, 1225, 2475);
            spawn.mapRect(4575, -2975, 2425, 4125);
            spawn.mapVertex(-4325, 237.5, "-1673.536 -838.217  1576.464 -838.217  1676.464 -738.217  1676.464 836.783  -1673.536 836.783");
            spawn.mapRect(4725, 1000, 2275, 3000);
            spawn.mapRect(3825, 2350, 1000, 1650);
            spawn.mapVertex(3885, 2360, "-133.333 -266.667  266.667 133.333  -133.333 133.333");
            spawn.mapVertex(-1056, 2500, "-4942.229 1499.175  -4942.229 -1500.825  4722.771 -1500.825  4947.771 -1350.825  4947.771 1499.175  4722.771 1499.175");
            spawn.mapVertex(4375, 1510, "-144.351 -510.724  355.649 -510.724  355.649 489.276  -369.351 489.276  -369.351 -360.724");
            spawn.mapVertex(-3975, -1400, "-475 73.958  -475 -26.042  -425 -76.042  425 -76.042  475 -26.042  475 73.958");
            spawn.mapVertex(-3975, -850, "-475 -73.958  475 -73.958  475 26.042  425 76.042  -425 76.042  -475 26.042");
            spawn.mapRect(-3650, -1400, 150, 525);
            spawn.mapVertex(-4750, -1100, "-60 -200  90 -50  90 50  -60 200");
            spawn.bodyRectCorner(-2922, -1200, 450, 175, 50);
            spawn.bodyRectCorner(-2228, -1200, 450, 175, 50);
            spawn.bodyRectCorner(-1757, -851, 400, 300, 50);
            spawn.mapVertex(-3300, -615, "-200 22.222  -100 -27.778  100 -27.778  200 22.222");
            spawn.mapVertex(-1325, -615, "-200 22.222  -100 -27.778  100 -27.778  200 22.222");
            spawn.mapVertex(861, -615, "-200 22.222  -100 -27.778  100 -27.778  200 22.222");
            spawn.mapVertex(1652, -615, "-200 22.222  -100 -27.778  100 -27.778  200 22.222");
            spawn.mapVertex(3440, -745, "-200 22.222  -100 -27.778  100 -27.778  200 22.222");
            spawn.mapVertex(-2650, 950, "2048.519 -202.963  2448.519 197.037  2048.519 197.037  -2251.481 197.037  -2251.481 -202.963");
            spawn.mapVertex(1350, 950, "-900 -212.121  -1300 187.879  -900 187.879  1300 187.879  900 -212.121");
            spawn.mapVertex(-2653, 743, "-133.333 -266.667  266.667 133.333  -133.333 133.333");
            spawn.bodyRectCorner(-75, 600, 450, 225, 63);


            //left C
            // spawn.bodyRectCorner(-1490, -475, 2000, 250, 100, [false, false, false, true]);
            spawn.bodyRectCorner(-1500, -475, 2000, 250, 100, [true, false, false, true]);
            spawn.bodyRectCorner(-1500, 475, 2000, 250, 100, [false, true, true, false]);
            spawn.mapRect(-2500, -500, 650, 1000);
            spawn.bodyRectCorner(-563, -50, 125, 300, 35, {
                topRight: false,
                bottomRight: true,
                bottomLeft: true,
                topLeft: false
            });
            spawn.bodyRectCorner(-950, 0, 500, 125, 35);
            spawn.bodyRectCorner(-1400, 300, 400, 300, 50, [true, false, false, true]);

            //right backwards C
            spawn.bodyRectCorner(1350, -475, 2000, 250, 100, [true, false, false, true]);
            spawn.bodyRectCorner(1350, 475, 2000, 250, 100, [false, true, true, false]);
            spawn.mapRect(2200, -500, 150, 750);
            spawn.bodyRectCorner(1650, 25, 400, 450, 80);
            spawn.bodyRectCorner(850, 0, 400, 450, 80);

            //far right L + ' square
            spawn.mapVertex(3092, 600, "600 -206.457  600 -6.457  350 243.543  -350 243.543  -600 -6.457  -600 -206.457");
            spawn.mapVertex(2751, -90, "241.228 -653.509  241.228 596.491  -258.772 596.491  -258.772 -403.509  -8.772 -653.509");
            spawn.mapVertex(3441, -328, "250 -415.562  250 334.438  150 434.438  -150 434.438  -250 334.438  -250 -415.562");
            spawn.mapVertex(3050, 250, "-69.231 -234.615  80.769 -84.615  80.769 165.385  -69.231 165.385");
            spawn.mapVertex(3200, -125, "60 -200  -90 -50  -90 50  60 200");
            spawn.mapVertex(2975, -450, "-60 -200  90 -50  90 50  -60 200");
            spawn.bodyRectCorner(3947, 700, 250, 250, 50);
            spawn.bodyRect(-3350, -750, 100, 100, 0.4);
            spawn.bodyRect(-3725, -1525, 125, 50, 0.4);
            spawn.bodyRect(-2875, -1425, 75, 125, 0.4);
            spawn.bodyRect(-2400, -1350, 75, 50, 0.3);
            spawn.bodyRect(-1900, -1100, 50, 100, 0.3);
            spawn.bodyRect(-1375, -775, 75, 125, 0.3);
            spawn.bodyRect(-700, -700, 50, 100, 0.3);
            spawn.bodyRect(500, -750, 100, 150, 0.3);
            spawn.bodyRect(2050, -700, 100, 100, 0.3);
            spawn.bodyRect(3400, -850, 125, 75, 0.3);
            spawn.bodyRect(2900, -800, 325, 25, 0.4);
            spawn.bodyRect(2200, 250, 150, 100, 0.6);
            spawn.bodyRect(-725, 275, 125, 75, 0.4);
            spawn.bodyRect(-4750, -725, 225, 125, 0.5);
            spawn.randomMobPositions = [
                [-1800, -1100],
                [-1150, -725],
                [600, -725],
                [1975, -750],
                [3425, -875],
                [500, 200],
                [1400, -75],
                [850, -275],
                [-1025, 225],
                [-1425, -200],
                [-125, 925],
                [-2275, -725],
                [4350, 650],
                [4275, 550],
                [3350, 275],
                [3675, 925],
                [3900, 300],
                [4275, 875],
                [-2950, -1450],
                [-2275, -1425],
                [-2125, -700],
                [825, -750],
                [1575, -900],
                [2900, -800],
                [-875, -850],
                [-125, -725],
                [225, -800],
                [-1700, 25],
                [-1200, -200],
                [2050, -75],
                [2050, 150],
                [4500, 700],
                [-1225, -925],
                [3700, -850],
                [-2875, -675],
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()
            if (Math.random() < 0.33) {
                spawn.randomLevelBoss(856, -995);
                spawn.secondaryBossChance(1618, -933);
            } else if (Math.random() < 0.5) {
                spawn.randomLevelBoss(3907, -935);
                spawn.secondaryBossChance(3242, -972);
            } else {
                spawn.randomLevelBoss(3944, 237);
                spawn.secondaryBossChance(-69, -63);
            }
            powerUps.spawnStartingPowerUps(3950, 525);
            powerUps.addResearchToLevel() //needs to run after mobs are spawned
            powerUps.chooseRandomPowerUp(-1081, -155);
            powerUps.chooseRandomPowerUp(1649, -235);
            powerUps.chooseRandomPowerUp(3198, 266);
            powerUps.chooseRandomPowerUp(4495, 907);
            spawn.mapVertex(4444.298, -1347.703, "-294.298 1497.703  -294.298 31.975  -292.631 -1702.297  286.351 -1702.297  280.702 1822.703  130.702 1822.703");
            //level properties from the level editor
            level.defaultZoom = 2000
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "rgb(195, 197, 200)";
            color.map = "#444647";
            color.block = "rgba(140,140,140,0.85)";
            simulation.fallHeight = 5500
            // const customFromCode = level.custom
            // const customTopLayerFromCode = level.customTopLayer
            // level.custom = () => {
            //     customFromCode();
            // };
            // level.customTopLayer = () => {
            //     customTopLayerFromCode();
            // };

            //level editor: {"name":"HVAC-copy","zoom":2000,"background":"rgb(195, 197, 200)","mapColor":"#444647","blockColor":"rgba(140,140,140,0.85)","author":"","elements":[{"type":"code","code":"level.announceMobTypes()\nlevel.announceText(-4000, -900, true)","id":1},{"type":"spawn","x":-4000,"y":-975,"bump":true,"id":2,"codeName":"spawn1"},{"type":"exit","x":4225,"y":2330,"bump":false,"id":3,"codeName":"exit1"},{"type":"code","code":"level.defaultZoom = 2000\nsimulation.zoomTransition(level.defaultZoom)\ndocument.body.style.backgroundColor = \"#c3c5c8\" //\"#d6d2d1\"//\"#d0d5d5\";\ncolor.map = \"#444647\"\n\nconst spinnerArray = []\nspinnerArray.push(level.spinner(-100, -775, 30, 600, 0.001, Math.PI / 2)) //spinner(x, y, width, height, density = 0.001, angle = 0, frictionAir = 0.001, angularVelocity = 0) {\n// spinnerArray.push(level.spinner(-100, 200, 50, 700))\n\nconst fizzlers = []\nfizzlers.push(level.fizzler({ x: 4025, y: 1966 }, { x: 4025, y: 2382 }))\n\nlet buttons = []\nbuttons.push(level.button(-140, 480, 126, true, false, \"hsl(330, 100%, 50%)\"))\nbuttons.push(level.button(4500, 2340, 126, true, false, \"hsl(330, 100%, 50%)\"))\nbuttons.push(level.button(4360, 986, 126, true, false, \"hsl(141, 100%, 38%)\"))\nbuttons[0].isUp = true\nbuttons[1].isUp = true\n\nconst shadowRegions = [\n    { x: -1900, y: -375, width: 1400, height: 775, fade: 0 },\n    { x: 350, y: -375, width: 2000, height: 775, fade: 0 },\n    { x: 2967, y: -744, width: 725, height: 1150, fade: 0 }\n]\nconst drawShadowRegion = (region) => {\n    const isInside = m.pos.x > region.x && m.pos.x < region.x + region.width && m.pos.y > region.y && m.pos.y < region.y + region.height\n    region.fade = Math.max(0, Math.min(30, region.fade + (isInside ? 1 : -1)))\n    const coverAlpha = 1 - region.fade / 35 //35 so it doesn't fade all the way out\n    if (coverAlpha > 0) {\n        ctx.save()\n        ctx.globalAlpha = coverAlpha\n        ctx.fillStyle = simulation.draw.mapColor()\n        ctx.fillRect(region.x, region.y, region.width, region.height)\n        ctx.restore()\n    }\n}\nconst clearButtonBlocks = function (button) {\n    for (const block of Matter.Query.region(body, button)) {\n        if (!block.isImmutable) {\n            if (m.holdingTarget === block) m.drop()\n            Matter.Composite.remove(engine.world, block);\n            const index = body.indexOf(block)\n            if (index !== -1) body.splice(index, 1);\n        }\n    }\n}\n\nconst wind = []\nconst startingDrawIndex = 2 //if adding new wind update wind[2].isFloat  and other hard index\nwind.push(level.wind(2250, 750, 275, 250, { x: 0, y: -0.005 }))//vertical not drawn //middle in right junction merge\n// wind.push(level.wind(-600, -525, 1050, 1525, { x: 0, y: -0.0007 }))//vertical central area\n//left\nwind.push(level.wind(-2675, 550, 275, 225, { x: 0.02, y: -0.007 })) //corner not drawn\nwind.push(level.wind(-2650, -500, 250, 1050, { x: 0, y: 0.007 })) //vertical\nwind.push(level.wind(-2650, 550, 2050, 225, { x: 0.007, y: 0 }, true)) //horizontal\n//right\nwind.push(level.wind(450, 500, 3000, 525, { x: -0.007, y: 0 }, true)) //horizontal\nwind.push(level.wind(2350, -500, 150, 1000, { x: 0, y: 0.007 }, true))//vertical\n//far right\n// wind.push(level.wind(4450, -1900, 300, 2925, { x: -0.001, y: 0.007 }, true))//vertical\n// wind.push(level.wind(4450, 825, 145, 175, { x: -0.01, y: 0 }))//horizontal\nwind.push(level.wind(3881, 1150, 125, 1200, { x: 0, y: 0.007 }, true))//vertical\n\nconst windDir = [\n    { x: -2575, y: -70, direction: Math.PI / 2 },\n    { x: -1540, y: 670, direction: 0 },\n    { x: 1200, y: 670, direction: Math.PI },\n    { x: 2960, y: 920, direction: Math.PI },\n    { x: 2420, y: 40, direction: Math.PI / 2 },\n    // { x: 4660, y: 630, direction: Math.PI / 2 },\n    // { x: 4660, y: -1660, direction: Math.PI / 2 },\n    { x: 3950, y: 1590, direction: Math.PI / 2 }\n]\nfunction drawWindDirArrows() {\n    ctx.save();\n    ctx.beginPath();\n    for (let i = 0; i < windDir.length; i++) {\n        ctx.save();\n        ctx.translate(windDir[i].x, windDir[i].y);\n        ctx.rotate(windDir[i].direction);\n        for (let j = 0; j < 2; j++) {\n            const x = -80 + 80 * j;\n            ctx.moveTo(x - 24, -40);\n            ctx.lineTo(x + 24, 0);\n            ctx.lineTo(x - 24, 40);\n        }\n        ctx.restore();\n    }\n    ctx.strokeStyle = \"rgb(164, 179, 201)\";\n    ctx.lineWidth = 12;\n    ctx.lineCap = \"round\";\n    ctx.lineJoin = \"round\";\n    ctx.stroke();\n    ctx.restore();\n}\nlevel.custom = () => {\n    //one button going up makes the other go down, and flips wind directions\n    if (buttons[0].isUp || buttons[1].isUp) {\n        for (let i = 0; i < 2; i++) {\n            buttons[i].query()\n            if (buttons[i].waitForRelease) {\n                if (buttons[i].isUp) buttons[i].waitForRelease = false\n                //Keep intake active until this button clears and is pressed again.\n                buttons[i].isUp = true\n            }\n        }\n        if (!buttons[0].isUp || !buttons[1].isUp) {\n            clearButtonBlocks(buttons[2])\n            buttons[0].isUp = false\n            buttons[1].isUp = false\n            buttons[2].isUp = true //flip the other button up\n            level.inGameText(-70, 525, 'exhaust', 180)\n            for (let i = 0; i < wind.length; i++) {\n                wind[i].velocity.x *= -1\n                wind[i].velocity.y *= -1\n            }\n            for (let i = 0; i < windDir.length; i++) windDir[i].direction += Math.PI;\n            // wind[2].isFloat = true //vertical wind needs to flip float for good player movement\n            wind[3].velocity.y = -0.002\n        }\n    } else if (buttons[2].isUp) {\n        buttons[2].query()\n        if (!buttons[2].isUp) {\n            clearButtonBlocks(buttons[0])\n            clearButtonBlocks(buttons[1])\n            buttons[0].waitForRelease = true\n            buttons[1].waitForRelease = true\n            buttons[0].isUp = true //flip the other buttons up\n            buttons[1].isUp = true //flip the other buttons up\n            level.inGameText(4390, -1880, 'intake', 180)\n            for (let i = 0; i < wind.length; i++) {\n                wind[i].velocity.x *= -1\n                wind[i].velocity.y *= -1\n            }\n            for (let i = 0; i < windDir.length; i++) windDir[i].direction += Math.PI;\n            // wind[2].isFloat = false //vertical wind needs to flip float for good player movement\n            wind[3].velocity.y = -0.002\n        }\n    }\n    for (let i = 0; i < buttons.length; i++) {\n        buttons[i].draw()\n    }\n    drawWindDirArrows();\n    //supports\n    ctx.fillStyle = \"#bdbfc3\" //\"#c3c5c8\"\n    ctx.fillRect(-2400, -1175, 350, 625);\n    ctx.fillRect(-3100, -1150, 350, 575);\n    //exit room\n    level.exit.drawAndCheck();\n    level.enter.draw();\n};\nlevel.customTopLayer = () => {\n    for (let i = 0; i < fizzlers.length; i++) fizzlers[i].query();\n    if (!m.isTimeDilated) {\n        for (let i = 0; i < wind.length; i++) wind[i].do()\n    }\n    for (let i = startingDrawIndex; i < wind.length; i++) wind[i].draw()\n\n\n    ctx.fillStyle = \"#233\"\n    ctx.beginPath(); //central dot on spinners\n    ctx.arc(spinnerArray[0].pointA.x, spinnerArray[0].pointA.y, 9, 0, 2 * Math.PI);\n    for (let i = 0, len = spinnerArray.length; i < len; i++) {\n        ctx.moveTo(spinnerArray[i].pointA.x, spinnerArray[i].pointA.y)\n        ctx.arc(spinnerArray[i].pointA.x, spinnerArray[i].pointA.y, 9, 0, 2 * Math.PI);\n    }\n    ctx.fill();\n    //shadows\n    ctx.fillStyle = \"rgba(0,0,0,0.13)\"\n    ctx.fillRect(-4450, -1350, 825, 475);\n    ctx.fillRect(-1900, -725, 300, 150);\n    ctx.fillStyle = \"rgba(0,0,0,0.07)\"\n    ctx.fillRect(-4400, -800, 850, 225);\n    // ctx.fillRect(3872, 825, 150, 200);\n    //hidden passages\n    for (let i = 0; i < shadowRegions.length; i++) drawShadowRegion(shadowRegions[i])\n\n    //exit room glow\n    ctx.fillStyle = \"rgba(0,255,255,0.05)\"\n    ctx.fillRect(4005, 1975, 725, 400);\n\n};\n\n//outline of map","id":4},{"type":"map","x":-6000,"y":-4800,"width":13000,"height":2000,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"id":5,"codeName":"map1"},{"type":"map","x":-6000,"y":-2875,"width":1225,"height":2475,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"id":6,"codeName":"map2"},{"type":"map","x":4575,"y":-2975,"width":2425,"height":4125,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"id":7,"codeName":"map3"},{"type":"map","x":-4325,"y":237.5,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"vertices":[[-1673.536,-838.217],[1576.464,-838.217],[1676.464,-738.217],[1676.464,836.783],[-1673.536,836.783]],"id":8,"codeName":"map4"},{"type":"map","x":4725,"y":1000,"width":2275,"height":3000,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"id":9,"codeName":"map5"},{"type":"map","x":3825,"y":2350,"width":1000,"height":1650,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"id":10,"codeName":"map6"},{"type":"map","x":3885,"y":2360,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"vertices":[[-133.333,-266.667],[266.667,133.333],[-133.333,133.333]],"id":11,"codeName":"map7"},{"type":"map","x":-1056,"y":2500,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"vertices":[[-4942.229,1499.175],[-4942.229,-1500.825],[4722.771,-1500.825],[4947.771,-1350.825],[4947.771,1499.175],[4722.771,1499.175]],"id":12,"codeName":"map8"},{"type":"map","x":4375,"y":1510,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"vertices":[[-144.351,-510.724],[355.649,-510.724],[355.649,489.276],[-369.351,489.276],[-369.351,-360.724]],"id":13,"codeName":"map9"},{"type":"map","x":-3975,"y":-1400,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"vertices":[[-475,73.958],[-475,-26.042],[-425,-76.042],[425,-76.042],[475,-26.042],[475,73.958]],"id":14,"codeName":"map10"},{"type":"map","x":-3975,"y":-850,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"vertices":[[-475,-73.958],[475,-73.958],[475,26.042],[425,76.042],[-425,76.042],[-475,26.042]],"id":15,"codeName":"map11"},{"type":"map","x":-3650,"y":-1400,"width":150,"height":525,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"id":16,"codeName":"map12"},{"type":"map","x":-4750,"y":-1100,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"vertices":[[-60,-200],[90,-50],[90,50],[-60,200]],"id":17,"codeName":"map13"},{"type":"code","code":"spawn.bodyRectCorner(-2922, -1200, 450, 175, 50);\nspawn.bodyRectCorner(-2228, -1200, 450, 175, 50);\nspawn.bodyRectCorner(-1757, -851, 400, 300, 50);","id":18},{"type":"map","x":-3300,"y":-615,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"vertices":[[-200,22.222],[-100,-27.778],[100,-27.778],[200,22.222]],"id":19,"codeName":"map14"},{"type":"map","x":-1325,"y":-615,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"vertices":[[-200,22.222],[-100,-27.778],[100,-27.778],[200,22.222]],"id":20,"codeName":"map15"},{"type":"map","x":861,"y":-615,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"vertices":[[-200,22.222],[-100,-27.778],[100,-27.778],[200,22.222]],"id":21,"codeName":"map16"},{"type":"map","x":1652,"y":-615,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"vertices":[[-200,22.222],[-100,-27.778],[100,-27.778],[200,22.222]],"id":22,"codeName":"map17"},{"type":"map","x":3440,"y":-745,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"vertices":[[-200,22.222],[-100,-27.778],[100,-27.778],[200,22.222]],"id":23,"codeName":"map18"},{"type":"map","x":-2650,"y":950,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"vertices":[[2048.519,-202.963],[2448.519,197.037],[2048.519,197.037],[-2251.481,197.037],[-2251.481,-202.963]],"id":24,"codeName":"map19"},{"type":"map","x":1350,"y":950,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"vertices":[[-900,-212.121],[-1300,187.879],[-900,187.879],[1300,187.879],[900,-212.121]],"id":25,"codeName":"map20"},{"type":"map","x":-2653,"y":743,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"vertices":[[-133.333,-266.667],[266.667,133.333],[-133.333,133.333]],"id":26,"codeName":"map21"},{"type":"code","code":"spawn.bodyRectCorner(-75, 600, 450, 225, 63);\n\n\n//left C\n// spawn.bodyRectCorner(-1490, -475, 2000, 250, 100, [false, false, false, true]);\nspawn.bodyRectCorner(-1500, -475, 2000, 250, 100, [true, false, false, true]);\nspawn.bodyRectCorner(-1500, 475, 2000, 250, 100, [false, true, true, false]);","id":27},{"type":"map","x":-2500,"y":-500,"width":650,"height":1000,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"id":28,"codeName":"map22"},{"type":"code","code":"spawn.bodyRectCorner(-563, -50, 125, 300, 35, {\n    topRight: false,\n    bottomRight: true,\n    bottomLeft: true,\n    topLeft: false\n});\nspawn.bodyRectCorner(-950, 0, 500, 125, 35);\nspawn.bodyRectCorner(-1400, 300, 400, 300, 50, [true, false, false, true]);\n\n//right backwards C\nspawn.bodyRectCorner(1350, -475, 2000, 250, 100, [true, false, false, true]);\nspawn.bodyRectCorner(1350, 475, 2000, 250, 100, [false, true, true, false]);","id":29},{"type":"map","x":2200,"y":-500,"width":150,"height":750,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"id":30,"codeName":"map23"},{"type":"code","code":"spawn.bodyRectCorner(1650, 25, 400, 450, 80);\nspawn.bodyRectCorner(850, 0, 400, 450, 80);\n\n//far right L + ' square","id":31},{"type":"map","x":3092,"y":600,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"vertices":[[600,-206.457],[600,-6.457],[350,243.543],[-350,243.543],[-600,-6.457],[-600,-206.457]],"id":32,"codeName":"map24"},{"type":"map","x":2751,"y":-90,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"vertices":[[241.228,-653.509],[241.228,596.491],[-258.772,596.491],[-258.772,-403.509],[-8.772,-653.509]],"id":33,"codeName":"map25"},{"type":"map","x":3441,"y":-328,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"vertices":[[250,-415.562],[250,334.438],[150,434.438],[-150,434.438],[-250,334.438],[-250,-415.562]],"id":34,"codeName":"map26"},{"type":"map","x":3050,"y":250,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"vertices":[[-69.231,-234.615],[80.769,-84.615],[80.769,165.385],[-69.231,165.385]],"id":35,"codeName":"map27"},{"type":"map","x":3200,"y":-125,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"vertices":[[60,-200],[-90,-50],[-90,50],[60,200]],"id":36,"codeName":"map28"},{"type":"map","x":2975,"y":-450,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"vertices":[[-60,-200],[90,-50],[90,50],[-60,200]],"id":37,"codeName":"map29"},{"type":"code","code":"spawn.bodyRectCorner(3947, 700, 250, 250, 50);","id":39},{"type":"block","x":-3350,"y":-750,"width":100,"height":100,"density":0.001,"friction":0.05,"frictionStatic":0.5,"frictionAir":0.001,"restitution":0,"velocityX":0,"velocityY":0,"hasForce":false,"force":0.5,"forceAngle":0,"forceMode":"steady","forcePeriod":120,"holdable":true,"noSpin":false,"immutable":false,"collides":"player map body bullet mob mobBullet","chance":0.4,"id":41,"codeName":"block1"},{"type":"block","x":-3725,"y":-1525,"width":125,"height":50,"density":0.001,"friction":0.05,"frictionStatic":0.5,"frictionAir":0.001,"restitution":0,"velocityX":0,"velocityY":0,"hasForce":false,"force":0.5,"forceAngle":0,"forceMode":"steady","forcePeriod":120,"holdable":true,"noSpin":false,"immutable":false,"collides":"player map body bullet mob mobBullet","chance":0.4,"id":42,"codeName":"block2"},{"type":"block","x":-2875,"y":-1425,"width":75,"height":125,"density":0.001,"friction":0.05,"frictionStatic":0.5,"frictionAir":0.001,"restitution":0,"velocityX":0,"velocityY":0,"hasForce":false,"force":0.5,"forceAngle":0,"forceMode":"steady","forcePeriod":120,"holdable":true,"noSpin":false,"immutable":false,"collides":"player map body bullet mob mobBullet","chance":0.4,"id":43,"codeName":"block3"},{"type":"block","x":-2400,"y":-1350,"width":75,"height":50,"density":0.001,"friction":0.05,"frictionStatic":0.5,"frictionAir":0.001,"restitution":0,"velocityX":0,"velocityY":0,"hasForce":false,"force":0.5,"forceAngle":0,"forceMode":"steady","forcePeriod":120,"holdable":true,"noSpin":false,"immutable":false,"collides":"player map body bullet mob mobBullet","chance":0.3,"id":44,"codeName":"block4"},{"type":"block","x":-1900,"y":-1100,"width":50,"height":100,"density":0.001,"friction":0.05,"frictionStatic":0.5,"frictionAir":0.001,"restitution":0,"velocityX":0,"velocityY":0,"hasForce":false,"force":0.5,"forceAngle":0,"forceMode":"steady","forcePeriod":120,"holdable":true,"noSpin":false,"immutable":false,"collides":"player map body bullet mob mobBullet","chance":0.3,"id":45,"codeName":"block5"},{"type":"block","x":-1375,"y":-775,"width":75,"height":125,"density":0.001,"friction":0.05,"frictionStatic":0.5,"frictionAir":0.001,"restitution":0,"velocityX":0,"velocityY":0,"hasForce":false,"force":0.5,"forceAngle":0,"forceMode":"steady","forcePeriod":120,"holdable":true,"noSpin":false,"immutable":false,"collides":"player map body bullet mob mobBullet","chance":0.3,"id":46,"codeName":"block6"},{"type":"block","x":-700,"y":-700,"width":50,"height":100,"density":0.001,"friction":0.05,"frictionStatic":0.5,"frictionAir":0.001,"restitution":0,"velocityX":0,"velocityY":0,"hasForce":false,"force":0.5,"forceAngle":0,"forceMode":"steady","forcePeriod":120,"holdable":true,"noSpin":false,"immutable":false,"collides":"player map body bullet mob mobBullet","chance":0.3,"id":47,"codeName":"block7"},{"type":"block","x":500,"y":-750,"width":100,"height":150,"density":0.001,"friction":0.05,"frictionStatic":0.5,"frictionAir":0.001,"restitution":0,"velocityX":0,"velocityY":0,"hasForce":false,"force":0.5,"forceAngle":0,"forceMode":"steady","forcePeriod":120,"holdable":true,"noSpin":false,"immutable":false,"collides":"player map body bullet mob mobBullet","chance":0.3,"id":48,"codeName":"block8"},{"type":"block","x":2050,"y":-700,"width":100,"height":100,"density":0.001,"friction":0.05,"frictionStatic":0.5,"frictionAir":0.001,"restitution":0,"velocityX":0,"velocityY":0,"hasForce":false,"force":0.5,"forceAngle":0,"forceMode":"steady","forcePeriod":120,"holdable":true,"noSpin":false,"immutable":false,"collides":"player map body bullet mob mobBullet","chance":0.3,"id":49,"codeName":"block9"},{"type":"block","x":3400,"y":-850,"width":125,"height":75,"density":0.001,"friction":0.05,"frictionStatic":0.5,"frictionAir":0.001,"restitution":0,"velocityX":0,"velocityY":0,"hasForce":false,"force":0.5,"forceAngle":0,"forceMode":"steady","forcePeriod":120,"holdable":true,"noSpin":false,"immutable":false,"collides":"player map body bullet mob mobBullet","chance":0.3,"id":50,"codeName":"block10"},{"type":"block","x":2900,"y":-800,"width":325,"height":25,"density":0.001,"friction":0.05,"frictionStatic":0.5,"frictionAir":0.001,"restitution":0,"velocityX":0,"velocityY":0,"hasForce":false,"force":0.5,"forceAngle":0,"forceMode":"steady","forcePeriod":120,"holdable":true,"noSpin":false,"immutable":false,"collides":"player map body bullet mob mobBullet","chance":0.4,"id":51,"codeName":"block11"},{"type":"block","x":2200,"y":250,"width":150,"height":100,"density":0.001,"friction":0.05,"frictionStatic":0.5,"frictionAir":0.001,"restitution":0,"velocityX":0,"velocityY":0,"hasForce":false,"force":0.5,"forceAngle":0,"forceMode":"steady","forcePeriod":120,"holdable":true,"noSpin":false,"immutable":false,"collides":"player map body bullet mob mobBullet","chance":0.6,"id":52,"codeName":"block12"},{"type":"block","x":-725,"y":275,"width":125,"height":75,"density":0.001,"friction":0.05,"frictionStatic":0.5,"frictionAir":0.001,"restitution":0,"velocityX":0,"velocityY":0,"hasForce":false,"force":0.5,"forceAngle":0,"forceMode":"steady","forcePeriod":120,"holdable":true,"noSpin":false,"immutable":false,"collides":"player map body bullet mob mobBullet","chance":0.4,"id":53,"codeName":"block13"},{"type":"block","x":-4750,"y":-725,"width":225,"height":125,"density":0.001,"friction":0.05,"frictionStatic":0.5,"frictionAir":0.001,"restitution":0,"velocityX":0,"velocityY":0,"hasForce":false,"force":0.5,"forceAngle":0,"forceMode":"steady","forcePeriod":120,"holdable":true,"noSpin":false,"immutable":false,"collides":"player map body bullet mob mobBullet","chance":0.5,"id":54,"codeName":"block14"},{"type":"mobSpot","x":-1800,"y":-1100,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":55},{"type":"mobSpot","x":-1150,"y":-725,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":56},{"type":"mobSpot","x":600,"y":-725,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":57},{"type":"mobSpot","x":1975,"y":-750,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":58},{"type":"mobSpot","x":3425,"y":-875,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":59},{"type":"mobSpot","x":500,"y":200,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":61},{"type":"mobSpot","x":1400,"y":-75,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":62},{"type":"mobSpot","x":850,"y":-275,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":63},{"type":"mobSpot","x":-1025,"y":225,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":64},{"type":"mobSpot","x":-1425,"y":-200,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":65},{"type":"mobSpot","x":-125,"y":925,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":66},{"type":"mobSpot","x":-2275,"y":-725,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":67},{"type":"mobSpot","x":4350,"y":650,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":68},{"type":"mobSpot","x":4275,"y":550,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":69},{"type":"mobSpot","x":3350,"y":275,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":70},{"type":"mobSpot","x":3675,"y":925,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":71},{"type":"mobSpot","x":3900,"y":300,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":72},{"type":"mobSpot","x":4275,"y":875,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":73},{"type":"mobSpot","x":-2950,"y":-1450,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":74},{"type":"mobSpot","x":-2275,"y":-1425,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":75},{"type":"mobSpot","x":-2125,"y":-700,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":76},{"type":"mobSpot","x":825,"y":-750,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":77},{"type":"mobSpot","x":1575,"y":-900,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":78},{"type":"mobSpot","x":2900,"y":-800,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":79},{"type":"mobSpot","x":-875,"y":-850,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":80},{"type":"mobSpot","x":-125,"y":-725,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":81},{"type":"mobSpot","x":225,"y":-800,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":82},{"type":"mobSpot","x":-1700,"y":25,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":85},{"type":"mobSpot","x":-1200,"y":-200,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":86},{"type":"mobSpot","x":2050,"y":-75,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":87},{"type":"mobSpot","x":2050,"y":150,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":88},{"type":"mobSpot","x":4500,"y":700,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":89},{"type":"mobSpot","x":-1225,"y":-925,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":90},{"type":"mobSpot","x":3700,"y":-850,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":91},{"type":"mobSpot","x":-2875,"y":-675,"small":false,"link":null,"orLink":null,"runs":"while on","delay":0,"id":92},{"type":"code","code":"if (Math.random() < 0.33) {\n    spawn.randomLevelBoss(856, -995);\n    spawn.secondaryBossChance(1618, -933);\n} else if (Math.random() < 0.5) {\n    spawn.randomLevelBoss(3907, -935);\n    spawn.secondaryBossChance(3242, -972);\n} else {\n    spawn.randomLevelBoss(3944, 237);\n    spawn.secondaryBossChance(-69, -63);\n}","id":93},{"type":"startingPowerUps","x":3950,"y":525,"id":94,"codeName":"startingPowerUps1"},{"type":"code","code":"powerUps.addResearchToLevel() //needs to run after mobs are spawned","id":95},{"type":"randomPowerUp","x":-1081,"y":-155,"id":96,"codeName":"randomPowerUp1"},{"type":"randomPowerUp","x":1649,"y":-235,"id":97,"codeName":"randomPowerUp2"},{"type":"randomPowerUp","x":3198,"y":266,"id":98,"codeName":"randomPowerUp3"},{"type":"randomPowerUp","x":4495,"y":907,"id":100,"codeName":"randomPowerUp5"},{"type":"map","x":4444.298,"y":-1347.703,"friction":0.1,"restitution":0,"collides":"player map body bullet powerUp mob mobBullet","link":null,"orLink":null,"on":"appears","delay":0,"id":101,"codeName":"map32","vertices":[[-294.298,1497.703],[-294.298,31.975],[-292.631,-1702.297],[286.351,-1702.297],[280.702,1822.703],[130.702,1822.703]]}],"format":1,"gravity":1,"fall":"spawn","lineOfSight":false,"constraintTextX":0,"constraintTextY":75,"mobVeto":[],"levelCode":"","typedCode":[],"log":"","nextId":102,"codeNameCounts":{"spawn":1,"exit":1,"map":32,"block":14,"startingPowerUps":1,"randomPowerUp":5}}
        },
        // HVAC() {
        //     level.announceMobTypes()
        //     level.announceText(-4000, -900, true)
        //     level.setPosToSpawn(-4000, -975);
        //     // level.setPosToSpawn(3944, 501); //for testing and building far right spawn

        //     spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20);
        //     level.exit.x = 4225
        //     level.exit.y = 2330
        //     level.defaultZoom = 2000
        //     simulation.zoomTransition(level.defaultZoom)
        //     document.body.style.backgroundColor = "#c3c5c8" //"#d6d2d1"//"#d0d5d5";
        //     color.map = "#444647"

        //     const spinnerArray = []
        //     spinnerArray.push(level.spinner(-100, -775, 30, 600, 0.001, Math.PI / 2)) //spinner(x, y, width, height, density = 0.001, angle = 0, frictionAir = 0.001, angularVelocity = 0) {
        //     // spinnerArray.push(level.spinner(-100, 200, 50, 700))

        //     const fizzlers = []
        //     fizzlers.push(level.fizzler({ x: 4025, y: 1966 }, { x: 4025, y: 2382 }))

        //     let buttons = []
        //     buttons.push(level.button(-140, 480, 126, true, false, "hsl(330, 100%, 50%)"))
        //     buttons.push(level.button(4500, 2340, 126, true, false, "hsl(330, 100%, 50%)"))
        //     buttons.push(level.button(4370, 986, 126, true, false, "hsl(141, 100%, 38%)"))
        //     buttons[0].isUp = true
        //     buttons[1].isUp = true

        //     const shadowRegions = [
        //         { x: -1900, y: -375, width: 1400, height: 775, fade: 0 },
        //         { x: 350, y: -375, width: 2000, height: 775, fade: 0 },
        //         { x: 2967, y: -744, width: 725, height: 1150, fade: 0 }
        //     ]
        //     const drawShadowRegion = (region) => {
        //         const isInside = m.pos.x > region.x && m.pos.x < region.x + region.width && m.pos.y > region.y && m.pos.y < region.y + region.height
        //         region.fade = Math.max(0, Math.min(30, region.fade + (isInside ? 1 : -1)))
        //         const coverAlpha = 1 - region.fade / 35 //35 so it doesn't fade all the way out
        //         if (coverAlpha > 0) {
        //             ctx.save()
        //             ctx.globalAlpha = coverAlpha
        //             ctx.fillStyle = simulation.draw.mapColor()
        //             ctx.fillRect(region.x, region.y, region.width, region.height)
        //             ctx.restore()
        //         }
        //     }
        //     const clearButtonBlocks = function (button) {
        //         for (const block of Matter.Query.region(body, button)) {
        //             if (!block.isImmutable) {
        //                 if (m.holdingTarget === block) m.drop()
        //                 Matter.Composite.remove(engine.world, block);
        //                 const index = body.indexOf(block)
        //                 if (index !== -1) body.splice(index, 1);
        //             }
        //         }
        //     }

        //     const wind = []
        //     const startingDrawIndex = 2 //if adding new wind update wind[2].isFloat  and other hard index
        //     wind.push(level.wind(2250, 750, 275, 250, { x: 0, y: -0.005 }))//vertical not drawn //middle in right junction merge
        //     // wind.push(level.wind(-600, -525, 1050, 1525, { x: 0, y: -0.0007 }))//vertical central area
        //     //left
        //     wind.push(level.wind(-2675, 550, 275, 225, { x: 0.02, y: -0.007 })) //corner not drawn
        //     wind.push(level.wind(-2650, -500, 250, 1050, { x: 0, y: 0.007 })) //vertical
        //     wind.push(level.wind(-2650, 550, 2050, 225, { x: 0.007, y: 0 }, true)) //horizontal
        //     //right
        //     wind.push(level.wind(450, 500, 3000, 525, { x: -0.007, y: 0 }, true)) //horizontal
        //     wind.push(level.wind(2350, -500, 150, 1000, { x: 0, y: 0.007 }, true))//vertical
        //     //far right
        //     // wind.push(level.wind(4450, -1900, 300, 2925, { x: -0.001, y: 0.007 }, true))//vertical
        //     // wind.push(level.wind(4450, 825, 145, 175, { x: -0.01, y: 0 }))//horizontal
        //     wind.push(level.wind(3881, 1150, 125, 1200, { x: 0, y: 0.007 }, true))//vertical

        //     const windDir = [
        //         { x: -2575, y: -70, direction: Math.PI / 2 },
        //         { x: -1540, y: 670, direction: 0 },
        //         { x: 1200, y: 670, direction: Math.PI },
        //         { x: 2960, y: 920, direction: Math.PI },
        //         { x: 2420, y: 40, direction: Math.PI / 2 },
        //         // { x: 4660, y: 630, direction: Math.PI / 2 },
        //         // { x: 4660, y: -1660, direction: Math.PI / 2 },
        //         { x: 3950, y: 1590, direction: Math.PI / 2 }
        //     ]
        //     function drawWindDirArrows() {
        //         ctx.save();
        //         ctx.beginPath();
        //         for (let i = 0; i < windDir.length; i++) {
        //             ctx.save();
        //             ctx.translate(windDir[i].x, windDir[i].y);
        //             ctx.rotate(windDir[i].direction);
        //             for (let j = 0; j < 2; j++) {
        //                 const x = -80 + 80 * j;
        //                 ctx.moveTo(x - 24, -40);
        //                 ctx.lineTo(x + 24, 0);
        //                 ctx.lineTo(x - 24, 40);
        //             }
        //             ctx.restore();
        //         }
        //         ctx.strokeStyle = "rgb(164, 179, 201)";
        //         ctx.lineWidth = 12;
        //         ctx.lineCap = "round";
        //         ctx.lineJoin = "round";
        //         ctx.stroke();
        //         ctx.restore();
        //     }
        //     level.custom = () => {
        //         //one button going up makes the other go down, and flips wind directions
        //         if (buttons[0].isUp || buttons[1].isUp) {
        //             for (let i = 0; i < 2; i++) {
        //                 buttons[i].query()
        //                 if (buttons[i].waitForRelease) {
        //                     if (buttons[i].isUp) buttons[i].waitForRelease = false
        //                     //Keep intake active until this button clears and is pressed again.
        //                     buttons[i].isUp = true
        //                 }
        //             }
        //             if (!buttons[0].isUp || !buttons[1].isUp) {
        //                 clearButtonBlocks(buttons[2])
        //                 buttons[0].isUp = false
        //                 buttons[1].isUp = false
        //                 buttons[2].isUp = true //flip the other button up
        //                 level.inGameText(-70, 525, 'exhaust', 180)
        //                 for (let i = 0; i < wind.length; i++) {
        //                     wind[i].velocity.x *= -1
        //                     wind[i].velocity.y *= -1
        //                 }
        //                 for (let i = 0; i < windDir.length; i++) windDir[i].direction += Math.PI;
        //                 // wind[2].isFloat = true //vertical wind needs to flip float for good player movement
        //                 wind[3].velocity.y = -0.002
        //             }
        //         } else if (buttons[2].isUp) {
        //             buttons[2].query()
        //             if (!buttons[2].isUp) {
        //                 clearButtonBlocks(buttons[0])
        //                 clearButtonBlocks(buttons[1])
        //                 buttons[0].waitForRelease = true
        //                 buttons[1].waitForRelease = true
        //                 buttons[0].isUp = true //flip the other buttons up
        //                 buttons[1].isUp = true //flip the other buttons up
        //                 level.inGameText(4390, -1880, 'intake', 180)
        //                 for (let i = 0; i < wind.length; i++) {
        //                     wind[i].velocity.x *= -1
        //                     wind[i].velocity.y *= -1
        //                 }
        //                 for (let i = 0; i < windDir.length; i++) windDir[i].direction += Math.PI;
        //                 // wind[2].isFloat = false //vertical wind needs to flip float for good player movement
        //                 wind[3].velocity.y = -0.002
        //             }
        //         }
        //         for (let i = 0; i < buttons.length; i++) {
        //             buttons[i].draw()
        //         }
        //         drawWindDirArrows();
        //         //supports
        //         ctx.fillStyle = "#bdbfc3" //"#c3c5c8"
        //         ctx.fillRect(-2400, -1175, 350, 625);
        //         ctx.fillRect(-3100, -1150, 350, 575);
        //         //exit room
        //         level.exit.drawAndCheck();
        //         level.enter.draw();
        //     };
        //     level.customTopLayer = () => {
        //         for (let i = 0; i < fizzlers.length; i++) fizzlers[i].query();
        //         if (!m.isTimeDilated) {
        //             for (let i = 0; i < wind.length; i++) wind[i].do()
        //         }
        //         for (let i = startingDrawIndex; i < wind.length; i++) wind[i].draw()


        //         ctx.fillStyle = "#233"
        //         ctx.beginPath(); //central dot on spinners
        //         ctx.arc(spinnerArray[0].pointA.x, spinnerArray[0].pointA.y, 9, 0, 2 * Math.PI);
        //         for (let i = 0, len = spinnerArray.length; i < len; i++) {
        //             ctx.moveTo(spinnerArray[i].pointA.x, spinnerArray[i].pointA.y)
        //             ctx.arc(spinnerArray[i].pointA.x, spinnerArray[i].pointA.y, 9, 0, 2 * Math.PI);
        //         }
        //         ctx.fill();
        //         //shadows
        //         ctx.fillStyle = "rgba(0,0,0,0.13)"
        //         ctx.fillRect(-4450, -1350, 825, 475);
        //         ctx.fillRect(-1900, -725, 300, 150);
        //         ctx.fillStyle = "rgba(0,0,0,0.07)"
        //         ctx.fillRect(-4400, -800, 850, 225);
        //         // ctx.fillRect(3872, 825, 150, 200);
        //         //hidden passages
        //         for (let i = 0; i < shadowRegions.length; i++) drawShadowRegion(shadowRegions[i])

        //         //exit room glow
        //         ctx.fillStyle = "rgba(0,255,255,0.05)"
        //         ctx.fillRect(4005, 1975, 725, 400);

        //     };

        //     //outline of map
        //     spawn.mapRect(-6000, -4800, 13000, 2000); //map ceiling
        //     spawn.mapRect(-6000, -2875, 1225, 2475);//left wall
        //     spawn.mapRect(4725, -2975, 2275, 4125);//right map wall
        //     spawn.mapVertex(-4325, 237.5, "-1675 -787.5  1575 -787.5  1675 -687.5  1675 887.5  -1675 887.5");//left upper floor
        //     // spawn.mapRect(-6000, 1000, 13000, 3000); //floor

        //     //floor and exit room
        //     spawn.mapRect(4725, 1000, 2275, 3000);
        //     spawn.mapRect(3825, 2350, 1000, 1650);
        //     spawn.mapVertex(3885, 2360, "-200 -200  200 200  -200 200");  //triangle
        //     spawn.mapVertex(-1056, 2500, "-9665 2800  -9665 -200   0 -200    225 -50   225 2800  0 2800");//floor and tiny left ramp into exit
        //     spawn.mapVertex(4375, 1510, "0 0   500 0    500 1000   -225 1000   -225 150");

        //     //entrance
        //     spawn.mapVertex(-3975, -1400, "-475 75  -475 -25  -425 -75  425 -75  475 -25  475 75");         //top, rounded upper corners
        //     spawn.mapVertex(-3975, -850, "-475 -75  475 -75  475 25  425 75  -425 75  -475 25"); //bottom, rounded lower corners
        //     spawn.mapRect(-3650, -1400, 150, 525); //right wall
        //     spawn.mapVertex(-4750, -1100, "0 -200    150 -50   150 50  0 200");//ledge

        //     // spawn.bodyRectCorner(-2573, -1200, 1150, 175, 50);
        //     spawn.bodyRectCorner(-2922, -1200, 450, 175, 50);
        //     spawn.bodyRectCorner(-2228, -1200, 450, 175, 50);
        //     spawn.bodyRectCorner(-1757, -851, 400, 300, 50);

        //     spawn.mapVertex(-3300, -615, "-200 0   -100 -50   100 -50   200 0");//bump
        //     spawn.mapVertex(-1325, -615, "-200 0   -100 -50   100 -50   200 0");//bump
        //     spawn.mapVertex(861, -615, "-200 0   -100 -50   100 -50   200 0");//bump
        //     spawn.mapVertex(1652, -615, "-200 0   -100 -50   100 -50   200 0");//bump
        //     spawn.mapVertex(3440, -745, "-200 0   -100 -50   100 -50   200 0");//bump

        //     //central
        //     spawn.mapVertex(-2650, 950, "-200 -200  200 200  -200 200  -4500 200  -4500 -200");  //left
        //     spawn.mapVertex(1350, 950, "200 -200  -200 200  200 200  2400 200  2000 -200");  //right
        //     spawn.mapVertex(-2653, 743, "-200 -200  200 200  -200 200");  //triangle

        //     spawn.bodyRectCorner(-75, 600, 450, 225, 63);


        //     //left C
        //     // spawn.bodyRectCorner(-1490, -475, 2000, 250, 100, [false, false, false, true]);
        //     spawn.bodyRectCorner(-1500, -475, 2000, 250, 100, [true, false, false, true]);
        //     spawn.bodyRectCorner(-1500, 475, 2000, 250, 100, [false, true, true, false]);
        //     spawn.mapRect(-2500, -500, 650, 1000);

        //     spawn.bodyRectCorner(-563, -50, 125, 300, 35, {
        //         topRight: false,
        //         bottomRight: true,
        //         bottomLeft: true,
        //         topLeft: false
        //     });
        //     spawn.bodyRectCorner(-950, 0, 500, 125, 35);
        //     spawn.bodyRectCorner(-1400, 300, 400, 300, 50, [true, false, false, true]);

        //     //right backwards C
        //     spawn.bodyRectCorner(1350, -475, 2000, 250, 100, [true, false, false, true]);
        //     spawn.bodyRectCorner(1350, 475, 2000, 250, 100, [false, true, true, false]);
        //     spawn.mapRect(2200, -500, 150, 750);//hidden path

        //     spawn.bodyRectCorner(1650, 25, 400, 450, 80);
        //     spawn.bodyRectCorner(850, 25, 400, 450, 80);

        //     //far right L + ' square
        //     spawn.mapVertex(3092, 600, "600 300  600 500  350 750  -350 750  -600 500  -600 300"); //bottom
        //     // spawn.mapVertex(3092, 600, "600 300  600 500  350 750  -450 750  -600 600  -600 300"); //bottom
        //     spawn.mapVertex(2751, -90, "100 -750  100 500  -400 500  -400 -500  -150 -750"); //left
        //     spawn.mapVertex(3441, -328, "0 -750  0 0  -100 100   -400 100  -500 0  -500 -750"); //right
        //     spawn.mapVertex(3050, 250, "0 -200    150 -50   150 200  0 200");//ledge
        //     spawn.mapVertex(3200, -125, "0 -200    -150 -50   -150 50  0 200");//ledge
        //     spawn.mapVertex(2975, -450, "0 -200    150 -50   150 50  0 200");//ledge

        //     //far right vertical pipe
        //     // spawn.mapVertex(4400, -570, "0 1750  0 -1000  -400 -1000  -400 1500  -150 1750"); //left
        //     spawn.mapVertex(4403, -570, "-50 1750  0 1700   0 -1000  -400 -1000  -400 1500  -150 1750"); //left
        //     spawn.bodyRectCorner(3950, 700, 250, 250, 50);
        //     spawn.mapVertex(4680, 1025, "200 -200  -200 200  200 200");  //triangle

        //     //blocks
        //     spawn.bodyRect(-3350, -750, 100, 100, 0.4);
        //     spawn.bodyRect(-3725, -1525, 125, 50, 0.4);
        //     spawn.bodyRect(-2875, -1425, 75, 125, 0.4);
        //     spawn.bodyRect(-2400, -1350, 75, 50, 0.3);
        //     spawn.bodyRect(-1900, -1100, 50, 100, 0.3);
        //     spawn.bodyRect(-1375, -775, 75, 125, 0.3);
        //     spawn.bodyRect(-700, -700, 50, 100, 0.3);
        //     spawn.bodyRect(500, -750, 100, 150, 0.3);
        //     spawn.bodyRect(2050, -700, 100, 100, 0.3);
        //     spawn.bodyRect(3400, -850, 125, 75, 0.3);
        //     spawn.bodyRect(2900, -800, 325, 25, 0.4);
        //     spawn.bodyRect(2200, 250, 150, 100, 0.6);
        //     spawn.bodyRect(-725, 275, 125, 75, 0.4);
        //     spawn.bodyRect(-4750, -725, 225, 125, 0.5);

        //     //mobs
        //     spawn.randomMobPositions = [
        //         [-1800, -1100],
        //         [-1150, -725],
        //         [600, -725],
        //         [1975, -750],
        //         [3425, -875],
        //         [4250, -2025],
        //         [500, 200],
        //         [1400, -75],
        //         [850, -275],
        //         [-1025, 225],
        //         [-1425, -200],
        //         [-125, 925],
        //         [-125, 175],
        //         [-325, -275],
        //         [0, -300],
        //         [3350, 275],
        //         [3675, 925],
        //         [3900, 300],
        //         [4275, 875],
        //         [-2950, -1450],
        //         [-2275, -1425],
        //         [-2125, -700],
        //         [825, -750],
        //         [1575, -900],
        //         [2900, -800],
        //         [-875, -850],
        //         [-125, -725],
        //         [225, -800],
        //         [4225, -2200],
        //         [4550, -2300],
        //         [-1700, 25],
        //         [-1200, -200],
        //         [2050, -75],
        //         [2050, 150],
        //         [-325, -325],
        //         [-200, -75],
        //         [125, -75],
        //         [150, -300]
        //     ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
        //     spawn.randomMobFromArray()

        //     if (Math.random() < 0.33) {
        //         spawn.randomLevelBoss(856, -995);
        //         spawn.secondaryBossChance(1618, -933);
        //     } else if (Math.random() < 0.5) {
        //         spawn.randomLevelBoss(3907, -935);
        //         spawn.secondaryBossChance(3242, -972);
        //     } else {
        //         spawn.randomLevelBoss(3944, 237);
        //         spawn.secondaryBossChance(-69, -63);
        //     }
        //     powerUps.spawnStartingPowerUps(3950, 500)
        //     powerUps.addResearchToLevel() //needs to run after mobs are spawned
        //     powerUps.chooseRandomPowerUp(-1081, -155);
        //     powerUps.chooseRandomPowerUp(1649, -235);
        //     powerUps.chooseRandomPowerUp(3198, 266);
        //     powerUps.chooseRandomPowerUp(4507, -1973);
        //     powerUps.chooseRandomPowerUp(3945, 557);
        // },
        towers() {
            let blockCycle
            level.announceMobTypes()
            const isFlippedHorizontal = simulation.isHorizontalFlipped && Math.random() < 0.33
            if (isFlippedHorizontal) {
                level.setPosToSpawn(9150 + 50, -2230 - 25);
                level.exit.x = 400 - 50;
                level.exit.y = -20;
            } else {
                level.setPosToSpawn(400, -50);
                level.exit.x = 9150;
                level.exit.y = -2230;
            }
            if (isFlippedHorizontal) {
                level.announceText(9200, -2170, true)
            } else {
                level.announceText(400, 50, true)
            }

            spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20); //bump for level entrance
            level.fallMode = "position"; //must set level.fallModeBounds in this mode to prevent player getting stuck left or right
            level.fallModeBounds = { left: level.enter.x, right: level.exit.x } //used with level.fallMode = "position";
            if (isFlippedHorizontal) level.fallModeBounds = { left: level.exit.x, right: level.enter.x } //used with level.fallMode = "position";
            simulation.fallHeight = 5000 //level.enter.y - 4000
            level.defaultZoom = 2300
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "#cdd9df";
            powerUps.spawnStartingPowerUps(6300, 1025)

            const boost1 = level.boost(7560, 1480, 1700, 1.75)
            const boost2 = level.boost(7098, 0, 1250, Math.PI / 3)  //x,y,push,angle radians
            const boost3 = level.boost(9700, -730, 1050, 1.95)
            const boost4 = level.boost(4300, -720, 1500, 1.25)
            const boost5 = level.boost(3000, -1215, 3000, 1.25)
            const boost6 = level.boost(8251, -619, 1200, 2.7)
            const boost7 = level.boost(7750, -1540, 1050, 1.2)
            // const boost6 = level.boost(8235, -619, 3500, 2.9)

            // const train1 = level.transport(3650, 100, 415, 500, 8); //x,y,width.height,VxGoal,force
            // const train2 = level.transport(1250, 100, 415, 500, -8); //x,y,width.height,VxGoal,force
            // const train3 = level.transport(4050, 100, 415, 500, 8); //x,y,width.height,VxGoal,force

            let portal1, portal2
            portal1 = level.portal({
                x: 3675,
                y: -2225 + 1025
            }, -Math.PI / 2, { //up
                x: 3675,
                y: -375
            }, Math.PI / 2, level.portalExit.launch, level.portalExit.launch) //down

            portal2 = level.portal({
                x: 6300,
                y: -1225
            }, -Math.PI / 2, { //up
                x: 6300,
                y: -375
            }, Math.PI / 2, level.portalExit.launch, level.portalExit.launch) //down
            level.custom = () => {
                boost1.query();
                boost2.query();
                boost3.query();
                boost4.query();
                boost5.query();
                boost6.query();
                boost7.query();

                ctx.fillStyle = "rgba(50,70,100,0.04)"
                ctx.fillRect(2500, -10000, 1800, 30000);
                ctx.fillRect(8300, -10000, 1800, 30000);
                ctx.fillRect(-500, -10000, 1800, 30000);
                ctx.fillRect(5400, -10000, 1800, 30000);

                portal1.query()
                portal2.query()

                ctx.fillStyle = "#cff"
                if (isFlippedHorizontal) {
                    ctx.fillRect(150, -300, 525, 325);  //entrance typically
                } else {
                    ctx.fillRect(8925, -2575, 525, 400) //exit typically
                }

                level.exit.drawAndCheck();
                level.enter.draw();

                ctx.beginPath();
                for (let i = 0, len = blocks.length; i < len; i++) {
                    let vertices = blocks[i].vertices;
                    ctx.moveTo(vertices[0].x, vertices[0].y);
                    for (let j = 1; j < vertices.length; j += 1) {
                        ctx.lineTo(vertices[j].x, vertices[j].y);
                    }
                    ctx.lineTo(vertices[0].x, vertices[0].y);
                }
                ctx.strokeStyle = "#000"
                ctx.lineWidth = 10
                ctx.stroke();

                //combination of a horizontal force on the block and changing the length of constraints keeps the block form rotating as it swings
                //these parameters need fine tuning, mostly amplitude
                const rate = 0.011
                blockCycle++
                blocks[0].force.x = 0.004 * Math.sin(blockCycle * rate + 0.2) * blocks[0].mass
                constraint1.length = 1550 + 1630 * Math.sin(blockCycle * rate)
                constraint2.length = 1550 + 1630 * Math.sin(blockCycle * rate + Math.PI)
                //draw
                //draw
                ctx.beginPath();
                ctx.moveTo(constraint1.pointA.x, constraint1.pointA.y);
                ctx.lineTo(constraint1.bodyB.position.x + constraint1.pointB.x, constraint1.bodyB.position.y + constraint1.pointB.y);
                ctx.moveTo(constraint2.pointA.x, constraint2.pointA.y);
                ctx.lineTo(constraint2.bodyB.position.x + constraint2.pointB.x, constraint2.bodyB.position.y + constraint2.pointB.y);
                ctx.lineWidth = 1
                ctx.strokeStyle = "rgba(0,0,0,0.2)";
                ctx.stroke();
            };
            level.customTopLayer = () => {
                ctx.fillStyle = "rgba(0,0,0,0.13)"
                ctx.fillRect(8300, -1950, 1550, 1275);
                ctx.fillRect(5400, 875, 1800, 650);
                ctx.fillRect(2950, -2200, 875, 1050);
                ctx.fillRect(5900, -1025, 800, 450);
                if (isFlippedHorizontal) {
                    ctx.fillRect(8925, -2575, 575, 400) //exit typically
                } else {
                    ctx.fillRect(150, -300, 525, 325);  //entrance typically
                }

                ctx.fillStyle = "rgba(0,0,0,0.5)"
                ctx.fillRect(7175, -1515, 125, 180);
                portal1.draw();
                portal2.draw();
            };

            // spawn.bodyVertex(0, -1500, "600 -100  600 100  550 150  -550 150  -600 100  -600 -100  -550 -150  550 -150");
            const shape = "300 -50  300 50  275 75  -275 75  -300 50  -300 -50  -275 -75  275 -75"

            //force on block to make gentle swinging motion
            spawn.bodyVertex(4900, 300, shape, {
                density: 0.0002,
                friction: 1,
                frictionStatic: 1,
                frictionAir: 0.2,
                isNotHoldable: true,
            });
            blockCycle = 180;
            const blocks = []
            blocks.push(body[body.length - 1])
            blocks[0].isNotHoldable = true
            //apply heavy damping for just a second on spawn to prevent crazy shakes

            simulation.ephemera.push({
                count: 25, //cycles before it self removes
                do() {
                    this.count--
                    if (this.count < 0) {
                        simulation.removeEphemera(this)
                        blocks[0].frictionAir = 0.02
                    }
                },
            })
            const stiffness = 0.0015
            const constraint1 = cons[cons.length] = Constraint.create({
                pointA: { x: 1300, y: 100 },
                pointB: { x: -300, y: -50 }, //offset from bodyB
                bodyB: body[body.length - 1],
                stiffness: stiffness,
                // damping: 0, //I don't know why but this needs to be 0 or not included to properly transfer traction to the player
                // length: 1000,
            });
            Composite.add(engine.world, cons[cons.length - 1]);
            const constraint2 = cons[cons.length] = Constraint.create({
                pointA: { x: 5400, y: 100 },
                pointB: { x: 300, y: -50 }, //offset from bodyB
                bodyB: body[body.length - 1],
                stiffness: stiffness,
                // length: 1000,
            });
            Composite.add(engine.world, cons[cons.length - 1]);


            // four large rounded squares
            let a = 900 //side length
            let c = 100 //corner offset
            // spawn.mapVertex(3400, -1300, `${-a} ${-a + c}  ${-a + c} ${-a}   ${a - c} ${-a}  ${a} ${-a + c}   ${a} ${a - c}  ${a - c} ${a}  ${-a + c} ${a}  ${-a} ${a - c}`); //square with edges cut off
            // spawn.mapVertex(9200, -1300, `${-a} ${-a + c}  ${-a + c} ${-a}   ${a - c} ${-a}  ${a} ${-a + c}   ${a} ${a - c}  ${a - c} ${a}  ${-a + c} ${a}  ${-a} ${a - c}`); //square with edges cut off
            // spawn.mapVertex(6300, 900, `${-a} ${-a + c}  ${-a + c} ${-a}   ${a - c} ${-a}  ${a} ${-a + c}   ${a} ${a - c}  ${a - c} ${a}  ${-a + c} ${a}  ${-a} ${a - c}`); //square with edges cut off
            spawn.mapVertex(400, 900, `${-a} ${-a + c}  ${-a + c} ${-a}   ${a - c} ${-a}  ${a} ${-a + c}   ${a} ${a - c}  ${a - c} ${a}  ${-a + c} ${a}  ${-a} ${a - c}`); //square with edges cut off
            //lower 1st zone entrance /exit
            spawn.mapRect(100, -350, 575, 75);
            spawn.mapRect(100, -300, 75, 375);
            spawn.mapRect(600, -325, 75, 175);
            spawn.mapRect(600, -10, 75, 50);

            //2nd zone upper hollow square
            spawn.mapVertex(5650 - 2900, 900 - 2200, `${-a} ${-a + c}  ${-a + c} ${-a}   ${-400} ${-a}           ${-400} ${a}          ${-a + c} ${a}  ${-a} ${a - c}`); //1/2 square with edges cut off
            spawn.mapVertex(6950 - 2900, 900 - 2200, `${400} ${-a}        ${a - c} ${-a}  ${a} ${-a + c}   ${a} ${a - c}  ${a - c} ${a}       ${400} ${a}`); //1/2 square with edges cut off
            // spawn.mapRect(5600 - 2900, 1400 - 2200, 1350, 400);
            spawn.mapRect(2950, -1175, 650, 775);
            spawn.mapRect(3750, -1175, 100, 775);
            spawn.mapRect(3575, -1025, 200, 475);


            //4th zone   far right hollow square near exit
            spawn.mapVertex(9200, -2050, `${-a} ${-a + c}  ${-a + c} ${-a}     ${a - c} ${-a}  ${a} ${-a + c}       ${a} ${-600}          ${-a} ${-600}`); //square with edges cut off --- hollow top
            if (!isFlippedHorizontal) level.exit.y = map[map.length - 1].bounds.min.y - level.exit.bottomOffset;
            spawn.mapVertex(9200, -550, `${-a} ${600}   ${a} ${600}      ${a} ${a - c}  ${a - c} ${a}  ${-a + c} ${a}  ${-a} ${a - c}`); //square with edges cut off --- hollow bottom
            spawn.mapRect(9800, -2100, 300, 1600);  //hollow left wall
            spawn.mapVertex(8175, -1425, "-1400 -90  350 -90 400 -40   400 40   350 90  -1400 90");
            spawn.mapVertex(6856, -1425, "300 -90  -350 -90 -400 -40   -400 40   -350 90  300 90");
            //exit housing
            spawn.mapRect(8925, -2575, 575, 75);
            if (isFlippedHorizontal) {
                spawn.mapRect(8925, -2550, 75, 400);
                spawn.mapRect(9425, -2550, 75, 125);
                spawn.mapRect(9425, -2215, 75, 50);
                spawn.bodyRect(9425, -2425, 75, 210);
            } else {
                spawn.mapRect(9425, -2550, 75, 400);
                spawn.mapRect(8925, -2550, 75, 125);
                spawn.mapRect(8925, -2215, 75, 50);
            }

            //lower 3rd zone
            spawn.mapVertex(6300, 450, `${-a} ${-a + c}  ${-a + c} ${-a}     ${a - c} ${-a}  ${a} ${-a + c}       ${a} ${0}          ${-a} ${0}`); //square with edges cut off --- hollow top
            spawn.mapVertex(6300, 1200, "-400 -40  -350 -90   350 -90 400 -40   400 40 350 90  -350 90 -400 40");
            spawn.mapVertex(6450, 1650, `${-a} ${600}      ${a + 700} ${600}        ${a + 700} ${a - c}      ${a - c + 700} ${a}         ${-a + c} ${a}      ${-a} ${a - c}`); //square with edges cut off --- hollow bottom

            //upper 3rd zone
            a = 400 //side length
            c = 50 //corner offset
            // spawn.mapVertex(6300, -800, `${-a} ${-a + c}  ${-a + c} ${-a}   ${a - c} ${-a}  ${a} ${-a + c}   ${a} ${a - c}  ${a - c} ${a}  ${-a + c} ${a}  ${-a} ${a - c}`); //square with edges cut off
            spawn.mapVertex(6073, -1100, `${-340} ${-400 + c}  ${-340 + c} ${-400}   ${0} ${-400}  ${0} ${-200}      ${-340} ${-200}`); //left
            spawn.mapVertex(6528, -1100, `${340} ${-400 + c} ${340 - c} ${-400} ${0} ${-400} ${0} ${-200} ${340} ${-200}`); //right
            spawn.mapRect(5900, -1075, 800, 75); //top portal floor
            spawn.mapRect(5900, -625, 800, 100);//bottom portal floor
            spawn.mapVertex(6073, -500, `${-340} ${400 - c} ${-340 + c} ${400} ${0} ${400} ${0} ${200} ${-340} ${200}`); //left
            spawn.mapVertex(6528, -500, `${340} ${400 - c} ${340 - c} ${400} ${0} ${400} ${0} ${200} ${340} ${200}`); //right
            // spawn.mapVertex(6300, -1100, `${-a} ${-a + c}  ${-a + c} ${-a}   ${a - c} ${-a}  ${a} ${-a + c}     ${a} ${-200}      ${-a} ${-200}`); //right
            // spawn.mapVertex(6300, -1100, `${-a} ${-a + c}  ${-a + c} ${-a}   ${a - c} ${-a}  ${a} ${-a + c}     ${a} ${-200}      ${-a} ${-200}`); //square with edges cut off
            // spawn.mapVertex(6300, -500, `${-a} ${200}     ${a} ${200}   ${a} ${a - c}  ${a - c} ${a}  ${-a + c} ${a}  ${-a} ${a - c}`); //square with edges cut off

            spawn.mapVertex(5800, -1425, "-300 -40  -250 -90   250 -90 300 -40   300 40 250 90  -250 90 -300 40");
            spawn.mapVertex(5485, -1850, "-400 -40  -350 -90   350 -90 400 -40   400 40 350 90  -350 90 -400 40");
            spawn.mapVertex(7115, -1850, "-400 -40  -350 -90   350 -90 400 -40   400 40 350 90  -350 90 -400 40"); //long
            spawn.mapVertex(6300, -2175, "-300 -40  -250 -90   250 -90 300 -40   300 40 250 90  -250 90 -300 40");  //highest
            spawn.mapVertex(4450, -1850, "-200 -40  -150 -90   150 -90 200 -40   200 40 150 90  -150 90 -200 40");
            // spawn.mapVertex(5300, -300, "-300 -60  -270 -90   270 -90 300 -60   300 60 270 90  -270 90 -300 60");
            spawn.mapVertex(5300, -300, "-300 -40  -250 -90   250 -90 300 -40   300 40 250 90  -250 90 -300 40");
            spawn.mapVertex(4500, -590, "-300 -90   250 -90 300 -40   300 40 250 90  -300 90");
            // spawn.mapVertex(4600, -590, "-500 -90   170 -90 200 -60   200 60 170 90  -500 90");

            //no debris on this level, so spawn some heals and ammo
            powerUps.chooseRandomPowerUp(6275, 1425);
            powerUps.chooseRandomPowerUp(6300, -650);
            powerUps.chooseRandomPowerUp(9550, -750);

            //random blocks
            spawn.bodyRect(7725, -2200, 150, 250, 0.2);
            spawn.bodyRect(4625, -825, 75, 125, 0.2);
            spawn.bodyRect(3250, -1200, 25, 25, 0.2);
            spawn.bodyRect(3375, -1275, 25, 75, 0.2);
            spawn.bodyRect(3450, -1200, 50, 25, 0.2);
            spawn.bodyRect(2825, -2225, 25, 25, 0.2);
            spawn.bodyRect(4075, -2225, 50, 25, 0.2);
            spawn.bodyRect(8850, -800, 75, 100, 0.2);
            spawn.bodyRect(6900, -100, 75, 100, 0.2);
            spawn.bodyRect(8975, -1575, 50, 50, 0.2);
            spawn.bodyRect(5725, -1700, 125, 175, 0.2);
            spawn.bodyRect(6850, -1725, 150, 200, 0.2);
            spawn.bodyRect(500, -400, 100, 50, 0.3);
            spawn.bodyRect(6025, 1050, 100, 50, 0.2);
            spawn.bodyRect(6000, -800, 75, 200, 0.2);
            spawn.bodyRect(6775, -75, 125, 75, 0.5);
            spawn.bodyRect(7200, 1300, 50, 200, 0.5);

            //mobs
            spawn.randomMobPositions = [
                [5700, -75],
                [6200, -100],
                [6900, -100],
                [5550, -500],
                [4675, -850],
                [4450, -2050],
                [4050, -2325],
                [3350, -1325],
                [5300, -2050],
                [5675, -2050],
                [5850, -1625],
                [6775, -1600],
                [7700, -1625],
                [7850, -2000],
                [7225, -2000],
                [6350, -2400],
                [8850, -1650],
                [9500, -1300],
                [9250, -900],
                [8600, -875],
                [5575, 1350],
                [6075, 1025],
                [6300, 1025],
                [6525, 1425],
                [7125, 1450]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()
            spawn.randomGroup(4925, -2850, 1);
            spawn.randomLevelBoss(7275, -2475);
            spawn.secondaryBossChance(8400, -1025)
            //spawn.randomHigherTierMob(6644, -682)
            powerUps.addResearchToLevel() //needs to run after mobs are spawned
        },
        factory() {
            level.announceText(2238, -1715, true)
            level.announceMobTypes()
            // simulation.enableConstructMode() //remove this!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!

            level.setPosToSpawn(2235, -1375); //normal spawn
            spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20); //bump for level entrance
            level.exit.x = 7875;
            level.exit.y = -2470;

            level.defaultZoom = 1500
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "#d0d2d4";
            // color.map = "#262a2f"
            let isPowerLeft = true
            const movers = []
            //left side
            movers.push(level.mover(125, -140, 925, 35, -5))
            movers.push(level.mover(1100, -437, 1100, 35, -5))
            movers.push(level.mover(2000, -600, 850, 35, -5))
            //right side
            const moveSpeedStopGo = 8
            movers.push(level.mover(2700, -200, 3600, 35, 0))
            movers.push(level.mover(7175, -215, 2275, 50, 3))
            movers.push(level.mover(6475, -215, 275, 100, -3))
            movers.push(level.mover(6725, -500, 500, 375, 3))
            movers.push(level.mover(7675, -725, 500, 410, 0))
            movers.push(level.mover(6775, -1075, 375, 50, 0))
            movers.push(level.mover(5525, -1075, 450, 50, 0))
            movers.push(level.mover(6775, -2100, 375, 50, 0))
            movers.push(level.mover(5450, -1900, 525, 50, 0))

            function setMoverDirection(VxGoal) {
                for (let i = 7; i < movers.length; i++) movers[i].VxGoal = VxGoal
            }
            setMoverDirection(0)

            const buttonRight = level.button(7735, -1825)
            buttonRight.isUp = true
            const buttonLeft = level.button(5275, -1900)

            const lasers = []
            const laserX = 3390 //3882 - 1130 / 2
            const laserGap = 1295 //1130
            lasers.push(level.hazard(laserX, -500, 6, 300, 0.4))
            lasers.push(level.hazard(laserX + laserGap, -500, 6, 300, 0.4))
            lasers.push(level.hazard(laserX + laserGap * 2, -500, 6, 300, 0.4))
            for (let i = 0; i < lasers.length; i++) {
                lasers[i].isOn = false;
                spawn.mapRect(lasers[i].min.x - 55, -550, 110, 50);
                spawn.mapRect(lasers[i].min.x - 10, -500, 25, 20);
            }
            const button1 = level.button(2235, -200)
            button1.isUp = true
            let bonusAmmoCount = 0
            level.custom = () => {
                if (isPowerLeft) {
                    if (!(simulation.cycle % 90)) spawn.bodyRect(2730, -1600, 50, 50);
                } else {
                    // for (let i = 0; i < trains.length; i++) {
                    //     //oscillate back and forth
                    //     if (trains[i].position.x < 5275) {
                    //         trains[i].changeDirection(true) //go right
                    //     } else if (trains[i].position.x > 7875) {
                    //         trains[i].changeDirection(false) //go left
                    //     }
                    //     trains[i].move();
                    // }

                    const rate = 160 //multiples of 32!
                    if ((simulation.cycle % rate) === 80) {
                        for (let i = 0; i < lasers.length; i++) lasers[i].isOn = false;
                        movers[3].VxGoal = moveSpeedStopGo;
                        movers[3].pushForce = 0.0005
                        movers[2].VxGoal = moveSpeedStopGo;
                        movers[2].pushForce = 0.0005
                    } else if ((simulation.cycle % rate) === 0) {
                        movers[3].VxGoal = 0;
                        movers[3].pushForce = 0
                        movers[2].VxGoal = 0;
                        movers[2].pushForce = 0
                        spawn.bodyRect(2730, -1600, 50, 50);
                        if ((simulation.cycle % (rate * 3)) === 0) {
                            if (bonusAmmoCount < 3 && Math.random() < 0.5) { //some extra ammo because of all the extra mobs that don't drop ammo
                                bonusAmmoCount++
                                powerUps.spawn(2760, -1550, Math.random() < 0.5 ? "heal" : "ammo", false);
                            }

                            for (let i = 0; i < lasers.length; i++) lasers[i].isOn = true;
                            const block2Mob = (laserIndex) => { //convert block into mob
                                const laserHit = Matter.Query.ray(body, lasers[laserIndex].min, lasers[laserIndex].max) //check for collisions with 3rd laser
                                if (laserHit.length) {
                                    for (let i = 0; i < body.length; i++) {
                                        if (laserHit[0].body.id === body[i].id) { //need to find the block id so it can be removed
                                            const list = ["flutter", "flutter", "flutter", "hopper", "slasher", "slasher", "slasher", "stabber", "springer", "striker", "sneaker", "launcher", "launcherOne", "exploder", "sucker", "spinner", "grower", "beamer", "spawner", "ghoster"]
                                            const pick = list[Math.floor(Math.random() * list.length)]
                                            spawn[pick](lasers[laserIndex].max.x, lasers[laserIndex].max.y - 20);
                                            const who = mob[mob.length - 1]
                                            Matter.Body.setVelocity(who, { x: (8 + 5 * Math.random()), y: -(14 + 10 * Math.random()) });
                                            who.locatePlayer()
                                            who.leaveBody = false;
                                            who.isDropPowerUp = false
                                            //remove block
                                            Matter.Composite.remove(engine.world, body[i]);
                                            body.splice(i, 1);
                                            break
                                        }
                                    }
                                }
                            }
                            if (mob.length < (100 - 50 * localSettings.isHideHUD) && !m.isTimeDilated) {
                                block2Mob(0)
                                block2Mob(1)
                                block2Mob(2)
                            }
                        }
                    }
                }
                if (buttonLeft.isUp) {
                    buttonLeft.query();
                    if (!buttonLeft.isUp) {
                        setMoverDirection(7)
                        buttonRight.isUp = true //flip the other button up

                        //remove any blocks on top of right button
                        const badBlocks = Matter.Query.region(body, buttonRight)
                        for (let j = 0; j < badBlocks.length; j++) {
                            const index = body.indexOf(badBlocks[j])
                            if (index !== -1) {
                                Matter.Composite.remove(engine.world, badBlocks[j]);
                                body.splice(index, 1);
                            }
                        }

                    }
                } else if (buttonRight.isUp) {
                    buttonRight.query();
                    if (!buttonRight.isUp) {
                        setMoverDirection(-7)
                        //check for blocks and remove them
                        const list = Matter.Query.region(body, buttonLeft) //are any blocks colliding with this
                        buttonLeft.isUp = true //flip the other button up
                        if (list.length > 0) {
                            const index = body.indexOf(list[0])
                            if (index !== -1) {
                                Matter.Composite.remove(engine.world, list[0]);
                                body.splice(index, 1);
                            }
                        }
                    }
                }

                if (button1.isUp) { //opens up secondary zone
                    button1.query();
                    if (!button1.isUp) {
                        isPowerLeft = false
                        for (let i = 0; i < 3; i++) {
                            movers[i].VxGoal = 0;
                            movers[i].pushForce = movers[i].VxGoal > 0 ? 0.0005 : -0.0005
                        }
                        powerUps.spawnStartingPowerUps(2760, -1550);
                        spawn.randomMobPositions = [
                            [2700, -350],
                            [6975, -650],
                            // [6550, -325],
                            // [7350, -350],
                            [7925, -975],
                            // [7950, -1725],
                            [7000, -1375],
                            [5700, -1350],
                            // [5250, -1575],
                            [6325, -75],
                            // [7900, -1925],
                            [5300, -1975],
                            // [7875, -1900],
                            // [5325, -1975],
                        ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
                        spawn.randomMobFromArray()

                        spawn.randomGroup(3900, -725, 0.4);
                        spawn.randomLevelBoss(6501, -1771);
                        spawn.secondaryBossChance(6063, -661)
                        powerUps.addResearchToLevel() //needs to run after mobs are spawned
                    }
                }
                buttonRight.draw();
                buttonLeft.draw();
                button1.draw();
                for (let i = 0; i < movers.length; i++) movers[i].push();
                level.exit.drawAndCheck();
                level.enter.draw();
                ctx.fillStyle = "rgba(0,0,0,0.1)"
                ctx.fillRect(6937, -2075, 50, 1775); //6937, -1050, 50, 675);
                ctx.fillStyle = "rgba(0,255,255,0.15)" //            ctx.fillStyle = "#f2f2f2"
                ctx.fillRect(7675, -2875, 500, 425); //exit room
            };
            level.customTopLayer = () => {
                if (isPowerLeft) {
                    ctx.fillStyle = "rgba(0,0,0,0.2)"
                    ctx.fillRect(2400, -1650, 7050, 2750) //right side
                    ctx.fillRect(4950, -3075, 3225, 1425);
                    ctx.beginPath()
                    ctx.moveTo(2407, -576);
                    ctx.lineTo(2000, -573)
                    ctx.lineTo(1950, -439)
                    ctx.lineTo(1100, -432)
                    ctx.lineTo(1020, -143)
                    ctx.lineTo(125, -137)
                    ctx.lineTo(-109, 300)
                    ctx.lineTo(-125, 1089)
                    ctx.lineTo(2372, 1081)
                    ctx.lineTo(2452, 65)
                    ctx.fill();
                } else {
                    // for (let i = 0; i < trains.length; i++) trains[i].draw()
                    ctx.beginPath()
                    ctx.moveTo(2526, -589);
                    ctx.lineTo(2531, -597)
                    ctx.lineTo(2506, -594)
                    ctx.lineTo(2850, -600)
                    ctx.lineTo(2890, -193)
                    ctx.lineTo(6300, -200)
                    ctx.lineTo(6618, 857)
                    ctx.lineTo(6622, 1100)
                    ctx.lineTo(2521, 1100)
                    ctx.fillStyle = "rgba(0,0,0,0.2)"
                    ctx.fill();
                    ctx.fillRect(-100, -1650, 2625, 2750) //left side
                    for (let i = 0; i < lasers.length; i++) lasers[i].opticalQuery()
                }
                ctx.fillStyle = "rgba(0,0,0,0.07)"
                ctx.fillRect(7675, -2200, 1775, 2025);
                ctx.fillRect(4950, -2075, 500, 1000);
                ctx.fillRect(2050, -1650, 350, 325) //entrance room
                for (let i = 0; i < movers.length; i++) movers[i].draw();
            };
            spawn.mapRect(-1550, -3050, 1450, 4150); //left wall
            spawn.mapRect(-1550, -3050, 6525, 1400); //ceiling
            spawn.mapRect(-1550, -3050, 6525, 1400);
            spawn.mapRect(3000, -1700, 1975, 675); //ceiling center

            spawn.mapRect(3800, -4000, 5650, 950);
            spawn.mapRect(3800, -4000, 1175, 2975);
            spawn.mapRect(8175, -4000, 1275, 3685); //right wall
            spawn.mapRect(8175, -200, 1275, 1300); //right wall

            spawn.mapRect(75, 0, 6275, 1100); //ground
            spawn.mapRect(6475, -200, 2750, 1300);
            spawn.mapRect(4975, -1087, 550, 62);
            spawn.mapRect(4975, -1100, 500, 75);

            spawn.mapRect(7875, -1100, 175, 25); //right 3 hop stairs
            spawn.mapRect(8075, -1450, 200, 25);
            spawn.mapRect(7675, -1825, 375, 25);
            spawn.mapRect(7675, -1800, 250, 725);

            spawn.mapRect(5125, -1275, 200, 25); //left 3 hop stairs
            spawn.mapRect(4900, -1575, 175, 25);
            spawn.mapRect(5125, -1900, 325, 25);
            spawn.mapRect(5225, -1875, 225, 625);
            spawn.mapRect(4950, -3075, 500, 1000);

            //exit
            spawn.mapRect(7675, -2450, 525, 250);
            spawn.mapRect(7675, -3050, 550, 175);
            spawn.mapRect(7675, -2925, 50, 175);

            spawn.mapRect(1925, -1325, 550, 50); //entrance
            spawn.mapRect(2050, -1675, 50, 175); //entrance
            spawn.mapRect(1700, -200, 750, 275); //button shelf
            if (Math.random() < 0.5) { //left side
                spawn.mapRect(625, -1100, 425, 300);
                spawn.mapRect(1375, -1100, 425, 300);
                spawn.mapRect(1750, -835, 100, 35);
                spawn.mapRect(-200, -525, 150, 35);
            } else {
                spawn.mapRect(800, -1125, 925, 400);
                spawn.mapRect(75, -775, 400, 50);
                spawn.mapRect(1700, -760, 75, 35);
                spawn.mapRect(-200, -425, 150, 35);
            }
            spawn.mapRect(2400, -600, 125, 675);
            spawn.mapRect(2400, -1750, 125, 1050);
            spawn.mapRect(2700, -1700, 125, 85);

            spawn.randomMobPositions = [
                [350, -325],
                // [875, -375],
                [1250, -575],
                // [1550, -600],
                // [1250, -175, true],
                [1500, -229, true],
                [1850, -300, true]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()
            //spawn.randomHigherTierMob(1491, -150)
            powerUps.spawn(5200, -1300, "ammo");
        },
        labs() {
            let addMapToLevelInProgress, balance1, balance2, balance3, balance4, doCustom, doCustomTopLayer, empty, emptyOptions, enter, enterOptions, exit, exitOptions, loot, lootOptions, offset, outline, outlineUpDown, upDown, upDownOptions
            spawn.randomMobPositions = []
            level.announceMobTypes()
            level.isProcedural = true //used in generating text for the level builder
            level.defaultZoom = 1700
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "#d9d9de" //"#d3d3db" //"#dcdcdf";
            let isDoorLeft, isDoorRight
            doCustom = []
            doCustomTopLayer = []
            offset = { x: 0, y: 0 }
            const mobSpawnChance = 0 // Math.random() < chance + 0.07 * simulation.difficulty
            enterOptions = [
                (x = offset.x, y = offset.y) => {
                    let hazard4 //lasers
                    level.announceText(x + 900, y - 1370)
                    level.setPosToSpawn(x + 1750, y - 800);
                    spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20);
                    spawn.mapRect(x + 1450, y - 1350, 50, 450); //entrance left wall
                    spawn.bodyRect(x + 1460, y - 900, 30, 150); //entrance door
                    spawn.mapRect(x + 1600, y - 350, 500, 100); //toggle shelf
                    const toggle = level.toggle(x + 1650, y - 350, true) //(x,y,isOn,isLockOn = true/false)
                    let hazard1
                    if (Math.random() > 0.5) {
                        spawn.mapRect(x + 550, y - 750, 1500, 50); //entrance shelf
                        // hazard1 = level.hazard(x + 850, y - 920, 600, 10, 0.4) //laser
                        hazard1 = level.laser({ x: x + 870, y: y - 915 }, { x: x + 1450, y: y - 915 })
                        spawn.mapRect(x + 860, y - 925, 10, 20); //laser nose
                        spawn.mapRect(x + 660, y - 975, 200, 120); //laser body
                    } else {
                        spawn.mapRect(x + 1350, y - 750, 700, 50); //entrance shelf
                        // hazard1 = level.hazard(x + 1040, y - 660, 1000, 10, 0.4) //laser
                        hazard1 = level.laser({ x: x + 1060, y: y - 655 }, { x: x + 2000, y: y - 655 })
                        spawn.mapRect(x + 1050, y - 665, 10, 20); //laser nose
                        spawn.mapRect(x + 650, y - 705, 400, 100); //laser body
                    }
                    // const hazard2 = level.hazard(x, y - 330, 450, 10, 0.4) //laser
                    const hazard2 = level.laser({ x: x + 5, y: y - 325 }, { x: x + 455, y: y - 325 })
                    spawn.mapRect(x + 440, y - 335, 10, 20); //laser nose
                    spawn.mapRect(x + 450, y - 375, 400, 100); //laser body
                    const Xoffset = Math.floor(400 * Math.random())
                    //level.hazard(x + Xoffset, y - 1300, 10, 1300, 0.4) //laser
                    const hazard3 = level.laser({ x: x + Xoffset + 5, y: y - 1290 }, { x: x + Xoffset + 5, y: y })
                    spawn.mapRect(x + Xoffset - 5, y - 1310, 20, 20); //laser nose
                    const Xoffset2 = 1650 + Math.floor(300 * Math.random())
                    // const hazard4 = level.hazard(x + Xoffset2, y - 240, 10, 250, 0.4) //laser
                    hazard4 = level.laser({ x: x + Xoffset2 + 5, y: y - 230 }, { x: x + Xoffset2 + 5, y: y - 230 + 250 })

                    spawn.mapRect(x + Xoffset2 - 5, y - 250, 20, 20); //laser nose
                    spawn.randomMobPositions.push(...[
                        [x + 150, y + -1100],
                        [x + 175, y + -775],
                        [x + 150, y + -350],
                        [x + 150, y + -75],
                        [x + 650, y + -125],
                        [x + 1200, y + -75],
                    ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                    // let isSpawnedMobs = false
                    doCustomTopLayer.push(
                        () => {
                            toggle.query();
                            if (toggle.isOn) {
                                if ((simulation.cycle % 120) > 60) {
                                    hazard1.query();
                                    hazard2.query();
                                } else {
                                    hazard3.query();
                                    hazard4.query()
                                }
                            }
                        }
                    )
                },
            ]
            exitOptions = [
                (x = offset.x, y = offset.y) => {
                    level.exit.x = x + 1725;
                    level.exit.y = y - 970;
                    spawn.mapRect(x + 1500, y - 950, 500, 25); //exit platform
                    spawn.mapRect(x + 1550, y - 1300, 25, 175); //exit side wall
                    spawn.mapVertex(x + 1300, y - 125, "-400 0   -250 -400  250 -400   400 0");

                    spawn.bodyRect(x + 1075, y - 475, 125, 125, 0.25);
                    spawn.bodyRect(x + 500, y - 100, 125, 100, 0.25);
                    spawn.bodyRect(x + 200, y - 150, 100, 150, 0.25);
                    spawn.bodyRect(x + 1075, y - 1075, 100, 125, 0.25);
                    const density = 0.0015
                    const angle = Math.PI / 2
                    const variance = 0 //Math.PI
                    const frictionAir = 0.03
                    const angularVelocity = 0 //0.01
                    const spinVariance = 0 //0.02
                    balance1 = level.spinner(x + 200, y - 500, 30, 400, density, angle + variance * (Math.random() - 0.5), frictionAir, angularVelocity + spinVariance * (Math.random() - 0.5)) //    spinner(x, y, width, height, density = 0.001, angle=0,frictionAir=0.001,angularVelocity=0) {
                    balance2 = level.spinner(x + 200, y - 950, 30, 400, density, angle + variance * (Math.random() - 0.5), frictionAir, angularVelocity + spinVariance * (Math.random() - 0.5))
                    balance3 = level.spinner(x + 650, y - 750, 30, 400, density, angle + variance * (Math.random() - 0.5), frictionAir, angularVelocity + spinVariance * (Math.random() - 0.5))
                    balance4 = level.spinner(x + 1250, y - 1000, 30, 400, density, angle + variance * (Math.random() - 0.5), frictionAir, angularVelocity + spinVariance * (Math.random() - 0.5))

                    let isInRoom = false
                    doCustom.push(
                        () => {
                            if (!isInRoom && m.pos.x > x - 100 && m.pos.x < x + 2700 && m.pos.y > y - 1300 && m.pos.y < y) { //check if player is in this room and run code once
                                isInRoom = true
                                spawn.randomMobPositions = [
                                    [x + 1175, y - 725],
                                    [x + 1450, y - 725],
                                    [x + 425, y - 100],
                                    [x + 1700, y - 300],
                                    [x + 1300, y - 375],
                                ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
                                spawn.randomMobFromArray()
                                //spawn.randomHigherTierMob(x + 800, y - 1000);
                            }
                            ctx.fillStyle = "#d4f4f4"
                            ctx.fillRect(x + 1550, y - 1300, 450, 350)
                        }
                    )
                    doCustomTopLayer.push(
                        () => {
                            ctx.fillStyle = "#233"
                            ctx.beginPath();
                            ctx.arc(balance1.pointA.x, balance1.pointA.y, 9, 0, 2 * Math.PI);
                            ctx.moveTo(balance2.pointA.x, balance2.pointA.y)
                            ctx.arc(balance2.pointA.x, balance2.pointA.y, 9, 0, 2 * Math.PI);
                            ctx.moveTo(balance3.pointA.x, balance3.pointA.y)
                            ctx.arc(balance3.pointA.x, balance3.pointA.y, 9, 0, 2 * Math.PI);
                            ctx.moveTo(balance4.pointA.x, balance4.pointA.y)
                            ctx.arc(balance4.pointA.x, balance4.pointA.y, 9, 0, 2 * Math.PI);
                            ctx.fill();
                        }
                    )
                },
                (x = offset.x, y = offset.y) => {
                    level.exit.x = x + 1750;
                    level.exit.y = y - 970;
                    spawn.mapRect(x + 1550, y - 950, 500, 25); //exit platform
                    spawn.mapRect(x + 1600, y - 1300, 25, 175); //exit side wall
                    spawn.bodyRect(x + 1275, y - 475, 125, 125, 0.25);
                    spawn.bodyRect(x + 500, y - 100, 125, 100, 0.25);
                    spawn.bodyRect(x + 800, y - 150, 100, 150, 0.25);
                    spawn.bodyRect(x + 875, y + -50, 50, 50);
                    spawn.bodyRect(x + 1025, y + -50, 50, 50);

                    if (Math.random() > 0.5) {
                        const density = 0.0012
                        const angle = Math.PI / 2
                        const variance = 0.2 //Math.PI
                        const frictionAir = 0.015
                        const height = 35
                        balance1 = level.spinner(x + 1300, y - 425, height, 410, density, angle + variance * (Math.random() - 0.5), frictionAir) //    spinner(x, y, width, height, density = 0.001, angle=0,frictionAir=0.001,angularVelocity=0) {
                        balance3 = level.spinner(x + 750, y - 650, height, 410, density, angle + variance * (Math.random() - 0.5), frictionAir)
                        balance2 = level.spinner(x + 300, y - 425, height, 410, density, angle + variance * (Math.random() - 0.5), frictionAir)
                        balance4 = level.spinner(x + 1250, y - 950, 50, 550, density, angle, 0.1)
                        const rotatingBlock = body[body.length - 1]
                        doCustom.push(
                            () => {
                                if (!isInRoom && m.pos.x > x - 100 && m.pos.x < x + 2700 && m.pos.y > y - 1300 && m.pos.y < y) { //check if player is in this room and run code once
                                    isInRoom = true
                                    spawn.randomMobPositions = [
                                        [x + 1175, y - 725],
                                        [x + 1450, y - 725],
                                        [x + 425, y - 100],
                                        [x + 1200, y - 125],
                                        [x + 1300, y - 375],
                                    ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
                                    spawn.randomMobFromArray()
                                    //spawn.randomHigherTierMob(x + 800, y - 1000);
                                }
                                ctx.fillStyle = "#d4f4f4"
                                ctx.fillRect(x + 1600, y - 1300, 400, 350)
                                rotatingBlock.torque += rotatingBlock.inertia * 0.000005
                            }
                        )
                    } else {
                        const density = 0.001
                        const angle = Math.PI / 2
                        const variance = Math.PI
                        const frictionAir = 0.015
                        const width = 200
                        const height = 200
                        const spinVariance = 0.05
                        balance1 = level.spinner(x + 175, y - 300, height, width, density, angle + variance * (Math.random() - 0.5), frictionAir, spinVariance * (Math.random() - 0.5)) //    spinner(x, y, width, height, density = 0.001, angle=0,frictionAir=0.001,angularVelocity=0) {
                        balance2 = level.spinner(x + 500, y - 525, height, width, density, angle + variance * (Math.random() - 0.5), frictionAir, spinVariance * (Math.random() - 0.5))
                        balance3 = level.spinner(x + 850, y - 700, height, width, density, angle + variance * (Math.random() - 0.5), frictionAir, spinVariance * (Math.random() - 0.5))
                        balance4 = level.spinner(x + 1250, y - 850, height, width, density, angle + variance * (Math.random() - 0.5), frictionAir, spinVariance * (Math.random() - 0.5))
                        doCustom.push(
                            () => {
                                if (!isInRoom && m.pos.x > x - 100 && m.pos.x < x + 2700 && m.pos.y > y - 1300 && m.pos.y < y) { //check if player is in this room and run code once
                                    isInRoom = true
                                    spawn.randomMobPositions = [
                                        [x + 1175, y - 725],
                                        [x + 1450, y - 725],
                                        [x + 425, y - 100],
                                        [x + 1200, y - 125],
                                        [x + 1300, y - 375],
                                    ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
                                    spawn.randomMobFromArray()
                                    //spawn.randomHigherTierMob(x + 800, y - 1000);
                                }
                                ctx.fillStyle = "#d4f4f4"
                                ctx.fillRect(x + 1600, y - 1300, 400, 350)
                            }
                        )
                    }
                    let isInRoom = false
                    doCustomTopLayer.push(
                        () => {
                            ctx.fillStyle = "#233"
                            ctx.beginPath();
                            ctx.arc(balance1.pointA.x, balance1.pointA.y, 9, 0, 2 * Math.PI);
                            ctx.moveTo(balance2.pointA.x, balance2.pointA.y)
                            ctx.arc(balance2.pointA.x, balance2.pointA.y, 9, 0, 2 * Math.PI);
                            ctx.moveTo(balance3.pointA.x, balance3.pointA.y)
                            ctx.arc(balance3.pointA.x, balance3.pointA.y, 9, 0, 2 * Math.PI);
                            ctx.moveTo(balance4.pointA.x, balance4.pointA.y)
                            ctx.arc(balance4.pointA.x, balance4.pointA.y, 9, 0, 2 * Math.PI);
                            ctx.fill();
                        }
                    )
                }
            ]
            emptyOptions = [ //nothing good here except the starting power up, and duplicated bosses
                (x = offset.x, y = offset.y) => { //pulse
                    if (!isDoorLeft && isDoorRight) { //flipped, entering from the right
                        powerUps.spawnStartingPowerUps(x + 2000 - 1650, y + -400);
                        spawn.mapRect(x + 2000 - 1575 - 25, y + -625, 25, 375); //wall on top of wall
                        spawn.mapRect(x + 2000 - 1575 - 25, y + -1325, 25, 525); //wall on top of wall
                        spawn.mapRect(x + 2000 - 1525 - 250, y + -350, 250, 450); //wall
                        spawn.mapRect(x + 2000 - 245 - 300, y + -200, 300, 100); //gun
                        spawn.mapRect(x + 2000 - 530 - 25, y + -190, 25, 80); //gun nose
                        const button = level.button(x + 2000 - 290 - 140, y - 200)
                        button.isReadyToFire = true
                        doCustom.push(
                            () => {
                                ctx.fillStyle = "rgba(0,0,0,0.05)"; //"rgba(0,0,0,0.1)";
                                ctx.fillRect(x + 2000 - 255 - 280, y + -100, 280, 100);
                                button.query();
                                button.draw();
                                if (!button.isReadyToFire && button.isUp) {
                                    button.isReadyToFire = true
                                } else if (button.isReadyToFire && !button.isUp) {
                                    button.isReadyToFire = false
                                    b.pulse(90, Math.PI, {
                                        x: x + 2000 - 560,
                                        y: y - 150
                                    })
                                }
                            }
                        )
                        spawn.randomMobPositions.push(...[
                            [x + 2000 - 1600, y + -425],
                            [x + 2000 - 1725, y + -1250],
                            [x + 2000 - 1250, y + -1200],
                            [x + 2000 - 300, y + -1200],
                            [x + 2000 - 800, y + -125],
                        ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                        let pick = spawn.pickList[Math.floor(Math.random() * spawn.pickList.length)];
                        spawn[pick](x + 2000 - 1275, y + -150, 90 + Math.random() * 40); //one extra large mob
                    } else {
                        powerUps.spawnStartingPowerUps(x + 1650, y + -400);
                        spawn.mapRect(x + 1575, y + -625, 25, 375); //wall on top of wall
                        spawn.mapRect(x + 1575, y + -1325, 25, 525); //wall on top of wall
                        spawn.mapRect(x + 1525, y + -350, 250, 450); //wall
                        spawn.mapRect(x + 245, y + -200, 300, 100); //gun
                        spawn.mapRect(x + 530, y + -190, 25, 80); //gun nose
                        const button = level.button(x + 290, y - 200)
                        button.isReadyToFire = true

                        doCustom.push(
                            () => {
                                ctx.fillStyle = "rgba(0,0,0,0.05)"; //"rgba(0,0,0,0.1)";
                                ctx.fillRect(x + 255, y + -100, 280, 100);
                                button.query();
                                button.draw();
                                if (!button.isReadyToFire && button.isUp) {
                                    button.isReadyToFire = true
                                } else if (button.isReadyToFire && !button.isUp) {
                                    button.isReadyToFire = false
                                    b.pulse(90, 0, { x: x + 560, y: y - 150 })
                                }
                            }
                        )
                        spawn.randomMobPositions.push(...[
                            [x + 1600, y + -425],
                            [x + 1725, y + -1250],
                            [x + 1250, y + -1200],
                            [x + 300, y + -1200],
                            [x + 800, y + -125],
                        ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                        let pick = spawn.pickList[Math.floor(Math.random() * spawn.pickList.length)];
                        spawn[pick](x + 1275, y + -150, 90 + Math.random() * 40); //one extra large mob
                    }
                },
                (x = offset.x, y = offset.y) => {
                    let fireBlock //spawn block and fire it
                    if (!isDoorLeft && isDoorRight) {
                        powerUps.spawnStartingPowerUps(x + 1650, y + -400);
                        spawn.mapRect(x + 2000 - 1575 - 25, y + -625, 25, 375); //wall on top of wall
                        spawn.mapRect(x + 2000 - 1575 - 25, y + -1325, 25, 525); //wall on top of wall
                        spawn.mapRect(x + 2000 - 1525 - 250, y + -350, 250, 450); //wall
                        spawn.mapRect(x + 2000 - 245 - 300, y + -200, 300, 100); //gun
                        spawn.mapRect(x + 2000 - 530 - 25, y + -190, 25, 80);
                        const button = level.button(x + 2000 - 290 - 140, y - 200)
                        button.isReadyToFire = true
                        doCustom.push(
                            () => {
                                ctx.fillStyle = "rgba(0,0,0,0.05)"; //"rgba(0,0,0,0.1)";
                                ctx.fillRect(x + 2000 - 255 - 280, y + -100, 280, 100);
                                button.query();
                                button.draw();
                                if (!button.isReadyToFire && button.isUp) {
                                    button.isReadyToFire = true
                                } else if (button.isReadyToFire && !button.isUp) {
                                    button.isReadyToFire = false
                                    fireBlock = function (xPos, yPos) {
                                        const index = body.length
                                        spawn.bodyRect(xPos, yPos, 35 + 50 * Math.random(), 35 + 50 * Math.random());
                                        const bodyBullet = body[body.length - 1]
                                        Matter.Body.setVelocity(body[index], { x: -120, y: -5 });
                                        body[index].isAboutToBeRemoved = true;
                                        setTimeout(() => { //remove block
                                            for (let i = 0; i < body.length; i++) {
                                                if (body[i] === bodyBullet) {
                                                    Matter.Composite.remove(engine.world, body[i]);
                                                    body.splice(i, 1);
                                                }
                                            }
                                        }, 1000);
                                    }
                                    fireBlock(x + 2000 - 90 - 560 + 30 * Math.random(), y - 140);
                                    fireBlock(x + 2000 - 90 - 560 + 30 * Math.random(), y - 160);
                                    fireBlock(x + 2000 - 90 - 560 + 30 * Math.random(), y - 180);
                                    fireBlock(x + 2000 - 90 - 560 + 30 * Math.random(), y - 200);
                                    fireBlock(x + 2000 - 90 - 560 + 30 * Math.random(), y - 220);
                                    fireBlock(x + 2000 - 90 - 560 + 30 * Math.random(), y - 240);
                                }
                            }
                        )
                        spawn.randomMobPositions.push(...[
                            [x + 2000 - 1600, y + -425],
                            [x + 2000 - 1725, y + -1250],
                            [x + 2000 - 1250, y + -1200],
                            [x + 2000 - 300, y + -1200],
                            [x + 2000 - 800, y + -125],
                        ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                        let pick = spawn.pickList[Math.floor(Math.random() * spawn.pickList.length)];
                        spawn[pick](x + 2000 - 1275, y + -150, 90 + Math.random() * 40); //one extra large mob
                    } else {
                        powerUps.spawnStartingPowerUps(x + 1650, y + -400);
                        spawn.mapRect(x + 1575, y + -625, 25, 375); //wall on top of wall
                        spawn.mapRect(x + 1575, y + -1325, 25, 525); //wall on top of wall
                        spawn.mapRect(x + 1525, y + -350, 250, 450); //wall
                        spawn.mapRect(x + 245, y + -200, 300, 100); //gun
                        spawn.mapRect(x + 530, y + -190, 25, 80);
                        const button = level.button(x + 290, y - 200)
                        button.isReadyToFire = true
                        doCustom.push(
                            () => {
                                ctx.fillStyle = "rgba(0,0,0,0.05)"; //"rgba(0,0,0,0.1)";
                                ctx.fillRect(x + 255, y + -100, 280, 100);
                                button.query();
                                button.draw();
                                if (!button.isReadyToFire && button.isUp) {
                                    button.isReadyToFire = true
                                } else if (button.isReadyToFire && !button.isUp) {
                                    button.isReadyToFire = false
                                    fireBlock = function (xPos, yPos) {
                                        const index = body.length
                                        spawn.bodyRect(xPos, yPos, 35 + 50 * Math.random(), 35 + 50 * Math.random());
                                        const bodyBullet = body[body.length - 1]
                                        Matter.Body.setVelocity(body[index], { x: 120, y: -5 });
                                        body[index].isAboutToBeRemoved = true;

                                        setTimeout(() => { //remove block
                                            for (let i = 0; i < body.length; i++) {
                                                if (body[i] === bodyBullet) {
                                                    Matter.Composite.remove(engine.world, body[i]);
                                                    body.splice(i, 1);
                                                }
                                            }
                                        }, 1000);
                                    }
                                    fireBlock(x + 560 + 30 * Math.random(), y - 140);
                                    fireBlock(x + 560 + 30 * Math.random(), y - 160);
                                    fireBlock(x + 560 + 30 * Math.random(), y - 180);
                                    fireBlock(x + 560 + 30 * Math.random(), y - 200);
                                    fireBlock(x + 560 + 30 * Math.random(), y - 220);
                                    fireBlock(x + 560 + 30 * Math.random(), y - 240);
                                }
                            }
                        )
                        spawn.randomMobPositions.push(...[
                            [x + 1600, y + -425],
                            [x + 1725, y + -1250],
                            [x + 1250, y + -1200],
                            [x + 300, y + -1200],
                            [x + 800, y + -125],
                        ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                        let pick = spawn.pickList[Math.floor(Math.random() * spawn.pickList.length)];
                        spawn[pick](x + 1275, y + -150, 90 + Math.random() * 40); //one extra large mob
                    }
                },
                (x = offset.x, y = offset.y) => { //fire an "ammo clip" of blocks
                    if (!isDoorLeft && isDoorRight) { //flipped, entering from the right
                        powerUps.spawnStartingPowerUps(x + 2000 - 1650, y + -400);
                        spawn.mapRect(x + 2000 - 1575 - 25, y + -625, 25, 375); //wall on top of wall
                        spawn.mapRect(x + 2000 - 1575 - 25, y + -1325, 25, 525); //wall on top of wall
                        spawn.mapRect(x + 2000 - 1525 - 250, y + -350, 250, 450); //wall
                        spawn.mapRect(x + 2000 - 175 - 370, y + -200, 370, 100); //gun
                        spawn.mapRect(x + 2000 - 530 - 25, y + -190, 25, 80);
                        spawn.mapRect(x + 2000 - 545 - 10, y + -770, 10, 325); //block loader for gun //walls
                        spawn.mapRect(x + 2000 - 620 - 10, y + -770, 10, 325); //walls
                        spawn.mapRect(x + 2000 + 50 - 150, y + -425, 150, 50);
                        spawn.mapRect(x + 2000 - 175 - 370, y + -650, 370, 50);
                        spawn.mapRect(x + 2000 - 540 - 95, y + -460, 95, 15); //bottom that opens and closes
                        const bulletDoor = map[map.length - 1] //keep track of this body so it can be make non-collide later
                        for (let i = 0; i < 6; i++) spawn.bodyRect(x + 2000 - 60 - 555 + Math.floor(Math.random() * 10), y + -520 - 50 * i, 50, 50); //bullets for gun
                        spawn.bodyRect(x + 2000 - 250 - 40, y + -700, 40, 50); //extra bullets
                        spawn.bodyRect(x + 2000 - 350 - 30, y + -700, 30, 35);
                        spawn.bodyRect(x + 2000 - 425 - 40, y + -700, 40, 70);
                        const button = level.button(x + 2000 - 280 - 140, y - 200) //trigger for gun
                        button.isReadyToFire = true
                        doCustom.push(
                            () => {
                                ctx.fillStyle = "rgba(0,0,0,0.05)"; //"rgba(0,0,0,0.1)";
                                ctx.fillRect(x + 2000 - 200 - 325, y + -625, 325, 650);
                                button.query();
                                button.draw();
                                if (!button.isReadyToFire && button.isUp) {
                                    button.isReadyToFire = true
                                    bulletDoor.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet
                                } else if (button.isReadyToFire && !button.isUp) {
                                    button.isReadyToFire = false
                                    bulletDoor.collisionFilter.mask = 0 //cat.player | cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet
                                } else if (!button.isUp) {
                                    const bounds = {
                                        min: {
                                            x: x + 2000 - 580,
                                            y: y - 125
                                        },
                                        max: {
                                            x: x + 2000 - 530,
                                            y: y - 110
                                        }
                                    }
                                    const list = Matter.Query.region(body, bounds)
                                    for (let i = 0, len = list.length; i < len; i++) {
                                        Matter.Body.setVelocity(list[i], {
                                            x: -120,
                                            y: -5
                                        });
                                    }
                                    if (Matter.Query.region([player], bounds).length) {
                                        Matter.Body.setVelocity(player, {
                                            x: -100,
                                            y: -5
                                        });
                                    }
                                    ctx.fillStyle = `rgba(255,0,255,${0.2 + 0.7 * Math.random()})`
                                    ctx.fillRect(bounds.min.x, y - 185, 38, 70);
                                }
                            }
                        )
                        spawn.randomMobPositions.push(...[
                            [x + 2000 - 1600, y + -425],
                            [x + 2000 - 1725, y + -1250],
                            [x + 2000 - 1250, y + -1200],
                            [x + 2000 - 300, y + -1200],
                            [x + 2000 - 800, y + -125],
                        ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                        let pick = spawn.pickList[Math.floor(Math.random() * spawn.pickList.length)];
                        spawn[pick](x + 2000 - 1275, y + -150, 90 + Math.random() * 40); //one extra large mob
                    } else {
                        powerUps.spawnStartingPowerUps(x + 1650, y + -400);
                        spawn.mapRect(x + 1575, y + -625, 25, 375); //wall on top of wall
                        spawn.mapRect(x + 1575, y + -1325, 25, 525); //wall on top of wall
                        spawn.mapRect(x + 1525, y + -350, 250, 450); //wall
                        spawn.mapRect(x + 175, y + -200, 370, 100); //gun
                        spawn.mapRect(x + 530, y + -190, 25, 80);
                        spawn.mapRect(x + 545, y + -770, 10, 325); //block loader for gun //walls
                        spawn.mapRect(x + 620, y + -770, 10, 325); //walls
                        spawn.mapRect(x - 50, y + -425, 150, 50);
                        spawn.mapRect(x + 175, y + -650, 370, 50);
                        spawn.mapRect(x + 540, y + -460, 95, 15); //bottom that opens and closes
                        const bulletDoor = map[map.length - 1] //keep track of this body so it can be make non-collide later
                        for (let i = 0; i < 6; i++) spawn.bodyRect(x + 555 + Math.floor(Math.random() * 10), y + -520 - 50 * i, 50, 50); //bullets for gun
                        spawn.bodyRect(x + 250, y + -700, 40, 50); //extra bullets
                        spawn.bodyRect(x + 350, y + -700, 30, 35);
                        spawn.bodyRect(x + 425, y + -700, 40, 70);
                        const button = level.button(x + 280, y - 200) //trigger for gun
                        button.isReadyToFire = true
                        doCustom.push(
                            () => {
                                ctx.fillStyle = "rgba(0,0,0,0.05)"; //"rgba(0,0,0,0.1)";
                                ctx.fillRect(x + 200, y + -625, 325, 650);
                                button.query();
                                button.draw();
                                if (!button.isReadyToFire && button.isUp) {
                                    button.isReadyToFire = true
                                    bulletDoor.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet
                                } else if (button.isReadyToFire && !button.isUp) {
                                    button.isReadyToFire = false
                                    bulletDoor.collisionFilter.mask = 0 //cat.player | cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet
                                } else if (!button.isUp) {
                                    const bounds = {
                                        min: {
                                            x: x + 530,
                                            y: y - 125
                                        },
                                        max: {
                                            x: x + 580,
                                            y: y - 110
                                        }
                                    }
                                    const list = Matter.Query.region(body, bounds)
                                    for (let i = 0, len = list.length; i < len; i++) {
                                        Matter.Body.setVelocity(list[i], {
                                            x: 120,
                                            y: -5
                                        });
                                    }
                                    if (Matter.Query.region([player], bounds).length) {
                                        Matter.Body.setVelocity(player, {
                                            x: 100,
                                            y: -5
                                        });
                                    }
                                    ctx.fillStyle = `rgba(255,0,255,${0.2 + 0.7 * Math.random()})`
                                    ctx.fillRect(bounds.min.x, y - 185, 38, 70);
                                }
                            }
                        )
                        spawn.randomMobPositions.push(...[
                            [x + 1600, y + -425],
                            [x + 1725, y + -1250],
                            [x + 1250, y + -1200],
                            [x + 300, y + -1200],
                            [x + 800, y + -125],
                        ].map(([x, y, isSmall = false]) => ({ x, y, isSmall })))
                        let pick = spawn.pickList[Math.floor(Math.random() * spawn.pickList.length)];
                        spawn[pick](x + 1275, y + -150, 90 + Math.random() * 40); //one extra large mob
                    }
                }
            ]
            lootOptions = [ //has some power up reward //field, ammo, research, gun
                (x = offset.x, y = offset.y) => {
                    spawn.mapRect(x + 1925, y + -325, 125, 150); //4 wall ledges
                    spawn.mapRect(x + 1925, y + -865, 125, 150); //4 wall ledges
                    spawn.mapRect(x + -50, y + -325, 125, 150); //4 wall ledges
                    spawn.mapRect(x + -50, y + -865, 125, 150); //4 wall ledges
                    spawn.mapRect(x + 1700, y + -500, 200, 25);
                    spawn.mapRect(x + 75, y + -500, 200, 25);

                    let chamberY = -650
                    if (Math.random() > 0.5) { //upper chamber
                        chamberY = -650 - 640
                        spawn.mapRect(x + 550, y + -10 - 640, 900, 25); //raised floor
                        spawn.mapRect(x + 450, y + -20 - 640, 1100, 25);
                        spawn.mapRect(x + 450, y + -675 - 640, 1100, 25); //chamber ceiling
                        powerUps.spawn(x + 998, y - 333 - 640, "tech", false);
                        spawn.mapVertex(x + 1000, y + -0, "575 0  -575 0  -450 -100  450 -100"); //base
                    } else { //lower chamber
                        spawn.mapRect(x + 400, y + -10, 1200, 50); //raised floor
                        spawn.mapRect(x + 450, y + -20, 1100, 50);
                        spawn.mapRect(x + 450, y + -675, 1100, 25); //chamber ceiling
                        spawn.mapRect(x + 550, y + -685, 900, 25);
                        powerUps.spawn(x + 998, y - 333, "tech", false);
                    }
                    const powerUp1 = powerUp[powerUp.length - 1]
                    if (powerUp1) powerUp1.holdPosition = { x: powerUp1.position.x, y: powerUp1.position.y }
                    let isSpawnedMobs = false
                    doCustom.push(
                        () => {
                            ctx.fillStyle = "#e4e4e9" //"rgba(255,255,255,1)";
                            ctx.fillRect(x + 450, y + chamberY, 1100, 650); //chamber background
                            // if (!isInRoom && m.pos.x > x - 100 && m.pos.x < x + 2000 && m.pos.y > y - 1300 && m.pos.y < y) { //is player inside this room?
                            //     isInRoom = true
                            // } else
                            if (powerUp1 && powerUp1.velocity.y !== 0) { //don't run this code if power up is gone //hack:  powerUp1.velocity.y !== 0 seems to only be true if the power up doesn't exist and is no longer being affected by gravity
                                ctx.strokeStyle = "#f0f"
                                ctx.lineWidth = 2;
                                if (Vector.magnitudeSquared(Vector.sub(m.pos, powerUp1.position)) < 90000) { //zone radius is 300
                                    //damage player and drain energy
                                    if (m.immuneCycle < m.cycle) {
                                        if (m.energy < 0.02) {
                                            //push out
                                            // const force = Vector.mult(Vector.normalise(Vector.sub(player.position, powerUp1.position)), 0.02 * player.mass)
                                            // player.force.x += force.x
                                            // player.force.y += force.y
                                            player.force.x += (player.position.x > powerUp1.position.x) ? 0.02 * player.mass : - 0.02 * player.mass

                                        } else {
                                            m.energy -= 0.01
                                            //friction
                                            Matter.Body.setVelocity(player, {
                                                x: player.velocity.x * 0.45,
                                                y: player.velocity.y * 0.98
                                            });
                                        }
                                    }

                                    //draw electricity going towards player
                                    const unit = Vector.normalise(Vector.sub(m.pos, powerUp1.position))
                                    let xElec = powerUp1.position.x + 40 * unit.x;
                                    let yElec = powerUp1.position.y + 40 * unit.y;
                                    ctx.beginPath();
                                    ctx.moveTo(xElec, yElec);
                                    const step = 40
                                    for (let i = 0; i < 6; i++) {
                                        xElec += step * (unit.x + 1.5 * (Math.random() - 0.5))
                                        yElec += step * (unit.y + 1.5 * (Math.random() - 0.5))
                                        ctx.lineTo(xElec, yElec);
                                    }
                                } else {
                                    //draw electricity going in random directions
                                    const angle = Math.random() * 2 * Math.PI
                                    const Dx = Math.cos(angle);
                                    const Dy = Math.sin(angle);
                                    let xElec = powerUp1.position.x + 40 * Dx;
                                    let yElec = powerUp1.position.y + 40 * Dy;
                                    ctx.beginPath();
                                    ctx.moveTo(xElec, yElec);
                                    const step = 40
                                    for (let i = 0; i < 6; i++) {
                                        xElec += step * (Dx + 1.5 * (Math.random() - 0.5))
                                        yElec += step * (Dy + 1.5 * (Math.random() - 0.5))
                                        ctx.lineTo(xElec, yElec);
                                    }
                                }
                                ctx.lineWidth = 2 * Math.random();
                                ctx.stroke(); //draw electricity

                                ctx.beginPath(); //outline damage zone
                                ctx.arc(powerUp1.position.x, powerUp1.position.y, 300, 0, 2 * Math.PI);
                                ctx.stroke();
                                //float power up in the air
                                Matter.Body.setPosition(powerUp1, {
                                    x: powerUp1.holdPosition.x + 4 * Math.random(), //1300 -2
                                    y: powerUp1.holdPosition.y + 4 * Math.random() //335 -2
                                });
                                Matter.Body.setVelocity(powerUp1, { x: 0, y: 0 });
                            } else if (!isSpawnedMobs) {
                                isSpawnedMobs = true
                                if (chamberY === -650) { //lower chamber
                                    spawn.randomMobPositions = [
                                        [x + 250, y + -650],
                                        [x + 1825, y + -600],
                                    ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
                                    spawn.randomMobFromArray()
                                    spawn.randomGroup(x + 275, y + -1050, mobSpawnChance);
                                    spawn.randomGroup(x + 675, y + -975, mobSpawnChance);
                                    spawn.randomGroup(x + 1225, y + -975, Infinity);
                                } else { //upper chamber
                                    spawn.randomMobPositions = [
                                        [x + 250, y + -650],
                                        [x + 1800, y + -625],
                                    ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
                                    spawn.randomMobFromArray()
                                    spawn.randomGroup(x + 300, y + -300, mobSpawnChance);
                                    spawn.randomGroup(x + 650, y + -275, mobSpawnChance);
                                    spawn.randomGroup(x + 1125, y + -300, Infinity);
                                }
                            }
                        }
                    )
                }
            ]
            upDownOptions = [ //extra tall vertical section 3000x3000  //this is where the level boss is
                (x = offset.x, y = offset.y) => { //mover
                    const button = level.button(x + 935, y + 0)
                    button.isUp = true
                    doCustomTopLayer.push(
                        () => {
                            button.draw();
                            if (button.isUp) {
                                button.query();
                                if (!button.isUp) {
                                    const mapStartingLength = map.length //track this so you know how many you added when running addMapToLevelInProgress
                                    addMapToLevelInProgress = (who) => { //adds new map elements to the level while the level is already running  //don't forget to run simulation.draw.setPaths() after you all the elements so they show up visually
                                        who.collisionFilter.category = cat.map;
                                        who.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet;
                                        Matter.Body.setStatic(who, true); //make static
                                        Composite.add(engine.world, who); //add to world
                                    }
                                    //map elements go here
                                    //box around portals
                                    spawn.mapRect(x + -50, y + -2700, 150, 110);
                                    spawn.mapRect(x + -50, y + -2440, 150, 25);
                                    spawn.mapRect(x + 1900, y + -2715, 150, 550);
                                    spawn.mapRect(x + 1900, y + -2015, 150, 50);
                                    spawn.mapRect(x + 1900, y + -1115, 150, 150);
                                    spawn.mapRect(x + 1900, y + -815, 150, 50);
                                    spawn.mapRect(x + -50, y + -340, 150, 50);
                                    // spawn.mapRect(x + -50, y + -640, 150, 150);
                                    spawn.mapRect(x + 1975, y - 1015, 50, 225);
                                    spawn.mapRect(x + 1975, y - 2190, 50, 200);
                                    spawn.mapRect(x + -25, y - 2615, 50, 200);
                                    spawn.mapRect(x + -25, y - 515, 75, 200);

                                    //ledge to get to upper left door
                                    // spawn.mapRect(x + -50, y - 1400, 100, 25);
                                    spawn.mapRect(x + -25, y - 1075, 250, 25);
                                    spawn.mapRect(x + -50, y - 1075, 150, 590);


                                    const rampSpeed = 8 //+ Math.floor(4 * Math.random())
                                    const mover4 = level.mover(x, y + -2425, 1000, 50, rampSpeed)
                                    const mover3 = level.mover(x + 1000, y + -2000, 1000, 50, rampSpeed)
                                    const mover2 = level.mover(x + 1000, y + -800, 1000, 50, -rampSpeed)
                                    const mover1 = level.mover(x, y + -325, 1000, 50, -rampSpeed)
                                    const portal1 = level.portal({
                                        x: x + 125,
                                        y: y - 415
                                    }, 2 * Math.PI, { //right
                                        x: x + 125,
                                        y: y - 2515
                                    }, 2 * Math.PI, level.portalExit.launch, level.portalExit.launch) //right

                                    const portal2 = level.portal({
                                        x: x + 1875,
                                        y: y - 890
                                    }, Math.PI, { //left
                                        x: x + 1875,
                                        y: y - 2090
                                    }, Math.PI, level.portalExit.straight, level.portalExit.straight) //left

                                    doCustom.push(() => {
                                        portal1.query()
                                        portal2.query()
                                        mover1.push();
                                        mover2.push();
                                        mover3.push();
                                        mover4.push();
                                    })
                                    doCustomTopLayer.push(() => {
                                        portal1.draw();
                                        portal2.draw();
                                        mover1.draw();
                                        mover2.draw();
                                        mover3.draw();
                                        mover4.draw();
                                    })
                                    for (let i = 0, numberOfMapElementsAdded = map.length - mapStartingLength; i < numberOfMapElementsAdded; i++) addMapToLevelInProgress(map[map.length - 1 - i])
                                    simulation.draw.setPaths() //update map graphics

                                    //blocks that ride the movers and portals
                                    spawn.bodyRect(x + 175, y + -2525, 50, 75);
                                    spawn.bodyRect(x + 300, y + -2525, 50, 50);
                                    spawn.bodyRect(x + 500, y + -2525, 80, 75);

                                    //mobs go here
                                    spawn.randomMobPositions = [
                                        [x + 175, y + -125],
                                        [x + 1775, y + -125],
                                        // [x + 1750, y + -525],
                                        [x + 225, y + -1000],
                                        [x + 1675, y + -1075],
                                        // [x + 1575, y + -2450],
                                        [x + 425, y + -1850],
                                        [x + 1425, y + -1200],
                                        [x + 350, y + -1000],
                                    ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
                                    spawn.randomMobFromArray()
                                    spawn.randomLevelBoss(x + 475, y + -1475);
                                    spawn.secondaryBossChance(x + 1425, y + -1425);
                                }
                            }
                        }
                    )
                },
                (x = offset.x, y = offset.y) => { //hopBoss2
                    const button = level.button(x + 935, y + 0)
                    button.isUp = true
                    // spawn.mapVertex(x + 5, y + -1318, "0 0  0 -250  125 -250"); //left ledges
                    // spawn.mapVertex(x + 1995, y + -1318, "0 0  0 -250  -125 -250"); // right ledges
                    doCustomTopLayer.push(
                        () => {
                            button.draw();
                            if (button.isUp) {
                                button.query();
                                if (!button.isUp) {
                                    const mapStartingLength = map.length //track this so you know how many you added when running addMapToLevelInProgress
                                    addMapToLevelInProgress = (who) => { //adds new map elements to the level while the level is already running  //don't forget to run simulation.draw.setPaths() after you all the elements so they show up visually
                                        who.collisionFilter.category = cat.map;
                                        who.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet;
                                        Matter.Body.setStatic(who, true); //make static
                                        Composite.add(engine.world, who); //add to world
                                    }
                                    //map elements go here
                                    spawn.mapRect(x + 150, y + -1400, 750, 50);
                                    spawn.mapRect(x + 1100, y + -1400, 750, 50);
                                    spawn.mapRect(x + 1825, y + -1050, 200, 50);
                                    spawn.mapRect(x + -25, y + -1050, 200, 50);
                                    spawn.mapRect(x + 1825, y + -325, 200, 50);
                                    spawn.mapRect(x + -25, y + -325, 200, 50);
                                    spawn.mapRect(x + 275, y + -700, 525, 50);
                                    spawn.mapRect(x + 1200, y + -700, 525, 50);
                                    spawn.mapRect(x + -25, y + -1400, 125, 1125); //side walls
                                    spawn.mapRect(x + 1900, y + -1400, 150, 1125);
                                    spawn.mapRect(x + 1900, y + -2700, 125, 1000);
                                    spawn.mapRect(x + -50, y + -2725, 150, 1025);
                                    spawn.mapRect(x + -25, y + -1750, 450, 50);
                                    spawn.mapRect(x + 1575, y + -1750, 450, 50);
                                    spawn.mapRect(x + 525, y + -1750, 950, 50);
                                    for (let i = 0, numberOfMapElementsAdded = map.length - mapStartingLength; i < numberOfMapElementsAdded; i++) addMapToLevelInProgress(map[map.length - 1 - i])
                                    simulation.draw.setPaths() //update map graphics
                                    //mobs go here
                                    powerUps.spawn(x + 50, y - 1525, "ammo");
                                    powerUps.spawn(x + 1950, y - 1525, "ammo");
                                    powerUps.spawn(x + 1900, y - 1525, "ammo");
                                    if (simulation.difficultyMode > 1 || level.levelsCleared > 1) {
                                        spawn.hopMotherBoss(x + 800, y + -2200)
                                    } else {
                                        powerUps.spawnBossPowerUp(2800, -1400, false)
                                    }
                                    for (let i = 0; i < 4; ++i) spawn.hopBullet(x + 150 + 750 * Math.random(), y + -1600)
                                    for (let i = 0; i < 4; ++i) spawn.hopBullet(x + 1100 + 750 * Math.random(), y + -1600)
                                    //hop mobs from this level's tier: T1 hopper, T2 hopperBaby, T3 hopMother, T4 hopsploder
                                    //never starters, and a third of them are one tier higher, up to T4
                                    const hopTier = Math.max(1, spawn.mobTierSpawnOrder[Math.min(level.levelsCleared, 13)])
                                    const hopSpots = [[1550, -775], [500, -775], [500, -2200], [1100, -2200], [1400, -775], [550, -775], [525, -1475], [1550, -1500]]
                                    hopSpots.forEach(([dx, dy], i) => spawn.randomMobByLevelsCleared(x + dx, y + dy, "hop", Math.min(4, hopTier + (i % 3 === 0 ? 1 : 0))))
                                }
                            }
                        }
                    )
                },
                (x = offset.x, y = offset.y) => {
                    // const toggle = level.toggle(x + 950, y + 0, false, true) //    toggle(x, y, isOn = false, isLockOn = false) {
                    // toggle.isAddedElements = false

                    const button = level.button(x + 935, y + 0)
                    button.isUp = true


                    spawn.mapVertex(x + 5, y + -1318, "0 0  0 -250  125 -250"); //left ledges
                    spawn.mapVertex(x + 1995, y + -1318, "0 0  0 -250  -125 -250"); // right ledges
                    doCustomTopLayer.push(
                        () => {
                            button.draw();
                            if (button.isUp) {
                                button.query();
                                if (!button.isUp) {
                                    // toggle.isAddedElements = true //only do this once
                                    addMapToLevelInProgress = (who) => { //adds new map elements to the level while the level is already running  //don't forget to run simulation.draw.setPaths() after you all  the elements so they show up visually
                                        who.collisionFilter.category = cat.map;
                                        who.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet;
                                        Matter.Body.setStatic(who, true); //make static
                                        Composite.add(engine.world, who); //add to world
                                    }
                                    let r = 150
                                    let hexagon = `${r} 0   ${r * Math.cos(5.236)} ${r * Math.sin(5.236)}    ${r * Math.cos(4.189)} ${r * Math.sin(4.189)}     ${-r} 0     ${r * Math.cos(2.0944)} ${r * Math.sin(2.0944)}      ${r * Math.cos(1.0472)} ${r * Math.sin(1.0472)}  `
                                    //450 horizontal spread //  -130-130-130 = 390 vertical
                                    if (Math.random() < 0.5) {
                                        spawn.mapVertex(x + 775, y + -260, hexagon);
                                        spawn.mapVertex(x + 1225, y + -260, hexagon);

                                        spawn.mapVertex(x + 550, y + -650, hexagon);
                                        spawn.mapVertex(x + 1000, y + -650, hexagon);
                                        spawn.mapVertex(x + 1450, y + -650, hexagon);

                                        spawn.mapVertex(x + 325, y + -1040, hexagon);
                                        spawn.mapVertex(x + 775, y + -1040, hexagon);
                                        spawn.mapVertex(x + 1225, y + -1040, hexagon);
                                        spawn.mapVertex(x + 1675, y + -1040, hexagon);

                                        spawn.mapVertex(x + 550, y + -1430, hexagon);
                                        spawn.mapVertex(x + 1000, y + -1430, hexagon);
                                        spawn.mapVertex(x + 1450, y + -1430, hexagon);

                                        const numberOfMapElementsAdded = 12
                                        for (let i = 0; i < numberOfMapElementsAdded; i++) addMapToLevelInProgress(map[map.length - 1 - i])
                                        spawn.randomMobPositions = [
                                            [x + 225, y + -1775],
                                            [x + 700, y + -1750],
                                            [x + 1175, y + -1725],
                                            [x + 1700, y + -1700],
                                            [x + 1750, y + -250],
                                            [x + 125, y + -250],
                                        ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
                                        spawn.randomMobFromArray()
                                    } else {
                                        spawn.mapVertex(x + 775, y + -260, hexagon);
                                        spawn.mapVertex(x + 1225, y + -260, hexagon);

                                        spawn.mapVertex(x + 550, y + -650, hexagon);
                                        spawn.mapVertex(x + 1000, y + -650, hexagon);
                                        spawn.mapVertex(x + 1450, y + -650, hexagon);

                                        spawn.mapVertex(x + 775, y + -1040, hexagon);
                                        spawn.mapVertex(x + 1225, y + -1040, hexagon);

                                        spawn.mapVertex(x + 550, y + -1430, hexagon);
                                        spawn.mapVertex(x + 1000, y + -1430, hexagon);
                                        spawn.mapVertex(x + 1450, y + -1430, hexagon);

                                        spawn.mapVertex(x + 775, y + -1820, hexagon);
                                        spawn.mapVertex(x + 1225, y + -1820, hexagon);
                                        const numberOfMapElementsAdded = 12
                                        for (let i = 0; i < numberOfMapElementsAdded; i++) addMapToLevelInProgress(map[map.length - 1 - i])

                                        spawn.randomMobPositions = [
                                            [x + 225, y + -1025],
                                            [x + 250, y + -1025],
                                            [x + 200, y + -675],
                                            [x + 225, y + -200],
                                            [x + 1750, y + -1075],
                                            [x + 1700, y + -650],
                                            [x + 1725, y + -650],
                                            [x + 1675, y + -175],
                                        ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
                                        spawn.randomMobFromArray()
                                    }
                                    simulation.draw.setPaths() //update map graphics
                                    spawn.randomGroup(x + 300, y + -2200);
                                    spawn.randomGroup(x + 1625, y + -2200);
                                    spawn.randomLevelBoss(x + 700, y + -2300);
                                    spawn.secondaryBossChance(x + 1250, y + -2300)
                                }
                            }
                        }
                    )
                },
                (x = offset.x, y = offset.y) => {
                    // const toggle = level.toggle(x + 950, y + 0, false, true) //    toggle(x, y, isOn = false, isLockOn = false) {
                    // toggle.isAddedElements = false
                    const button = level.button(x + 935, y + 0)
                    button.isUp = true
                    //left ledges
                    spawn.mapVertex(x + 5, y + -1868, "0 0  0 -250  125 -250");
                    spawn.mapVertex(x + 5, y + -1318, "0 0  0 -250  125 -250"); //door
                    spawn.mapVertex(x + 5, y + -768, "0 0  0 -250  125 -250");
                    // right ledges
                    spawn.mapVertex(x + 2000, y + -1868, "0 0  0 -250  -125 -250");
                    spawn.mapVertex(x + 2000, y + -1318, "0 0  0 -250  -125 -250"); //door
                    spawn.mapVertex(x + 2000, y + -768, "0 0  0 -250  -125 -250");

                    doCustomTopLayer.push(
                        () => {
                            button.draw();
                            if (button.isUp) {
                                button.query();
                                if (!button.isUp) {
                                    addMapToLevelInProgress = (who) => { //adds new map elements to the level while the level is already running  //don't forget to run simulation.draw.setPaths() after you all  the elements so they show up visually
                                        who.collisionFilter.category = cat.map;
                                        who.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet;
                                        Matter.Body.setStatic(who, true); //make static
                                        Composite.add(engine.world, who); //add to world
                                    }
                                    //right side hexagons
                                    let r = 300
                                    let hexagon = `${r} 0   ${r * Math.cos(5.236)} ${r * Math.sin(5.236)}    ${r * Math.cos(4.189)} ${r * Math.sin(4.189)}     ${-r} 0     ${r * Math.cos(2.0944)} ${r * Math.sin(2.0944)}      ${r * Math.cos(1.0472)} ${r * Math.sin(1.0472)}  `
                                    spawn.mapVertex(x + 1640, y + -365, hexagon);
                                    // r = 275
                                    // let hexagonHalf = `${r} 0   ${r*Math.cos(5.236)} ${r*Math.sin(5.236)}    ${r*Math.cos(4.189)} ${r*Math.sin(4.189)}     ${-r} 0 `
                                    // spawn.mapVertex(x + 2300, y + -75, hexagonHalf);
                                    r = 150
                                    const hexagon150 = `${r} 0   ${r * Math.cos(5.236)} ${r * Math.sin(5.236)}    ${r * Math.cos(4.189)} ${r * Math.sin(4.189)}     ${-r} 0     ${r * Math.cos(2.0944)} ${r * Math.sin(2.0944)}      ${r * Math.cos(1.0472)} ${r * Math.sin(1.0472)}  `
                                    // spawn.mapVertex(x + 1750, y + -550, hexagon150);
                                    spawn.mapVertex(x + 1750, y + -1100, hexagon150);
                                    spawn.mapVertex(x + 1750, y + -1650, hexagon150);
                                    spawn.mapVertex(x + 1750, y + -2200, hexagon150);

                                    //left side
                                    r = 350
                                    let hexagonHalf = `${r} 0   ${r * Math.cos(5.236)} ${r * Math.sin(5.236)}    ${r * Math.cos(4.189)} ${r * Math.sin(4.189)}     ${-r} 0 `
                                    spawn.mapVertex(x + 425, y + -90, hexagonHalf);

                                    spawn.mapVertex(x + 850, y + -500, hexagon150);
                                    spawn.mapVertex(x + 550, y + -850, hexagon150);
                                    spawn.mapVertex(x + 250, y + -1200, hexagon150);
                                    spawn.mapVertex(x + 250, y + -1700, hexagon150);
                                    spawn.mapVertex(x + 725, y + -1950, hexagon150);
                                    spawn.mapVertex(x + 1200, y + -2200, hexagon150);
                                    const numberOfMapElementsAdded = 11
                                    for (let i = 0; i < numberOfMapElementsAdded; i++) addMapToLevelInProgress(map[map.length - 1 - i])

                                    spawn.randomMobPositions = [
                                        [x + 1050, y + -1500],
                                        [x + 1075, y + -1500],
                                        [x + 325, y + -550],
                                        [x + 800, y + -925],
                                        [x + 1400, y + -1250],
                                        [x + 1325, y + -1725],
                                        [x + 1350, y + -1725],
                                        [x + 575, y + -1375],
                                        [x + 225, y + -2275],
                                        [x + 875, y + -2450],
                                        [x + 1550, y + -2525],
                                        [x + 1525, y + -2525],
                                    ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
                                    spawn.randomMobFromArray()
                                    spawn.randomLevelBoss(x + 1075, y + -1500);
                                    spawn.secondaryBossChance(x + 1200, y + -1000)
                                    simulation.draw.setPaths() //update map graphics
                                }
                            }
                        }
                    )
                },
            ]
            //pick which type of room spawns
            enter = enterOptions[Math.floor(Math.random() * enterOptions.length)];
            exit = exitOptions[Math.floor(Math.random() * exitOptions.length)];
            empty = emptyOptions[Math.floor(Math.random() * emptyOptions.length)];
            loot = lootOptions[Math.floor(Math.random() * lootOptions.length)];
            upDown = upDownOptions[Math.floor(Math.random() * upDownOptions.length)];
            // upDown = upDownOptions[0] //controls what level spawns for map designing building //********************************* DO   !NOT!  RUN THIS LINE IN THE FINAL VERSION ***************************************
            //3x2:  4 short rooms (3000x1500),  1 double tall room (3000x3000)
            //rooms
            let rooms = ["exit", "loot", "enter", "empty"]
            seededShuffle(rooms, Math.random);
            //look... you and I both know there is a better way to do this, but it works so I'm gonna focus on other things
            while ( //makes sure that the exit and entrance aren't both on the same floor
                (rooms[0] === "enter" && rooms[2] === "exit") ||
                (rooms[2] === "enter" && rooms[0] === "exit") ||
                (rooms[1] === "enter" && rooms[3] === "exit") ||
                (rooms[3] === "enter" && rooms[1] === "exit")
            ) seededShuffle(rooms, Math.random);
            for (let i = 0; i < rooms.length; i++) {
                if (rooms[i] === "enter") rooms[i] = enter
                if (rooms[i] === "exit") rooms[i] = exit
                if (rooms[i] === "empty") rooms[i] = empty
                if (rooms[i] === "loot") rooms[i] = loot
            }
            // rooms = [enter, exit, loot, empty, ] //controls what level spawns for map designing building //********************************* DO   !NOT!  RUN THIS LINE IN THE FINAL VERSION ***************************************

            outline = (isLower = true) => {
                spawn.mapRect(offset.x - 100, offset.y - 1400, 2100, 100); //ceiling
                if (isLower) spawn.mapRect(offset.x - 100, offset.y, 2200, 100); //only draw floor if on the lower level
                if (!isDoorLeft) spawn.mapRect(offset.x - 100, offset.y - 1400, 100, 1500); //left wall
                if (isDoorRight) { //if door only add wall on right side
                    spawn.mapRect(offset.x + 2000, offset.y - 1400, 100, 1225); //right wall
                    spawn.mapRect(offset.x + 2000, offset.y - 10, 100, 20); //right doorstep
                    const doorWidth = 15 + Math.floor(100 * Math.random() * Math.random())
                    spawn.bodyRect(offset.x + 2050 - doorWidth / 2, offset.y - 175, doorWidth, 165); //block door
                } else {
                    spawn.mapRect(offset.x + 2000, offset.y - 1400, 100, 1500); //right wall
                }
            }
            outlineUpDown = () => {
                spawn.mapRect(offset.x - 100, offset.y + 0, 2100, 100); //floor
                spawn.mapRect(offset.x - 100, offset.y - 2800, 2100, 100); //ceiling
                if (!isDoorLeft) spawn.mapRect(offset.x - 100, offset.y - 2800, 100, 2900); //left wall
                if (isDoorRight) { //if door only add wall on right side
                    //upper door
                    spawn.mapRect(offset.x + 2000, offset.y - 2800, 100, 1225); //right wall
                    spawn.mapRect(offset.x + 2000, offset.y - 1410, 100, 20); //right doorstep
                    const doorWidth = 15 + Math.floor(100 * Math.random() * Math.random())
                    spawn.bodyRect(offset.x + 2050 - doorWidth / 2, offset.y - 1575, doorWidth, 165); //block door
                    //lower door
                    spawn.mapRect(offset.x + 2000, offset.y - 1400, 100, 1225); //right wall
                    spawn.mapRect(offset.x + 2000, offset.y - 10, 100, 20); //right doorstep
                    const doorWidth2 = 15 + Math.floor(100 * Math.random() * Math.random())
                    spawn.bodyRect(offset.x + 2050 - doorWidth2 / 2, offset.y - 175, doorWidth2, 165); //block door
                } else {
                    spawn.mapRect(offset.x + 2000, offset.y - 2800, 100, 2900); //right wall
                }
            }

            let columns = [
                () => {
                    offset.y = 0
                    outlineUpDown()
                    upDown()
                },
                () => {
                    offset.y = 0
                    outline()
                    rooms[0]()

                    offset.y = -1400
                    outline(false)
                    rooms[1]()
                },
                () => {
                    offset.y = 0
                    outline()
                    rooms[2]()

                    offset.y = -1400
                    outline(false)
                    rooms[3]()
                },
            ]
            seededShuffle(columns, Math.random);
            for (let i = 0; i < 3; i++) {
                if (i === 0) {
                    isDoorLeft = false
                    isDoorRight = true
                } else if (i === 1) {
                    isDoorLeft = true
                    isDoorRight = true
                } else {
                    isDoorLeft = true
                    isDoorRight = false
                }
                offset.x = i * 2100
                columns[i]()
            }
            //thick outer walls so fast things can't slip out of the map
            spawn.mapRect(-1600, -4300, 1600, 5900); //left map wall
            spawn.mapRect(6200, -4300, 1600, 5900); //right map wall
            spawn.mapRect(-1600, -4300, 9400, 1600); //map ceiling
            spawn.mapRect(-1600, 0, 9400, 1600); //floor
            spawn.randomMobFromArray()
            level.custom = () => {
                for (let i = 0, len = doCustom.length; i < len; i++) doCustom[i]() //runs all the active code from each room
                level.exit.drawAndCheck();

                level.enter.draw();
            };
            level.customTopLayer = () => {
                for (let i = 0, len = doCustomTopLayer.length; i < len; i++) doCustomTopLayer[i]() //runs all the active code from each room
            };
            powerUps.addResearchToLevel() //needs to run after mobs are spawned
        },
        pavilion() {
            if (simulation.isHorizontalFlipped) {
                level.announceText(900, 300, true)
            } else {
                level.announceText(-900, 300, true)
            }

            level.announceMobTypes()
            level.fallMode = "start";
            const vanish = []
            level.exit.x = -850;
            level.exit.y = -1475;
            level.exit.bottomOffset = 25;
            level.setPosToSpawn(-900, 225); //normal spawn
            spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20);
            level.defaultZoom = 1500
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "#dcdcde";
            // spawn.debris(-150, -775, 1425, 3); //16 debris per level
            // spawn.debris(1525, -25, 950, 3); //16 debris per level
            // spawn.debris(-650, -2100, 575, 2); //16 debris per level
            powerUps.chooseRandomPowerUp(2075, -1525);
            powerUps.chooseRandomPowerUp(2550, -1825);
            powerUps.chooseRandomPowerUp(1975, 250);
            //bottom floor
            //entrance
            spawn.mapRect(-200, -750, 1500, 100);
            // spawn.mapRect(-575, 0, 2150, 500);
            spawn.mapRect(-575, 0, 2150, 165);
            const mover = level.mover(-525, 270, 2050, 75, 15 * (simulation.isHorizontalFlipped ? -1 : 1))
            spawn.bodyRect(-1050, -75, 75, 75);
            spawn.bodyRect(-573, 170, 30, 105);

            // spawn.mapRect(-1275, 275, 875, 225);
            spawn.mapRect(-1300, 275, 4025, 3300);
            // spawn.mapRect(-1275, 275, 3975, 225);
            spawn.mapRect(-1050, 0, 325, 50);
            spawn.mapRect(-775, 0, 50, 140);
            vanish.push(level.vanish(-725, 13, 150, 25))
            spawn.mapRect(-200, -750, 100, 600);
            vanish.push(level.vanish(-525, -150, 425, 150))
            vanish.push(level.vanish(-475, -300, 275, 150))
            vanish.push(level.vanish(-425, -450, 225, 150))
            vanish.push(level.vanish(-375, -600, 175, 150))
            vanish.push(level.vanish(-325, -750, 125, 150))
            spawn.mapRect(2475, -1800, 250, 2300);
            spawn.mapRect(1200, -750, 100, 450);
            spawn.mapRect(1200, -375, 250, 75);
            powerUps.spawnStartingPowerUps(768, -1850);
            spawn.mapRect(125, -10, 850, 50);
            spawn.mapRect(175, -20, 750, 50);
            spawn.bodyRect(1350, -175, 150, 175, 0.5);
            spawn.bodyRect(1350, -600, 125, 225, 0.2);

            spawn.bodyRect(1575, 50, 50, 225);
            vanish.push(level.vanish(1900, -25, 325, 25))
            vanish.push(level.vanish(1925, -375, 275, 25))
            vanish.push(level.vanish(1950, -725, 225, 25))
            vanish.push(level.vanish(1950, -1075, 225, 25))
            spawn.mapRect(1950, -1500, 225, 25);
            vanish.push(level.vanish(1350, -1075, 225, 25))
            vanish.push(level.vanish(1637, -1300, 225, 25))

            //middle floor
            spawn.bodyRect(215, -1175, 100, 100, 0.3);
            spawn.mapRect(-1300, -1800, 250, 2300);
            if (Math.random() < 0.5) {
                spawn.mapRect(500, -1350, 525, 425);
                spawn.mapRect(25, -1050, 300, 198);
            } else {
                spawn.mapRect(500, -1350, 525, 497);
                spawn.mapRect(25, -1050, 300, 150);
            }
            spawn.bodyRect(225, -850, 50, 100, 0.4);
            // spawn.mapRect(600, -1800, 325, 225);
            spawn.mapRect(650, -1800, 225, 225);
            vanish.push(level.vanish(600, -1575, 100, 225))
            vanish.push(level.vanish(825, -1575, 100, 225))

            spawn.bodyRect(1050, -1825, 250, 20, 0.2);

            vanish.push(level.vanish(1125, -1800, 625, 25))
            vanish.push(level.vanish(-50, -1800, 450, 25))
            //exit
            spawn.mapRect(-575, -1800, 50, 200);
            spawn.mapRect(-1050, -1800, 525, 75);
            spawn.mapRect(-1050, -1450, 700, 75);

            spawn.randomMobPositions = [
                [-1175, -1975],
                [275, -1500],
                [700, -1875],
                [2000, -800],
                [2600, -1850],
                [1425, -525],
                [2025, -1600],
                [1625, -1875],
                [-150, -1975],
                [900, -825, true],
                [1050, -50, true]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()
            spawn.randomGroup(750, -2150, -0.8)
            spawn.randomLevelBoss(2050, -2025)
            spawn.secondaryBossChance(100, -1500)
            //spawn.randomHigherTierMob(1232, -803)
            powerUps.addResearchToLevel() //needs to run after mobs are spawned

            if (simulation.isHorizontalFlipped) { //flip the map horizontally
                level.flipHorizontal(); //only flips map,body,mob,powerUp,cons,consBB, exit
                level.setPosToSpawn(900, 225); //normal spawn
                level.custom = () => {
                    ctx.fillStyle = "rgba(0, 10, 30, 0.04)"//"#d0d3d9"
                    ctx.fillRect(-2500, -1800, 3575, 2100);
                    ctx.fillStyle = "#c0c3c9"
                    ctx.fillRect(-2075, -1475, 25, 1800);
                    ctx.fillStyle = "#cff" //exit
                    ctx.fillRect(550, -1800, 525, 350)

                    level.exit.drawAndCheck();
                    level.enter.draw();
                    mover.push();
                };
                level.customTopLayer = () => {
                    mover.draw();
                    //shadow
                    ctx.fillStyle = "rgba(0,10,30,0.1)"
                    ctx.fillRect(-1450, -300, 150, 325);
                    ctx.fillRect(-1300, -650, 1500, 650)
                    ctx.fillRect(725, 50, 325, 225)
                    ctx.fillRect(-325, -950, 300, 225)
                    ctx.fillRect(-1025, -1000, 525, 275);
                    ctx.fillRect(-875, -1600, 225, 275);
                    ctx.fillStyle = simulation.draw.mapColor("rgba(68,68,68,0.93)")
                    ctx.fillRect(-1575, 150, 2150, 150);
                    for (let i = 0, len = vanish.length; i < len; i++) vanish[i].query()
                };

            } else {
                level.custom = () => {
                    ctx.fillStyle = "rgba(0, 10, 30, 0.04)"//"#d0d3d9"
                    ctx.fillRect(-1075, -1800, 3575, 2100);
                    ctx.fillStyle = "#c0c3c9"
                    ctx.fillRect(2050, -1475, 25, 1800);
                    ctx.fillStyle = "#cff" //exit
                    ctx.fillRect(-1050, -1800, 525, 350)

                    level.exit.drawAndCheck();
                    level.enter.draw();
                    mover.push();
                };
                level.customTopLayer = () => {
                    mover.draw();
                    //shadow
                    ctx.fillStyle = "rgba(0,10,30,0.1)"
                    ctx.fillRect(1300, -300, 150, 325);
                    ctx.fillRect(-200, -675, 1500, 700)
                    ctx.fillRect(500, -950, 525, 225);
                    ctx.fillRect(650, -1600, 225, 275);
                    ctx.fillRect(-1050, 50, 325, 225)
                    ctx.fillRect(25, -950, 300, 225)
                    ctx.fillStyle = simulation.draw.mapColor("rgba(68,68,68,0.93)")
                    ctx.fillRect(-575, 150, 2150, 150);
                    for (let i = 0, len = vanish.length; i < len; i++) vanish[i].query()
                };
            }
        },
        testChamber() {
            level.announceText(0, 20, true)
            level.announceMobTypes()
            level.setPosToSpawn(0, -50); //lower start
            level.exit.y = level.enter.y - 540;
            spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20);
            level.exit.x = level.enter.x;
            level.defaultZoom = 2200
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "#d0d5d5";
            color.map = "#444"
            spawn.mapRect(0, -1955, 175, 30);
            const removeIndex1 = map.length - 1 //so much work to catch blocks caught at the bottom of the vertical portals
            spawn.mapRect(1225, -1955, 175, 30);
            const removeIndex2 = map.length - 1 //so much work to catch blocks caught at the bottom of the vertical portals
            let portal, portal2, portal3
            // const hazard = level.hazard((simulation.isHorizontalFlipped ? -350 - 700 : 350), -2025, 700, 10, 0.4) //laser
            // const hazard2 = level.hazard((simulation.isHorizontalFlipped ? -1775 - 150 : 1775), -2550, 150, 10, 0.4) //laser
            // const hazard = level.laser({ x: (simulation.isHorizontalFlipped ? -350 - 700 : 350), y: -2025 }, { x: 700 + (simulation.isHorizontalFlipped ? -350 - 700 : 350), y: -2025 }) ////x, y, width, height, damage = 0.002)
            // const hazard2 = level.laser({ x: 145 + (simulation.isHorizontalFlipped ? -1775 - 150 : 1775), y: -2545 }, { x: (simulation.isHorizontalFlipped ? -1775 - 150 : 1775), y: -2545 }) ////x, y, width, height, damage = 0.002)
            let hazard, hazard2
            if (simulation.isHorizontalFlipped) {
                hazard = level.laser({ x: -360, y: -2020 }, { x: -1050, y: -2020 }) ////x, y, width, height, damage = 0.002)
                hazard2 = level.laser({ x: - 1920, y: -2545 }, { x: -1775, y: -2545 }) ////x, y, width, height, damage = 0.002)
            } else {
                hazard = level.laser({ x: 360, y: -2020 }, { x: 700 + 360, y: -2020 }) ////x, y, width, height, damage = 0.002)
                hazard2 = level.laser({ x: 145 + 1775, y: -2545 }, { x: 1775, y: -2545 }) ////x, y, width, height, damage = 0.002)
            }
            spawn.mapRect(340, -2032.5, 20, 25); //laser nose
            spawn.mapRect(1920, -2557.5, 20, 25); //laser nose
            const button = level.button(2100, -2600)
            const buttonDoor = level.button(600, -550)
            const door = level.door(312, -750, 25, 190, 185)

            level.custom = () => {
                if (!(m.cycle % 60)) { //so much work to catch blocks caught at the bottom of the vertical portals
                    let touching = Matter.Query.collides(map[removeIndex1], body)
                    if (touching.length) {
                        Matter.Composite.remove(engine.world, touching[0].bodyB);
                        for (let i = 0, len = body.length; i < len; i++) {
                            if (body[i].id === touching[0].bodyB.id) {
                                body.splice(i, 1);
                                break
                            }
                        }
                    }
                    touching = Matter.Query.collides(map[removeIndex2], body)
                    if (touching.length) {
                        Matter.Composite.remove(engine.world, touching[0].bodyB);
                        for (let i = 0, len = body.length; i < len; i++) {
                            if (body[i].id === touching[0].bodyB.id) {
                                body.splice(i, 1);
                                break
                            }
                        }
                    }
                }

                buttonDoor.query();
                buttonDoor.draw();
                if (buttonDoor.isUp) {
                    door.isClosing = true
                } else {
                    door.isClosing = false
                }
                door.openClose();

                portal.query()
                portal2.query()
                portal3.query()
                button.query();
                button.draw();

                ctx.fillStyle = "#d4f4f4"
                ctx.fillRect(-300, -1000, 650, 500)
                level.exit.drawAndCheck();

                level.enter.draw();
            };
            level.customTopLayer = () => {
                door.draw();
                if (!button.isUp) {
                    hazard.query();
                    hazard2.query();
                }

                portal.draw();
                portal2.draw();
                portal3.draw();
            };
            powerUps.spawnStartingPowerUps(-130, -1766);

            const powerUpPos = [{ //no debris on this level but 2 random spawn instead
                x: -150,
                y: -1775
            }, {
                x: 2400,
                y: -2650
            }, {
                x: -175,
                y: -1375
            }, {
                x: 1325,
                y: -150
            }];
            seededShuffle(powerUpPos, Math.random);
            powerUps.chooseRandomPowerUp(powerUpPos[0].x, powerUpPos[0].y);
            powerUps.chooseRandomPowerUp(powerUpPos[1].x, powerUpPos[1].y);
            //outer wall
            spawn.mapRect(2500, -3700, 1200, 3800); //right map wall
            spawn.mapRect(-1400, -3800, 1100, 3900); //left map wall
            spawn.mapRect(-1400, -4800, 5100, 1200); //map ceiling
            spawn.mapRect(-1400, 0, 5100, 1200); //floor
            //lower entrance /exit
            spawn.mapRect(300, -375, 50, 225);
            spawn.bodyRect(312, -150, 25, 140);
            spawn.mapRect(300, -10, 50, 50);
            spawn.mapVertex(1555, 0, "625 0   75 0   200 -100   500 -100"); //entrance ramp
            //upper entrance / exit
            spawn.mapRect(-400, -1050, 750, 50);
            spawn.mapRect(300, -1050, 50, 300);
            // spawn.bodyRect(312, -750, 25, 190);
            spawn.mapRect(300, -560, 50, 50);
            spawn.bodyRect(750, -725, 125, 125);
            spawn.mapRect(1150, -1050, 250, 575);
            spawn.mapRect(1725, -550, 50, 200); //walls around portal 3
            spawn.mapRect(1925, -550, 500, 200);
            spawn.mapRect(1750, -390, 200, 40);
            spawn.mapRect(-400, -550, 1800, 200);
            spawn.mapRect(-200, -1700, 150, 25); //platform above exit room
            spawn.mapRect(-200, -1325, 350, 25);
            //portal 3 angled
            spawn.mapRect(2425, -450, 100, 100);
            //portal 1 bottom
            spawn.mapRect(2290, -10, 375, 100);
            spawn.mapRect(2350, -20, 375, 100);
            spawn.mapRect(2410, -30, 375, 100);
            //portal 1 top
            spawn.mapRect(2290, -3010, 375, 50);
            spawn.mapRect(2350, -3020, 375, 50);
            spawn.mapRect(2410, -3030, 375, 50);
            spawn.mapRect(1400, -3000, 1300, 50); //floor
            spawn.mapRect(1750, -3050, 250, 75);
            spawn.mapRect(1400, -3625, 50, 200);
            spawn.mapRect(350, -3625, 50, 225);
            spawn.mapRect(350, -3260, 50, 60);
            spawn.mapRect(200, -3250, 1240, 50);
            spawn.mapRect(1400, -3260, 50, 310);
            spawn.bodyRect(1412, -3425, 25, 165);
            spawn.mapRect(-150, -2925, 150, 25);
            //portal 2
            spawn.mapRect(-300, -2600, 300, 675); //left platform
            spawn.mapRect(1400, -2600, 375, 675); //right platform
            spawn.mapRect(1925, -2600, 775, 675); //far right platform
            spawn.bodyRect(2130, -2660, 50, 50); //button's block
            spawn.mapRect(150, -2100, 200, 175);
            spawn.mapRect(1050, -2100, 200, 175);
            //mobs
            spawn.randomMobPositions = [
                [1075, -3500],
                [2175, -700],
                [-75, -850],
                [550, -3400],
                [0, -1175],
                [-75, -1150],
                [1075, -625],
                [800, -3400],
                [1225, -3375],
                [1200, -1125],
                [2050, -950],
                [2300, -2775],
                [600, -925],
                [1550, -2750],
                [1350, -1150],
                [-75, -1475]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()

            if (Math.random() < 0.5) {
                spawn.randomLevelBoss(700, -1550);
            } else {
                spawn.randomLevelBoss(675, -2775);
            }

            spawn.secondaryBossChance(1925, -1250)
            //spawn.randomHigherTierMob(87, -1421)
            powerUps.addResearchToLevel() //needs to run after mobs are spawned

            if (simulation.isHorizontalFlipped) { //flip the map horizontally
                level.flipHorizontal(); //only flips map,body,mob,powerUp,cons,consBB, exit
                // level.setPosToSpawn(0, -50); //-x  // no need since 0
                button.min.x = -button.min.x - 126 // flip the button horizontally
                button.max.x = -button.max.x + 126 // flip the button horizontally
                buttonDoor.min.x = -buttonDoor.min.x - 126 // flip the button horizontally
                buttonDoor.max.x = -buttonDoor.max.x + 126 // flip the button horizontally

                //this makes the hazard draw, but not collide for reasons I don't understand
                //so don't use it, instead just call the hazard differently based on this flip flag
                // hazard.min.x = -hazard.min.x - hazard.width //-x-width
                // hazard.max.x = -hazard.max.x - hazard.width //-x-width
                // hazard2.min.x = -hazard2.min.x - hazard2.width //-x-width
                // hazard2.max.x = -hazard2.max.x - hazard2.width //-x-width
                portal = level.portal({
                    x: -2475,
                    y: -140
                }, 2 * Math.PI, { //right
                    x: -2475,
                    y: -3140
                }, 2 * Math.PI, level.portalExit.launch, level.portalExit.launch) //right

                portal2 = level.portal({
                    x: -75,
                    y: -2150
                }, -Math.PI / 2, { //up
                    x: -1325,
                    y: -2150
                }, -Math.PI / 2, level.portalExit.launch, level.portalExit.launch) //up

                portal3 = level.portal({
                    x: -1850,
                    y: -585
                }, -Math.PI / 2, { //up
                    x: -2425,
                    y: -600
                }, -1 * Math.PI / 3, level.portalExit.launch, level.portalExit.launch) //up left

                // level.custom = () => { };
                // level.customTopLayer = () => {};

            } else {
                portal = level.portal({
                    x: 2475,
                    y: -140
                }, Math.PI, { //left
                    x: 2475,
                    y: -3140
                }, Math.PI, level.portalExit.straight, level.portalExit.straight) //left
                portal2 = level.portal({
                    x: 75,
                    y: -2150
                }, -Math.PI / 2, { //up
                    x: 1325,
                    y: -2150
                }, -Math.PI / 2, level.portalExit.launch, level.portalExit.launch) //up
                portal3 = level.portal({
                    x: 1850,
                    y: -585
                }, -Math.PI / 2, { //up
                    x: 2425,
                    y: -600
                }, -2 * Math.PI / 3, level.portalExit.launch, level.portalExit.launch) //up left
            }

        },
        interferometer() {
            level.announceText(-1825, 2025, true)
            level.isVerticalFLipLevel = true
            mobs.maxMobBody = 20 //normally 40, but set to 10 to avoid too much clutter
            simulation.fallHeight = 4000
            level.announceMobTypes()
            level.setPosToSpawn(-1825, 1950); //lower start
            level.exit.x = -1875
            level.exit.y = 1345
            level.defaultZoom = 2300
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "#d0d5d5";
            color.map = "#444"
            powerUps.chooseRandomPowerUp(-1550, 300);
            powerUps.chooseRandomPowerUp(200, 50);
            powerUps.chooseRandomPowerUp(-975, -1475);
            powerUps.chooseRandomPowerUp(2150, -750);
            powerUps.chooseRandomPowerUp(1850, 1925);

            let buttons = []
            let lasers = []
            let balance = []
            let boost = []
            level.isFlipped = false;
            level.isFlipping = false;
            let isSpawned = false
            const flipAnimationCycles = 120

            let elevator = body[body.length] = Bodies.rectangle(800, 500, 200, 50, {
                collisionFilter: {
                    category: cat.body, //cat.map,
                    mask: cat.player | cat.body | cat.bullet | cat.mob | cat.mobBullet //| cat.powerUp
                },
                density: 0.1,
                inertia: Infinity, //prevents rotation
                isNotHoldable: true,
                friction: 1,
                frictionStatic: 1,
                restitution: 0,
                frictionAir: 1,
                classType: "map", //counts as part of the level, so it doesn't do block damage when it rams mobs
                holdX: 1712,
                maxHeight: -1580,
                minHeight: 90,
                verticalForce: 0.02,
                isUp: false,
                drag: 0.01,
                move() {
                    this.force.y -= this.mass * simulation.g; //undo gravity
                    if (!m.isTimeDilated) {
                        if (level.isFlipped) {
                            ctx.fillStyle = "#ccc"
                            ctx.fillRect(this.holdX, -this.maxHeight, 5, this.maxHeight - this.minHeight) //draw path

                            if (elevator.isUp) {
                                elevator.force.y += elevator.verticalForce * elevator.mass
                                if (elevator.position.y > -elevator.maxHeight) {
                                    elevator.isUp = false
                                    Matter.Body.setPosition(elevator, { x: elevator.holdX, y: -elevator.maxHeight });
                                    Matter.Body.setVelocity(elevator, { x: 0, y: 0 });
                                }
                            } else {
                                elevator.force.y -= (elevator.verticalForce) * elevator.mass
                                if (elevator.position.y < -elevator.minHeight) {
                                    elevator.isUp = true
                                    Matter.Body.setPosition(elevator, { x: elevator.holdX, y: -elevator.minHeight });
                                    Matter.Body.setVelocity(elevator, { x: 0, y: 0 });
                                }
                            }
                            //vertical position limits
                            if (this.position.y > -elevator.maxHeight) {
                                Matter.Body.setPosition(elevator, { x: elevator.holdX, y: -elevator.maxHeight });
                            } else if (this.position.y < -elevator.minHeight) {
                                Matter.Body.setPosition(elevator, { x: elevator.holdX, y: -elevator.minHeight });
                            }
                        } else {
                            ctx.fillStyle = "#ccc"
                            ctx.fillRect(this.holdX, this.maxHeight, 5, this.minHeight - this.maxHeight) //draw path

                            if (elevator.isUp) {
                                elevator.force.y -= elevator.verticalForce * elevator.mass
                                if (elevator.position.y < elevator.maxHeight) {
                                    elevator.isUp = false
                                    Matter.Body.setPosition(elevator, { x: elevator.holdX, y: elevator.maxHeight });
                                    Matter.Body.setVelocity(elevator, { x: 0, y: 0 });
                                }
                            } else {
                                elevator.force.y += (elevator.verticalForce) * elevator.mass
                                if (elevator.position.y > elevator.minHeight) {
                                    elevator.isUp = true
                                    Matter.Body.setPosition(elevator, { x: elevator.holdX, y: elevator.minHeight });
                                    Matter.Body.setVelocity(elevator, { x: 0, y: 0 });
                                }
                            }
                            //vertical position limits
                            if (this.position.y < elevator.maxHeight) {
                                Matter.Body.setPosition(elevator, { x: elevator.holdX, y: elevator.maxHeight });
                            } else if (this.position.y > elevator.minHeight) {
                                Matter.Body.setPosition(elevator, { x: elevator.holdX, y: elevator.minHeight });
                            }
                        }
                    }
                    Matter.Body.setVelocity(elevator, { x: 0, y: elevator.velocity.y * this.drag }); //zero horizontal velocity and drag
                    Matter.Body.setPosition(elevator, { x: elevator.holdX, y: elevator.position.y }); //hold horizontal position
                },
            });
            Composite.add(engine.world, elevator); //add to world

            let buildMapOutline = function () {
                //boxes center on zero,zero with deep walls to hide background
                spawn.mapRect(2225, -2000, 1775, 4000); //right map wall
                spawn.mapRect(-4000, -2000, 2000, 4000); //left map wall
                spawn.mapRect(-4000, -5000, 8000, 3000); //map ceiling
                spawn.mapRect(-4000, 2000, 8000, 3000); //floor
            }
            let buildNormalMap = function () {
                //flip button
                buttons.push(level.button(-1895, -1600, 126, true, false, "hsl(330, 100%, 50%)"))
                buttons[buttons.length - 1].isUp = false
                spawn.mapRect(-1675, -2025, 50, 250);

                //disable laser button
                buttons.push(level.button(-1500, 1315, 126, true, true, "hsl(330, 100%, 50%)"))
                buttons[buttons.length - 1].isUp = true

                simulation.ephemera.push({
                    count: flipAnimationCycles + 30,
                    do() {
                        this.count--
                        if (this.count < 0) {
                            // for (let i = 0; i < buttons.length; i++) buttons[i].isUp = true
                            buttons[0].isUp = true
                            simulation.removeEphemera(this);
                            level.isFlipping = false
                        }
                    },
                })

                lasers.push(level.laser({ x: -1100, y: 1990 }, { x: -1100, y: -2000 }))
                spawn.mapRect(-1112, 1990, 25, 25); //laser entrance
                lasers.push(level.laser({ x: -600, y: 1990 }, { x: -600, y: -2000 }))
                spawn.mapRect(-612, 1990, 25, 25); //laser entrance
                lasers.push(level.laser({ x: -100, y: 1990 }, { x: -100, y: -2000 }))
                spawn.mapRect(-112, 1990, 25, 25); //laser entrance

                balance.push(level.rotor(-1250, 1755, 400, 25, 0.01, 0, 0.5)) //balance(x, y, width, height, density = 0.001, angle = 0, frictionAir = 0.001, angularVelocity = 0, rotationForce = 0.0005) {
                balance.push(level.rotor(-750, 1755, 400, 25, 0.01, Math.PI / 2, 0.5))
                balance.push(level.rotor(-275, 1675, 550, 32, 0.01, 0, 0.5))

                // lasers.push(level.laser({ x: 1610, y: -850 }, { x: -1625, y: -850 }))

                boost.push(level.boost(1800, 1980, 3000, Math.PI / 2)) //floor
                boost.push(level.boost(1800, -2050, 3000, -Math.PI / 2)) //top

                //left side
                //level entrance
                spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20);
                spawn.mapRect(-2025, 1650, 400, 50);
                spawn.mapRect(-2100, -1600, 475, 2925);
                spawn.mapRect(-1675, 1500, 50, 325);

                spawn.mapVertex(-1375, 835, "-250 -475  0 -500  250 -475   250 475  -250 475");
                spawn.mapVertex(-850, 840, "-225 -475  0 -500  225 -475   225 475  -225 475");
                spawn.mapVertex(-350, 840, "-225 -475  0 -500  225 -475   225 475  -225 475");

                //lower right side
                //far right wall ledges
                spawn.mapRect(1925, -1700, 400, 200);
                spawn.mapRect(1925, -1200, 400, 200);
                spawn.mapRect(1925, -700, 400, 200);
                spawn.mapRect(1925, -200, 400, 200);
                spawn.mapRect(1925, 300, 400, 200);
                spawn.mapRect(1925, 800, 400, 200);
                spawn.mapRect(1925, 1300, 400, 200);

                spawn.mapRect(1250, 1650, 500, 25);
                spawn.mapRect(1300, 1125, 400, 25);
                spawn.mapRect(1350, 600, 300, 25);
                spawn.mapRect(1400, 75, 200, 25);

                spawn.mapRect(650, 1287, 475, 50);
                spawn.mapRect(650, 800, 500, 125);
                spawn.mapRect(650, 150, 500, 225);
                spawn.mapRect(350, 1300, 800, 375);
                spawn.mapRect(350, 950, 150, 400);
                spawn.mapRect(-25, 950, 525, 100);
                spawn.mapRect(-75, 525, 575, 200);
                spawn.mapRect(-75, 75, 575, 200);
                spawn.mapRect(475, 1990, 550, 50);

                //ceiling zone
                spawn.mapRect(1200, -1600, 400, 25);
                // spawn.mapRect(-75, -1725, 1075, 25);
                spawn.mapRect(-75, -1825, 1225, 25);

                spawn.mapRect(-575, -1625, 450, 25);
                spawn.mapRect(-1075, -1850, 450, 25);
                spawn.mapRect(-1075, -1425, 450, 25);
                spawn.mapRect(-1675, -1588, 550, 25);
            }
            let buildVerticalFLippedMap = function () { // flip Y with this -> spawn.mapRect(x, -y - h, w, h);
                //flip button
                buttons.push(level.button(-1895, 1600, 126, true, true, "hsl(330, 100%, 50%)"))
                buttons[buttons.length - 1].isUp = false
                spawn.mapRect(-1675, 2025 - 250, 50, 250);

                //disable laser button
                buttons.push(level.button(-1500, -1315, 126, true, false, "hsl(330, 100%, 50%)"))
                buttons[buttons.length - 1].isUp = true

                simulation.ephemera.push({
                    count: flipAnimationCycles + 30,
                    do() {
                        this.count--
                        if (this.count < 0) {
                            if (buttons[0]) buttons[0].isUp = true
                            simulation.removeEphemera(this);
                            level.isFlipping = false
                        }
                    },
                })

                lasers.push(level.laser({ x: -1100, y: -1990 }, { x: -1100, y: 2000 })) ////x, y, width, height, damage = 0.002)
                spawn.mapRect(-1112, -1990 - 25, 25, 25); //laser entrance
                lasers.push(level.laser({ x: -600, y: -1990 }, { x: -600, y: 2000 })) ////x, y, width, height, damage = 0.002)
                spawn.mapRect(-612, -1990 - 25, 25, 25); //laser entrance
                lasers.push(level.laser({ x: -100, y: -1990 }, { x: -100, y: 2000 })) ////x, y, width, height, damage = 0.002)
                spawn.mapRect(-112, -1990 - 25, 25, 25); //laser entrance

                balance.push(level.rotor(-1250, -1755 - 25, 400, 25, 0.01, 0, 0.5)) //balance(x, y, width, height, density = 0.001, angle = 0, frictionAir = 0.001, angularVelocity = 0, rotationForce = 0.0005) {
                balance.push(level.rotor(-750, -1755 - 25, 400, 25, 0.01, Math.PI / 2, 0.5))
                balance.push(level.rotor(-250, -1675 - 32, 500, 32, 0.01, 0, 0.5))

                // lasers.push(level.laser({ x: 1610, y: 850 }, { x: -1625, y: 850 })) ////x, y, width, height, damage = 0.002)
                // spawn.mapRect(1980, 862 - 25, 25, 25); //laser entrance
                // balance.push(level.rotor(1000, 910 - 32, 550, 32, 0.01, 0, 0.5))

                boost.push(level.boost(1800, -2050, 3000, -Math.PI / 2))
                boost.push(level.boost(1800, 1980, 3000, Math.PI / 2))


                //left side
                //level entrance
                spawn.mapRect(level.enter.x, level.enter.y - 20 - 20, 100, 20);
                spawn.mapRect(-2025, -1650 - 50, 400, 50);
                spawn.mapRect(-2100, +1600 - 2925, 475, 2925);
                spawn.mapRect(-1675, -1500 - 325, 50, 325);

                spawn.mapVertex(-1375, -835, "-250 -475   250 -475   250 475  0 500  -250 475");
                spawn.mapVertex(-850, -835, "-225 -475   225 -475   225 475  0 500  -225 475");
                spawn.mapVertex(-350, -835, "-225 -475   225 -475   225 475  0 500  -225 475");

                //far right wall ledges
                spawn.mapRect(1925, 1700 - 200, 400, 200);
                spawn.mapRect(1925, 1200 - 200, 400, 200);
                spawn.mapRect(1925, 700 - 200, 400, 200);
                spawn.mapRect(1925, 200 - 200, 400, 200);
                spawn.mapRect(1925, -300 - 200, 400, 200);
                spawn.mapRect(1925, -800 - 200, 400, 200);
                spawn.mapRect(1925, -1300 - 200, 400, 200);

                spawn.mapRect(1250, -1650 - 25, 500, 25);
                spawn.mapRect(1300, -1125 - 25, 400, 25);
                spawn.mapRect(1350, -600 - 25, 300, 25);
                spawn.mapRect(1400, -75 - 25, 200, 25);

                spawn.mapRect(650, -1287 - 50, 475, 50);
                spawn.mapRect(650, -800 - 125, 500, 125);
                spawn.mapRect(650, -150 - 225, 500, 225);
                spawn.mapRect(350, -1300 - 375, 800, 375);
                spawn.mapRect(350, -950 - 400, 150, 400);
                spawn.mapRect(-25, -950 - 100, 525, 100);
                spawn.mapRect(-75, -525 - 200, 575, 200);
                spawn.mapRect(-75, -75 - 200, 575, 200);
                spawn.mapRect(475, -1990 - 50, 550, 50);
                //ceiling zone

                spawn.mapRect(1200, 1575, 400, 25);
                spawn.mapRect(-75, 1800, 1225, 25);
                // spawn.mapRect(-75, 1700, 1075, 25);
                spawn.mapRect(-575, 1625 - 25, 450, 25);
                spawn.mapRect(-1075, 1850 - 25, 450, 25);

                spawn.mapRect(-1075, 1425 - 25, 450, 25);
                spawn.mapRect(-1675, 1588 - 25, 550, 25);
            }
            let flipAndRemove = function () {
                simulation.translatePlayerAndCamera({ x: player.position.x, y: -player.position.y })
                level.enter.y = -level.enter.y
                level.exit.y = -level.exit.y
                for (let i = body.length - 1; i > -1; i--) {
                    if (body[i].isRotor) body.splice(i, 1);
                }

                function removeAll(array) {
                    for (let i = 0; i < array.length; ++i) Matter.Composite.remove(engine.world, array[i]);
                }
                removeAll(map);
                map = [];
                removeAll(balance);
                balance = []
                removeAll(buttons);
                buttons = []
                lasers = []
                boost = []

                function invertVertical(array) {
                    for (let i = 0; i < array.length; ++i) {
                        Matter.Body.setPosition(array[i], { x: array[i].position.x, y: -array[i].position.y })
                    }
                }
                invertVertical(body);
                invertVertical(powerUp);
                b.flipVertical()
                invertVertical(mob);
                mobs.flipIdlePositions("y");
                //fields
                if (m.fieldMode === 9 && m.hole.isOn) {
                    m.hole.pos1.y *= -1
                    m.hole.pos2.y *= -1
                } else if (m.fieldMode === 2) {
                    m.fieldPosition.y *= -1
                    m.fieldAngle *= -1
                }
                for (let i = 0; i < level.surfacePortals.length; i++) level.surfacePortals[i].flipVertical() //portal field
                //history
                for (let i = 0; i < m.history.length; i++) {
                    m.history[i].position.y *= -1
                    m.history[i].angle *= -1
                    m.history[i].velocity.y *= -1
                    m.flipHistoryPose(m.history[i])
                }
                for (let i = 0; i < mob.length; i++) {
                    //stun to wipe history of all mobs, so they don't get confused about player position vertical swap
                    mobs.statusStun(mob[i], 1)
                    //edge cases
                    if (mob[i].history) {
                        for (let j = 0; j < mob[i].history.length; j++) mob[i].history[j].y *= -1
                    }
                    if (mob[i].laserArray) {
                        for (let j = 0; j < mob[i].laserArray.length; j++) {
                            mob[i].laserArray[j].a.y *= -1
                            mob[i].laserArray[j].b.y *= -1
                        }
                    }
                    if (mob[i].springTarget2) {
                        mob[i].springTarget.y *= -1
                        mob[i].springTarget2.y *= -1
                    }
                }
            }
            buildMapOutline()
            buildNormalMap()
            level.custom = () => {
                for (let i = 0; i < boost.length; i++) {
                    boost[i].query()
                }
                elevator.move()
                // console.log(elevator)
                // lasers[lasers.length - 1].look.y = elevator.position.y
                // lasers[lasers.length - 1].position.y = elevator.position.y

                buttons[1].draw()
                buttons[1].query();
                buttons[0].draw()
                if (buttons[0].isUp && !level.isFlipping) {
                    buttons[0].queryPlayer();
                    if (!buttons[0].isUp) {
                        level.isFlipping = true
                        if (level.isFlipped) {
                            const normalMap = function () {
                                level.isFlipped = false
                                flipAndRemove()
                                buildMapOutline()
                                buildNormalMap(); //rewrite flipped version of map
                                simulation.draw.setPaths() //update map graphics
                                level.addToWorld()
                            }
                            simulation.unFlipCameraVertical(flipAnimationCycles, normalMap)
                        } else {
                            const flipMap = function () {
                                level.isFlipped = true
                                flipAndRemove()
                                buildMapOutline()
                                buildVerticalFLippedMap(); //rewrite flipped version of map
                                simulation.draw.setPaths() //update map graphics
                                level.addToWorld()
                                if (!isSpawned) {
                                    isSpawned = true
                                    //spawn second wave of flipped mobs only once
                                    // spawn.randomMob(-1500, -1425, 0);
                                    // spawn.randomMob(-950, -1425, 0);
                                    // spawn.randomMob(-800, -1475, 0);
                                    // spawn.randomMob(-425, -1425, 0);
                                    // spawn.randomMob(850, -1750, 0.1);
                                    // spawn.randomMob(325, -850, 0.1);
                                    // spawn.randomMob(400, -400, 0.2);
                                    // spawn.randomMob(825, -475, 0.2);
                                    // spawn.randomMob(875, -1050, 0.3);
                                    // spawn.randomMob(1425, 1425, 0.4);
                                    // spawn.randomMob(675, 1450, 0.5);
                                    // spawn.randomMob(225, 1475, 0.6);
                                    // spawn.randomMob(-275, 1425, 1);
                                    // spawn.randomMob(-800, 1375, 1);

                                    spawn.secondaryBossChance(700, 1100)
                                }
                            }
                            simulation.flipCameraVertical(flipAnimationCycles, flipMap)
                        }
                    }
                }

                if (level.isFlipped) {
                    //background structure
                    ctx.fillStyle = "#c3c7c7"
                    ctx.fillRect(1487, -75 - 1925, 25, 1925);
                    ctx.fillRect(1925, -2050, 300, 4100);

                    //exit room
                    ctx.fillStyle = "#d4f4f4"
                    ctx.fillRect(-2000, -1325 - 350, 375, 350)
                    level.exit.drawAndCheck();
                    //draw flipped entrance
                    // ctx.translate(0, -3940)
                    ctx.beginPath();
                    ctx.moveTo(level.enter.x, level.enter.y - 30);
                    ctx.lineTo(level.enter.x, level.enter.y + 80);
                    ctx.bezierCurveTo(level.enter.x, level.enter.y + 170, level.enter.x + 100, level.enter.y + 170, level.enter.x + 100, level.enter.y + 80);
                    ctx.lineTo(level.enter.x + 100, level.enter.y - 30);
                    ctx.lineTo(level.enter.x, level.enter.y - 30);
                    ctx.fillStyle = "#ccc";
                    ctx.fill();
                    // ctx.translate(0, 3940)
                } else {
                    //background structure
                    ctx.fillStyle = "#c5c9c9"
                    ctx.fillRect(1487, 75, 25, 1925);
                    ctx.fillRect(1925, -2050, 300, 4100);

                    //draw flipped exit
                    ctx.fillStyle = "#d4f4f4"
                    ctx.fillRect(-2000, 1325, 375, 350)
                    level.exit.drawAndCheck(false, true); // Render the inverted arch in the final mirror pass.
                    level.enter.draw();
                }
            };
            level.customTopLayer = () => {
                if (buttons[1].isUp) {
                    for (let i = 0; i < lasers.length; i++) lasers[i].query()
                    // if (simulation.cycle % 120 > 60) lasers[lasers.length - 1].query()

                    // else {
                    //     ctx.strokeStyle = "rgba(255,0,0,0.05)"
                    //     ctx.lineWidth = 10;
                    //     ctx.beginPath()
                    //     // console.log(lasers[lasers.length - 1])
                    //     ctx.moveTo(lasers[lasers.length - 1].position.x, lasers[lasers.length - 1].position.y)
                    //     ctx.lineTo(lasers[lasers.length - 1].look.x, lasers[lasers.length - 1].look.y)
                    //     ctx.stroke()
                    // }
                }
                ctx.fillStyle = "#233" //balances center dot
                ctx.beginPath();
                for (let i = 0; i < balance.length; i++) {
                    ctx.moveTo(balance[i].center.x, balance[i].center.y)
                    ctx.arc(balance[i].center.x, balance[i].center.y, 9, 0, 2 * Math.PI);
                    //rotor spins and stops at vertical and horizontal angles
                    if ((simulation.cycle % 90) < 15) {
                        balance[i].torque = 0.0002 * balance[i].inertia
                    } else if (Math.floor(10 * (balance[i].angle % (Math.PI / 2))) === 0) {
                        Matter.Body.setAngularVelocity(balance[i], balance[i].angularVelocity * 0.1)
                    }
                }
                ctx.fill();
                ctx.fillStyle = `rgba(255,255,255,${0 + 0.3 * Math.random()})`
                if (level.isFlipped) {
                    ctx.fillRect(-2025, 2025 - 450, 400, 450);
                    //shadows
                    ctx.fillStyle = "rgba(0,0,0,0.08)"
                    ctx.fillRect(-2025, -2075, 900, 775);
                    ctx.fillRect(-1075, -2025, 450, 725);
                    ctx.fillRect(-575, -2025, 450, 725);

                    ctx.fillRect(-25, -250 - 725, 525, 725);
                    ctx.fillRect(650, -350 - 975, 475, 975);
                    ctx.fillRect(375, -1650 - 400, 750, 400);
                    //ceiling



                    ctx.fillStyle = "rgba(0,0,0,0.04)"
                    ctx.fillRect(1225, 2025 - 450, 350, 450);
                    ctx.fillRect(-50, 1800, 1175, 225);
                    // ctx.fillRect(-50, 1700, 1025, 325);
                    ctx.fillRect(-550, 2025 - 425, 400, 425);
                    ctx.fillRect(-1050, 2025 - 625, 400, 625);
                    ctx.fillRect(-1625, 2025 - 450, 475, 450);
                } else {
                    ctx.fillRect(-2025, -2025, 400, 450);
                    //shadows
                    ctx.fillStyle = "rgba(0,0,0,0.08)"
                    ctx.fillRect(-2025, 1300, 900, 775);
                    ctx.fillRect(-1075, 1300, 450, 725);
                    ctx.fillRect(-575, 1300, 450, 725);

                    ctx.fillRect(-25, 250, 525, 725);
                    ctx.fillRect(650, 350, 475, 975);
                    ctx.fillRect(375, 1650, 750, 400);
                    //ceiling
                    ctx.fillStyle = "rgba(0,0,0,0.04)"
                    ctx.fillRect(1225, -2025, 350, 450);
                    ctx.fillRect(-50, -2025, 1175, 225);
                    // ctx.fillRect(-50, -2025, 1025, 325);
                    ctx.fillRect(-550, -2025, 400, 425);
                    ctx.fillRect(-1050, -2025, 400, 625);
                    ctx.fillRect(-1625, -2025, 475, 450);
                }
            };
            spawn.bodyRect(1325, -1775, 175, 175);
            spawn.bodyRect(-375, -1725, 100, 75, 0.5);
            spawn.bodyRect(-900, -1625, 125, 200, 0.5);
            spawn.bodyRect(875, -25, 200, 175);


            spawn.bodyRect(-1662, 1325, 25, 175);
            spawn.bodyRect(-1662, 1825, 25, 175);
            // spawn.bodyRect(-1670, 1825, 40, 100);
            // spawn.bodyRect(-1670, 1925, 40, 75);

            spawn.bodyRect(1900, 1875, 100, 125, 0.5);
            spawn.bodyRect(400, 1925, 225, 50, 0.1);
            spawn.bodyRect(950, 750, 75, 50, 0.1);
            spawn.bodyRect(200, -25, 150, 100, 0.1);
            spawn.bodyRect(300, 900, 75, 50, 0.1);
            spawn.bodyRect(1475, 1025, 100, 100, 0.1);
            spawn.bodyRect(250, 450, 75, 75, 0.1);
            spawn.bodyRect(775, 75, 75, 75, 0.1);
            spawn.bodyRect(1200, 1900, 125, 100, 0.1);

            spawn.randomMobPositions = [
                [125, -1900],
                [-375, -1875],
                [-1350, -1750],
                // [-875, -1575],
                [500, -1875],
                // [350, 825],
                // [375, 400],
                [1500, -25],
                // [650, -1950],
                // [775, 700],
                // [275, -50],
                [75, -1750],
                // [1750, -1425],
                // [950, 50],
                // [-1375, 175],
                // [-350, 175],
                // [725, 1175],
                [-850, -1950],
                // [-1400, -1725],
                [1400, -1700],
                // [-800, 200],
                // [1475, 1550],
                [1475, 500]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()

            powerUps.spawnStartingPowerUps(-875, -1925);

            spawn.randomLevelBoss(-875, -200);
            //spawn.randomHigherTierMob(821, 705)
            powerUps.addResearchToLevel() //needs to run after mobs are spawned
        },
        gravitron() {
            mobs.maxMobBody = 25 //normally 40, but set lower to avoid too much clutter
            level.announceText(-2375, 1030, true)
            level.isVerticalFLipLevel = true
            simulation.fallHeight = 4000
            level.announceMobTypes()
            level.setPosToSpawn(-2375, 950);
            level.exit.x = 3750
            level.exit.y = 165
            level.exit.bottomOffset = 23;
            level.defaultZoom = 2600
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "#c3d6e1";
            color.map = "#444"
            powerUps.chooseRandomPowerUp(-1825, 975);
            powerUps.chooseRandomPowerUp(-3975, 975);
            powerUps.chooseRandomPowerUp(3900, 925);

            let buttons = []
            // level.isFlipped = false;
            if (simulation.isInvertedVertical) {
                level.isFlipped = true
            } else {
                level.isFlipped = false
            }
            level.isFlipping = false;
            const flipAnimationCycles = 60

            let buildMapOutline = function () {
                //boxes center on zero,zero with deep walls to hide background
                spawn.mapRect(4000, -2000, 2000, 4000); //right map wall
                spawn.mapRect(-6000, -2000, 2000, 4000); //left map wall
                spawn.mapRect(-6000, -4000, 12000, 3000); //map ceiling
                spawn.mapRect(-6000, 1000, 12000, 3000); //floor
            }
            let buildNormalMap = function () {
                buttons.push(level.button(-3350, 985, 126, true, false, "hsl(330, 100%, 50%)"))
                buttons.push(level.button(-3350, -985, 126, true, true, "hsl(330, 100%, 50%)"))
                buttons.push(level.button(150, 985, 126, true, false, "hsl(330, 100%, 50%)"))
                buttons.push(level.button(150, -985, 126, true, true, "hsl(330, 100%, 50%)"))
                buttons.push(level.button(3725, 985, 126, true, false, "hsl(330, 100%, 50%)"))
                buttons.push(level.button(3725, -985, 126, true, true, "hsl(330, 100%, 50%)"))
                for (let i = 0; i < buttons.length; i++) buttons[i].isUp = false
                simulation.ephemera.push({
                    count: flipAnimationCycles,
                    do() {
                        this.count--
                        if (this.count < 0) {
                            for (let i = 0; i < buttons.length; i++) buttons[i].isUp = true
                            simulation.removeEphemera(this);
                            level.isFlipping = false
                        }
                    },
                })
                //far left zone
                spawn.mapRect(-2575, 990, 375, 100);
                spawn.mapRect(-2575, -600, 600, 1325);
                spawn.mapRect(-2200, 650, 225, 475);
                spawn.mapRect(-2575, 700, 35, 125);
                spawn.mapRect(-3500, -1050, 425, 60);
                spawn.mapRect(-3500, 990, 425, 50);
                spawn.mapVertex(-2275, -1000, "-400 0  -300 150  300 150  400 0");

                spawn.mapVertex(-3287, 0, "-213 -500  0 -550  213 -500  213 500  0 550  -213 500");
                spawn.mapVertex(-3750, -100, "-100 -200  -50 -250   50 -250 100 -200   100 200 50 250  -50 250 -100 200");
                spawn.mapVertex(-2825, 0, "-100 -400  -50 -450   50 -450 100 -400   100 400 50 450  -50 450 -100 400");

                //dense center left zone
                spawn.mapVertex(-1150, -750, "400 -75   425 0  400 75  -400 75  -425 0 -400 -75");
                spawn.mapVertex(-550, -450, "400 -75   425 0  400 75  -400 75  -425 0 -400 -75");

                spawn.mapVertex(-1685, 153, "-150 -500  0 -550  150 -500  150 750  -150 450");
                spawn.mapVertex(-1106, 707, "500 -150   550 0  500 150  -500 150  -800 -150");
                spawn.mapRect(-1645, 470, 200, 200);
                Matter.Body.setAngle(map[map.length - 1], Math.PI / 4)
                spawn.mapRect(-2085, 910, 200, 200);
                Matter.Body.setAngle(map[map.length - 1], Math.PI / 4)

                //open center right area with both bosses
                // spawn.mapRect(0, -450, 425, 1100);
                spawn.mapVertex(213, 0, "-213 -600   0 -550    213 -500    213 600     -213 500");
                //
                spawn.mapRect(0, -1050, 425, 60);
                spawn.mapRect(0, 990, 425, 50);
                spawn.mapVertex(1700, -1000, "-600 0  -400 400  400 400  600 0");
                spawn.mapVertex(2800, -1000, "-500 0  -400 150  400 150  500 0");
                spawn.mapVertex(1700, 700, "-400 -100  -450 0  -400 100  400 100  450 0  400 -100");
                spawn.mapVertex(2800, 375, "-400 -100  -450 0  -400 100  400 100  450 0  400 -100");

                //far right exit structure
                spawn.mapRect(3575, -1050, 425, 60);
                spawn.mapRect(3575, 990, 425, 50);
                spawn.mapVertex(3840, 450, "-250 -300   250 -300   250 300   -250 100");
                level.exit.y = map[map.length - 1].bounds.min.y - level.exit.bottomOffset;
                spawn.mapVertex(3840, -450, "-250 300   250 300   250 -300   -250 -100");
            }
            let buildVerticalFLippedMap = function () { // flip Y with this -> spawn.mapRect(x, -y - h, w, h);
                buttons.push(level.button(-3350, 985, 126, true, false, "hsl(330, 100%, 50%)"))
                buttons.push(level.button(-3350, -985, 126, true, true, "hsl(330, 100%, 50%)"))
                buttons.push(level.button(150, 985, 126, true, false, "hsl(330, 100%, 50%)"))
                buttons.push(level.button(150, -985, 126, true, true, "hsl(330, 100%, 50%)"))
                buttons.push(level.button(3725, 985, 126, true, false, "hsl(330, 100%, 50%)"))
                buttons.push(level.button(3725, -985, 126, true, true, "hsl(330, 100%, 50%)"))
                for (let i = 0; i < buttons.length; i++) buttons[i].isUp = false

                simulation.ephemera.push({
                    count: flipAnimationCycles,
                    do() {
                        this.count--
                        if (this.count < 0) {
                            for (let i = 0; i < buttons.length; i++) buttons[i].isUp = true
                            simulation.removeEphemera(this);
                            level.isFlipping = false
                        }
                    },
                })

                //far left zone
                spawn.mapRect(-2575, -1087, 375, 100);
                spawn.mapRect(-2575, 600 - 1325, 600, 1325);
                spawn.mapRect(-2200, -650 - 475, 225, 475);
                spawn.mapRect(-2575, -700 - 125, 35, 125);
                spawn.mapRect(-3500, 1050 - 60, 425, 60);
                spawn.mapRect(-3500, -990 - 50, 425, 50);
                spawn.mapVertex(-2275, 1000, "-300 0  -400 150  400 150  300 0");

                spawn.mapVertex(-3287, 0, "-213 -500  0 -550  213 -500  213 500  0 550  -213 500");
                spawn.mapVertex(-3750, 100, "-100 -200  -50 -250   50 -250 100 -200   100 200 50 250  -50 250 -100 200");
                spawn.mapVertex(-2825, 0, "-100 -400  -50 -450   50 -450 100 -400   100 400 50 450  -50 450 -100 400");

                //dense center left zone
                spawn.mapVertex(-1150, 750, "400 -75   425 0  400 75  -400 75  -425 0 -400 -75");
                spawn.mapVertex(-550, 450, "400 -75   425 0  400 75  -400 75  -425 0 -400 -75");

                spawn.mapVertex(-1685, -153, "-150 500  0 550  150 500  150 -750  -150 -450");
                spawn.mapVertex(-1106, -707, "500 150   550 0  500 -150  -500 -150  -800 150");
                spawn.mapRect(-1645, -470 - 200, 200, 200);
                Matter.Body.setAngle(map[map.length - 1], Math.PI / 4)
                spawn.mapRect(-2085, -910 - 200, 200, 200);
                Matter.Body.setAngle(map[map.length - 1], Math.PI / 4)

                //open center right area with both bosses
                spawn.mapVertex(213, 0, "-213 -500  0 -550  213 -600  213 500  -213 600");

                spawn.mapRect(0, 1050 - 60, 425, 60);
                spawn.mapRect(0, -990 - 50, 425, 50);
                spawn.mapVertex(1700, 1000, "-400 0  -600 400  600 400  400 0");
                spawn.mapVertex(2800, 1000, "-400 0  -500 150  500 150  400 0");
                spawn.mapVertex(1700, -700, "-400 -100  -450 0  -400 100  400 100  450 0  400 -100");
                spawn.mapVertex(2800, -375, "-400 -100  -450 0  -400 100  400 100  450 0  400 -100");
                //far right building like exit structure
                spawn.mapRect(3575, 1050 - 60, 425, 60);
                spawn.mapRect(3575, -990 - 50, 425, 50);
                spawn.mapVertex(3840, 450, "-250 -300   250 -300   250 300   -250 100");
                spawn.mapVertex(3840, -450, "-250 300   250 300   250 -300   -250 -100");
                level.exit.y = map[map.length - 1].bounds.max.y + level.exit.bottomOffset;
            }
            let flipAndRemove = function () {

                level.enter.y = -level.enter.y
                level.exit.y = -level.exit.y
                for (let i = body.length - 1; i > -1; i--) {
                    if (body[i].isRotor) body.splice(i, 1);
                }

                function removeAll(array) {
                    for (let i = 0; i < array.length; ++i) Matter.Composite.remove(engine.world, array[i]);
                }
                removeAll(map);
                map = [];
                removeAll(buttons);
                buttons = []

                simulation.translatePlayerAndCamera({ x: player.position.x, y: -player.position.y }, false)
                function invertVertical(array) {
                    for (let i = 0; i < array.length; ++i) {
                        Matter.Body.setPosition(array[i], { x: array[i].position.x, y: -array[i].position.y })
                    }
                }
                invertVertical(body);
                invertVertical(powerUp);
                b.flipVertical()
                invertVertical(mob);
                mobs.flipIdlePositions("y");

                //fields
                if (m.fieldMode === 9 && m.hole.isOn) {
                    m.hole.pos1.y *= -1
                    m.hole.pos2.y *= -1
                } else if (m.fieldMode === 2) {
                    m.fieldPosition.y *= -1
                    m.fieldAngle *= -1
                }
                for (let i = 0; i < level.surfacePortals.length; i++) level.surfacePortals[i].flipVertical() //portal field
                //history
                for (let i = 0; i < m.history.length; i++) {
                    m.history[i].position.y *= -1
                    m.history[i].angle *= -1
                    m.history[i].velocity.y *= -1
                    m.flipHistoryPose(m.history[i])
                }
                for (let i = 0; i < mob.length; i++) {
                    //stun to wipe history of all mobs, so they don't get confused about player position vertical swap
                    mobs.statusStun(mob[i], 1)
                    //edge cases
                    if (mob[i].history) {
                        for (let j = 0; j < mob[i].history.length; j++) mob[i].history[j].y *= -1
                    }
                    if (mob[i].laserArray) {
                        for (let j = 0; j < mob[i].laserArray.length; j++) {
                            mob[i].laserArray[j].a.y *= -1
                            mob[i].laserArray[j].b.y *= -1
                        }
                    }
                    if (mob[i].springTarget2) {
                        mob[i].springTarget.y *= -1
                        mob[i].springTarget2.y *= -1
                    }
                }
                if (tech.wire && tech.wire.segments.length) {
                    for (let i = 0; i < tech.wire.segments.length; i++) {
                        tech.wire.segments[i].y *= -1
                        tech.wire.segments[i].oldY *= -1
                    }
                }
            }
            buildMapOutline()
            buildNormalMap()
            level.custom = () => {
                //stuff floats near buttons
                // if ((player.position.x > -3505 && player.position.x < -3075) ||
                //     (player.position.x > 0 && player.position.x < 425) ||
                //     (player.position.x > 3575)) {
                //     if (player.position.y > 0) {
                //         player.force.y -= 0.8 * simulation.g * player.mass
                //     }
                // }
                for (let i = 0; i < body.length; i++) {
                    if ((body[i].position.x > -3505 && body[i].position.x < -3075) ||
                        (body[i].position.x > 0 && body[i].position.x < 425) ||
                        (body[i].position.x > 3575)
                    ) {
                        if (body[i].position.y > 0) {
                            body[i].force.y -= 1.04 * simulation.g * body[i].mass
                        } else {
                            body[i].force.y += 1.04 * simulation.g * body[i].mass
                        }
                    }
                }
                for (let i = 0; i < powerUp.length; i++) {
                    if ((powerUp[i].position.x > -3505 && powerUp[i].position.x < -3075) ||
                        (powerUp[i].position.x > 0 && powerUp[i].position.x < 425) ||
                        (powerUp[i].position.x > 3575)
                    ) {
                        if (powerUp[i].position.y > 0) {
                            powerUp[i].force.y -= 1.04 * simulation.g * powerUp[i].mass
                        } else {
                            powerUp[i].force.y += 1.04 * simulation.g * powerUp[i].mass
                        }
                    }
                }
                for (let i = 0; i < buttons.length; i++) {
                    buttons[i].draw()
                    if (buttons[i].isUp && !level.isFlipping) {
                        // buttons[i].query();
                        buttons[i].queryPlayer();
                        if (!buttons[i].isUp) {
                            level.isFlipping = true
                            if (level.isFlipped) {
                                const normalMap = function () {
                                    level.isFlipped = false
                                    flipAndRemove()
                                    buildMapOutline()
                                    buildNormalMap(); //rewrite flipped version of map
                                    simulation.draw.setPaths() //update map graphics
                                    level.addToWorld()
                                }
                                simulation.unFlipCameraVertical(flipAnimationCycles, normalMap)
                            } else {
                                const flipMap = function () {
                                    level.isFlipped = true
                                    flipAndRemove()
                                    buildMapOutline()
                                    buildVerticalFLippedMap(); //rewrite flipped version of map
                                    simulation.draw.setPaths() //update map graphics
                                    level.addToWorld()
                                }
                                simulation.flipCameraVertical(flipAnimationCycles, flipMap)
                            }
                            break
                        }
                    }
                }
                ctx.fillStyle = "#d4f4f4"
                ctx.fillRect(3575, -300, 475, 575);
                if (level.isFlipped) {
                    //draw flipped entrance
                    ctx.beginPath();
                    ctx.moveTo(level.enter.x, level.enter.y - 30);
                    ctx.lineTo(level.enter.x, level.enter.y + 80);
                    ctx.bezierCurveTo(level.enter.x, level.enter.y + 170, level.enter.x + 100, level.enter.y + 170, level.enter.x + 100, level.enter.y + 80);
                    ctx.lineTo(level.enter.x + 100, level.enter.y - 30);
                    ctx.lineTo(level.enter.x, level.enter.y - 30);
                    ctx.fillStyle = "#ccc";
                    ctx.fill();
                    //draw flipped exit
                    ctx.fillStyle = "#d4f4f4"
                    // ctx.fillRect(-2000, 1325, 375, 350)
                    level.exit.drawAndCheck(false, true); // Render the inverted arch in the final mirror pass.
                } else {
                    level.exit.drawAndCheck();
                    level.enter.draw();
                }
            };
            level.customTopLayer = () => {
                ctx.fillStyle = `rgba(255,255,255,${0 + 0.3 * Math.random()})`
                ctx.fillRect(-3500, -1075, 425, 2100);
                ctx.fillRect(0, -1075, 425, 2100);
                ctx.fillRect(3575, -1075, 425, 2100);
                ctx.fillStyle = "rgba(0,0,0,0.08)"
                ctx.fillRect(-2575, -1025, 600, 2050);
                ctx.fillRect(1300, -1050, 800, 2100);
                ctx.fillRect(2400, -1050, 800, 2100);
            };

            // spawn.bodyRect(1900, 1875, 100, 125, 0.5);
            spawn.bodyRect(-2569, 825, 25, 165);

            spawn.randomMobPositions = [
                [-2275, -675],
                [-1200, 475],
                [525, 875],
                [1975, 900],
                [2800, 875],
                [-3275, -600],
                [-1250, -900],
                [-475, -600],
                [-1750, 850],
                [1700, 525],
                [2925, 175],
                [-2300, -825],
                [-1625, -450],
                [-225, 900],
                [275, -775],
                [2400, 150],
                [3825, -750],
                [2825, 150],
                [-1900, 875],
                [-3900, 850],
                [1150, 850],
                [-600, 425],
                [3350, 850],
                [2125, 475]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()
            //spawn.randomHigherTierMob(-1296, 407)
            powerUps.spawnStartingPowerUps(1906, 526);
            spawn.randomLevelBoss(1550, 200);
            spawn.secondaryBossChance(2675, -125)
            powerUps.addResearchToLevel() //needs to run after mobs are spawned
        },
        substructure() {
            level.announceText(-3800, -680, true)
            level.announceMobTypes()
            level.setPosToSpawn(-3800, -750);
            level.exit.x = 3750
            level.exit.y = -615
            level.exit.bottomOffset = 15;
            level.defaultZoom = 2000
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "#d0d5d5";
            color.map = "#444"

            const boost1 = level.boost(-2225, 1000, 1750)
            const boost2 = level.boost(3400, 1000, 1750)

            const lasers = []
            const center = { x: 2800, y: 200 }
            map[map.length] = Matter.Bodies.polygon(center.x, center.y, 20, 100) //center circle with lasers
            lasers.push(level.laser({ x: center.x, y: center.y }, { x: center.x, y: center.y })) //oscillating laser
            lasers[lasers.length - 1].oscillate = function () {
                const angle = -0.45 + Math.PI / 2 - 1.47 * Math.sin(0.02 * simulation.cycle) //oscillate around circle
                this.position = {
                    x: center.x + 102 * Math.cos(angle),
                    y: center.y + 102 * Math.sin(angle)
                }
                this.look = {
                    x: center.x + 2000 * Math.cos(angle),
                    y: center.y + 2000 * Math.sin(angle)
                }
            }
            lasers.push(level.laser({ x: center.x, y: center.y }, { x: center.x, y: center.y })) //oscillating laser
            lasers[lasers.length - 1].oscillate = function () {
                const angle = -0.45 + -Math.PI / 2 + 1.47 * Math.sin(0.02 * simulation.cycle) //oscillate around circle
                this.position = {
                    x: center.x + 102 * Math.cos(angle),
                    y: center.y + 102 * Math.sin(angle)
                }
                this.look = {
                    x: center.x + 2000 * Math.cos(angle),
                    y: center.y + 2000 * Math.sin(angle)
                }
            }

            lasers.push(level.laser({ x: -1500, y: -963 }, { x: -1500, y: 0 })) //oscillating laser
            lasers[lasers.length - 1].oscillate = function () {
                // if (this.countDown === 0) {}
                const angle = Math.PI / 2 + 0.6 * Math.sin(simulation.cycle * 0.02) //oscillate around down
                this.look = {
                    x: this.position.x + 600 * Math.cos(angle),
                    y: this.position.y + 600 * Math.sin(angle)
                }
            }

            lasers.push(level.laser({ x: 600, y: 580 }, { x: 600, y: 1000 })) //scrolling laser
            lasers[lasers.length - 1].oscillate = function () {
                this.position.x = 600 + 200 * Math.sin(simulation.cycle * 0.03)
                this.look.x = 600 + 400 * Math.sin(simulation.cycle * 0.03)
            }

            lasers.push(level.laser({ x: -115, y: -853 }, { x: 600, y: -50 }))
            if (Math.random() < 0.33) {
                lasers[lasers.length - 1].oscillate = function () { this.look.x = 300 + Math.abs(600 * Math.sin(simulation.cycle * 0.017)) }
            } else if (Math.random() < 0.5) {
                lasers[lasers.length - 1].oscillate = function () { this.look.x = 600 + 300 * Math.sin(simulation.cycle * 0.017) }
            } else {
                lasers[lasers.length - 1].oscillate = function () { this.look.x = 300 + (4 * simulation.cycle % 600) }
            }
            lasers.push(level.laser({ x: 2375, y: -876 }, { x: 2375, y: -300 })) //exit top
            lasers[lasers.length - 1].oscillate = function () {
                const angle = 1.4 + 1.15 * Math.sin(simulation.cycle * 0.021) //oscillate around down
                this.look = {
                    x: this.position.x + 2000 * Math.cos(angle),
                    y: this.position.y + 2000 * Math.sin(angle)
                }
            }
            lasers.push(level.laser({ x: 2375, y: -876 }, { x: 2375, y: -876 })) //exit top
            lasers[lasers.length - 1].oscillate = function () {
                const angle = 1.4 + 1.15 * Math.cos(simulation.cycle * 0.021) //oscillate around down
                this.look = {
                    x: this.position.x + 2000 * Math.cos(angle),
                    y: this.position.y + 2000 * Math.sin(angle)
                }
            }

            lasers.push(level.laser({ x: -3565, y: -915 }, { x: -3565, y: -710 })) //entrance door
            lasers.push(level.laser({ x: 3535, y: -915 }, { x: 3535, y: -575 })) //exit door

            if (Math.random() < 0.33) {
                lasers.push(level.laser({ x: -400, y: -713 }, { x: -400, y: -295 })) //pillar top
            } else if (Math.random() < 0.5) {
                lasers.push(level.laser({ x: -400, y: -250 }, { x: -400, y: 200 })) //pillar mid
            } else {
                lasers.push(level.laser({ x: -400, y: 250 }, { x: -400, y: 750 })) //pillar low
            }

            level.custom = () => {
                boost1.query();
                boost2.query();

                ctx.fillStyle = "#cacfcf"
                ctx.fillRect(2787, -425, 25, 650);
                ctx.fillRect(-600, -1050, 400, 1800);

                level.exit.drawAndCheck();
                level.enter.draw();
            };
            level.customTopLayer = () => {
                ctx.fillStyle = "rgba(0,255,255,0.1)" //"#d4f4f4" //exit
                ctx.fillRect(3535, -1050, 500, 475);

                //shadows
                ctx.fillStyle = "rgba(0,20,60,0.09)"
                ctx.fillRect(-4025, -1050, 1750, 2275);
                ctx.fillRect(-2025, -1050, 1050, 2175);
                ctx.fillRect(200, 0, 800, 975);
                ctx.fillRect(1400, -150, 650, 1175);
                ctx.fillRect(2200, -425, 1175, 1475);

                //rotate angle of lasers
                for (let i = 0; i < 7; i++) lasers[i].oscillate()
                for (let i = 0; i < lasers.length; i++) {
                    lasers[i].motionQuery()
                }
            };
            //boxes center on zero,zero with deep walls to hide background
            spawn.mapRect(4000, -2000, 2000, 4000); //right map wall
            spawn.mapRect(-6000, -2000, 2000, 4000); //left map wall
            spawn.mapRect(-6000, -4000, 12000, 3000); //map ceiling
            spawn.mapRect(-6000, 1000, 12000, 3000); //floor
            //entrance
            spawn.mapRect(-4000, -710, 450, 1800);
            spawn.mapVertex(-3565, -1013, "-140 0    -8 150   8 150   140 0"); //entrance door
            spawn.mapVertex(-3975, -975, "0 0    100 0   0 100"); //triangle at corner
            spawn.mapVertex(-2900, 272, "-650 0   0 -40   650 0    650 2000   -650 2000 ");  //angled floating structure
            spawn.mapVertex(-2900, -990, "-600 0  0 40  600 0"); //wide ceiling triangle
            //pillar 1
            spawn.mapVertex(-1500, -350, "-550 0   0 -40   550 0    550 350   0 390  -550 350 ");
            spawn.mapVertex(-1500, 535, "-550 0   0 -40   550 0    550 500   0 540  -550 500 ");
            spawn.mapVertex(-1500, -990, "-600 0  0 40  600 0");
            spawn.mapVertex(-1500, 990, "-550 0  0 -40  550 0   550 20   -550 20");
            //pillar 2
            spawn.mapVertex(-400, -875, "225 0  -225 0  -350 -300  350 -300");
            spawn.mapRect(-600, 200, 400, 50);
            spawn.mapRect(-600, -300, 400, 50);
            spawn.mapVertex(-400, 900, "350 0  -350 0  -225 -300  225 -300");
            //pillar 3
            spawn.mapVertex(600, 1000, "575 0  -575 0  -450 -100  450 -100");
            spawn.mapVertex(600, 500, "325 0  250 80  -250 80  -325 0  -250 -80  250 -80");
            spawn.mapRect(175, 450, 850, 100);
            spawn.mapVertex(600, 0, "425 -20  425 20  390 50  -390 50  -425 20  -425 -20  -390 -50  390 -50");
            //far right building
            spawn.mapRect(1600, 990, 450, 100);
            spawn.mapRect(2200, 990, 1175, 100);
            spawn.mapVertex(1500, 1015, "200 0  -200 0  -100 -100  100 -100");
            spawn.mapVertex(1500, 203, "-100 100  0 0   100 0   100 1000   -100 1000"); //left wall
            spawn.mapRect(1550, -300, 500, 200);
            spawn.mapVertex(2303.5, -347, "-100 100  0 0   100 0   100 500   -100 500"); //left wall
            spawn.mapRect(2350, -600, 1025, 200);
            spawn.mapVertex(2375, -975, "-140 0    -8 150   8 150   140 0");  //laser mount
            //exit
            spawn.mapRect(3525, -600, 550, 1675);
            spawn.mapVertex(3535, -1013, "-140 0    -8 150   8 150   140 0"); //entrance door
            spawn.mapVertex(3975, -990, "0 0    100 0   100 100"); //triangle at corner

            spawn.randomMobPositions = [
                [-1150, 900],
                [675, 750],
                [3100, 875],
                [2975, -775],
                [1675, -550],
                [700, -300],
                [-325, -425],
                [-1375, -675],
                [-1425, 100],
                [-500, 75],
                [625, 250],
                [2125, 375],
                [-500, 600],
                [-1950, 875],
                [800, -400],
                [1675, -600],
                [2825, 75]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()
            spawn.randomLevelBoss(2400, 600);
            spawn.secondaryBossChance(800, -300)
            //spawn.randomHigherTierMob(-1499, 122)
            powerUps.chooseRandomPowerUp(600, 375);
            powerUps.chooseRandomPowerUp(600, 925);
            powerUps.spawnStartingPowerUps(1750, -325);
            powerUps.addResearchToLevel() //needs to run after mobs are spawned
            powerUps.chooseRandomPowerUp(2825, 175);
            powerUps.chooseRandomPowerUp(2475, -650);
            powerUps.chooseRandomPowerUp(2100, 925);
            powerUps.chooseRandomPowerUp(625, -100);
        },
        corridor() {
            // simulation.fallHeight = 4000
            level.announceMobTypes()
            level.defaultZoom = 2400
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "#d0d5d5";
            color.map = "#444"

            powerUps.chooseRandomPowerUp(5925, -2125);
            powerUps.chooseRandomPowerUp(75, -4225);
            powerUps.chooseRandomPowerUp(2950, -1450);

            // level.isHorizontalFlipped = true
            let color1, color2
            if (simulation.isHorizontalFlipped) {
                level.announceText(14075, -550, true)
                level.setPosToSpawn(14075, -625);
                level.exit.x = -350
                level.exit.y = 505
                spawn.bodyRect(13525, -675, 50, 100);
                color1 = "rgba(0,20,60,0.09)"
                color2 = "rgba(0,255,255,0.1)"
                spawn.mapVertex(13800, -600, "0 -325  -50 -300  -50 300  50 300  50 -300");

            } else {
                level.announceText(-350, 580, true)
                level.setPosToSpawn(-350, 475);
                level.exit.x = 14025
                level.exit.y = -590
                level.exit.bottomOffset = 15;
                spawn.bodyRect(-225, 475, 50, 50);
                color1 = "rgba(0,255,255,0.1)"
                color2 = "rgba(0,20,60,0.09)"
            }
            if (simulation.isHorizontalFlipped) spawn.mapRect(14015, -585, 120, 75); //Keep the entrance platform on the reversed route.

            const buttonLeft = level.button(-4100, 991)
            const buttonRight = level.button(4050, 991)
            buttonLeft.isUp = true
            // const buttonCamera = level.button(940, -1545)
            // buttonRight.isUp = false
            const boosts = []
            boosts.push(level.boost(-3650, 990, 2700, 1.45))
            boosts.push(level.boost(3325, 990, 1600, 1.4))
            boosts.push(level.boost(7960, -1110, 1650, 2.3))
            boosts.push(level.boost(13345, -460, 2070, 2.35))

            const fizzlers = []
            fizzlers.push(level.fizzler({ x: -135, y: 265 }, { x: -135, y: 535 }))
            fizzlers.push(level.fizzler({ x: -3850, y: 650 }, { x: -3850, y: 1025 }))
            fizzlers.push(level.fizzler({ x: 3875, y: 675 }, { x: 3875, y: 1025 }))
            fizzlers.push(level.fizzler({ x: 13425, y: -1275 }, { x: 13425, y: -550 }))

            const movers = []
            const baseMoverSpeed = 15
            movers.push(level.mover(-3550, 995, 6875, 150, -baseMoverSpeed))
            movers.push(level.mover(225, -1190, 2450, 50, -baseMoverSpeed))
            movers.push(level.mover(-3000, -1190, 3000, 50, baseMoverSpeed))
            movers.push(level.mover(4000, -2025, 2000, 150, -23))
            movers.push(level.mover(8000, -1125, 2000, 150, -23))
            movers.push(level.mover(3775, -425, 1650, 150, 20))
            movers.push(level.mover(5425, -425, 1925, 150, 40))
            movers.push(level.mover(7350, -425, 6000, 150, 60))

            function setMoverDirection(index, VxGoal, force) {
                movers[index].VxGoal = VxGoal
                movers[index].pushForce = force
            }
            level.custom = () => {
                // buttonCamera.query()
                // if (!buttonCamera.isUp) {
                //     simulation.setCameraPosition(100, -1000, 0.29)
                //     //block spawner
                //     spawn.mapRect(0, -2375, 200, 100);
                //     if (!(simulation.cycle % 10) && !m.isTimeDilated && body.length < 200) {
                //         const where = { x: 112, y: -3800 }
                //         // simulation.drawList.push({ x: where.x + 100 * (Math.random() - 0.5), y: where.y + 100 * (Math.random() - 0.5), radius: 11, color: "rgba(0,160,255,0.5)", time: 10 });

                //         let makeBlock = function (where, size) {
                //             const sides = Math.floor(4 + 6 * Math.random() * Math.random())
                //             body[body.length] = Matter.Bodies.polygon(where.x, where.y, sides, size, {
                //                 friction: 0.05,
                //                 frictionAir: 0.001,
                //                 collisionFilter: {
                //                     category: cat.body,
                //                     mask: cat.player | cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet
                //                 },
                //                 classType: "body",
                //                 density: 0.001,
                //             });
                //             const who = body[body.length - 1]
                //             Composite.add(engine.world, who); //add to world
                //         }
                //         makeBlock({ x: where.x, y: where.y }, Math.floor(20 + 35 * Math.random() * Math.random()))
                //     }
                // }
                ctx.fillStyle = "#c8cccc"//background color is "#d0d5d5"
                ctx.fillRect(-2150, 675, 500, 400);
                ctx.fillRect(-1050, 675, 500, 400);
                ctx.fillRect(750, 675, 500, 400);
                ctx.fillRect(1850, 675, 500, 400);
                ctx.fillRect(-2250, -2425, 700, 1325);
                ctx.fillRect(-1150, -2400, 700, 1300);
                ctx.fillRect(650, -2375, 700, 1325);
                ctx.fillRect(1750, -2375, 700, 1350);
                ctx.fillRect(8000, -2425, 2000, 2225);
                ctx.fillRect(4000, -2375, 2000, 2100);
                ctx.fillRect(11125, -2425, 1000, 2150)
                level.exit.drawAndCheck();
                level.enter.draw();
                if (buttonRight.isUp) {
                    buttonRight.query();
                    if (!buttonRight.isUp) {
                        simulation.nextStep(() => buttonLeft.isUp = true);
                        setMoverDirection(0, -baseMoverSpeed, -0.0005)
                        const list = Matter.Query.region(body, buttonLeft) //are any blocks colliding with this
                        if (list.length > 0) Matter.Body.setVelocity(list[0], { x: baseMoverSpeed, y: -20 });
                    }
                } else if (buttonLeft.isUp) {
                    buttonLeft.query();
                    if (!buttonLeft.isUp) {
                        simulation.nextStep(() => buttonRight.isUp = true);
                        setMoverDirection(0, 20, 0.0005)
                        const list = Matter.Query.region(body, buttonRight) //are any blocks colliding with this
                        if (list.length > 0) Matter.Body.setVelocity(list[0], { x: -15, y: -20 });
                    }
                }
                buttonRight.draw();
                buttonLeft.draw();
                for (let i = 0; i < movers.length; i++) movers[i].push();
                for (let i = 0; i < boosts.length; i++) boosts[i].query();
            };
            level.customTopLayer = () => {
                for (let i = 0; i < fizzlers.length; i++) fizzlers[i].query();
                ctx.fillStyle = color1 //exit
                ctx.fillRect(13400, -1325, 1000, 825);
                //shadows
                ctx.fillStyle = color2
                ctx.fillRect(-500, 225, 494, 350);
                ctx.fillStyle = "rgba(0,5,10,0.06)"
                ctx.beginPath();
                ctx.moveTo(0, -1180)
                ctx.lineTo(225, -1180)
                ctx.lineTo(3220, 669)
                ctx.lineTo(3180, 1010)
                ctx.lineTo(-2960, 1010)
                ctx.lineTo(-2995, 674)
                ctx.fill()
                ctx.beginPath();
                //right button room
                ctx.beginPath();
                ctx.moveTo(3780, 720)
                ctx.lineTo(4325, 720)
                ctx.lineTo(4325, 1010)
                ctx.lineTo(3810, 1010)
                ctx.fill()
                //left button room
                ctx.beginPath();
                ctx.moveTo(-3755, 675)
                ctx.lineTo(-3785, 1010)
                ctx.lineTo(-4250, 1010)
                ctx.lineTo(-4250, 675)
                ctx.fill()
                ctx.fillStyle = simulation.draw.mapColor("rgba(68, 68, 68,0.9)")
                ctx.fillRect(-50, -4300, 325, 1950);
                for (let i = 0; i < movers.length; i++) movers[i].draw();
            };
            spawn.mapRect(-6000, 1000, 12000, 3000); //floor
            spawn.mapRect(-6000, -4300, 6020, 1950);
            spawn.mapRect(205, -4300, 15120, 1950);
            spawn.mapVertex(-250, 602.5, "-200 0  235 0 400 50  400 150  -200 150");
            if (simulation.isHorizontalFlipped) level.exit.bottomOffset = map[map.length - 1].bounds.min.y - level.exit.y;
            spawn.mapVertex(-3675, -2275, "0 0  500 0  0 500");
            spawn.mapVertex(13275, -2275, "0 0  -500 0  0 500");
            spawn.mapRect(-525, -1175, 525, 1450);
            spawn.mapRect(225, -1175, 3000, 1850);
            spawn.mapRect(-3000, -1175, 2525, 1850);
            spawn.mapRect(-4350, -2500, 600, 3175);
            spawn.mapRect(-6000, -2350, 1775, 3350);
            spawn.mapVertex(-1900, 675, "-350 0  -250 100  250 100  350 0");
            spawn.mapVertex(-800, 675, "-350 0  -250 100  250 100  350 0");
            spawn.mapVertex(1000, 675, "-350 0  -250 100  250 100  350 0");
            spawn.mapVertex(2100, 675, "-350 0  -250 100  250 100  350 0");

            spawn.mapVertex(-1900, -1450, "-400 -40  -350 -90   350 -90 400 -40   400 40 350 90  -350 90 -400 40");
            spawn.mapVertex(-800, -1450, "-400 -40  -350 -90   350 -90 400 -40   400 40 350 90  -350 90 -400 40");
            spawn.mapVertex(1000, -1450, "-400 -40  -350 -90   350 -90 400 -40   400 40 350 90  -350 90 -400 40");
            spawn.mapVertex(2100, -1450, "-400 -40  -350 -90   350 -90 400 -40   400 40 350 90  -350 90 -400 40");

            spawn.mapVertex(-1900, -2350, "-450 0  -350 100  350 100  450 0");
            spawn.mapVertex(-800, -2350, "-450 0  -350 100  350 100  450 0");
            spawn.mapVertex(1000, -2350, "-450 0  -350 100  350 100  450 0");
            spawn.mapVertex(2100, -2350, "-450 0  -350 100  350 100  450 0");
            spawn.mapRect(-1500, 840, 300, 20);
            spawn.mapRect(1400, 840, 300, 20);
            //ramp to catch blocks
            spawn.mapVertex(3001, -1260, "0 0  400 -200  550 -200  550 75  0 75");
            spawn.mapVertex(4100, -1100, "-625 0  -600 -60  600 -60  625 0  600 60  -600 60");
            spawn.mapVertex(5550, -750, "-625 0  -600 -60  600 -60  625 0  600 60  -600 60");
            spawn.mapVertex(11625, -900, "-525 0  -500 -50  500 -50  525 0  500 50  -500 50");
            //base for mover
            spawn.mapVertex(5000, -1935, "-1050 0  -1000 -90  1000 -90  1050 0  1000 90  -1000 90");
            spawn.mapVertex(9000, -1035, "-1050 0  -1000 -90  1000 -90  1050 0  1000 90  -1000 90");
            spawn.mapVertex(5000, -2370, "-1200 0  -1000 100  1000 100  1200 0");
            spawn.mapVertex(9000, -2310, "-1200 0  -1000 100  1000 100  1200 0");
            spawn.mapVertex(11625, -2310, "-600 0  -500 100  500 100  600 0");
            spawn.mapRect(3775, -400, 675, 1125);
            spawn.mapRect(4300, -400, 11025, 4400);
            //exit
            spawn.mapRect(13400, -575, 1925, 300);
            spawn.mapRect(14275, -2375, 1050, 2050);
            spawn.mapRect(13400, -2375, 900, 1125);

            //blocks on movers
            spawn.bodyRect(-200, 950, 50, 50);
            spawn.bodyRect(-1100, 925, 65, 75);
            spawn.bodyRect(-2275, 975, 70, 25);
            spawn.bodyRect(-3325, 925, 75, 75);
            spawn.bodyRect(-2950, -1225, 90, 25);
            spawn.bodyRect(-1425, -1275, 45, 75);
            spawn.bodyRect(600, -1275, 70, 75);
            spawn.bodyRect(1900, -1225, 90, 50);
            spawn.bodyRect(4250, -2100, 115, 50);
            spawn.bodyRect(2175, 900, 100, 65);
            spawn.bodyRect(4075, -450, 75, 20);
            spawn.bodyRect(8350, -1175, 90, 50);
            spawn.bodyRect(6525, -525, 70, 100);
            spawn.bodyRect(12025, -475, 130, 50);
            spawn.bodyRect(625, 950, 55, 45);
            spawn.bodyRect(6250, -450, 55, 25);
            spawn.bodyRect(3950, -475, 46, 53);
            //other blocks
            spawn.bodyRect(3525, -1300, 100, 125, 0.6);
            spawn.bodyRect(11550, -1150, 100, 200, 0.4);

            spawn.randomMobPositions = [
                [-1775, -1650],
                [950, -1775],
                [1550, 775],
                [4500, -1250],
                [11400, -1300],
                [-800, -1675],
                [-1325, 775],
                [2050, -1625],
                [3100, -1475],
                [5400, -900],
                [11950, -1025],
                [-925, -1700],
                [2025, -1725],
                [1575, 775],
                [-1350, 775],
                [11925, -1275],
                [4325, -1425],
                [5425, -950],
                [3575, 375],
                [8450, -575],
                [6900, -600],
                [9800, -1350],
                [10600, -600],
                [-2975, -1300]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()
            spawn.randomGroup(5300, -1400, 1.3);
            const bossSpawn = [{ x: -1900, y: -1825 }, { x: 2025, y: -1825 }, { x: 950, y: -1825 }, { x: -850, y: -1825 }]
            const where = bossSpawn[Math.floor(Math.random() * bossSpawn.length)]
            if (level.levelsCleared > 7) { //T3
                spawn.randomLevelBoss(where.x, where.y, ["historyBoss", "laserLayerBoss", "conductorBoss", "stentorBoss3"]);
            } else if (level.levelsCleared > 3) { //T2
                spawn.randomLevelBoss(where.x, where.y, ["blockBoss", "pulsarBoss", "spawnerBossCulture"]);
            } else {  //T1
                spawn.randomLevelBoss(where.x, where.y, ["shooterBoss", "shieldingBoss", "stentorBoss"]);
            }
            spawn.secondaryBossChance(3486, -557, [Math.random() < 0.5 ? "trainBoss" : "trainBoss2"]);
            // spawn.secondaryBossChance(3486, -557, ["trainBoss2"]);
            powerUps.spawnStartingPowerUps(11750, -1000);
            powerUps.addResearchToLevel() //needs to run after mobs are spawned
        },
        refinery() {
            level.exit.bottomOffset = simulation.isHorizontalFlipped ? 25 : 20;
            if (simulation.isHorizontalFlipped) {
                level.announceText(4350, 325, true)
                level.setPosToSpawn(4350, 250);
                level.exit.x = -4375
                level.exit.y = 115
            } else {
                level.announceText(-4325, 175, true)
                level.setPosToSpawn(-4325, 100);
                level.exit.x = 4300
                level.exit.y = 280
            }
            level.defaultZoom = 2000
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "#c8c5c3"
            color.map = "#474444"
            const backgroundMapColor = "#c1bdba"
            const backgroundRects = [
                { x: -1875, y: -150, width: 1000, height: 100 },
                { x: -3625, y: -700, width: 750, height: 100 },
                { x: -3125, y: -1025, width: 100, height: 725 },
                { x: -3275, y: 350, width: 100, height: 400 },
                { x: -1700, y: -450, width: 100, height: 915 },
                { x: -2000, y: -1075, width: 100, height: 1325 },
                { x: -600, y: 800, width: 100, height: 200 },
                { x: -1400, y: 750, width: 400, height: 100 },
                { x: 1025, y: 750, width: 950, height: 100 },
                { x: 775, y: -1100, width: 350, height: 2300 },
                { x: 2875, y: -1050, width: 350, height: 1000 },
                { x: 3275, y: 425, width: 300, height: 100 },
                { x: -850, y: -1025, width: 100, height: 575 },
                { x: -350, y: -1025, width: 100, height: 250 },
                { x: 1616, y: -581, width: 625, height: 100 }
            ]

            const buttons = []
            //buttons across the furnace floor
            // buttons.push(level.button(-2465, 993, 126))
            const x = 2925
            buttons.push(level.button(887 - x, 963, 126))
            spawn.mapRect(630 - x, 990, 640, 100);
            spawn.mapRect(660 - x, 980, 580, 100);
            spawn.mapRect(690 - x, 970, 520, 100);


            buttons.push(level.button(887, 963, 126))
            spawn.mapRect(630, 990, 640, 100);
            spawn.mapRect(660, 980, 580, 100);
            spawn.mapRect(690, 970, 520, 100);

            // buttons.push(level.button(2335, 993, 126))
            //buttons on the safe doorway ledges
            buttons.push(level.button(-4075, 130, 126))
            buttons.push(level.button(3925, 133, 126))
            const hazard = level.hazard(-3600, -1000, 7150, 2000, 0.0006)
            for (const button of buttons) button.autopilotHeat = hazard
            const doors = []
            doors.push(level.door(-3650, -150, 35, 275, 225, 5))
            doors.push(level.door(3565, -150, 35, 325, 275, 5))
            const hazardCooldownCycles = 22 * 60
            const hazardPreviewCycles = 6 * 60
            let hazardState = "burning"
            let hazardStateCycles = 0

            const hangingBodyRadius = 70
            const hangingBodyHalfStraight = 330
            const hangingBodyEndSegments = 20
            const hangingBodyVertices = []
            for (let i = 0; i <= hangingBodyEndSegments; i++) {
                const angle = -Math.PI / 2 + Math.PI * i / hangingBodyEndSegments
                hangingBodyVertices.push(`${(hangingBodyHalfStraight + hangingBodyRadius * Math.cos(angle)).toFixed(3)} ${(hangingBodyRadius * Math.sin(angle)).toFixed(3)}`)
            }
            for (let i = 0; i <= hangingBodyEndSegments; i++) {
                const angle = Math.PI / 2 + Math.PI * i / hangingBodyEndSegments
                hangingBodyVertices.push(`${(-hangingBodyHalfStraight + hangingBodyRadius * Math.cos(angle)).toFixed(3)} ${(hangingBodyRadius * Math.sin(angle)).toFixed(3)}`)
            }
            spawn.bodyVertex(175, 500, hangingBodyVertices.join(" "))
            const hangingBody = body[body.length - 1]
            hangingBody.frictionAir = 0.001
            hangingBody.isNotHoldable = true
            const hangingConstraints = []
            hangingConstraints.push(cons[cons.length] = Constraint.create({
                pointA: { x: -300, y: -727 },
                pointB: { x: -350, y: -50 },
                bodyB: hangingBody,
                stiffness: 0.0005,
                damping: 0,
            }))
            Composite.add(engine.world, hangingConstraints[hangingConstraints.length - 1]);
            hangingConstraints.push(cons[cons.length] = Constraint.create({
                pointA: { x: 650, y: -724 },
                pointB: { x: 350, y: -50 },
                bodyB: hangingBody,
                stiffness: 0.0005,
                damping: 0
            }))
            Composite.add(engine.world, hangingConstraints[hangingConstraints.length - 1]);
            const hangingConstraintStartLengths = hangingConstraints.map(constraint => constraint.length)

            const hangingBodyTopX = 175
            const horizontalAngle = Math.asin((hangingConstraints[1].pointA.y - hangingConstraints[0].pointA.y) / (hangingConstraints[1].pointB.x - hangingConstraints[0].pointB.x))
            const horizontalCos = Math.cos(horizontalAngle)
            const horizontalSin = Math.sin(horizontalAngle)
            const leftAttachmentX = hangingBodyTopX + hangingConstraints[0].pointB.x * horizontalCos - hangingConstraints[0].pointB.y * horizontalSin
            const rightAttachmentX = hangingBodyTopX + hangingConstraints[1].pointB.x * horizontalCos - hangingConstraints[1].pointB.y * horizontalSin
            const hangingConstraintMinLengths = [
                leftAttachmentX - hangingConstraints[0].pointA.x,
                hangingConstraints[1].pointA.x - rightAttachmentX
            ]

            const hangingBodyTravelCycles = 4 * 60
            let hangingBodyMotionCycle = 0

            level.custom = () => {
                ctx.fillStyle = backgroundMapColor
                for (let i = 0; i < backgroundRects.length; i++) {
                    const rect = backgroundRects[i]
                    ctx.fillRect(rect.x, rect.y, rect.width, rect.height)
                }
                if (!m.isTimeDilated) {
                    hangingBodyMotionCycle = (hangingBodyMotionCycle + 1) % (2 * hangingBodyTravelCycles)
                    const phase = hangingBodyMotionCycle / hangingBodyTravelCycles
                    const progress = phase <= 1 ? phase : 2 - phase
                    const smoothProgress = 0.5 - 0.5 * Math.cos(Math.PI * progress)
                    for (let i = 0; i < hangingConstraints.length; i++) {
                        hangingConstraints[i].length = hangingConstraintStartLengths[i] + (hangingConstraintMinLengths[i] - hangingConstraintStartLengths[i]) * smoothProgress
                    }
                }
                for (let i = 0; i < buttons.length; i++) {
                    if (hazardState === "cooldown") {
                        buttons[i].isUp = false
                    } else {
                        const wasUp = buttons[i].isUp
                        buttons[i].query();
                        if (wasUp && !buttons[i].isUp) {
                            hazard.isOn = false
                            hazardState = "cooldown"
                            hazardStateCycles = hazardCooldownCycles
                            level.inGameText(buttons[i].min.x + buttons[i].width / 2 + 5, buttons[i].max.y + 55, hazardState, 180)
                        }
                    }
                }
                if (hazardState === "cooldown") {
                    for (let i = 0; i < buttons.length; i++) buttons[i].isUp = false
                }
                for (let i = 0; i < buttons.length; i++) {
                    buttons[i].draw();
                }
                for (let i = 0; i < doors.length; i++) {
                    doors[i].isClosing = hazardState === "burning"
                    doors[i].openClose();
                }
                level.exit.drawAndCheck();
                level.enter.draw();
            };
            level.customTopLayer = () => {
                if (!m.isTimeDilated) {
                    if (hazardState === "burning") {
                        hazard.heatQuery();
                    } else if (hazardState === "cooldown") {
                        hazardStateCycles--
                        if (hazardStateCycles <= 0) {
                            hazardState = "preview"
                            hazardStateCycles = hazardPreviewCycles
                        }
                    } else {
                        const opacity = 0.3 * (1 - hazardStateCycles / hazardPreviewCycles) + 0.06 * Math.random()
                        hazard.heatWarning(opacity)
                        hazardStateCycles--
                        if (hazardStateCycles <= 0) {
                            hazard.isOn = true
                            hazardState = "burning"
                        }
                    }
                }
                if (hazardState !== "cooldown") {
                    ctx.beginPath()
                    for (let i = 0; i < 3; i++) {
                        const x = buttons[i].min.x + buttons[i].width / 2
                        const y = buttons[i].max.y
                        ctx.moveTo(x + 200, y)
                        ctx.arc(x, y, 150, 0, 2 * Math.PI)
                    }
                    ctx.fillStyle = `rgba(255,255,255,${0.15 + 0.15 * Math.random()})`
                    ctx.fill()
                    ctx.beginPath()
                    for (let i = 0; i < 3; i++) {
                        const x = buttons[i].min.x + buttons[i].width / 2
                        const y = buttons[i].max.y
                        ctx.moveTo(x + 200, y)
                        ctx.arc(x, y, 325, 0, 2 * Math.PI)
                    }
                    ctx.fillStyle = `rgba(255,255,255,${0.07 + 0.07 * Math.random()})`
                    ctx.fill()
                    // ctx.strokeStyle = "#fff"
                    // ctx.lineWidth = 4
                    // ctx.stroke()
                }

                ctx.beginPath()
                for (let i = 0; i < hangingConstraints.length; i++) {
                    const constraint = hangingConstraints[i]
                    ctx.moveTo(constraint.pointA.x, constraint.pointA.y)
                    ctx.lineTo(constraint.bodyB.position.x + constraint.pointB.x, constraint.bodyB.position.y + constraint.pointB.y)
                }
                ctx.lineWidth = 1
                ctx.strokeStyle = "rgba(0,0,0,0.2)"
                ctx.stroke()
                for (let i = 0; i < doors.length; i++) doors[i].draw();

                ctx.fillStyle = "rgba(0,20,60,0.09)"
                if (simulation.isHorizontalFlipped) {
                    ctx.fillRect(3550, -150, 975, 500);
                    ctx.fillStyle = "rgba(0,255,255,0.1)"
                    ctx.fillRect(-4525, -125, 925, 275);
                } else {
                    ctx.fillRect(-4525, -125, 925, 275);
                    ctx.fillStyle = "rgba(0,255,255,0.1)"
                    ctx.fillRect(3550, -150, 975, 500);
                }
            };

            //pipes
            const pipeJunction = (x, y, radius = 50) => {
                map[map.length] = Bodies.circle(x, y, radius, undefined, 32)
            }
            const diagonalPipe = (x1, y1, x2, y2) => {
                const dx = x2 - x1
                const dy = y2 - y1
                const segment = map[map.length] = Bodies.rectangle((x1 + x2) / 2, (y1 + y2) / 2, Math.hypot(dx, dy), 100)
                Matter.Body.setAngle(segment, Math.atan2(dy, dx))
            }
            spawn.mapRect(-3225, 700, 825, 100);
            spawn.mapRect(-2400, 415, 750, 100);
            spawn.mapRect(-2450, 465, 100, 285);
            pipeJunction(-2400, 750)
            pipeJunction(-2400, 465)
            pipeJunction(-3225, 750)
            pipeJunction(-1650, 465)

            spawn.mapRect(-2475, -150, 625, 100);
            spawn.mapRect(-3075, -350, 475, 100);
            diagonalPipe(-2600, -300, -2475, -100)
            pipeJunction(-2600, -300)
            pipeJunction(-2475, -100)
            pipeJunction(-3075, -300)
            pipeJunction(-1850, -100)

            spawn.mapRect(-2275, -500, 625, 100);
            spawn.mapRect(-2875, -700, 475, 100);
            diagonalPipe(-2400, -650, -2275, -450)
            pipeJunction(-2400, -650)
            pipeJunction(-2275, -450)
            pipeJunction(-2875, -650)
            pipeJunction(-1650, -450)

            spawn.mapRect(-1950, 200, 900, 100);
            spawn.mapRect(-1100, 250, 100, 550);
            spawn.mapRect(-1050, 750, 500, 100);
            pipeJunction(-1050, 250)
            pipeJunction(-1050, 800)
            pipeJunction(-1950, 250)
            pipeJunction(-550, 800)

            spawn.mapRect(-900, -150, 425, 100);
            spawn.mapRect(-525, -450, 100, 350);
            spawn.mapRect(-800, -500, 325, 100);
            pipeJunction(-475, -100)
            pipeJunction(-475, -450)
            pipeJunction(-800, -450)
            pipeJunction(-900, -100)

            //big pipe
            spawn.mapRect(950, -250, 2100, 350);
            spawn.mapRect(2225, -575, 350, 500);
            spawn.mapRect(775, -75, 350, 525);
            spawn.mapRect(-1575, 925, 350, 125);
            pipeJunction(3050, -75, 175)
            pipeJunction(950, -75, 175)
            pipeJunction(2400, -575, 175)
            pipeJunction(950, 450, 175)
            pipeJunction(-1400, 925, 175)

            spawn.mapRect(2850, 425, 425, 100);
            spawn.mapRect(2800, 475, 100, 325);
            spawn.mapRect(1975, 750, 875, 100);
            pipeJunction(2850, 475)
            pipeJunction(2850, 800)
            pipeJunction(3275, 475)
            pipeJunction(1975, 800)

            spawn.mapRect(-300, -825, 1650, 100);
            diagonalPipe(1350, -775, 1616, -531)
            pipeJunction(-300, -775)
            pipeJunction(1350, -775)
            pipeJunction(1616, -531)

            spawn.mapRect(-3650, 300, 425, 100);
            pipeJunction(-3225, 350)

            //outer shell
            spawn.mapRect(4500, -2000, 1500, 4000); //right wall
            spawn.mapRect(-6000, -2000, 1475, 4000); //left wall
            spawn.mapRect(-6000, -4000, 12000, 3000); //ceiling
            spawn.mapRect(-6000, 1000, 12000, 3000); //floor

            //entrance
            spawn.mapRect(-4550, -1050, 950, 925);
            spawn.mapRect(-4550, 140, 950, 900);
            // spawn.mapRect(-4550, 130, 175, 25);
            spawn.mapRect(-4200, 130, 525, 100);
            spawn.mapRect(-3825, 120, 225, 100);

            //exit
            if (simulation.isHorizontalFlipped) spawn.mapRect(4300, 290, 100, 25); //Entrance step on the reversed route.
            spawn.mapRect(4050, 300, 475, 700);
            spawn.mapRect(3550, -1025, 1000, 900);
            spawn.mapRect(3550, 150, 625, 900);
            spawn.mapRect(3650, 140, 475, 25);
            spawn.mapVertex(4510, -135, "0 0  -500 0  0 500");

            //blocks//commented out because the blocks float up from the burn effect and can destroy mobs too early
            spawn.bodyRect(-2575, 550, 125, 150, 0.4);
            spawn.bodyRect(-2675, -475, 75, 125, 0.4);
            spawn.bodyRect(-650, -550, 300, 50, 0.4);
            spawn.bodyRect(1125, -425, 100, 175, 0.4);
            spawn.bodyRect(775, 800, 75, 200, 0.4);
            spawn.bodyRect(2575, -350, 100, 100, 0.4);
            spawn.bodyRect(2525, 625, 75, 125, 0.4);
            spawn.bodyRect(-3925, 175, 25, 25, 0.4);
            spawn.bodyRect(-3600, 225, 75, 75, 0.4);

            //mobs
            spawn.randomMobPositions = [
                [-2750, -800],
                [-775, -325],
                [500, -900],
                [2400, -800],
                [3275, -250],
                [3075, 275],
                [3150, 700],
                [2325, 625],
                [-375, 775],
                [-775, 650],
                [-1600, 100],
                [-2350, -275],
                [-3325, 150],
                [-3450, 750],
                [-2900, 925],
                [-2175, 300],
                [-1375, 125],
                [-700, -200],
                [-550, -650],
                [1175, -900],
                [1125, -300],
                [1050, 825],
                [1800, 925],
                [2250, 675],
                [3100, 900],
                [2850, -300],
                [-1550, 100],
                [-2225, 350]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()


            const bossSpawn = Math.random() < 0.5 ? { x: 944, y: -498 } : { x: -1327, y: -580 }
            spawn.randomLevelBoss(bossSpawn.x, bossSpawn.y)
            const secondaryBossSpawn = Math.random() < 0.5 ? { x: 1573, y: 506 } : { x: -697, y: 346 }
            spawn.secondaryBossChance(secondaryBossSpawn.x, secondaryBossSpawn.y)

            powerUps.chooseRandomPowerUp(-2520, -740);
            powerUps.chooseRandomPowerUp(-547, -608);
            powerUps.chooseRandomPowerUp(421, -870);
            powerUps.chooseRandomPowerUp(2631, -324);
            powerUps.chooseRandomPowerUp(-2641, -365);
            powerUps.chooseRandomPowerUp(2951, 975);
            powerUps.chooseRandomPowerUp(-1687, 948);
            powerUps.spawnStartingPowerUps(-606, -213)
            powerUps.addResearchToLevel() //needs to run after mobs are spawned

        },
        vault() {
            level.setPosToSpawn(-200, -50); //original spawn
            // level.setPosToSpawn(9813, -114); //testing spawn

            level.exit.x = 10525
            level.exit.y = -30
            spawn.mapRect(level.exit.x, level.exit.y + 20, 100, 20)
            level.defaultZoom = 2000
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "#c8c5c3"
            color.map = "#474444"


            const keys = []
            keys.push(level.key(-400, -25, level.keyColors[0]))
            keys.push(level.key(-400, -73, level.keyColors[1]))
            keys.push(level.key(-400, -110, level.keyColors[2]))

            //!!!!!!! for testing spawn keys into keyButtons  UNDO!!!!!!
            // keys.push(level.key(42, -34, level.keyColors[2]))
            // keys.push(level.key(4441, -17, level.keyColors[1]))
            // keys.push(level.key(10041, -21, level.keyColors[0]))

            const keyStartPositions = keys.map(key => ({ x: key.position.x, y: key.position.y }))

            const keyButtons = []
            keyButtons.push(level.keyButton(0, 0, level.keyColors[2]))
            keyButtons.push(level.keyButton(4400, 0, level.keyColors[1]))
            keyButtons.push(level.keyButton(10000, 0, level.keyColors[0]))

            const doors = []
            doors.push(level.door(193, -374, 40, 375, 280, 2))
            doors.push(level.door(4622.5, -374, 80, 375, 280, 2))
            doors.push(level.door(10217.5, -374, 40, 375, 280, 2))
            const blackoutFadeCycles = 30
            const blackoutZones = [
                { x: 220, y: -1452, width: 4507, height: 1454, fade: 0, isFading: false },
                { x: 4662.5, y: -2152, width: 5614.5, height: 2204, fade: 0, isFading: false },
                { x: 10237.5, y: -502, width: 1789.5, height: 529, fade: 0, isFading: false }
            ]
            const playerBlackoutZone = { x: 10885, y: -500, width: 1200, height: 525, fade: 0, isFading: false }
            for (let i = 0; i < doors.length; i++) doors[i].isClosing = true

            const moverSpeed = 8
            const movers = []
            movers.push(level.mover(1375, -10, 2250, 75, -moverSpeed))
            const moverButton = level.button(1200, 0)
            const boosts = []
            boosts.push(level.boost(5192, -10, 1000, 1.35))


            const hangingHexagonRadius = 22.5
            const hangingHexagonTorque = 0.0000005
            const hangingLaserLength = 2000
            const hangingLaserNozzleDistance = hangingHexagonRadius + 2
            let isHangingLaserRigSpawned = false
            let hangingHexagon = null
            let hangingHexagonConstraint = null
            let hangingLasers = []
            function spawnHangingLaserRig() {
                if (isHangingLaserRigSpawned) return
                const hangingHexagonVertices = `${hangingHexagonRadius} 0  ${hangingHexagonRadius / 2} ${hangingHexagonRadius * Math.sqrt(3) / 2}  ${-hangingHexagonRadius / 2} ${hangingHexagonRadius * Math.sqrt(3) / 2}  ${-hangingHexagonRadius} 0  ${-hangingHexagonRadius / 2} ${-hangingHexagonRadius * Math.sqrt(3) / 2}  ${hangingHexagonRadius / 2} ${-hangingHexagonRadius * Math.sqrt(3) / 2}`
                spawn.bodyVertex(11475, -289, hangingHexagonVertices, {
                    density: 0.002,
                    friction: 0.05,
                    frictionAir: 0.01,
                    restitution: 0.2,
                    isNotHoldable: true
                })
                hangingHexagon = body[body.length - 1]
                hangingHexagonConstraint = Constraint.create({
                    pointA: { x: 11475, y: -475 },
                    bodyB: hangingHexagon,
                    length: 0,
                    stiffness: 0.001,
                    damping: 0.0001
                })
                cons.push(hangingHexagonConstraint)
                Composite.add(engine.world, hangingHexagonConstraint)

                hangingLasers = [
                    { side: -1, laser: level.laser({ x: 0, y: 0 }, { x: 0, y: 0 }) },
                    { side: 1, laser: level.laser({ x: 0, y: 0 }, { x: 0, y: 0 }) }
                ]
                for (let i = 0; i < hangingLasers.length; i++) hangingLasers[i].laser.emitterBody = hangingHexagon
                isHangingLaserRigSpawned = true
                updateHangingLasers()
            }
            function updateHangingLasers() {
                if (!isHangingLaserRigSpawned) return
                const cos = Math.cos(hangingHexagon.angle)
                const sin = Math.sin(hangingHexagon.angle)
                for (let i = 0; i < hangingLasers.length; i++) {
                    const hangingLaser = hangingLasers[i]
                    const directionX = hangingLaser.side * cos
                    const directionY = hangingLaser.side * sin
                    hangingLaser.laser.position.x = hangingHexagon.position.x + hangingLaserNozzleDistance * directionX
                    hangingLaser.laser.position.y = hangingHexagon.position.y + hangingLaserNozzleDistance * directionY
                    hangingLaser.laser.look.x = hangingLaser.laser.position.x + hangingLaserLength * directionX
                    hangingLaser.laser.look.y = hangingLaser.laser.position.y + hangingLaserLength * directionY
                }
            }

            level.custom = () => {
                //1st room, the bodies of the structures, drawn behind the map
                ctx.fillStyle = "#b7b3b1"
                ctx.fillRect(250, -575, 660, 275); //guard room
                ctx.fillRect(1400, -1350, 350, 550); //loading chute
                ctx.fillRect(1475, -520, 200, 270); //chute into the conveyor housing
                ctx.fillRect(2325, -1350, 350, 250); //press, ceiling to head
                ctx.fillRect(2330, -850, 340, 300); //press, head to base
                ctx.fillRect(3175, -1400, 200, 575); //safe hoist
                ctx.fillRect(3950, -775, 650, 225); //office
                if (!isHangingLaserRigSpawned && m.pos.x >= 10900) spawnHangingLaserRig()
                if (isHangingLaserRigSpawned && !m.isTimeDilated) hangingHexagon.torque += hangingHexagon.inertia * hangingHexagonTorque
                let rightmostClosedDoor = null
                for (let i = 0; i < doors.length; i++) {
                    if (doors[i].isClosed() && (rightmostClosedDoor === null || doors[i].bounds.max.x > rightmostClosedDoor.bounds.max.x)) {
                        rightmostClosedDoor = doors[i]
                    }
                }
                if (rightmostClosedDoor !== null) {
                    for (let i = 0; i < keys.length; i++) {
                        if (keys[i].position.x > rightmostClosedDoor.bounds.max.x) {
                            if (m.holdingTarget === keys[i]) m.drop()
                            Matter.Body.setPosition(keys[i], keyStartPositions[i])
                            Matter.Body.setVelocity(keys[i], { x: 0, y: 0 })
                            Matter.Body.setAngle(keys[i], 0)
                            Matter.Body.setAngularVelocity(keys[i], 0)
                        }
                    }
                }
                if (isHangingLaserRigSpawned) {
                    ctx.beginPath()
                    ctx.moveTo(hangingHexagonConstraint.pointA.x, hangingHexagonConstraint.pointA.y)
                    ctx.lineTo(hangingHexagon.position.x, hangingHexagon.position.y)
                    ctx.lineWidth = 2
                    ctx.strokeStyle = "rgba(0,0,0,0.15)"
                    ctx.stroke()
                }
                level.exit.drawAndCheck();
                level.enter.draw();

                for (let i = 0; i < keys.length; i++) keys[i].draw()

                for (let i = 0; i < keyButtons.length; i++) {
                    // if (keyButtons[i].isUp)
                    keyButtons[i].query()
                    keyButtons[i].buttonStatus()
                    keyButtons[i].draw()
                }
                moverButton.query()
                movers[0].VxGoal = moverButton.isUp ? -moverSpeed : moverSpeed
                movers[0].pushForce = moverButton.isUp ? -0.0005 : 0.0005
                moverButton.draw()
                for (let i = 0; i < movers.length; i++) movers[i].push()
                for (let i = 0; i < boosts.length; i++) boosts[i].query()
            };
            level.customTopLayer = () => {
                //exit room glow
                ctx.fillStyle = "rgba(0,255,255,0.1)"
                ctx.fillRect(10200, -475, 1800, 475)

                for (let i = 0; i < doors.length; i++) {
                    if (!keyButtons[i].isUp) doors[i].isClosing = keyButtons[i].isUp
                    doors[i].openClose()
                    doors[i].draw()
                }
                for (let i = 0; i < keys.length; i++) {
                    keys[i].drawTop()
                }
                for (let i = 0; i < movers.length; i++) movers[i].draw()
                if (isHangingLaserRigSpawned) {
                    updateHangingLasers()
                    for (let i = 0; i < hangingLasers.length; i++) hangingLasers[i].laser.motionQuery()
                }
                //1st room shadows
                ctx.fillStyle = "rgba(0,0,0,0.1)"
                ctx.fillRect(1450, -125, 2075, 125); //conveyor tunnel
                ctx.fillStyle = "rgba(0,0,0,0.06)"
                ctx.fillRect(250, -240, 900, 240); //under the guard room
                ctx.fillRect(3700, -550, 900, 550); //under the office
                ctx.beginPath() //dial on the safe
                ctx.arc(3275, -687, 60, 0, 2 * Math.PI)
                ctx.moveTo(3275 + 22, -687)
                ctx.arc(3275, -687, 22, 0, 2 * Math.PI)
                ctx.lineWidth = 8
                ctx.strokeStyle = "rgba(255,255,255,0.12)"
                ctx.stroke()
                for (let i = 0; i < blackoutZones.length; i++) {
                    const zone = blackoutZones[i]
                    if (!doors[i].isClosing || m.pos.x > zone.x) zone.isFading = true
                    if (zone.isFading) zone.fade = Math.min(blackoutFadeCycles, zone.fade + 1)
                    const coverAlpha = 1 - zone.fade / blackoutFadeCycles
                    if (coverAlpha > 0) {
                        ctx.save()
                        ctx.globalAlpha = coverAlpha
                        ctx.fillStyle = simulation.draw.mapColor('#474444')
                        ctx.fillRect(zone.x, zone.y, zone.width, zone.height)
                        ctx.restore()
                    }
                }
                if (m.pos.x >= 10900) playerBlackoutZone.isFading = true
                if (playerBlackoutZone.isFading) {
                    playerBlackoutZone.fade = Math.min(blackoutFadeCycles, playerBlackoutZone.fade + 1)
                }
                const playerCoverAlpha = 1 - playerBlackoutZone.fade / blackoutFadeCycles
                if (playerCoverAlpha > 0) {
                    ctx.save()
                    ctx.globalAlpha = playerCoverAlpha
                    ctx.fillStyle = simulation.draw.mapColor()
                    ctx.fillRect(playerBlackoutZone.x, playerBlackoutZone.y, playerBlackoutZone.width, playerBlackoutZone.height)
                    ctx.restore()
                }

            };

            //0th room entrance
            spawn.mapRect(-4725, -3450, 4225, 5525);//roof
            spawn.mapRect(-500, 0, 14825, 2075); //left wall
            spawn.mapRect(-900, -3450, 1150, 3050);
            spawn.mapRect(175, -475, 75, 175); //door cover
            //1st room
            spawn.mapRect(225, -3450, 4500, 2000);//roof
            spawn.mapRect(4600, -1525, 125, 1225);

            spawn.mapRect(1450, -250, 2075, 125); //mover roof

            //sorting hall: nothing collides with the floor, so keys can still be pushed across it
            //everything hangs off a wall, hangs from a ceiling mount, or stands on the conveyor housing
            //3 lanes: conveyor roof at -250, guard room and mezzanine at -300 to -550, loading platform, safe, and press head at -800 to -1100
            //guard room over the entrance: in from below by the wall, out the right side, or up through the roof hatch
            spawn.mapVertex(800, -270, "-335 -30  335 -30  350 -15  350 15  335 30  -335 30  -350 15  -350 -15"); //guard room floor and porch, stops short of the wall
            spawn.mapVertex(423.1, -599.8, "-173.1 -25.2  156.9 -25.2  176.9 -5.2  176.9 24.8  -173.1 24.8"); //guard room roof, built off the wall
            spawn.mapVertex(847.7, -598.9, "-77.7 -26.1  72.3 -26.1  102.3 3.9  102.3 23.9  -97.7 23.9  -97.7 -6.1"); //guard room roof, right of the hatch
            spawn.mapVertex(930, -541.2, "-20 -33.8  20 -33.8  20 26.2  10 36.2  -10 36.2  -20 26.2"); //guard room doorway
            //loading chute: comes down from the ceiling and drops onto the start of the conveyor
            spawn.mapVertex(1575, -1430.7, "-275 -69.3  275 -69.3  275 -19.3  175 80.7  -175 80.7  -275 -19.3"); //ceiling mount
            spawn.mapVertex(1575, -677.2, "-325 -122.8  325 -122.8  325 -62.8  155 157.2  -155 157.2  -325 -62.8"); //loading platform and hopper
            //press: a head hung from the ceiling over a base on the conveyor housing, with a nook between them
            spawn.mapVertex(2500, -1430.7, "-275 -69.3  275 -69.3  275 -19.3  175 80.7  -175 80.7  -275 -19.3"); //ceiling mount
            spawn.mapVertex(2500, -975, "-350 -125  350 -125  400 -75  400 75  350 125  -350 125  -400 75  -400 -75"); //press head
            spawn.mapVertex(2500, -390, "-250 140  -250 40  -170 -160  170 -160  250 40  250 140"); //press base, cover from both sides
            //safe on a hoist
            spawn.mapVertex(3275, -1454, "-175 -46  175 -46  175 4  100 54  -100 54  -175 4"); //ceiling mount
            spawn.mapVertex(3275, -687.5, "-185 -137.5  185 -137.5  225 -97.5  225 97.5  185 137.5  -185 137.5  -225 97.5  -225 -97.5"); //safe
            //office over the 2nd door: its floor stops short of the wall, drop through to the door
            spawn.mapVertex(4050, -515, "-325 -35  325 -35  350 -10  350 10  325 35  -325 35  -350 10  -350 -10"); //office floor and porch
            spawn.mapVertex(4279, -800, "-359 -25  371 -25  371 25  -359 25  -379 5  -379 -5"); //office roof, built off the wall

            // //Service ledges above the conveyor; leave its tunnel and switch accessible with a key.
            // spawn.mapRect(600, -225, 350, 50);
            // spawn.mapRect(1100, -450, 300, 50);
            // spawn.mapRect(1600, -525, 425, 75);
            // spawn.mapRect(2225, -800, 400, 75);
            // spawn.mapRect(2775, -1050, 450, 75);
            // spawn.mapRect(3375, -800, 350, 75);
            // spawn.mapRect(3875, -525, 300, 75);
            // spawn.mapRect(4250, -250, 175, 50);
            // spawn.mapRect(2575, -500, 250, 250); //bulkhead on the conveyor roof
            // spawn.mapRect(1800, -1450, 175, 250); //ceiling ribs
            // spawn.mapRect(3800, -1450, 175, 300);

            //2nd room
            spawn.mapRect(4575, -3450, 5750, 1325);//roof
            spawn.mapVertex(6000, 0, "625 0   75 0   200 -100   500 -100"); //ramp
            spawn.mapVertex(7000, 0, "625 0   75 0   200 -100   500 -100"); //ramp

            // //The boost clears the left edge of this landing on ascent and returns over its top.
            // spawn.mapRect(5650, -700, 500, 75);
            // //Upper gallery: short gaps and 250-275 high climbs, with a descending route to the lock.
            // spawn.mapRect(6325, -975, 400, 75);
            // spawn.mapRect(6875, -1250, 350, 75);
            // spawn.mapRect(7425, -1525, 400, 75);
            // spawn.mapRect(7975, -1775, 450, 75);
            // spawn.mapRect(8575, -1500, 400, 75);
            // spawn.mapRect(9175, -1225, 400, 75);
            // spawn.mapRect(9700, -950, 300, 75);
            // spawn.mapRect(9375, -650, 325, 75);
            // spawn.mapRect(9700, -350, 200, 75);
            // spawn.mapRect(6700, -2125, 175, 550); //hanging divider above the climb
            // spawn.mapRect(8725, -2125, 175, 350);

            // //A lower route rejoins the gallery, or lets a missed jump recover without returning to the boost.
            // spawn.mapRect(6200, -350, 275, 50);
            // spawn.mapRect(6650, -625, 400, 100);
            // spawn.mapRect(7175, -900, 450, 100);
            // //Wide 75-high treads stay climbable while carrying a key in either direction.
            // spawn.mapRect(7650, -75, 1300, 75);
            // spawn.mapRect(7875, -150, 850, 75);
            // spawn.mapRect(8100, -225, 400, 75);

            //3rd exit room
            spawn.mapRect(10200, -500, 700, 150); //extra low roof
            spawn.mapRect(10200, -3450, 4125, 2975);//roof
            spawn.mapRect(10200, -525, 75, 225);//door wall


            //4th vault room with power ups
            spawn.mapRect(10875, -525, 100, 420);//door to vault
            spawn.mapRect(12000, -775, 2325, 1375);//right wall
            spawn.bodyRect(10876, -105, 80, 105); //block in doorway


            powerUps.chooseRandomPowerUp(11900, -75);
            powerUps.chooseRandomPowerUp(11750, -75);
            powerUps.chooseRandomPowerUp(11650, -75);
            powerUps.chooseRandomPowerUp(11550, -75);
            powerUps.spawnStartingPowerUps(11450, -75)
            powerUps.chooseRandomPowerUp(11350, -75);
            powerUps.chooseRandomPowerUp(11250, -75);
            powerUps.chooseRandomPowerUp(11150, -75);

        },
        furnace() {
            level.exit.bottomOffset = simulation.isHorizontalFlipped ? 25 : 20;
            level.announceMobTypes()
            if (simulation.isHorizontalFlipped) {
                level.announceText(4350, 325, true)
                level.setPosToSpawn(4350, 250);
                level.exit.x = -4375
                level.exit.y = 115
            } else {
                level.announceText(-4325, 175, true)
                level.setPosToSpawn(-4325, 100);
                level.exit.x = 4300
                level.exit.y = 280
            }
            level.defaultZoom = 2000
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "#c8c5c3" //"#d6d2d1"//"#d0d5d5";
            color.map = "#474444"

            const hazards = [] //hazard(x, y, width, height, damage = 0.002) for slime
            const hazardOnCycles = 100 + 30 * simulation.difficultyMode
            const hazardOffCycles = 600 * (3 - 0.16 * simulation.difficultyMode)
            const dmg = 0.0006
            hazards.push(level.hazard(-3600, -1000, 1075, 2000, dmg))
            hazards[hazards.length - 1].countdown = 60
            hazards[hazards.length - 1].isOn = false
            hazards.push(level.hazard(-1425, -1000, 2475, 2000, dmg))
            hazards[hazards.length - 1].countdown = 60 + 1 / 3 * (hazardOffCycles + hazardOnCycles)
            hazards[hazards.length - 1].isOn = false
            hazards.push(level.hazard(2150, -1000, 1400, 2000, dmg))
            hazards[hazards.length - 1].countdown = 60 + 2 / 3 * (hazardOffCycles + hazardOnCycles)
            hazards[hazards.length - 1].isOn = false

            const spinners = [] //spinner(x, y, width, height, density = 0.001, angle = 0, frictionAir = 0.001, angularVelocity = 0) {
            const blocks = []
            const movers = [] //mover(x, y, width, height, VxGoal = -6, force = VxGoal > 0 ? 0.0005 : -0.0005) {
            movers.push(level.mover(-2525, 720, 1100, 50, 0))
            movers.push(level.mover(1050, 620, 1100, 50, 0))

            level.custom = () => {
                // ctx.fillStyle = "#cacfcf"
                for (let i = 0; i < movers.length; i++) {
                    movers[i].push();
                    movers[i].draw();
                }
                level.exit.drawAndCheck();
                level.enter.draw();

                ctx.fillStyle = "#b9b9b9" //scaffolding
                //center
                ctx.fillRect(450, -600, 75, 1575);
                ctx.fillRect(-900, -600, 75, 1575);

                //right
                ctx.fillRect(2575, -1025, 50, 2100);
                ctx.fillRect(3050, -1025, 50, 2100);
            };
            level.customTopLayer = () => {
                if (!m.isTimeDilated) {
                    for (let i = 0; i < hazards.length; i++) {
                        if (!hazards[i].isOn) {
                            hazards[i].countdown--
                            if (hazards[i].countdown < 0) {
                                hazards[i].countdown = hazardOnCycles
                                hazards[i].isOn = true
                                //movers push player into the active hazards
                                const speed = Math.floor(2 + 1 * simulation.difficultyMode)
                                if (i === 0) {
                                    movers[0].VxGoal = -speed
                                    movers[0].pushForce = -0.0005
                                } else if (i === 1) {
                                    movers[0].VxGoal = speed
                                    movers[0].pushForce = 0.0005
                                    movers[1].VxGoal = -speed
                                    movers[1].pushForce = -0.0005
                                } else {
                                    movers[1].VxGoal = speed
                                    movers[1].pushForce = 0.0005
                                }
                            }
                            if (hazards[i].countdown < 240) {
                                const opacity = 0.3 * (1 - hazards[i].countdown / 240) + 0.06 * Math.random()
                                hazards[i].heatWarning(opacity)
                                // hazards[i].heatWarning()
                            }
                            // else if (hazards[i].countdown % (hazardOffCycles / 4) < 30) {
                            //     hazards[i].heatWarning()
                            // }
                        } else {
                            hazards[i].heatQuery();
                            hazards[i].countdown--
                            if (hazards[i].countdown < 0) {
                                hazards[i].isOn = false
                                hazards[i].countdown = hazardOffCycles
                                //stop movers
                                movers[0].VxGoal = 0
                                movers[0].pushForce = 0
                                movers[1].VxGoal = 0
                                movers[1].pushForce = 0
                            }
                        }
                    }

                }

                ctx.beginPath();
                ctx.moveTo(constraint1.pointA.x, constraint1.pointA.y);
                ctx.lineTo(constraint1.bodyB.position.x + constraint1.pointB.x, constraint1.bodyB.position.y + constraint1.pointB.y);
                ctx.moveTo(constraint2.pointA.x, constraint2.pointA.y);
                ctx.lineTo(constraint2.bodyB.position.x + constraint2.pointB.x, constraint2.bodyB.position.y + constraint2.pointB.y);
                ctx.lineWidth = 1
                ctx.strokeStyle = "rgba(0,0,0,0.2)";
                ctx.stroke();

                // ctx.beginPath();
                // for (let i = 0, len = blocks.length; i < len; i++) {
                //     let vertices = blocks[i].vertices;
                //     ctx.moveTo(vertices[0].x, vertices[0].y);
                //     for (let j = 1; j < vertices.length; j += 1) {
                //         ctx.lineTo(vertices[j].x, vertices[j].y);
                //     }
                //     ctx.lineTo(vertices[0].x, vertices[0].y);
                // }
                // ctx.strokeStyle = "#222"
                // ctx.lineWidth = 6
                // ctx.stroke();


                //central dot on spinners
                if (spinners.length) {
                    ctx.beginPath();
                    ctx.arc(spinners[0].pointA.x, spinners[0].pointA.y, 9, 0, 2 * Math.PI);
                    for (let i = 0, len = spinners.length; i < len; i++) {
                        ctx.moveTo(spinners[i].pointA.x, spinners[i].pointA.y)
                        ctx.arc(spinners[i].pointA.x, spinners[i].pointA.y, 9, 0, 2 * Math.PI);
                    }
                    ctx.fillStyle = "#233"
                    ctx.fill();
                }
                //shadows
                ctx.fillStyle = "rgba(0,20,60,0.09)"
                ctx.fillRect(-2525, -825, 1100, 1675);
                ctx.fillRect(1050, -825, 1100, 1675);
                ctx.fillRect(-269, 675, 163, 250);
                if (simulation.isHorizontalFlipped) {
                    ctx.fillRect(3550, -150, 975, 500);
                    ctx.fillStyle = "rgba(0,255,255,0.1)" //"#d4f4f4" //exit
                    ctx.fillRect(-4525, -125, 925, 275);
                } else {
                    ctx.fillRect(-4525, -125, 925, 275);
                    ctx.fillStyle = "rgba(0,255,255,0.1)" //"#d4f4f4" //exit
                    ctx.fillRect(3550, -150, 975, 500);
                }
            };

            //boxes center on zero,zero with deep walls to hide background
            spawn.mapRect(4500, -2000, 1500, 4000); //right map wall
            // spawn.mapRect(-6000, -2000, 2000, 4000); //left map wall
            spawn.mapRect(-6000, -2000, 1475, 4000);
            spawn.mapRect(-6000, -4000, 12000, 3000); //map ceiling
            spawn.mapRect(-6000, 1000, 12000, 3000); //floor

            //entrance
            spawn.mapRect(-4550, -1050, 950, 925);
            spawn.mapRect(-4550, 140, 950, 900);
            // spawn.mapRect(-4550, 130, 175, 25);
            spawn.mapRect(-4200, 130, 225, 100);
            spawn.mapRect(-4050, 120, 225, 100);
            spawn.mapRect(-3825, 110, 225, 100);
            spawn.bodyRect(-3780, -125, 50, 235);

            //safe zone left
            spawn.mapVertex(-1975, 500, "225 -20  225 20  200 45  -200 45  -225 20  -225 -20  -200 -45  200 -45");
            spawn.mapVertex(-1975, -1000, "600 -250  600 250  550 300  -550 300  -600 250  -600 -250");
            spawn.mapVertex(-1975, 0, "600 -250  600 250  550 300  -550 300  -600 250  -600 -250  -550 -300  550 -300");
            spawn.mapVertex(-1975, 1000, "600 -250  600 250    -600 250  -600 -250  -550 -300  550 -300");
            spawn.mapRect(-1500, -525, 75, 275);
            powerUps.spawn(-2150, -375, "heal");
            powerUps.spawn(-1925, -375, "heal");
            powerUps.spawn(1325, -175, "heal");
            powerUps.spawn(-1525, -400, "heal");
            powerUps.spawn(125, 950, "heal");
            powerUps.spawn(-2150, -475, "ammo");
            powerUps.spawn(-1925, -475, "ammo");
            spawn.bodyRect(-1490, -725, 50, 200, 0.5);


            //ball on string
            spawn.bodyVertex(-3100, 450, "400 -50  400 50  350 100  -350 100  -400 50  -400 -50  -350 -100  350 -100")
            blocks.push(body[body.length - 1])
            blocks[0].isNotHoldable = true

            const constraint1 = cons[cons.length] = Constraint.create({
                pointA: { x: -3600, y: 150 },
                pointB: { x: -350, y: -50 }, //offset of point A from bodyB
                bodyB: body[body.length - 1],
                stiffness: 0.001
            });
            Composite.add(engine.world, cons[cons.length - 1]);
            const constraint2 = cons[cons.length] = Constraint.create({
                pointA: { x: -2575, y: 150 },
                pointB: { x: 350, y: -50 },//offset of point A from bodyB
                bodyB: body[body.length - 1],
                stiffness: 0.001
            });
            Composite.add(engine.world, cons[cons.length - 1]);

            // cons[cons.length] = Constraint.create({
            //     pointA: { x: -3100, y: 1000 },
            //     pointB: { x: 0, y: 50 },//offset of point A from bodyB
            //     bodyB: body[body.length - 1],
            //     stiffness: 0.001
            // });
            // Composite.add(engine.world, cons[cons.length - 1]);

            spinners.push(level.spinner(-3462, -175, 700, 50, 0.001, 0, 0, 0.1))
            Matter.Body.setAngularVelocity(spinners[spinners.length - 1].bodyB, 0);
            // spinners.push(level.spinner(-3462, 500, 700, 50, 0.001, 0, 0, 0.1))
            // Matter.Body.setAngularVelocity(spinners[spinners.length - 1].bodyB, 0);


            //center
            //top
            spawn.mapVertex(-862, -800, "-75 0   75 0   75 400   35 435   -35 435   -75 400");
            spawn.mapVertex(-189, -800, "-75 0   75 0   75 400   35 435   -35 435   -75 400");
            spawn.mapVertex(484, -800, "-75 0   75 0   75 400   35 435   -35 435   -75 400");
            //ground
            spawn.mapVertex(-862, 1060, "-50 0   -500 200   500 200   50 0");
            spawn.mapVertex(-189, 1000, "-100 0  -275 200  275 200  100 0");
            spawn.mapVertex(-189, 525, "-80 0  -35 -35   35 -35   80 0   80 300   -80 300");
            spawn.mapVertex(484, 1060, "-50 0   -500 200   500 200   50 0");
            //scaffolding
            spawn.mapRect(475, 650, 225, 25);
            spawn.mapRect(275, 325, 225, 25);
            spawn.mapRect(475, 0, 225, 25);
            spawn.mapRect(275, -325, 225, 25);

            //safe zone right
            spawn.mapVertex(1600, -1100, "600 -250  600 250  550 300  -550 300  -600 250  -600 -250");
            spawn.mapVertex(1600, 200, "600 -100  600 100  550 150  -550 150  -600 100  -600 -100  -550 -150  550 -150");
            spawn.mapVertex(1600, 900, "600 -250  600 250    -600 250  -600 -250  -550 -300  550 -300");
            spawn.mapRect(1050, -850, 75, 700);
            spawn.mapVertex(1600, 120, "-100 0   -500 200   500 200   100 0");
            // spawn.mapVertex(1600, -230, "-100 0  -35 -35   35 -35   100 0   100 200   -100 200");
            spawn.mapVertex(1600, -250, "275 -25  275 25  250 50  -250 50  -275 25  -275 -25  -250 -50  250 -50");

            //far right zone
            spawn.mapRect(2925, 750, 300, 25);
            spawn.mapRect(2450, 450, 300, 25);
            spawn.mapRect(2925, 150, 300, 25);
            spawn.mapRect(2450, -150, 300, 25);
            spawn.mapRect(2925, -450, 300, 25);
            spawn.mapRect(2450, -750, 300, 25);

            //exit
            // spawn.mapRect(3550, 150, 500, 900);
            // spawn.mapRect(3550, -1020, 500, 900);
            if (simulation.isHorizontalFlipped) spawn.mapRect(4300, 290, 100, 25); //Entrance step on the reversed route.
            spawn.mapRect(4050, 300, 475, 700);
            spawn.mapRect(3550, -1025, 1000, 900);
            spawn.mapRect(3550, 150, 625, 900);
            spawn.mapRect(3650, 140, 475, 25);
            spawn.mapVertex(4510, -135, "0 0  -500 0  0 500");
            spawn.bodyRect(3625, -125, 25, 274);

            spawn.bodyRect(-2325, -400, 75, 100, 0.7);
            spawn.bodyRect(1075, -50, 175, 100, 0.7);
            spawn.bodyRect(1950, -200, 75, 250, 0.6);

            spawn.randomMobPositions = [
                [-2100, 525],
                [-1900, -525],
                [1850, -50],
                [1975, 475],
                [2350, 900],
                [150, 950],
                [-525, 925],
                [-2325, 625],
                [-2275, -375],
                [1950, -50],
                [2675, -200],
                [3100, -500],
                [-125, 775],
                [-825, 800],
                [475, 825],
                [-2650, 900],
                [2825, 975],
                [-2925, 875]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()

            spawn.randomLevelBoss(-600, 500);
            spawn.secondaryBossChance(125, 100);

            powerUps.spawnStartingPowerUps(1625, 25)
            powerUps.addResearchToLevel() //needs to run after mobs are spawned
            powerUps.chooseRandomPowerUp(-1600, -350);
            powerUps.chooseRandomPowerUp(-175, 800);
            powerUps.chooseRandomPowerUp(1675, 0);
            powerUps.chooseRandomPowerUp(2825, 975);
            powerUps.chooseRandomPowerUp(-3175, 925);
        },
        lock() {
            level.announceText(0, 75, true)
            level.announceMobTypes()
            level.setPosToSpawn(0, -65); //lower start
            spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20);
            level.exit.y = 2020;
            level.exit.x = 2625;
            level.defaultZoom = 2200
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "hsl(138, 5%, 82%)";
            color.map = "#444"
            powerUps.spawnStartingPowerUps(1768, 870); //on left side
            const portal = level.portal({ x: 1070, y: -1485 }, -0.9, { x: 475, y: 50 }, -Math.PI / 2, level.portalExit.launch, level.portalExit.launch)
            const doorCenterRight = level.door(2787, 775, 25, 225, 195, 5) //x, y, width, height, distance, speed = 1
            const doorCenterLeft = level.door(2537, 775, 25, 225, 195, 5)
            const doorButtonRight = level.door(4462, 1010, 25, 225, 195, 5)
            const doorLeft = level.door(2538, 1825, 25, 225, 195, 5)
            const buttonLeft = level.button(4565, 1235)
            const buttonRight = level.button(4142, -355)
            // spawn.mapRect(4000, -350, 700, 125); //button platform
            spawn.mapRect(4000, -350, 600, 75);
            buttonLeft.isUp = true
            buttonRight.isUp = true
            const hazardSlimeLeft = level.hazard(900, -300, 1638, 2450) //hazard(x, y, width, height, damage = 0.002) {
            const hazardSlimeRight = level.hazard(2812, -300, 1650, 2450) //hazard(x, y, width, height, damage = 0.002) {
            const balance = []
            level.custom = () => {
                ctx.fillStyle = "hsl(175, 35%, 76%)" //exit
                ctx.fillRect(2537, 1775, 275, 275)
                level.exit.drawAndCheck();
                level.enter.draw();

                doorButtonRight.isClosing = hazardSlimeRight.min.y < 1275
                doorCenterRight.isClosing = hazardSlimeRight.min.y < 1000
                doorCenterLeft.isClosing = hazardSlimeLeft.min.y < 1000
                doorLeft.isClosing = hazardSlimeLeft.min.y < 2050
                doorButtonRight.openClose();
                doorCenterRight.openClose();
                doorCenterLeft.openClose();
                doorLeft.openClose();
                if (buttonRight.isUp) {
                    buttonRight.query();
                    if (!buttonRight.isUp) spawnRightMobs()
                }
                if (buttonLeft.isUp) {
                    buttonLeft.query();
                    if (!buttonLeft.isUp) spawnLeftMobs()
                }
                buttonRight.draw();
                buttonLeft.draw();
                if (hazardSlimeLeft.min.y < 2050) {
                    const drainRate = Math.min(Math.max(0.25, 4 - hazardSlimeLeft.min.y / 500), 4)
                    hazardSlimeLeft.level(buttonLeft.isUp, drainRate)
                }
                if (hazardSlimeRight.min.y < 2050) {
                    const drainRate = Math.min(Math.max(0.25, 4 - hazardSlimeRight.min.y / 500), 4)
                    hazardSlimeRight.level(buttonRight.isUp, drainRate)
                }
                portal.query()
            };
            level.customTopLayer = () => {
                doorButtonRight.draw();
                doorCenterRight.draw();
                doorCenterLeft.draw();
                doorLeft.draw();
                hazardSlimeLeft.query();
                hazardSlimeRight.query();
                portal.draw();
                ctx.fillStyle = simulation.draw.mapColor() //below portal
                ctx.fillRect(375, 150, 200, 2525);
                ctx.fillStyle = "rgba(0,0,0,0.1)" //shadows
                ctx.fillRect(-250, -1550, 1250, 1575);
                ctx.fillRect(2537, -350, 275, 2425);
                ctx.fillStyle = "rgba(0,0,0,0.05)" //exit
                ctx.fillRect(-175, -300, 375, 300)
                ctx.fillRect(4460, 950, 350, 325);
                ctx.fillStyle = "#233" //balances center dot
                ctx.beginPath();
                for (let i = 0; i < balance.length; i++) {
                    ctx.arc(balance[i].center.x, balance[i].center.y, 9, 0, 2 * Math.PI);
                }
                ctx.fill();
                // for (let i = 0, len = vanish.length; i < len; i++) vanish[i].query()
            };
            //entrance and outer walls
            spawn.mapRect(-1400, 0, 1800, 2675);
            spawn.mapRect(-1400, -1025, 1225, 1500);
            spawn.mapRect(-325, -15, 525, 225);
            spawn.mapRect(150, -350, 50, 175);

            spawn.mapRect(-1400, -3525, 1600, 3225);
            spawn.mapRect(550, 0, 450, 2675);

            spawn.mapRect(550, -1550, 450, 125);
            spawn.mapRect(150, -1550, 250, 125);
            spawn.mapRect(750, -1425, 1100, 175);
            spawn.mapRect(750, -1400, 250, 825);
            spawn.mapRect(750, -350, 250, 575);
            spawn.mapRect(625, 2100, 4300, 575); //floor
            spawn.mapRect(-1400, -4425, 7250, 1000); //ceiling
            //left button room  (on the far right in the
            spawn.mapRect(4450, -3525, 1400, 4500);
            spawn.mapRect(4450, 1235, 1400, 1440);
            spawn.mapRect(4775, 750, 1075, 825);
            spawn.mapRect(4450, 950, 50, 75);

            //right side
            if (Math.random() < 1) {
                spawn.mapVertex(3350, 350, "-100 0  100 0  100 700  0 750  -100 700");
                balance.push(level.rotor(3463, 150, 300, 25, 0.001, 0)) //balance(x, y, width, height, density = 0.001, angle = 0, frictionAir = 0.001, angularVelocity = 0, rotationForce = 0.0005) {
                balance.push(level.rotor(3463, 500, 300, 25, 0.001, 0))
                spawn.mapVertex(3875, 350, "-100 0  100 0  100 700  0 750  -100 700");

                spawn.mapVertex(2900, 1743, "-100 0  70 0  100 30   100 1000   -100 1000");
                spawn.mapVertex(3025, 1811, "-150 0  120 0  150 30   150 600   -150 600");
                spawn.mapVertex(3200, 2079, "-150 0  120 0  150 30   150 600   -150 600");
                spawn.mapVertex(4425, 1743, "-150 30 -120 0  150 0   150 1000   -150 1000");
                spawn.mapVertex(4250, 1811, "-150 30 -120 0  150 0   150 600   -150 600");
                spawn.mapVertex(4075, 2079, "-150 30 -120 0  150 0   150 600   -150 600");

                //escape ledge when drowning
                spawn.mapRect(2750, 525, 100, 25);
                spawn.mapRect(2750, 125, 100, 25);
                spawn.mapRect(4425, 800, 75, 25);
                spawn.mapRect(4425, 325, 75, 25);
            }
            //left side
            if (Math.random() < 1) {
                // spawn.mapVertex(2325, 1325, "-150 0  150 0  150 150  0 225  -150 150");
                spawn.mapVertex(1285, 1275, "-150 0  150 0  150 150  0 225  -150 150");
                spawn.mapVertex(1033, 1750, "0 200  200 200  300 50  300 -50  200 -200  0 -200");
                spawn.mapVertex(1575, 1750, "0 200  -200 200  -300 50  -300 -50  -200 -200  0 -200  100 -50  100 50"); //larger "0 400  -250 400  -400 100  -400 -100  -250 -400  0 -400"

                spawn.mapVertex(1287, 2185, "-100 30   -80 0   80 0  100 30   100 300   -100 300");
                spawn.mapVertex(2050, 2050, "-150 30   -120 0   120 0  150 30   150 300   -150 300");

                // spawn.mapRect(1700, 1550, 275, 25);
                // spawn.mapRect(2175, 1275, 325, 25);
                spawn.mapRect(1600, 950, 375, 25);

                spawn.mapRect(1025, -50, 50, 25);
                spawn.mapRect(1025, 275, 175, 25);
                spawn.mapRect(1025, 600, 325, 25);
                spawn.mapRect(2450, -50, 50, 25);
                spawn.mapRect(2325, 275, 175, 25);
                spawn.mapRect(2175, 600, 325, 25);
                // spawn.mapVertex(3400, 1250, "-100 -300  0 -350  100 -300  100 300  0 350  -100 300");
            }

            //left button room in center divider
            spawn.mapRect(2525, -350, 300, 1100);
            spawn.mapRect(2525, 975, 300, 800);
            spawn.mapRect(2775, 650, 50, 125);
            spawn.mapRect(2525, 650, 50, 125);

            //exit room
            spawn.mapRect(2475, 2040, 350, 200);
            spawn.mapRect(2800, 1750, 25, 325);
            spawn.mapRect(2525, 1750, 50, 75);

            //safety edge blocks  //maybe remove?
            // spawn.mapRect(2525, -375, 25, 50);
            // spawn.mapRect(2800, -375, 25, 50);
            // spawn.mapRect(1825, -1450, 25, 50);
            // spawn.mapRect(4000, -375, 25, 50);

            //blocks
            spawn.bodyRect(150, -175, 50, 165, 0.2); //block at entrance
            spawn.bodyRect(1275, 825, 100, 100, 0.2);
            spawn.bodyRect(2600, -425, 150, 50, 0.2);
            spawn.bodyRect(3900, -150, 50, 100, 0.2);
            spawn.bodyRect(3350, 1950, 75, 100, 0.2);
            spawn.bodyRect(3850, 1975, 75, 75, 0.2);
            spawn.bodyRect(1600, 1950, 75, 100, 0.2);
            spawn.bodyRect(725, -1650, 150, 100, 0.2);
            spawn.bodyRect(800, -1700, 75, 50, 0.2);

            const spawnRightMobs = () => {
                spawn.randomMobPositions = [
                    [4200, 100],
                    [4200, 600],
                    [2975, 625],
                    [3050, 100],
                    [3400, -100],
                    [3825, -100],
                    [3625, 1950],
                    [3275, 1650],
                    [3075, 1375],
                    [4000, 1650],
                    [4100, 1425]
                ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
                spawn.randomMobFromArray()
                spawn.randomGroup(3025, 325, 1);
                spawn.secondaryBossChance(3520, 1169)
            }

            const spawnLeftMobs = () => {
                spawn.randomMobPositions = [
                    [2375, 1900],
                    [1825, 1325],
                    [2250, 1050],
                    [1675, 825],
                    [1250, 575],
                    [2400, 575],
                    [1250, 1575],
                    [1075, -100],
                    [2450, -100]
                ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
                spawn.randomMobFromArray()
                spawn.randomGroup(1350, -775, 1);
                spawn.randomLevelBoss(1491, 495);
            }
            spawn.randomMobPositions = [
                [2650, -750],
                [300, -1725],
                [750, -1775],
                [550, -2225],
                [2700, -475],
                [2375, -200],
                [3350, -225]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()
            //spawn.randomHigherTierMob(2676, -424)
            powerUps.addResearchToLevel() //needs to run after mobs are spawned
        },
        sewers() {
            let balance5
            level.announceText(0, 25, true)
            level.announceMobTypes()
            const button1 = level.button(6600, 2675)
            // const hazard = level.hazard(4550, 2750, 4550, 150)
            const hazard = level.hazard(simulation.isHorizontalFlipped ? -4550 - 4550 : 4550, 2750, 4550, 150)
            let balance1, balance2, balance3, balance4, rotor

            const drip1 = level.drip(6100, 1900, 2900, 100) // drip(x, yMin, yMax, period = 100, color = "hsla(160, 100%, 35%, 0.5)") {
            const drip2 = level.drip(7300, 1900, 2900, 150)
            const drip3 = level.drip(8750, 1900, 2900, 70)
            level.custom = () => {
                drip1.draw();
                drip2.draw();
                drip3.draw();
                button1.query();
                button1.draw();
                ctx.fillStyle = "hsl(175, 15%, 76%)"
                ctx.fillRect(9100, 2200, 800, 400)
                ctx.fillStyle = "rgba(0,0,0,0.03)" //shadows
                ctx.fillRect(6250, 2025, 700, 650)
                ctx.fillRect(8000, 2025, 600, 575)
                level.exit.drawAndCheck();
                level.enter.draw();
            };
            level.customTopLayer = () => {
                rotor.rotate();

                ctx.fillStyle = "#233"
                ctx.beginPath();
                ctx.arc(balance1.center.x, balance1.center.y, 9, 0, 2 * Math.PI);
                ctx.moveTo(balance2.center.x, balance2.center.y)
                ctx.arc(balance2.center.x, balance2.center.y, 9, 0, 2 * Math.PI);
                ctx.moveTo(balance3.center.x, balance3.center.y)
                ctx.arc(balance3.center.x, balance3.center.y, 9, 0, 2 * Math.PI);
                ctx.moveTo(balance4.center.x, balance4.center.y)
                ctx.arc(balance4.center.x, balance4.center.y, 9, 0, 2 * Math.PI);
                ctx.moveTo(balance5.center.x, balance5.center.y)
                ctx.arc(balance5.center.x, balance5.center.y, 9, 0, 2 * Math.PI);
                ctx.moveTo(rotor.center.x, rotor.center.y)
                ctx.arc(rotor.center.x, rotor.center.y, 9, 0, 2 * Math.PI);
                ctx.fill();
                hazard.query();
                hazard.level(button1.isUp)
            };

            level.setPosToSpawn(0, -50); //normal spawn

            spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20);
            level.exit.x = 9700;
            level.exit.y = 2570;
            level.defaultZoom = 1800
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "hsl(138, 3%, 74%)";
            color.map = "#3d4240"
            powerUps.spawnStartingPowerUps(6350, 2600);
            spawn.debris(4575, 2550, 1600, 9); //16 debris per level
            spawn.debris(7000, 2550, 2000, 7); //16 debris per level

            spawn.mapRect(-500, -600, 200, 800); //left entrance wall
            spawn.mapRect(-400, -600, 3550, 200); //ceiling
            spawn.mapRect(-400, 0, 3000, 200); //floor
            // spawn.mapRect(300, -500, 50, 400); //right entrance wall
            // spawn.bodyRect(312, -100, 25, 100);
            spawn.bodyRect(1450, -300, 150, 50);

            const xPos = [600, 1250, 2000];
            seededShuffle(xPos, Math.random);
            spawn.mapRect(xPos[0], -200, 300, 100);
            spawn.mapRect(xPos[1], -250, 300, 300);
            spawn.mapRect(xPos[2], -150, 300, 200);

            spawn.bodyRect(3100, 410, 75, 100);
            spawn.bodyRect(2450, -25, 250, 25);

            spawn.mapRect(3050, -600, 200, 800); //right down tube wall
            spawn.mapRect(3100, 0, 1200, 200); //tube right exit ceiling
            spawn.mapRect(4200, 0, 200, 1900);
            spawn.mapVertex(3500, 1000, "-500 -500  -400 -600   400 -600 500 -500   500 500 400 600  -400 600 -500 500");
            spawn.mapVertex(3600, 1950, "-400 -40  -350 -90   350 -90 400 -40   400 40 350 90  -350 90 -400 40");
            spawn.mapRect(3925, 2290, 310, 50);
            spawn.mapRect(3980, 2280, 200, 50);

            spawn.mapRect(2625, 2290, 650, 50);
            spawn.mapRect(2700, 2280, 500, 50);

            spawn.mapRect(2400, 0, 200, 1925); //left down tube wall
            spawn.mapRect(600, 2300, 3750, 200);
            spawn.bodyRect(3800, 275, 125, 125);

            spawn.mapRect(4200, 1700, 5000, 200);
            spawn.mapRect(4150, 2300, 200, 400);

            spawn.mapRect(600, 1700, 2000, 200); //bottom left room ceiling
            spawn.mapRect(500, 1700, 200, 800); //left wall
            spawn.mapRect(675, 1875, 325, 150, 0.5);

            spawn.mapRect(4450, 2900, 4900, 200); //boss room floor
            spawn.mapRect(4150, 2600, 400, 500);
            spawn.mapRect(6250, 2675, 700, 325);
            spawn.mapRect(8000, 2600, 600, 400);
            spawn.bodyRect(5875, 2725, 200, 200);
            spawn.bodyRect(6800, 2490, 50, 50);
            spawn.bodyRect(6800, 2540, 50, 50);
            spawn.bodyRect(6800, 2590, 50, 50);
            spawn.bodyRect(8225, 2225, 100, 100);
            spawn.mapRect(6250, 1875, 700, 150);
            spawn.mapRect(8000, 1875, 600, 150);

            spawn.mapRect(9100, 1700, 900, 500); //exit
            spawn.mapRect(9100, 2600, 900, 500);
            spawn.mapRect(9900, 1700, 200, 1400); //back wall
            // spawn.mapRect(9300, 2150, 50, 250);
            spawn.mapRect(9300, 2590, 650, 25);


            spawn.randomGroup(1300, 2100, 0.1);
            spawn.randomMobPositions = [
                [8300, 2100],
                [2575, -75, true], //entrance
                [8125, 2450],
                [3200, 250, true],
                [2425, 2150],
                [3500, 250, true],
                [3800, 2175],
                [2500, -275, true], //entrance
                [4450, 2500],
                [6350, 2525],
                [1900, -250, true], //entrance
                [1500, 2100],
                [1700, -150, true], //entrance
                [8800, 2725],
                [7300, 2200],
                [2075, 2025],
                [3475, 2175],
                [8900, 2825],
                [9600, 2425],
                [3600, 1725],
                [4100, 1225],
                [2825, 400],
                [2950, 2125],
                [7575, 2450]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()
            spawn.randomGroup(9200, 2400, 0.3);
            spawn.randomLevelBoss(6000, 2300);
            spawn.secondaryBossChance(7725, 2275)
            //spawn.randomHigherTierMob(2431, 2086)

            powerUps.addResearchToLevel() //needs to run after mobs are spawned

            if (simulation.isHorizontalFlipped) { //flip the map horizontally
                level.flipHorizontal(); //only flips map,body,mob,powerUp,cons,consBB, exit
                // rotor(x, y, width, height, density = 0.001, angle = 0, frictionAir = 0.001, angularVelocity = 0, rotationForce = 0.0005) {
                // rotor = level.rotor(-5100, 2475, 0.001) //rotates other direction because flipped
                rotor = level.rotor(-5600, 2390, 850, 50, 0.001, 0, 0.01, 0, 0.001) //balance(x, y, width, height, density = 0.001, angle = 0, frictionAir = 0.001, angularVelocity = 0, rotationForce = 0.0005) {
                balance1 = level.rotor(-300 - 25, -395, 25, 390, 0.001) //entrance
                balance2 = level.rotor(-2605 - 390, 500, 390, 25, 0.001) //falling
                balance3 = level.rotor(-2608 - 584, 1900, 584, 25, 0.001) //falling
                balance4 = level.rotor(-9300 - 25, 2205, 25, 380, 0.001) //exit
                balance5 = level.rotor(-2605 - 390, 1100, 390, 25, 0.001) //falling
                // boost1.boostBounds.min.x = -boost1.boostBounds.min.x - 100
                // boost1.boostBounds.max.x = -boost1.boostBounds.max.x + 100
                // level.setPosToSpawn(300, -700); //-x  // no need since 0
                button1.min.x = -button1.min.x - 126 // flip the button horizontally
                button1.max.x = -button1.max.x + 126 // flip the button horizontally
                drip1.x *= -1
                drip2.x *= -1
                drip3.x *= -1
                level.custom = () => {
                    drip1.draw();
                    drip2.draw();
                    drip3.draw();

                    button1.query();
                    button1.draw();
                    rotor.rotate();

                    ctx.fillStyle = "hsl(175, 15%, 76%)"
                    ctx.fillRect(-9900, 2200, 800, 400)
                    ctx.fillStyle = "rgba(0,0,0,0.03)" //shadows
                    ctx.fillRect(-6950, 2025, 700, 650)
                    ctx.fillRect(-8600, 2025, 600, 575)
                    level.exit.drawAndCheck();

                    level.enter.draw();
                };
                // level.customTopLayer = () => {};
            } else {
                // rotor = level.rotor(5100, 2475, -0.001)
                rotor = level.rotor(4700, 2390, 850, 50, 0.001, 0, 0.01, 0, -0.001) //balance(x, y, width, height, density = 0.001, angle = 0, frictionAir = 0.001, angularVelocity = 0, rotationForce = 0.0005) {
                balance1 = level.rotor(300, -395, 25, 390, 0.001) //entrance
                balance2 = level.rotor(2605, 500, 390, 25, 0.001) //falling
                balance3 = level.rotor(2608, 1900, 584, 25, 0.001) //falling
                balance4 = level.rotor(9300, 2205, 25, 380, 0.001) //exit
                balance5 = level.rotor(2605, 1100, 390, 25, 0.001) //falling
            }
        },
        flocculation() {
            let balance5
            level.announceText(0, 25, true)
            level.announceMobTypes()
            const button0 = level.button(1125, 795)
            const button1 = level.button(6538, 2670)
            const button2 = level.button(1225, -100)
            button0.isUp = true
            button1.isUp = true
            button2.isUp = true
            // const hazard = level.hazard(4550, 2750, 4550, 150)
            const hazard = level.hazard(simulation.isHorizontalFlipped ? -7200 : 675, 50, 7500, 3000) //1869
            // hazard.min.y = 3000 //REMOVE THIS IN LIVE VERSION!!!!!   set slime to lowest level
            let balance1, balance2, balance3, rotor1, rotor2

            const drip1 = level.drip(6100, 1900, 2900, 100) // drip(x, yMin, yMax, period = 100, color = "hsla(160, 100%, 35%, 0.5)") {
            const drip2 = level.drip(7300, 1900, 2900, 150)
            const drip3 = level.drip(8750, 1900, 2900, 70)

            //up mode triggered by player contact
            const elevator0 = level.elevator(700, 1865, 200, 490, 1400, 0.011, { up: 0.01, down: 0.7 })
            const elevator1 = level.elevator(3995, 2335, 210, 150, 1700, 0.011, { up: 0.01, down: 0.7 })

            level.custom = () => {
                drip1.draw();
                drip2.draw();
                drip3.draw();
                if (button0.isUp) {
                    button0.query();
                    if (!button0.isUp) {  //summon second set of mobs
                        //1 boss, 1-2 groups, 11 mobs (all on lower ground level, where the slime is leaving)
                        spawn.randomMobPositions = [
                            [918, 2695],
                            [1818, 2719],
                            [2530, 2460],
                            [3109, 2665],
                            [3909, 2191],
                            [4705, 2711],
                            [5800, 2796],
                            [7287, 2757],
                            [5759, 2691],
                            [5675, 2225],
                            [7450, 2775]
                        ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
                        spawn.randomMobFromArray()
                        spawn.randomGroup(6600, 2400, 0.1);
                        spawn.randomLevelBoss(6076, 2341);
                    }
                }
                button0.draw();
                if (button1.isUp) button1.query();
                button1.draw();
                if (button2.isUp) button2.query();
                button2.draw();
                ctx.fillStyle = "hsl(175, 15%, 76%)"
                ctx.fillRect(7625, 2625, 400, 300)
                ctx.fillStyle = "rgba(0,0,0,0.03)" //shadows
                ctx.fillRect(6250, 1875, 700, 875)
                ctx.fillRect(900, 1200, 600, 1725) //900, 1350, 600, 1600);
                ctx.fillRect(3000, 1200, 1000, 1750);
                ctx.fillRect(2200, 625, 400, 2050);

                level.exit.drawAndCheck();
                level.enter.draw();
            };
            level.customTopLayer = () => {
                elevator0.moveOnTouch()
                elevator1.moveOnTouch()
                rotor1.rotate();
                rotor2.rotate();

                ctx.fillStyle = "#233"
                ctx.beginPath();
                ctx.arc(balance1.center.x, balance1.center.y, 9, 0, 2 * Math.PI);
                ctx.moveTo(balance2.center.x, balance2.center.y)
                ctx.arc(balance2.center.x, balance2.center.y, 9, 0, 2 * Math.PI);
                ctx.moveTo(balance3.center.x, balance3.center.y)
                ctx.arc(balance3.center.x, balance3.center.y, 9, 0, 2 * Math.PI);
                ctx.moveTo(balance5.center.x, balance5.center.y)
                ctx.arc(balance5.center.x, balance5.center.y, 9, 0, 2 * Math.PI);
                ctx.moveTo(rotor1.center.x, rotor1.center.y)
                ctx.arc(rotor1.center.x, rotor1.center.y, 9, 0, 2 * Math.PI);
                ctx.moveTo(rotor2.center.x, rotor2.center.y)
                ctx.arc(rotor2.center.x, rotor2.center.y, 9, 0, 2 * Math.PI);
                ctx.fill();
                hazard.query();
                const drainRate = Math.max(1, 4 - hazard.min.y / 800)
                hazard.level(
                    (button2.isUp || hazard.height < 1150) &&
                    (button0.isUp || hazard.height < 350) &&
                    button1.isUp
                    , drainRate) //true = hold,  false = lower
                exitDoor.isClosing = hazard.min.y < 2900
                exitDoor.openClose();
                exitDoor.draw();
            };

            level.setPosToSpawn(0, -50); //normal spawn
            spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20);
            level.exit.x = 7800;
            level.exit.y = 2875;
            level.exit.bottomOffset = 15;
            const exitDoor = level.door(7637, 2680, 25, 225, 195, 5)

            level.defaultZoom = 1800
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "hsl(138, 3%, 74%)";
            color.map = "#3d4240"
            powerUps.spawnStartingPowerUps(3475, 1775);
            spawn.debris(4575, 2550, 1600, 6); //16 debris per level
            spawn.debris(750, 2550, 2250, 6); //16 debris per level

            spawn.mapRect(-500, -600, 200, 800); //left entrance wall
            spawn.mapRect(-400, -600, 3550, 200); //ceiling
            spawn.mapRect(-400, 0, 1400, 600);

            spawn.mapRect(575, 475, 250, 250);
            Matter.Body.setAngle(map[map.length - 1], map[map.length - 1].angle - Math.PI / 4);
            spawn.mapRect(4075, 75, 250, 250);
            Matter.Body.setAngle(map[map.length - 1], map[map.length - 1].angle - Math.PI / 4);
            spawn.mapRect(4259, 1559, 282.5, 282.5);
            Matter.Body.setAngle(map[map.length - 1], map[map.length - 1].angle - Math.PI / 4);

            spawn.mapRect(3140, -600, 200, 800); //right down tube wall
            spawn.mapRect(3150, 0, 1200, 200); //tube right exit ceiling
            spawn.mapVertex(2400, 500, "-200 -100  -100 -200   100 -200 200 -100   200 200   -200 200");
            spawn.mapVertex(2400, 1200, "-200  -200  200 -200    200 100 100 200  -100 200 -200 100");
            spawn.mapVertex(1200, 2150, "-300 -300   300 -300   300 200 200 300  -200 300 -300 200");
            spawn.mapVertex(1200, 1100, "-300 -200  -200 -300   200 -300 300 -200   300 300  -300 300");
            spawn.mapVertex(3500, 950, "-500 -450  -400 -550   400 -550 500 -450   500 450 400 550  -400 550 -500 450");
            spawn.mapVertex(3500, 1990, "-300 -40  -230 -110   230 -110 300 -40   300 40 230 110  -230 110 -300 40");
            // spawn.mapVertex(2400, 1940, "-200 -40  -150 -90   150 -90 200 -40   200 40 150 90  -150 90 -200 40");
            spawn.mapRect(2200, 1850, 400, 200);
            spawn.bodyRect(3825, 2240, 150, 75, 0.5);

            spawn.mapVertex(3500, 2452, "-500 -135    500 -135    500 35 400 135  -400 135 -500 35");
            spawn.mapVertex(1200, 2850, "-500 -100     500 -100 550 -50   550 300   -500 300");
            // spawn.mapVertex(1200, 2875, "-400 0  -300 -100   300 -100   400 0");

            spawn.mapVertex(1317, 275, "-500 0  -300 -200     300 -200 550 50     550  500    -500 500");
            spawn.mapVertex(1300, -357, "-300 0  -400 -100     400 -100 300 0");
            spawn.bodyRect(1550, -308, 50, 208, 0.5);
            spawn.bodyRect(2000, 965, 525, 25, 0.5);
            spawn.mapVertex(2400, 2850, "-350 -50  -300 -100     300 -100 350 -50   350 300   -350 300");
            spawn.mapVertex(6600, 1925, "-350 0  -450 -100     450 -100 350 0");
            spawn.mapVertex(6600, 2875, "-400 -50  -350 -100     350 -100 400 -50   400 300   -400 300");

            spawn.bodyRect(2375, 300, 100, 100, 0.6);
            spawn.bodyRect(1025, 1775, 100, 75, 0.6);
            spawn.bodyRect(1250, 1825, 50, 25, 0.6);
            spawn.bodyRect(3700, 275, 125, 125, 0.6);
            spawn.bodyRect(5875, 2725, 200, 200, 0.6);
            spawn.bodyRect(6900, 2590, 50, 50, 0.6);
            spawn.mapRect(4200, 2325, 250, 625);
            spawn.mapRect(-500, 50, 1200, 3050);
            spawn.mapRect(-500, 2900, 9600, 775);

            spawn.mapRect(4400, 0, 4700, 1900);
            spawn.mapRect(4200, 0, 200, 1700);
            // spawn.mapRect(6250, 2675, 700, 325);
            // spawn.mapRect(6250, 1875, 700, 150);

            //exit room
            spawn.mapRect(8000, 1775, 1100, 1375);
            spawn.mapRect(7625, 1825, 450, 825);
            spawn.mapRect(7625, 2625, 50, 75);
            spawn.mapRect(7625, 2890, 400, 25);

            spawn.randomMobPositions = [
                [2450, 250],
                [3250, 325],
                [3625, 350],
                [1750, -25],
                [1300, 1750],
                [2350, 1725],
                [3350, 1775],
                [1025, 750],
                [2400, 1775],
                [1250, 1725],
                [775, 1775]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()
            spawn.secondaryBossChance(1822, 1336)
            //spawn.randomHigherTierMob(6577, 2511)
            powerUps.addResearchToLevel() //needs to run after mobs are spawned

            if (simulation.isHorizontalFlipped) { //flip the map horizontally
                level.flipHorizontal(); //only flips map,body,mob,powerUp,cons,consBB, exit
                rotor1 = level.rotor(-5600, 2390, 850, 50, 0.001, 0, 0.01, 0, 0.001) //balance(x, y, width, height, density = 0.001, angle = 0, frictionAir = 0.001, angularVelocity = 0, rotationForce = 0.0005) {
                rotor2 = level.rotor(-2175, 1900, 650, 50, 0.001, 0, 0.01, 0, 0.0007)

                balance1 = level.rotor(-800 - 25, -395, 25, 390, 0.001) //entrance
                balance2 = level.rotor(-2605 - 390, 500, 390, 25, 0.001) //falling
                balance3 = level.rotor(-2608 - 400, 1950, 400, 25, 0.001) //falling
                balance5 = level.rotor(-2605 - 390, 1020, 390, 25, 0.001) //falling

                button1.min.x = -button1.min.x - 126
                button1.max.x = -button1.max.x + 126
                button0.min.x = -button0.min.x - 126
                button0.max.x = -button0.max.x + 126
                button2.min.x = -button2.min.x - 126
                button2.max.x = -button2.max.x + 126 // flip the button horizontally
                drip1.x *= -1
                drip2.x *= -1
                drip3.x *= -1
                elevator0.holdX *= -1
                elevator1.holdX *= -1
                // console.log(hazard)
                hazard.min.x -= 840
                hazard.max.x -= 840

                level.custom = () => {
                    drip1.draw();
                    drip2.draw();
                    drip3.draw();

                    if (button0.isUp) {
                        button0.query();
                        if (!button0.isUp) {  //summon second set of mobs
                            //1 boss, 1-2 groups, 11 mobs (all on lower ground level, where the slime is leaving)
                            spawn.randomMobPositions = [
                                [-7475, 2800],
                                [-6475, 2500],
                                [-4575, 2775],
                                [-7575, 2850],
                                [-6425, 2575],
                                [-5750, 2775],
                                [-4675, 2800],
                                [-3425, 2800],
                                [-2475, 2475],
                                [-3350, 2250],
                                [-1275, 2725]
                            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
                            spawn.randomMobFromArray()
                            spawn.randomGroup(-6225, 2400, 0.1);
                            spawn.randomLevelBoss(-6250, 2350);
                        }
                    }
                    button0.draw();
                    if (button1.isUp) button1.query();
                    button1.draw();
                    if (button2.isUp) button2.query();
                    button2.draw();
                    rotor1.rotate();
                    rotor2.rotate();
                    ctx.fillStyle = "hsl(175, 15%, 76%)"
                    ctx.fillRect(-8025, 2625, 400, 300)
                    ctx.fillStyle = "rgba(0,0,0,0.03)" //shadows
                    ctx.fillRect(-6950, 1875, 700, 875)
                    ctx.fillRect(-4000, 1400, 1000, 1550);
                    ctx.fillRect(-2600, 675, 400, 2025);
                    ctx.fillRect(-1500, 1375, 600, 1500);

                    level.exit.drawAndCheck();
                    level.enter.draw();
                };
                // level.customTopLayer = () => {};
            } else {
                rotor1 = level.rotor(4700, 2390, 850, 50, 0.001, 0, 0.01, 0, -0.001) //balance(x, y, width, height, density = 0.001, angle = 0, frictionAir = 0.001, angularVelocity = 0, rotationForce = 0.0005) {
                rotor2 = level.rotor(1525, 1900, 650, 50, 0.001, 0, 0.01, 0, -0.0007)
                balance1 = level.rotor(800, -395, 25, 390, 0.001) //entrance
                balance2 = level.rotor(2605, 500, 390, 25, 0.001) //falling
                balance3 = level.rotor(2608, 1950, 400, 25, 0.001) //falling
                balance5 = level.rotor(2605, 1020, 390, 25, 0.001) //falling
            }

        },
        satellite() {
            if (simulation.isHorizontalFlipped) {
                level.announceText(100, 275, true)
            } else {
                level.announceText(-100, 275, true)
            }
            level.announceMobTypes()
            level.fallMode = "start";
            const boost1 = level.boost(5825, 235, 1400)
            const elevator = level.elevator(4210, -1265, 380, 50, -3450) //, 0.003, { up: 0.01, down: 0.2 }
            level.custom = () => {
                boost1.query();

                ctx.fillStyle = "#d4f4f4"
                ctx.fillRect(-250, -750, 420, 450)
                ctx.fillStyle = "#d0d4d6"
                ctx.fillRect(-300, -1900, 500, 1100)
                ctx.fillRect(900, -2450, 450, 2050)
                ctx.fillRect(2000, -2800, 450, 2500)
                ctx.fillRect(3125, -3100, 450, 3300)
                level.exit.drawAndCheck();

                level.enter.draw();
            };
            level.customTopLayer = () => {
                ctx.fillStyle = "rgba(0,20,40,0.25)"
                ctx.fillRect(-250, -400, 1800, 775)
                ctx.fillRect(1800, -275, 850, 775)
                ctx.fillRect(5200, 125, 450, 200)
                ctx.fillStyle = "rgba(0,20,40,0.1)"
                ctx.fillRect(4000, -1200, 1050, 1500)
                ctx.fillRect(4100, -3450, 600, 2250)
                elevator.move()
            };

            level.setPosToSpawn(-100, 210); //normal spawn
            spawn.mapRect(-150, 240, 100, 30);
            level.exit.x = -100;
            level.exit.y = -415;
            level.exit.bottomOffset = 15;

            level.defaultZoom = 1700 // 4500 // 1400
            simulation.zoomTransition(level.defaultZoom)

            powerUps.spawnStartingPowerUps(4756, -1381); //1 per level
            spawn.debris(1000, 20, 1800, 6); //16 debris per level
            // spawn.debris(4830, -1330, 850, 3); //16 debris per level
            // spawn.debris(3035, -3900, 1500, 3); //16 debris per level

            document.body.style.backgroundColor = "#dbdcde";

            //spawn start building

            spawn.mapRect(-575, -850, 325, 1400); //extended wall to fit text
            // spawn.mapRect(-350, -800, 100, 1100);
            // spawn.mapRect(-300, -10, 500, 50);
            spawn.mapRect(150, -510, 50, 365);
            spawn.bodyRect(170, -140, 20, 163, 1, spawn.propsFriction); //door to starting room
            spawn.mapVertex(175, 200, "625 0   300 0   425 -300   500 -300"); //entrance ramp
            // spawn.mapRect(-300, 0, 1000, 300); //ground
            spawn.mapRect(-350, 250, 6350, 300); //deeper ground
            spawn.bodyRect(2100, 50, 80, 80);
            spawn.bodyRect(2000, 50, 60, 60);
            // spawn.bodyRect(1650, 50, 300, 200);
            // spawn.mapRect(1800, Math.floor(Math.random() * 200), 850, 300); //stops above body from moving to right
            spawn.mapVertex(2225, 250, "575 0  -575 0  -450 -100  450 -100"); //base

            //exit building
            // spawn.mapRect(-100, -410, 100, 30);
            spawn.mapRect(-350, -850, 550, 100);
            spawn.mapRect(150, -800, 50, 110);
            spawn.bodyRect(170, -690, 14, 180, 1, spawn.propsFriction); //door to exit room
            spawn.mapRect(-300, -400, 500, 150); //far left starting ceiling

            //tall platform above exit
            spawn.mapRect(-500, -1900, 400, 50); //super high shade
            spawn.mapRect(0, -1900, 400, 50); //super high shade
            spawn.mapRect(-150, -1350, 200, 25); //super high shade
            spawn.bodyRect(140, -2100, 150, 200); //shield from laser

            //tall platform
            spawn.mapVertex(1125, -450, "325 0  250 80  -250 80  -325 0  -250 -80  250 -80"); //base
            spawn.mapRect(150, -500, 1410, 100); //far left starting ceiling
            spawn.mapRect(625, -2450, 1000, 50); //super high shade
            spawn.bodyRect(1300, -3600, 150, 150); //shield from laser
            //tall platform
            spawn.mapVertex(2225, -250, "325 0  250 80  -250 80  -325 0  -250 -80  250 -80"); //base
            spawn.mapRect(1725, -2800, 1000, 50); //super high shade
            spawn.mapRect(1790, -300, 870, 100); //far left starting ceiling
            spawn.bodyRect(2400, -2950, 150, 150); //shield from laser

            //tall platform
            spawn.mapVertex(3350, 175, "425 0  -425 0  -275 -300  275 -300"); //base
            spawn.bodyRect(3350, -150, 200, 120);
            spawn.mapRect(2850, -3150, 1000, 50); //super high shade
            spawn.bodyRect(3675, -3470, 525, 20); //plank
            spawn.bodyRect(3600, -3450, 200, 300); //plank support block

            //far right structure
            spawn.mapRect(5200, -725, 200, 870);
            spawn.mapRect(5300, -1075, 350, 1220);

            //structure bellow tall stairs
            spawn.mapRect(3900, -300, 450, 50);
            spawn.mapRect(4675, -375, 450, 50);

            // spawn.mapRect(4000, -1300, 1050, 100);
            spawn.mapRect(4000, -1300, 200, 100);
            spawn.mapRect(4600, -1300, 450, 100);

            //steep stairs
            spawn.mapRect(4100, -2250, 100, 650);
            spawn.mapRect(4100, -3450, 100, 850); //left top shelf
            spawn.mapRect(4600, -3450, 100, 1850);

            //steps up and down
            spawn.mapVertex(4525, 250, "-650 0  -625 -20  625 -20  650 0");
            spawn.mapVertex(4525, 237, "-550 0  -525 -20  525 -20  550 0");
            // spawn.mapVertex(4525, 225, "-400 0  -375 -20  375 -20  400 0");

            spawn.randomMobPositions = [
                [4400, -3500, true],
                [4800, -800, true],
                [800, -2600],
                [700, -600],
                [3100, -3600],
                [3300, -1000],
                [4200, -250],
                [4900, -1500],
                [3800, 175],
                [5750, 125],
                [5900, -1500],
                [4700, -800],
                [1400, 200],
                [2850, 175],
                [2000, -2800],
                [2400, -400],
                [4475, -3550]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()
            spawn.randomGroup(5000, -2150, 1);
            spawn.randomGroup(3700, -4100, 0.3);
            spawn.randomGroup(2700, -1600, 0.1);
            spawn.randomGroup(1600, -100, 0);
            spawn.randomGroup(5000, -3900, -0.3);


            if (simulation.difficultyMode > 1 || level.levelsCleared > 1) {
                if (Math.random() < 0.25) {
                    spawn.randomLevelBoss(2800, -1400);
                } else if (Math.random() < 0.25) { // eslint-disable-line no-dupe-else-if
                    spawn.laserBoss(2900 + 300 * Math.random(), -2950 + 150 * Math.random());
                } else if (Math.random() < 0.33) {
                    spawn.laserBoss(1800 + 250 * Math.random(), -2600 + 150 * Math.random());
                } else if (Math.random() < 0.5) {
                    spawn.laserBoss(3500 + 250 * Math.random(), -2600 + 1000 * Math.random());
                } else {
                    spawn.laserBoss(600 + 200 * Math.random(), -2150 + 250 * Math.random());
                }
            } else {
                powerUps.spawnBossPowerUp(2800, -1400, false)
            }

            spawn.secondaryBossChance(3950, -850)
            //spawn.randomHigherTierMob(5038, 100)
            powerUps.addResearchToLevel() //needs to run after mobs are spawned

            if (simulation.isHorizontalFlipped) { //flip the map horizontally
                level.flipHorizontal(); //only flips map,body,mob,powerUp,cons,consBB, exit
                boost1.boostBounds.min.x = -boost1.boostBounds.min.x - 100
                boost1.boostBounds.max.x = -boost1.boostBounds.max.x + 100
                level.setPosToSpawn(100, 210); //-x
                elevator.holdX = -elevator.holdX // flip the elevator horizontally
                level.custom = () => {
                    boost1.query();
                    ctx.fillStyle = "#d4f4f4"
                    ctx.fillRect(250 - 420, -750, 420, 450)
                    ctx.fillStyle = "#d0d4d6"
                    ctx.fillRect(300 - 500, -1900, 500, 1100)
                    ctx.fillRect(-900 - 450, -2450, 450, 2050)
                    ctx.fillRect(-2000 - 450, -2800, 450, 2500)
                    ctx.fillRect(-3125 - 450, -3100, 450, 3300)
                    level.exit.drawAndCheck();

                    level.enter.draw();
                };
                level.customTopLayer = () => {
                    elevator.move()
                    ctx.fillStyle = "rgba(0,20,40,0.25)"
                    ctx.fillRect(250 - 1800, -400, 1800, 775)
                    ctx.fillRect(-1800 - 850, -275, 850, 775)
                    ctx.fillRect(-5200 - 450, 125, 450, 200)
                    ctx.fillStyle = "rgba(0,20,40,0.1)"
                    ctx.fillRect(-4000 - 1050, -1200, 1050, 1500)
                    ctx.fillRect(-4100 - 600, -3450, 600, 2250)
                };
            }
        },
        rooftops() {
            level.announceMobTypes()
            // level.fallPosition = { x: 5000, y:-4000}
            const elevator = level.elevator(1450, -990, 235, 45, -2000)
            const boost1 = level.boost(4950, 0, 1100)

            level.custom = () => {
                boost1.query();
                elevator.move();
                elevator.drawTrack();
                ctx.fillStyle = "#d4f4f4"
                if (isBackwards) {
                    ctx.fillRect(-650, -2300, 440, 300)
                } else {
                    ctx.fillRect(3460, -700, 1090, 800)
                }
                level.exit.drawAndCheck();
                level.enter.draw();
            };

            level.customTopLayer = () => {
                ctx.fillStyle = "rgba(0,0,0,0.1)"
                ctx.fillRect(710, -2225, 580, 225)
                ctx.fillRect(3510, -1550, 330, 300)
                ctx.fillRect(1735, -900, 1515, 1900)
                ctx.fillRect(1735, -1550, 1405, 550)
                ctx.fillRect(1860, -1950, 630, 350)
                ctx.fillRect(-700, -1950, 2100, 2950)
                ctx.fillRect(3400, 100, 2150, 900)
                ctx.fillRect(4550, -725, 900, 725)
                ctx.fillRect(3460, -1250, 1080, 550)
                if (isBackwards) {
                    ctx.fillRect(3460, -700, 1090, 800)
                } else {
                    ctx.fillRect(-650, -2300, 440, 300)
                }
            };

            level.defaultZoom = 1700
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "#dcdcde";

            // level.fallMode = "start";
            let isBackwards = false
            if (Math.random() < 0.75) {
                if (simulation.isHorizontalFlipped) {
                    level.announceText(450, -1975, true)
                } else {
                    level.announceText(-450, -1975, true)
                }
                //normal direction start in top left
                level.setPosToSpawn(-450, -2060);
                level.exit.x = 4225;
                level.exit.y = -20;
                //mobs that spawn in exit room
                spawn.bodyRect(4850, -750, 300, 25, 0.6); //
            } else {
                if (simulation.isHorizontalFlipped) {
                    level.announceText(-4225, 30, true)
                } else {
                    level.announceText(4225, 30, true)
                }
                isBackwards = true
                //reverse direction, start in bottom right
                level.setPosToSpawn(4225, -50);
                level.exit.x = -550;
                level.exit.y = -2025;
                level.exit.bottomOffset = 15;
            }
            spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20);

            spawn.debris(1650, -1800, 3800, 16); //16 debris per level
            powerUps.spawnStartingPowerUps(3700, -1675);

            //spawn.mapRect(-700, 0, 6250, 100); //ground
            spawn.mapRect(3400, 0, 2150, 100); //ground
            // spawn.mapRect(-700, -2000, 2125, 100);
            spawn.mapRect(-850, -2000, 2275, 100);//Top left ledge
            spawn.bodyRect(1300, -2125, 50, 125, 0.8);
            spawn.bodyRect(1307, -2225, 50, 100, 0.8);
            spawn.mapRect(-700, -2350, 50, 400); //far left starting left wall
            spawn.mapRect(-700, -2010, 500, 50); //far left starting ground
            spawn.mapRect(-700, -2350, 500, 50); //far left starting ceiling
            spawn.mapRect(-250, -2350, 50, 200); //far left starting right part of wall
            spawn.bodyRect(-240, -2150, 30, 36); //door to starting room
            spawn.bodyRect(-240, -2115, 30, 36); //door to starting room
            spawn.bodyRect(-240, -2080, 30, 35); //door to starting room
            spawn.bodyRect(-240, -2045, 30, 35); //door to starting room
            spawn.mapRect(1850, -2000, 650, 50);
            spawn.bodyRect(200, -2150, 80, 220, 0.8);
            spawn.mapRect(700, -2275, 600, 50);
            spawn.mapRect(1000, -1350, 410, 50);
            spawn.bodyRect(1050, -2350, 30, 30, 0.8);
            // spawn.bodyRect(1625, -1100, 100, 75);
            // spawn.bodyRect(1350, -1025, 400, 25); // ground plank
            spawn.mapRect(-725, -1000, 2150, 100); //lower left ledge
            spawn.bodyRect(350, -1100, 200, 100, 0.8);
            spawn.bodyRect(370, -1200, 100, 100, 0.8);
            spawn.bodyRect(360, -1300, 100, 100, 0.8);
            spawn.bodyRect(950, -1050, 300, 50, 0.8);
            spawn.bodyRect(-575, -1150, 125, 150, 0.8);
            spawn.mapRect(1710, -1000, 1565, 100); //middle ledge
            spawn.mapRect(3400, -1000, 75, 25);
            spawn.bodyRect(2600, -1950, 100, 250, 0.8);
            spawn.bodyRect(2700, -1125, 125, 125, 0.8);
            spawn.bodyRect(2710, -1250, 125, 125, 0.8);
            spawn.bodyRect(2705, -1350, 75, 100, 0.8);
            spawn.mapRect(3500, -1600, 350, 50);
            spawn.mapRect(1725, -1600, 1435, 50);
            spawn.bodyRect(3100, -1015, 375, 15);
            spawn.bodyRect(3500, -850, 75, 125, 0.8);
            spawn.mapRect(3450, -1000, 50, 580); //left building wall
            spawn.bodyRect(3460, -420, 30, 144);
            spawn.mapRect(5450, -775, 100, 875); //right building wall
            spawn.bodyRect(3925, -1400, 100, 150, 0.8);
            spawn.mapRect(3450, -1250, 1090, 50);
            // spawn.mapRect(3450, -1225, 50, 75);
            spawn.mapRect(4500, -1250, 50, 415);
            spawn.mapRect(3450, -725, 1500, 50);
            spawn.mapRect(5100, -725, 400, 50);
            spawn.mapRect(4500, -735, 50, 635);
            spawn.bodyRect(4500, -100, 50, 100);
            spawn.mapRect(4500, -885, 100, 50);
            spawn.spawnStairs(3800, 0, 3, 150, 206); //stairs top exit
            spawn.mapRect(3400, -275, 450, 275); //exit platform

            spawn.randomMobPositions = [
                ...(isBackwards ? [] : [[4100, -100, true], [4600, -100, true], [3765, -450]]),
                [2200, -1775, true],
                [4000, -825, true],
                [-350, -3400, true],
                [4250, -1350],
                [2550, -1350],
                [1875, -1075],
                [1120, -1200],
                [3000, -1150],
                [3200, -1150],
                [3300, -1750],
                [3650, -1350],
                [3600, -1800],
                [5200, -100],
                [5275, -900],
                [0, -1075]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()

            spawn.randomGroup(600, -1575, 0);
            spawn.randomGroup(2225, -1325, 0.4);
            spawn.randomGroup(4900, -1200, 0);
            spawn.randomLevelBoss(3200, -1900);
            spawn.secondaryBossChance(2175, -2425)
            //spawn.randomHigherTierMob(4425, -1400);

            powerUps.addResearchToLevel() //needs to run after mobs are spawned

            if (simulation.isHorizontalFlipped) { //flip the map horizontally
                level.flipHorizontal(); //only flips map,body,mob,powerUp,cons,consBB, exit

                boost1.boostBounds.min.x = -boost1.boostBounds.min.x - 100
                boost1.boostBounds.max.x = -boost1.boostBounds.max.x + 100
                elevator.holdX = -elevator.holdX // flip the elevator horizontally

                if (isBackwards) {
                    level.setPosToSpawn(-4225, -50); //-x
                } else {
                    level.setPosToSpawn(450, -2060); //-x
                }
                level.custom = () => {
                    boost1.query();
                    elevator.move();
                    elevator.drawTrack();

                    ctx.fillStyle = "#d4f4f4"
                    if (isBackwards) {
                        ctx.fillRect(650 - 440, -2300, 440, 300)
                    } else {
                        ctx.fillRect(-3460 - 1090, -700, 1090, 800)
                    }
                    level.exit.drawAndCheck();

                    level.enter.draw();
                };
                level.customTopLayer = () => {
                    ctx.fillStyle = "rgba(0,0,0,0.1)"
                    ctx.fillRect(-710 - 580, -2225, 580, 225)
                    ctx.fillRect(-3510 - 330, -1550, 330, 300)
                    ctx.fillRect(-1735 - 1515, -900, 1515, 1900)
                    ctx.fillRect(-1735 - 1405, -1550, 1405, 550)
                    ctx.fillRect(-1860 - 630, -1950, 630, 350)
                    ctx.fillRect(700 - 2100, -1950, 2100, 2950)
                    ctx.fillRect(-3400 - 2150, 100, 2150, 900)
                    ctx.fillRect(-4550 - 900, -725, 900, 725)
                    ctx.fillRect(-3460 - 1080, -1250, 1080, 550)
                    if (isBackwards) {
                        ctx.fillRect(-3460 - 1090, -700, 1090, 800)
                    } else {
                        ctx.fillRect(650 - 440, -2300, 440, 300)
                    }
                };
            }
            level.fallMode = "position"; //must set level.fallModeBounds in this mode to prevent player getting stuck left or right
            if (level.enter.x > level.exit.x) {
                level.fallModeBounds = { left: level.exit.x, right: level.enter.x } //used with level.fallMode = "position";
            } else {
                level.fallModeBounds = { left: level.enter.x, right: level.exit.x } //used with level.fallMode = "position";
            }
        },
        aerie() {
            level.exit.bottomOffset = 15;
            level.announceMobTypes()
            level.fallMode = "start";
            const boost1 = level.boost(-425, 100, 1400)
            const boost2 = level.boost(5350, 275, 2850);

            level.custom = () => {
                boost1.query();
                boost2.query();
                if (backwards) {
                    ctx.fillStyle = "#d4f4f4"
                    ctx.fillRect(-275, -1275, 425, 300)
                } else {
                    ctx.fillStyle = "#d4f4f4"
                    ctx.fillRect(4025, -3675, 575, 450)
                }
                ctx.fillStyle = "#c7c7ca"
                ctx.fillRect(4200, -2200, 100, 2600)
                // ctx.fillStyle = "#c7c7ca"
                ctx.fillRect(-100, -1000, 1450, 1400)
                level.exit.drawAndCheck();

                level.enter.draw();
            };
            level.customTopLayer = () => {
                if (backwards) {
                    ctx.fillStyle = "rgba(0,0,0,0.1)"
                    // ctx.fillRect(3750, -3650, 550, 400)
                    ctx.fillRect(4025, -3675, 575, 450);
                } else {
                    ctx.fillStyle = "rgba(0,0,0,0.1)"
                    ctx.fillRect(-275, -1275, 425, 300)
                }
                ctx.fillStyle = "rgba(0,0,0,0.1)"
                ctx.fillRect(3700, -3150, 1100, 950)
                ctx.fillRect(2000, -1110, 450, 1550)

                ctx.fillStyle = "rgba(0,0,0,0.04)"
                ctx.beginPath()
                ctx.moveTo(-100, -900)
                ctx.lineTo(300, -900)
                ctx.lineTo(150, 100)
                ctx.lineTo(-100, 100)

                ctx.moveTo(600, -900)
                ctx.lineTo(1350, -900)
                ctx.lineTo(1350, 100)
                ctx.lineTo(750, 100)
                ctx.fill()
            };

            level.defaultZoom = 2100
            simulation.zoomTransition(level.defaultZoom)

            const backwards = Math.random() < 0.25;
            if (backwards) {
                level.setPosToSpawn(4300, -3300); //normal spawn
                level.exit.x = -100;
                level.exit.y = -1015;
                if (simulation.isHorizontalFlipped) {
                    level.announceText(-4300, -3223, true)
                } else {
                    level.announceText(4300, -3225, true)
                }
            } else {
                level.setPosToSpawn(-50, -1050); //normal spawn
                level.exit.x = 4250;
                level.exit.y = -3265;
                if (simulation.isHorizontalFlipped) {
                    level.announceText(-975, -975, true)
                } else {
                    level.announceText(975, -975, true)
                }
            }

            spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20);

            powerUps.spawnStartingPowerUps(5723, 239);
            document.body.style.backgroundColor = "#dcdcde";

            // starting room
            spawn.mapRect(-300, -1000, 600, 100);
            spawn.mapRect(-300, -1300, 450, 50);
            spawn.mapRect(-300, -1300, 50, 350);
            if (!backwards) spawn.bodyRect(100, -1250, 200, 240); //remove on backwards
            //left building
            spawn.mapRect(-100, -975, 100, 975);
            spawn.mapRect(-500, 100, 1950, 400);
            spawn.mapRect(600, -1000, 750, 100);
            spawn.mapRect(900, -500, 550, 100);
            spawn.mapRect(1250, -975, 100, 375);
            spawn.bodyRect(1250, -600, 100, 100, 0.7);
            spawn.mapRect(1250, -450, 100, 450);
            spawn.bodyRect(1250, -1225, 100, 200, 0.7); //remove on backwards
            spawn.bodyRect(1200, -1025, 350, 35); //remove on backwards
            //middle super tower
            if (backwards) {
                spawn.bodyRect(2000, -800, 700, 35);
            } else {
                spawn.bodyRect(1750, -800, 700, 35);
            }
            spawn.mapVertex(2225, -2100, "0 0 450 0 300 -2500 150 -2500")
            spawn.mapRect(2000, -700, 450, 300);
            spawn.bodyRect(2360, -450, 100, 300, 0.6);
            spawn.mapRect(2000, -75, 450, 275);
            spawn.bodyRect(2450, 150, 150, 150, 0.4);
            spawn.mapRect(1550, 300, 4600, 200); //ground
            // spawn.mapRect(6050, -700, 450, 1200);
            spawn.mapRect(6050, -1060, 450, 1560);
            spawn.mapVertex(6275, -2100, "0 0 450 0 300 -2500 150 -2500")

            //right tall tower
            spawn.mapRect(3700, -3200, 100, 800);
            spawn.mapRect(4700, -2910, 100, 510);
            spawn.mapRect(3700, -2600, 300, 50);
            spawn.mapRect(4100, -2900, 900, 50);
            spawn.mapRect(3450, -2300, 750, 100);
            spawn.mapRect(4300, -2300, 750, 100);
            spawn.mapRect(4150, -1600, 200, 25);
            spawn.mapRect(4150, -700, 200, 25);
            //exit room on top of tower
            spawn.mapRect(4000, -3700, 600, 50);
            spawn.mapRect(4000, -3700, 50, 500);
            spawn.mapRect(4550, -3700, 50, 300);
            spawn.mapRect(3700, -3250, 1100, 100);

            spawn.randomGroup(350, -500, 1)
            spawn.randomMobPositions = [
                [-225, 25, true],
                [2100, -900, true],
                [4000, -250, true],
                [4450, -3000, true],
                [5600, 100, true],
                [4275, -2600],
                [1050, -700],
                [5850, -150],
                [2150, -300],
                [3900, -2700],
                [3600, -500],
                [3400, -200],
                // [1650, -1300],
                [425, 0],
                [4100, -50],
                [4350, -850],
                [1700, -50],
                [2350, -900],
                [4700, -150],
                [2175, -925],
                [2750, 100],
                [4250, -1725],
                [3575, -2425],
                [3975, -3900],
                [1725, 125]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()
            spawn.randomGroup(4000, -350, 0.6);
            spawn.randomGroup(2750, -550, 0.1);
            if (simulation.difficultyMode > 1 || level.levelsCleared > 1) {
                if (Math.random() < 0.5) {
                    spawn.randomLevelBoss(4250, -250);
                    spawn.debris(-250, 50, 1650, 2); //16 debris per level
                    spawn.debris(2475, 0, 750, 2); //16 debris per level
                    spawn.debris(3450, 0, 2000, 16); //16 debris per level
                    spawn.debris(3500, -2350, 1500, 2); //16 debris per level
                } else {
                    powerUps.chooseRandomPowerUp(4000, 200);
                    powerUps.chooseRandomPowerUp(4000, 200);
                    //floor below right tall tower
                    spawn.bodyRect(3000, 50, 150, 250, 0.9);
                    spawn.bodyRect(4500, -500, 300, 250, 0.7);
                    spawn.bodyRect(3500, -100, 100, 150, 0.7);
                    spawn.bodyRect(4200, -500, 110, 30, 0.7);
                    spawn.bodyRect(3800, -500, 150, 130, 0.7);
                    spawn.bodyRect(4000, 50, 200, 150, 0.9);
                    spawn.bodyRect(4500, 50, 300, 200, 0.9);
                    spawn.bodyRect(4200, -350, 200, 50, 0.9);
                    spawn.bodyRect(4700, -350, 50, 200, 0.9);
                    spawn.bodyRect(4900, -100, 300, 300, 0.7);
                    spawn.suckerBoss(4500, -400);
                }
            } else {
                powerUps.spawnBossPowerUp(2800, -1400, false)
            }

            spawn.secondaryBossChance(5350, -325)
            //spawn.randomHigherTierMob(4437, -2466)
            powerUps.addResearchToLevel() //needs to run after mobs are spawned

            if (simulation.isHorizontalFlipped) { //flip the map horizontally
                level.flipHorizontal(); //only flips map,body,mob,powerUp,cons,consBB, exit

                boost1.boostBounds.min.x = -boost1.boostBounds.min.x - 100
                boost1.boostBounds.max.x = -boost1.boostBounds.max.x + 100
                boost2.boostBounds.min.x = -boost2.boostBounds.min.x - 100
                boost2.boostBounds.max.x = -boost2.boostBounds.max.x + 100


                if (backwards) {
                    level.setPosToSpawn(-4300, -3300); //-x
                } else {
                    level.setPosToSpawn(50, -1050); //-x
                }
                level.custom = () => {
                    boost1.query();
                    boost2.query();
                    if (backwards) {
                        ctx.fillStyle = "#d4f4f4"
                        ctx.fillRect(275 - 425, -1275, 425, 300)
                    } else {
                        ctx.fillStyle = "#d4f4f4"
                        ctx.fillRect(-4050 - 550, -3650, 550, 400)
                    }
                    ctx.fillStyle = "#c7c7ca"
                    ctx.fillRect(-4200 - 100, -2200, 100, 2600)
                    // ctx.fillStyle = "#c7c7ca"
                    ctx.fillRect(100 - 1450, -1000, 1450, 1400)
                    level.exit.drawAndCheck();

                    level.enter.draw();
                };
                level.customTopLayer = () => {
                    if (backwards) {
                        ctx.fillStyle = "rgba(0,0,0,0.1)"
                        ctx.fillRect(-4050 - 550, -3650, 550, 400)
                    } else {
                        ctx.fillStyle = "rgba(0,0,0,0.1)"
                        ctx.fillRect(275 - 425, -1275, 425, 300)
                    }
                    ctx.fillStyle = "rgba(0,0,0,0.1)"
                    ctx.fillRect(-3700 - 1100, -3150, 1100, 950)
                    ctx.fillRect(-2000 - 450, -1110, 450, 1550)
                    ctx.fillStyle = "rgba(0,0,0,0.04)"
                    ctx.beginPath()
                    ctx.moveTo(100, -900)
                    ctx.lineTo(-300, -900)
                    ctx.lineTo(-150, 100)
                    ctx.lineTo(100, 100)
                    ctx.moveTo(-600, -900)
                    ctx.lineTo(-1350, -900)
                    ctx.lineTo(-1350, 100)
                    ctx.lineTo(-750, 100)
                    ctx.fill()
                };
            }
        },
        skyscrapers() {
            let boost2
            if (simulation.isHorizontalFlipped) {
                boost2 = level.boost(4650, -12, 1400, Math.PI / 2 - 0.15);
                level.announceText(50, 20, true)
            } else {
                boost2 = level.boost(4650, -12, 1400, Math.PI / 2 + 0.15);
                level.announceText(-50, 20, true)
            }

            level.announceMobTypes()
            level.fallMode = "start";
            const boost1 = level.boost(475, 0, 1300)

            level.custom = () => {
                boost1.query();
                boost2.query();
                ctx.fillStyle = "#d4f4f4"
                ctx.fillRect(1350, -2100, 400, 250)
                ctx.fillStyle = "#d4d4d7"
                ctx.fillRect(3350, -1300, 50, 1325)
                ctx.fillRect(1300, -1800, 750, 1800)
                level.exit.drawAndCheck();
                level.enter.draw();
            };
            level.customTopLayer = () => {
                ctx.fillStyle = "rgba(0,0,0,0.1)"
                ctx.fillRect(2500, -1100, 450, 250)
                ctx.fillRect(2400, -550, 600, 150)
                ctx.fillRect(2550, -1650, 250, 200)
                ctx.fillStyle = "rgba(0,0,0,0.2)"
                ctx.fillRect(700, -110, 400, 110)
                ctx.fillRect(3800, -110, 400, 110)
                ctx.fillStyle = "rgba(0,0,0,0.15)"
                ctx.fillRect(-250, -300, 450, 300)
            };
            level.setPosToSpawn(-50, -60); //normal spawn
            spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20);
            level.exit.x = 1500;
            level.exit.y = -1865;
            level.defaultZoom = 2000
            simulation.zoomTransition(level.defaultZoom)
            powerUps.spawnStartingPowerUps(2625, -1525);
            spawn.debris(750, -2200, 3700, 16); //16 debris per level
            document.body.style.backgroundColor = "#dcdcde";

            spawn.mapRect(-600, 0, 5400, 300); //***********ground
            spawn.mapRect(-300, -350, 50, 400); //far left starting left wall
            spawn.mapRect(-300, -10, 500, 50); //far left starting ground
            spawn.mapRect(-300, -350, 500, 50); //far left starting ceiling
            spawn.mapRect(150, -350, 50, 200); //far left starting right part of wall
            spawn.bodyRect(170, -130, 14, 140, 1, spawn.propsFriction); //door to starting room
            spawn.mapRect(700, -1100, 400, 990); //far left building
            spawn.mapRect(1600, -400, 1500, 500); //long center building
            spawn.mapRect(1345, -1100, 250, 25); //left platform
            spawn.mapRect(1755, -1100, 250, 25); //right platform
            spawn.mapRect(1300, -1850, 800, 50); //left higher platform
            spawn.mapRect(1300, -2150, 50, 350); //left higher platform left edge wall
            spawn.mapRect(1300, -2150, 450, 50); //left higher platform roof
            level.exit.bottomOffset = 15;
            spawn.mapRect(2400, -850, 600, 300); //center floating large square
            //spawn.bodyRect(2500, -1100, 25, 250); //wall before chasers
            spawn.mapRect(2500, -1450, 450, 350); //higher center floating large square
            spawn.mapRect(2500, -1675, 50, 300); //left wall on higher center floating large square
            spawn.mapRect(2500, -1700, 300, 50); //roof on higher center floating large square
            spawn.mapRect(3275, -750, 200, 25); //ledge by far right building
            spawn.mapRect(3275, -1300, 200, 25); //higher ledge by far right building
            spawn.mapRect(3800, -1100, 400, 990); //far right building

            spawn.bodyRect(3200, -1375, 300, 25, 0.9);
            spawn.bodyRect(1825, -1875, 400, 25, 0.9);
            // spawn.bodyRect(1800, -575, 250, 150, 0.8);
            spawn.bodyRect(1800, -600, 110, 150, 0.8);
            spawn.bodyRect(2557, -450, 35, 55, 0.7);
            spawn.bodyRect(2957, -450, 30, 15, 0.7);
            spawn.bodyRect(2900, -450, 60, 45, 0.7);
            spawn.bodyRect(915, -1200, 60, 100, 0.95);
            spawn.bodyRect(925, -1300, 50, 100, 0.95);
            if (Math.random() < 0.9) {
                spawn.bodyRect(2300, -1720, 400, 20);
                spawn.bodyRect(2590, -1780, 80, 80);
            }
            spawn.bodyRect(2925, -1100, 25, 250, 0.8);
            spawn.bodyRect(3325, -1550, 50, 200, 0.3);
            if (Math.random() < 0.8) {
                spawn.bodyRect(1400, -75, 200, 75); //block to get up ledge from ground
                spawn.bodyRect(1525, -125, 50, 50); //block to get up ledge from ground
            }
            spawn.bodyRect(1025, -1110, 400, 25, 0.9); //block on far left building
            spawn.bodyRect(1425, -1110, 115, 25, 0.9); //block on far left building
            spawn.bodyRect(1540, -1110, 300, 25, 0.9); //block on far left building

            spawn.randomMobPositions = [
                [-100, -1300],
                [1850, -600, true],
                [3200, -100, true],
                [4450, -100, true],
                [2700, -475, true],
                [2650, -975],
                [2650, -1550],
                [4150, -200],
                [1700, -1300],
                [1850, -1950],
                [2610, -1880],
                [3350, -950],
                [1690, -2250],
                [2200, -600],
                [850, -1300],
                [-100, -1700]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()
            spawn.randomGroup(3700, -1500, 0.4);
            spawn.randomGroup(1700, -900, 0.4);
            spawn.randomLevelBoss(2800 + 200 * Math.random(), -2200 + 200 * Math.random());
            spawn.secondaryBossChance(4000, -1825)
            //spawn.randomHigherTierMob(1675, -728)
            powerUps.addResearchToLevel() //needs to run after mobs are spawned

            if (simulation.isHorizontalFlipped) { //flip the map horizontally
                level.flipHorizontal(); //only flips map,body,mob,powerUp,cons,consBB, exit
                boost1.boostBounds.min.x = -boost1.boostBounds.min.x - 100
                boost1.boostBounds.max.x = -boost1.boostBounds.max.x + 100
                // boost2.boostBounds.min.x = -boost2.boostBounds.min.x - 100
                // boost2.boostBounds.max.x = -boost2.boostBounds.max.x + 100

                level.setPosToSpawn(50, -60); //-x
                level.custom = () => {
                    boost1.query();
                    boost2.query();
                    ctx.fillStyle = "#d4f4f4"
                    ctx.fillRect(-1350 - 400, -2100, 400, 250)
                    ctx.fillStyle = "#d4d4d7"
                    ctx.fillRect(-3350 - 50, -1300, 50, 1325)
                    ctx.fillRect(-1300 - 750, -1800, 750, 1800)

                    level.exit.drawAndCheck();

                    level.enter.draw();
                };
                level.customTopLayer = () => {
                    ctx.fillStyle = "rgba(0,0,0,0.1)"
                    ctx.fillRect(-2500 - 450, -1100, 450, 250)
                    ctx.fillRect(-2400 - 600, -550, 600, 150)
                    ctx.fillRect(-2550 - 250, -1650, 250, 200)
                    ctx.fillStyle = "rgba(0,0,0,0.2)"
                    ctx.fillRect(-700 - 400, -110, 400, 110)
                    ctx.fillRect(-3800 - 400, -110, 400, 110)
                    ctx.fillStyle = "rgba(0,0,0,0.15)"
                    ctx.fillRect(250 - 450, -300, 450, 300)
                };
            }
        },
        superstructure() {
            level.announceText(0, 1025, true)
            level.announceMobTypes()
            level.setPosToSpawn(0, 930);
            level.exit.x = 600
            level.exit.y = -2070

            level.defaultZoom = 2400
            simulation.zoomTransition(level.defaultZoom)
            document.body.style.backgroundColor = "#d0d5d5"
            color.map = "#41424b"

            const boosts = []
            const blocks = []

            level.custom = () => {
                ctx.fillStyle = "#c1c7c7ff" //building backgrounds
                ctx.fillRect(-2500, -4900, 775, 6325);
                ctx.fillRect(-1000, -4900, 2000, 6375);
                ctx.fillRect(-1380, -1700, 50, 2775);
                ctx.fillRect(1400, -4900, 1475, 4200);
                //exit
                ctx.fillStyle = "#cff"
                ctx.fillRect(275, -2400, 725, 375);
                level.exit.drawAndCheck();
                level.enter.draw();

                for (let i = 0; i < boosts.length; i++) boosts[i].query();

                ctx.beginPath();
                for (let i = 0, len = blocks.length; i < len; i++) {
                    let vertices = blocks[i].vertices;
                    ctx.moveTo(vertices[0].x, vertices[0].y);
                    for (let j = 1; j < vertices.length; j += 1) {
                        ctx.lineTo(vertices[j].x, vertices[j].y);
                    }
                    ctx.lineTo(vertices[0].x, vertices[0].y);
                }
                ctx.strokeStyle = "#000"
                ctx.lineWidth = 10
                ctx.stroke();


                //combination of a horizontal force on the block and changing the length of constraints keeps the block form rotating as it swings
                //these parameters need fine tuning, mostly amplitude
                const rate = 0.015
                blocks[0].force.x = 0.002 * Math.sin(simulation.cycle * rate + 0.2) * blocks[0].mass
                constraint1.length = 1300 + 450 * Math.sin(simulation.cycle * rate)
                constraint2.length = 1300 + 450 * Math.sin(simulation.cycle * rate + Math.PI)


                //scale friciton with velocity
                //normal max speed is 15ish
                // const drag = (blocks[0].velocity.x > 15) ? 15 * blocks[0].velocity.x : 1
                // console.log(blocks[0].velocity.x)
                //the setVelocity is acting strang, making the blocks[0] fall?  no clue why
                //why does laser push move the block[0] down when pushing up?
                // Matter.Body.setVelocity(blocks[0], {
                //     x: blocks[0].velocity.x,
                //     y: blocks[0].velocity.y
                // });


                //draw
                ctx.beginPath();
                ctx.moveTo(constraint1.pointA.x, constraint1.pointA.y);
                ctx.lineTo(constraint1.bodyB.position.x + constraint1.pointB.x, constraint1.bodyB.position.y + constraint1.pointB.y);
                ctx.moveTo(constraint2.pointA.x, constraint2.pointA.y);
                ctx.lineTo(constraint2.bodyB.position.x + constraint2.pointB.x, constraint2.bodyB.position.y + constraint2.pointB.y);
                ctx.lineWidth = 1
                ctx.strokeStyle = "rgba(0,0,0,0.2)";
                ctx.stroke();
            };
            level.customTopLayer = () => {
                //shadows
                ctx.fillStyle = "rgba(0,20,40,0.1)"
                ctx.fillRect(-1000, 700, 1700, 325);
                ctx.fillRect(-2125, 875, 400, 125);
                ctx.fillRect(-115, 250, 630, 150);
                ctx.fillRect(2425, -1575, 450, 375);
                ctx.fillRect(1900, -1200, 975, 475);
                ctx.fillRect(-2500, -550, 775, 1575);
                ctx.fillRect(-2500, -2225, 450, 875);
                ctx.fillRect(-2050, -1900, 325, 575);
                ctx.fillStyle = "rgba(0,0,0,0.06)"
                ctx.fillRect(-625, -2050, 825, 350);
            };
            spawn.mapRect(-2500, 1000, 3500, 3375);//ground
            // spawn.mapRect(-2125, -175, 400, 1062);//left wall
            // spawn.mapVertex(-1925, 360, "225 -500  225 500  200 525  -200 525  -225 500  -225 -500  -200 -525  200 -525");
            spawn.bodyRectCorner(-1924.44, 358.78, 500, 1050, 50, [false, true, true, true]) //square top right, so running off the ledge starts flat. x,y is the center of mass, not the middle

            //left tower
            spawn.mapRect(-2125, 990, 400, 100); //tunnel
            boosts.push(level.boost(-2460, 990, 1250, 1.57 - 0.1)) //slight right angle
            // spawn.mapRect(-2500, -1375, 775, 875);//left wall
            spawn.mapVertex(-2397.5, -400, "0 0   300 0   50 300   0 300");
            spawn.mapRect(-2500, -225, 50, 650);
            spawn.bodyRect(-1850, -250, 125, 75, 0.7);

            //entrance
            spawn.mapRect(-1000, 990, 1700, 75);
            // spawn.mapRect(-1000, 400, 1700, 300);
            const h = 128
            // spawn.mapVertex(0, 550, `1025 -150  1025 150  1000 175  -1000 175  -1025 150  -1025 -150  -1000 -175  1000 -175`);
            spawn.mapVertex(-150, 550, `875 -${h}  875 ${h}  850 ${h + 25}  -850 ${h + 25}  -875 ${h}  -875 -${h}  -850 -${h + 25}  850 -${h + 25}`);


            spawn.mapRect(-225, 687, 450, 25);
            // spawn.mapRect(-225, 675, 450, 35);
            spawn.mapRect(-225, 980, 450, 125);
            spawn.mapRect(-175, 970, 350, 125);


            spawn.bodyRect(-995, 825, 15, 165); //door
            spawn.bodyRect(680, 825, 15, 165);//door
            spawn.mapRect(675, 650, 25, 175);
            spawn.mapRect(-1000, 675, 25, 150);
            boosts.push(level.boost(860, 965, 1500, 1.57 - 0.4)) //slight right angle
            boosts.push(level.boost(1357, 80, 1000, 1.57 + 1.08)) //angled left on side of right tower

            //above entrance
            spawn.bodyRect(-375, 275, 125, 125, 0.7);
            spawn.bodyRectCorner(200, 150, 700, 200, 35)

            //scafolding on left
            spawn.mapRect(-1485, 675, 250, 25);
            spawn.mapRect(-1485, 75, 250, 25);
            spawn.mapRect(-1485, -525, 250, 25);
            spawn.mapRect(-1485, -1125, 250, 25);
            spawn.mapRect(-1485, -1700, 250, 25);
            //floor 2
            boosts.push(level.boost(-800, 400, 1300))

            // spawn.mapRect(-525, -400, 1225, 275);
            //right tower
            spawn.mapRect(1400, -750, 1475, 5125);

            //floor 5
            //far right tower
            spawn.mapVertex(1750, -907, "350 -100  350 175  -350 175   -350 -100  -275 -175    275 -175");
            spawn.mapVertex(2725, -865, "150 -150  150 175  -150 175   -150 -150  -125 -175    125 -175");
            spawn.bodyRect(2775, -1175, 75, 125, 0.7);
            spawn.bodyRect(2100, -825, 175, 75, 0.7);
            spawn.bodyRect(2750, -1975, 125, 150, 0.7);


            spawn.mapVertex(2200, -1310, "325 -100  325 100  300 125  -300 125  -325 100  -325 -100  -300 -125  300 -125");
            spawn.mapVertex(2650, -1700, "250 -100  250 100  225 125  -225 125  -250 100  -250 -100  -225 -125  225 -125");

            spawn.mapRect(1400, -2050, 250, 25);
            spawn.mapRect(1900, -2050, 300, 25);
            spawn.bodyRect(925, -2075, 525, 25);
            spawn.bodyRect(1600, -2075, 375, 25);
            spawn.bodyRect(1450, -2075, 150, 25);
            spawn.bodyRect(1975, -2100, 125, 50);
            spawn.bodyRect(2100, -2125, 100, 75);

            //far left tower
            spawn.mapRect(-2500, -1439, 775, 925); //square top right, so running off the ledge starts flat
            spawn.bodyRect(-2175, -1425, 125, 75, 0.7);
            spawn.mapVertex(-2350, -1500, "150 -225  150 175  -150 175   -150 -225  -125 -250    125 -250");
            // spawn.mapVertex(-1850, -1925, "150 -100  150 100  125 125  -125 125  -150 100  -150 -100  -125 -125  125 -125");
            spawn.bodyRectCorner(-1900, -1925, 400, 200, 25) //centerX,centerY, w, h, c
            spawn.bodyRectCorner(-2275, -2300, 500, 200, 25) //centerX,centerY, w, h, c

            //exit
            spawn.mapVertex(600, -1875, "425 -150  425 150  400 175  -425 175             -425 -175             400 -175"); //right
            spawn.mapVertex(-800, -1875, "225 -175  225 175          -200 175  -225 150  -225 -150  -200 -175           ");//left
            spawn.mapRect(-350, -2050, 250, 25);
            spawn.mapRect(-600, -1725, 250, 25);
            spawn.mapRect(-100, -1725, 300, 25);
            spawn.bodyRect(-650, -2075, 450, 25);
            spawn.bodyRect(-200, -2075, 525, 25);
            spawn.bodyRectCorner(637.5, -2500, 795.3, 250, 35) //centerX,centerY, w, h, c
            spawn.mapRect(275, -2375, 25, 150);
            spawn.mapRect(975, -2375, 25, 150);




            // spawn.bodyVertex(0, -1500, "600 -100  600 100  550 150  -550 150  -600 100  -600 -100  -550 -150  550 -150");
            const shape = "300 -50  300 50  275 75  -275 75  -300 50  -300 -50  -275 -75  275 -75"

            //force on block to make gentle swinging motion
            spawn.bodyVertex(0, -500, shape, {
                density: 0.0002,
                friction: 1,
                frictionStatic: 1,
                frictionAir: 0.2,
                isNotHoldable: true,
            });
            blocks.push(body[body.length - 1])
            blocks[0].isNotHoldable = true
            //apply heavy damping for just a second on spawn to prevent crazy shakes

            simulation.ephemera.push({
                count: 25, //cycles before it self removes
                do() {
                    this.count--
                    if (this.count < 0) {
                        simulation.removeEphemera(this)
                        blocks[0].frictionAir = 0.02
                    }
                },
            })
            const constraint1 = cons[cons.length] = Constraint.create({
                pointA: { x: -980, y: -1700 },
                pointB: { x: -300, y: -50 }, //offset from bodyB
                bodyB: body[body.length - 1],
                stiffness: 0.001,
                // damping: 0, //I don't know why but this needs to be 0 or not included to properly transfer traction to the player
                // length: 1000,
            });
            Composite.add(engine.world, cons[cons.length - 1]);
            const constraint2 = cons[cons.length] = Constraint.create({
                pointA: { x: 980, y: -1700 },
                pointB: { x: 300, y: -50 }, //offset from bodyB
                bodyB: body[body.length - 1],
                stiffness: 0.001,
                // length: 1000,
            });
            Composite.add(engine.world, cons[cons.length - 1]);

            spawn.randomMobPositions = [
                [-2000, -250],
                [-1400, 625],
                [-875, 225],
                [50, -50],
                [1750, -1150],
                [2425, -1050],
                [2200, -1550],
                [1550, -2175],
                [300, -2700],
                [-750, -2150],
                [-2250, -2450],
                [-2300, -1800],
                [-1900, -225],
                [-1400, -1175],
                [2200, -1500],
                [1600, -2175],
                [-700, -2175],
                [-2425, -2550]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()

            spawn.randomLevelBoss(1675, -1675);
            if (Math.random() < 0.33) {
                spawn.secondaryBossChance(-1375, -2250);
            } else if (Math.random() < 0.5) {
                spawn.secondaryBossChance(2275, -2575);
            } else {
                spawn.secondaryBossChance(-225, -2525);
            }
            spawn.randomGroup(2775, -2275, 0.1);

            powerUps.spawnStartingPowerUps(2350, -825)
            powerUps.addResearchToLevel() //needs to run after mobs are spawned
            powerUps.chooseRandomPowerUp(125, -1750);
            powerUps.chooseRandomPowerUp(650, -2675);
            powerUps.chooseRandomPowerUp(800, -2675);
        },
        highrise() {
            if (simulation.isHorizontalFlipped) {
                level.announceText(175, -1085, true)
            } else {
                level.announceText(-175, -1085, true)
            }
            level.announceMobTypes()
            level.fallMode = "start";
            const elevator1 = level.elevator(-790, -190, 180, 25, -1150, 0.0025, { up: 0.01, down: 0.2 }, true) //x, y, width, height, maxHeight, force = 0.003, friction = { up: 0.01, down: 0.2 }) {
            elevator1.addConstraint();
            // const button1 = level.button(-500, -200)
            const toggle1 = level.toggle(-300, -200) //(x,y,isOn,isLockOn = true/false)

            const elevator2 = level.elevator(-3630, -970, 180, 25, -1740, 0.004) //x, y, width, height, maxHeight, force = 0.003, friction = { up: 0.01, down: 0.2 }) {
            elevator2.addConstraint();
            // const button2 = level.button(-3100, -1330)
            const toggle2 = level.toggle(-3100, -1330) //(x,y,isOn, isLockOn = true/false)


            level.custom = () => {
                // ctx.fillStyle = "#d0d0d2"
                // ctx.fillRect(-2475, -2450, 25, 750)
                // ctx.fillRect(-2975, -2750, 25, 600)
                // ctx.fillRect(-3375, -2875, 25, 725)
                ctx.fillStyle = "#cff" //exit
                ctx.fillRect(-4425, -3050, 425, 275)
                level.exit.drawAndCheck();

                level.enter.draw();
            };
            level.customTopLayer = () => {
                // button1.draw();
                toggle1.query();
                if (!toggle1.isOn) {
                    if (elevator1.isOn) {
                        elevator1.isOn = false
                        elevator1.frictionAir = 0.2
                        elevator1.addConstraint();
                    }
                } else if (!elevator1.isOn) {
                    elevator1.isOn = true
                    elevator1.isUp = false
                    elevator1.removeConstraint();
                    elevator1.frictionAir = 0.2 //elevator.isUp ? 0.01 : 0.2
                }
                if (elevator1.isOn) {
                    elevator1.move();
                    ctx.fillStyle = "#444"
                } else {
                    ctx.fillStyle = "#aaa"
                }
                ctx.fillRect(-700, -1140, 1, 975)

                toggle2.query();
                // button2.draw();
                if (!toggle2.isOn) {
                    if (elevator2.isOn) {
                        elevator2.isOn = false
                        elevator2.frictionAir = 0.2
                        elevator2.addConstraint();
                    }
                } else if (!elevator2.isOn) {
                    elevator2.isOn = true
                    elevator2.isUp = false
                    elevator2.removeConstraint();
                    elevator2.frictionAir = 0.2 //elevator.isUp ? 0.01 : 0.2
                }

                if (elevator2.isOn) {
                    elevator2.move();
                    ctx.fillStyle = "#444"
                } else {
                    ctx.fillStyle = "#aaa"
                }
                ctx.fillRect(-3540, -1720, 1, 770)

                ctx.fillStyle = simulation.draw.mapColor("rgba(64,64,64,0.97)") //hidden section
                ctx.fillRect(-4450, -750, 800, 200)
                ctx.fillStyle = "rgba(0,0,0,0.12)"
                ctx.fillRect(-2500, -1975, 150, 300);
                ctx.fillRect(-1830, -1150, 2030, 1150)
                ctx.fillRect(-3410, -2150, 495, 1550)
                ctx.fillRect(-2585, -1675, 420, 1125)
                ctx.fillRect(-1650, -1575, 775, 450)
            };

            level.setPosToSpawn(-300, -700); //normal spawn
            spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20);
            level.exit.x = -4275;
            level.exit.y = -2795;

            level.defaultZoom = 1500
            simulation.zoomTransition(level.defaultZoom)

            powerUps.spawnStartingPowerUps(-3906, -2467);
            document.body.style.backgroundColor = "#dcdcde" //"#fafcff";

            spawn.debris(-2325, -1825, 2400); //16 debris per level
            spawn.debris(-2625, -600, 600, 5); //16 debris per level
            spawn.debris(-2000, -60, 1200, 5); //16 debris per level

            //3 platforms that lead to exit
            // spawn.mapRect(-3440, -2875, 155, 25);
            // spawn.mapRect(-3025, -2775, 125, 25);
            // spawn.mapRect(-2525, -2475, 125, 25);
            // spawn.bodyRect(-2600, -2500, 225, 20, 0.7);
            // spawn.bodyRect(-3350, -2900, 25, 25, 0.5);
            // spawn.bodyRect(-3400, -2950, 50, 75, 0.5);

            powerUps.spawn(-4300, -700, "heal");
            powerUps.spawn(-4200, -700, "ammo");
            powerUps.spawn(-4000, -700, "ammo");
            spawn.mapRect(-4450, -1000, 100, 500);
            spawn.bodyRect(-3300, -750, 150, 150);

            //building 1
            spawn.bodyRect(-1000, -675, 25, 25);
            spawn.mapRect(-2225, 0, 2475, 150);
            spawn.mapRect(175, -1000, 75, 1100);
            spawn.mapRect(-600, -1075, 50, 475);
            spawn.mapRect(-600, -650, 625, 50);
            spawn.mapRect(-1300, -650, 500, 50);
            spawn.bodyRect(-75, -300, 50, 50);

            spawn.mapRect(-600, -200, 500, 250); //ledge for boarding elevator
            spawn.bodyRect(-500, -300, 100, 100, 0.6); //a nice block near the elevator

            spawn.bodyRect(-425, -1375, 400, 225);
            // spawn.mapRect(-925, -1575, 50, 475);
            spawn.mapRect(-925, -1575, 50, 325);

            spawn.bodyRect(-1475, -1275, 250, 125);

            // spawn.mapRect(-1650, -1575, 600, 50);
            // spawn.mapRect(-1875, -1575, 850, 50);
            spawn.mapRect(-1675, -1575, 650, 50);
            spawn.mapRect(-600, -1150, 850, 175);
            spawn.mapRect(-1850, -1150, 1050, 175);
            spawn.bodyRect(-1907, -1600, 550, 25);
            if (simulation.difficulty < 4) {
                spawn.bodyRect(-1600, -125, 125, 125);
                spawn.bodyRect(-1560, -200, 75, 75);
            } else {
                spawn.bodyRect(-1200, -125, 125, 125);
                spawn.bodyRect(-1160, -200, 75, 75);
            }
            //building 2
            spawn.mapRect(-4450, -600, 2300, 750);
            spawn.mapRect(-2225, -450, 175, 550);
            // spawn.mapRect(-2600, -975, 450, 50);
            spawn.mapRect(-3425, -1325, 525, 75);
            spawn.mapRect(-3425, -2200, 525, 50);
            spawn.mapRect(-2600, -1700, 450, 50);
            // spawn.mapRect(-2600, -2450, 450, 50);
            spawn.bodyRect(-2275, -2700, 50, 60);

            // spawn.bodyRect(-2560, -1925, 250, 225);
            // spawn.mapRect(-2525, -2025, 125, 25);
            // spawn.mapRect(-2525, -1900, 125, 225);
            // spawn.mapRect(-2600, -1975, 250, 25);
            spawn.mapRect(-2515, -2000, 180, 50);

            spawn.bodyRect(-3410, -1425, 50, 50);
            spawn.bodyRect(-3390, -1525, 40, 60);
            // spawn.bodyRect(-3245, -1425, 100, 100);
            //building 3
            spawn.mapRect(-4450, -1750, 800, 1050);
            // spawn.mapRect(-3850, -2000, 125, 400);
            spawn.mapRect(-4000, -2390, 200, 800);
            // spawn.mapRect(-4450, -2650, 475, 1000);
            spawn.mapRect(-4450, -2775, 475, 1125);
            spawn.bodyRect(-3715, -2050, 50, 50);
            // spawn.bodyRect(-3570, -1800, 50, 50);
            spawn.bodyRect(-2970, -2250, 50, 50);
            spawn.bodyRect(-3080, -2250, 40, 40);
            spawn.bodyRect(-3420, -650, 50, 50);

            //exit
            spawn.mapRect(-4450, -3075, 25, 300);
            spawn.mapRect(-4450, -3075, 450, 25);
            spawn.mapRect(-4025, -3075, 25, 100);
            spawn.bodyRect(-3900, -2400, 50, 50);

            //mobs
            spawn.randomMobPositions = [
                [-2500, -2700],
                [-3200, -750],
                [-1875, -775],
                [-950, -1675],
                [-1525, -1750],
                [-1375, -1400],
                [-1625, -1275],
                [-1900, -1250],
                [-2250, -1850],
                [-2475, -2200],
                [-3000, -1475],
                [-3850, -2500],
                [-3650, -2125],
                [-4010, -3200],
                [-3500, -1825],
                [-975, -100],
                [-1050, -725],
                [-1525, -100],
                [-525, -1700],
                [-125, -1500],
                [-325, -1900],
                [-750, -100],
                [-2525, -750],
                [-3075, -2400]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()
            spawn.randomGroup(-3250, -2700, 0.2);
            spawn.randomGroup(-2450, -1100, 0);
            spawn.randomLevelBoss(-2400, -2650);
            spawn.secondaryBossChance(-1825, -1975)
            //spawn.randomHigherTierMob(-2938, -830)
            powerUps.addResearchToLevel() //needs to run after mobs are spawned

            if (simulation.isHorizontalFlipped) { //flip the map horizontally
                level.flipHorizontal(); //only flips map,body,mob,powerUp,cons,consBB, exit
                // boost1.boostBounds.min.x = -boost1.boostBounds.min.x - 100
                // boost1.boostBounds.max.x = -boost1.boostBounds.max.x + 100
                level.setPosToSpawn(300, -700); //-x
                elevator1.holdX = -elevator1.holdX // flip the elevator horizontally
                elevator1.removeConstraint();
                elevator1.addConstraint();
                elevator2.holdX = -elevator2.holdX // flip the elevator horizontally
                elevator2.removeConstraint();
                elevator2.addConstraint();

                level.custom = () => {
                    ctx.fillStyle = "#cff" //exit
                    ctx.fillRect(4425 - 425, -3050, 425, 275)
                    level.exit.drawAndCheck();

                    level.enter.draw();
                };
                level.customTopLayer = () => {
                    toggle1.query();
                    if (!toggle1.isOn) {
                        if (elevator1.isOn) {
                            elevator1.isOn = false
                            elevator1.frictionAir = 0.2
                            elevator1.addConstraint();
                        }
                    } else if (!elevator1.isOn) {
                        elevator1.isOn = true
                        elevator1.isUp = false
                        elevator1.removeConstraint();
                        elevator1.frictionAir = 0.2 //elevator.isUp ? 0.01 : 0.2
                    }
                    if (elevator1.isOn) {
                        elevator1.move();
                        ctx.fillStyle = "#444"
                        ctx.fillRect(700 - 1, -1140, 1, 975)
                    } else {
                        ctx.fillStyle = "#aaa"
                        ctx.fillRect(700 - 1, -1140, 1, 975)
                    }

                    toggle2.query();
                    if (!toggle2.isOn) {
                        if (elevator2.isOn) {
                            elevator2.isOn = false
                            elevator2.frictionAir = 0.2
                            elevator2.addConstraint();
                        }
                    } else if (!elevator2.isOn) {
                        elevator2.isOn = true
                        elevator2.isUp = false
                        elevator2.removeConstraint();
                        elevator2.frictionAir = 0.2 //elevator.isUp ? 0.01 : 0.2
                    }

                    if (elevator2.isOn) {
                        elevator2.move();
                        ctx.fillStyle = "#444"
                        ctx.fillRect(3540 - 1, -1720, 1, 740)
                    } else {
                        ctx.fillStyle = "#aaa"
                        ctx.fillRect(3540 - 1, -1720, 1, 740)
                    }

                    ctx.fillStyle = simulation.draw.mapColor("rgba(64,64,64,0.97)") //hidden section
                    ctx.fillRect(4450 - 800, -750, 800, 200)
                    ctx.fillStyle = "rgba(0,0,0,0.12)"
                    ctx.fillRect(2500 - 150, -1975, 150, 300);
                    ctx.fillRect(1830 - 2030, -1150, 2030, 1150)
                    ctx.fillRect(3410 - 495, -2150, 495, 1550)
                    ctx.fillRect(2585 - 420, -1675, 420, 1125)
                    ctx.fillRect(1650 - 750, -1575, 750, 450)
                };
            }
        },
        warehouse() {
            level.exit.bottomOffset = 10;
            if (simulation.isHorizontalFlipped) {
                level.announceText(-25, 20, true)
            } else {
                level.announceText(25, 20, true)
            }
            level.announceMobTypes()
            level.fallMode = "start";
            level.custom = () => {
                ctx.fillStyle = "#444" //light fixtures
                ctx.fillRect(-920, -505, 40, 10)
                ctx.fillRect(-920, 95, 40, 10)
                ctx.fillRect(180, 95, 40, 10)
                ctx.fillRect(-20, 695, 40, 10)
                ctx.fillRect(-2320, 945, 40, 10)

                ctx.fillStyle = "#cff" //exit
                ctx.fillRect(300, -250, 350, 250)
                level.exit.drawAndCheck();

                level.enter.draw();
            };

            const lightingPath = new Path2D() //pre-draw the complex lighting path to save processing
            lightingPath.moveTo(-1800, -500)
            lightingPath.lineTo(-910, -500) //3rd floor light
            lightingPath.lineTo(-1300, 0)
            lightingPath.lineTo(-500, 0)
            lightingPath.lineTo(-890, -500)
            lightingPath.lineTo(-175, -500)
            lightingPath.lineTo(-175, -250)
            lightingPath.lineTo(175, -250)
            lightingPath.lineTo(175, 0)
            lightingPath.lineTo(-910, 100) //2nd floor light left
            lightingPath.lineTo(-1300, 600)
            lightingPath.lineTo(-500, 600)
            lightingPath.lineTo(-890, 100)
            lightingPath.lineTo(190, 100) //2nd floor light right
            lightingPath.lineTo(-200, 600)
            lightingPath.lineTo(600, 600)
            lightingPath.lineTo(210, 100)
            lightingPath.lineTo(1100, 100)
            lightingPath.lineTo(1100, 1400)
            lightingPath.lineTo(600, 1400) //1st floor light right
            lightingPath.lineTo(10, 700)
            lightingPath.lineTo(-10, 700)
            lightingPath.lineTo(-600, 1400)
            lightingPath.lineTo(-1950, 1400) //1st floor light left
            lightingPath.lineTo(-2290, 950)
            lightingPath.lineTo(-2310, 950)
            lightingPath.lineTo(-2650, 1400)
            lightingPath.lineTo(-3025, 1400)
            lightingPath.lineTo(-3025, 150)
            lightingPath.lineTo(-2590, 150)
            lightingPath.lineTo(-2600, -150)
            lightingPath.lineTo(-1800, -150)
            lightingPath.lineTo(-1800, -500) //top left end/start of path

            level.customTopLayer = () => {
                ctx.fillStyle = "rgba(0,0,0,0.15)"; //shadows and lights
                ctx.fill(lightingPath);
            };

            level.setPosToSpawn(25, -55); //normal spawn
            level.exit.x = 425;
            level.exit.y = -20;

            level.defaultZoom = 1300
            simulation.zoomTransition(level.defaultZoom)

            spawn.debris(-2250, 1330, 3000, 6); //16 debris per level
            spawn.debris(-3000, -800, 3280, 6); //16 debris per level
            spawn.debris(-1400, 410, 2300, 5); //16 debris per level
            // powerUps.spawnStartingPowerUps(25, 500);
            powerUps.spawnStartingPowerUps(-2000, 350);
            document.body.style.backgroundColor = "#dcdcde" //"#f2f5f3";

            spawn.mapRect(-1500, 0, 2750, 100);
            spawn.mapRect(175, -270, 125, 300);
            spawn.mapRect(-1900, -600, 1775, 100);
            spawn.mapRect(-1900, -550, 100, 1250);
            //house
            spawn.mapRect(-225, -550, 100, 400);
            spawn.mapRect(-225, -10, 400, 50);
            spawn.mapRect(-25, -20, 100, 50);

            //exit house
            spawn.mapRect(300, -10, 350, 50);
            spawn.mapRect(-150, -350, 800, 100);
            spawn.mapRect(600, -275, 50, 75);
            // spawn.mapRect(-1900, 600, 2700, 100);
            spawn.mapRect(1100, 0, 150, 1500);
            spawn.mapRect(-3150, 1400, 4400, 100);
            spawn.mapRect(-2375, 875, 1775, 75);
            spawn.mapRect(-1450, 865, 75, 435);
            spawn.mapRect(-1450, 662, 75, 100);
            spawn.bodyRect(-1418, 773, 11, 102, 1, spawn.propsFriction); //blocking path
            spawn.mapRect(-3150, 50, 125, 1450);
            spawn.mapRect(-2350, 600, 3150, 100);
            spawn.mapRect(-2125, 400, 250, 275);
            // spawn.mapRect(-1950, -400, 100, 25);
            spawn.mapRect(-3150, 50, 775, 100);
            spawn.mapRect(-2600, -250, 775, 100);

            let isElevators = false
            const warehouseCons = []
            let elevator1, elevator2, elevator3
            if (Math.random() < 0.5) {
                isElevators = true
                elevator1 = level.elevator(-1780, 500, 260, 40, 7, 0.0003) //    x, y, width, height, maxHeight, force = 0.003, friction = { up: 0.01, down: 0.2 }) {
                elevator2 = level.elevator(820, 1300, 260, 40, 607, 0.0003)
                elevator3 = level.elevator(-2850, 1250, 160, 40, 600, 0.007)
                if (simulation.isHorizontalFlipped) {
                    spawn.mapVertex(-2900, 225, "0 0  0 -500  -500 -500")
                } else {
                    spawn.mapVertex(-2900, 225, "0 0  0 -500  500 -500")
                }
                spawn.mapRect(-3050, 1175, 175, 300);
                spawn.bodyRect(-2375, 1300, 100, 100);
                spawn.bodyRect(-2325, 1250, 50, 50);
                spawn.bodyRect(-2275, 1350, 125, 50);


                level.custom = () => {
                    elevator1.move();
                    elevator1.drawTrack();
                    elevator2.move();
                    elevator2.drawTrack();
                    elevator3.move();
                    elevator3.drawTrack();

                    ctx.fillStyle = "#444" //light fixtures
                    ctx.fillRect(-920, -505, 40, 10)
                    ctx.fillRect(-920, 95, 40, 10)
                    ctx.fillRect(180, 95, 40, 10)
                    ctx.fillRect(-20, 695, 40, 10)
                    ctx.fillRect(-2320, 945, 40, 10)

                    ctx.fillStyle = "#cff" //exit
                    ctx.fillRect(300, -250, 350, 250)
                    level.exit.drawAndCheck();

                    level.enter.draw();
                };
            } else {
                spawn.mapRect(-2950, 1250, 175, 250);
                spawn.mapRect(-3050, 1100, 150, 400);

                spawn.bodyRect(-1450, -125, 125, 125, 1, spawn.propsSlide); //weight
                spawn.bodyRect(-1800, 0, 300, 100, 1, spawn.propsHoist); //hoist
                warehouseCons[0] = cons[cons.length] = Constraint.create({
                    pointA: {
                        x: -1650,
                        y: -500
                    },
                    bodyB: body[body.length - 1],
                    stiffness: 0.0003,
                    length: 1
                });
                Composite.add(engine.world, cons[cons.length - 1]);

                spawn.bodyRect(600, 525, 125, 125, 1, spawn.propsSlide); //weight
                spawn.bodyRect(800, 600, 300, 100, 1, spawn.propsHoist); //hoist
                warehouseCons[1] = cons[cons.length] = Constraint.create({
                    pointA: {
                        x: 950,
                        y: 100
                    },
                    bodyB: body[body.length - 1],
                    stiffness: 0.0003,
                    length: 1
                });
                Composite.add(engine.world, cons[cons.length - 1]);

                spawn.bodyRect(-2700, 1150, 100, 160, 1); //weight
                spawn.bodyRect(-2550, 1200, 150, 150, 1); //weight
                spawn.bodyRect(-2763, 1300, 350, 100, 1, spawn.propsHoist); //hoist
                warehouseCons[2] = cons[cons.length] = Constraint.create({
                    pointA: {
                        x: -2575,
                        y: 150
                    },
                    bodyB: body[body.length - 1],
                    stiffness: 0.0008,
                    length: 566
                });
                Composite.add(engine.world, cons[cons.length - 1]);
                level.custom = () => {
                    //draw all 3 constraints
                    ctx.beginPath();
                    for (let i = 0, len = warehouseCons.length; i < len; ++i) {
                        ctx.moveTo(warehouseCons[i].pointA.x, warehouseCons[i].pointA.y);
                        ctx.lineTo(warehouseCons[i].bodyB.position.x + warehouseCons[i].pointB.x, warehouseCons[i].bodyB.position.y + warehouseCons[i].pointB.y);
                    }
                    ctx.lineWidth = 2;
                    ctx.strokeStyle = "rgba(0,0,0,0.15)";
                    ctx.stroke();

                    ctx.fillStyle = "#444" //light fixtures
                    ctx.fillRect(-920, -505, 40, 10)
                    ctx.fillRect(-920, 95, 40, 10)
                    ctx.fillRect(180, 95, 40, 10)
                    ctx.fillRect(-20, 695, 40, 10)
                    ctx.fillRect(-2320, 945, 40, 10)

                    ctx.fillStyle = "#cff" //exit
                    ctx.fillRect(300, -250, 350, 250)
                    level.exit.drawAndCheck();

                    level.enter.draw();
                };
            }
            //blocks
            spawn.bodyRect(-212, -150, 30, 35, 1);
            spawn.bodyRect(-212, -115, 30, 35, 1);
            spawn.bodyRect(-212, -80, 30, 35, 1);
            spawn.bodyRect(-212, -45, 30, 35, 1);

            spawn.bodyRect(-750, 400, 150, 150, 0.5);
            spawn.bodyRect(-400, 1175, 100, 250, 1); //block to get to top path on bottom level

            spawn.bodyRect(-2525, -50, 145, 100, 0.5);
            spawn.bodyRect(-2325, -300, 150, 100, 0.5);
            spawn.bodyRect(-1275, -750, 200, 150, 0.5); //roof block
            spawn.bodyRect(-525, -700, 125, 100, 0.5); //roof block

            //mobs
            spawn.randomMobPositions = [
                [-1125, 550, true],
                [-2950, -50, true],
                [-2025, 175],
                [-2325, 450],
                [-2925, 675],
                [-2700, 300],
                [-2500, 300],
                [-2075, -425],
                [-1550, -725],
                [375, 1100],
                [-1575, 1100],
                [825, 300, true],
                [-800, -1750],
                [400, -750],
                [650, 1300],
                [-2450, 1050],
                [500, 400],
                [-75, -1700],
                [900, -800],
                [-2325, 800, true],
                [-900, 825, true],
                [-1175, -150],
                [-2025, 1250],
                [-1625, 450]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()
            spawn.randomGroup(-75, 1050, 0);
            spawn.randomGroup(-900, 1000, 0.2);
            spawn.randomGroup(-1300, -1100, 0);
            spawn.randomLevelBoss(-800, -1300)
            spawn.secondaryBossChance(300, -800)
            //spawn.randomHigherTierMob(- 98, 1044)
            powerUps.addResearchToLevel() //needs to run after mobs are spawned

            if (simulation.isHorizontalFlipped) { //flip the map horizontally
                level.flipHorizontal(); //only flips map,body,mob,powerUp,cons,consBB, exit

                // boost1.boostBounds.min.x = -boost1.boostBounds.min.x - 100
                // boost1.boostBounds.max.x = -boost1.boostBounds.max.x + 100
                level.setPosToSpawn(-25, -55); //-x

                if (isElevators) {
                    elevator1.holdX = -elevator1.holdX // flip the elevator horizontally
                    elevator2.holdX = -elevator2.holdX // flip the elevator horizontally
                    elevator3.holdX = -elevator3.holdX // flip the elevator horizontally
                    level.custom = () => {
                        elevator1.move();
                        elevator1.drawTrack();
                        elevator2.move();
                        elevator2.drawTrack();
                        elevator3.move();
                        elevator3.drawTrack();

                        ctx.fillStyle = "#444" //light fixtures
                        ctx.fillRect(920 - 40, -505, 40, 10)
                        ctx.fillRect(920 - 40, 95, 40, 10)
                        ctx.fillRect(-180 - 40, 95, 40, 10)
                        ctx.fillRect(20 - 40, 695, 40, 10)
                        ctx.fillRect(2320 - 40, 945, 40, 10)

                        ctx.fillStyle = "#cff" //exit
                        ctx.fillRect(-300 - 350, -250, 350, 250)
                        level.exit.drawAndCheck();

                        level.enter.draw();
                    };
                } else {
                    level.custom = () => {

                        //draw all 3 constraints
                        ctx.beginPath();
                        for (let i = 0, len = warehouseCons.length; i < len; ++i) {
                            ctx.moveTo(warehouseCons[i].pointA.x, warehouseCons[i].pointA.y);
                            ctx.lineTo(warehouseCons[i].bodyB.position.x + warehouseCons[i].pointB.x, warehouseCons[i].bodyB.position.y + warehouseCons[i].pointB.y);
                        }
                        ctx.lineWidth = 2;
                        ctx.strokeStyle = "rgba(0,0,0,0.15)";
                        ctx.stroke();

                        ctx.fillStyle = "#444" //light fixtures
                        ctx.fillRect(920 - 40, -505, 40, 10)
                        ctx.fillRect(920 - 40, 95, 40, 10)
                        ctx.fillRect(-180 - 40, 95, 40, 10)
                        ctx.fillRect(20 - 40, 695, 40, 10)
                        ctx.fillRect(2320 - 40, 945, 40, 10)

                        ctx.fillStyle = "#cff" //exit
                        ctx.fillRect(-300 - 350, -250, 350, 250)
                        level.exit.drawAndCheck();

                        level.enter.draw();
                    };
                }
                level.customTopLayer = () => {
                    ctx.fillStyle = "rgba(0,0,0,0.15)"; //shadows and lights
                    ctx.beginPath()
                    ctx.moveTo(1800, -500)
                    ctx.lineTo(910, -500) //3rd floor light
                    ctx.lineTo(1300, 0)
                    ctx.lineTo(500, 0)
                    ctx.lineTo(890, -500)
                    ctx.lineTo(175, -500)
                    ctx.lineTo(175, -250)
                    ctx.lineTo(-175, -250)
                    ctx.lineTo(-175, 0)
                    ctx.lineTo(910, 100) //2nd floor light left
                    ctx.lineTo(1300, 600)
                    ctx.lineTo(500, 600)
                    ctx.lineTo(890, 100)
                    ctx.lineTo(-190, 100) //2nd floor light right
                    ctx.lineTo(200, 600)
                    ctx.lineTo(-600, 600)
                    ctx.lineTo(-210, 100)
                    ctx.lineTo(-1100, 100)
                    ctx.lineTo(-1100, 1400)
                    ctx.lineTo(-600, 1400) //1st floor light right
                    ctx.lineTo(-10, 700)
                    ctx.lineTo(10, 700)
                    ctx.lineTo(600, 1400)
                    ctx.lineTo(1950, 1400) //1st floor light left
                    ctx.lineTo(2290, 950)
                    ctx.lineTo(2310, 950)
                    ctx.lineTo(2650, 1400)
                    ctx.lineTo(3025, 1400)
                    ctx.lineTo(3025, 150)
                    ctx.lineTo(2590, 150)
                    ctx.lineTo(2600, -150)
                    ctx.lineTo(1800, -150)
                    ctx.lineTo(1800, -500) //top left end/start of path
                    ctx.fill()
                };
            }
        },
        office() {
            level.announceMobTypes()
            let button, door
            let isReverse = false
            if (Math.random() < 0.8) { //normal direction start in top left
                if (simulation.isHorizontalFlipped) {
                    level.announceText(-1200, -1483, true)
                } else {
                    level.announceText(1200, -1483, true)
                }
                button = level.button(525, 0)
                door = level.door(1362, -400, 25, 400, 355, 1.5) //door(x, y, width, height, distance, speed = 1) {
                level.setPosToSpawn(1200, -1550); //normal spawn
                level.exit.x = 3088;
                level.exit.y = -620;
            } else { //reverse direction, start in bottom right
                if (simulation.isHorizontalFlipped) {
                    level.announceText(-3135, 30, true)
                } else {
                    level.announceText(3135, 30, true)
                }
                isReverse = true
                button = level.button(3800, 0)
                door = level.door(3012, -400, 25, 400, 355, 1.5)
                level.setPosToSpawn(3137, -650); //normal spawn
                level.exit.x = 1375;
                level.exit.y = -1520;
            }
            level.custom = () => {
                button.query();
                button.draw();
                if (button.isUp) {
                    door.isClosing = true
                } else {
                    door.isClosing = false
                }
                door.openClose();
                ctx.fillStyle = "#ccc"
                ctx.fillRect(2495, -500, 10, 525)
                ctx.fillStyle = "#dff"
                if (isReverse) {
                    ctx.fillRect(725, -1950, 825, 450)
                } else {
                    ctx.fillRect(3050, -950, 625, 500)
                }
                level.exit.drawAndCheck();

                level.enter.draw();
            };
            level.customTopLayer = () => {
                ctx.fillStyle = "rgba(0,0,0,0.1)"
                ctx.fillRect(3650, -1300, 1300, 1300)
                ctx.fillRect(3000, -1000, 650, 1000)
                ctx.fillRect(750, -1950, 800, 450)
                ctx.fillRect(750, -1450, 650, 1450)
                ctx.fillRect(-550, -1700, 1300, 1700)
                // ctx.fillRect(0, 0, 0, 0)
                door.draw();
            };
            level.defaultZoom = 1400
            simulation.zoomTransition(level.defaultZoom)
            spawn.mapRect(level.enter.x, level.enter.y + 20, 100, 20);
            document.body.style.backgroundColor = "#e0e5e0";

            spawn.debris(-300, -200, 1000, 6); //ground debris //16 debris per level
            spawn.debris(3500, -200, 800, 5); //ground debris //16 debris per level
            spawn.debris(-300, -650, 1200, 5); //1st floor debris //16 debris per level
            powerUps.spawnStartingPowerUps(-525, -700);

            spawn.mapRect(-600, 0, 2000, 325); //ground
            spawn.mapRect(1400, 25, 1600, 300); //ground
            spawn.mapRect(3000, 0, 2000, 325); //ground
            spawn.mapRect(-600, -1700, 50, 2000 - 100); //left wall
            spawn.bodyRect(-295, -1540, 40, 40); //center block under wall
            spawn.bodyRect(-298, -1580, 40, 40); //center block under wall
            spawn.bodyRect(1500, -1540, 30, 30); //left of entrance
            spawn.mapRect(1550, -2000, 50, 550); //right wall
            // spawn.mapRect(1350, -2000 + 505, 50, 1295);
            spawn.mapRect(1350, -1500, 50, 1125); //right wall
            spawn.mapRect(-600, -2000 + 250, 2000 - 700, 50); //roof left
            spawn.mapRect(-600 + 1300, -2000, 50, 300); //right roof wall

            // //center wall
            spawn.mapRect(700, -2025, 900, 75);

            map[map.length] = Bodies.polygon(725, -1700, 0, 15); //circle above door
            spawn.bodyRect(720, -1675, 15, 170, 1, spawn.propsDoor); // door
            body[body.length - 1].isNotHoldable = true;
            //makes door swing
            consBB[consBB.length] = Constraint.create({
                bodyA: body[body.length - 1],
                pointA: { x: 0, y: -90 },
                bodyB: map[map.length - 1],
                stiffness: 1
            });
            Composite.add(engine.world, consBB[consBB.length - 1]);

            spawn.mapRect(-600 + 300, -2000 * 0.75, 1900, 75); //3rd floor
            spawn.mapRect(-600 + 2000 * 0.7, -2000 * 0.74, 50, 375); //center wall
            spawn.bodyRect(-600 + 2000 * 0.7, -2000 * 0.5 - 106, 50, 106); //center block under wall
            spawn.mapRect(-600, -1000, 1100, 50); //2nd floor
            spawn.mapRect(600, -1000, 500, 50); //2nd floor
            spawn.spawnStairs(-600, -1000, 4, 250, 350); //stairs 2nd
            spawn.mapRect(375, -600, 350, 150); //center table
            spawn.mapRect(-300, -2000 * 0.25, 1690, 50); //1st floor
            spawn.spawnStairs(-610 + 2000 - 50, -500, 4, 250, 350, true); //stairs
            spawn.spawnStairs(-600, 0, 4, 250, 350); //stairs ground
            spawn.bodyRect(700, -200, 100, 100); //center block under wall
            spawn.bodyRect(700, -300, 100, 100); //center block under wall
            spawn.bodyRect(700, -400, 100, 100); //center block under wall
            spawn.mapRect(1390, 17, 30, 20); //step left
            spawn.mapRect(1390, 9, 20, 20); //step left
            spawn.mapRect(2980, 17, 30, 20); //step right
            spawn.mapRect(2990, 9, 30, 20); //step right
            spawn.bodyRect(4250, -700, 50, 100);
            spawn.mapRect(3000, -1000, 50, 625); //left wall
            spawn.mapRect(3000 + 2000 - 50, -1300, 50, 1100); //right wall
            spawn.mapRect(4150, -600, 350, 150); //table
            spawn.mapRect(3650, -1300, 50, 700); //exit wall
            spawn.mapRect(3650, -1325, 1350, 75); //exit wall
            spawn.bodyRect(3665, -600, 20, 100); //door

            spawn.mapRect(3025, -600, 250, 125);
            spawn.mapRect(3175, -550, 175, 75);
            // spawn.mapVertex(3160, -525, "625 0   300 0   300 -140   500 -140"); //entrance/exit ramp

            spawn.mapRect(3000, -2000 * 0.5, 700, 50); //exit roof
            spawn.mapRect(3010, -2000 * 0.25, 1690, 50); //1st floor
            spawn.spawnStairs(3000 + 2000 - 50, 0, 4, 250, 350, true); //stairs ground
            spawn.randomMobPositions = [
                [4575, -560, true],
                [1315, -880, true],
                [800, -600, true],
                [4100, -225],
                [-250, -700],
                [4500, -225],
                [3250, -225],
                [-100, -225],
                [1150, -225],
                [2000, -225],
                [450, -225],
                [100, -1200],
                [950, -1150]
            ].map(([x, y, isSmall = false]) => ({ x, y, isSmall }));
            spawn.randomMobFromArray()
            spawn.randomGroup(1800, -800, -0.2);
            spawn.randomGroup(4150, -1000, 0.6);

            if (simulation.difficultyMode > 1 || level.levelsCleared > 1) {
                if (Math.random() < 0.5) {
                    spawn.tetherBoss(2850, -80, { x: 2500, y: -500 })
                } else {
                    spawn.randomLevelBoss(2200, -450)
                }
            } else {
                powerUps.spawnBossPowerUp(2800, -1400, false)
            }

            spawn.secondaryBossChance(1875, -675)
            //spawn.randomHigherTierMob(-139, -610)

            powerUps.addResearchToLevel() //needs to run after mobs are spawned

            if (simulation.isHorizontalFlipped) { //flip the map horizontally
                level.flipHorizontal(); //only flips map,body,mob,powerUp,cons,consBB, exit
                if (isReverse) { //normal direction start in top left
                    level.setPosToSpawn(-3137, -650); //normal spawn
                } else { //reverse direction, start in bottom right
                    level.setPosToSpawn(-1200, -1550); //normal spawn //-x
                }
                button.min.x = -button.min.x - 126 // flip the button horizontally
                button.max.x = -button.max.x + 126 // flip the button horizontally
                level.custom = () => {
                    button.query();
                    button.draw();
                    if (button.isUp) {
                        door.isClosing = true
                    } else {
                        door.isClosing = false
                    }
                    door.openClose();
                    ctx.fillStyle = "#ccc"
                    ctx.fillRect(-2495 - 10, -500, 10, 525)
                    ctx.fillStyle = "#dff"
                    if (isReverse) {
                        ctx.fillRect(-725 - 825, -1950, 825, 450)
                    } else {
                        ctx.fillRect(-3050 - 625, -950, 625, 500)
                    }
                    level.exit.drawAndCheck();

                    level.enter.draw();
                };
                level.customTopLayer = () => {
                    ctx.fillStyle = "rgba(0,0,0,0.1)"
                    ctx.fillRect(-3650 - 1300, -1300, 1300, 1300)
                    ctx.fillRect(-3000 - 650, -1000, 650, 1000)
                    ctx.fillRect(-750 - 800, -1950, 800, 450)
                    ctx.fillRect(-750 - 650, -1450, 650, 1450)
                    ctx.fillRect(550 - 1300, -1700, 1300, 1700)
                    // ctx.fillRect(0, 0, 0, 0)
                    door.draw();
                };
            }

        },
    },
};
level.defaultConstraints = level.constraint.slice(); //unshuffled canonical order; level.resetConstraints() restores this at each run start
