"use strict";
//main object for spawning things in a level
const spawn = {
    pickList: ["starter", "starter"],
    fullPickList: [
        "slasher", "slasher", "slasher2", "slasher3",
        "hopper", "hopper", "hopMother", "hopMother", "hopperBaby",
        "stabber", "stabber", "stabber",
        "springer", "springer", "springer",
        "stinger", "stinger", "stinger",
        "flutter", "flutter",
        "striker", "striker",
        "shooter", "shooter",
        "grenadier", "grenadier",
        "pulsar", "pulsar",
        "laser", "laser",
        "laserLayer", "laserLayer",
        "sneaker", "launcher", "launcherOne", "exploder", "sucker", "sniper", "spinner", "grower", "beamer", "spawner", "ghoster", "focuser", "slasher4", "hopsploder", "stingWinger", "sneakyStriker", "bigSucker", "quadLaser", "launchPusher", "slasher5", "mortar",
        "pitcher", "dodger", "slicer", "slicer", "freezer", "freezer", "pitcher3", "pitcher3", "pitcher4", "pitcher4", "pitcher4", "zoomer", "zoomer2", "zoomer3", "zoomer3", //newer mobs, higher tiers weighted more
    ],
    tier: [
        ["starter"], //T0
        ["slasher", "hopper", "flutter", "shooter", "grower", "grenadier", "laser", "beamer", "launcher", "exploder", "pitcher", "zoomer"], //T1
        ["slasher2", "hopperBaby", "stabber", "springer", "striker", "dodger", "spinner", "sucker", "pulsar", "focuser", "spawner", "zoomer2"], //T2
        ["slasher3", "hopMother", "stinger", "sniper", "sneaker", "slicer", "ghoster", "laserLayer", "launcherOne", "freezer", "pitcher3", "zoomer3"], //T3
        ["slasher4", "hopsploder", "stingWinger", "sneakyStriker", "bigSucker", "quadLaser", "launchPusher", "slasher5", "mortar", "pitcher4",],//T4
        ["spinner5", "focuser5", "pulsar5", "slicer5"], //T5 only spawns as the next TIER mob
    ],
    tier5Color: "rgba(255,40,120,1)", //fill for every T5 mob and healthBar5
    bossTier: [
        [],//T0
        ["snakeBoss", "dragonFlyBoss", "slashBoss", "revolutionBoss", "streamBoss", "launcherBoss", "grenadierBoss", "shooterBoss", "orbitalBoss", "spiderBoss", "shieldingBoss", "hydraBoss", "centipedeBoss", "roundwormBoss", "tubeWormBoss", "jellyBoss", "stentorBoss", "penroseBoss", "stingrayBoss", "mirrorBoss"],//T1
        ["powerUpBossBaby", "sneakBoss", "blockBoss", "laserTargetingBoss", "blinkBoss", "pulsarBoss", "spawnerBossCulture", "growBossCulture", "spiderBoss2", "tendrilBoss", "hydraBoss2", "roundwormBoss2", "caterpillarBoss", "mayflyBoss", "jellyBoss2", "floodFillBoss", "penroseBoss2", "zoomerBoss2", "mirrorBoss2", "hopperBoss", "AStarBoss"],//T2
        ["powerUpBoss", "laserLayerBoss", "historyBoss", "beetleBoss", "snakeSpitBoss", "mantisBoss", "laserBombingBoss", "cellBossCulture", "bomberBoss", "timeSkipBoss", "conductorBoss", "metronomeBoss", "spiderBoss3", "tendrilBoss3", "larvaBoss", "stentorBoss3", "stingrayBoss3", "AStarBoss3"],//T3
        ["stagBeetleBoss", "kingSnakeBoss", "iceBlockBoss", "fabricatorBoss", "pentaLaserBoss", "defendingBoss", "quasarBoss", "eclipseBoss", "spiderBoss4", "roundwormBoss4", "jellyBoss4", "penroseBoss4", "zoomerBoss4"] //T4
        //finalBoss is T5
    ],
    // tier-n bosses: suckerBoss, laserBoss, tetherBoss, bounceBoss, sprayBoss, mineBoss, hopMotherBoss, trainBoss, trainBoss2    //these need a particular level to work so they scale with level.levelsCleared
    levelBossList: ["suckerBoss", "laserBoss", "tetherBoss", "tetherBoss4", "hopMotherBoss", "myriapodsBoss", "sprayBoss", "bounceBoss", "mineBoss", "laserScanBoss", "timeBoss"], //bosses made for one level, never random, the level editor's boss list has them, trainBoss, trainBoss2, flockBossChaos, and finalBoss need their own level's map
    bossTierIndex: [0, 0, 0, 0, 0], //tracks which boss just spawned to avoid duplicates in random bosses
    fullPickIndex: 0, //tracks which mob spawns next after level 13 in endless runs
    randomBossIndex: 0, //tracks which boss spawns next after level 13 in endless runs
    randomBossList: [
        // "orbitalBoss", "historyBoss", "shooterBoss", "cellBossCulture", "bomberBoss", "spiderBoss", "launcherBoss", "laserTargetingBoss",
        // "powerUpBoss", "powerUpBossBaby", "streamBoss", "pulsarBoss", "spawnerBossCulture", "grenadierBoss", "growBossCulture", "blinkBoss",
        // "snakeSpitBoss", "laserBombingBoss", "blockBoss", "revolutionBoss", "slashBoss", "shieldingBoss",
        // "timeSkipBoss", "dragonFlyBoss", "beetleBoss", "sneakBoss", "mantisBoss", "laserLayerBoss",
        // "snakeBoss", "conductorBoss", 
        "snakeBoss", "dragonFlyBoss", "slashBoss", "revolutionBoss", "streamBoss", "launcherBoss", "grenadierBoss", "shooterBoss", "orbitalBoss", "spiderBoss", "shieldingBoss", "jellyBoss", "stentorBoss", "penroseBoss", "stingrayBoss", "mirrorBoss",
        "powerUpBossBaby", "sneakBoss", "blockBoss", "laserTargetingBoss", "blinkBoss", "pulsarBoss", "spawnerBossCulture", "growBossCulture", "jellyBoss2", "floodFillBoss", "penroseBoss2", "zoomerBoss2", "mirrorBoss2", "hopperBoss", "AStarBoss",
        "powerUpBoss", "laserLayerBoss", "historyBoss", "beetleBoss", "snakeSpitBoss", "mantisBoss", "laserBombingBoss", "cellBossCulture", "bomberBoss", "timeSkipBoss", "conductorBoss", "metronomeBoss", "stentorBoss3", "stingrayBoss3", "AStarBoss3",
        // "stagBeetleBoss", "kingSnakeBoss", "iceBlockBoss", "fabricatorBoss", "pentaLaserBoss", "defendingBoss", "quasarBoss", "spiderBoss4"
    ],
    mobDmgDoneByTier: [0.35, 0.7, 2.1, 3.8, 4.5, 6.5],
    dmgToPlayerByLevelsCleared() {
        return 0.5 * level.levelsCleared
    },
    mobDmgTakenByTier: [0.5, 1, 0.5, 0.06, 0.013, 0.003],
    mobDmgTakenByLevelsCleared() {
        return 0.5 * Math.pow(0.2, 0.25 * level.levelsCleared)
    },
    mobTypeSpawnOrder: [], //preset list of mob names calculated at the start of a run by the randomSeed
    mobTierSpawnOrder: [], //preset list of mob tiers calculated at the start of a run by the randomSeed
    mobTypeSpawnIndex: 0, //increases as the mob type cycles
    setMobTypeSpawnOrder(depth = level.levelsCleared) {
        //set seeded random lists of mobs and bosses from canonical unshuffled defaults
        if (!spawn.defaultLists) {
            spawn.defaultLists = {
                tier: spawn.tier.map(list => list.slice()),
                bossTier: spawn.bossTier.map(list => list.slice()),
                fullPickList: spawn.fullPickList ? spawn.fullPickList.slice() : null,
                randomBossList: spawn.randomBossList ? spawn.randomBossList.slice() : null,
            }
        }
        spawn.defaultLists.tier.forEach((list, i) => spawn.tier[i].splice(0, Infinity, ...list))
        spawn.defaultLists.bossTier.forEach((list, i) => spawn.bossTier[i].splice(0, Infinity, ...list))
        if (spawn.defaultLists.fullPickList && spawn.fullPickList) spawn.fullPickList.splice(0, Infinity, ...spawn.defaultLists.fullPickList)
        if (spawn.defaultLists.randomBossList && spawn.randomBossList) spawn.randomBossList.splice(0, Infinity, ...spawn.defaultLists.randomBossList)
        spawn.bossTierIndex = [0, 0, 0, 0, 0]
        spawn.fullPickIndex = 0
        spawn.randomBossIndex = 0
        spawn.mobTypeSpawnIndex = 0
        spawn.mobTypeSpawnOrder = []
        spawn.mobTierSpawnOrder = []
        spawn.pickList = ["starter", "starter",]
        const options = simulation.difficultyOptions;
        const useStreams = typeof seedRng !== "undefined"
        if (useStreams) {
            seedRng.resetStream("mobs")
            seedRng.resetStream("bosses")
        }
        const mobRandom = useStreams ? seedRng.stream("mobs") : undefined
        const bossRandom = useStreams ? seedRng.stream("bosses") : undefined
        for (let tier = 1; tier <= 4; tier++) {
            seededShuffle(spawn.tier[tier], mobRandom);
            seededShuffle(spawn.bossTier[tier], bossRandom);
        }
        if (useStreams) {
            if (spawn.fullPickList) seededShuffle(spawn.fullPickList, mobRandom);
            if (spawn.randomBossList) seededShuffle(spawn.randomBossList, bossRandom);
        }
        //the tier of the newest mob type on each of the first 14 levels, after that every tier can spawn
        const tierOrder = useStreams
            ? seedRng.mobTierOrder(options)
            : (!options.isMobTier23 ? [1, 1, 1, 1, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2]
                : options.isMobTier4 ? [1, 1, 1, 2, 2, 2, 3, 3, 3, 4, 4, 4, 4, 4]
                    : [0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4]);
        for (let i = 0; i < 14; i++) {
            const tier = tierOrder[i];
            spawn.mobTypeSpawnOrder.push(spawn.tier[tier][i % spawn.tier[tier].length]);
            spawn.mobTierSpawnOrder.push(tier);
        }
        spawn.setSpawnList(depth)
        if (level.trainingMobTier) level.applyMobTier(level.trainingMobTier)
    },
    fasterMobs(scale) { //faster mobs difficulty, mobs get all of scale when it's on and half of its change the other way when it's off, so 1.2 gives 1.2 on and 0.9 off, and 0.6 gives 0.6 on and 1.2 off, bosses use fasterBoss
        return simulation.difficultyOptions.isFasterMobs ? scale : 1 - 0.5 * (scale - 1)
    },
    fasterBoss(scale) { //faster mobs difficulty for bosses, half of scale's change when it's on and the same amount the other way when it's off, so 1.2 gives 1.1 on and 0.9 off, and 0.6 gives 0.8 on and 1.2 off, also for smaller changes to regular mobs, seekers and bullets
        return 1 + 0.5 * (scale - 1) * (simulation.difficultyOptions.isFasterMobs ? 1 : -1)
    },
    tier5Mob(me, damage = 1) { //every T5 mob does 2x damage and takes 1.5x less damage, damage is the mob's own extra multiplier
        const tierDamageScale = me.damageScale
        me.damageScale = function () { return 2 * damage * tierDamageScale.call(this) }
        me.damageReduction /= 1.5
    },
    usesFullMobPool(depth = level.levelsCleared) {
        return !level.trainingMobTier && depth > 13 && simulation.difficultyOptions.isMobTier23
    },
    levelMobPool(tier = level.trainingMobTier ?? spawn.mobTierSpawnOrder[Math.min(level.levelsCleared, 13)], depth = level.levelsCleared) {
        return spawn.usesFullMobPool(depth) ? spawn.fullPickList : spawn.tier[tier]
    },
    groupTier() { //groups and bosses have no tier 5
        return Math.min(4, level.trainingMobTier ?? spawn.mobTierSpawnOrder[Math.min(level.levelsCleared, 13)])
    },
    setSpawnList(depth = level.levelsCleared) { //this is run at the start of each new level to determine the possible mobs for the level
        spawn.pickList.splice(0, 1);
        if (spawn.usesFullMobPool(depth)) {
            const push = spawn.fullPickList[spawn.fullPickIndex++ % spawn.fullPickList.length]
            spawn.pickList.push(push);
        } else {
            const push = spawn.mobTypeSpawnOrder[spawn.mobTypeSpawnIndex++ % spawn.mobTypeSpawnOrder.length]
            spawn.pickList.push(push);
        }
    },
    isPacifistStarters() { //on the final lore run, regular mobs are all starters while the player hasn't killed too many, bosses are normal
        return level.levelsCleared > 1 && mobs.isPacifist() && !simulation.isCheating //localSettings.loreCount === 6 &&
    },
    randomizeSpawnList(tier, depth = level.levelsCleared) { //replace the older mob type with a random one, available to level scripts
        const list = spawn.levelMobPool(tier, depth)
        spawn.pickList.shift()
        spawn.pickList.push(list[Math.floor(Math.random() * list.length)])
    },
    afterDelay(cycles, action) { //run action after some game cycles, only if still on the same level
        simulation.ephemera.push({
            count: cycles,
            onLevel: level.onLevel,
            do() {
                if (--this.count > 0) return
                simulation.removeEphemera(this)
                if (level.onLevel === this.onLevel && m.alive) action()
            },
        })
    },
    springLegs(me, radius, stiffness, damping) { //two springs toward springTarget and springTarget2, moved by searchSpring and springAttack to walk
        me.springTarget = { x: me.position.x, y: me.position.y };
        me.springTarget2 = { x: me.position.x, y: me.position.y };
        for (const [key, target] of [["cons", me.springTarget], ["cons2", me.springTarget2]]) {
            cons[cons.length] = Constraint.create({ pointA: target, bodyB: me, stiffness, damping });
            cons[cons.length - 1].length = 100 + 1.5 * radius;
            Composite.add(engine.world, cons[cons.length - 1]);
            me[key] = cons[cons.length - 1];
        }
    },
    fixInPlace(who, stiffness = 1, damping = 1, cycles = 120) { //pin a boss where it is after a delay, so flipped levels move it first, but let it rotate
        spawn.afterDelay(cycles, () => {
            if (!who.alive) return
            who.constraint = Constraint.create({ pointA: { x: who.position.x, y: who.position.y }, bodyB: who, stiffness, damping });
            cons.push(who.constraint) //in cons so clearing the map removes it with the boss
            Composite.add(engine.world, who.constraint);
        })
    },
    rope(who, to, options = {}) { //ties a mob to a point like { x, y }, or to another mob or block. It bends around the map, draws itself, and lets go when either one dies
        //options are level.rope()'s, like slack, length, breakForce, and reel. Set isOn to false on what this returns to stop its winch, snap() cuts it
        const isBody = !!to.position
        const rope = level.rope(who, who.position, isBody ? to.position : to, isBody ? { bodyA: to, ...options } : options)
        rope.isOn = true
        simulation.ephemera.push({
            name: "mob rope", //simulation.clearMap() removes these
            do() {
                if (rope.isBroken || !who.alive || to.alive === false) {
                    if (!rope.isBroken) rope.snap()
                    return simulation.removeEphemera(this) //blocks don't have alive
                }
                if (!m.isTimeDilated) rope.do(rope.isOn)
                rope.draw()
            },
        })
        return rope
    },
    removeBlock(i) { //remove body[i], dropping it first if the player is holding it
        if (body[i] === m.holdingTarget) m.drop()
        Matter.Composite.remove(engine.world, body[i]);
        body.splice(i, 1);
    },
    iceZone(position, radius, count, dmgScale) { //shrinking puddle that slows the player and bullets, dmgScale is the owner's damageScale()
        simulation.ephemera.push({
            count,
            position: { x: position.x, y: position.y },
            onLevel: level.onLevel,
            radius,
            do() {
                this.count--
                if (this.count < 0 || this.onLevel !== level.onLevel) simulation.removeEphemera(this);
                this.radius *= 0.99
                if (Vector.magnitude(Vector.sub(player.position, this.position)) < this.radius + 40) {
                    Matter.Body.setVelocity(player, { x: 0.7 * player.velocity.x, y: 0.94 * player.velocity.y });
                    ctx.beginPath();
                    ctx.arc(m.pos.x, m.pos.y, 34, 0, 2 * Math.PI);
                    ctx.strokeStyle = `rgba(0,0,255,0.2)`;
                    ctx.lineWidth = 8
                    ctx.stroke();
                    if (!(simulation.stepCount % 10) && m.immuneCycle < m.cycle) m.takeDamage(0.0023 * dmgScale);
                }
                for (let i = 0; i < bullet.length; i++) {
                    if (Vector.magnitude(Vector.sub(bullet[i].position, this.position)) < this.radius + 40) {
                        Matter.Body.setVelocity(bullet[i], { x: 0.95 * bullet[i].velocity.x, y: 0.97 * bullet[i].velocity.y });
                    }
                }
                ctx.beginPath();
                ctx.arc(this.position.x, this.position.y, this.radius, 0, 2 * Math.PI);
                ctx.fillStyle = `rgba(0,0,255,${0.2 + 0.1 * Math.random()})`;
                ctx.fill();
            },
        })
    },
    //theme like "hop" picks only mobs with that in their name, if any can spawn at this tier
    //tier overrides this level's tier, but after 13 levels every tier can spawn
    randomMobByLevelsCleared(x, y, theme = "", tier) {
        let pickFrom = spawn.levelMobPool(tier)
        if (theme) {
            const themed = pickFrom.filter(name => name.includes(theme))
            if (themed.length) pickFrom = themed
        }
        const pick = pickFrom[Math.floor(Math.random() * pickFrom.length)];
        spawn[pick](x, y);
    },

    // original with 10% + number of mobs chance to fail
    spawnChance(chance) {
        // if (Math.random() < 0.1 + mob.length) false
        // const mobs = 12 * Math.log10(5 * level.levelsCleared)
        const mobs = 5 * Math.log(level.levelsCleared + 1) * (localSettings.isHideHUD ? 0.5 : 1)
        const maxMobs = (simulation.difficultyMode === 1) ? 2 : mobs //localSettings.isHideHUD
        return (Math.random() < chance + 0.35 * level.levelsCleared) && (mob.length < maxMobs)
    },

    // original
    // spawnChance(chance) {
    //     const difficultyChance = (simulation.difficultyMode === 1) ? 1 : simulation.difficulty
    //     return (Math.random() < chance + 0.07 * difficultyChance) && (mob.length < -1 + 16 * Math.log10(simulation.difficulty + 1))
    // },

    randomMob(x, y, chance = 1) {
        if (spawn.spawnChance(chance) || chance === Infinity) {
            const pick = spawn.pickList[Math.floor(Math.random() * spawn.pickList.length)];
            spawn[pick](x, y);
        }
        if (tech.isDuplicateMobs && Math.random() < tech.duplicationChance()) {
            const pick = spawn.pickList[Math.floor(Math.random() * spawn.pickList.length)];
            spawn[pick](x, y);
        }
    },
    randomMobPositions: [],
    allowedPickList(veto = []) { //the level's mob types without veto, or others from its tier if that's all of them
        const isAllowed = name => !veto.includes(name)
        let pickList = spawn.pickList.filter(isAllowed)
        if (!pickList.length) pickList = (spawn.levelMobPool() || []).filter(isAllowed)
        if (!pickList.length) pickList = spawn.pickList
        return pickList
    },
    mobAtPosition(position, pickList) { //a mob, or a few small ones, at { x, y, isSmall }
        if (position.isSmall) {
            const num = Math.max(Math.min(Math.round(Math.random() * simulation.difficulty * 0.2), 4), 0)
            const size = 16 + Math.ceil(Math.random() * 15)
            for (let j = 0; j < num; j++) {
                const pick = pickList[Math.floor(Math.random() * pickList.length)]
                spawn[pick](position.x + Math.round((Math.random() - 0.5) * 20) + j * size * 2.5, position.y + Math.round((Math.random() - 0.5) * 20), size)
            }
            if (tech.isDuplicateMobs && Math.random() < tech.duplicationChance()) {
                for (let j = 0; j < num; j++) {
                    const pick = pickList[Math.floor(Math.random() * pickList.length)]
                    spawn[pick](position.x + Math.round((Math.random() - 0.5) * 20) + j * size * 2.5, position.y + Math.round((Math.random() - 0.5) * 20), size)
                }
            }
        } else {
            const pick = pickList[Math.floor(Math.random() * pickList.length)]
            spawn[pick](position.x, position.y)
            if (tech.isDuplicateMobs && Math.random() < tech.duplicationChance()) {
                const pick = pickList[Math.floor(Math.random() * pickList.length)]
                spawn[pick](position.x, position.y)
            }
        }
    },
    randomMobAt(x, y, isSmall = false, veto = []) { //one spot's mobs right now, not limited by how many are in the level, for a mob spot linked to a trigger
        spawn.mobAtPosition({ x, y, isSmall }, spawn.allowedPickList(veto))
    },
    randomMobFromArray(veto = []) { //veto: mob names this level's spots won't spawn, the level's other mob types spawn instead, or others from its tier
        const pickList = spawn.allowedPickList(veto)
        const random = typeof seedRng !== "undefined" ? seedRng.source("mobs") : undefined
        seededShuffle(spawn.randomMobPositions, random)
        const maxMobs = (simulation.difficultyMode === 1) ? 2 : Math.ceil(5 * Math.log(level.levelsCleared + 1))
        const mobsInLevel = mob.filter(who => who.alive && who.isDropPowerUp && !who.isBoss && !who.shield && !who.isMobBullet && who.collisionFilter.category !== cat.mobBullet).length
        const mobsToSpawn = Math.min(spawn.randomMobPositions.length, Math.max(0, maxMobs - mobsInLevel) * (simulation.difficultyOptions.isDoubleMobs ? 2 : 1))
        for (let i = 0; i < mobsToSpawn; i++) spawn.mobAtPosition(spawn.randomMobPositions[i], pickList)
    },
    randomSmallMob(x, y,
        num = Math.max(Math.min(Math.round(Math.random() * simulation.difficulty * 0.2), 4), 0),
        size = 16 + Math.ceil(Math.random() * 15),
        chance = 1) {
        if (spawn.spawnChance(chance)) {
            for (let i = 0; i < num; ++i) {
                const pick = spawn.pickList[Math.floor(Math.random() * spawn.pickList.length)];
                spawn[pick](x + Math.round((Math.random() - 0.5) * 20) + i * size * 2.5, y + Math.round((Math.random() - 0.5) * 20), size);
            }
        }
        if (tech.isDuplicateMobs && Math.random() < tech.duplicationChance()) {
            for (let i = 0; i < num; ++i) {
                const pick = spawn.pickList[Math.floor(Math.random() * spawn.pickList.length)];
                spawn[pick](x + Math.round((Math.random() - 0.5) * 20) + i * size * 2.5, y + Math.round((Math.random() - 0.5) * 20), size);
            }
        }
    },
    allowedGroupList: [
        ["starter"],
        ["laser", "pitcher", "beamer", "shooter", "launcher", "grenadier"],
        ["focuser", "pulsar", "pitcher", "shooter", "launcher", "grenadier"],
        ["launcherOne", "sniper", "laserLayer", "freezer", "pulsar", "pitcher3"],
        ["launcherOne", "sniper", "laserLayer", "quadLaser", "launchPusher", "mortar", "freezer", "pitcher4"],
    ],
    randomGroup(x, y, chance = 1) {
        if ((spawn.spawnChance(chance) && simulation.difficulty > 2) || chance === Infinity) {
            let pick = "starter"
            if (!spawn.isPacifistStarters()) {
                const tier = spawn.usesFullMobPool() ? Math.floor(Math.random() * spawn.allowedGroupList.length) : spawn.groupTier()
                const list = spawn.allowedGroupList[tier]
                pick = list[Math.floor(Math.random() * list.length)]
            }
            if (Math.random() < 0.55) spawn.nodeGroup(x, y, pick)
            else spawn.lineGroup(x, y, pick)
        }
    },
    nextAllowedBoss(list, index, veto) { //a vetoed boss trades places with the next allowed one, keeping it in the queue
        if (veto.includes(list[index])) {
            const swap = list.findIndex((name, i) => i > index && !veto.includes(name))
            if (swap === -1) return
            const skipped = list[index]
            list[index] = list[swap]
            list[swap] = skipped
        }
        return list[index]
    },
    laneBosses: ["AStarBoss", "AStarBoss3"], //their many path finding lanes are slow in huge levels
    randomLevelBoss(x, y, options = [], veto = []) { //veto: boss names this level won't spawn, a vetoed boss stays next in line for later levels
        if (pathFinding.isTooBig({ x, y })) veto = veto.concat(spawn.laneBosses)
        if (!level.trainingMobTier && level.levelsCleared <= 4 && !b.inventory.length) veto = veto.concat("snakeBoss") //it would eat the level's starting gun, see powerUps.spawnStartingPowerUps()
        const isAllowed = name => !veto.includes(name)
        const allowedBosses = veto.length ? spawn.randomBossList.filter(isAllowed) : spawn.randomBossList
        const randomBossList = allowedBosses.length ? allowedBosses : spawn.randomBossList
        const bossRand = typeof seedRng !== "undefined" ? seedRng.source("bosses") : Math.random
        if (spawn.usesFullMobPool()) {
            const list = spawn.randomBossList
            const index = spawn.randomBossIndex % list.length
            const name = spawn.nextAllowedBoss(list, index, veto) ?? randomBossList[Math.floor(bossRand() * randomBossList.length)]
            spawn[name](x, y)
            spawn.randomBossIndex = (index + 1) % list.length
        } else {
            if (level.trainingMobTier || simulation.difficultyMode > 1 || level.levelsCleared > 1) {
                if (options.length === 0) {
                    const t = spawn.groupTier()
                    const list = spawn.bossTier[t]
                    const index = spawn.bossTierIndex[t]
                    const name = spawn.nextAllowedBoss(list, index, veto)
                    if (!name) { //not sure if this is needed, but I'm trying to fix a rare bug, also every boss left in the tier's order is vetoed
                        const allowedTier = list.filter(isAllowed)
                        const pickFrom = veto.length && allowedTier.length ? allowedTier : randomBossList
                        const pick = pickFrom[Math.floor(bossRand() * pickFrom.length)]
                        spawn[pick](x, y)
                    } else {
                        spawn[name](x, y)
                        spawn.bossTierIndex[t]++
                        if (spawn.bossTierIndex[t] === spawn.bossTier[t].length) spawn.bossTierIndex[t] = 0
                    }
                } else {
                    const allowedOptions = options.filter(isAllowed)
                    const pickFrom = allowedOptions.length ? allowedOptions : options
                    spawn[pickFrom[Math.floor(bossRand() * pickFrom.length)]](x, y)
                }
            } else {
                powerUps.spawnBossPowerUp(x, y, false)
            }
        }
    },
    secondaryBossChance(x, y, options = [], veto = []) {
        if (simulation.difficultyOptions.isSecondBoss) {
            spawn.randomLevelBoss(x, y, options, veto);
            powerUps.spawn(x - 30, y, "ammo");
            powerUps.spawn(x + 30, y, "ammo");
        } else {
            return false
        }
    },
    isHigherTierMobSpawned: false, //reset each level, so a level can place its own higher tier mob instead of the random spot
    randomHigherTierMob(x, y) { //next TIER mobs difficulty: a regular mob 1 tier above this level's highest tier mobs, up to T5
        const pick = spawn.higherTierMobPick()
        if (!pick) return
        spawn.isHigherTierMobSpawned = true
        spawn[pick](x, y)
    },
    higherTierMobPick() { //the name of a next TIER mob for this level, or undefined when next TIER mobs is off
        if (!simulation.difficultyOptions.isNextTierMobs || spawn.isPacifistStarters()) return
        const levelTier = level.trainingMobTier ?? (level.levelsCleared > 13 ? 4 : spawn.mobTierSpawnOrder[level.levelsCleared]) //the newest mob type is always the level's highest tier, after 13 levels every tier can spawn
        const pickFrom = spawn.tier[Math.min(5, levelTier + 1)]
        const rand = (typeof seedRng !== "undefined" ? seedRng.source("mobs") : Math.random)()
        return pickFrom[Math.floor(rand * pickFrom.length)]
    },
    higherTierMobAtLevelStart() { //runs after the level loads, the higher tier mob spawns where one of the regular mobs farther from the player spawned
        if (spawn.isHigherTierMobSpawned || !simulation.difficultyOptions.isNextTierMobs) return
        const spots = mob.filter(who => who.alive && who.isDropPowerUp && !who.isBoss && !who.shield && !who.isMobBullet && who.collisionFilter.category !== cat.mobBullet)
        if (!spots.length) return //levels that only spawn mobs later, like subway, don't get one
        const distance = who => Vector.magnitudeSquared(Vector.sub(who.position, player.position))
        spots.sort((a, b) => distance(b) - distance(a))
        const where = spots[Math.floor(Math.random() * Math.ceil(spots.length / 2))].position
        spawn.randomHigherTierMob(where.x, where.y)
    },
    //mob templates *********************************************************************************************
    //***********************************************************************************************************
    darkMatter(x = m.pos.x, y = m.pos.y) { //immortal mob that follows player         //if you have the tech it spawns at start of every level at the player
        let me = mobs.spawn(x, y, 3, 0.1, "transparent");
        me.stroke = "transparent"
        me.isShielded = true; //makes it immune to damage
        me.leaveBody = false;
        me.isBadTarget = true;
        me.isUnblockable = true;
        me.isDropPowerUp = false;
        me.collisionFilter.category = 0;
        me.collisionFilter.mask = 0; //cat.player //| cat.body
        me.chaseSpeed = 3.3
        me.isDarkMatter = true;
        me.surfaceGrip = 0 //belts don't move it
        me.frictionAir = 0.006
        me.onDeath = function () {
            tech.isHarmDarkMatter = false;
        }
        me.do = function () {
            if (!simulation.isTimeSkipping) {
                const scale = ((tech.isMoveDarkMatter || tech.isNotDarkMatter) ? ((tech.isGalacticHalo && tech.isNotDarkMatter) ? 2.2 : 1.6) : 1) * level.isReducedRegen
                const sine = Math.sin(simulation.cycle * 0.015)
                this.radius = 148 * tech.isDarkStar + 370 * (1 + 0.1 * sine)
                //chase player
                const sub = Vector.sub(player.position, this.position)
                const mag = Vector.magnitude(sub)
                // follow physics
                if (tech.isMoveDarkMatter && m.crouch && input.down) {
                    Matter.Body.setVelocity(this, Vector.add(Vector.mult(this.velocity, 0.97), Vector.mult(player.velocity, 0.03)))
                    Matter.Body.setPosition(this, Vector.add(Vector.mult(this.position, 0.95), Vector.mult(player.position, 0.05)))
                }

                const force = Vector.mult(Vector.normalise(sub), 0.000000003 * (this.distanceToPlayer() > 4000 ? 3 : 1))
                this.force.x += force.x
                this.force.y += force.y

                if (tech.isNotDarkMatter) {
                    if (mag < this.radius) { //buff to player when inside radius
                        tech.isHarmDarkMatter = false;
                        if (tech.isGalacticHalo) { //drain 20 energy per second while inside
                            m.energy -= 0.2 / 60
                            if (m.energy < 0) m.energy = 0
                        }
                    } else {
                        tech.isHarmDarkMatter = true;
                        //draw halo
                        ctx.strokeStyle = "rgba(80,120,200,0.2)" //"rgba(255,255,0,0.2)" //ctx.strokeStyle = `rgba(0,0,255,${0.5+0.5*Math.random()})`
                        ctx.beginPath();
                        ctx.arc(m.pos.x, m.pos.y, 36 * player.scale, 0, 2 * Math.PI);
                        ctx.lineWidth = 10;
                        ctx.stroke();
                        if (tech.isDarkEnergy) {
                            m.addEnergy(0.00255 * scale)
                            if (!(simulation.cycle % 12)) simulation.energyGenGraphic()
                        }
                    }
                } else {
                    if (mag < this.radius) { //buff to player when inside radius
                        tech.isHarmDarkMatter = true;
                        //draw halo
                        ctx.strokeStyle = "rgba(80,120,200,0.2)" //"rgba(255,255,0,0.2)" //ctx.strokeStyle = `rgba(0,0,255,${0.5+0.5*Math.random()})`
                        ctx.beginPath();
                        ctx.arc(m.pos.x, m.pos.y, 36 * player.scale, 0, 2 * Math.PI);
                        ctx.lineWidth = 10;
                        ctx.stroke();
                        if (tech.isDarkEnergy) {
                            m.addEnergy(0.00255 * scale)
                            if (!(simulation.cycle % 12)) simulation.energyGenGraphic()
                        }
                    } else {
                        tech.isHarmDarkMatter = false;
                    }
                }

                //draw outline
                ctx.beginPath();
                ctx.arc(this.position.x, this.position.y, this.radius + 15, 0, 2 * Math.PI);
                ctx.strokeStyle = "#000"
                ctx.lineWidth = 1;
                ctx.stroke();
                if (tech.isDarkStar && !m.isCloak) { //&& !m.isTimeDilated
                    ctx.fillStyle = "rgba(10,0,40,0.4)"
                    ctx.fill()
                    //damage mobs
                    for (let i = 0, len = mob.length; i < len; ++i) {
                        if (mob[i].alive && !mob[i].isShielded) {
                            if (Vector.magnitude(Vector.sub(this.position, mob[i].position)) - mob[i].radius < this.radius) {
                                const dmg = 0.035 * scale
                                mob[i].damage(dmg);
                                simulation.drawList.push({ //add dmg to draw queue
                                    x: mob[i].position.x,
                                    y: mob[i].position.y,
                                    radius: mob[i].radius + 8,
                                    color: `rgba(10,0,40,0.1)`,
                                    time: 4
                                });
                            }
                        }
                    }
                }
                //draw growing and fading out ring around the arc
                ctx.beginPath();
                const rate = 150
                const r = simulation.cycle % rate
                ctx.arc(this.position.x, this.position.y, 15 + this.radius + 0.3 * r, 0, 2 * Math.PI);
                ctx.strokeStyle = `rgba(0,0,0,${0.5 * Math.max(0, 1 - 1.4 * r / rate)})`
                ctx.stroke();
            }
        }
    },
    WIMP(x = level.exit.x + tech.wimpCount * 200 * (Math.random() - 0.5), y = level.exit.y + tech.wimpCount * 200 * (Math.random() - 0.5)) { //immortal mob that follows player //if you have the tech it spawns at start of every level at the exit
        let me = mobs.spawn(x, y, 3, 0.1, "transparent");
        me.stroke = "transparent"
        me.isShielded = true; //makes it immune to damage
        me.leaveBody = false;
        me.isBadTarget = true;
        me.isUnblockable = true;
        me.isDropPowerUp = false;
        me.collisionFilter.category = 0;
        me.collisionFilter.mask = 0; //cat.player //| cat.body
        me.chaseSpeed = 1.2 + 2.3 * Math.random()

        me.awake = function () {
            //chase player
            const sub = Vector.sub(player.position, this.position)
            const where = Vector.add(this.position, Vector.mult(Vector.normalise(sub), this.chaseSpeed))

            Matter.Body.setPosition(this, { //hold position
                x: where.x,
                y: where.y
            });
            Matter.Body.setVelocity(this, { x: 0, y: 0 });

            //aoe damage to player
            if (m.immuneCycle < m.cycle && Vector.magnitude(Vector.sub(player.position, this.position)) < this.radius) {
                const DRAIN = tech.isRadioactiveResistance ? 0.05 * 0.2 : 0.05
                if (m.energy > DRAIN) {
                    if (m.immuneCycle < m.cycle) m.energy -= DRAIN
                } else {
                    m.energy = 0;
                    m.takeDamage((tech.isRadioactiveResistance ? 0.005 * 0.2 : 0.005) * this.damageScale())
                    simulation.drawList.push({ //add dmg to draw queue
                        x: this.position.x,
                        y: this.position.y,
                        radius: this.radius,
                        color: simulation.mobDmgColor,
                        time: simulation.drawTime
                    });
                }
            }
            ctx.beginPath();
            ctx.arc(this.position.x, this.position.y, this.radius, 0, 2 * Math.PI);
            ctx.fillStyle = `rgba(25,139,170,${0.2 + 0.12 * Math.random()})`;
            ctx.fill();
            this.radius = 100 * (1 + 0.25 * Math.sin(simulation.cycle * 0.03))
        }
        me.do = function () { //wake up after the player moves
            if (player.speed > 1 && !m.isCloak) {
                if (this.distanceToPlayer() < 500) {
                    const unit = Vector.rotate({ x: 1, y: 0 }, Math.random() * 6.28)
                    Matter.Body.setPosition(this, Vector.add(player.position, Vector.mult(unit, 2000)))
                }
                if (!this.isWaking) {
                    this.isWaking = true
                    spawn.afterDelay(Math.ceil(60 * Math.random()), () => { this.do = this.awake })
                }
            }
            this.checkStatus();
        };
    },
    finalBoss(x, y, radius = 300) {
        let me = mobs.spawn(x, y, 6, radius, "rgb(150,150,255)");
        me.stroke = "transparent"
        spawn.fixInPlace(me, 1, 1, 60) //after a delay in case the level gets flipped left right
        me.tier = 5
        me.isBoss = true;
        me.isFinalBoss = true;
        me.frictionAir = 0.01;
        me.memory = Infinity;
        me.locatePlayer();
        me.hasRunDeathScript = false
        me.cycle = 1;

        Matter.Body.setDensity(me, 0.2); //extra dense //normal is 0.001 //makes effective life much larger
        me.damageReduction = 0.14
        me.startingDamageReduction = me.damageReduction
        me.nextHealthThreshold = 0.999
        me.invulnerableCount = 0
        me.isInvulnerable = false
        me.totalModes = 0
        me.lastDamageCycle = 0
        me.onDamage = function () {
            this.lastDamageCycle = this.cycle
            if (this.health < this.nextHealthThreshold) {
                if (this.health === 1) me.cycle = 1; //reset fight
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4 //0.75,0.5,0.25
                this.invulnerableCount = 0
                this.isInvulnerable = true
                this.damageReduction = 0
                this.higherTierWave = [120, 300, 540][Math.floor(Math.random() * 3)] //next TIER mobs difficulty: which wave this phase gets the higher tier mob
            }
        };
        me.invulnerable = function () {
            if (this.isPhaseInvulnerable) {
                this.invulnerableCount++
                if (this.invulnerableCount === 120 || this.invulnerableCount === 300 || this.invulnerableCount === 540) { //after a couple sec ond delay
                    //spawn mobs
                    // let tier = 3
                    // if (simulation.difficultyMode > 4 && this.health < 0.4) tier = 4
                    const tier = 1 + Math.floor(Math.random() * 4)
                    me.mobType = spawn.tier[tier][Math.floor(Math.random() * spawn.tier[tier].length)]; //fire a mob from each vertex
                    // for (let i = 0, len = 3 + 7 * Math.random(); i < len; i++) me.spawnMobs(i)
                    const higherTierMob = this.invulnerableCount === this.higherTierWave && spawn.higherTierMobPick() //next TIER mobs difficulty: one mob each phase is from a higher tier
                    for (let i = 0, len = Math.floor(4 + 9 * Math.random()); i < len; i++) me.spawnMobs(i, (i === 0 && higherTierMob) || me.mobType)
                }
                //check if any mobs are alive

                //count mobs
                if (this.invulnerableCount > 600) {
                    let foundMobs = false
                    for (let i = 0; i < mob.length; i++) {
                        if (mob[i].isFinalBossMob) {
                            foundMobs = true
                            break
                        }
                    }
                    if (!foundMobs) {
                        spawn.afterDelay(60, () => { if (this.alive) this.pushAway(0.13, 0.05, Infinity) });
                        this.isInvulnerable = false
                        this.damageReduction = this.startingDamageReduction
                        this.mode[this.totalModes].enter() //enter new mode
                        this.totalModes++
                        level.newLevelOrPhase() //run some new level tech effects
                    }
                }
                ctx.beginPath(); //draw invulnerable
                let vertices = this.vertices;
                ctx.moveTo(vertices[0].x, vertices[0].y);
                for (let j = 1; j < vertices.length; j++) ctx.lineTo(vertices[j].x, vertices[j].y);
                ctx.lineTo(vertices[0].x, vertices[0].y);
                ctx.lineWidth = 25 + 10 * Math.random();
                ctx.strokeStyle = `rgba(255,255,255,${0.8 + 0.2 * Math.random()})`;
                ctx.stroke();
                // ctx.fillStyle = `rgba(255,255,255,${Math.min(1, 120 / (this.invulnerableCount + 60))})`;
                ctx.fillStyle = `rgba(255,255,255,0.7)`;
                ctx.fill()
            }
        }
        me.damageReductionDecay = function () { //slowly make the boss take more damage over time  //damageReduction resets with each invulnerability phase
            if (!(me.cycle % 60) && this.lastDamageCycle + 240 > this.cycle) this.damageReduction *= 1.04 //only decay once a second   //only decay if the player has done damage in the last 4 seconds
        }
        me.mobType = spawn.tier[4][Math.floor(Math.random() * spawn.tier[4].length)]
        me.spawnMobs = function (index = 0, mobType = me.mobType) {
            const vertex = me.vertices[index % 6]
            const unit = Vector.normalise(Vector.sub(me.position, vertex))
            const where = Vector.add(vertex, Vector.mult(unit, -30))
            spawn.allowShields = false; //don't want shields on individual mobs
            spawn[mobType](where.x + 50 * (Math.random() - 0.5), where.y + 50 * (Math.random() - 0.5));
            spawn.allowShields = true; //don't want shields on individual mobs
            mob[mob.length - 1].tier = undefined
            mob[mob.length - 1].isFinalBossMob = true
            const velocity = Vector.mult(Vector.perp(unit), -10) //give the mob a rotational velocity as if they were attached to a vertex
            Matter.Body.setVelocity(mob[mob.length - 1], { x: me.velocity.x + velocity.x, y: me.velocity.y + velocity.y });
        }
        me.maxMobs = 400
        me.modeSpeed = spawn.fasterBoss(1.2) //faster mobs, the modes' timers run 1.1x faster, 0.9x without
        me.isEvery = function (time, interval) { //for mode timers that go up by modeSpeed each cycle, true on the cycle the timer passes a multiple of interval
            return Math.floor(time / interval) !== Math.floor((time - this.modeSpeed) / interval)
        }
        me.mode = [{
            name: "motionLaser",
            laser: [],
            do() {
                for (let i = 0; i < this.laser.length; i++) {
                    this.laser[i].motionQuery()
                }
            },
            enter() {
                for (let i = -3; i < 4; i++) {
                    const x = me.position.x + i * 700
                    const laser = level.laser({ x: x, y: -1500 }, { x: x, y: 0 })
                    laser.countTotal = laser.countDelay + Math.round((laser.countTotal - laser.countDelay) / me.modeSpeed) //faster mobs changes the warning before it turns on, not how long it stays on
                    this.laser.push(laser)
                }
            },
            exit() { },
        }, {
            name: "ring",
            count: 0,
            radius: 400, //2100 is max, 400 is min
            width: 300,
            do() {
                this.count += me.modeSpeed
                if (this.count > 210) { //reset and wait
                    this.count = 0
                    this.radius = 400 + Math.floor(1700 * Math.random())
                } else if (this.count > 180) { //check for player collision
                    const dist = Vector.magnitude(Vector.sub(me.position, player.position)) //find distance to player
                    if (m.immuneCycle < m.cycle && dist > this.radius - this.width / 2 && dist < this.radius + this.width / 2) {
                        if (m.immuneCycle < m.cycle + 60 + m.collisionImmuneCycles) m.immuneCycle = m.cycle + 60 + m.collisionImmuneCycles; //player is immune to damage extra time
                        const dmg = 0.1 * me.damageScale()
                        m.takeDamage(dmg);
                        simulation.drawList.push({ //add dmg to draw queue
                            x: m.pos.x,
                            y: m.pos.y,
                            radius: dmg * 1500,
                            color: `rgba(255,0,50,0.7)`,
                            time: 20
                        });
                    }
                    //draw AoE
                    ctx.beginPath();
                    ctx.arc(me.position.x, me.position.y, this.radius + 3 * (Math.random() - 0.5), 0, 2 * Math.PI); // Create a full circle
                    ctx.lineWidth = this.width;  // This gives the ring its "body"
                    ctx.strokeStyle = `rgba(255,0,50,${0.84 + 0.16 * Math.random()})`
                    ctx.stroke();
                } else if (this.count > 60) {
                    //draw prediction
                    ctx.beginPath();
                    ctx.arc(me.position.x, me.position.y, this.radius, 0, 2 * Math.PI); // Create a full circle
                    ctx.lineWidth = this.width;  // This gives the ring its "body"
                    ctx.strokeStyle = `rgba(255,0,50,${0.1 + 0.07 * Math.random()})`
                    ctx.stroke();
                }
            },
            enter() { },
            exit() { },
        }, {
            name: "boulders",
            spawnRate: Math.round(Math.max(30, 170 - 5 * simulation.difficultyMode) / me.modeSpeed),
            do() {
                if (!(me.cycle % this.spawnRate) && mob.length < me.maxMobs) {
                    me.boulder(me.position.x, me.position.y + 250)
                }
            },
            enter() { },
            exit() { },
        },
        {
            name: "mobs",
            spawnRate: Math.round(Math.max(60, 240 - 20 * simulation.difficultyMode) / me.modeSpeed),
            do() {
                if (!(me.cycle % this.spawnRate) && mob.length < me.maxMobs) {
                    me.torque += 0.000015 * me.inertia; //spin

                    const index = Math.floor((me.cycle % (this.spawnRate * 6)) / this.spawnRate) //int from 0 to 5
                    if (index === 0) {
                        const tier = 4
                        me.mobType = spawn.tier[tier][Math.floor(Math.random() * spawn.tier[tier].length)];
                    }
                    me.spawnMobs(index)
                }
            },
            enter() { },
            exit() { },
        },
        {
            name: "hoppers",
            spawnRate: Math.round(Math.max(90, 480 - 16 * simulation.difficultyMode) / me.modeSpeed),
            do() {
                if (!(me.cycle % this.spawnRate) && mob.length < me.maxMobs) {
                    me.torque += 0.00002 * me.inertia; //spin
                    for (let i = 0; i < 6; i++) {
                        const vertex = me.vertices[i]
                        spawn.hopBullet(vertex.x + 50 * (Math.random() - 0.5), vertex.y + 50 * (Math.random() - 0.5), 4, 13 + Math.ceil(Math.random() * 8));
                        Matter.Body.setDensity(mob[mob.length - 1], 0.002); //normal is 0.001
                        const velocity = Vector.mult(Vector.perp(Vector.normalise(Vector.sub(me.position, vertex))), -18) //give the mob a rotational velocity as if they were attached to a vertex
                        Matter.Body.setVelocity(mob[mob.length - 1], {
                            x: me.velocity.x + velocity.x,
                            y: me.velocity.y + velocity.y
                        });
                    }
                    let where = { x: 600 - Math.random() * 100, y: -225 }
                    if (simulation.isHorizontalFlipped) where.x = -600 + Math.random() * 100
                    spawn.hopBullet(where.x, where.y, 4, 13 + Math.ceil(Math.random() * 8));
                    Matter.Body.setDensity(mob[mob.length - 1], 0.002); //normal is 0.001
                }
            },
            enter() { },
            exit() { },
        },
        {
            name: "seekers",
            spawnRate: Math.round(Math.max(10, 80 - 6 * simulation.difficultyMode) / me.modeSpeed),
            do() {
                if (!(me.cycle % this.spawnRate) && mob.length < me.maxMobs) { //spawn seeker
                    const index = Math.floor((me.cycle % 360) / 60)
                    spawn.seeker(me.vertices[index].x, me.vertices[index].y, 4, 18 * (0.5 + Math.random()));
                    const who = mob[mob.length - 1]
                    Matter.Body.setDensity(who, 0.00003); //normal is 0.001
                    who.timeLeft = 720 + 30 * simulation.difficulty //* (0.8 + 0.4 * Math.random());
                    who.accelMag = 0.0004 * simulation.accelScale * me.modeSpeed ** 2; //* (0.8 + 0.4 * Math.random())
                    who.frictionAir = 0.01 * me.modeSpeed //* (0.8 + 0.4 * Math.random());  //faster mobs, push times modeSpeed squared and air friction times modeSpeed, so seekers fly the same paths 1.1x faster
                }
            },
            enter() { },
            exit() { },
        },
        {
            name: "mines",
            bombCycle: 0,
            bombInterval: Math.max(2, 10 - simulation.difficultyMode),
            do() {
                const yOff = 120
                this.bombCycle += me.modeSpeed
                if (me.isEvery(this.bombCycle, this.bombInterval) && (this.bombCycle % 660) > 330) { //mines above player
                    if (simulation.isHorizontalFlipped) {
                        const x = m.pos.x + 200 * (Math.random() - 0.5)
                        if (x > -750) { //mines above player IN tunnel
                            spawn.mine(Math.min(Math.max(-730, x), 100), -450 - yOff * Math.random()) //player in main room
                            mob[mob.length - 1].fallHeight = -209
                        } else { //mines above player NOT in tunnel
                            spawn.mine(Math.min(Math.max(-5375, x), -765), -1500 - yOff * Math.random()) //player in tunnel
                            mob[mob.length - 1].fallHeight = -9
                        }
                        if (Math.random() < 0.5) {
                            spawn.mine(-5350 + 4550 * Math.random(), -1500 - yOff * Math.random()) //random mines
                            mob[mob.length - 1].fallHeight = -9
                        }
                    } else {
                        const x = m.pos.x + 200 * (Math.random() - 0.5)
                        if (x < 750) { //mines above player IN tunnel
                            spawn.mine(Math.min(Math.max(-100, x), 735), -450 - yOff * Math.random()) //player in main room
                            mob[mob.length - 1].fallHeight = -209
                        } else { //mines above player NOT in tunnel
                            spawn.mine(Math.min(Math.max(760, x), 5375), -1500 - yOff * Math.random()) //player in tunnel
                            mob[mob.length - 1].fallHeight = -9
                        }
                        if (Math.random() < 0.5) { //random mines, but not in tunnel
                            spawn.mine(800 + 4550 * Math.random(), -1500 - yOff * Math.random()) //random mines
                            mob[mob.length - 1].fallHeight = -9
                        }
                    }
                }
                for (let i = 0; i < mob.length; i++) { //mines fall
                    if (mob[i].isMine) {
                        if (mob[i].position.y < mob[i].fallHeight) {
                            mob[i].force.y += mob[i].mass * 0.03;
                        } else if (!mob[i].isOnGround) {
                            mob[i].isOnGround = true
                            Matter.Body.setPosition(mob[i], {
                                x: mob[i].position.x,
                                y: mob[i].fallHeight
                            })
                        }
                    }
                }
            },
            enter() {
                this.bombCycle = 0;
            },
            exit() {
                for (let i = 0; i < mob.length; i++) {
                    if (mob[i].isMine) mob[i].isExploding = true //explode the mines at the start of new round
                }
            },
        },
        {
            name: "orbiters",
            spawnRate: Math.ceil(Math.max(2, 5 - 0.2 * simulation.difficultyMode)),
            orbitersCycle: 0,
            do() {
                this.orbitersCycle += me.modeSpeed
                if (me.isEvery(this.orbitersCycle, this.spawnRate) && (this.orbitersCycle % 660) > 600 && mob.length < me.maxMobs) {
                    const speed = (0.01 + 0.0005 * simulation.difficultyMode) * ((Math.random() < 0.5) ? 0.85 : -1.15) * me.modeSpeed //faster mobs spins them 1.1x faster, like other orbitals
                    const phase = 0 //Math.floor(2 * Math.random()) * Math.PI
                    //find distance to play and set orbs at that range
                    const dist = me.distanceToPlayer()
                    //360 + 2150 * Math.random()
                    me.orbitalNoVelocity(me, dist + 900 * (Math.random() - 0.5), 0.1 * Math.random() + phase, speed) // orbital(who, radius, phase, speed)
                }
            },
            enter() { },
            exit() { },
        },
        {
            name: "laser",
            spinForce: 0.00000008, // * (Math.random() < 0.5 ? -1 : 1),
            fadeCycle: 0, //fades in over 4 seconds
            do() {
                this.fadeCycle++
                if (this.fadeCycle > 0) {
                    me.torque += this.spinForce * me.modeSpeed * me.inertia; //spin  //0.00000015  //faster mobs, the lasers spin 1.1x faster
                    if (this.fadeCycle > 360) this.fadeCycle = (-200 + simulation.difficultyMode * simulation.difficultyMode) / me.modeSpeed //turn laser off and reset, faster mobs changes how long it's off, not how long it's on
                    ctx.strokeStyle = "#50f";
                    ctx.setLineDash([70 + 300 * Math.random(), 55 * Math.random()]);
                    ctx.lineWidth = 1.5;
                    ctx.beginPath();
                    if (this.fadeCycle < 120) { //damage scales up over 2 seconds to give player time to move as it fades in
                        const scale = this.fadeCycle / 120
                        const dmg = this.fadeCycle < 60 ? 0 : 0.1 * me.damageScale() * scale
                        for (let i = 0; i < 6; i++) me.lasers(me.vertices[i], me.angle + (2 * i + 1) * Math.PI / 6, dmg);
                        ctx.strokeStyle = `rgba(85, 0, 255,${scale})`;
                        ctx.stroke();
                        ctx.strokeStyle = `rgba(80, 0, 255,${0.07 * scale})`
                    } else if (this.fadeCycle > 0) {
                        for (let i = 0; i < 6; i++) me.lasers(me.vertices[i], me.angle + (2 * i + 1) * Math.PI / 6);
                        ctx.strokeStyle = "#50f";
                        ctx.stroke();
                        ctx.strokeStyle = "rgba(80,0,255,0.07)";
                    }
                    ctx.setLineDash([]);
                    ctx.lineWidth = 20;
                    ctx.stroke();
                }
            },
            enter() { this.fadeCycle = 0 },
            exit() { },
        },
        {
            name: "black hole",
            eventHorizon: 0,
            eventHorizonRadius: 1700,
            eventHorizonCycle: 0,
            do() {
                this.eventHorizonCycle += me.modeSpeed
                this.eventHorizon = Math.max(0, this.eventHorizonRadius * Math.sin(this.eventHorizonCycle * 0.007)) //eventHorizon waves in and out
                //draw darkness
                ctx.beginPath();
                ctx.arc(me.position.x, me.position.y, this.eventHorizon * 0.2, 0, 2 * Math.PI);
                ctx.fillStyle = "rgba(0,20,40,0.3)";
                ctx.fill();
                ctx.beginPath();
                ctx.arc(me.position.x, me.position.y, this.eventHorizon * 0.4, 0, 2 * Math.PI);
                ctx.fillStyle = "rgba(0,20,40,0.25)";
                ctx.fill();
                ctx.beginPath();
                ctx.arc(me.position.x, me.position.y, this.eventHorizon * 0.6, 0, 2 * Math.PI);
                ctx.fillStyle = "rgba(0,20,40,0.2)";
                ctx.fill();
                ctx.beginPath();
                ctx.arc(me.position.x, me.position.y, this.eventHorizon * 0.8, 0, 2 * Math.PI);
                ctx.fillStyle = "rgba(0,20,40,0.15)";
                ctx.fill();
                ctx.beginPath();
                ctx.arc(me.position.x, me.position.y, this.eventHorizon, 0, 2 * Math.PI);
                ctx.fillStyle = "rgba(0,0,0,0.1)";
                ctx.fill();
                //when player is inside event horizon
                if (Vector.magnitude(Vector.sub(me.position, player.position)) < this.eventHorizon) {
                    if (m.immuneCycle < m.cycle) {
                        if (m.energy > 0) m.energy -= 0.018
                        if (m.energy < 0.05 && m.immuneCycle < m.cycle) m.takeDamage(0.0003 * me.damageScale());
                    }
                    const angle = Math.atan2(player.position.y - me.position.y, player.position.x - me.position.x);
                    player.force.x -= 0.0017 * Math.cos(angle) * player.mass * (m.onGround ? 1.7 : 1);
                    player.force.y -= 0.0017 * Math.sin(angle) * player.mass;
                    //draw line to player
                    ctx.beginPath();
                    ctx.moveTo(me.position.x, me.position.y);
                    ctx.lineTo(m.pos.x, m.pos.y);
                    ctx.lineWidth = Math.min(60, me.radius * 2);
                    ctx.strokeStyle = "rgba(0,0,0,0.5)";
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.arc(m.pos.x, m.pos.y, 40, 0, 2 * Math.PI);
                    ctx.fillStyle = "rgba(0,0,0,0.3)";
                    ctx.fill();
                }
                me.curl(this.eventHorizon);
            },
            enter() { this.eventHorizonCycle = 0 },
            exit() { },
        },
        {
            name: "oscillation",
            waveCycle: 0,
            whereX: simulation.isHorizontalFlipped ? -3000 : 3000,
            do() {
                this.waveCycle += (!me.isStunned + !me.isSlowed) * me.modeSpeed
                // if (!me.isShielded && (!(this.waveCycle % 1800) || !(this.waveCycle % 1801))) spawn.shield(me, me.position.x, me.position.y, 1);
                me.constraint.pointA = {
                    x: this.whereX + 600 * Math.sin(this.waveCycle * 0.005),
                    y: me.constraint.pointA.y
                }
            },
            enter() {
                spawn.shield(me, me.position.x, me.position.y, 1);
            },
            exit() { this.waveCycle = 0 },
        },
        {
            name: "slow zone",
            waveCycle: 0,
            whereX: simulation.isHorizontalFlipped ? -3000 : 3000,
            width: 1200,
            // isActive: false,
            cycle: 0,
            cycleDuration: Math.round(150 / me.modeSpeed),
            zone: 0,
            isMovingRight: true,
            playerSlowTime: 0,
            do() {
                // console.log(zone)
                this.cycle++
                if (this.cycle % this.cycleDuration === 0) { //next zone
                    this.zone += this.isMovingRight ? 1 : -1
                    if (this.zone > 0) this.isMovingRight = false
                    if (this.zone < -1) this.isMovingRight = true
                    this.whereX = (simulation.isHorizontalFlipped ? -3000 : 3000) + this.width * this.zone
                }
                //draw slow zone
                if (this.cycle % this.cycleDuration > 0.45 * this.cycleDuration) {
                    ctx.fillStyle = `rgba(0, 100, 255, ${0.19 + 0.015 * Math.sin(simulation.cycle * 0.36)})`;
                    ctx.fillRect(this.whereX, -1500, this.width, 1500);
                    //check for player in range and apply slow debuff
                    if (player.position.x > this.whereX && player.position.x < this.whereX + this.width) {
                        this.playerSlowTime = 180
                        //damage player
                        const dmg = 0.0001 * me.damageScale()
                        m.takeDamage(dmg);
                    }
                } else { //show where slow zone is about to show up
                    ctx.fillStyle = `rgba(0, 100, 255, ${0.2 + 0.25 * Math.random()})`;
                    ctx.fillRect(this.whereX, -1500, this.width, 12);
                    ctx.fillRect(this.whereX, -12, this.width, 12);
                }
                if (this.playerSlowTime > 0) {
                    this.playerSlowTime-- //warm up player when outside of slow zone
                    //slow player
                    // Matter.Body.setVelocity(player, Vector.mult(player.velocity, (1 - 0.01 * this.playerSlowTime)));
                    // Matter.Body.setVelocity(player, { x: (1 - 0.01 * this.playerSlowTime) * player.velocity.x, y: (1 - 0.0025 * this.playerSlowTime) * player.velocity.y }); //makes the player get stuck slow when walking horizontally
                    Matter.Body.setVelocity(player, { x: Math.max(0.05, 1 - 0.01 * Math.max(10, this.playerSlowTime)) * player.velocity.x, y: Math.max(0.2, 1 - 0.0025 * this.playerSlowTime) * player.velocity.y });
                    //draw effect on player
                    ctx.beginPath();
                    ctx.arc(m.pos.x, m.pos.y, 45, 0, 2 * Math.PI);
                    ctx.fillStyle = `rgba(0,100,255,${(0.003 * Math.max(10, this.playerSlowTime))})`;
                    ctx.fill();
                }
            },
            enter() {
            },
            exit() { },
        },
        {
            name: "antigravity",
            cycle: 0,
            startCycle: Math.round(420 / me.modeSpeed), //faster mobs changes the wait, not how long antigravity lasts
            totalCycles: Math.round(420 / me.modeSpeed) + 180,
            rectX: simulation.isHorizontalFlipped ? -5400 : -150, //for positioning graphics
            do() {
                this.cycle++
                if (this.cycle > this.totalCycles) this.cycle = 0
                if (this.cycle === this.startCycle) {
                    //initial push up
                    for (let i = 0, len = body.length; i < len; ++i) {
                        if (!body[i].isStatic) body[i].force.y -= 0.05 * body[i].mass
                    }
                    for (let i = 0, len = powerUp.length; i < len; ++i) {
                        powerUp[i].force.y -= 0.07 * powerUp[i].mass
                    }
                    for (let i = 0, len = bullet.length; i < len; ++i) {
                        bullet[i].force.y -= 0.05 * bullet[i].mass
                    }
                    for (const who of b.bubbles()) who.force.y -= 0.05 * who.mass
                    for (let i = 0, len = mob.length; i < len; ++i) {
                        mob[i].force.y -= 0.15 * mob[i].mass
                    }
                    player.force.y -= 0.04 * player.mass
                } else if (this.cycle > this.startCycle) { //antigravity
                    for (let i = 0, len = body.length; i < len; ++i) {
                        if (body[i].isStatic) continue
                        body[i].force.y -= simulation.g * body[i].mass
                        Matter.Body.setVelocity(body[i], Vector.mult(body[i].velocity, 0.98)); //friction
                    }
                    for (let i = 0, len = powerUp.length; i < len; ++i) {
                        powerUp[i].force.y -= simulation.g * powerUp[i].mass
                    }
                    // for (let i = 0, len = bullet.length; i < len; ++i) {
                    //     bullet[i].force.y -= simulation.g * bullet[i].mass
                    //     Matter.Body.setVelocity(bullet[i], Vector.mult(bullet[i].velocity, 0.98)); //friction
                    // }
                    // for (let i = 0, len = mob.length; i < len; ++i) {
                    //     mob[i].force.y -= 0.7 * simulation.g * mob[i].mass
                    // }
                    m.addGravity(-1)
                    Matter.Body.setVelocity(player, Vector.mult(player.velocity, 0.985)); //friction
                    //graphics
                    ctx.fillStyle = `rgba(0, 0, 0, ${0.03 + 0.03 * Math.random()})`;
                    ctx.fillRect(this.rectX, -1500, 5650, 1500); //cover everything
                } else if (this.cycle > this.startCycle - 60) {
                    //graphical warning of antigravity
                    ctx.fillStyle = `rgba(0, 0, 0, ${0.2 + 0.25 * Math.random()})`;
                    ctx.fillRect(this.rectX, -25, 5650, 25); //cover floor
                }
            },
            enter() { spawn.shield(me, me.position.x, me.position.y, 1); },
            exit() { this.cycle = 0 },
        },
            // {
            //     name: "__",
            //     do() { },
            //     enter() { },
            //     exit() { },
            // },
        ]
        me.mode.sort(() => Math.random() - 0.5);
        // me.healthBarFinal = function () {
        //     const HEX_DIRS = [{ x: 0, y: -1 }, { x: 0.8660254, y: -0.5 }, { x: 0.8660254, y: 0.5 }, { x: 0, y: 1 }, { x: -0.8660254, y: 0.5 }, { x: -0.8660254, y: -0.5 }];
        //     let threshold = 1
        //     function drawSierpinskiHex(ctx, x, y, radius, depth, num, scale) {
        //         const thresholdStep = 0.03
        //         console.log(threshold, me.health, thresholdStep, me.health > threshold)
        //         if (depth === 0) {
        //             //draw hexagon
        //             if (threshold > me.health) {
        //                 threshold -= thresholdStep
        //                 ctx.beginPath();
        //                 for (let i = 0; i < 6; i++) ctx.lineTo(x + radius * HEX_DIRS[i].x, y + radius * HEX_DIRS[i].y);
        //                 ctx.fill();
        //             }
        //             return;
        //         }
        //         const r2 = radius * scale;
        //         const offset = radius - r2;
        //         for (let i = 0; i < num; i++) {
        //             const d = HEX_DIRS[i];
        //             const subNum = 6 //scale this with me.health so that as health lowers fewer hexagons are drawn
        //             drawSierpinskiHex(ctx, x + offset * d.x, y + offset * d.y, r2, depth - 1, subNum, scale);
        //         }
        //     }

        //     const scale = 0.47 + 0.05 * Math.sin(simulation.cycle * 0.0037);
        //     const num = 1 + Math.min(6, Math.floor((this.health % 0.25) * 24));
        //     ctx.fillStyle = `hsla(${360 * Math.sin(this.cycle * 0.011 + Math.PI)},${50 + 20 * Math.sin(this.cycle * 0.004 + Math.PI)}%,${65 + 20 * Math.sin(this.cycle * 0.009 + Math.PI)}%,0.25)`;
        //     ctx.save();
        //     ctx.translate(this.position.x, this.position.y);
        //     ctx.rotate(this.angle);
        //     const depth = 1 + Math.floor(this.health * 4)
        //     drawSierpinskiHex(ctx, 0, 0, this.radius, depth, num, scale);
        //     ctx.restore();
        // }
        me.healthBarFinal = function () {
            const HEX_DIRS = [{ x: 0, y: -1 }, { x: 0.8660254, y: -0.5 }, { x: 0.8660254, y: 0.5 }, { x: 0, y: 1 }, { x: -0.8660254, y: 0.5 }, { x: -0.8660254, y: -0.5 }];

            function drawSierpinskiHex(ctx, x, y, radius, depth, num, scale) {
                if (depth === 0) {
                    //draw hexagon
                    ctx.beginPath();
                    for (let i = 0; i < 6; i++) ctx.lineTo(x + radius * HEX_DIRS[i].x, y + radius * HEX_DIRS[i].y);
                    ctx.fill();
                    return;
                }
                const r2 = radius * scale;
                const offset = radius - r2;
                for (let i = 0; i < num; i++) {
                    const d = HEX_DIRS[i];
                    const subNum = 6 //scale this with me.health so that as health lowers fewer hexagons are drawn
                    drawSierpinskiHex(ctx, x + offset * d.x, y + offset * d.y, r2, depth - 1, subNum, scale);
                }
            }

            const scale = 0.47 + 0.05 * Math.sin(simulation.cycle * 0.0037);
            const num = 1 + Math.min(6, Math.floor((this.health % 0.25) * 24));
            ctx.fillStyle = `hsla(${360 * Math.sin(this.cycle * 0.011 + Math.PI)},${50 + 20 * Math.sin(this.cycle * 0.004 + Math.PI)}%,${65 + 20 * Math.sin(this.cycle * 0.009 + Math.PI)}%,0.25)`;
            ctx.save();
            ctx.translate(this.position.x, this.position.y);
            ctx.rotate(this.angle);
            drawSierpinskiHex(ctx, 0, 0, this.radius, 1 + Math.floor(this.health * 4), num, scale);
            ctx.restore();
        }
        me.do = function () {
            this.fill = `hsl(${360 * Math.sin(this.cycle * 0.011)},${50 + 20 * Math.sin(this.cycle * 0.004)}%,${30 + 20 * Math.sin(this.cycle * 0.009)}%)`
            if (this.health < 1) {
                if (this.seePlayer.recall) {
                    if (localSettings.isHideHUD) {
                        this.healthBar1()
                    } else {
                        this.healthBarFinal()
                    }
                }
                this.cycle++;
                this.checkStatus();
                this.invulnerable();
                this.spawnBoss();
                this.damageReductionDecay();
                for (let i = 0; i < this.totalModes; i++) this.mode[i].do()
            }
            // this.mode[10].do() //comment out this
            // console.log(this.mode[9].name)
            // this.cycle++;
            // this.mode[4].do()
            // this.mode[7].do()
        };
        me.spawnRate = Math.round(5800 - 30 * simulation.difficultyMode * simulation.difficultyMode) //a whole number for the % check, difficultyMode can end in .5
        me.spawnBoss = function () { //if the fight lasts too long start spawning bosses
            if (!(me.cycle % this.spawnRate) && this.health < 1) {
                this.spawnRate = Math.max(300, Math.round(this.spawnRate - 10 * simulation.difficultyMode * simulation.difficultyMode)) //reduce the timer each time a boss spawns
                spawn.randomLevelBoss(3000 * (simulation.isHorizontalFlipped ? -1 : 1) + 2000 * (Math.random() - 0.5), -1100 + 200 * (Math.random() - 0.5))
            }
        }
        me.boulder = function (x, y) {
            let me = mobs.spawn(x, y, 6, Math.floor(50 + 50 * Math.random()), this.fill);
            let boss = this
            me.stroke = "transparent";
            me.onHit = function () {
                this.timeLeft = 0
            };
            me.explodeRange = 500
            me.onDeath = function () { //explode
                simulation.drawList.push({ //draw explosion
                    x: this.position.x,
                    y: this.position.y,
                    radius: this.explodeRange,
                    color: this.fill,
                    time: 8
                });
                let sub, knock
                sub = Vector.sub(player.position, this.position);
                if (Vector.magnitude(sub) < this.explodeRange) { //player knock back
                    m.takeDamage(0.05);
                    knock = Vector.mult(Vector.normalise(sub), player.mass * 0.1);
                    player.force.x += knock.x;
                    player.force.y += knock.y;
                }
                for (let i = 0, len = powerUp.length; i < len; ++i) { //power up knock backs
                    sub = Vector.sub(powerUp[i].position, this.position);
                    if (Vector.magnitude(sub) < this.explodeRange) {
                        knock = Vector.mult(Vector.normalise(sub), powerUp[i].mass * 0.1);
                        powerUp[i].force.x += knock.x;
                        powerUp[i].force.y += knock.y;
                    }
                }
                for (let i = 0, len = body.length; i < len; ++i) { //block knock backs
                    if (body[i].isStatic) continue
                    sub = Vector.sub(body[i].position, this.position);
                    if (Vector.magnitude(sub) < this.explodeRange) {
                        knock = Vector.mult(Vector.normalise(sub), body[i].mass * 0.1);
                        body[i].force.x += knock.x;
                        body[i].force.y += knock.y;
                    }
                }
            }
            Matter.Body.setDensity(me, 0.003); //normal is 0.001
            me.timeLeft = 300;
            me.g = 0.0005; //required if using this.gravity 
            me.frictionAir = 0.005;
            me.friction = 1;
            me.frictionStatic = 1
            me.restitution = 0;
            me.leaveBody = false;
            me.isDropPowerUp = false;
            me.isBadTarget = true;
            me.isMobBullet = true;
            me.collisionFilter.category = cat.mobBullet;
            me.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet;
            me.spin = me.inertia * 0.000005 * (1 + Math.random()) * (m.pos.x > me.position.x ? 1 : -1)
            Matter.Body.setAngularVelocity(me, 0.1 * (1 + 0.3 * Math.random()) * (m.pos.x > me.position.x ? 1 : -1));
            Matter.Body.setVelocity(me, { x: 0, y: 10 });
            me.do = function () {
                this.fill = boss.fill
                this.torque += this.spin;
                this.gravity();
                this.timeLimit();
                if (this.timeLeft < 60) {
                    ctx.beginPath();
                    ctx.arc(this.position.x, this.position.y, this.explodeRange, 0, 2 * Math.PI);
                    ctx.fillStyle = `rgba(255,255,255,0.15)`;
                    ctx.fill();
                }
            };
        }
        me.orbitalNoVelocity = function (who, radius, phase, speed) { //orbitals that don't include their host velocity  //specifically for finalBoss
            let boss = this
            let me = mobs.spawn(who.position.x, who.position.y, 6, 20, "rgb(255,0,150)");
            me.stroke = "transparent";
            Matter.Body.setDensity(me, 0.001); //normal is 0.001
            me.leaveBody = false;
            me.isDropPowerUp = false;
            me.isBadTarget = true;
            me.isUnstable = true; //dies when blocked
            me.isOrbital = true;
            me.collisionFilter.category = cat.mobBullet;
            me.collisionFilter.mask = cat.bullet; //cat.player | cat.map | cat.body
            me.do = function () {
                this.fill = boss.fill
                const time = simulation.cycle * speed + phase
                const orbit = { x: Math.cos(time), y: Math.sin(time) }
                Matter.Body.setPosition(this, Vector.add(who.position, Vector.mult(orbit, radius)))
                if (Matter.Query.collides(this, [player]).length > 0 && !(m.isCloak && tech.isIntangible) && m.immuneCycle < m.cycle) {
                    m.immuneCycle = m.cycle + m.collisionImmuneCycles; //player is immune to damage for 30 cycles
                    const dmg = 0.13 * me.damageScale()
                    m.takeDamage(dmg);
                    simulation.drawList.push({ //add dmg to draw queue
                        x: this.position.x,
                        y: this.position.y,
                        radius: Math.sqrt(dmg) * 200,
                        color: simulation.mobDmgColor,
                        time: simulation.drawTime
                    });
                    this.death();
                }
            };
        }
        me.lasers = function (where, angle, dmg = 0.1 * me.damageScale()) {
            const seeRange = 7000;
            const look = {
                x: where.x + seeRange * Math.cos(angle),
                y: where.y + seeRange * Math.sin(angle)
            };
            let best = vertexCollision(where, look, m.isCloak ? [map, body] : [map, body, [playerBody, playerHead]]);
            if (best.who && (best.who === playerBody || best.who === playerHead) && m.immuneCycle < m.cycle) {
                if (m.immuneCycle < m.cycle + 60 + m.collisionImmuneCycles) m.immuneCycle = m.cycle + 60 + m.collisionImmuneCycles; //player is immune to damage extra time
                m.takeDamage(dmg);
                simulation.drawList.push({ //add dmg to draw queue
                    x: best.x,
                    y: best.y,
                    radius: dmg * 1500,
                    color: "rgba(80,0,255,0.5)",
                    time: 20
                });
            }
            //draw beam
            if (best.dist2 === Infinity) best = look;
            ctx.moveTo(where.x, where.y);
            ctx.lineTo(best.x, best.y);
        }
        me.onDeath = function () {
            if (m.health < 0) {
                m.death() //needed for quantum Zeno effect
                if (m.alive) m.death() //needed for quantum Zeno effect
                return
            }
            if (!this.hasRunDeathScript) {
                this.hasRunDeathScript = true
                spawn.winRun()

                //make a block body to replace this one
                //this body is too big to leave behind in the normal way mobs.replace()
                const len = body.length;
                const v = Matter.Vertices.hull(Matter.Vertices.clockwiseSort(this.vertices)) //might help with vertex collision issue, not sure
                body[len] = Matter.Bodies.fromVertices(this.position.x, this.position.y, v);
                Matter.Body.setVelocity(body[len], { x: 0, y: -3 });
                Matter.Body.setAngularVelocity(body[len], this.angularVelocity);
                body[len].collisionFilter.category = cat.body;
                body[len].collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet;
                body[len].classType = "body";
                Composite.add(engine.world, body[len]); //add to world
                const expand = function (that, massLimit) {
                    const scale = 1.05;
                    Matter.Body.scale(that, scale, scale);
                    if (that.mass < massLimit) simulation.nextStep(() => expand(that, massLimit));
                };
                expand(body[len], 200)

                //remove power Ups,  to avoid spamming console
                function removeAll(array) {
                    for (let i = 0; i < array.length; ++i) Matter.Composite.remove(engine.world, array[i]);
                }
                removeAll(powerUp);
                powerUp = [];

                //pull in particles
                for (let i = 0, len = body.length; i < len; ++i) {
                    if (body[i].isStatic) continue
                    const velocity = Vector.mult(Vector.normalise(Vector.sub(this.position, body[i].position)), 65)
                    const pushUp = Vector.add(velocity, { x: 0, y: -0.5 })
                    Matter.Body.setVelocity(body[i], Vector.add(body[i].velocity, pushUp));
                }
                //damage all mobs
                for (let j = 0; j < 8; j++) { //in case some mobs leave things after they die
                    for (let i = 0, len = mob.length; i < len; ++i) {
                        if (mob[i] !== this) {
                            if (mob[i].isInvulnerable) { //disable invulnerability
                                mob[i].isInvulnerable = false
                                mob[i].damageReduction = 1
                            }
                            mob[i].damage(Infinity, true);
                        }
                    }
                }

                //draw stuff
                for (let i = 0, len = 22; i < len; i++) {
                    simulation.drawList.push({ //add dmg to draw queue
                        x: this.position.x,
                        y: this.position.y,
                        radius: (i + 1) * 150,
                        color: `rgba(255,255,255,0.17)`,
                        time: 5 * (len - i + 1)
                    });
                }
            }
        };
    },
    winRun() { //the run is won: the final boss died, or a pacifist run waited on the final level
        function unlockExit() {
            if (simulation.isHorizontalFlipped) {
                level.exit.x = -5500 - 100;
            } else {
                level.exit.x = 5500;
            }
            level.exit.y = -320;
            const block = map.find(who => who.isBlockingExit) //not always the last map element, tech: ray adds walls to the map
            if (block) {
                Matter.Composite.remove(engine.world, block);
                map.splice(map.indexOf(block), 1);
            }
            simulation.draw.setPaths(); //redraw map draw path
            // level.levels.push("null")
        }

        if (simulation.isTraining) {
            if (level.levels[level.onLevel] === "final") unlockExit()
            return //the training exit opens the picker; a progression win would end the next map
        }
        powerUps.difficulty.recordWin();
        saveGame.clearAutosave()

        //add lore level as next level if player took lore tech earlier in the game
        if (lore.techCount > (lore.techGoal - 1) && !simulation.isCheating) {
            simulation.inGameConsole(`<span class="lore-text">undefined</span> <span class='color-symbol'>=</span> ${lore.techCount}/${lore.techGoal}`, 360);
            setTimeout(function () {
                simulation.inGameConsole(`level.levels.push("<span class='lore-text'>null</span>")`, 720);
                unlockExit()
                level.levels.push("null")
            }, 4000);
            //remove block map element so exit is clear
        } else { //reset game
            let count = 0

            function loop() {
                if (!simulation.paused && !simulation.onTitlePage) {
                    count++
                    if (count < 660) {
                        if (count === 1 && simulation.difficultyMode < 6) simulation.inGameConsole(`<em>//enter testing mode to set level.levels.length to <strong>Infinite</strong></em>`);
                        if (!(count % 60)) simulation.inGameConsole(`simulation.analysis <span class='color-symbol'>=</span> ${((count / 60 - Math.random()) * 0.1).toFixed(3)}`);
                    } else if (count === 660) {
                        simulation.inGameConsole(`simulation.analysis <span class='color-symbol'>=</span> 1 <em>//analysis complete</em>`);
                    } else if (count === 780) {
                        simulation.inGameConsole(`<span class="lore-text">undefined</span> <span class='color-symbol'>=</span> ${lore.techCount}/${lore.techGoal}`)
                    } else if (count === 1020) {
                        simulation.inGameConsole(`Engine.clear(engine) <em>//simulation successful</em>`);
                    } else if (count === 1260) {
                        // tech.isImmortal = false;
                        // m.alive = false;
                        // simulation.paused = true;
                        // m.health = 0;
                        // m.displayHealth();
                        document.getElementById("health").style.display = "none"
                        document.getElementById("health-bg").style.display = "none"
                        document.getElementById("defense-bar").style.display = "none"
                        document.getElementById("text-log").style.display = "none"
                        document.getElementById("fade-out").style.opacity = 1; //slowly fades out
                        setTimeout(function () {
                            if (!simulation.onTitlePage) {
                                m.alive = false
                                simulation.paused = true;
                                // simulation.clearMap();
                                // Matter.Composite.clear(composite, keepStatic, [deep = false])
                                // Composite.clear(engine.composite);
                                engine.world.bodies.forEach((body) => { Matter.Composite.remove(engine.world, body) })
                                Engine.clear(engine);
                                simulation.splashReturn();
                            }
                        }, 6000);
                        return
                    }
                }
                if (simulation.testing || simulation.difficultyMode > 6) {
                    unlockExit()
                    setTimeout(function () {
                        simulation.inGameConsole(`level.levels.length <span class='color-symbol'>=</span> <strong>Infinite</strong>`);
                    }, 1500);
                } else {
                    if (!simulation.onTitlePage) simulation.nextStep(loop);
                }
            }
            simulation.nextStep(loop);
        }
    },
    zombie(x, y, radius = 20, sides = 4, color = "#000") { //mob that attacks other mobs
        let me = mobs.spawn(x, y, sides, radius, color);
        me.damageReduction = 0 //take NO damage, but also slowly lose health
        Matter.Body.setDensity(me, 0.0001) // normal density is 0.001
        me.isZombie = true
        me.isBadTarget = true;
        me.isSlowed = true
        me.isDropPowerUp = false;
        me.stroke = "#83a"
        me.accelMag = 0.003
        me.frictionAir = 0.005
        me.collisionFilter.mask = cat.player | cat.map | cat.body | cat.mob
        me.seeAtDistance2 = 1000000 //1000 vision range
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar1()
            // this.checkStatus();
            this.zombieHealthBar();
            this.lookForMobTargets();
            this.attack();
        };
        me.mobSearchIndex = 0;
        me.target = null
        me.lookForMobTargets = function () {
            if (this.target === null && mob.length > 1 && !(simulation.cycle % this.seePlayerFreq)) { //find mob targets
                let closeDist = Infinity;
                for (let i = 0, len = mob.length; i < len; ++i) {
                    if (
                        !mob[i].isZombie &&
                        !mob[i].isUnblockable &&
                        !mob[i].isMobBullet &&
                        !Matter.Query.rayAny(map, this.position, mob[i].position) &&
                        !Matter.Query.rayAny(body, this.position, mob[i].position)
                        // !mob[i].isBadTarget &&
                        // !mob[i].isInvulnerable &&
                        // (Vector.magnitudeSquared(Vector.sub(this.position, mob[this.mobSearchIndex].position)) < this.seeAtDistance2)
                    ) {
                        const DIST = Vector.magnitude(Vector.sub(this.position, mob[i].position));
                        if (DIST < closeDist) {
                            closeDist = DIST;
                            this.target = mob[i]
                        }
                    }
                }
            } else if (
                !(simulation.cycle % this.memory) &&
                this.target &&
                (!this.target.alive || Matter.Query.rayAny(map, this.position, this.target.position))
            ) {
                this.target = null //chance to forget target
            }
        }
        me.zombieHealthBar = function () {
            this.health -= 0.0003 //decay
            if ((this.health < 0.01 || isNaN(this.health)) && this.alive) this.death();
            const h = this.radius * 0.3;
            const w = this.radius * 2;
            const x = this.position.x - w / 2;
            const y = this.position.y - w * 0.7;
            ctx.fillStyle = "rgba(100, 100, 100, 0.3)";
            ctx.fillRect(x, y, w, h);
            ctx.fillStyle = "rgba(136, 51, 170,0.7)";
            ctx.fillRect(x, y, w * this.health, h);
        }
        me.hitCD = 0
        me.attack = function () { //hit non zombie mobs
            if (this.hitCD < simulation.cycle) {
                if (this.target) {
                    //chase target
                    this.force = Vector.mult(Vector.normalise(Vector.sub(this.target.position, this.position)), this.accelMag * this.mass)
                } else {
                    //wonder around in a circle
                    this.torque += 0.0000003 * this.inertia;
                    const mag = 0.0003 * this.mass
                    this.force.x += mag * Math.cos(this.angle)
                    this.force.y += mag * Math.sin(this.angle)
                }
                if (this.speed > 15) { // speed cap instead of friction to give more agility
                    Matter.Body.setVelocity(this, { x: this.velocity.x * 0.96, y: this.velocity.y * 0.96 });
                } else if (this.speed < 10) {
                    Matter.Body.setVelocity(this, { x: this.velocity.x * 0.98, y: this.velocity.y * 0.98 });
                } else if (this.speed < 8) {
                    Matter.Body.setVelocity(this, { x: this.velocity.x * 0.99, y: this.velocity.y * 0.99 });
                }
                const hit = (who) => {
                    if (!who.isZombie && who.damageReduction && !who.isDarkMatter) {
                        this.hitCD = simulation.cycle + 15
                        //knock back  away from recently hit mob
                        const force = Vector.mult(Vector.normalise(Vector.sub(who.position, this.position)), 0.03 * this.mass)
                        this.force.x -= force.x;
                        this.force.y -= force.y;
                        this.target = null //look for a new target

                        // who.damage(dmg);
                        //by pass normal damage method
                        const dmg = 1.5 * who.damageReduction / Math.sqrt(who.mass)
                        who.health -= dmg
                        who.onDamage(dmg); //custom damage effects
                        who.locatePlayer();
                        if ((who.health < 0.01 || isNaN(who.health)) && who.alive) who.death();

                        simulation.drawList.push({
                            x: this.position.x,
                            y: this.position.y,
                            radius: Math.log(dmg + 1.1) * 40 * who.damageReduction + 3,
                            color: simulation.playerDmgColor,
                            time: simulation.drawTime
                        });
                    }
                }
                const collide = Matter.Query.collides(this, mob) //damage mob targets if nearby
                if (collide.length > 1) { //don't count self collide
                    for (let i = 0, len = collide.length; i < len; i++) {
                        hit(collide[i].bodyA)
                        hit(collide[i].bodyB)
                    }
                }

                if (m.immuneCycle < m.cycle && Matter.Query.collides(this, [player]).length) {
                    m.immuneCycle = m.cycle + m.collisionImmuneCycles + 10;
                    m.takeDamage(0.04);
                    simulation.drawList.push({ //add dmg to draw queue
                        x: this.position.x,
                        y: this.position.y,
                        radius: 5,
                        color: "rgba(136, 51, 170,0.5)",
                        time: 20
                    });

                    this.hitCD = simulation.cycle + 15
                    //knock back  away from recently hit mob
                    const force = Vector.mult(Vector.normalise(Vector.sub(player.position, this.position)), 0.1 * this.mass)
                    this.force.x -= force.x;
                    this.force.y -= force.y;
                    this.target = null //look for a new target
                }
            }
        }
    },
    starter(x, y, radius = Math.floor(15 + 20 * Math.random())) { //easy mob for on level 1
        let me = mobs.spawn(x, y, 8, radius, "#9ccdc6");
        me.tier = 0
        // console.log(`mass=${me.mass}, radius = ${radius}`)
        me.accelMag = 0.0002 * spawn.fasterMobs(1.2)
        me.repulsionRange = 400000 + radius * radius; //squared
        // me.memory = 120;
        me.seeAtDistance2 = 2000000 //1400 vision range
        Matter.Body.setDensity(me, 0.0005) // normal density is 0.001 // this reduces life by half and decreases knockback
        me.do = function () {
            this.seePlayerByLookingAt();
            this.attraction();
            this.idlePlay(); //asleep, a few starters bat loose blocks around
            this.repulsion();
            this.checkStatus();
            if (this.seePlayer.recall) this.healthBar1()
        };
    },
    hallucinationMob(x = 0, y = 0, radius = Math.floor(11 + 60 * Math.random() * Math.random())) { //easy mob for on level 1
        let me = mobs.spawn(x, y, 3 + Math.floor(5 * Math.random()), radius, "#fff");
        me.tier = 0
        // console.log(`mass=${me.mass}, radius = ${radius}`)
        me.accelMag = 0.0001 + 0.0004 * Math.random()
        me.repulsionRange = 400000 + radius * radius; //squared
        // me.memory = 120;
        me.seeAtDistance2 = 2000000 //1400 vision range
        Matter.Body.setDensity(me, 0.00001) // normal density is 0.001 // this reduces life by half and decreases knockback
        me.collisionFilter.mask = 0//cat.map //cat.player |   | cat.body cat.bullet | 

        me.leaveBody = false;
        me.isDropPowerUp = false;
        me.isBadTarget = true;

        me.matchMob = function () {
            if (mob.length > 1) {
                let i = Math.floor(Math.random() * mob.length);
                if (mob[i] !== this) {
                    this.fill = mob[i].fill
                } else {
                    i = Math.floor(Math.random() * mob.length);
                    if (mob[i] !== this) {
                        this.fill = mob[i].fill
                    } else {
                        i = Math.floor(Math.random() * mob.length);
                        if (mob[i] !== this) {
                            this.fill = mob[i].fill
                        }
                    }
                }
            }
        }
        me.matchMob()
        me.onDeath = function () {
            spawn.hallucinationMob()
        }

        const t = Math.max(1, Math.min(Math.ceil(0.3333 * level.levelsCleared), 4))
        me.hBar = me[`healthBar${t}`]

        const unit = Vector.rotate({ x: 1, y: 0 }, Math.random() * 6.28)
        const where = Vector.add(m.pos, Vector.mult(unit, 1200 + 3000 * Math.random() * Math.random()))
        Matter.Body.setPosition(me, where)
        // if (t === 1) {
        //     me.hBar = me.healthBar1
        // } else if (t === 2) {
        //     me.hBar = me.healthBar2
        // } else if (t === 3) {
        //     me.hBar = me.healthBar3
        // } else if (t === 4) {
        //     me.hBar = me.healthBar4
        // }

        me.do = function () {
            this.hBar();
            this.alwaysSeePlayer();
            this.attraction();
            // this.repulsion();
            // this.checkStatus();
            //check for bullet collisions and die if touch bullet
            if (Matter.Query.region([...bullet, player], this.bounds).length > 0) {
                this.death()
            }
        };
    },
    blockGroup(x, y, num = 3 + Math.random() * 8) {
        for (let i = 0; i < num; i++) {
            const radius = 25 + Math.floor(Math.random() * 20)
            spawn.blockGroupMob(x + Math.random() * radius, y + Math.random() * radius, radius);
        }
    },
    blockGroupMob(x, y, radius = 25 + Math.floor(Math.random() * 20)) {
        let me = mobs.spawn(x, y, 4, radius, "#999");
        me.g = 0.00015; //required if using this.gravity
        me.accelMag = 0.0008 * simulation.accelScale;
        me.groupingRangeMax = 250000 + Math.random() * 100000;
        me.groupingRangeMin = (radius * 8) * (radius * 8);
        me.groupingStrength = 0.0005
        me.memory = 200;
        me.isGrouper = true;
        me.seeAtDistance2 = 600 * 600
        me.seePlayerFreq = Math.floor(50 + 50 * Math.random())
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar2()
            this.gravity();
            this.checkStatus();
            this.seePlayerCheck();
            if (this.seePlayer.recall) {
                this.attraction();
                //tether to other blocks
                ctx.beginPath();
                for (let i = 0, len = mob.length; i < len; i++) {
                    if (mob[i].isGrouper && mob[i] != this && mob[i].isDropPowerUp) { //don't tether to self, bullets, shields, ...
                        const distance2 = Vector.magnitudeSquared(Vector.sub(this.position, mob[i].position))
                        if (distance2 < this.groupingRangeMax) {
                            if (!mob[i].seePlayer.recall) mob[i].seePlayerCheck(); //wake up sleepy mobs
                            if (distance2 > this.groupingRangeMin) {
                                const angle = Math.atan2(mob[i].position.y - this.position.y, mob[i].position.x - this.position.x);
                                const forceMag = this.groupingStrength * mob[i].mass;
                                mob[i].force.x -= forceMag * Math.cos(angle);
                                mob[i].force.y -= forceMag * Math.sin(angle);
                            }
                            ctx.moveTo(this.position.x, this.position.y);
                            ctx.lineTo(mob[i].position.x, mob[i].position.y);
                        }
                    }
                }
                ctx.strokeStyle = "#0ff";
                ctx.lineWidth = 1;
                ctx.stroke();
            }
        }
    },
    blockBossSetup(me, radius, isIce) { //shared by blockBoss and iceBlockBoss: convert nearby blocks into mobs and chase more blocks
        const beamTotalDuration = 60
        const activeBeams = []; // used to draw beams when converting
        const addBeam = () => { //also passes the boss damage to ice puddles from blockMobs
            mob[mob.length - 1].iceDmgScale = me.damageScale()
            activeBeams.push([beamTotalDuration, mob[mob.length - 1]])
        }
        me.target = player; // the target to lock on. Usually a block, but will be the player under certain conditions
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y);
            for (const who of mob) {
                if (who.isNecroMob) { //blockMobs leave their body, and die
                    who.leaveBody = true
                    who.damage(Infinity)
                }
            }
        }
        me.chaseTarget = function () {
            if (this.target) {
                const force = Vector.mult(Vector.normalise(Vector.sub(this.target.position, this.position)), this.accelMag * this.mass)
                this.force.x += force.x;
                this.force.y += force.y;
            }
        }
        me.convertBlocks = function () { //run every 30 cycles
            for (let i = body.length - 1; i >= 0; i--) { //find blocks to turn into mobs
                const block = body[i]
                if (Vector.magnitude(Vector.sub(this.position, block.position)) < 700 && !block.isNotHoldable && !block.isInvulnerable && !block.isImmutable) {
                    this.target = null
                    if (b.isMineBlock(block)) { //mines go off instead of becoming block mobs
                        block.detonate()
                        continue
                    }
                    spawn.removeBlock(i)
                    spawn.blockMob(block.position.x, block.position.y, block, 0, isIce);
                    addBeam()
                }
            }
            // generally, the boss will tend to stay in the player's area but focus on blocks.
            if (this.distanceToPlayer() > 1500 && this.target === null) {
                this.target = player; // too far, attract to the player
            } else if (body.length) { // look for a new target by finding the closest block
                let min = Infinity;
                let closestBlock = null;
                for (const block of body) {
                    const dist = Vector.magnitudeSquared(Vector.sub(this.position, block.position))
                    if (!block.isImmutable && dist < min && !Matter.Query.rayAny(map, this.position, block.position)) {
                        min = dist;
                        closestBlock = block;
                    }
                }
                this.target = closestBlock;
            }
            //randomly spawn new mobs from nothing
            if (!(simulation.cycle % 90)) {
                let count = 0
                for (let i = 0, len = mob.length; i < len; i++) {
                    if (mob[i].isNecroMob) count++
                }
                if (count < 20 * Math.random() * Math.random()) { //limit number of spawns if there are already too many blockMobs
                    const unit = Vector.normalise(Vector.sub(player.position, this.position))
                    for (let i = 0, len = 3 * Math.random(); i < len; i++) {
                        this.damageReduction += 0.001;
                        const scale = 0.99;
                        Matter.Body.scale(this, scale, scale);
                        this.radius *= scale;
                        const where = Vector.add(Vector.mult(unit, radius + 200 * Math.random()), this.position)
                        spawn.blockMob(where.x + 100 * (Math.random() - 0.5), where.y + 100 * (Math.random() - 0.5), null, 60, isIce);
                        this.torque += 0.000035 * this.inertia; //spin after spawning
                        addBeam()
                    }
                }
            }
        }
        me.spawnBlockMobs = function (num, spread) { //burst of new blockMobs toward the player
            const unit = Vector.normalise(Vector.sub(player.position, this.position))
            for (let i = 0; i < num; i++) {
                const where = Vector.add(Vector.mult(unit, 60 + 300 * Math.random()), this.position)
                spawn.blockMob(where.x + spread * (Math.random() - 0.5), where.y + spread * (Math.random() - 0.5), null, 60, isIce);
                this.torque += 0.000035 * this.inertia; //spin after spawning
                addBeam()
            }
        }
        me.drawBeams = function (color, lineWidth) { // draw beams on new mobs
            for (let i = activeBeams.length - 1; i >= 0; i--) {
                const [duration, newBlockMob] = activeBeams[i];
                if (duration === 0) {
                    activeBeams.splice(i, 1);
                    continue;
                }
                if (newBlockMob.alive) {
                    const vertexIndex = Math.floor((newBlockMob.vertices.length - 1) * duration / beamTotalDuration)
                    ctx.beginPath();
                    ctx.moveTo(this.position.x, this.position.y);
                    ctx.lineTo(newBlockMob.vertices[vertexIndex].x, newBlockMob.vertices[vertexIndex].y);
                    //outline mob
                    ctx.moveTo(newBlockMob.vertices[0].x, newBlockMob.vertices[0].y);
                    for (let j = 1; j < newBlockMob.vertices.length; j++) ctx.lineTo(newBlockMob.vertices[j].x, newBlockMob.vertices[j].y);
                    ctx.lineTo(newBlockMob.vertices[0].x, newBlockMob.vertices[0].y);
                    ctx.strokeStyle = color;
                    ctx.lineWidth = lineWidth;
                    ctx.stroke();
                }
                activeBeams[i][0]--; // shorten duration
            }
        }
    },
    blockBoss(x, y, radius = 60) {
        const me = mobs.spawn(x, y, 4, radius, "#999"); //#54291d
        me.tier = 2
        me.memory = 240
        me.isBoss = true;
        Matter.Body.setDensity(me, 0.002); //normal density even though its a boss
        me.damageReduction = 0.0444
        me.frictionAir = 0.01;
        me.accelMag = 0.0002 * spawn.fasterBoss(1.2);
        spawn.blockBossSetup(me, radius, false)
        me.do = function () {
            this.checkStatus();
            this.seePlayerCheck();
            this.chaseTarget()
            if (!(simulation.cycle % 30)) this.convertBlocks()
            this.drawBeams("#0ff", 3)
        }
    },
    iceBlockBoss(x, y, radius = 60) {
        const me = mobs.spawn(x, y, 4, radius, "#999"); //#54291d
        me.tier = 4
        me.memory = 420
        me.isBoss = true;
        Matter.Body.setDensity(me, 0.003);
        me.damageReduction = 0.0222
        me.startingDamageReduction = me.damageReduction
        me.isInvulnerable = false
        me.nextHealthThreshold = 0.75
        me.invulnerableCount = 0
        me.frictionAir = 0.01;
        me.accelMag = 0.00025 * spawn.fasterBoss(1.2);
        spawn.blockBossSetup(me, radius, true)
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold && this.alive) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4
                this.invulnerableCount = 50
                this.isInvulnerable = true
                this.damageReduction = 0
            }
        };
        me.do = function () {
            this.checkStatus();
            this.seePlayerCheck();
            this.chaseTarget()
            if (this.isPhaseInvulnerable) {
                this.invulnerableCount--
                if (this.invulnerableCount < 0) {
                    this.isInvulnerable = false
                    this.startingDamageReduction += 0.0111 //each burst of blockMobs makes the boss a bit tougher
                    this.damageReduction = this.startingDamageReduction
                    this.spawnBlockMobs(10, 150)
                }
                this.drawPhaseOutline()
            } else if (!(simulation.cycle % 30)) {
                if (!(simulation.cycle % 210)) spawn.iceZone(this.position, 120, 210, this.damageScale())
                this.convertBlocks()
            }
            this.drawBeams("rgba(0,0,255,0.3)", 20)
        }
    },
    blockMob(x, y, host, growCycles = 60, isIce = false) {
        let me
        if (host === null) {
            me = mobs.spawn(x, y, 4, 1.25 + 3.5 * Math.random(), "#999");
        } else {
            const sideLength = (Vector.magnitude(Vector.sub(host.vertices[0], host.vertices[1])) + Vector.magnitude(Vector.sub(host.vertices[1], host.vertices[2]))) / 2 //average of first 2 sides
            me = mobs.spawn(x, y, 4, Math.min(70, sideLength), "#999");
            if (host.bounds.max.x - host.bounds.min.x < 150 && host.bounds.max.y - host.bounds.min.y < 150) {
                Matter.Body.setVertices(me, host.vertices) //if not too big match vertices of host exactly
            }
        }
        me.damageReduction = 0.5; //only until done growing
        me.isNecroMob = true
        me.g = 0.00012; //required if using this.gravity
        me.accelMag = 0.0003 * Math.sqrt(simulation.accelScale) * spawn.fasterMobs(1.2);
        me.memory = 120;
        me.leaveBody = false;
        me.isDropPowerUp = false;
        me.cycle = 0
        me.onDeath = function () {
            if (isIce) spawn.iceZone(this.position, 130, 200, this.iceDmgScale ?? this.damageScale())
        }
        me.do = function () { //grow phase only occurs for growCycles
            this.checkStatus();
            this.seePlayerCheck();
            this.cycle++
            if (this.cycle > growCycles) {
                this.damageReduction = 1.8 //take extra damage
                this.do = this.normalDo
            } else {
                const scale = 1.04; //if 120 use 1.02
                Matter.Body.scale(this, scale, scale);
                this.radius *= scale;
            }
        }
        me.normalDo = function () {
            this.gravity();
            this.checkStatus();
            this.seePlayerCheck();
            this.attraction();
        }
    },
    cellBossCulture(x, y, radius = 20, num = 5) {
        const cellID = Math.random()
        for (let i = 0; i < num; i++) {
            spawn.cellBoss(x, y, radius, cellID)
        }
    },
    cellBoss(x, y, radius = 20, cellID) {
        let me = mobs.spawn(x + Math.random(), y + Math.random(), 20, radius * (1 + 1.2 * Math.random()), "rgba(0,80,125,0.3)");
        me.tier = 3
        me.stroke = "transparent"
        me.isBoss = true;
        me.isCell = true;
        me.cellID = cellID
        me.accelMag = 0.000165 * simulation.accelScale * spawn.fasterBoss(1.2);
        me.memory = Infinity;
        me.leaveBody = false;
        me.isVerticesChange = true
        me.frictionAir = 0.012
        me.seePlayerFreq = Math.floor(11 + 7 * Math.random())
        me.seeAtDistance2 = 1400000;
        me.cellMassMax = 70
        me.collisionFilter.mask = cat.player | cat.bullet | cat.body// | cat.map
        Matter.Body.setDensity(me, 0.00012 + 0.000008 * simulation.difficulty) // normal density is 0.001
        me.damageReduction = 0.17

        me.split = function () {
            const scale = 0.45
            Matter.Body.scale(this, scale, scale);
            this.radius *= scale;
            spawn.cellBoss(this.position.x, this.position.y, this.radius, this.cellID);
            mob[mob.length - 1].health = this.health
        }
        me.onHit = function () { //run this function on hitting player
            this.health = 1;
            this.split();
        };
        me.onDamage = function (dmg) {
            if (Math.random() < 0.34 * dmg * Math.sqrt(this.mass) && this.health > dmg) this.split();
        }
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar3()
            this.seePlayerByDistOrLOS();
            this.checkStatus();
            this.attraction();

            if (this.seePlayer.recall && this.mass < this.cellMassMax) { //grow cell radius
                const scale = 1 + 0.0002 * this.cellMassMax / this.mass;
                Matter.Body.scale(this, scale, scale);
                this.radius *= scale;
            }
            if (!(simulation.cycle % this.seePlayerFreq)) { //move away from other mobs
                const repelRange = 150
                const attractRange = 700
                for (let i = 0, len = mob.length; i < len; i++) {
                    if (mob[i].isCell && mob[i].id !== this.id) {
                        const sub = Vector.sub(this.position, mob[i].position)
                        const dist = Vector.magnitude(sub)
                        if (dist < repelRange) {
                            this.force = Vector.mult(Vector.normalise(sub), this.mass * 0.002)
                        } else if (dist > attractRange) {
                            this.force = Vector.mult(Vector.normalise(sub), -this.mass * 0.003)
                        }
                    }
                }
            }
        };
        me.onDeath = function () {
            this.isCell = false;
            let count = 0 //count other cells by id
            // console.log(this.cellID)
            for (let i = 0, len = mob.length; i < len; i++) {
                if (mob[i].isCell && mob[i].cellID === this.cellID) count++
            }
            if (count < 1) { //only drop a power up if this is the last cell
                powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            } else {
                this.isDropPowerUp = false;
            }
        }
    },
    spawnerBossCulture(x, y, radius = 50, num = 8 + Math.min(20, simulation.difficulty * 0.4)) {
        tech.deathSpawnsFromBoss += 0.4
        const spawnID = Math.random()
        for (let i = 0; i < num; i++) spawn.spawnerBoss(x, y, radius, spawnID)
    },
    spawnerBoss(x, y, radius, spawnID) {
        let me = mobs.spawn(x + Math.random(), y + Math.random(), 4, radius, "rgba(255,0,70,1)") //);
        me.tier = 2
        me.isBoss = true;

        me.isSpawnBoss = true;
        me.spawnID = spawnID
        me.accelMag = 0.00022 * simulation.accelScale * spawn.fasterBoss(1.2);
        me.memory = Infinity;
        me.isVerticesChange = true
        me.frictionAir = 0.011
        me.seePlayerFreq = Math.floor(14 + 7 * Math.random())
        me.seeAtDistance2 = 200000 //1400000;
        me.stroke = "transparent"
        me.collisionFilter.mask = cat.player | cat.bullet | cat.body | cat.map //"rgba(255,60,0,0.3)"
        // Matter.Body.setDensity(me, 0.0014) // normal density is 0.001
        Matter.Body.setAngularVelocity(me, 0.12 * (Math.random() - 0.5))
        // spawn.shield(me, x, y, 1);

        me.onHit = function () { //run this function on hitting player
            this.explode(2 * this.mass);
        };
        me.damageReduction = 0.14
        me.doAwake = function () {
            // if (this.seePlayer.recall) this.healthBar2()
            //draw aura 
            ctx.beginPath();
            const vertices = this.vertices;
            ctx.moveTo(vertices[0].x, vertices[0].y);
            for (let j = 1, len = vertices.length; j < len; ++j) ctx.lineTo(vertices[j].x, vertices[j].y);
            ctx.lineTo(vertices[0].x, vertices[0].y);
            ctx.strokeStyle = `rgba(255,0,70,${0.2 + 0.4 * Math.random()})`
            ctx.lineWidth = Math.floor(5 + 30 * this.health)
            ctx.stroke();
            // ctx.strokeStyle = "rgba(255,60,0,0.1)"
            // ctx.lineWidth = 70
            // ctx.stroke();
            // this.fill = `rgba(255,0,70,${0.1 + 0.1 * Math.random()})`

            this.alwaysSeePlayer();
            this.checkStatus();
            this.attraction();

            if (!(simulation.cycle % this.seePlayerFreq)) { //move away from other mobs
                const repelRange = 40
                const attractRange = 240
                for (let i = 0, len = mob.length; i < len; i++) {
                    if (mob[i].isSpawnBoss && mob[i].id !== this.id) {
                        const sub = Vector.sub(this.position, mob[i].position)
                        const dist = Vector.magnitude(sub)
                        if (dist < repelRange) {
                            this.force = Vector.mult(Vector.normalise(sub), this.mass * 0.002)
                        } else if (dist > attractRange) {
                            this.force = Vector.mult(Vector.normalise(sub), -this.mass * 0.002)
                        }
                    }
                }
            }
        }
        me.do = function () {
            this.checkStatus();
            if (this.seePlayer.recall) {
                this.do = this.doAwake
                this.fill = `transparent`
                //awaken other spawnBosses
                for (let i = 0, len = mob.length; i < len; i++) {
                    if (mob[i].isSpawnBoss && mob[i].spawnID === this.spawnID) mob[i].seePlayer.recall = 1
                }
            }
        };
        me.onDeath = function () {
            this.isSpawnBoss = false;
            let count = 0 //count other cells by id
            // console.log(this.spawnID)
            for (let i = 0, len = mob.length; i < len; i++) {
                if (mob[i].isSpawnBoss && mob[i].spawnID === this.spawnID) count++
            }
            if (count < 1) { //only drop a power up if this is the last cell
                powerUps.spawnBossPowerUp(this.position.x, this.position.y)
                tech.deathSpawnsFromBoss -= 0.4
            } else {
                this.leaveBody = false;
                this.isDropPowerUp = false;
            }

            const spawns = tech.deathSpawns + tech.deathSpawnsFromBoss
            const len = Math.min(12, spawns * Math.ceil(Math.random() * simulation.difficulty * spawns))
            for (let i = 0; i < len; i++) {
                spawn.spawns(this.position.x + (Math.random() - 0.5) * radius * 2.5, this.position.y + (Math.random() - 0.5) * radius * 2.5, this.tier);
                Matter.Body.setVelocity(mob[mob.length - 1], {
                    x: this.velocity.x + (Math.random() - 0.5) * 10,
                    y: this.velocity.y + (Math.random() - 0.5) * 10
                });
            }

        }
    },
    connectSoftGrid(meArray, gridX, gridY, stiffness, stiffnessDiagonal, stiffnessBending) { //springs between neighbors, diagonals, and every other segment
        const link = (a, b, stiffness) => {
            consBB[consBB.length] = Constraint.create({ bodyA: meArray[a], bodyB: meArray[b], stiffness, damping: 0 });
            Composite.add(engine.world, consBB[consBB.length - 1]);
        }
        for (let row = 0; row < gridY; row++) {
            for (let col = 0; col < gridX; col++) {
                const i = row * gridX + col;
                if (col < gridX - 1) link(i, i + 1, stiffness) // horizontal (right)
                if (row < gridY - 1) link(i, i + gridX, stiffness) // vertical (down)
                if (row < gridY - 1 && col < gridX - 1) link(i, i + gridX + 1, stiffnessDiagonal) // diagonal (down-right)
                if (row < gridY - 1 && col > 0) link(i, i + gridX - 1, stiffnessDiagonal) // diagonal (down-left)
                if (col < gridX - 2) link(i, i + 2, stiffnessBending) // bending horizontal (2 right)
                if (row < gridY - 2) link(i, i + gridX * 2, stiffnessBending) // bending vertical (2 down)
            }
        }
    },
    softBossGrid(x, y, gridX, gridY, spacing, flipHead, tier, makeSegment, stiffness = 0.2, stiffnessDiagonal = 0.05, stiffnessBending = 0.1) {
        //makeSegment(col, x, y) spawns one segment, the last column is the head
        //only the first 3 columns can be damaged, killing a column unlocks the next ones
        const meArray = [];
        if (flipHead) x += spacing * gridX
        spawn.allowShields = false; //don't want shields on individual mobs
        for (let row = 0; row < gridY; row++) {
            for (let col = 0; col < gridX; col++) {
                makeSegment(col, x + col * spacing * (flipHead ? -1 : 1), y + row * spacing * (flipHead ? -1 : 1))
                const who = mob[mob.length - 1]
                if (col > 2) {
                    who.isInvulnerable = true
                    who.damageReductionMemory = who.damageReduction
                    who.damageReduction = 0
                } else {
                    who.fill = '#fff'
                }
                who.tier = tier
                who.col = col
                meArray.push(who);
            }
        }
        spawn.allowShields = true;
        spawn.connectSoftGrid(meArray, gridX, gridY, stiffness, stiffnessDiagonal, stiffnessBending)
        const heads = meArray.filter(who => who.col === gridX - 1)
        for (const who of meArray) if (who.col !== gridX - 1) who.heads = heads //segments are aware while a head is, see softSegmentAwareness()
        return meArray
    },
    softSegmentAwareness(who) { //body and wing segments can't see, they're aware while a living head of their boss is, so flanking works on them while the heads sleep
        let recall = 0
        let isHeadAlive = false
        for (let i = 0; i < who.heads.length; i++) {
            if (who.heads[i].alive) {
                isHeadAlive = true
                if (who.heads[i].seePlayer.recall > recall) recall = who.heads[i].seePlayer.recall
            }
        }
        if (isHeadAlive) who.seePlayer.recall = recall //after the heads die, decaying segments use alwaysSeePlayer
    },
    centipedeBoss(x, y, radius = 20, gridX = 16, gridY = 2, flipHead = false) {
        const softID = Math.random();
        spawn.softBossGrid(x, y, gridX, gridY, 24 + radius, flipHead, 1, (col, x, y) => {
            if (col === gridX - 1) {
                spawn.softStinger(x, y, radius, softID);
                mob[mob.length - 1].accelMag = 0.005 * spawn.fasterBoss(1.2) //faster mobs only speeds up the head, the body is dragged behind it
            } else {
                spawn.softBody(x, y, radius, softID);
            }
        })
    },
    caterpillarBoss(x, y, radius = 22, gridX = 14, gridY = 2, flipHead = false) {
        const softID = Math.random();
        spawn.softBossGrid(x, y, gridX, gridY, 40, flipHead, 2, (col, x, y) => {
            if (col === gridX - 1) {
                spawn.softSlicer(x, y, radius, softID);
                mob[mob.length - 1].accelMag = 0.0013 * spawn.fasterBoss(1.2); //faster mobs only speeds up the head, the body is dragged behind it
            } else {
                spawn.softBody(x, y, radius, softID);
                mob[mob.length - 1].damageReduction = 0.11
            }
        })
    },
    mayflyBoss(x, y, radius = 15, gridX = 35, gridY = 2, flipHead = false) {
        const softID = Math.random();
        const spacing = 30
        const meArray = spawn.softBossGrid(x, y, gridX, gridY, spacing, flipHead, 2, (col, x, y) => {
            if (col === gridX - 1) {
                spawn.softSlicer(x, y, radius, softID);
                mob[mob.length - 1].swordRadiusMax = 400
                mob[mob.length - 1].swordRadiusGrowRateInitial = 1.09
                mob[mob.length - 1].accelMag = 0.0008 * spawn.fasterBoss(1.2); //faster mobs only speeds up the head, the body is dragged behind it
            } else if (col === gridX - 6 || col === 3) {
                spawn.softFlutter(x, y, radius, softID);
                mob[mob.length - 1].damageReduction = 0.18
            } else {
                spawn.softBody(x, y, radius, softID);
                mob[mob.length - 1].damageReduction = 0.12
                Matter.Body.setDensity(mob[mob.length - 1], 0.0002);
            }
        }, 0.6, 0.15, 0.3)
        //organize boss into a circle
        const ringRadius = (gridX * spacing) / (2 * Math.PI);
        for (let row = 0; row < gridY; row++) {
            for (let col = 0; col < gridX; col++) {
                const angle = (col / gridX) * 2 * Math.PI;
                const currentRadius = ringRadius + (row * spacing);
                Matter.Body.setPosition(meArray[row * gridX + col], { x: x + Math.cos(angle) * currentRadius, y: y + Math.sin(angle) * currentRadius });
            }
        }
    },
    myriapodsBoss(where, radius = 18, gridX = 14, gridY = 2) {
        const softID = Math.random(); //shared by the heads, each body segment gets its own id so it doesn't count toward the boss
        const spacing = 1.6 * radius
        spawn.allowShields = false; //don't want shields on individual mobs
        for (let i = 0; i < where.length; i++) {
            const meArray = [];
            for (let row = 0; row < gridY; row++) {
                for (let col = 0; col < gridX; col++) {
                    const spawnX = where[i].x + col * spacing
                    const spawnY = where[i].y + row * spacing
                    if (col === gridX - 1) {
                        spawn.softSlicer(spawnX, spawnY, radius, softID);
                        mob[mob.length - 1].damageReduction = 0.1471
                        mob[mob.length - 1].accelMag = 0.0013 * spawn.fasterBoss(1.2); //faster mobs only speeds up the head, the body is dragged behind it
                    } else {
                        spawn.softBody(spawnX, spawnY, radius, Math.random());
                        mob[mob.length - 1].damageReduction = 0.1324
                        mob[mob.length - 1].isInvulnerable = false
                        mob[mob.length - 1].onDeath = function () { }
                    }
                    mob[mob.length - 1].tier = 3
                    mob[mob.length - 1].col = col
                    meArray.push(mob[mob.length - 1]);
                }
            }
            spawn.connectSoftGrid(meArray, gridX, gridY, 0.2, 0.05, 0.1)
        }
        spawn.allowShields = true;
    },
    larvaBoss(x, y, radius = 10, gridX = 17, gridY = 2, flipHead = false) {
        const softID = Math.random();
        spawn.softBossGrid(x, y, gridX, gridY, 25, flipHead, 3, (col, x, y) => {
            if (col === gridX - 1) {
                spawn.softStinger(x, y, radius, softID);
                mob[mob.length - 1].damageReduction = 0.1529
                mob[mob.length - 1].accelMag = 0.0025 * spawn.fasterBoss(1.2) //faster mobs only speeds up the head, the body is dragged behind it
            } else {
                spawn.softBody(x, y, radius, softID);
                mob[mob.length - 1].damageReduction = 0.1765
            }
        })
    },
    wormSetup(me, radius) { //shared by roundworm bosses: a protective ring of invulnerable soft segments that regrows after each phase
        me.softID = Math.random();
        me.isBoss = true;
        me.isSoftBoss = false;
        me.startingDamageReduction = me.damageReduction
        me.isInvulnerable = false
        me.nextHealthThreshold = 0.75
        me.invulnerableCount = 0
        me.frictionStatic = 0;
        me.friction = 0;
        me.frictionAir = 0;
        me.restitution = 1
        me.segmentNumber = 20
        me.ringRadius = 100
        me.ring = function (num, ringRadius) {
            const stiffness = 1;
            const damping = 0;
            spawn.allowShields = false; //don't want shields on individual mobs
            const angleToPlayer = Math.atan2(player.position.y - this.position.y, player.position.x - this.position.x);
            const centerX = this.position.x + ringRadius * Math.cos(angleToPlayer);
            const centerY = this.position.y + ringRadius * Math.sin(angleToPlayer);
            const headAngleOnCircle = angleToPlayer + Math.PI;
            for (let i = 1; i < num; i++) {
                const currentAngle = headAngleOnCircle + (i / num) * 2 * Math.PI;
                spawn.softBody(centerX + ringRadius * Math.cos(currentAngle), centerY + ringRadius * Math.sin(currentAngle), radius, this.softID);
                const who = mob[mob.length - 1]
                who.isInvulnerable = true
                who.damageReduction = 0
                who.collisionFilter.mask = cat.player | cat.bullet | cat.body
                Matter.Body.setVelocity(who, Vector.mult(Vector.rotate({ x: 1, y: 0 }, Math.random() * 6.28), 30)) //some random motion to make it look more alive
            }
            spawn.allowShields = true;
            spawn.constrain2AdjacentMobs(num - 1, stiffness, true, damping); //loop mobs together
            for (const who of [mob[mob.length - 1], mob[mob.length - 2], mob[mob.length - num + 1], mob[mob.length - num + 2]]) { //attach the ring ends to the head
                consBB[consBB.length] = Constraint.create({ bodyA: this, bodyB: who, stiffness, damping });
                Composite.add(engine.world, consBB[consBB.length - 1]);
            }
        }
        me.killRing = function () {
            for (let i = 0, len = mob.length; i < len; i++) {
                if (mob[i].isSoftBoss && mob[i].softID === this.softID) {
                    mob[i].isDropPowerUp = false;
                    mob[i].onDeath = () => { }
                    mob[i].death()
                }
            }
        }
        me.enterPhase = function (cycles) { //returns true if a health threshold was crossed
            if (this.health < this.nextHealthThreshold && this.alive) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4
                this.invulnerableCount = cycles
                this.isInvulnerable = true
                this.damageReduction = 0
                this.killRing()
                return true
            }
            return false
        }
        me.phase = function (drag, extraSegments, extraRadius) { //run while invulnerable, regrow a bigger ring at the end
            Matter.Body.setVelocity(this, Vector.mult(this.velocity, drag)) //it goes too fast when it has no ring
            this.invulnerableCount--
            if (this.invulnerableCount < 0) {
                this.isInvulnerable = false
                this.damageReduction = this.startingDamageReduction
                const t = this.nextHealthThreshold //lower health grows a bigger ring
                this.ring(this.segmentNumber + extraSegments - Math.floor(extraSegments * t), this.ringRadius + Math.floor(extraRadius - extraRadius * t))
            }
            this.drawPhaseOutline()
            //show where the ring of mobs will probably spawn
            const size = 150 + 100 * Math.random()
            const where = Vector.add(this.position, Vector.mult(Vector.normalise(Vector.sub(m.pos, this.position)), size))
            ctx.strokeStyle = "rgba(255,255,255,0.3)"
            ctx.lineWidth = radius
            ctx.beginPath();
            ctx.arc(where.x, where.y, size, 0, 2 * Math.PI);
            ctx.stroke();
        }
        me.onDeath = function () {
            this.killRing()
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        }
        me.ring(me.segmentNumber, me.ringRadius)
    },
    roundwormBoss(x, y) {
        const radius = 14
        const color = "#5bc"
        let me = mobs.spawn(x, y, 7, radius + 6, color);
        me.tier = 1
        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        Matter.Body.setDensity(me, 0.002); //extra dense //normal is 0.001 //makes effective life much larger  and damage on collision
        me.damageReduction = 0.07  //normal is 1,  most bosses have 0.25
        me.speedScale = spawn.fasterBoss(1.2) //faster mobs
        me.accelMag = 0.004 * me.speedScale;
        me.fireDir = { x: 0, y: 0 }
        spawn.wormSetup(me, radius)
        me.onDamage = function () {
            if (this.enterPhase(90)) this.accelMag = -Math.abs(this.accelMag) //back away while the ring regrows
        }
        me.do = function () {
            this.seePlayerByHistory()
            this.checkStatus();
            if (this.seePlayer.recall) {
                this.healthBar1()
                this.thrustTowardPlayer(0.00002 * this.speedScale) //turns faster when it moves faster, so it doesn't swing wide
                this.frictionAir = 0.11
                if (this.distanceToPlayer() < 2000) this.stingerBeam(color, 350 - 70 * Math.random(), 0.003 * this.damageScale())
            }
            if (this.isPhaseInvulnerable) {
                this.phase(0.5, 30, 200)
                if (!this.isPhaseInvulnerable) this.accelMag = Math.abs(this.accelMag)
            }
        };
    },
    roundwormBoss2(x, y) { //flies circles around the player like a lasso, bites its own tail to close the loop, then tightens it
        //only one end can be hurt, the tail while the loop is open, and the head while it's closed
        const radius = 13
        const color = "#e90"
        const linkLength = 36
        const softID = Math.random()
        const clamp = (value, limit) => Math.max(-limit, Math.min(limit, value))
        const steer = (who, velocity, gain) => { //accelerate towards a velocity
            const a = gain * who.mass / simulation.delta ** 2
            who.force.x += (velocity.x - who.velocity.x) * a
            who.force.y += (velocity.y - who.velocity.y) * a
        }
        const turn = (who, direction) => {
            const diff = Math.atan2(direction.y, direction.x) - who.angle
            Matter.Body.setAngularVelocity(who, 0.2 * Math.atan2(Math.sin(diff), Math.cos(diff)))
        }
        const spawnEnd = () => {
            const who = mobs.spawn(x, y, 7, radius + 6, color);
            who.tier = 2
            who.isBoss = true;
            who.softID = softID //hitting any segment wakes up both ends
            who.vertices = Matter.Vertices.rotate(who.vertices, Math.PI, who.position); //make the pointy side of triangle the front
            Matter.Body.setDensity(who, 0.002); //extra dense //normal is 0.001 //makes effective life much larger  and damage on collision
            who.frictionStatic = 0;
            who.friction = 0;
            who.frictionAir = 0.02;
            return who
        }
        const me = spawnEnd()
        const tail = spawnEnd()
        me.memory = 600 //long enough to burrow to a player that got away
        tail.isDropPowerUp = false
        tail.leaveBody = false
        tail.collisionFilter.mask = cat.player | cat.bullet | cat.body

        //the body
        me.segments = [] //from the head to the tail, without either end
        me.links = []
        const link = (bodyA, bodyB) => {
            const constraint = Constraint.create({ bodyA, bodyB, stiffness: 0.9, damping: 0.05, length: linkLength });
            consBB.push(constraint)
            Composite.add(engine.world, constraint);
            return constraint
        }
        const addSegment = where => { //between the last segment and the tail
            spawn.softBody(where.x, where.y, radius, softID)
            const who = mob[mob.length - 1]
            who.tier = 2
            who.madeBy = "roundwormBoss2"
            who.isInvulnerable = true
            who.damageReduction = 0
            who.isBadTarget = true
            who.damageScale = () => 0.5 * me.damageScale() //the player gets wrapped up, so many segments can touch them
            who.frictionAir = 0.02
            who.collisionFilter.mask = cat.player | cat.bullet | cat.body
            who.onDeath = () => { }
            me.segments.push(who)
            me.links[me.links.length - 1].bodyB = who
            me.links.push(link(who, tail))
        }
        const loopRadius = () => linkLength * (me.segments.length + 2) / (2 * Math.PI) //when the head is holding the tail
        me.links.push(link(me, tail))
        const startCount = 24
        const startRadius = linkLength * (startCount + 2) / (2 * Math.PI)
        const startPosition = i => { //curled up above the head
            const angle = Math.PI / 2 + 2 * Math.PI * i / (startCount + 2)
            return { x: x + startRadius * Math.cos(angle), y: y - startRadius + startRadius * Math.sin(angle) }
        }
        for (let i = 1; i <= startCount; i++) addSegment(startPosition(i))
        Matter.Body.setPosition(tail, startPosition(startCount + 1))

        //both ends share health
        me.damageReduction = 0.07 //normal is 1,  most bosses have 0.25
        tail.damageReduction = 0
        me.startingDamageReduction = me.damageReduction
        me.nextHealthThreshold = Math.floor(Math.max(0, me.health - 1e-6) * 4) / 4
        me.sharedHealth = me.health
        me.shareHealth = function () { //add up what happened to each end since last time
            const headDelta = this.health - this.sharedHealth
            const tailDelta = tail.health - this.sharedHealth
            const delta = headDelta > 0 && tailDelta > 0 ? Math.max(headDelta, tailDelta) : headDelta + tailDelta //don't double-heal when a constraint heals both ends
            this.sharedHealth = this.health = tail.health = Math.min(1, this.sharedHealth + delta)
        }
        me.expose = function (end) { //the end that can be hurt has color, armor is white like the body
            for (const who of [this, tail]) {
                if (!who.isInvulnerable && who.damageReduction > 0) this.startingDamageReduction = who.damageReduction //keep regression or other multipliers across phase swaps
            }
            for (const who of [this, tail]) {
                who.isInvulnerable = who !== end
                who.damageReduction = who === end ? this.startingDamageReduction : 0
                who.isBadTarget = who !== end
                who.fill = who === end ? color : "#fff"
            }
        }
        me.onDamage = function () {
            this.shareHealth()
            if (this.health < this.nextHealthThreshold && this.alive) {
                this.health = tail.health = this.sharedHealth = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4
                this.release()
                this.expose(null)
                this.mode = this.growLonger
            }
        }
        tail.onDamage = function () {
            me.onDamage()
            if (me.health < 0.01 && me.alive) me.death()
        }
        me.onDeath = function () {
            this.isUnraveled = true
            for (const who of this.segments) if (who.alive) who.death()
            if (tail.alive) tail.death()
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        }
        tail.onDeath = function () { if (!me.isUnraveled) me.death() }

        //movement
        me.speedScale = spawn.fasterBoss(1.2) //faster mobs
        me.speedGoal = () => me.speedScale * 2 * Math.PI * loopRadius() / 75 //a longer worm is faster, so its loops always take the same time to close
        me.count = 0
        me.grip = 1 //1 is a loose loop, smaller is tighter
        me.spin = 1
        me.center = { x, y }
        me.onLevelFlip = function (axis, offset) {
            this.center[axis] = -this.center[axis] + offset
            this.spin *= -1
            if (this.sway) this.sway *= -1
            if (typeof this.holdAngle === "number") this.holdAngle = axis === "x" ? Math.PI - this.holdAngle : -this.holdAngle
        }
        me.bite = null //constraint from the head to the tail
        me.follow = function () { //each segment crawls towards the one in front of it
            const speed = this.speedGoal()
            let front = this
            for (const who of [...this.segments, tail]) {
                const sub = Vector.sub(front.position, who.position)
                const length = Vector.magnitude(sub)
                if (length > 0) steer(who, Vector.mult(sub, Math.min(speed, this.speed + 1) / length), 0.1)
                front = who
            }
        }
        me.moveCenter = function (limit) { //slower than the player, so they can outrun it
            const sub = Vector.sub(this.playerTarget(), this.center)
            const distance = Vector.magnitude(sub)
            this.center = Vector.add(this.center, Vector.mult(sub, Math.min(1, limit / (distance || 1))))
        }
        me.setLinks = function () {
            for (const who of this.links) who.length = linkLength * this.grip
            if (this.bite) this.bite.length = linkLength * this.grip
        }
        me.release = function () { //open the loop
            if (this.bite) {
                Composite.remove(engine.world, this.bite)
                const index = consBB.indexOf(this.bite)
                if (index !== -1) consBB.splice(index, 1)
                this.bite = null
            }
            this.count = 0
            this.expose(tail)
            this.mode = this.circle
        }
        me.hover = function () { //sway back and forth over the player
            if (this.grip < 1) {
                this.grip = Math.min(1, this.grip + 0.02)
                this.setLinks()
            }
            const target = this.seePlayer.position
            const up = Vector.rotate(m.toWorld(0, -1), 1.1 * Math.sin(this.count * 0.025))
            const goal = this.isClearShot ? Vector.add(target, Vector.mult(up, 2.4 * loopRadius())) : target
            steer(this, Vector.mult(Vector.normalise(Vector.sub(goal, this.position)), this.speedGoal()), 0.12)
            turn(this, this.velocity)
            this.follow()
        }
        me.circle = function () { //wait for a chance to throw, with the tail exposed
            if (!this.seePlayer.recall) {
                this.count = 0
                return
            }
            this.count++
            if (!(this.count % 10)) { //the ray also hits the wall the head is inside of
                this.isClearShot = !Matter.Query.rayAny(map, this.position, this.playerTarget())
                if (this.isClearShot) this.collisionFilter.mask |= cat.map
                else if (this.count > 60) this.collisionFilter.mask &= ~cat.map //burrow to the player
            }
            this.hover()
            if (this.count > 180 && this.isClearShot && this.distanceToPlayer() < 800) {
                this.count = 0
                this.wrapped = 0
                this.center = { x: this.playerTarget().x, y: this.playerTarget().y }
                this.spin = Vector.cross(Vector.sub(this.position, this.center), this.velocity) > 0 ? 1 : -1
                this.collisionFilter.mask &= ~cat.map //the body goes through walls, so the head has to follow the whole loop
                this.mode = this.throw
            }
        }
        me.throw = function () { //fly once around the player, the gap between the head and the tail is the way out
            this.count++
            this.moveCenter(3)
            const size = loopRadius()
            const speed = this.speedGoal()
            const sub = Vector.sub(this.position, this.center)
            const distance = Vector.magnitude(sub) || 1
            const out = Vector.div(sub, distance)
            const around = { x: -out.y * this.spin, y: out.x * this.spin }
            if (distance < 1.25 * size) this.wrapped += Math.max(0, Vector.dot(this.velocity, around)) / distance
            const toTail = Vector.sub(tail.position, this.position)
            const tailDistance = Vector.magnitude(toTail)
            const isReaching = this.wrapped > 4.5 && tailDistance < 200
            if (isReaching) { //the ends reach for each other
                steer(tail, Vector.mult(toTail, -speed / (tailDistance || 1)), 0.4)
                steer(this, Vector.mult(toTail, speed / (tailDistance || 1)), 0.4)
            } else {
                const outward = clamp(0.2 * (size - distance), speed)
                steer(this, Vector.add(Vector.mult(out, outward), Vector.mult(around, Math.sqrt(speed * speed - outward * outward))), 0.4)
            }
            turn(this, this.velocity)
            this.follow()
            for (const who of [...this.segments, tail]) { //wrap around the outside of the loop
                const sub = Vector.sub(who.position, this.center)
                const distance = Vector.magnitude(sub) || 1
                const outward = 0.15 * (size - distance) - Vector.dot(sub, who.velocity) / distance
                if (distance < size && outward > 0) {
                    const push = 0.4 * outward * who.mass / simulation.delta ** 2 / distance
                    who.force.x += sub.x * push
                    who.force.y += sub.y * push
                }
            }
            this.stingerBeam(color, 90 + 30 * Math.random(), 0.0015 * this.damageScale())
            if (isReaching && tailDistance < 1.6 * linkLength) {
                if (Vector.magnitude(Vector.sub(player.position, this.center)) < size) {
                    this.bite = link(this, tail)
                    this.count = 0
                    this.holdAngle = Math.atan2(sub.y, sub.x)
                    this.sway = this.spin
                    this.expose(this)
                    this.mode = this.hold
                } else {
                    this.release()
                }
            } else if (this.count > 260 || !this.seePlayer.recall) {
                this.release()
            }
        }
        me.hold = function () { //squeeze the player with the head exposed, only the next health threshold opens the loop
            this.count++
            this.moveCenter(3)
            const size = loopRadius()
            if (!this.isStunned) {
                const minGrip = Math.min(1, 95 * player.scale / size)
                this.grip = Math.max(minGrip, this.grip - (1 - minGrip) / 60)
                this.stingerBeam(color, 85 + 25 * Math.random(), 0.0015 * this.damageScale())
            }
            this.setLinks()
            //the head slides along the loop, and turns back before it goes inside a wall
            const spot = (angle, r) => ({ x: this.center.x + r * Math.cos(angle), y: this.center.y + r * Math.sin(angle) })
            if (!(this.count % 10)) {
                const isBlocked = angle => Matter.Query.rayAny(map, this.center, spot(angle, size * this.grip))
                this.isInWall = isBlocked(this.holdAngle)
                if (!this.isInWall && isBlocked(this.holdAngle + 0.35 * this.sway)) this.sway *= -1
            }
            this.holdAngle += (this.isInWall ? 0.04 : 0.01) * this.speedScale * this.sway //hurry out of walls, they block the ray
            const around = [this, ...this.segments, tail]
            const step = this.spin * 2 * Math.PI / around.length
            for (let i = 0; i < around.length; i++) {
                const sub = Vector.sub(spot(this.holdAngle - i * step, size * this.grip), around[i].position)
                steer(around[i], { x: clamp(0.2 * sub.x, 15), y: clamp(0.2 * sub.y, 15) }, 0.25)
            }
            turn(this, Vector.sub(this.playerTarget(), this.position))
            if (Vector.magnitude(Vector.sub(player.position, this.center)) > size * this.grip + 30) this.release() //teleported out
        }
        me.growLonger = function () { //fly off and get longer while immune
            this.count++
            if (!(this.count % 20)) addSegment(tail.position)
            this.hover()
            if (this.count > 90) this.release()
        }
        tail.do = function () {
            this.checkStatus()
            const last = me.segments[me.segments.length - 1]
            turn(this, Vector.sub(this.position, last.position))
            if (this.isPhaseInvulnerable) this.drawPhaseOutline(6)
            else if (me.seePlayer.recall) this.healthBar2()
        }
        me.do = function () {
            this.seePlayerByHistory()
            this.checkStatus();
            this.shareHealth() //for changes that aren't damage, like regeneration
            this.mode()
            if (this.isPhaseInvulnerable) this.drawPhaseOutline(6)
            else if (this.seePlayer.recall) this.healthBar2()
        };
        me.release()
    },
    roundwormBoss4(x, y) {
        const radius = 16
        let me = mobs.spawn(x, y, 5, radius + 6, "rgba(182, 99, 124, 1)");
        me.tier = 4
        me.memory = 420
        Matter.Body.setDensity(me, 0.002); //extra dense //normal is 0.001 //makes effective life much larger  and damage on collision
        me.damageReduction = 0.1  //normal is 1,  most bosses have 0.25
        me.accelMag = 0.002 * spawn.fasterBoss(1.2) ** 2; //faster mobs, squared because it has no air friction, so its speed only goes up with the square root of its push
        spawn.wormSetup(me, radius)
        me.onDamage = function () { this.enterPhase(120) }
        me.do = function () {
            this.seePlayerByHistory()
            this.checkStatus();
            if (this.seePlayer.recall) this.healthBar4()
            const target = this.playerTarget()
            if ((!m.isCloak || this.seePlayer.recall) && Vector.magnitude(Vector.sub(target, this.position)) < 500) {
                if (!this.isSlashing && m.immuneCycle < m.cycle && !Matter.Query.rayAny(map, this.position, target)) this.sword = this.swordWaiting
            }
            this.attraction();
            this.sword() //does various things depending on what stage of the sword swing
            if (this.isPhaseInvulnerable) this.phase(0.93, 40, 266)
        };
        me.cd = Infinity;
        me.cycle = 0;
        me.swordVertex = 1
        me.swordRadiusInitial = radius / 2;
        me.swordRadius = me.swordRadiusInitial;
        me.swordRadiusMax = 580
        me.swordRadiusGrowRateInitial = 1.1
        me.swordRadiusGrowRate = me.swordRadiusGrowRateInitial
        me.isSlashing = false;
        me.swordDamage = 0.02 * me.damageScale()
        me.laserAngle = 3 * Math.PI / 5
        me.sword = () => { } //base function that changes during different aspects of the sword swing
    },
    flipPenroseGroups(axis, offset = 0) { //mirrors every Penrose boss with the map, called by mobs.flipIdlePositions()
        if (!spawn.penroseGroups) return
        for (let i = 0; i < spawn.penroseGroups.length; i++) spawn.penroseGroups[i].flip(axis, offset)
    },
    penroseBoss2(x, y) { //50% more tiles, smaller tiles, regenerates every 3s, can grow up to 4x per group
        return spawn.penroseBoss(x, y, {
            tier: 2,
            tileCount: 24,
            maxGroupTiles: 96,
            edgeLen: 48,
            regenCycles: 180, //3 seconds at 60 cycles/sec
            damageReduction: 0.0875,
            healthBar: "healthBar2",
            thickFill: "rgb(60, 185, 225)",
            thinFill: "rgb(55, 95, 195)",
            stroke: "#0a1a35",
            accentRgb: "100, 220, 255",
            moveSpeed: 9.1,
            mobName: "penroseBoss2",
        });
    },
    penroseBoss4(x, y) { //2x tiles, smaller again to maneuver, regenerates every 1s, can grow up to 4x per group
        return spawn.penroseBoss(x, y, {
            tier: 4,
            tileCount: 32,
            maxGroupTiles: 128,
            edgeLen: 40,
            regenCycles: 60, //1 second at 60 cycles/sec
            damageReduction: 0.1133,
            healthBar: "healthBar4",
            thickFill: "rgb(170, 70, 255)",
            thinFill: "rgb(255, 55, 150)",
            stroke: "#24082a",
            accentRgb: "255, 120, 210",
            moveSpeed: 10.8,
            mobName: "penroseBoss4",
        });
    },
    penroseBoss(x, y, options = {}) { //a rigid Penrose P3 rhomb tiling made of individual tile mobs; kill every tile to defeat it before missing tiles regenerate, and disconnected pieces drift and regenerate independently
        const o = Object.assign({
            tier: 1,
            tileCount: 16,
            maxGroupTiles: 32,
            edgeLen: 58,
            regenCycles: 240, //4 seconds at 60 cycles/sec
            regenSlowStart: 50, //regrowth slows once the whole boss, every piece added together, has more tiles than this
            regenSlowStep: 30, //each this many tiles past regenSlowStart adds another regenCycles to the wait: 2x as long at 80, 3x at 110
            regenWeaken: 0.06, //each regrown tile takes this much more damage than the one before: the 1st takes 1.06x, the 17th 2x, the 50th 4x, counted across every piece
            damageReduction: 0.0986,
            healthBar: "healthBar1",
            thickFill: "rgb(235, 165, 50)",
            thinFill: "rgb(200, 95, 55)",
            stroke: "#2a1808",
            accentRgb: "255, 190, 60",
            moveSpeed: 7.6,
            mobName: "penroseBoss",
        }, options);

        // Install a single afterUpdate hook per engine so every Penrose group snaps rigidly BEFORE mobs.draw() renders it
        if (!spawn.penroseGroups) spawn.penroseGroups = [];
        if (spawn.penroseSyncEngine !== engine) {
            spawn.penroseSyncEngine = engine;
            Matter.Events.on(engine, "afterUpdate", function () {
                for (let i = spawn.penroseGroups.length - 1; i >= 0; i--) {
                    const g = spawn.penroseGroups[i];
                    if (g.onLevel !== level.onLevel || mob.length === 0 || !g.syncAfterPhysics()) {
                        g.destroyHull();
                        spawn.penroseGroups.splice(i, 1);
                    }
                }
            });
        }

        // Generate a random connected P3 Penrose rhomb blueprint via Robinson triangle subdivision
        const PHI = (1 + Math.sqrt(5)) / 2;
        const subIters = o.maxGroupTiles > 64 ? 5 : 4;
        const startR = o.edgeLen * Math.pow(PHI, subIters);
        let tris = [];
        for (let i = 0; i < 10; i++) {
            const a1 = (2 * i - 1) * Math.PI / 10;
            const a2 = (2 * i + 1) * Math.PI / 10;
            const A = { x: 0, y: 0 };
            const B = { x: Math.cos(a1) * startR, y: Math.sin(a1) * startR };
            const C = { x: Math.cos(a2) * startR, y: Math.sin(a2) * startR };
            tris.push(i % 2 === 0 ? { t: 0, A, B, C } : { t: 0, A, B: C, C: B });
        }
        const lerpPt = (u, v, frac) => ({ x: u.x + (v.x - u.x) * frac, y: u.y + (v.y - u.y) * frac });
        for (let iter = 0; iter < subIters; iter++) {
            const next = [];
            for (let i = 0; i < tris.length; i++) {
                const tri = tris[i];
                if (tri.t === 0) {
                    const P = lerpPt(tri.A, tri.B, 1 / PHI);
                    next.push({ t: 0, A: tri.C, B: P, C: tri.B });
                    next.push({ t: 1, A: P, B: tri.C, C: tri.A });
                } else {
                    const Q = lerpPt(tri.B, tri.A, 1 / PHI);
                    const R = lerpPt(tri.B, tri.C, 1 / PHI);
                    next.push({ t: 1, A: R, B: tri.C, C: tri.A });
                    next.push({ t: 1, A: Q, B: R, C: tri.B });
                    next.push({ t: 0, A: R, B: Q, C: tri.A });
                }
            }
            tris = next;
        }
        const keyPt = p => Math.round(p.x * 20) + "," + Math.round(p.y * 20);
        const keyEdge = (p, q) => {
            const a = keyPt(p);
            const b = keyPt(q);
            return a < b ? a + "|" + b : b + "|" + a;
        };
        const byBase = new Map();
        const rhombs = [];
        for (let i = 0; i < tris.length; i++) {
            const tri = tris[i];
            const k = keyEdge(tri.B, tri.C);
            const other = byBase.get(k);
            if (other && other.t === tri.t) {
                byBase.delete(k);
                const verts = [tri.A, tri.B, other.A, tri.C];
                const cx = (verts[0].x + verts[1].x + verts[2].x + verts[3].x) * 0.25;
                const cy = (verts[0].y + verts[1].y + verts[2].y + verts[3].y) * 0.25;
                rhombs.push({ type: tri.t === 0 ? "thin" : "thick", cx, cy, verts, adj: [] });
            } else {
                byBase.set(k, tri);
            }
        }
        // Build edge-adjacency between rhombs
        const bySide = new Map();
        for (let i = 0; i < rhombs.length; i++) {
            const v = rhombs[i].verts;
            for (let e = 0; e < 4; e++) {
                const k = keyEdge(v[e], v[(e + 1) % 4]);
                const prev = bySide.get(k);
                if (prev !== undefined) {
                    rhombs[i].adj.push(prev);
                    rhombs[prev].adj.push(i);
                } else {
                    bySide.set(k, i);
                }
            }
        }
        // Pick a random interior seed rhomb and grow a compact, organic connected patch of tileCount tiles
        const interior = [];
        const maxSeedDist = startR * 0.45;
        for (let i = 0; i < rhombs.length; i++) {
            if (Math.hypot(rhombs[i].cx, rhombs[i].cy) < maxSeedDist && rhombs[i].adj.length === 4) interior.push(i);
        }
        const seedIdx = interior.length ? interior[Math.floor(Math.random() * interior.length)] : 0;
        const seedRhomb = rhombs[seedIdx];
        const chosenSet = new Set([seedIdx]);
        const chosenList = [seedIdx];
        const frontier = new Set(seedRhomb.adj);
        const targetCount = rhombs.length; //the whole patch, far more slots than maxGroupTiles, so a piece that's boxed in on one side by the map or by another piece still has room to grow on the other
        while (chosenList.length < targetCount && frontier.size > 0) {
            let bestIdx = -1;
            let bestScore = Infinity;
            for (const cand of frontier) {
                const r = rhombs[cand];
                let adjChosen = 0;
                for (let k = 0; k < r.adj.length; k++) {
                    if (chosenSet.has(r.adj[k])) adjChosen++;
                }
                const dist = Math.hypot(r.cx - seedRhomb.cx, r.cy - seedRhomb.cy);
                const score = dist - adjChosen * o.edgeLen * 0.45 + (Math.random() - 0.5) * o.edgeLen * 2.0;
                if (score < bestScore) {
                    bestScore = score;
                    bestIdx = cand;
                }
            }
            if (bestIdx === -1) break;
            frontier.delete(bestIdx);
            chosenSet.add(bestIdx);
            chosenList.push(bestIdx);
            for (let k = 0; k < rhombs[bestIdx].adj.length; k++) {
                const nb = rhombs[bestIdx].adj[k];
                if (!chosenSet.has(nb)) frontier.add(nb);
            }
        }
        // Center on the initial spawned tiles at (0, 0)
        const initialCount = Math.min(o.tileCount, chosenList.length);
        let meanX = 0;
        let meanY = 0;
        for (let i = 0; i < initialCount; i++) {
            meanX += rhombs[chosenList[i]].cx;
            meanY += rhombs[chosenList[i]].cy;
        }
        meanX /= initialCount;
        meanY /= initialCount;

        const oldToSlot = new Map();
        for (let i = 0; i < chosenList.length; i++) oldToSlot.set(chosenList[i], i);

        const slots = chosenList.map((rIdx, sIdx) => {
            const r = rhombs[rIdx];
            const localCenter = { x: r.cx - meanX, y: r.cy - meanY };
            const localVerts = Matter.Vertices.clockwiseSort(r.verts.map(p => ({ x: p.x - r.cx, y: p.y - r.cy })));
            const neighbors = [];
            for (let k = 0; k < r.adj.length; k++) {
                const mapped = oldToSlot.get(r.adj[k]);
                if (mapped !== undefined) neighbors.push(mapped);
            }
            return { index: sIdx, type: r.type, localCenter, localVerts, neighbors, mob: null, spawnX: 0 };
        });

        const speedScale = spawn.fasterBoss(1.2);
        const bossID = Math.random();
        let regrownTiles = 0; //how many tiles this boss has regrown, across every piece

        const createGroup = (groupPos, groupVel, groupAngle, groupSlots, flippedChecked = false) => {
            const group = {
                bossID,
                onLevel: level.onLevel,
                pos: { x: groupPos.x, y: groupPos.y },
                vel: { x: groupVel.x, y: groupVel.y },
                angle: groupAngle,
                slots: groupSlots,
                maxRadius: o.edgeLen, //how far its living tiles reach from the middle of its hull, set in rebuildHull()
                hull: null,
                hullBaseAngle: groupAngle,
                hullSlots: [],
                frozenPos: null,
                frozenAngle: 0,
                regenTimer: 0,
                regenSlot: null,
                seePlayer: { yes: false, recall: 0, position: { x: groupPos.x, y: groupPos.y } },
                lastStepCycle: -1,
                flippedChecked,
                activity: 1,
                mobName: o.mobName,
            };

            const getLiving = () => {
                const living = [];
                for (let i = 0; i < group.slots.length; i++) {
                    const s = group.slots[i];
                    if (s.mob && s.mob.alive && s.mob.isPenroseTile) living.push(s);
                }
                return living;
            };

            const slotWorldPos = (slot, angle) => {
                const cos = Math.cos(angle);
                const sin = Math.sin(angle);
                return {
                    x: group.pos.x + slot.localCenter.x * cos - slot.localCenter.y * sin,
                    y: group.pos.y + slot.localCenter.x * sin + slot.localCenter.y * cos,
                };
            };

            //everything a new tile can't appear on top of: the map, blocks, the player, and other mobs, including other pieces of this boss
            group.obstacles = function () {
                const list = [];
                const reach = 2.5 * o.edgeLen; //a new tile touches a living one, so only things this close to the hull can be in its way, which keeps checking every open slot cheap
                const hull = group.hull;
                const isNear = who => !hull || (who.bounds.max.x > hull.bounds.min.x - reach && who.bounds.min.x < hull.bounds.max.x + reach && who.bounds.max.y > hull.bounds.min.y - reach && who.bounds.min.y < hull.bounds.max.y + reach);
                if (isNear(player)) list.push(player);
                for (let i = 0; i < map.length; i++) {
                    if (!map[i].isSensor && (map[i].collisionFilter.mask & cat.mob) && isNear(map[i])) list.push(map[i]);
                }
                for (let i = 0; i < body.length; i++) {
                    if (isNear(body[i])) list.push(body[i]);
                }
                for (let i = 0; i < mob.length; i++) {
                    const who = mob[i];
                    if (who.alive && who.penroseGroup !== group && !who.isMobBullet && who.collisionFilter.category !== cat.mobBullet && isNear(who)) list.push(who);
                }
                return list;
            };

            //a tile only regrows into open space, one that regrows inside a wall also gets its hull part shoved out the far side, which can carry the whole piece out of the map
            group.slotIsBlocked = function (slot, obstacles = group.obstacles()) {
                const wp = slotWorldPos(slot, group.angle);
                const probe = Matter.Bodies.polygon(wp.x, wp.y, 4, 10);
                Matter.Body.setVertices(probe, slot.localVerts.map(v => ({ x: 0.9 * v.x, y: 0.9 * v.y }))); //a little smaller so touching is fine
                Matter.Body.setPosition(probe, wp);
                Matter.Body.setAngle(probe, group.angle);
                return Matter.Query.collides(probe, obstacles).length > 0;
            };

            group.destroyHull = function () {
                if (!group.hull) return;
                Matter.Composite.remove(engine.world, group.hull);
                const idx = composite.indexOf(group.hull);
                if (idx !== -1) composite.splice(idx, 1);
                group.hull = null;
                group.hullSlots = [];
            };

            // Build one real Matter.js rigid compound body from all living tiles so the boss gets real map/block physics collisions
            group.rebuildHull = function () {
                const prevVel = group.hull ? { x: group.hull.velocity.x, y: group.hull.velocity.y } : { x: group.vel.x, y: group.vel.y };
                const prevAngVel = group.hull ? group.hull.angularVelocity : 0; //it only turns when something knocks it
                group.destroyHull();
                const living = getLiving();
                if (living.length === 0) return;

                const parts = [];
                for (let i = 0; i < living.length; i++) {
                    const slot = living[i];
                    const wp = slotWorldPos(slot, group.angle);
                    const part = Matter.Bodies.polygon(wp.x, wp.y, 4, 10);
                    Matter.Body.setVertices(part, slot.localVerts);
                    Matter.Body.setPosition(part, wp);
                    Matter.Body.setAngle(part, group.angle);
                    parts.push(part);
                }
                const hull = Matter.Body.create({
                    parts,
                    frictionAir: 0.035,
                    restitution: 0.35,
                    friction: 0.05,
                    collisionFilter: {
                        group: 0,
                        category: cat.mob,
                        mask: cat.map | cat.body | cat.mob, //other mobs and other pieces of this boss, its own tile mobs don't collide with mobs
                    },
                });
                Matter.Body.setVelocity(hull, prevVel);
                Matter.Body.setAngularVelocity(hull, prevAngVel);
                group.hull = hull;
                group.hullBaseAngle = group.angle;
                group.hullSlots = living;
                group.frozenPos = { x: hull.position.x, y: hull.position.y };
                group.frozenAngle = hull.angle;
                group.maxRadius = o.edgeLen;
                for (let i = 0; i < hull.vertices.length; i++) {
                    const d = Math.hypot(hull.vertices[i].x - hull.position.x, hull.vertices[i].y - hull.position.y);
                    if (d > group.maxRadius) group.maxRadius = d;
                }
                composite.push(hull);
                Matter.Composite.add(engine.world, hull);
            };

            const syncTilesToHull = () => {
                const hull = group.hull;
                const hullSlots = group.hullSlots;
                if (!hull || hullSlots.length === 0) return;
                const curAngle = group.hullBaseAngle + hull.angle;
                group.angle = curAngle;
                group.vel.x = hull.velocity.x;
                group.vel.y = hull.velocity.y;
                const cos = Math.cos(curAngle);
                const sin = Math.sin(curAngle);
                const refSlot = hullSlots[0];
                const refPart = hull.parts[1] || hull;
                group.pos.x = refPart.position.x - (refSlot.localCenter.x * cos - refSlot.localCenter.y * sin);
                group.pos.y = refPart.position.y - (refSlot.localCenter.x * sin + refSlot.localCenter.y * cos);

                for (let i = 0; i < hullSlots.length; i++) {
                    const tile = hullSlots[i].mob;
                    if (!tile || !tile.alive) continue;
                    const part = hull.parts[i + 1] || hull;
                    const rx = part.position.x - hull.position.x;
                    const ry = part.position.y - hull.position.y;
                    Matter.Body.setPosition(tile, part.position);
                    Matter.Body.setAngle(tile, curAngle);
                    Matter.Body.setVelocity(tile, {
                        x: hull.velocity.x - hull.angularVelocity * ry,
                        y: hull.velocity.y + hull.angularVelocity * rx,
                    });
                    Matter.Body.setAngularVelocity(tile, 0);
                    tile.expectedPos.x = part.position.x;
                    tile.expectedPos.y = part.position.y;
                }
            };

            const bindTile = (tile, slot) => {
                tile.penroseGroup = group;
                tile.onDeath = function () {
                    this.isPenroseTile = false;
                    if (slot.mob === this) slot.mob = null;
                    // Check if any other tile from this boss is still alive across all groups
                    let remaining = 0;
                    for (let i = 0, len = mob.length; i < len; i++) {
                        if (mob[i].isPenroseTile && mob[i].bossID === bossID && mob[i].alive) remaining++;
                    }
                    if (remaining < 1) {
                        group.destroyHull();
                        powerUps.spawnBossPowerUp(this.position.x, this.position.y);
                    } else if (!group.checkSplit()) {
                        group.rebuildHull();
                    }
                };
                tile.do = function () {
                    this.checkStatus();
                    const g = this.penroseGroup;
                    if (g && g.lastStepCycle !== simulation.cycle) {
                        g.lastStepCycle = simulation.cycle;
                        g.step();
                    }
                    if (this.seePlayer.recall && this.health < 0.99) this[o.healthBar]();
                };
            };

            group.spawnTile = function (slot, isRegen = false) {
                const wp = slotWorldPos(slot, group.angle);
                const fill = slot.type === "thick" ? o.thickFill : o.thinFill;
                const tile = mobs.spawn(wp.x, wp.y, 4, o.edgeLen * 0.5, fill);
                Matter.Body.setVertices(tile, slot.localVerts);
                Matter.Body.setPosition(tile, wp);
                Matter.Body.setAngle(tile, group.angle);
                tile.tier = o.tier;
                tile.mobName = group.mobName;
                tile.isBoss = true;
                tile.isPenroseTile = true;
                tile.bossID = bossID;
                tile.isDropPowerUp = false;
                tile.leaveBody = false;
                tile.stroke = o.stroke;
                tile.radius = o.edgeLen * (slot.type === "thick" ? 0.55 : 0.45);
                tile.damageReduction = o.damageReduction;
                tile.memory = Infinity;
                tile.frictionAir = 0.02;
                tile.collisionFilter.mask = cat.player | cat.bullet | cat.body; //hull handles map/body rigid collisions
                const baseDamageScale = tile.damageScale;
                tile.damageScale = function () { return 0.45 * baseDamageScale.call(this); };
                tile.expectedPos = { x: wp.x, y: wp.y };
                slot.spawnX = wp.x;
                slot.mob = tile;
                if (isRegen) {
                    regrownTiles++;
                    tile.damageReduction = o.damageReduction * (1 + regrownTiles * o.regenWeaken); //only this new tile, the tiles already alive keep what they had
                    tile.seePlayer.recall = group.seePlayer.recall;
                    tile.seePlayer.yes = group.seePlayer.yes;
                    tile.seePlayer.position.x = group.seePlayer.position.x;
                    tile.seePlayer.position.y = group.seePlayer.position.y;
                }
                bindTile(tile, slot);
                return tile;
            };

            // If destroying a tile split this group into 2+ disconnected pieces, each piece becomes an independent rigid group with its own regen timer
            group.checkSplit = function () {
                const living = getLiving();
                if (living.length <= 1) return false;
                const livingIndices = new Set(living.map(s => s.index));
                const visited = new Set();
                const components = [];
                for (let i = 0; i < living.length; i++) {
                    const start = living[i].index;
                    if (visited.has(start)) continue;
                    const comp = [];
                    const queue = [start];
                    visited.add(start);
                    while (queue.length > 0) {
                        const cur = queue.shift();
                        comp.push(cur);
                        const nbs = group.slots[cur].neighbors;
                        for (let k = 0; k < nbs.length; k++) {
                            const nb = nbs[k];
                            if (livingIndices.has(nb) && !visited.has(nb)) {
                                visited.add(nb);
                                queue.push(nb);
                            }
                        }
                    }
                    components.push(comp);
                }
                if (components.length <= 1) return false;

                // Spawn an independent rigid group for each disconnected component, cloning the full Penrose blueprint so each can regrow to full size
                const cos = Math.cos(group.angle);
                const sin = Math.sin(group.angle);
                for (let c = 0; c < components.length; c++) {
                    const compSet = new Set(components[c]);
                    let avgLx = 0;
                    let avgLy = 0;
                    for (let k = 0; k < components[c].length; k++) {
                        const s = group.slots[components[c][k]];
                        avgLx += s.localCenter.x;
                        avgLy += s.localCenter.y;
                    }
                    avgLx /= components[c].length;
                    avgLy /= components[c].length;

                    const offX = avgLx * cos - avgLy * sin;
                    const offY = avgLx * sin + avgLy * cos;
                    const newPos = { x: group.pos.x + offX, y: group.pos.y + offY };
                    const pushMag = Math.hypot(offX, offY) || 1;
                    const newVel = {
                        x: group.vel.x + (offX / pushMag) * 1.1,
                        y: group.vel.y + (offY / pushMag) * 1.1,
                    };
                    const clonedSlots = group.slots.map(s => ({
                        index: s.index,
                        type: s.type,
                        localCenter: { x: s.localCenter.x - avgLx, y: s.localCenter.y - avgLy },
                        localVerts: s.localVerts.map(v => ({ x: v.x, y: v.y })),
                        neighbors: s.neighbors.slice(),
                        mob: compSet.has(s.index) ? s.mob : null,
                        spawnX: s.spawnX,
                    }));
                    const subGroup = createGroup(newPos, newVel, group.angle, clonedSlots, true);
                    subGroup.seePlayer.yes = group.seePlayer.yes;
                    subGroup.seePlayer.recall = group.seePlayer.recall;
                    subGroup.seePlayer.position.x = group.seePlayer.position.x;
                    subGroup.seePlayer.position.y = group.seePlayer.position.y;
                    for (let i = 0; i < clonedSlots.length; i++) {
                        if (clonedSlots[i].mob) subGroup.adoptTile(clonedSlots[i].mob, clonedSlots[i]);
                    }
                    subGroup.rebuildHull();
                }
                // Retire the original group cleanly
                group.destroyHull();
                for (let i = 0; i < group.slots.length; i++) group.slots[i].mob = null;
                return true;
            };

            group.adoptTile = function (tile, slot) {
                bindTile(tile, slot);
            };

            // Mirror the whole group with the map, the level only moves the tile mobs, not the hull or the blueprint
            group.flip = function (axis, offset = 0) {
                const living = getLiving();
                if (living.length === 0 || !mob.includes(living[0].mob)) return; //a group left over from a cleared level
                group.flippedChecked = true;
                group.pos[axis] = offset - group.pos[axis];
                group.vel[axis] = -group.vel[axis];
                group.angle = -group.angle;
                if (group.hull) { //rebuildHull() carries the old hull's motion over
                    const vel = { x: group.hull.velocity.x, y: group.hull.velocity.y };
                    vel[axis] = -vel[axis];
                    Matter.Body.setVelocity(group.hull, vel);
                    Matter.Body.setAngularVelocity(group.hull, -group.hull.angularVelocity);
                }
                for (let i = 0; i < group.slots.length; i++) {
                    const s = group.slots[i];
                    s.localCenter[axis] = -s.localCenter[axis];
                    s.localVerts = Matter.Vertices.clockwiseSort(s.localVerts.map(v => axis === "x" ? { x: -v.x, y: v.y } : { x: v.x, y: -v.y }));
                    if (s.mob && s.mob.alive) {
                        const wp = slotWorldPos(s, group.angle);
                        Matter.Body.setAngle(s.mob, 0); //setVertices() doesn't rotate, and setAngle() only turns by the difference, so start from 0 like spawnTile() does
                        Matter.Body.setVertices(s.mob, s.localVerts);
                        Matter.Body.setPosition(s.mob, wp);
                        Matter.Body.setAngle(s.mob, group.angle);
                        s.mob.expectedPos.x = wp.x;
                        s.mob.expectedPos.y = wp.y;
                        s.spawnX = wp.x;
                    }
                }
                group.rebuildHull();
            };

            // Runs in Matter's afterUpdate (BEFORE mobs.draw()) so tiles stay rigidly locked to the compound physics hull
            group.syncAfterPhysics = function () {
                const living = getLiving();
                if (living.length === 0) return false;

                // Detect level.flipHorizontal() on first frame
                if (!group.flippedChecked) {
                    group.flippedChecked = true;
                    const first = living[0];
                    if (Math.abs(first.spawnX) > 1 && Math.abs(first.mob.position.x + first.spawnX) < 2) group.flip("x"); //for a flip that didn't go through mobs.flipIdlePositions()
                }

                if (!group.hull) group.rebuildHull();
                const hull = group.hull;
                if (!hull) return false;

                if (m.isTimeDilated) {
                    if (group.frozenPos) {
                        Matter.Body.setPosition(hull, group.frozenPos);
                        Matter.Body.setAngle(hull, group.frozenAngle);
                    }
                    Matter.Body.setVelocity(hull, { x: 0, y: 0 });
                    Matter.Body.setAngularVelocity(hull, 0);
                } else {
                    // Transfer bullet/block hit knockback on tile mobs into the rigid compound hull
                    let kickX = 0;
                    let kickY = 0;
                    for (let i = 0; i < group.hullSlots.length; i++) {
                        const tile = group.hullSlots[i].mob;
                        if (!tile || !tile.alive) continue;
                        const part = hull.parts[i + 1] || hull;
                        const dx = tile.position.x - tile.expectedPos.x - (part.position.x - tile.expectedPos.x);
                        const dy = tile.position.y - tile.expectedPos.y - (part.position.y - tile.expectedPos.y);
                        kickX += dx;
                        kickY += dy;
                    }
                    const n = group.hullSlots.length;
                    if (n > 0) {
                        const kx = Math.max(-4, Math.min(4, (kickX / n) * 0.25));
                        const ky = Math.max(-4, Math.min(4, (kickY / n) * 0.25));
                        if (Math.abs(kx) > 0.01 || Math.abs(ky) > 0.01) {
                            Matter.Body.setVelocity(hull, { x: hull.velocity.x + kx, y: hull.velocity.y + ky });
                        }
                    }
                    group.frozenPos = { x: hull.position.x, y: hull.position.y };
                    group.frozenAngle = hull.angle;
                }

                syncTilesToHull();
                return true;
            };

            group.step = function () {
                const living = getLiving();
                if (living.length === 0) return;
                if (!group.hull) group.rebuildHull();
                const hull = group.hull;
                if (!hull) return;

                // Aggregate status effects across living tiles
                let stunCount = 0;
                let slowCount = 0;
                let anchor = living[0].mob;
                let bestAnchorDist = Infinity;
                for (let i = 0; i < living.length; i++) {
                    const tile = living[i].mob;
                    if (tile.isStunned) stunCount++;
                    for (let k = 0; k < tile.status.length; k++) {
                        if (tile.status[k].type === "slow") { slowCount++; break; }
                    }
                    const d = Math.hypot(tile.position.x - hull.position.x, tile.position.y - hull.position.y);
                    if (d < bestAnchorDist) {
                        bestAnchorDist = d;
                        anchor = tile;
                    }
                }
                const activity = Math.max(0, 1 - stunCount / living.length) * (1 - 0.5 * (slowCount / living.length));
                group.activity = activity;

                // Update player tracking via anchor tile's built-in history sight
                anchor.seePlayerByHistory(60);
                let source = anchor;
                if (!anchor.seePlayer.recall) { //a tile that was hit or alerted wakes the whole boss, not just when it's the anchor
                    for (let i = 0; i < living.length; i++) {
                        if (living[i].mob.seePlayer.recall) {
                            source = living[i].mob;
                            break;
                        }
                    }
                }
                group.seePlayer.yes = source.seePlayer.yes;
                group.seePlayer.recall = source.seePlayer.recall;
                group.seePlayer.position.x = source.seePlayer.position.x;
                group.seePlayer.position.y = source.seePlayer.position.y;
                for (let i = 0; i < living.length; i++) {
                    const sp = living[i].mob.seePlayer;
                    sp.yes = group.seePlayer.yes;
                    sp.recall = group.seePlayer.recall;
                    sp.position.x = group.seePlayer.position.x;
                    sp.position.y = group.seePlayer.position.y;
                }

                const invDelta2 = 1 / (simulation.delta * simulation.delta);

                // Gentle separation from other split pieces of the same boss so they drift independently
                for (let i = 0; i < spawn.penroseGroups.length; i++) {
                    const other = spawn.penroseGroups[i];
                    if (other === group || other.bossID !== bossID || !other.hull) continue;
                    const dx = hull.position.x - other.hull.position.x;
                    const dy = hull.position.y - other.hull.position.y;
                    const dist = Math.hypot(dx, dy);
                    const minSep = (group.maxRadius + other.maxRadius) * 0.7;
                    if (dist > 0.1 && dist < minSep) {
                        const pushAccel = 0.12 * (1 - dist / minSep) * invDelta2;
                        hull.force.x += (dx / dist) * pushAccel * hull.mass;
                        hull.force.y += (dy / dist) * pushAccel * hull.mass;
                    }
                }

                // Apply normal Matter.js forces to chase the player, it only turns when a collision knocks it
                const sizeBoost = Math.max(0.75, 1 + 0.35 * (1 - living.length / o.tileCount));
                const maxSpeed = o.moveSpeed * sizeBoost * speedScale * Math.sqrt(simulation.accelScale);
                if (group.seePlayer.recall && activity > 0) {
                    const dx = group.seePlayer.position.x - hull.position.x;
                    const dy = group.seePlayer.position.y - hull.position.y;
                    const dist = Math.hypot(dx, dy);
                    if (dist > 1) {
                        const accelPx = maxSpeed * hull.frictionAir * 1.15 * activity;
                        const forceMag = accelPx * invDelta2 * hull.mass;
                        hull.force.x += (dx / dist) * forceMag;
                        hull.force.y += (dy / dist) * forceMag;
                    }
                }

                // Regenerate tiles on this group's independent timer up to its per-group cap (2x for T1, 4x for T2/T4), slower the more tiles the whole boss has
                const canGrow = living.length > 0 && living.length < o.maxGroupTiles && (group.seePlayer.recall > 0 || living.length < o.tileCount);
                if (canGrow) {
                    const hasLivingNeighbor = slot => {
                        for (let k = 0; k < slot.neighbors.length; k++) {
                            const nb = group.slots[slot.neighbors[k]];
                            if (nb.mob && nb.mob.alive && nb.mob.isPenroseTile) return true;
                        }
                        return false;
                    };
                    let totalTiles = 0; //across every piece of this boss, so splitting it into many pieces doesn't multiply how fast it grows forever
                    for (let i = 0, len = mob.length; i < len; i++) {
                        if (mob[i].isPenroseTile && mob[i].bossID === bossID && mob[i].alive) totalTiles++;
                    }
                    const curRegenCycles = o.regenCycles * (1 + Math.max(0, totalTiles - o.regenSlowStart) / o.regenSlowStep); //keeps getting slower, but never stops
                    //the timer belongs to the piece, not to a spot, so losing a spot doesn't start the wait over
                    const wasReady = group.regenTimer >= curRegenCycles;
                    if (!wasReady) group.regenTimer += activity;
                    const isReady = group.regenTimer >= curRegenCycles;
                    //when the timer runs out, and every 10 cycles since checking for things in the way isn't free, make sure the outlined spot is still open, and find another if it isn't
                    if (simulation.cycle % 10 === 0 || (isReady && !wasReady)) {
                        const obstacles = group.obstacles();
                        const rs = group.regenSlot;
                        if (rs && (rs.mob !== null || !hasLivingNeighbor(rs) || group.slotIsBlocked(rs, obstacles))) group.regenSlot = null;
                        if (group.regenSlot) {
                            if (isReady) {
                                group.spawnTile(group.regenSlot, true);
                                group.rebuildHull();
                                group.regenTimer = 0;
                                group.regenSlot = null;
                            }
                        } else {
                            //favor open slots near the middle of the piece and ones tucked between living tiles, so it fills in notches before it grows spikes, with some randomness, like the starting patch
                            let midX = 0;
                            let midY = 0;
                            for (let i = 0; i < living.length; i++) {
                                midX += living[i].localCenter.x;
                                midY += living[i].localCenter.y;
                            }
                            midX /= living.length;
                            midY /= living.length;
                            const open = [];
                            for (let i = 0; i < group.slots.length; i++) {
                                const s = group.slots[i];
                                if (s.mob !== null) continue;
                                let livingNeighbors = 0;
                                for (let k = 0; k < s.neighbors.length; k++) {
                                    const nb = group.slots[s.neighbors[k]];
                                    if (nb.mob && nb.mob.alive && nb.mob.isPenroseTile) livingNeighbors++;
                                }
                                if (livingNeighbors) open.push({ slot: s, score: Math.hypot(s.localCenter.x - midX, s.localCenter.y - midY) - livingNeighbors * o.edgeLen * 0.45 + (Math.random() - 0.5) * o.edgeLen * 2 });
                            }
                            open.sort((p, q) => p.score - q.score);
                            for (let i = 0; i < open.length; i++) { //best first, and keep going through every open slot until one has nothing in the way
                                if (!group.slotIsBlocked(open[i].slot, obstacles)) {
                                    group.regenSlot = open[i].slot;
                                    group.regenTimer = Math.min(group.regenTimer, Math.max(0, curRegenCycles - 30)); //a new spot is outlined for at least half a second before its tile appears
                                    break;
                                }
                            }
                        }
                    }
                    if (group.regenSlot) {
                        const rs = group.regenSlot;
                        const wp = slotWorldPos(rs, group.angle);
                        const cos = Math.cos(group.angle);
                        const sin = Math.sin(group.angle);
                        ctx.beginPath(); //an outline of where the tile will appear
                        for (let v = 0; v < rs.localVerts.length; v++) {
                            const lv = rs.localVerts[v];
                            const vx = wp.x + lv.x * cos - lv.y * sin;
                            const vy = wp.y + lv.x * sin + lv.y * cos;
                            if (v === 0) ctx.moveTo(vx, vy);
                            else ctx.lineTo(vx, vy);
                        }
                        ctx.closePath();
                        ctx.lineWidth = 3;
                        ctx.strokeStyle = `rgba(${o.accentRgb}, 0.9)`;
                        ctx.stroke();
                    }
                } else {
                    group.regenTimer = 0;
                    group.regenSlot = null;
                }
            };

            spawn.penroseGroups.push(group);
            return group;
        };

        const initialGroup = createGroup(
            { x, y },
            { x: 0, y: 0 },
            Math.random() * Math.PI * 2,
            slots,
            false
        );

        // Spawn all initial Penrose tiles and build the rigid Matter.js compound hull
        for (let i = 0; i < initialCount; i++) initialGroup.spawnTile(slots[i], false);
        initialGroup.rebuildHull();
    },
    jellyBoss2(x, y, radius = 175) { //flies, over half of each membrane is armored, so you have to hit the other side, and it splits at 2/3 and 1/3 health
        return spawn.jellyBoss(x, y, radius, { tier: 2, rgb: "190, 150, 255", damageReduction: 0.07, nodeDamageReduction: 0.175, armorFraction: 0.58, burstEarly: 1, healthBar: "healthBar2", thresholds: [0.66, 0.33], exposedTime: 420, isFlying: true })
    },
    jellyBoss4(x, y, radius = 210) { //twice the nodes, all but 1/4 of each membrane is armored, and it splits at 0.9, 2/3, 1/2, and 1/4 health, so up to 16 blobs
        return spawn.jellyBoss(x, y, radius, { tier: 4, rgb: "0, 0, 0", damageReduction: 0.2222, nodeDamageReduction: 0.3889, armorFraction: 1, burstFraction: 1 / 4, burstEarly: 2, healthBar: "healthBar4", nodeCount: 44, thresholds: [0.9, 0.66, 0.5, 0.25], exposedTime: 240 })
    },
    jellyBoss(x, y, radius = 175, options = {}) { //a ring of node mobs held round by gas pressure around an invulnerable core, popping a node opens a leak that jets it around until the hole seals
        //popping enough nodes bursts the membrane and exposes the core, each health threshold the core passes splits it into 2 smaller flying blobs that each grow a new membrane
        const o = Object.assign({
            tier: 1, rgb: "0, 190, 170", damageReduction: 0.1, nodeDamageReduction: 0.125, healthBar: "healthBar1",
            burstFraction: 1 / 3, //fraction of the membrane's nodes that have to pop to burst it
            armorFraction: 0, //fraction of nodes that are armored, at most all the nodes that don't have to pop
            burstEarly: 0, //burst this many pops sooner, without changing how many nodes are armored
            isFlying: false, //no gravity, the membrane pushes it through the air toward the player instead of crawling and hopping
            nodeCount: 22, //nodes in the first membrane, later membranes have a few more
            nodeRadius: 13,
            thresholds: [0.5], //health where the core splits into 2 smaller flying blobs, each blob keeps the health and passes the rest of the thresholds on its own
            coreRadius: 40,
            group: { alive: 0 }, //shared by blobs that split from the same boss, only the last one to die drops the boss power up
            health: null, //starting health for blobs that split off
            isGrowing: false, //start with a small membrane that grows, for blobs that split off
            exposedTime: Infinity, //cycles the core stays exposed after the membrane bursts before it grows a new one anyway
        }, options)
        const color = `rgb(${o.rgb})`
        const me = mobs.spawn(x, y, 7, o.coreRadius, color);
        me.tier = o.tier
        me.isBoss = true;
        Matter.Body.setDensity(me, 0.002); //extra dense //normal is 0.001 //makes effective life much larger  and damage on collision
        me.damageReduction = o.damageReduction  //normal is 1,  most bosses have 0.25
        me.startingDamageReduction = me.damageReduction
        me.isInvulnerable = false
        if (o.health !== null) me.health = o.health
        const nextThreshold = health => o.thresholds.find(t => t < health) ?? 0
        me.nextHealthThreshold = nextThreshold(me.health)
        me.nodeCount = o.nodeCount
        me.isSplitting = false //split into 2 blobs after the hop, before growing a new membrane
        o.group.alive++
        me.frictionAir = 0.03
        me.seePlayerFreq = 30
        me.memory = 240
        me.cd = simulation.cycle + 120 //cycle when it can leap at the player again
        me.leapRange = 500
        me.collisionFilter.mask = cat.player | cat.bullet | cat.body //no collisions with its own nodes, or the map while it has a membrane so it can squeeze through gaps
        me.baseRadius = radius
        me.membrane = [] //node mobs in order around the ring, each node's linkNext is the constraint to the next node
        me.holes = [] //{ a, b, link, count } leaking gaps in the membrane between nodes a and b, a weak link keeps the hole from tearing open until it seals after count cycles
        me.isBursting = false //true while the whole membrane is being killed at once
        me.gas = 0 //pressure = gas / area
        me.pressure = 0
        me.pressureMag = 0.002 //outward force on each node at full pressure, gravity is nodeGravity
        me.pressureScale = 0 //pressure at full inflation, set in growMembrane()
        me.isFlying = o.isFlying
        me.nodeGravity = me.isFlying ? 0 : 0.001
        me.foldMag = 0.012 //pushes apart nodes that aren't neighbors when they get close, so the membrane doesn't fold
        me.speedScale = 0.78 * spawn.fasterBoss(1.2) //faster mobs, it moves 0.86x as fast as it used to, 0.7x without
        me.flyMag = 0.002 * me.speedScale //force on each node toward the player while flying
        me.flySpeed = 11 * me.speedScale //top flying speed with a full membrane
        me.rollMag = 0.0012 * me.speedScale //spins the membrane toward the player, so it rolls along open ground
        me.crawlMag = 0.014 * me.speedScale //nodes touching the map push along the surface toward the player
        me.crawlSpeed = 10 * me.speedScale //it stops crawling harder at this speed
        me.adhesionMag = 0.004 //nodes touching the map stick to it, so it can climb walls
        me.cling = 0.75 //fraction of gravity it ignores while climbing a wall toward the player
        me.hugMag = 0.004 //pulls every node toward the wall it's climbing
        me.stuck = { cycle: 0, dist: Infinity, tries: 0, x, y } //progress checks, it hops when stuck on the ground, or steers to the side if flying
        me.hopCD = 0 //cycle when it can hop again
        me.slide = 0 //-1 or 1 while it crawls out from under something so it can hop
        me.hopY = null //after a hop, it steers toward the player once it rises above this
        me.steerMag = 0.0015 * me.speedScale //air steering near the top of a hop
        me.thrustMag = 0.0016 //jet force from each leaking hole at full pressure
        me.spacing = 0 //rest length of the links between nodes
        me.leapCount = 0 //cycles left in a leap, the membrane passes through the player while leaping so it can land around them
        me.regrowCount = Infinity //cycles until the exposed core grows a new membrane, set when the membrane bursts (exposedTime) and when the core passes a health threshold
        me.burstCount = 0 //the membrane bursts when it has fewer nodes than this, set in growMembrane()
        me.isEngulfing = false
        me.center = { x, y }
        me.digestDmg = 0.004 * me.damageScale()
        const linkStiffness = 0.9
        const linkDamping = 0.05
        const maxHopSpeed = 28 //hops can be fast, faster than nodes that can pass through thin platforms, since they only go straight up after checking that nothing is overhead
        const deltaTime2 = simulation.delta * simulation.delta //turns a force per mass into a change in speed each cycle
        const isInside = (point, ring) => { //ray casting, works for concave rings
            let inside = false
            for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
                const a = ring[i].position
                const b = ring[j].position
                if ((a.y > point.y) !== (b.y > point.y) && point.x < (b.x - a.x) * (point.y - a.y) / (b.y - a.y) + a.x) inside = !inside
            }
            return inside
        }
        me.link = function (a, b, length, isOpen = false) {
            consBB[consBB.length] = Constraint.create({ bodyA: a, bodyB: b, stiffness: isOpen ? 0.01 : linkStiffness, damping: linkDamping, length });
            Composite.add(engine.world, consBB[consBB.length - 1]);
            a.linkNext = consBB[consBB.length - 1]
            a.linkNext.isOpen = isOpen //open links are holes, the gas leaks out instead of pushing on them
            a.linkNext.restLength = isOpen ? length : this.spacing //length grows or shrinks toward this
        }
        me.unlink = function (link) { //retire an owned membrane edge from the world as well as the draw/cleanup list
            Composite.remove(engine.world, link)
            const index = consBB.indexOf(link)
            if (index !== -1) consBB.splice(index, 1)
        }
        me.isTangled = function () { //does any edge of the membrane cross another edge
            const ring = this.membrane
            const n = ring.length
            for (let i = 0; i < n; i++) {
                const p = ring[i].position
                const q = ring[(i + 1) % n].position
                for (let j = i + 2; j < n; j++) {
                    if (i === 0 && j === n - 1) continue //neighbors
                    const a = ring[j].position
                    const b = ring[(j + 1) % n].position
                    const d = (q.x - p.x) * (b.y - a.y) - (q.y - p.y) * (b.x - a.x)
                    if (!d) continue
                    const t = ((a.x - p.x) * (b.y - a.y) - (a.y - p.y) * (b.x - a.x)) / d
                    const u = ((a.x - p.x) * (q.y - p.y) - (a.y - p.y) * (q.x - p.x)) / d
                    if (t > 0 && t < 1 && u > 0 && u < 1) return true
                }
            }
            return false
        }
        me.untangle = function () { //relink the membrane in order around its center
            for (const node of this.membrane) this.unlink(node.linkNext)
            const c = this.center
            this.membrane.sort((a, b) => Math.atan2(a.position.y - c.y, a.position.x - c.x) - Math.atan2(b.position.y - c.y, b.position.x - c.x))
            const n = this.membrane.length
            for (let i = 0; i < n; i++) {
                const a = this.membrane[i]
                const b = this.membrane[(i + 1) % n]
                this.link(a, b, Vector.magnitude(Vector.sub(a.position, b.position)))
            }
        }
        me.restArea = function () { //area of a circle with the membrane's perimeter, using the current link lengths so it inflates while growing
            let perimeter = 0
            for (const node of this.membrane) perimeter += node.linkNext.length
            return perimeter * perimeter / (4 * Math.PI)
        }
        me.setPlayerCollision = function (isOn) {
            const mask = isOn ? cat.player | cat.bullet | cat.body | cat.map : cat.bullet | cat.body | cat.map
            this.collisionFilter.mask = mask & ~cat.map
            for (const node of this.membrane) node.collisionFilter.mask = mask
        }
        me.setExposed = function (isExposed) { //the core can only be damaged, and only hits the map and slow blocks, while it has no membrane
            this.isInvulnerable = !isExposed
            this.passesSlowBlocks = !isExposed
            this.damageReduction = isExposed ? this.startingDamageReduction : 0
            this.collisionFilter.mask = isExposed ? cat.player | cat.bullet | cat.body | cat.map : cat.player | cat.bullet | cat.body
        }
        me.growMembrane = function (isFull = false) { //spawn a small ring of nodes around the core, the links lengthen and the gas refills to inflate it
            const num = Math.floor(this.nodeCount * (1 + 0.36 * (1 - this.health))) //bigger at lower health
            const popsToBurst = Math.ceil(o.burstFraction * num)
            const armored = Math.min(Math.ceil(o.armorFraction * num), num - popsToBurst)
            this.burstCount = num - popsToBurst + o.burstEarly + 1
            this.membraneSize = num
            const ringRadius = this.baseRadius * (1 + 0.25 * (1 - this.health))
            this.spacing = 2 * Math.PI * ringRadius / num
            const spot = (i, scale) => ({ x: this.position.x + scale * ringRadius * Math.cos(2 * Math.PI * i / num), y: this.position.y + scale * ringRadius * Math.sin(2 * Math.PI * i / num) })
            const isBlocked = where => Matter.Query.rayAny(map, this.position, where)
            let startScale = 0.3
            if (isFull) { //start full size if it fits, otherwise grow from small
                startScale = 1
                for (let i = 0; i < num; i++) {
                    if (isBlocked(spot(i, 1))) {
                        startScale = 0.3
                        break
                    }
                }
            }
            for (let i = 0; i < num; i++) {
                let where = spot(i, startScale)
                if (isBlocked(where)) where = { x: this.position.x, y: this.position.y } //nodes don't collide with the core, so they can start inside it
                const node = mobs.spawn(where.x, where.y, 0, o.nodeRadius, color);
                node.tier = this.tier
                node.isDropPowerUp = false
                node.leaveBody = false
                node.isArmored = i < armored //armored nodes are on one side of the ring, they can't be damaged
                node.isInvulnerable = node.isArmored
                node.isBadTarget = node.isArmored //homing bullets and bots skip armored nodes
                node.damageReduction = node.isArmored ? 0 : o.nodeDamageReduction
                if (node.isArmored) node.fill = "#fff"
                node.frictionAir = 0.01
                node.friction = 0.6
                node.restitution = 0.2
                node.collisionFilter.mask = cat.player | cat.bullet | cat.body | cat.map
                node.passesSlowBlocks = true //loose blocks don't snag the membrane, thrown blocks still hit it
                node.damageScale = () => 0.25 * me.damageScale() //the membrane is soft, touching it does less damage
                node.onDamage = () => me.locatePlayer()
                node.onDeath = function () { me.pop(this) }
                node.do = function () {
                    this.seePlayer.recall = me.seePlayer.recall //nodes can't see, they're aware when the core is, so flanking works on them while the core sleeps
                    this.checkStatus()
                }
                Matter.Body.setVelocity(node, this.velocity)
                this.membrane.push(node)
            }
            for (let i = 0; i < num; i++) this.link(this.membrane[i], this.membrane[(i + 1) % num], startScale * this.spacing)
            this.pressureScale = this.pressureMag * this.membrane[0].mass / this.spacing
            this.gas = this.pressureScale * this.restArea()
        }
        me.pop = function (node) { //a node died, open a leaking hole where it was
            const i = this.membrane.indexOf(node)
            if (i === -1) return
            const n = this.membrane.length
            const prev = this.membrane[(i - 1 + n) % n]
            const next = this.membrane[(i + 1) % n]
            this.unlink(prev.linkNext)
            this.unlink(node.linkNext)
            this.membrane.splice(i, 1)
            if (this.isBursting || !this.alive) return
            this.holes = this.holes.filter(hole => hole.a !== node && hole.b !== node) //neighboring holes merge into one bigger hole
            this.link(prev, next, Vector.magnitude(Vector.sub(prev.position, next.position)), true)
            this.holes.push({ a: prev, b: next, link: prev.linkNext, count: 100 + Math.floor(40 * Math.random()) })
            if (this.membrane.length < this.burstCount) this.burst()
        }
        me.killMembrane = function () {
            this.isBursting = true //nodes dying now don't open holes
            for (const node of this.membrane.slice()) if (node.alive) node.death()
            this.isBursting = false
            this.membrane.length = 0
            this.holes.length = 0
        }
        me.burst = function () { //pop the whole membrane at once, the gas blast shoves the player and blocks away and exposes the core
            const fullness = this.pressureScale ? Math.min(1.5, this.pressure / this.pressureScale) : 0
            this.killMembrane()
            this.isEngulfing = false
            this.leapCount = 0
            this.setPlayerCollision(true)
            this.setExposed(true)
            this.regrowCount = o.exposedTime
            const range = 1.8 * this.baseRadius
            const blast = (who, speed) => {
                const sub = Vector.sub(who.position, this.center)
                const dist = Vector.magnitude(sub)
                if (dist < range) Matter.Body.setVelocity(who, Vector.add(who.velocity, Vector.mult(Vector.normalise(sub), speed * fullness * (1 - dist / range))))
            }
            blast(player, 30)
            for (const block of body) if (!block.isStatic) blast(block, 40) //setting velocity on a static body, like a moving platform, sticks forever and launches anything touching it
            simulation.drawList.push({ x: this.center.x, y: this.center.y, radius: range, color: `rgba(${o.rgb},0.15)`, time: 12 });
        }
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold && this.alive) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = nextThreshold(this.health)
                this.isSplitting = true
                if (this.membrane.length) {
                    this.setExposed(false)
                } else {
                    this.hopToRegrow()
                }
            }
        };
        me.hopToRegrow = function () { //go immune and hop up off the ground, then grow a new membrane
            this.setExposed(false)
            this.regrowCount = 10
            Matter.Body.setVelocity(this, { x: 0.5 * this.velocity.x, y: -12 })
        }
        me.onDeath = function () {
            this.killMembrane()
            if (--o.group.alive === 0) powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        me.split = function () { //shrink and spawn a smaller sibling blob next to it, each grows its own membrane
            const scale = 0.72
            Matter.Body.scale(this, scale, scale)
            this.radius *= scale
            this.baseRadius *= scale
            this.nodeCount = Math.round(this.nodeCount * scale)
            let side = Math.random() < 0.5 ? 1 : -1
            const spot = () => ({ x: this.position.x + side * 3 * this.radius, y: this.position.y })
            let where = spot()
            if (Matter.Query.rayAny(map, this.position, where)) {
                side *= -1
                where = spot()
                if (Matter.Query.rayAny(map, this.position, where)) where = { x: this.position.x, y: this.position.y } //cores don't collide with each other
            }
            const sibling = spawn.jellyBoss(where.x, where.y, this.baseRadius, Object.assign({}, o, { nodeCount: this.nodeCount, coreRadius: this.radius, health: this.health, isGrowing: true, isFlying: true }))
            this.isFlying = true //blobs that split off fly, only the original crawls
            this.nodeGravity = 0
            const velocity = { x: this.velocity.x + 5 * side, y: this.velocity.y }
            Matter.Body.setVelocity(sibling, velocity)
            for (const node of sibling.membrane) Matter.Body.setVelocity(node, velocity)
            Matter.Body.setVelocity(this, { x: this.velocity.x - 5 * side, y: this.velocity.y })
        }
        me.membraneDo = function () {
            const ring = this.membrane
            const n = ring.length
            let cx = 0, cy = 0, vx = 0, vy = 0, area = 0
            const bounds = { min: { x: Infinity, y: Infinity }, max: { x: -Infinity, y: -Infinity } }
            for (let i = 0; i < n; i++) {
                const p = ring[i].position
                const q = ring[(i + 1) % n].position
                cx += p.x
                cy += p.y
                bounds.min.x = Math.min(bounds.min.x, p.x - 30)
                bounds.min.y = Math.min(bounds.min.y, p.y - 30)
                bounds.max.x = Math.max(bounds.max.x, p.x + 30)
                bounds.max.y = Math.max(bounds.max.y, p.y + 30)
                vx += ring[i].velocity.x
                vy += ring[i].velocity.y
                area += p.x * q.y - q.x * p.y
            }
            const center = this.center = { x: cx / n, y: cy / n }
            const velocity = { x: vx / n, y: vy / n }
            const sign = area < 0 ? -1 : 1 //in case the ring gets turned inside out
            const restArea = this.restArea()
            const gasTarget = this.pressureScale * restArea
            area = Math.max(0.5 * Math.abs(area), 0.15 * restArea)
            //softer than real gas, pressure only rises with the square root of how squished it is, so it can squeeze through gaps
            const pressure = this.pressure = Math.min(this.pressureScale * (this.gas / gasTarget) * Math.sqrt(restArea / area), 3 * this.pressureScale)
            const fullness = pressure / this.pressureScale
            const isGrowing = this.pressurize(sign, pressure)
            this.keepApart()
            //the core follows the middle of the membrane
            this.force.x += (center.x - this.position.x) * 0.0001 * this.mass
            this.force.y += (center.y - this.position.y) * 0.0001 * this.mass
            Matter.Body.setVelocity(this, { x: 0.9 * this.velocity.x + 0.1 * velocity.x, y: 0.9 * this.velocity.y + 0.1 * velocity.y })
            this.vent(center, gasTarget, fullness)
            if (isGrowing) {
                this.gas = Math.max(this.gas, gasTarget) //inflate as it grows
            } else if (!this.holes.length) {
                this.gas += (gasTarget - this.gas) * 0.006 //slowly reinflate
            }
            if (!(simulation.cycle % 10) && !this.holes.length && this.isTangled()) this.untangle() //fix the membrane if it folds over itself
            const near = [] //only check the map near the membrane
            for (const wall of map) if (Matter.Bounds.overlaps(wall.bounds, bounds)) near.push(wall)
            this.collideSkin(near, bounds, sign)
            if (this.seePlayer.recall) {
                this.findContacts(near)
                this.roll(center)
                const canLeap = this.isFlying ? this.fly(center, velocity) : this.crawl(center, velocity)
                this.leap(center, canLeap, fullness)
            }
            if (this.leapCount > 0 && --this.leapCount === 0) this.setPlayerCollision(true)
            //the player is stuck inside, slowed by the goo and digested
            this.isEngulfing = this.leapCount === 0 && isInside(player.position, ring)
            if (this.isEngulfing) {
                Matter.Body.setVelocity(player, { x: 0.9 * player.velocity.x + 0.1 * velocity.x, y: 0.9 * player.velocity.y + 0.1 * velocity.y })
                if (!(simulation.cycle % 15) && m.immuneCycle < m.cycle) m.takeDamage(this.digestDmg)
            }
            this.drawMembrane()
        }
        me.keepApart = function () { //push apart nodes that aren't neighbors when they get closer than a link length, so the membrane can't fold or twist over itself
            const ring = this.membrane
            const n = ring.length
            const minGap = this.spacing
            for (let i = 0; i < n; i++) {
                const a = ring[i]
                for (let j = i + 2; j < n; j++) {
                    if (i === 0 && j === n - 1) continue //neighbors
                    const b = ring[j]
                    const dx = b.position.x - a.position.x
                    const dy = b.position.y - a.position.y
                    if (dx > minGap || dx < -minGap || dy > minGap || dy < -minGap) continue
                    const gap = Math.sqrt(dx * dx + dy * dy)
                    if (gap >= minGap || gap < 0.1) continue
                    const push = this.foldMag * (1 - gap / minGap) / gap
                    a.force.x -= dx * push * a.mass
                    a.force.y -= dy * push * a.mass
                    b.force.x += dx * push * b.mass
                    b.force.y += dy * push * b.mass
                }
            }
        }
        me.pressurize = function (sign, pressure) { //gas pressure pushes each closed edge outward, gravity pulls each node down, returns true while the links are still growing
            const ring = this.membrane
            const n = ring.length
            let isGrowing = false
            for (let i = 0; i < n; i++) {
                const a = ring[i]
                const b = ring[(i + 1) % n]
                a.force.y += a.mass * this.nodeGravity
                //push inward kinks back out, so the membrane doesn't fold over itself
                const prev = ring[(i - 1 + n) % n].position
                if (sign * ((a.position.x - prev.x) * (b.position.y - a.position.y) - (a.position.y - prev.y) * (b.position.x - a.position.x)) < 0) {
                    const out = Vector.normalise({ x: sign * (b.position.y - prev.y), y: -sign * (b.position.x - prev.x) })
                    a.force.x += out.x * this.pressureMag * a.mass
                    a.force.y += out.y * this.pressureMag * a.mass
                }
                const link = a.linkNext
                if (link.isOpen) continue
                const fx = 0.5 * sign * pressure * (b.position.y - a.position.y)
                const fy = -0.5 * sign * pressure * (b.position.x - a.position.x)
                a.force.x += fx
                a.force.y += fy
                b.force.x += fx
                b.force.y += fy
                if (link.length < link.restLength) { //grow after spawning
                    link.length = Math.min(link.restLength, link.length + 2)
                    isGrowing = true
                } else if (link.length > link.restLength) { //shrink after a hole seals
                    link.length = Math.max(link.restLength, link.length - 2)
                }
            }
            return isGrowing
        }
        me.vent = function (center, gasTarget, fullness) { //leaking holes vent gas and jet the whole blob the other way, like letting go of a balloon
            for (let i = this.holes.length - 1; i >= 0; i--) {
                const hole = this.holes[i]
                const mid = Vector.mult(Vector.add(hole.a.position, hole.b.position), 0.5)
                const jet = Vector.rotate(Vector.normalise(Vector.sub(mid, center)), 0.5 * Math.sin(simulation.cycle * 0.13 + 2 * i))
                const thrust = this.thrustMag * Math.min(1, this.gas / gasTarget)
                for (const node of this.membrane) {
                    node.force.x -= jet.x * thrust * node.mass
                    node.force.y -= jet.y * thrust * node.mass
                }
                this.force.x -= jet.x * thrust * this.mass
                this.force.y -= jet.y * thrust * this.mass
                this.gas = Math.max(0.3 * gasTarget, 0.985 * this.gas) //it never fully deflates
                const toPlayer = Vector.sub(player.position, mid)
                const dist = Vector.magnitude(toPlayer)
                if (dist < 300 && Vector.dot(toPlayer, jet) > 0.7 * dist) { //the jet blows the player away
                    player.force.x += jet.x * 0.003 * fullness * player.mass
                    player.force.y += jet.y * 0.003 * fullness * player.mass
                }
                hole.count--
                if (hole.count < 0) { //seal the hole, the link shrinks to normal length
                    hole.link.isOpen = false
                    hole.link.stiffness = linkStiffness
                    hole.link.restLength = this.spacing
                    this.holes.splice(i, 1)
                }
            }
        }
        me.roll = function (center) { //spin the membrane toward the player on open ground, not when it's touching walls or ceilings, where rolling wraps the skin over things like thin platforms
            if (this.membrane.some(node => node.into && node.into.y < 0.5)) return
            const dx = this.seePlayer.position.x - center.x
            const roll = (dx > 0 ? 1 : -1) * this.rollMag * Math.min(1, Math.abs(dx) / 300)
            for (const node of this.membrane) {
                const rx = node.position.x - center.x
                const ry = node.position.y - center.y
                const r = Math.sqrt(rx * rx + ry * ry) || 1
                node.force.x -= ry / r * roll * node.mass
                node.force.y += rx / r * roll * node.mass
            }
        }
        me.collideSkin = function (near, bounds, sign) { //map corners collide with the links between nodes too, so thin platforms can't slip between nodes and skewer the membrane
            const ring = this.membrane
            const n = ring.length
            const skin = o.nodeRadius
            for (const wall of near) {
                for (const v of wall.vertices) {
                    if (v.x < bounds.min.x || v.x > bounds.max.x || v.y < bounds.min.y || v.y > bounds.max.y) continue
                    for (let i = 0; i < n; i++) {
                        const a = ring[i]
                        if (a.linkNext.isOpen) continue
                        const b = ring[(i + 1) % n]
                        const ex = b.position.x - a.position.x
                        const ey = b.position.y - a.position.y
                        const length2 = ex * ex + ey * ey
                        if (length2 < 1) continue
                        const t = ((v.x - a.position.x) * ex + (v.y - a.position.y) * ey) / length2
                        if (t <= 0 || t >= 1) continue //the nodes themselves collide with the map normally
                        const length = Math.sqrt(length2)
                        const out = { x: sign * ey / length, y: -sign * ex / length }
                        const depth = skin - ((v.x - a.position.x) * out.x + (v.y - a.position.y) * out.y) //how far the corner is into the skin
                        if (depth <= 0 || depth > 3 * skin) continue //not touching, or already deep inside
                        //move the link out of the corner, and stop it moving into the corner
                        const share = 1 / ((1 - t) * (1 - t) + t * t)
                        const speed = Math.max(0, ((1 - t) * a.velocity.x + t * b.velocity.x) * out.x + ((1 - t) * a.velocity.y + t * b.velocity.y) * out.y)
                        for (const [node, w] of [[a, (1 - t) * share], [b, t * share]]) {
                            Matter.Body.setPosition(node, { x: node.position.x - out.x * depth * w, y: node.position.y - out.y * depth * w })
                            Matter.Body.setVelocity(node, { x: node.velocity.x - out.x * speed * w, y: node.velocity.y - out.y * speed * w })
                        }
                    }
                }
            }
        }
        me.findContacts = function (near) { //set node.into, the direction into the map for nodes touching it, or null
            for (const node of this.membrane) {
                const hits = Matter.Query.collides(node, near)
                //Matter's normal points toward bodyA
                node.into = hits.length ? Vector.normalise(hits.reduce((sum, hit) => Vector.add(sum, hit.bodyA === node ? Vector.neg(hit.normal) : hit.normal), { x: 0, y: 0 })) : null
            }
        }
        me.fly = function (center, velocity) { //every node pushes toward the player, so it flies slower as nodes pop, returns true so it can leap from the air
            const sub = Vector.sub(this.seePlayer.position, center)
            const dist = Vector.magnitude(sub)
            if (dist < 0.5 * this.baseRadius) return true //on top of the player
            const toTarget = Vector.mult(sub, 1 / dist)
            //when it stops getting closer, like under a platform, steer to one side and then the other until it gets around
            if (simulation.cycle > this.stuck.cycle + 45) {
                const isStuck = dist > this.stuck.dist - 40 && (dist > 300 || Matter.Query.rayAny(map, center, this.seePlayer.position))
                this.stuck.tries = isStuck ? this.stuck.tries + 1 : 0
                this.stuck.cycle = simulation.cycle
                this.stuck.dist = dist
            }
            const heading = this.stuck.tries ? Vector.normalise(Vector.add(toTarget, Vector.mult(Vector.perp(toTarget), this.stuck.tries % 2 ? 1 : -1))) : toTarget
            const share = this.membrane.length / this.membraneSize
            const forward = Vector.dot(velocity, toTarget)
            const drive = Math.max(0, 1 - forward / (this.flySpeed * share)) //ease off at top speed
            const side = Vector.sub(velocity, Vector.mult(toTarget, forward)) //damp sideways drift so it doesn't circle the player
            for (const node of this.membrane) {
                let push = heading
                if (node.into) { //slide along walls instead of pushing into them
                    const dot = Vector.dot(heading, node.into)
                    if (dot > 0) {
                        const along = Vector.sub(heading, Vector.mult(node.into, dot))
                        const length = Vector.magnitude(along)
                        push = length > 0.1 ? Vector.mult(along, 1 / length) : { x: 0, y: 0 }
                    }
                }
                node.force.x += (push.x * this.flyMag * drive * share - side.x * 0.03 / deltaTime2) * node.mass
                node.force.y += (push.y * this.flyMag * drive * share - side.y * 0.03 / deltaTime2) * node.mass
            }
            return true
        }
        me.crawl = function (center, velocity) { //nodes touching the map stick to it and crawl along it toward the player, it hops when the player is up on something or when it's stuck, returns true if it's on the ground
            const ring = this.membrane
            const sub = Vector.sub(this.seePlayer.position, center)
            const toTarget = this.slide ? { x: this.slide, y: 0 } : Vector.normalise(sub)
            const isOnPlayer = Vector.magnitudeSquared(Vector.sub(player.position, center)) < 0.25 * this.baseRadius * this.baseRadius
            const drive = isOnPlayer ? 0 : Math.max(0, 1 - Vector.dot(velocity, toTarget) / this.crawlSpeed) //ease off at top speed, and stop crawling when on top of the player so it doesn't fold itself up
            const isGrounded = ring.some(node => node.into && node.into.y > 0.5)
            let leftWalls = 0 //nodes sticking to walls on each side
            let rightWalls = 0
            for (const node of ring) {
                const into = node.into
                if (!into) continue
                const toward = this.slide ? toTarget : Vector.normalise(Vector.sub(this.seePlayer.position, node.position)) //from each node, so it funnels into a hole or gap the player went through
                const dot = Vector.dot(toward, into)
                //stick to surfaces it's crawling along, not ones facing away from where it's going or a floor in the way, like around a hole it's dropping through
                //and only hang from ceilings when it's off the ground, like going up a shaft, not under the platform the player is on
                if (dot > -0.3 && !(dot > 0.7 && into.y > 0.5) && (into.y > -0.5 || !isGrounded)) {
                    node.force.x += into.x * this.adhesionMag * node.mass
                    node.force.y += into.y * this.adhesionMag * node.mass
                    if (into.x < -0.6) leftWalls++
                    if (into.x > 0.6) rightWalls++
                }
                const along = Vector.sub(toward, Vector.mult(into, dot))
                const length = Vector.magnitude(along)
                if (length > 0.2) {
                    node.force.x += along.x / length * this.crawlMag * drive * node.mass
                    node.force.y += along.y / length * this.crawlMag * drive * node.mass
                }
            }
            //climbing up a wall, or up a gap between walls like a shaft, but not just the end of a thin platform, ignore some gravity, and hug a wall or it tips away from it and falls off
            if (toTarget.y < -0.2 && (leftWalls + rightWalls > 2 || (leftWalls && rightWalls))) {
                const hug = leftWalls && rightWalls ? 0 : (rightWalls ? 1 : -1) * this.hugMag
                for (const node of ring) {
                    node.force.x += hug * node.mass
                    node.force.y -= this.cling * this.nodeGravity * node.mass
                }
            }
            if (this.hopY !== null) { //near the top of a hop drift toward the player, so it rises past a ledge before drifting over it
                if (isGrounded && this.hopCD - 60 < simulation.cycle) {
                    this.hopY = null //landed
                } else if (center.y < this.hopY) {
                    const dir = sub.x > 0 ? 1 : -1
                    if (dir * velocity.x < 9 * this.speedScale && Math.abs(sub.x) > 30) {
                        for (const node of ring) node.force.x += dir * this.steerMag * node.mass
                    }
                }
            }
            if (simulation.cycle > this.stuck.cycle + 30) { //it's stuck when it's on the ground trying to crawl but isn't getting closer
                const moved = { x: center.x - this.stuck.x, y: center.y - this.stuck.y }
                const progress = Vector.dot(moved, toTarget)
                if (!isGrounded) {
                    if (progress > 30) this.stuck.tries = 0
                } else { //barely moving, not just turning around, and not already on the player
                    const isStuck = drive && progress < 12 && Vector.magnitudeSquared(moved) < 40 * 40 && Vector.magnitudeSquared(sub) > this.baseRadius * this.baseRadius
                    this.stuck.tries = isStuck ? this.stuck.tries + 1 : 0
                }
                this.stuck.cycle = simulation.cycle
                this.stuck.x = center.x
                this.stuck.y = center.y
            }
            if (!isGrounded || this.leapCount || this.hopCD > simulation.cycle) return isGrounded
            const isHigh = sub.y < -0.5 * this.baseRadius && (this.slide || Math.abs(sub.x) < 2.5 * this.baseRadius) //the player is up on something nearby, or it's already crawling out from under something to hop up to them
            const isStuck = this.stuck.tries > 1
            this.slide = 0
            if (!isHigh && !isStuck) return isGrounded
            //high enough for its bottom to clear the player's feet, and higher each time it's still stuck, like behind a wall
            const rise = Math.max(150 + 100 * Math.max(0, this.stuck.tries - 2), this.baseRadius - sub.y)
            const vy = Math.min(maxHopSpeed, (1.15 + rise / 5000) * Math.sqrt(2 * this.nodeGravity * deltaTime2 * rise)) //extra for air friction
            if (vy === maxHopSpeed && !isStuck) { //too high to reach
                this.hopCD = simulation.cycle + 30
                return isGrounded
            }
            //hopping into something overhead, like the platform the player is on, would get it caught under it, so check above its whole width up to the player's height
            const top = Math.min(center.y - this.baseRadius, this.seePlayer.position.y) - 50
            const isOver = x => Matter.Query.rayAny(map, { x, y: center.y }, { x, y: top })
            const left = isOver(center.x - 0.9 * this.baseRadius)
            const right = isOver(center.x + 0.9 * this.baseRadius)
            let hop
            if (isOver(center.x)) { //under something
                if (isStuck) { //scoot out one side and then the other
                    hop = { x: 9 * (sub.x > 0 ? 1 : -1) * (this.stuck.tries % 4 < 2 ? 1 : -1), y: -4 }
                    this.hopY = null
                } else { //crawl toward the closest spot with nothing overhead
                    this.hopCD = simulation.cycle + 10
                    for (let d = 0.5 * this.baseRadius; d < 5 * this.baseRadius; d += 0.5 * this.baseRadius) {
                        const isRight = !isOver(center.x + d)
                        const isLeft = !isOver(center.x - d)
                        if (isRight || isLeft) {
                            this.slide = (isRight && isLeft) ? (sub.x > 0 ? 1 : -1) : (isRight ? 1 : -1)
                            break
                        }
                    }
                    return isGrounded
                }
            } else if (left !== right && !isStuck) { //partly under something, like the end of a platform, crawl out the open side before hopping
                this.slide = left ? 1 : -1
                this.hopCD = simulation.cycle + 10
                return isGrounded
            } else { //hop straight up, squeezing through if it's a gap, then drift toward the player near the top
                hop = { x: 0, y: -vy }
                this.hopY = center.y - 0.85 * rise
            }
            this.hopCD = simulation.cycle + 75
            for (const node of ring) Matter.Body.setVelocity(node, hop)
            Matter.Body.setVelocity(this, hop)
            return isGrounded
        }
        me.leap = function (center, canLeap, fullness) { //pounce on the player when they're close and in the open, the membrane passes through them while in the air so it lands around them
            if (
                canLeap && this.leapCount === 0 && this.cd < simulation.cycle && !this.holes.length && !this.isEngulfing && fullness > 0.7 &&
                Vector.magnitudeSquared(Vector.sub(player.position, center)) < this.leapRange * this.leapRange &&
                !Matter.Query.rayAny(map, center, player.position) //leaping through a platform would skewer the membrane on it
            ) {
                this.cd = simulation.cycle + 300 + Math.floor(180 * Math.random())
                this.leapCount = Math.round(40 / this.speedScale) //slower leaps take longer to land
                this.setPlayerCollision(false)
                const leap = { //slow enough that it can't pass through a thin platform
                    x: Math.max(-14, Math.min(14, (player.position.x - center.x) / this.leapCount)),
                    y: Math.max(-14, Math.min(5, (player.position.y - center.y) / this.leapCount - 0.5 * this.nodeGravity * deltaTime2 * this.leapCount))
                }
                for (const node of this.membrane) Matter.Body.setVelocity(node, leap)
                Matter.Body.setVelocity(this, leap)
            }
        }
        me.drawMembrane = function () { //the inside, then the skin, white between armored nodes, and none over open holes
            const ring = this.membrane
            const n = ring.length
            ctx.beginPath();
            ctx.moveTo(ring[0].position.x, ring[0].position.y)
            for (let i = 1; i < n; i++) ctx.lineTo(ring[i].position.x, ring[i].position.y)
            ctx.closePath()
            ctx.fillStyle = `rgba(${o.rgb},0.8)`
            ctx.fill()
            ctx.lineWidth = 8
            ctx.lineCap = "round"
            for (const isArmor of [false, true]) {
                ctx.beginPath();
                for (let i = 0; i < n; i++) {
                    if (ring[i].linkNext.isOpen) continue
                    const b = ring[(i + 1) % n]
                    if ((ring[i].isArmored && b.isArmored) !== isArmor) continue
                    ctx.moveTo(ring[i].position.x, ring[i].position.y)
                    ctx.lineTo(b.position.x, b.position.y)
                }
                ctx.strokeStyle = isArmor ? "#fff" : color
                ctx.stroke()
            }
            ctx.lineCap = "butt"
            if (o.armorFraction) { //white outline on armored nodes
                ctx.beginPath();
                for (const node of ring) {
                    if (!node.isArmored) continue
                    ctx.moveTo(node.position.x + node.radius + 3, node.position.y)
                    ctx.arc(node.position.x, node.position.y, node.radius + 3, 0, 2 * Math.PI)
                }
                ctx.lineWidth = 5 + 3 * Math.random()
                ctx.strokeStyle = `rgba(255,255,255,${0.6 + 0.2 * Math.random()})`
                ctx.stroke()
            }
        }
        me.exposedDo = function () { //no membrane, the core falls and sits there until it passes a health threshold or runs out of time, then hops up and grows a new one
            this.regrowCount--
            this.force.y += this.mass * 0.001 //it can't move on its own without a membrane, it just falls
            this.center = { x: this.position.x, y: this.position.y }
            if (this.regrowCount < 0 && !this.isPhaseInvulnerable) { //ran out of time before passing a health threshold
                this.hopToRegrow()
            } else if (this.regrowCount < 0) {
                this.regrowCount = Infinity
                if (this.isSplitting) {
                    this.isSplitting = false
                    this.split()
                }
                this.growMembrane()
            }
        }
        me.do = function () {
            this.seePlayerByHistory(60);
            this.checkStatus();
            if (this.seePlayer.recall) this[o.healthBar]()
            if (this.isPhaseInvulnerable) this.drawPhaseOutline() //immune while it has a membrane
            if (this.membrane.length) {
                this.membraneDo()
            } else {
                this.exposedDo()
            }
        };
        me.growMembrane(!o.isGrowing)
        me.setExposed(false)
        return me
    },
    softSegmentDeath(who, isHead = false) { //soft boss segment died: unlock the next columns, and end the boss when only a couple segments are left
        who.isSoftBoss = false;
        let count = 0
        for (let i = 0, len = mob.length; i < len; i++) {
            if (mob[i].isSoftBoss && mob[i].softID === who.softID) count++
        }
        if (count < 3) { //kill the leftover segments and drop the boss power up
            for (let i = 0, len = mob.length; i < len; i++) {
                if (mob[i].isSoftBoss && mob[i].softID === who.softID) {
                    mob[i].onDeath = () => { }
                    mob[i].isDropPowerUp = false
                    mob[i].death()
                }
            }
            powerUps.spawnBossPowerUp(who.position.x, who.position.y)
        } else if (isHead) {
            who.isDropPowerUp = false;
            powerUps.spawnRandomPowerUp(who.position.x, who.position.y) // manual power up spawn to avoid spawning too many tech with "symbiosis"
        }
        if (!isHead) {
            spawn.afterDelay(1, () => {
                for (let i = 0, len = mob.length; i < len; i++) {
                    if (mob[i].isSoftBoss && mob[i].softID === who.softID) {
                        if (mob[i].col > who.col && mob[i].col <= who.col + 3) { //the next 3 columns can be damaged
                            mob[i].isInvulnerable = false
                            mob[i].damageReduction = mob[i].damageReductionMemory
                        } else if (mob[i].col === who.col - 1) { //the previous column slowly dies
                            mob[i].isDecay = true
                        }
                    }
                }
            })
        }
    },
    softBody(x, y, radius, softID, color = "hsl(0, 0%, 100%)") {
        let me = mobs.spawn(x + Math.random(), y + Math.random(), 5, radius, color) //);
        const lineWidth = Math.floor(radius / 2)
        // me.tier = 2
        me.isBoss = true;
        me.isDropPowerUp = false
        me.isSoftBoss = true;
        me.softID = softID
        me.memory = Infinity;
        me.isVerticesChange = true
        me.frictionAir = 0
        me.friction = 0
        me.frictionStatic = 0
        me.seePlayerFreq = Math.floor(11 + 7 * Math.random())
        me.seeAtDistance2 = 200000 //1400000;
        me.accelMag = 0.0003;
        me.restitution = 1
        me.inertia = Infinity
        me.isInvulnerable = false
        me.damageReduction = 0.24
        me.damageReductionMemory = me.damageReduction

        // me.stroke = "transparent"
        me.collisionFilter.mask = cat.player | cat.bullet | cat.body | cat.map// | cat.mob
        me.leaveBody = false;
        me.onDamage = function () {
            for (let i = 0; i < mob.length; i++) { //alert
                if (mob[i].softID === this.softID) mob[i].locatePlayer();
            }
        }
        me.onDeath = function () { spawn.softSegmentDeath(this) }
        me.do = function () {
            // if (this.seePlayer.recall) this.healthBar2()
            Matter.Body.setAngularVelocity(this, this.angularVelocity * 0.9)
            if (this.heads) spawn.softSegmentAwareness(this)
            this.checkStatus();
            if (this.isDecay) {
                this.health -= 0.001
                if ((this.health < 0.01 || isNaN(this.health)) && this.alive) this.death();
                this.alwaysSeePlayer();
                this.attraction();
            }
            if (this.isPhaseInvulnerable) {
                this.drawPhaseOutline(lineWidth)
            }

        }
    },
    softFlutter(x, y, radius, softID, isLeftWing) {
        let me = mobs.spawn(x, y, 7, radius, "hsl(0, 0%, 100%)");
        const lineWidth = Math.floor(radius / 2)
        me.tier = 1
        Matter.Body.setDensity(me, 0.002); //extra dense //normal is 0.001 //makes effective life much larger
        // me.damageReduction = 0.04 
        me.isBoss = true;
        me.isDropPowerUp = false
        me.inertia = Infinity
        me.isSoftBoss = true;
        me.softID = softID
        me.memory = Infinity;
        me.isInvulnerable = false
        me.damageReduction = 0.24
        me.damageReductionMemory = me.damageReduction

        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        Matter.Body.rotate(me, Math.random() * Math.PI * 2);
        me.accelMag = 0.0007
        me.frictionAir = 0.04;
        me.memory = 240;
        me.restitution = 1;
        me.frictionStatic = 0;
        me.friction = 0;
        me.leaveBody = false;
        me.onDamage = function () {
            for (let i = 0; i < mob.length; i++) { //alert
                if (mob[i].softID === this.softID) mob[i].locatePlayer();
            }
        }
        me.onDeath = function () { spawn.softSegmentDeath(this) }
        me.flapRadius = 100 + radius * 3
        me.flapRate = 0.13
        me.do = function () {
            if (this.heads) spawn.softSegmentAwareness(this)
            this.checkStatus();
            ctx.fillStyle = `hsla(${160 + 40 * Math.random()}, 100%, ${25 + 25 * Math.random() * Math.random()}%, 0.2)`; //"rgba(0,235,255,0.3)";   // ctx.fillStyle = `hsla(44, 79%, 31%,0.4)`; //"rgba(0,235,255,0.3)";

            this.wing(this.angle + 0.3 * Math.sin(simulation.cycle * this.flapRate), this.flapRadius)

            if (this.isDecay) {
                this.health -= 0.001
                if ((this.health < 0.01 || isNaN(this.health)) && this.alive) this.death();
                this.alwaysSeePlayer();
                this.attraction();
            }
            if (this.isPhaseInvulnerable) {
                this.drawPhaseOutline(lineWidth)
            }
        };
    },
    softStinger(x, y, radius, softID) {
        const color = '#5bc'
        let me = mobs.spawn(x, y, 7, radius, color);
        me.tier = 1
        me.softID = softID
        me.isBoss = true;
        me.isSoftBoss = true;
        Matter.Body.setDensity(me, 0.0036); //normal is 0.001
        me.isInvulnerable = false
        me.damageReduction = 0.13

        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        Matter.Body.rotate(me, Math.random() * Math.PI * 2);
        me.accelMag = 0.008
        me.frictionAir = 0;
        me.friction = 0
        me.frictionStatic = 0
        // me.seePlayerFreq = 40 + Math.floor(13 * Math.random())
        me.memory = 240;
        me.restitution = 1;
        me.frictionStatic = 0;
        me.friction = 0;
        me.fireDir = { x: 0, y: 0 }
        me.turnScale = spawn.fasterBoss(1.2)

        me.onDeath = function () { spawn.softSegmentDeath(this, true) }
        me.healthDisplay = function () {
            if (this.seePlayer.recall) this.healthBar1()
        }
        me.do = function () {
            this.healthDisplay()
            this.seePlayerByHistory()
            this.checkStatus();
            if (this.seePlayer.recall) {
                this.thrustTowardPlayer(0.00002 * this.turnScale) //turns faster when faster mobs speeds up the head, so it doesn't swing wide
                this.frictionAir = 0.11
                if (this.distanceToPlayer() < 2000) this.stingerBeam(color, 350 - 70 * Math.random(), 0.003 * this.damageScale())
            }
            if (this.isPhaseInvulnerable) {
                this.drawPhaseOutline()
            }
        };
    },
    softSlicer(x, y, radius, softID) {
        const sides = 5
        let me = mobs.spawn(x, y, sides, radius, "rgba(182, 99, 124, 1)");
        me.tier = 2
        me.memory = 240 //the head is the only part that sees, used by caterpillar and mayfly bosses
        me.softID = softID
        me.isBoss = true;
        me.isSoftBoss = true;
        Matter.Body.setDensity(me, 0.0036); //normal is 0.001
        me.isInvulnerable = false
        me.damageReduction = 0.1

        me.accelMag = 0.002;
        me.frictionStatic = 0;
        me.friction = 0;
        me.frictionAir = 0;
        me.restitution = 1
        me.delay = 50 + Math.floor(20 * Math.random())
        me.cd = Infinity;
        me.cycle = 0;
        me.swordVertex = 1
        me.swordRadiusInitial = radius / 2;
        me.swordRadius = me.swordRadiusInitial;
        me.swordRadiusMax = 580
        me.swordRadiusGrowRateInitial = 1.1
        me.swordRadiusGrowRate = me.swordRadiusGrowRateInitial//me.swordRadiusMax * (0.009 + 0.0002 * simulation.difficulty)
        me.isSlashing = false;
        me.swordDamage = 0.02 * me.damageScale()
        me.laserAngle = 3 * Math.PI / 5

        me.onDeath = function () { spawn.softSegmentDeath(this, true) }
        me.do = function () {
            this.seePlayerByHistory()
            this.checkStatus();
            if (this.seePlayer.recall) {
                this.healthBar2()
                const target = this.playerTarget()
                if ((!m.isCloak || this.seePlayer.recall) && Vector.magnitude(Vector.sub(target, this.position)) < 500) {
                    if (!this.isSlashing && m.immuneCycle < m.cycle && !Matter.Query.rayAny(map, this.position, target)) this.sword = this.swordWaiting
                }
            }
            this.attraction();
            this.sword() //does various things depending on what stage of the sword swing
            if (this.isPhaseInvulnerable) {
                this.drawPhaseOutline()
            }
        };
        me.sword = () => { } //base function that changes during different aspects of the sword swing
        const swordGrow = me.swordGrow
        me.swordGrow = function () {
            Matter.Body.setAngularVelocity(this, 0.99 * this.angularVelocity)
            swordGrow.call(this)
        }
    },
    growBossCulture(x, y, radius = 17, nodes = 12 + Math.min(10, simulation.difficulty * 0.25)) {
        const buffID = Math.random()
        const sideLength = 200 + 50 * Math.sqrt(nodes) // distance between each node mob
        for (let i = 0; i < nodes; ++i) {
            const angle = 2 * Math.PI * Math.random()
            const mag = Math.max(radius, sideLength * (1 - Math.pow(Math.random(), 1.5))) //working on a distribution that is circular, random, but not too focused in the center
            spawn.growBoss(x + mag * Math.cos(angle), y + mag * Math.sin(angle), radius, buffID);
        }
        spawn.constrain2AdjacentMobs(nodes, 0.0001, false); //loop mobs together
    },
    growBoss(x, y, radius, buffID) {
        let me = mobs.spawn(x + Math.random(), y + Math.random(), 6, radius, "hsl(144, 15%, 50%)") //);
        me.tier = 2
        me.isBoss = true;
        me.isBuffBoss = true;
        me.buffID = buffID
        me.memory = Infinity;
        me.isVerticesChange = true
        me.frictionAir = 0.012
        me.seePlayerFreq = Math.floor(11 + 7 * Math.random())
        me.seeAtDistance2 = 200000 //1400000;
        me.stroke = "transparent"
        me.collisionFilter.mask = cat.player | cat.bullet | cat.body //| cat.map   //"rgba(255,60,0,0.3)"

        me.buffCount = 0
        me.accelMag = 0.00005 * spawn.fasterBoss(1.2) //* simulation.accelScale;
        me.setBuffed = function () {
            this.buffCount++
            this.accelMag += 0.000024 * spawn.fasterBoss(1.2) //* Math.sqrt(simulation.accelScale)  
            this.fill = `hsl(144, ${5 + 10 * this.buffCount}%, 50%)`
            const scale = 1.135;
            Matter.Body.scale(this, scale, scale);
            this.radius *= scale;

            // this.isInvulnerable = true
            // if (this.damageReduction) this.startingDamageReduction = this.damageReduction
            // this.damageReduction = 0
            // this.invulnerabilityCountDown = simulation.difficulty
        }
        me.onDeath = function () {
            this.isBuffBoss = false;
            let count = 0 //count other cells by id
            for (let i = 0, len = mob.length; i < len; i++) {
                if (mob[i].isBuffBoss && mob[i].buffID === this.buffID) {
                    count++
                    mob[i].setBuffed()
                }
            }
            if (count < 1) { //only drop a power up if this is the last cell
                powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            } else {
                this.leaveBody = false;
                this.isDropPowerUp = false;
                powerUps.spawnRandomPowerUp(this.position.x, this.position.y) // manual power up spawn to avoid spawning too many tech with "symbiosis"
            }
        }
        me.damageReduction = 0.2
        //required setup for invulnerable
        // me.isInvulnerable = false
        me.invulnerabilityCountDown = 0
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar2()
            this.alwaysSeePlayer();
            this.checkStatus();
            this.attraction();
            if (!(simulation.cycle % this.seePlayerFreq)) { //move away from other mobs
                const repelRange = 100 + 4 * this.radius
                const attractRange = 240
                for (let i = 0, len = mob.length; i < len; i++) {
                    if (mob[i].isBuffBoss && mob[i].id !== this.id) {
                        const sub = Vector.sub(this.position, mob[i].position)
                        const dist = Vector.magnitude(sub)
                        if (dist < repelRange) {
                            this.force = Vector.mult(Vector.normalise(sub), this.mass * 0.002)
                        } else if (dist > attractRange) {
                            this.force = Vector.mult(Vector.normalise(sub), -this.mass * 0.002)
                        }
                    }
                }
            }
        }
    },
    powerUpBossBaby(x, y, vertices = 9, radius = 60) {
        let me = mobs.spawn(x, y, vertices, radius, "rgba(225,240,245,0.4)"); //"rgba(120,140,150,0.4)"
        me.tier = 2
        me.isBoss = true;
        me.frictionAir = 0.006
        me.seeAtDistance2 = 1000000;
        me.accelMag = (0.0004 + 0.0003 * simulation.accelScale) * spawn.fasterBoss(1.2);
        // Matter.Body.setDensity(me, 0.001); //normal is 0.001
        me.collisionFilter.mask = cat.bullet | cat.player | cat.body | cat.map
        me.memory = 240;
        me.seePlayerFreq = 17
        me.lockedOn = null;
        if (vertices === 9) {
            //on primary spawn
            powerUps.spawnBossPowerUp(me.position.x, me.position.y)
            powerUps.spawn(me.position.x, me.position.y, "heal");
            powerUps.spawn(me.position.x, me.position.y, "ammo");
            powerUps.spawn(me.position.x, me.position.y, "ammo");
        } else if (!m.isCloak) {
            me.foundPlayer();
        }
        me.damageReduction = 0.2625
        mobs.statusInvincible(me, 36 + 1.2 * simulation.difficulty)
        me.onHit = function () { //run this function on hitting player
            if (powerUps.ejectTech()) {
                powerUps.ejectGraphic("150, 138, 255");
                // powerUps.spawn(m.pos.x + 60 * (Math.random() - 0.5), m.pos.y + 60 * (Math.random() - 0.5), "ammo");
                // powerUps.spawn(m.pos.x + 60 * (Math.random() - 0.5), m.pos.y + 60 * (Math.random() - 0.5), "research");
                this.accelMag *= 1.2 //reduced effect
                Matter.Body.setDensity(this, this.density * 1.3);
            }
        };
        me.onDeath = function () {
            this.leaveBody = false;
            if (vertices > 3) {
                this.isDropPowerUp = false;
                spawn.powerUpBossBaby(this.position.x, this.position.y, vertices - 1)
                Matter.Body.setVelocity(mob[mob.length - 1], { x: this.velocity.x, y: this.velocity.y })
            }
            for (let i = 0; i < powerUp.length; i++) if (!powerUp[i].isGrabbed && !powerUp[i].carriedBy?.alive) powerUp[i].collisionFilter.mask = cat.map | cat.powerUp
        };
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar2()
            // this.stroke = `hsl(0,0%,${80 + 25 * Math.sin(simulation.cycle * 0.01)}%)`
            // this.fill = `hsla(0,0%,${80 + 25 * Math.sin(simulation.cycle * 0.01)}%,0.3)`

            //steal all power ups
            if (this.alive) {
                for (let i = 0; i < Math.min(powerUp.length, this.vertices.length); i++) {
                    powerUp[i].collisionFilter.mask = 0
                    Matter.Body.setPosition(powerUp[i], this.vertices[i])
                    Matter.Body.setVelocity(powerUp[i], { x: 0, y: 0 })
                }
            }
            this.seePlayerByHistory(50);
            this.attraction();
            this.checkStatus();
        };
    },
    powerUpBoss(x, y, vertices = 9, radius = 130) {
        let me = mobs.spawn(x, y, vertices, radius, "transparent");
        me.tier = 3
        me.isBoss = true;
        me.frictionAir = 0.01
        me.seeAtDistance2 = 1000000;
        me.accelMag = (0.0002 + 0.0004 * simulation.accelScale) * spawn.fasterBoss(1.2);
        Matter.Body.setDensity(me, 0.0003); //normal is 0.001
        me.collisionFilter.mask = cat.bullet | cat.player | cat.body
        me.memory = Infinity;
        me.seePlayerFreq = 30
        me.lockedOn = null;
        if (vertices === 9) {
            //on primary spawn
            powerUps.spawnBossPowerUp(me.position.x, me.position.y)
            powerUps.spawn(me.position.x, me.position.y, "heal");
            powerUps.spawn(me.position.x, me.position.y, "ammo");
            powerUps.spawn(me.position.x, me.position.y, "ammo");
            powerUps.spawn(me.position.x, me.position.y, "ammo");
        } else if (!m.isCloak) {
            me.foundPlayer();
        }

        me.damageReduction = 0.2556
        mobs.statusInvincible(me, 30 + simulation.difficulty)

        me.onHit = function () { //run this function on hitting player
            if (powerUps.ejectTech()) {
                powerUps.ejectGraphic("150, 138, 255");
                // powerUps.spawn(m.pos.x + 60 * (Math.random() - 0.5), m.pos.y + 60 * (Math.random() - 0.5), "ammo");
                // powerUps.spawn(m.pos.x + 60 * (Math.random() - 0.5), m.pos.y + 60 * (Math.random() - 0.5), "research");
                this.accelMag *= 1.2 //reduced effect
                Matter.Body.setDensity(this, this.density * 1.3);
            }
        };
        me.onDeath = function () {
            this.leaveBody = false;
            if (vertices > 3) {
                this.isDropPowerUp = false;
                spawn.powerUpBoss(this.position.x, this.position.y, vertices - 1)
                Matter.Body.setVelocity(mob[mob.length - 1], { x: this.velocity.x, y: this.velocity.y })
            }
            for (let i = 0; i < powerUp.length; i++) if (!powerUp[i].isGrabbed && !powerUp[i].carriedBy?.alive) powerUp[i].collisionFilter.mask = cat.map | cat.powerUp
            for (let i = 0; i < 40; i++) this.colors();
        };
        me.colors = function () {
            const unit = Vector.rotate({ x: 1, y: 0 }, Math.random() * 6.28)
            const where = Vector.add(this.position, Vector.mult(unit, 700 - 500 * Math.random() * Math.random()))
            const colors = ["#0ae", "#f55", "#f7b", "#0eb", "#467", "hsl(246,100%,77%)", "#0cf", "#26a"]
            simulation.drawList.push({ //add dmg to draw queue
                x: where.x,
                y: where.y,
                radius: 5 + 10 * Math.random(),
                color: colors[Math.floor(Math.random() * colors.length)], //#0cf
                time: 17//4 + Math.floor(15 * Math.random())
            });
        }
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar3()
            this.stroke = `hsl(0,0%,${80 + 25 * Math.sin(simulation.cycle * 0.01)}%)`
            if (this.alive) {
                for (let i = 0; i < Math.min(powerUp.length, this.vertices.length); i++) {
                    powerUp[i].collisionFilter.mask = 0
                    Matter.Body.setPosition(powerUp[i], this.vertices[i])
                    Matter.Body.setVelocity(powerUp[i], { x: 0, y: 0 })
                }
            }

            this.seePlayerCheckByDistance();
            this.attraction();
            this.checkStatus();

            //aura around boss so it can bee seen more easily even when inside walls
            if (!(simulation.cycle % 5)) this.colors();
        };
    },
    grower(x, y, radius = 15) {
        let me = mobs.spawn(x, y, 7, radius, "hsl(144, 15%, 50%)");
        me.tier = 1
        me.isVerticesChange = true
        me.big = false; //required for grow
        me.accelMag = 0.00045 * simulation.accelScale * spawn.fasterMobs(1.2);
        me.collisionFilter.mask = cat.map | cat.body | cat.bullet | cat.player //can't touch other mobs
        // me.onDeath = function () { //helps collisions functions work better after vertex have been changed
        //   this.vertices = Matter.Vertices.hull(Matter.Vertices.clockwiseSort(this.vertices))
        // }
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar1()
            this.seePlayerByLookingAt();
            this.checkStatus();
            this.attraction();
            this.grow();
        };
    },
    springer(x, y, radius = 20 + Math.ceil(Math.random() * 35)) {
        let me = mobs.spawn(x, y, 10, radius, "#b386e8");
        me.tier = 2
        me.friction = 0;
        me.frictionAir = 0.006;
        me.lookTorque = 0.0000008; //controls spin while looking for player
        me.g = 0.0002; //required if using this.gravity
        me.seePlayerFreq = Math.floor((40 + 25 * Math.random()) / spawn.fasterMobs(1.2)); //also how often it steps
        spawn.springLegs(me, radius, 0.00014 * spawn.fasterMobs(1.2) ** 2, 0.0005) //springs stiffer by the square of the step rate, so it walks at the step rate
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar2()
            this.gravity();
            this.searchSpring();
            this.checkStatus();
            this.springAttack();
        };
        me.onDeath = function () {
            this.removeCons();
        };
        spawn.shield(me, x, y);
    },
    hopsploder(x, y, radius = 35) {
        let me = mobs.spawn(x, y, 5, radius, "rgb(33, 174, 160)");
        me.tier = 4
        Matter.Body.setDensity(me, 0.004); //normal is 0.001
        me.accelMag = 0.05;
        me.g = 0.0032; //required if using this.gravity
        me.frictionAir = 0.01;
        me.friction = 1
        me.frictionStatic = 1
        me.restitution = 0;
        me.delay = 100 * spawn.fasterMobs(0.5)
        me.randomHopFrequency = 210 + Math.floor(Math.random() * 60);
        me.randomHopCD = simulation.cycle + me.randomHopFrequency;
        Matter.Body.rotate(me, Math.random() * Math.PI);
        spawn.shield(me, x, y);
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar4()
            this.gravity();
            this.seePlayerCheck();
            this.checkStatus();
            this.hop(() => spawn.grenade(this.position.x, this.position.y + radius, this.tier, 30, 350, 6))
        };
    },
    setupZoomer(me, sides, radius, speed, healthBar) {
        me.g = 0.003;
        me.frictionAir = 0.01;
        me.restitution = 0;
        me.damageReduction /= 1.5;
        me.collisionFilter.mask &= ~(cat.body | cat.mob); //rolls past blocks and other mobs
        me.zoomSpeed = speed;
        me.dir = Math.random() < 0.5 ? 1 : -1;
        me.surfaceOffset = radius * Math.cos(Math.PI / sides);
        me.turnAroundCycles = 540 + Math.floor(Math.random() * 180); //9 to 12 seconds at 60 cycles/s
        me.outOfSightCycles = 0;
        me.returnGrace = 0;
        me.canSeeSpawn = true;
        me.smoothNormal = { x: 0, y: -1 };
        me.follower = null;
        me.fall = function () {
            if (this.seePlayer.recall || this.health < 1) this[healthBar]();
            this.seePlayerCheck();
            this.checkStatus();
            this.gravity();
            if (Matter.Query.collides(this, map).length > 0) {
                this.follower = level.mapEdgeFollower(this.position.x, this.position.y, this.dir);
                if (this.follower.body) {
                    this.smoothNormal.x = this.follower.normal.x;
                    this.smoothNormal.y = this.follower.normal.y;
                    if (level.mapEdgeGeometry.pointInMap(this.spawnPos.x, this.spawnPos.y)) {
                        this.spawnPos = {
                            x: this.follower.position.x + this.smoothNormal.x * this.surfaceOffset,
                            y: this.follower.position.y + this.smoothNormal.y * this.surfaceOffset,
                        };
                    }
                    this.collisionFilter.mask &= ~cat.map;
                    this.outOfSightCycles = 0;
                    this.returnGrace = 0;
                    this.canSeeSpawn = true;
                    this.do = this.crawl;
                }
            }
        };
        me.crawl = function () {
            if (this.seePlayer.recall || this.health < 1) this[healthBar]();
            this.seePlayerCheck();
            this.checkStatus();
            if (!this.follower || !this.follower.body || !map.includes(this.follower.body)) {
                this.collisionFilter.mask |= cat.map;
                this.follower = null;
                this.do = this.fall;
                return;
            }
            const speedScale = this.isStunned || this.isStabbing ? 0 : (this.isSlowed ? 0.4 : 1);
            if (speedScale > 0) {
                const step = this.zoomSpeed * speedScale;
                this.follower.travel(step);
                const blend = 0.35;
                const nx = this.smoothNormal.x + (this.follower.normal.x - this.smoothNormal.x) * blend;
                const ny = this.smoothNormal.y + (this.follower.normal.y - this.smoothNormal.y) * blend;
                const nlen = Math.hypot(nx, ny);
                if (nlen > 0.01) {
                    this.smoothNormal.x = nx / nlen;
                    this.smoothNormal.y = ny / nlen;
                } else {
                    this.smoothNormal.x = this.follower.normal.x;
                    this.smoothNormal.y = this.follower.normal.y;
                }
                const targetX = this.follower.position.x + this.smoothNormal.x * this.surfaceOffset;
                const targetY = this.follower.position.y + this.smoothNormal.y * this.surfaceOffset;
                //the physics step after this moves it again by this velocity, which is what makes it flicker ahead and back as it goes
                //capped just above what a corner gives, so a knock from a bullet or explosion can't throw it far off the wall and back, over and over
                let dx = targetX - this.position.x;
                let dy = targetY - this.position.y;
                const jump = Math.hypot(dx, dy);
                const maxJump = this.zoomSpeed + 0.6 * this.surfaceOffset;
                if (jump > maxJump) {
                    const scale = (jump > 2 * maxJump ? step : maxJump) / jump; //a hard knock goes straight back to its usual flicker, or it would swing at the cap for seconds
                    dx *= scale;
                    dy *= scale;
                }
                Matter.Body.setPosition(this, { x: targetX, y: targetY });
                Matter.Body.setVelocity(this, { x: dx, y: dy });
                Matter.Body.setAngle(this, this.angle + (step * this.follower.direction) / this.surfaceOffset);

                if (!((simulation.cycle + this.index) % 6)) {
                    this.canSeeSpawn = !Matter.Query.rayAny(map, this.position, this.spawnPos);
                }
                if (this.canSeeSpawn) {
                    this.outOfSightCycles = 0;
                    this.returnGrace = 0;
                } else {
                    this.outOfSightCycles += speedScale;
                    if (this.outOfSightCycles >= this.turnAroundCycles + this.returnGrace) {
                        this.follower.reverse();
                        this.outOfSightCycles = 0;
                        this.returnGrace = 60;
                    }
                }
            } else {
                Matter.Body.setVelocity(this, { x: 0, y: 0 });
            }
        };
        me.do = me.fall;
    },
    zoomer(x, y, radius = 28 + Math.ceil(Math.random() * 14)) {
        const sides = 6;
        let me = mobs.spawn(x, y, sides, radius, "rgb(245, 130, 50)");
        me.tier = 1;
        spawn.shield(me, x, y);
        spawn.setupZoomer(me, sides, radius, 6 * spawn.fasterMobs(1.2), "healthBar1");
    },
    zoomer2(x, y, radius = 32 + Math.ceil(Math.random() * 14)) {
        const sides = 8;
        let me = mobs.spawn(x, y, sides, radius, "rgb(215, 45, 70)");
        me.tier = 2;
        Matter.Body.setDensity(me, 0.0012); //normal is 0.001
        spawn.shield(me, x, y);
        spawn.setupZoomer(me, sides, radius, 15.5 * spawn.fasterMobs(1.2), "healthBar2");
        spawn.setupZoomerJump(me, radius);
    },
    zoomer3(x, y, radius = 32 + Math.ceil(Math.random() * 14)) { //a zoomer2 that stops to stab when it gets close to the player
        const sides = 8;
        let me = mobs.spawn(x, y, sides, radius, "rgb(130, 20, 85)");
        me.tier = 3;
        Matter.Body.setDensity(me, 0.0012); //normal is 0.001
        spawn.shield(me, x, y);
        spawn.setupZoomer(me, sides, radius, 15.5 * spawn.fasterMobs(1.2), "healthBar3");
        spawn.setupZoomerJump(me, radius);
        const swordRadiusMax = 350;
        const stabRange = 300; //from its center, so the swords reach past the player
        const growCycles = 10; //to go out, and to come back in
        const stabCycles = 30 + 2 * growCycles; //half a second all the way out
        me.isStabbing = false; //crawl waits while this is true
        me.stabCycle = 0;
        me.nextStab = 0;
        me.swordDamage = 0.03 * me.damageScale();
        me.spearColor = ["rgba(130, 20, 85, 0.2)", "rgba(130, 20, 85, 0.85)"];
        me.swordDirection = function (vertex) { //straight out from the center, null if it would go into the surface it's on
            const sub = Vector.sub(vertex, this.position);
            return Vector.dot(sub, this.smoothNormal) > -0.2 * radius ? Vector.normalise(sub) : null;
        };
        me.canSwordsHit = function () { //would any sword reach the player at full length, without a wall or block in the way
            return this.vertices.some(vertex => {
                const direction = this.swordDirection(vertex);
                if (!direction) return false;
                const end = Vector.add(vertex, Vector.mult(direction, swordRadiusMax));
                const who = vertexCollision(this.position, end, [map, body, [playerBody, playerHead]]).who; //from the center, in case the vertex is poking into a wall
                return who === playerBody || who === playerHead;
            });
        };
        me.stab = function () { //a sword from each vertex that isn't against the surface it's on, out, held, and then back in
            if (this.isStunned || ++this.stabCycle >= stabCycles) {
                this.isStabbing = false;
                return;
            }
            Matter.Body.setAngularVelocity(this, 0); //a hit can't swing the swords around
            this.swordRadius = swordRadiusMax * Math.min(1, this.stabCycle / growCycles, (stabCycles - this.stabCycle) / growCycles);
            for (const vertex of this.vertices) {
                const direction = this.swordDirection(vertex);
                if (direction) this.laserSpear(vertex, Math.atan2(direction.y, direction.x));
            }
        };
        const zoomerCrawl = me.crawl;
        me.crawl = function () {
            zoomerCrawl.call(this);
            if (this.do !== this.crawl) { //the map it was on is gone
                this.isStabbing = false;
            } else if (this.isStabbing) {
                this.stab();
            } else if (
                this.nextStab < simulation.cycle &&
                !((simulation.cycle + this.idlePhase) % 6) && //canSwordsHit is slow, and a wall can block it for a long time
                !this.isStunned &&
                !m.isCloak &&
                this.distanceToPlayer2() < stabRange * stabRange &&
                this.canSwordsHit()
            ) {
                Matter.Body.setVelocity(this, { x: 0, y: 0 }); //stop right here, so the swords go where canSwordsHit looked
                Matter.Body.setAngularVelocity(this, 0);
                this.isStabbing = true;
                this.stabCycle = 0;
                this.nextStab = simulation.cycle + stabCycles + 120; //rolls for at least 2 seconds between stabs
            }
        };
    },
    setupZoomerJump(me, radius) { //zoomer2 and zoomer3
        const color = me.fill;
        me.isCeilingJumpReady = true; //once, below half durability, even from a killing hit, heal to half, jump to another surface, and be immune for half a second
        me.onDamage = function () {
            if (!this.isCeilingJumpReady || !(this.health < 0.5) || !this.alive) return
            const isCrawling = this.do === this.crawl && this.follower && this.follower.body
            const normal = isCrawling ? this.follower.normal : { x: 0, y: -1 } //in the air it looks straight up
            const look = (dx, dy, range) => level.mapEdgeGeometry.raycastMap(this.position, { x: this.position.x + dx * range, y: this.position.y + dy * range }, null, true)
            let hit = look(normal.x, normal.y, 5000) //first straight out from the surface it's on
            if (!hit) { //then the closest surface it can see, but not the one it's on
                const best = 150 / 3000 //skip anything closer than 150, like the next wall of a corner
                for (let i = 0; i < 32; i++) {
                    const angle = i * Math.PI / 16
                    const dx = Math.cos(angle)
                    const dy = Math.sin(angle)
                    if (isCrawling && dx * normal.x + dy * normal.y < 0.1) continue //only away from its own surface
                    const h = look(dx, dy, 3000)
                    if (h && h.t > best && (!hit || h.t < hit.t)) hit = h
                }
            }
            if (!hit) return //nowhere to go, so no heal
            const follower = level.mapEdgeFollower(hit.x + hit.nx, hit.y + hit.ny, this.dir)
            if (!follower.body) return
            this.isCeilingJumpReady = false
            this.isStabbing = false //zoomer3 pulls its swords in to jump
            this.health = 0.5
            mobs.statusInvincible(this, 30) //immune to harm for half a second after the jump
            const from = { x: this.position.x, y: this.position.y }
            this.follower = follower
            this.smoothNormal.x = follower.normal.x
            this.smoothNormal.y = follower.normal.y
            this.spawnPos = { //the new spot it turns around for when it loses sight of it
                x: follower.position.x + follower.normal.x * this.surfaceOffset,
                y: follower.position.y + follower.normal.y * this.surfaceOffset,
            }
            Matter.Body.setPosition(this, this.spawnPos)
            Matter.Body.setVelocity(this, { x: 0, y: 0 })
            this.collisionFilter.mask &= ~cat.map
            this.outOfSightCycles = 0
            this.returnGrace = 0
            this.canSeeSpawn = true
            this.do = this.crawl
            const to = { x: this.position.x, y: this.position.y }
            simulation.ephemera.push({ //a stroke from the old spot to the new one that thins and fades over 10 cycles
                count: 10,
                do() {
                    ctx.beginPath()
                    ctx.moveTo(from.x, from.y)
                    ctx.lineTo(to.x, to.y)
                    ctx.lineWidth = 2 * radius * this.count / 10
                    ctx.lineCap = "round"
                    ctx.strokeStyle = color
                    ctx.globalAlpha = 0.6 * this.count / 10
                    ctx.stroke()
                    ctx.globalAlpha = 1
                    ctx.lineCap = "butt"
                    if (!simulation.paused && --this.count < 1) simulation.removeEphemera(this)
                },
            })
        };
    },
    hopper(x, y, radius = 35 + Math.ceil(Math.random() * 30)) {
        let me = mobs.spawn(x, y, 5, radius, "rgb(0,200,180)");
        me.tier = 1
        Matter.Body.setDensity(me, 0.0015); //normal is 0.001
        me.accelMag = 0.05;
        me.g = 0.0032; //required if using this.gravity
        me.frictionAir = 0.01;
        me.friction = 1
        me.frictionStatic = 1
        me.restitution = 0;
        me.delay = 100 * spawn.fasterMobs(0.5); //hop cooldowns are fixed by tier, not scaled by CDScale
        me.randomHopFrequency = 200 + Math.floor(Math.random() * 150);
        me.randomHopCD = simulation.cycle + me.randomHopFrequency;
        Matter.Body.rotate(me, Math.random() * Math.PI);
        spawn.shield(me, x, y);
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar1()
            this.gravity();
            this.seePlayerCheck();
            this.checkStatus();
            this.hop()
        };
    },
    hopperBaby(x, y, radius = 20 + Math.ceil(Math.random() * 15), canShield = true) {
        let me = mobs.spawn(x, y, 5, radius, "rgba(0, 220, 198, 1)");
        me.tier = 2
        Matter.Body.setDensity(me, 0.0015); //normal is 0.001
        me.g = 0.01; //required if using this.gravity
        me.frictionAir = 0.01;
        me.friction = 1
        me.frictionStatic = 1
        me.restitution = 0;
        me.randomHopFrequency = 40 + Math.floor(Math.random() * 260);
        me.randomHopCD = simulation.cycle + me.randomHopFrequency;
        me.hopCount = 0
        me.delay = (32 + Math.floor(4 * Math.random())) * spawn.fasterMobs(0.5)
        const bigHopDelay = 120 * spawn.fasterMobs(0.5)
        const hopLift = Math.sqrt(spawn.fasterMobs(1.3)) //hops at the player go 1.3x higher with faster mobs, 0.85x without, height goes with the square of the push
        Matter.Body.rotate(me, Math.random() * Math.PI);
        if (canShield) spawn.shield(me, x, y);
        me.doHop = function (angle, lift, normalY, bigDelay) { //every 7th hop is a big hop
            this.hopCount++;
            if (this.hopCount > 6) { //big hop
                this.hopCount = 0;
                this.cd = simulation.cycle + bigDelay;
                const forceMag = 0.07 * this.mass;
                this.force.x += forceMag * Math.cos(angle);
                this.force.y += (forceMag * Math.sin(angle) - 0.2 * this.mass) * lift; //antigravity
            } else { //normal hop
                this.cd = simulation.cycle + this.delay;
                const forceMag = 0.04 * this.mass;
                this.force.x += forceMag * Math.cos(angle);
                this.force.y += (forceMag * Math.sin(angle) - normalY * this.mass) * lift; //antigravity
            }
        };
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar2()
            this.gravity();
            this.seePlayerCheck();
            this.checkStatus();
            if (this.seePlayer.recall) {
                if (this.cd < simulation.cycle && this.isOnGround()) {
                    const angle = Math.atan2(this.seePlayer.position.y - this.position.y, this.seePlayer.position.x - this.position.x);
                    this.doHop(angle, hopLift, 0.08, bigHopDelay);
                }
            } else {
                this.checkHopTargets(60);
                //randomly hop if not aware of player
                if (this.randomHopCD < simulation.cycle && this.isOnGround()) {
                    this.randomHopCD = simulation.cycle + this.randomHopFrequency;
                    this.randomHopFrequency = Math.max(80, this.randomHopFrequency + (0.5 - Math.random()) * 150);
                    this.doHop(this.idleHopAngle(), 1, 0.1, 120);
                }
            }
        };
    },
    AStarBoss(x, y, radius = 75, options = {}) { //stays in place and launches AStars from its vertices, wherever the player is
        const o = {
            tier: 2, color: "rgb(255,110,0)", density: 0.003, damageReduction: 0.05,
            sides: 5,
            burst: 1, //AStars per launch, 2 come from opposite vertices, so it needs an even number of sides
            delay: 191, //cycles between launches
            isMover: false, //at half health it flies to one of the level's other mob locations
            isColorful: false, //wanders through random colors
            ...options
        }
        const me = mobs.spawn(x, y, o.sides, radius, o.color)
        me.tier = o.tier
        me.isBoss = true
        Matter.Body.setDensity(me, o.density) //normal is 0.001
        me.damageReduction = o.damageReduction
        me.frictionAir = 0.05
        me.memory = 420
        spawn.fixInPlace(me) //after a delay in case the level gets flipped left right
        me.shots = [] //its AStars that are still alive
        me.maxShots = 100
        me.fireDelay = o.delay * spawn.fasterBoss(0.8)
        me.charge = 0
        me.nextVertex = 0
        me.vertexIndex = function (i) { //where the next AStars launch from, in order
            const len = this.vertices.length
            return (this.nextVertex + (o.burst === 2 ? Math.floor(i / 2) + (i % 2) * len / 2 : i)) % len
        }
        me.nextLane = 0
        me.shotColor = o.color //what its next AStars look like
        const hues = [185, 202, 220, 270, 284, 305, 368, 403, 415] //cyan, blue, violet, red, and yellow, about the same change in color to the eye between each one, green is off the ends
        me.hueAt = (hues.length - 1) * Math.random() //where it is in hues
        me.hueTo = me.hueAt
        me.wanderColor = function () {
            const rate = 0.02 //about 7 seconds to go through every color
            while (Math.abs(this.hueTo - this.hueAt) < rate) this.hueTo = (hues.length - 1) * Math.random()
            this.hueAt += rate * Math.sign(this.hueTo - this.hueAt)
            const i = Math.floor(this.hueAt)
            this.fill = `hsl(${Math.round(hues[i] + (hues[i + 1] - hues[i]) * (this.hueAt - i)) % 360},100%,42%)`
        }
        me.trip = null //where it's flying to, corners and then the spot
        me.isMoved = !o.isMover
        if (o.isMover) { //the player can get to the places levels put mobs, and to the entrance and exit when none of those work
            const { enter, exit } = level
            const spots = spawn.randomMobPositions.map(({ x, y }) => ({ x, y }))
            seededShuffle(spots, Math.random)
            spots.push({ x: enter.x + 50, y: enter.y - 100 }, { x: exit.x + 50, y: exit.y - 100 })
            me.escapes = spots.filter(where => Vector.magnitude(Vector.sub(where, me.position)) > 1000)
            me.onLevelFlip = function (axis, offset) {
                for (const where of this.escapes) where[axis] = -where[axis] + offset
                if (this.trip) for (const where of this.trip) where[axis] = -where[axis] + offset
            }
        }
        me.onDamage = function () {
            if (this.isMoved || this.health > 0.5 || !this.alive) return
            this.isMoved = true
            this.health = 0.49
            this.isInvulnerable = true
            this.damageReduction = 0
        }
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            for (const who of this.shots) if (who.alive) who.death()
        }
        me.launch = function () {
            const open = []
            for (let i = 0, len = this.vertices.length; i < len; i++) { //skip any that are against a wall
                const index = this.vertexIndex(i)
                const out = Vector.normalise(Vector.sub(this.vertices[index], this.position))
                const where = Vector.add(this.vertices[index], Vector.mult(out, 10))
                if (!Matter.Query.rayAny(map, this.position, where)) open.push({ index, out, where })
            }
            if (!open.length) return
            const volley = []
            for (let i = 0; i < o.burst; i++) {
                const { out, where } = open[i % open.length]
                spawn.AStar(where.x, where.y, this.tier)
                const who = mob[mob.length - 1]
                Matter.Body.setVelocity(who, Vector.mult(out, 16))
                who.coast = 25 + Math.floor(20 * Math.random())
                if (o.burst > 1) { //every lane gets some, and they try to arrive together
                    who.lane = this.nextLane
                    this.nextLane = (this.nextLane + 1) % pathFinding.lanes
                    who.volley = volley
                    volley.push(who)
                }
                this.shots.push(who)
            }
            this.nextVertex = (open[0].index + 1) % this.vertices.length
            this.charge = 0
        }
        me.pin = function () { //done flying
            this.trip = null
            this.isInvulnerable = false
            this.damageReduction = o.damageReduction
            this.charge = 0
        }
        me.fly = function () {
            if (!this.trip) {
                if (!this.constraint) return //not pinned yet, the level could still get flipped
                this.trip = pathFinding.toPlaces(this.position, this.radius, this.escapes)
                if (!this.trip) {
                    this.pin()
                    return
                }
                let distance = 0
                this.trip.forEach((corner, i) => distance += Vector.magnitude(Vector.sub(corner, i ? this.trip[i - 1] : this.position)))
                this.tripSpeed = Math.max(13 * spawn.fasterBoss(1.2), distance / 360) //at most about 6 seconds
                Composite.remove(engine.world, this.constraint)
                cons.splice(cons.indexOf(this.constraint), 1)
                this.constraint = null
                this.pinnedMask = this.collisionFilter.mask
                this.collisionFilter.mask = 0 //nothing can stop it
            }
            const sub = Vector.sub(this.trip[0], this.position)
            if (Vector.magnitude(sub) > this.tripSpeed) {
                Matter.Body.setVelocity(this, Vector.mult(Vector.normalise(sub), this.tripSpeed))
            } else if (this.trip.length > 1) {
                this.trip.shift()
            } else {
                Matter.Body.setPosition(this, this.trip[0])
                Matter.Body.setVelocity(this, { x: 0, y: 0 })
                this.collisionFilter.mask = this.pinnedMask
                spawn.fixInPlace(this, 1, 1, 1)
                this.pin()
                return
            }
            ctx.beginPath() //show where it's going
            ctx.moveTo(this.position.x, this.position.y)
            for (const corner of this.trip) ctx.lineTo(corner.x, corner.y)
            ctx.lineWidth = 6
            ctx.strokeStyle = this.fill
            ctx.globalAlpha = 0.4
            ctx.stroke()
            ctx.globalAlpha = 1
        }
        me.do = function () {
            if (this.seePlayer.recall) this[`healthBar${o.tier}`]()
            this.seePlayerCheck()
            this.checkStatus()
            if (o.isColorful) {
                if (!((simulation.cycle + this.idlePhase) % pathFinding.refresh)) {
                    const route = pathFinding.toPlayer(this.position, 12)
                    if (route) this.shotColor = pathFinding.lengthColor(pathFinding.routeLength(this.position, route, player.position))
                }
                this.wanderColor()
            }
            if (this.isPhaseInvulnerable) {
                this.fly()
                this.drawPhaseOutline()
                Matter.Body.setAngularVelocity(this, 0.05)
                return
            }
            if (this.isStunned) return
            Matter.Body.setAngularVelocity(this, 0.01)
            if (this.charge < this.fireDelay) {
                this.charge++
            } else if (!m.isCloak && !(simulation.cycle % 6)) {
                this.shots = this.shots.filter(who => who.alive)
                if (this.shots.length + o.burst <= this.maxShots && pathFinding.toPlayer(this.position, 12)) this.launch()
            }
            //the next AStars grow on their vertices
            const size = 12 * this.charge / this.fireDelay
            ctx.beginPath()
            for (let i = 0; i < o.burst; i++) {
                const vertex = this.vertices[this.vertexIndex(i)]
                ctx.moveTo(vertex.x + size, vertex.y)
                ctx.arc(vertex.x, vertex.y, size, 0, 2 * Math.PI)
            }
            ctx.fillStyle = this.shotColor
            ctx.fill()
        }
    },
    AStarBoss3(x, y) { //launches pairs of faster AStars from opposite vertices that arrive together, and moves once at half health
        spawn.AStarBoss(x, y, 70, { tier: 3, color: pathFinding.lengthColor(Infinity), isColorful: true, damageReduction: 0.08, sides: 6, burst: 2, delay: 180, isMover: true })
        mob[mob.length - 1].mobName = "AStarBoss3" //for the death summary, or it would say AStarBoss
    },
    hopperBoss(x, y) { //chases the player's path with aimed hops, like a flea bullet, stabs in every direction when it lands a big hop, and tosses out eggs while it's invulnerable, every 1/4 of its health
        spawn.hopperBaby(x, y, 35, false) //same body, without a shield, but it hops like a flea bullet
        const me = mob[mob.length - 1];
        me.mobName = "hopperBoss" //for the death summary, or it would say hopperBaby
        me.isBoss = true;
        me.fill = "rgba(0,120,140,0.45)" //see-through, to show the eggs inside
        Matter.Body.setDensity(me, 0.003); //normal is 0.001, hops are per mass so this doesn't change them
        me.damageReduction = 0.0422 //effective health of 140
        me.startingDamageReduction = me.damageReduction
        me.isInvulnerable = false
        me.nextHealthThreshold = 0.75
        me.invulnerableCount = 0
        const bigHopDelay = 120 * spawn.fasterMobs(0.5)
        const phaseCycles = 60
        const phaseEggs = 9
        me.eggsToThrow = 0
        me.isBigHop = false //true from the start of a big hop until it lands
        me.isAirborne = false
        me.isStabbing = false
        me.isClimbing = false //true during a hop up to something higher, until the next hop
        me.lastHop = { x, y } //where the last hop started
        me.g = 0.002 //same as fleas
        me.frictionAir = 0 //so hops land where they're aimed
        me.seePlayerFreq = 20 //hops need to know where the player is now
        me.memory = 360
        const freeFriction = me.frictionAir
        const maxPush = 0.045 * spawn.fasterMobs(1.2) //limits how fast it goes sideways
        me.stabFriction = 0.5 //slows moving, like the swords are stuck in the walls
        me.swordRadiusInitial = me.radius / 2;
        me.swordRadius = me.swordRadiusInitial;
        me.swordRadiusMax = 467;
        me.swordHold = 0 //cycles left to stay all the way out
        me.swordRadiusGrowRateInitial = 1.35 //11 cycles out, a hold, and 11 back
        me.isRetracting = false
        me.swordDamage = 0.03 * me.damageScale()
        me.spearColor = ["rgba(0,130,130,0.2)", "rgba(0,115,115,0.85)"] //dark teal, close to its skin
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold && this.nextHealthThreshold > 0 && this.alive) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4
                this.isInvulnerable = true
                this.damageReduction = 0
                this.invulnerableCount = phaseCycles
                this.eggsToThrow = phaseEggs
            }
        };
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        me.eggsLeft = function () { //the ones it's throwing now, and the ones for later phases
            return this.eggsToThrow + phaseEggs * 4 * this.nextHealthThreshold
        }
        me.drawDetails = function () { //the eggs it has left
            ctx.beginPath()
            for (let i = 0, len = this.eggsLeft(); i < len; i++) { //packed in a spiral from the middle out, so the outer ones are thrown first
                const r = 0.125 * this.radius * Math.sqrt(i + 0.5)
                const angle = this.angle + 2.4 * i //about the golden angle
                const x = this.position.x + r * Math.cos(angle)
                const y = this.position.y + r * Math.sin(angle)
                ctx.moveTo(x + 0.1 * this.radius, y)
                ctx.arc(x, y, 0.1 * this.radius, 0, 2 * Math.PI)
            }
            ctx.fillStyle = "rgb(190,255,240)"
            ctx.fill()
        }
        me.throwEgg = function () { //tossed up and to alternating sides
            this.eggsToThrow--
            const side = this.eggsToThrow % 2 ? 1 : -1
            spawn.hopEgg(this.position.x, this.position.y, this.tier, { x: side * (2 + 12 * Math.random()), y: -4 - 8 * Math.random() })
        }
        me.findFloor = function () { //the direction into the floor it's touching, isOnGround also counts walls and ceilings
            for (const surfaces of [map, body]) {
                for (const hit of Matter.Query.collides(this, surfaces)) {
                    const sign = hit.bodyA === this ? -1 : 1
                    if (sign * hit.normal.y > 0.5) return { x: sign * hit.normal.x, y: sign * hit.normal.y }
                }
            }
            return null
        }
        me.checkLanding = function () {
            const floor = this.findFloor()
            if (!floor) {
                this.isAirborne = true
            } else if (this.isAirborne) {
                this.isBigHop = false
                this.cd = 0 //hop again right after the stab, a big hop's long cooldown only stops it from hopping off walls and ceilings
                this.isClimbing = false
                this.isStabbing = true
                this.floor = floor
                Matter.Body.setVelocity(this, { x: 0, y: 0 }) //lands hard, without sliding
                this.frictionAir = this.stabFriction
                this.swordRadius = this.swordRadiusInitial
                this.swordHold = 30 //half a second
                this.isRetracting = false
            }
        }
        me.stickToFloor = function () { //slam the closest side flat onto the floor, and hold it there
            const side = 2 * Math.PI / this.vertices.length
            let turn = Math.atan2(this.floor.y, this.floor.x) - this.angle
            turn -= side * Math.round(turn / side)
            Matter.Body.setAngle(this, this.angle + Math.max(-0.2, Math.min(0.2, turn))) //at most 4 cycles, turning toward a flat side never pushes it into the floor
            Matter.Body.setAngularVelocity(this, 0)
            this.force.x += this.mass * this.g * this.floor.x //turn gravity to point into the floor, so it doesn't slide down slopes
            this.force.y += this.mass * this.g * (this.floor.y - 1)
        }
        me.stab = function () { //a sword from every vertex and the middle of every face, out, held, and then back in
            if (this.isStunned) {
                this.isStabbing = false
                this.frictionAir = freeFriction
                return
            }
            this.stickToFloor()
            const sides = this.vertices.length
            for (let i = 0; i < sides; i++) {
                const vertex = this.vertices[i]
                const next = this.vertices[(i + 1) % sides]
                this.laserSpear(vertex, this.angle + (2 * i + 1) * Math.PI / sides)
                this.laserSpear({ x: 0.5 * (vertex.x + next.x), y: 0.5 * (vertex.y + next.y) }, this.angle + (2 * i + 2) * Math.PI / sides)
            }
            if (this.swordRadius > this.swordRadiusMax && !this.isRetracting) { //all the way out
                if (this.swordHold-- > 0) return
                this.isRetracting = true
            }
            if (this.isRetracting) this.swordRadius /= this.swordRadiusGrowRateInitial //not swordRadiusGrowRate, laserSpear reverses that after a hit, which would skip the hold
            else this.swordRadius *= this.swordRadiusGrowRateInitial
            if (this.swordRadius < this.swordRadiusInitial) {
                this.isStabbing = false
                this.frictionAir = freeFriction
            }
        }
        me.startHop = function (pushX, up) { //pushes are per mass, like b.flea()
            this.isBigHop = this.hopCount > 5 //every 7th hop
            this.hopCount = this.isBigHop ? 0 : this.hopCount + 1
            if (this.isBigHop) up = Math.max(up, 0.075)
            this.cd = simulation.cycle + (this.isBigHop ? bigHopDelay : this.delay)
            this.isAirborne = false
            this.isClimbing = false
            this.lastHop.x = this.position.x
            this.lastHop.y = this.position.y
            Matter.Body.setVelocity(this, { x: 0, y: 0 }) //so it can hop off walls, and out of a fall
            this.force.x = pushX * this.mass
            this.force.y = -up * this.mass
            return up
        }
        me.hopToPlayer = function () { //aimed to come down where it last saw the player
            const dx = this.seePlayer.position.x - this.position.x
            const rise = this.position.y - this.seePlayer.position.y //negative when the player is lower
            const isFar = dx * dx + rise * rise > 500 * 500
            const isStuck = Math.abs(dx) > 100 && Vector.magnitudeSquared(Vector.sub(this.position, this.lastHop)) < 40 * 40
            let up = isFar ? 0.05 + 0.02 * Math.random() : 0.02 + 0.01 * Math.random()
            if (isStuck) up = 0.08 + 0.04 * Math.random() //over whatever is in the way
            if (rise > 0) up = Math.max(up, 0.085 * Math.sqrt(this.g * (rise + 80))) //80 higher, to clear the edge of a ledge
            up = this.startHop(0, Math.min(0.16, up))
            let cycles = (up + Math.sqrt(Math.max(0, up * up - 0.0072 * this.g * rise))) / this.g //in the air until it comes down to the player's height
            if (rise > 60) {
                this.isClimbing = true
                cycles *= 0.5 //get out from under a ledge on the way up, it slows down once it's near
            }
            this.force.x = Math.max(-maxPush, Math.min(maxPush, 0.0036 * dx / cycles)) * this.mass
        }
        me.move = function () {
            this.gravity()
            if (this.isClimbing) { //drift toward the player, so it can get over a wall it hopped up beside
                const speed = Math.max(-12, Math.min(12, 0.05 * (this.seePlayer.position.x - this.position.x)))
                const cap = 0.75 * this.g
                this.force.x += Math.max(-cap, Math.min(cap, 0.0036 * (speed - this.velocity.x))) * this.mass
            }
            if (this.isStabbing) return //the swords hold it in place
            if (this.seePlayer.recall) {
                if (this.cd < simulation.cycle && this.isOnGround()) this.hopToPlayer()
            } else {
                this.checkHopTargets(60)
                if (this.randomHopCD < simulation.cycle && this.isOnGround()) {
                    this.randomHopCD = simulation.cycle + 80 + Math.floor(160 * Math.random())
                    this.startHop(0.03 * Math.cos(this.idleHopAngle()), 0.03 + 0.03 * Math.random())
                }
            }
        }
        me.do = function () {
            if (this.isBigHop) this.checkLanding() //before move, so it can't hop on the cycle it lands
            if (this.seePlayer.recall) this.healthBar2()
            this.seePlayerByHistory(60) //follows the player's path around corners
            this.checkStatus()
            this.move()
            if (this.isStabbing) this.stab()
            if (this.isPhaseInvulnerable) {
                this.invulnerableCount--
                if (this.eggsToThrow && this.eggsToThrow > phaseEggs * this.invulnerableCount / phaseCycles) this.throwEgg() //one at a time, spread evenly over the phase
                if (this.invulnerableCount < 0) {
                    this.isInvulnerable = false
                    this.damageReduction = this.startingDamageReduction
                }
                this.drawPhaseOutline()
            }
        };
    },
    hopMother(x, y, radius = 20 + Math.ceil(Math.random() * 20)) {
        let me = mobs.spawn(x, y, 5, radius, "rgb(50,170,200)");
        me.tier = 3
        Matter.Body.setDensity(me, 0.00096); //normal is 0.001
        me.accelMag = 0.05;
        me.g = 0.0032; //required if using this.gravity
        me.frictionAir = 0.01;
        me.friction = 1
        me.frictionStatic = 1
        me.restitution = 0;
        me.delay = 160 * spawn.fasterMobs(0.5); //hop cooldowns are fixed by tier, not scaled by CDScale
        me.randomHopFrequency = 300 + Math.floor(Math.random() * 150);
        me.randomHopCD = simulation.cycle + me.randomHopFrequency;
        Matter.Body.rotate(me, Math.random());
        spawn.shield(me, x, y);
        me.dropEgg = function () {
            if (mob.length < 360 * (localSettings.isHideHUD ? 0.5 : 1)) {
                let where = { x: this.position.x, y: this.position.y + 0.3 * radius }
                for (let i = 0; i < 30; i++) { //find the ground
                    if (Matter.Query.point(map, where).length > 0 || Matter.Query.point(body, where).length > 0) break
                    where.y += 1
                }
                spawn.hopEgg(where.x, where.y - 10, this.tier)
                simulation.drawList.push({ //flash a circle where the egg is laid
                    x: where.x,
                    y: where.y - 10,
                    radius: 30,
                    color: "rgba(50,170,200,0.35)",
                    time: 8
                });
            }
        }
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar3()
            this.gravity();
            this.seePlayerCheck();
            this.checkStatus();
            this.hop(() => this.dropEgg(), () => { if (Math.random() < 0.2) this.dropEgg() })
        };
    },
    hopEgg(x, y, tier, velocity = null) { //with a velocity it's thrown, and sticks to the map where it lands
        let me = mobs.spawn(x, y, 10, 9 + Math.floor(3 * Math.random()), "rgba(50, 150, 150,0.3)"); //"rgb(100,170,150)" //"rgb(61, 125, 121)"
        me.tier = tier
        me.stroke = "transparent";
        Matter.Body.setDensity(me, 0.0001); //normal is 0.001
        // Matter.Body.setStatic(me, true); //make static  (disables taking damage)
        me.frictionAir = 1
        me.damageReduction = 2
        me.collisionFilter.mask = cat.bullet | cat.body
        // me.collisionFilter.category = cat.mobBullet;
        // me.collisionFilter.mask = cat.bullet | cat.body // | cat.player
        me.isMine = true
        me.leaveBody = false;
        me.isDropPowerUp = false;
        me.isBadTarget = true;
        me.isMobBullet = true;
        me.isUnstable = true; //dies when blocked
        me.explodeRange = 210 + 140 * Math.random()
        me.isExploding = false
        me.countDown = Math.ceil(4 * Math.random())
        me.hatchTimer = (440 + Math.floor(120 * Math.random())) * spawn.fasterMobs(0.5)
        me.isInvulnerable = true //not actually invulnerable, just prevents block + ice-9 interaction
        if (velocity) {
            me.isThrown = true
            me.g = 0.0015
            me.frictionAir = 0.03 //falls at up to 14 per cycle, slow enough to not pass through thin platforms
            me.collisionFilter.mask |= cat.map
            Matter.Body.setVelocity(me, velocity)
        }
        me.do = function () {
            this.checkStatus();
            if (this.isThrown) {
                this.gravity()
                if (Matter.Query.collides(this, map).length) {
                    this.isThrown = false
                    this.frictionAir = 1
                }
            }
            this.hatchTimer--
            if (this.hatchTimer < 1) {
                spawn.hopBullet(this.position.x, this.position.y, this.tier)
                const hatchling = mob[mob.length - 1] //faster mobs: hatchlings hop higher and more often, but not the hop bullets from hopMotherBoss
                hatchling.delay *= spawn.fasterMobs(0.5)
                hatchling.hopLift = Math.sqrt(spawn.fasterMobs(1.3))
                this.death();
            }
            if (Matter.Query.collides(this, [player]).length > 0 && !(m.isCloak && tech.isIntangible) && m.immuneCycle < m.cycle) this.isExploding = true
            if (this.isExploding) {
                if (this.countDown-- < 0) { //explode
                    this.death();
                    //hit player
                    if (Vector.magnitude(Vector.sub(this.position, player.position)) < this.explodeRange && m.immuneCycle < m.cycle) {
                        m.takeDamage(0.01 * this.damageScale() * (tech.isRadioactiveResistance ? 0.2 : 1));
                        m.energy -= 0.1 * (tech.isRadioactiveResistance ? 0.2 : 1)
                        if (m.energy < 0) m.energy = 0
                    }
                    const range = this.explodeRange + 50 //mines get a slightly larger range to explode
                    for (let i = 0, len = mob.length; i < len; ++i) {
                        if (mob[i].alive && Vector.magnitude(Vector.sub(this.position, mob[i].position)) < range && mob[i].isMine) {
                            mob[i].isExploding = true //explode other mines
                        }
                    }
                    simulation.drawList.push({ //add dmg to draw queue
                        x: this.position.x,
                        y: this.position.y,
                        radius: this.explodeRange,
                        color: "rgba(50,180,180,0.45)",
                        time: 16
                    });
                }
            }
        };
    },
    hopBullet(x, y, tier, radius = 10 + Math.ceil(Math.random() * 8)) {
        let me = mobs.spawn(x, y, 5, radius, "rgb(0,200,180)");
        me.tier = tier
        me.stroke = "transparent";
        me.leaveBody = false;
        me.isDropPowerUp = false;
        // me.isBadTarget = true;
        me.isMobBullet = true;
        me.timeLeft = 1020 + Math.floor(480 * Math.random());

        me.isRandomMove = Math.random() < 0.3 //most chase player, some don't
        me.accelMag = 0.01; //jump height
        me.hopLift = 1 //scales how high it hops, set by hopEgg
        me.g = 0.0015; //required if using this.gravity
        me.frictionAir = 0.01;
        me.friction = 1
        me.frictionStatic = 1
        me.restitution = 0;
        me.delay = 100 + 50 * simulation.CDScale;
        // Matter.Body.rotate(me, Math.random() * Math.PI);
        me.collisionFilter.category = cat.mobBullet;
        me.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet;
        me.onHit = function () {
            this.explode(0.5 * this.mass);
        };
        me.do = function () {
            this.gravity();
            this.alwaysSeePlayer(); //remembers where the player was before they cloaked
            this.checkStatus();
            if (this.cd < simulation.cycle && (Matter.Query.collides(this, map).length || Matter.Query.collides(this, body).length)) {
                this.cd = simulation.cycle + this.delay;
                if (this.isRandomMove || !this.seePlayer.recall || Math.random() < 0.2) {
                    this.force.x += (0.01 + 0.03 * Math.random()) * this.mass * (Math.random() < 0.5 ? 1 : -1); //random move
                } else {
                    this.force.x += (0.01 + 0.03 * Math.random()) * this.mass * (this.seePlayer.position.x > this.position.x ? 1 : -1); //chase player
                }
                this.force.y -= (0.04 + 0.04 * Math.random()) * this.mass * this.hopLift
            }
            this.timeLimit();
        };
    },
    hopMotherBoss(x, y, radius = 120) {
        let me = mobs.spawn(x, y, 5, radius, "rgb(0,200,180)");
        me.isBoss = true;
        me.damageReduction = 0.15
        me.accelMag = 0.05; //jump height
        me.g = 0.003; //required if using this.gravity
        me.frictionAir = 0.01;
        me.friction = 1
        me.frictionStatic = 1
        me.restitution = 0;
        me.delay = (130 + 40 * simulation.CDScale) * spawn.fasterBoss(0.5);
        Matter.Body.rotate(me, Math.random() * Math.PI);
        spawn.shield(me, x, y, 1);
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        me.do = function () {
            // if (this.seePlayer.recall) this.healthBar1()
            this.gravity();
            this.seePlayerCheck();
            this.checkStatus();
            if (this.cd < simulation.cycle && (Matter.Query.collides(this, map).length || Matter.Query.collides(this, body).length)) {
                this.cd = simulation.cycle + this.delay;
                //spawn hopBullets after each jump
                for (let i = 0, len = 1 + 0.05 * simulation.difficulty; i < len; ++i) spawn.hopBullet(this.position.x + 100 * (Math.random() - 0.5), this.position.y + 100 * (Math.random() - 0.5), this.tier)

                this.force.x += (0.02 + 0.06 * Math.random()) * this.mass * (this.playerTarget().x > this.position.x ? 1 : -1);
                this.force.y -= (0.08 + 0.08 * Math.random()) * this.mass * Math.sqrt(spawn.fasterBoss(1.3)) //hop height goes with the square of the push
            }
        };
    },
    spinner(x, y, radius = 30 + Math.ceil(Math.random() * 35)) {
        let me = mobs.spawn(x, y, 5, radius, "#28b");
        me.tier = 2
        me.cd = 0;
        const waitScale = 1 / spawn.fasterBoss(1.2) //faster mobs changes the wind up and the wait between charges
        me.burstDir = { x: 0, y: 0 };
        me.frictionAir = 0.022;
        me.lookTorque = 0.0000014;
        me.restitution = 0;
        spawn.shield(me, x, y);
        me.look = function () {
            if (this.seePlayer.recall) this.healthBar2()
            this.seePlayerByLookingAt();
            this.checkStatus();
            if (this.seePlayer.recall && this.cd < simulation.cycle) {
                this.burstDir = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));
                this.cd = simulation.cycle + 40 * waitScale;
                this.idleSpinCount = 0;
                this.do = this.spin
            } else if (!this.seePlayer.recall) {
                this.spinAtBlock(0.000025, 20);
            }
        }
        me.do = me.look
        me.spin = function () {
            if (this.seePlayer.recall) this.healthBar2()
            this.checkStatus();
            this.torque += 0.000035 * this.inertia;
            //draw attack vector
            const mag = this.radius * 2.5 + 50;
            ctx.strokeStyle = "rgba(0,0,0,0.2)";
            ctx.lineWidth = 3;
            ctx.setLineDash([10, 20]); //30
            const dir = Vector.add(this.position, Vector.mult(this.burstDir, mag));
            ctx.beginPath();
            ctx.moveTo(this.position.x, this.position.y);
            ctx.lineTo(dir.x, dir.y);
            ctx.stroke();
            ctx.setLineDash([]);
            if (this.cd < simulation.cycle) {
                this.cd = simulation.cycle + 180 * simulation.CDScale * waitScale
                this.do = this.look
                this.force = Vector.mult(this.burstDir, this.mass * 0.25 * spawn.fasterMobs(1.2));
            }
        }
    },
    spinner5(x, y, radius = 40 + Math.ceil(Math.random() * 25)) { //spinner that spins up faster, charges harder, and charges twice
        let me = mobs.spawn(x, y, 5, radius, spawn.tier5Color);
        me.tier = 5
        spawn.tier5Mob(me, 2) //2x damage on top of the T5 bonus
        Matter.Body.setDensity(me, 0.002); //normal is 0.001
        me.cd = 0;
        const waitScale = 1 / spawn.fasterBoss(1.2) //faster mobs changes the wind up and the wait between charges
        me.burstDir = { x: 0, y: 0 };
        me.burstsLeft = 0;
        me.frictionAir = 0.022;
        me.lookTorque = 0.0000021;
        me.restitution = 0;
        spawn.shield(me, x, y);
        me.look = function () {
            if (this.seePlayer.recall) this.healthBar5()
            this.seePlayerByLookingAt();
            this.checkStatus();
            if (this.seePlayer.recall && this.cd < simulation.cycle) {
                this.burstDir = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));
                this.cd = simulation.cycle + 16 * waitScale;
                this.burstsLeft = 2
                this.idleSpinCount = 0;
                this.do = this.spin
            } else if (!this.seePlayer.recall) {
                this.spinAtBlock(0.00004, 16);
            }
        }
        me.do = me.look
        me.spin = function () {
            if (this.seePlayer.recall) this.healthBar5()
            this.checkStatus();
            this.torque += 0.00009 * this.inertia;
            if (this.burstsLeft === 1) { //the second charge keeps aiming at the player until it goes
                this.seePlayerCheck();
                this.burstDir = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));
            }
            //draw attack vector
            const mag = this.radius * 2.5 + 50;
            ctx.strokeStyle = "rgba(0,0,0,0.2)";
            ctx.lineWidth = 3;
            ctx.setLineDash([10, 20]); //30
            const dir = Vector.add(this.position, Vector.mult(this.burstDir, mag));
            ctx.beginPath();
            ctx.moveTo(this.position.x, this.position.y);
            ctx.lineTo(dir.x, dir.y);
            ctx.stroke();
            ctx.setLineDash([]);
            if (this.cd < simulation.cycle) {
                if (this.burstsLeft === 1) Matter.Body.setVelocity(this, Vector.mult(this.velocity, 0.3)) //brake so the second charge can turn
                this.force = Vector.mult(this.burstDir, this.mass * 0.25 * spawn.fasterMobs(1.2)); //as fast as spinner
                if (--this.burstsLeft > 0) {
                    this.cd = simulation.cycle + Math.max(60, 60 * waitScale) //spin up again for the second charge, at least 1 second between strikes
                } else {
                    this.cd = simulation.cycle + (45 + 60 * simulation.CDScale) * waitScale //plus the 16 cycle spin up in look, at least 1 second between strikes
                    this.do = this.look
                }
            }
        }
    },
    pitcher(x, y, radius = 35 + Math.ceil(Math.random() * 25)) {
        let me = mobs.spawn(x, y, 3, radius, "#28b");
        me.tier = 1
        me.revolutions = 0;
        me.isDotNeg = false
        me.cd = 0
        me.fireDir = { x: 0, y: 0 };
        me.frictionAir = 0.02;
        me.accelMag = 0.00017 * simulation.accelScale * spawn.fasterBoss(1.2);
        me.lookTorque = 0.0000014;
        me.restitution = 0;
        me.myBall = null
        spawn.shield(me, x, y);
        me.onDeath = function () {
            if (this.myBall) {
                this.myBall.timeLeft = 0
                if (this.isDropPowerUp) powerUps.directSpawn(this.vertices[1].x, this.vertices[1].y, "boost");
            }
        };
        me.look = function () {
            this.attraction();
            if (this.seePlayer.recall) this.healthBar1()
            this.seePlayerByLookingAt();
            this.checkStatus();
            if (this.seePlayer.recall && this.cd < simulation.cycle) {
                this.fireDir = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));
                this.revolutions = 0
                this.do = this.spin

                spawn.ball(this.vertices[1].x, this.vertices[1].y, 8);
                this.myBall = mob[mob.length - 1]
                this.myBall.drawOutline = false
            }
        }
        me.do = me.look
        me.spin = function () {
            if (this.seePlayer.recall) this.healthBar1()
            this.checkStatus();
            this.torque += 0.000017 * this.inertia;

            //track revolutions so that the throw timing matches mob momentum direction
            const dot = Vector.dot({
                x: Math.cos(this.angle),
                y: Math.sin(this.angle)
            }, this.fireDir);
            if (dot > 0) {
                this.isDotNeg = false
            } else if (!this.isDotNeg) {
                this.isDotNeg = true
                this.revolutions++
            }

            Matter.Body.setPosition(this.myBall, this.vertices[1])
            if (this.revolutions > 3) {
                this.cd = simulation.cycle + 300 * simulation.CDScale * spawn.fasterMobs(0.6)
                this.do = this.look

                this.fireDir = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));
                this.force.x -= 0.005 * this.fireDir.x * this.mass;
                this.force.y -= 0.005 * this.fireDir.y * this.mass;
                if (this.myBall) {
                    const v = 11 * spawn.fasterBoss(1.1)
                    Matter.Body.setVelocity(this.myBall, {
                        x: this.velocity.x + this.fireDir.x * v + 5 * (Math.random() - 0.5),
                        y: this.velocity.y + this.fireDir.y * v + 5 * (Math.random() - 0.5)
                    });
                    this.myBall.drawOutline = true
                    this.myBall = null
                }
            }
        }
    },
    pitcher3(x, y, radius = 25 + Math.ceil(Math.random() * 15)) {
        let me = mobs.spawn(x, y, 3, radius, "rgba(41, 49, 197, 1)");
        me.tier = 3
        me.revolutions = 0;
        me.isDotNeg = false
        me.cd = 0
        me.fireDir = { x: 0, y: 0 };
        me.frictionAir = 0.02;
        me.accelMag = 0.0003 * simulation.accelScale * spawn.fasterBoss(1.2);
        me.lookTorque = 0.0000017;
        me.restitution = 0;
        me.myBall = null
        spawn.shield(me, x, y);
        me.onDeath = function () {
            if (this.myBall) {
                this.myBall.timeLeft = 0
                if (this.isDropPowerUp) powerUps.directSpawn(this.vertices[1].x, this.vertices[1].y, "boost");
            }
        };
        me.look = function () {
            this.attraction();
            if (this.seePlayer.recall) this.healthBar3()
            this.seePlayerByLookingAt();
            this.checkStatus();
            if (this.seePlayer.recall && this.cd < simulation.cycle) {
                this.fireDir = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));
                this.revolutions = 0
                this.do = this.spin

                spawn.ball(this.vertices[1].x, this.vertices[1].y, 12, 540 + 240);
                this.myBall = mob[mob.length - 1]
                this.myBall.drawOutline = false
            }
        }
        me.do = me.look
        me.spin = function () {
            if (this.seePlayer.recall) this.healthBar3()
            this.checkStatus();
            this.torque += 0.00002 * this.inertia;

            //track revolutions so that the throw timing matches mob momentum direction
            const dot = Vector.dot({
                x: Math.cos(this.angle),
                y: Math.sin(this.angle)
            }, this.fireDir);
            if (dot > 0) {
                this.isDotNeg = false
            } else if (!this.isDotNeg) {
                this.isDotNeg = true
                this.revolutions++
            }

            Matter.Body.setPosition(this.myBall, this.vertices[1])
            if (this.revolutions > 1) {
                this.cd = simulation.cycle + 120 * simulation.CDScale * spawn.fasterMobs(0.6)
                this.do = this.look

                this.fireDir = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));
                this.force.x -= 0.01 * this.fireDir.x * this.mass;
                this.force.y -= 0.01 * this.fireDir.y * this.mass;
                if (this.myBall) {
                    const v = (20 + Math.floor(10 * Math.random())) * spawn.fasterBoss(1.1)
                    Matter.Body.setVelocity(this.myBall, {
                        x: this.velocity.x + this.fireDir.x * v + (Math.random() - 0.5),
                        y: this.velocity.y + this.fireDir.y * v + (Math.random() - 0.5)
                    });
                    this.myBall.drawOutline = true
                    this.myBall = null
                }
            }
        }
    },
    pitcher4(x, y, radius = 20 + Math.ceil(Math.random() * 10)) {
        let me = mobs.spawn(x, y, 3, radius, "rgba(99, 106, 237, 1)");
        me.tier = 4
        me.revolutions = 0;
        me.vertexAngleCount = -1 //offsets angle used in dot product to account for different vertexes of balls
        me.isDotNeg = false
        me.cd = 0
        me.fireDir = { x: 0, y: 0 };
        me.frictionAir = 0.02;
        me.accelMag = 0.0003 * simulation.accelScale * spawn.fasterBoss(1.2);
        me.lookTorque = 0.0000017;
        me.torqueMag = (0.000015 + 0.000003 * (Math.random() - 0.5)) * me.inertia
        me.restitution = 0;
        me.myBall = [null, null, null]
        spawn.shield(me, x, y);
        me.onDeath = function () {
            for (let i = 0; i < 3; i++) {
                if (this.myBall[i] !== null) {
                    this.myBall[i].timeLeft = 0
                    if (this.isDropPowerUp) powerUps.directSpawn(this.vertices[i].x, this.vertices[i].y, "boost");
                }
            }
        };
        me.look = function () {
            this.attraction();
            if (this.seePlayer.recall) this.healthBar4()
            this.seePlayerByLookingAt();
            this.checkStatus();
            if (this.seePlayer.recall && this.cd < simulation.cycle) {
                this.fireDir = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));
                this.revolutions = 0
                this.vertexAngleCount = -1
                this.do = this.spin

                for (let i = 0; i < 3; i++) {
                    spawn.ball(this.vertices[i].x, this.vertices[i].y, 12, 540 + 420);
                    this.myBall[i] = mob[mob.length - 1]
                    this.myBall[i].drawOutline = false
                }
            }
        }
        me.do = me.look
        me.spin = function () {
            if (this.seePlayer.recall) this.healthBar4()
            this.checkStatus();
            this.torque += this.torqueMag;

            //track revolutions so that the throw timing matches mob momentum direction
            const a = this.angle + 2 / 3 * Math.PI * this.vertexAngleCount
            const dot = Vector.dot({
                x: Math.cos(a),
                y: Math.sin(a)
            }, this.fireDir);
            if (dot > 0) {
                this.isDotNeg = false
            } else if (!this.isDotNeg) {
                this.isDotNeg = true
                this.revolutions++
            }

            for (let i = 0; i < 3; i++) {

                if (this.myBall[i] !== null) {
                    Matter.Body.setPosition(this.myBall[i], this.vertices[i])

                    if (this.revolutions > i + 1) {
                        this.fireDir = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));
                        this.force.x -= 0.003 * this.fireDir.x * this.mass;
                        this.force.y -= 0.003 * this.fireDir.y * this.mass;

                        if (this.myBall) {
                            const v = (23 + Math.floor(18 * Math.random())) * spawn.fasterBoss(1.1)
                            Matter.Body.setVelocity(this.myBall[i], {
                                x: this.velocity.x + this.fireDir.x * v + 6 * (Math.random() - 0.5),
                                y: this.velocity.y + this.fireDir.y * v + 6 * (Math.random() - 0.5)
                            });
                            this.myBall[i].drawOutline = true
                            this.myBall[i] = null
                            this.vertexAngleCount++
                        }
                    }
                }
            }

            if (this.revolutions > 3) {
                this.cd = simulation.cycle + 120 * simulation.CDScale * spawn.fasterMobs(0.6)
                this.do = this.look
            }
        }
    },
    ball(x, y, radius = 20, time = 660) { //bullets
        let me = mobs.spawn(x, y, 7, radius, "#f55");
        me.stroke = "transparent";
        me.onHit = function () {
            this.explode(this.mass * 20);
        };
        Matter.Body.setDensity(me, 0.00005); //normal is 0.001
        me.timeLeft = time;
        me.frictionAir = 0;
        me.friction = 0
        me.frictionStatic = 0
        me.restitution = 1.01;
        me.leaveBody = false;
        me.isDropPowerUp = false;
        me.isBadTarget = true;
        me.isMobBullet = true;
        me.collisionFilter.category = cat.mobBullet;
        me.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet;
        me.velocitySmooth = { x: 0, y: 0 }
        me.do = function () {
            this.timeLimit();

            if (this.drawOutline) {//draw outline
                ctx.save();
                ctx.translate(this.position.x, this.position.y);
                this.velocitySmooth = Vector.add(Vector.mult(this.velocitySmooth, 0.8), Vector.mult(this.velocity, 0.2))
                ctx.rotate(Math.atan2(this.velocitySmooth.y, this.velocitySmooth.x))
                ctx.beginPath();
                const r = 15 + radius
                const mag = r * 4
                ctx.arc(0, 0, r, -Math.PI / 2, Math.PI / 2);
                ctx.bezierCurveTo(-r, r, -r, 0, -mag, 0); // bezierCurveTo(cp1x, cp1y, cp2x, cp2y, x, y)
                ctx.bezierCurveTo(-r, 0, -r, -r, 0, -r);

                const time = Math.min(60, this.timeLeft) / 60
                ctx.fillStyle = `rgba(255,0,200,${0.04 + 0.3 * time})`
                ctx.fill()
                ctx.restore();
            }
        };
    },
    bigSucker(x, y, radius = 10) {
        let me = mobs.spawn(x, y, 9, radius, "#fff");
        Matter.Body.setDensity(me, 0.009); //normal is 0.001
        me.tier = 4
        me.isVerticesChange = true
        me.big = false; //required for grow
        me.accelMag = 0.00014 * spawn.fasterMobs(1.2)
        me.collisionFilter.mask = cat.map | cat.body | cat.bullet | cat.player //can't touch other mobs
        me.eventHorizon = radius * 8; //required for black hole
        me.memory = 240
        // me.onDeath = function () { //helps collisions functions work better after vertex have been changed
        //   this.vertices = Matter.Vertices.hull(Matter.Vertices.clockwiseSort(this.vertices))
        // }
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar4()
            this.seePlayerCheck()
            this.checkStatus();
            this.attraction();
            //grow
            if (this.seePlayer.recall) {
                if (this.radius < 75) {
                    const scale = 1.008;
                    Matter.Body.scale(this, scale, scale);
                    this.radius *= scale;
                    this.eventHorizon *= scale
                    if (this.isShielded) { //remove shield if shielded when growing
                        this.isShielded = false;
                        this.removeConsBB();
                    }
                }
            } else {
                if (this.radius > 5) {
                    const scale = 0.986;
                    Matter.Body.scale(this, scale, scale);
                    this.radius *= scale;
                    this.eventHorizon *= scale
                }
            }

            this.eventHorizonPull(this.eventHorizon, [0.7, 0.4, 0.08])
        };
    },
    sucker(x, y, radius = 30 + Math.ceil(Math.random() * 25)) {
        radius = 9 + radius / 8; //extra small
        let me = mobs.spawn(x, y, 6, radius, "transparent");
        me.tier = 2
        me.stroke = "transparent"; //used for drawSneaker
        me.eventHorizon = radius * 30; //required for blackhole
        me.accelMag = 0.00012 * simulation.accelScale * spawn.fasterMobs(1.2);
        me.frictionAir = 0.025;
        me.collisionFilter.mask = cat.player | cat.bullet | cat.body
        me.memory = 240;
        Matter.Body.setDensity(me, 0.015); //extra dense //normal is 0.001 //makes effective life much larger
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar2()
            //keep it slow, to stop issues from explosion knock backs
            if (this.speed > 5) {
                Matter.Body.setVelocity(this, {
                    x: this.velocity.x * 0.99,
                    y: this.velocity.y * 0.99
                });
            }
            this.seePlayerCheck()
            this.checkStatus();
            //accelerate towards the player
            if (this.seePlayer.recall) {
                const forceMag = this.accelMag * this.mass;
                const angle = Math.atan2(this.seePlayer.position.y - this.position.y, this.seePlayer.position.x - this.position.x);
                this.force.x += forceMag * Math.cos(angle);
                this.force.y += forceMag * Math.sin(angle);
            } else {
                this.idleAccretion(this.eventHorizon);
            }
            this.eventHorizonPull(this.eventHorizon * (0.93 + 0.17 * Math.sin(simulation.cycle * 0.011)), [0.9, 0.5, 0.1]) //waves in and out
        }
        if (level.isMobShields) spawn.shield(me, x, y);
    },
    suckerBoss(x, y, radius = 25) {
        let me = mobs.spawn(x, y, 12, radius, "#000");
        me.isBoss = true;

        me.stroke = "transparent"; //used for drawSneaker
        me.eventHorizon = 1100; //required for black hole
        me.seeAtDistance2 = (me.eventHorizon + 3000) * (me.eventHorizon + 3000); //vision limit is event horizon
        me.speedScale = spawn.fasterBoss(1.2)
        me.accelMag = 0.00004 * simulation.accelScale * me.speedScale;
        me.collisionFilter.mask = cat.player | cat.bullet //| cat.body
        // me.frictionAir = 0.005;
        me.memory = 1600;
        Matter.Body.setDensity(me, 0.055); //extra dense //normal is 0.001 //makes effective life much larger
        me.onDeath = function () {
            //applying forces to player doesn't seem to work inside this method, not sure why
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            if (simulation.difficulty > 5) {
                //teleport everything to center
                function toMe(who, where, range) {
                    for (let i = 0, len = who.length; i < len; i++) {
                        if (!who[i].isNotHoldable) {
                            const SUB = Vector.sub(who[i].position, where)
                            const DISTANCE = Vector.magnitude(SUB)
                            if (DISTANCE < range) {
                                Matter.Body.setPosition(who[i], where)
                            }
                        }
                    }
                }
                toMe(body, this.position, this.eventHorizon)
                toMe(mob, this.position, this.eventHorizon)
                // toMe(bullet, this.position, this.eventHorizon))
            }
        };
        me.damageReduction = 0.3
        me.seekerRate = Math.round(90 * spawn.fasterBoss(0.6)) //cycles between seekers, a whole number for the % check
        me.do = function () {
            // if (this.seePlayer.recall) this.healthBar1()
            //keep it slow, to stop issues from explosion knock backs
            if (this.speed > this.speedScale) {
                Matter.Body.setVelocity(this, {
                    x: this.velocity.x * 0.95,
                    y: this.velocity.y * 0.95
                });
            }
            if (!(simulation.cycle % this.seePlayerFreq)) {
                if (this.distanceToPlayer2() < this.seeAtDistance2) { //&& !m.isCloak   ignore cloak for black holes
                    this.locatePlayer();
                    if (!this.seePlayer.yes) this.seePlayer.yes = true;
                } else if (this.seePlayer.recall) {
                    this.lostPlayer();
                }
            }
            this.checkStatus();
            if (this.seePlayer.recall) {
                //throw large seekers
                if (!(simulation.cycle % this.seekerRate)) {
                    spawn.seeker(this.position.x, this.position.y, this.tier, 15 * (0.7 + 0.5 * Math.random()), 7); //give the bullet a rotational velocity as if they were attached to a vertex
                    const who = mob[mob.length - 1]
                    Matter.Body.setDensity(who, 0.00001); //normal is 0.001
                    who.timeLeft = 600
                    who.accelMag = 0.0002 * simulation.accelScale * me.speedScale ** 2; //scaled like spawn.seeker
                    who.frictionAir = 0.01 * me.speedScale
                    const velocity = Vector.mult(Vector.normalise(Vector.sub(m.pos, this.position)), -20); //set direction to turn to fire                    //Vector.mult(Vector.perp(Vector.normalise(Vector.sub(this.position, this.vertices[index]))), -35)
                    Matter.Body.setVelocity(who, {
                        x: this.velocity.x + velocity.x,
                        y: this.velocity.y + velocity.y
                    });
                }
                //accelerate towards the player
                const forceMag = this.accelMag * this.mass;
                const dx = this.seePlayer.position.x - this.position.x
                const dy = this.seePlayer.position.y - this.position.y
                const mag = Math.sqrt(dx * dx + dy * dy)
                this.force.x += forceMag * dx / mag;
                this.force.y += forceMag * dy / mag;
                //eventHorizon waves in and out
                const eventHorizon = this.eventHorizon * (1 + 0.2 * Math.sin(simulation.cycle * 0.008)) //  zoom camera in and out with the event horizon
                //draw darkness
                ctx.beginPath();
                ctx.arc(this.position.x, this.position.y, eventHorizon * 0.2, 0, 2 * Math.PI);
                ctx.fillStyle = "rgba(0,20,40,0.6)";
                ctx.fill();
                ctx.beginPath();
                ctx.arc(this.position.x, this.position.y, eventHorizon * 0.4, 0, 2 * Math.PI);
                ctx.fillStyle = "rgba(0,20,40,0.4)";
                ctx.fill();
                ctx.beginPath();
                ctx.arc(this.position.x, this.position.y, eventHorizon * 0.6, 0, 2 * Math.PI);
                ctx.fillStyle = "rgba(0,20,40,0.3)";
                ctx.fill();
                ctx.beginPath();
                ctx.arc(this.position.x, this.position.y, eventHorizon * 0.8, 0, 2 * Math.PI);
                ctx.fillStyle = "rgba(0,20,40,0.2)";
                ctx.fill();
                ctx.beginPath();
                ctx.arc(this.position.x, this.position.y, eventHorizon, 0, 2 * Math.PI);
                ctx.fillStyle = "rgba(0,0,0,0.05)";
                ctx.fill();
                //when player is inside event horizon
                if (Vector.magnitude(Vector.sub(this.position, player.position)) < eventHorizon) {
                    if (m.immuneCycle < m.cycle) {
                        if (m.energy > 0) m.energy -= 0.008
                        if (m.energy < 0.1 && !(simulation.stepCount % 5)) m.takeDamage(0.0008 * this.damageScale());
                    }
                    const angle = Math.atan2(player.position.y - this.position.y, player.position.x - this.position.x);
                    player.force.x -= 0.0013 * Math.cos(angle) * player.mass * (m.onGround ? 1.7 : 1);
                    player.force.y -= 0.0013 * Math.sin(angle) * player.mass;
                    //draw line to player
                    ctx.beginPath();
                    ctx.moveTo(this.position.x, this.position.y);
                    ctx.lineTo(m.pos.x, m.pos.y);
                    ctx.lineWidth = Math.min(60, this.radius * 2);
                    ctx.strokeStyle = "rgba(0,0,0,0.5)";
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.arc(m.pos.x, m.pos.y, 40, 0, 2 * Math.PI);
                    ctx.fillStyle = "rgba(0,0,0,0.3)";
                    ctx.fill();
                }
                this.curl(eventHorizon);
                //attract other power ups
                for (let i = 0; i < powerUp.length; i++) { //attract heal power ups
                    const sub = Vector.sub(this.position, powerUp[i].position)
                    const mag = 0.0015 * Math.min(1, (Vector.magnitude(sub) - 200) / this.eventHorizon)
                    const attract = Vector.mult(Vector.normalise(sub), mag * powerUp[i].mass)
                    powerUp[i].force.x += attract.x;
                    powerUp[i].force.y += attract.y - powerUp[i].mass * simulation.g; //negate gravity
                    // Matter.Body.setVelocity(powerUp[i], Vector.mult(powerUp[i].velocity, 0.7));
                }
            }
        }
    },
    spiderLegSync(leg, body) { //spider legs are aware while the body is, a leg that spots the player still alerts the body through alertNearByMobs()
        const legDo = leg.do
        leg.do = function () {
            if (body.alive) {
                this.seePlayer.recall = body.seePlayer.recall
                this.seePlayer.yes = body.seePlayer.yes
                this.seePlayer.position.x = body.seePlayer.position.x
                this.seePlayer.position.y = body.seePlayer.position.y
            }
            legDo.call(this)
        }
    },
    spiderBoss(x, y, radius = 60) {
        let targets = [] //track who is in the node boss, for shields
        let me = mobs.spawn(x, y, 6, radius, "#b386e8");
        me.tier = 1
        Matter.Body.setDensity(me, 0.0025); //extra dense //normal is 0.001 //makes effective life much larger  and damage on collision
        me.isBoss = true;
        me.damageReduction = 0.1  //normal is 1,  most bosses have 0.25

        targets.push(me.id) //add to shield protection
        me.friction = 0;
        me.frictionAir = 0.002;
        me.lookTorque = 0.0000008; //controls spin while looking for player
        me.g = 0.0002; //required if using this.gravity
        // me.seePlayerFreq = Math.floor((30 + 20 * Math.random()));
        me.seePlayerFreq = Math.floor(90 / spawn.fasterBoss(1.2)) //also how often it steps
        spawn.springLegs(me, radius, 0.00006 * spawn.fasterBoss(1.2) ** 2, 0.0005) //springs stiffer by the square of the step rate, so it walks at the step rate
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar1()
            this.gravity();
            this.searchSpring();
            this.checkStatus();
            this.springAttack();
        };

        me.onDeath = function () {
            this.removeCons();
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            //kill all leftover mobs
            for (let j = 0; j < targets.length; j++) {
                for (let i = 0, len = mob.length; i < len; i++) {
                    if (mob[i].id === targets[j] && mob[i].alive && mob[i] !== this) mob[i].death()
                }
            }
        };

        radius = 22 // radius of each node mob
        const sideLength = 100 // distance between each node mob
        const nodes = 6
        const angle = 2 * Math.PI / nodes

        spawn.allowShields = false; //don't want shields on individual mobs

        for (let i = 0; i < nodes; ++i) {
            spawn.stabber(x + sideLength * Math.sin(i * angle), y + sideLength * Math.cos(i * angle), radius, 12);
            Matter.Body.setDensity(mob[mob.length - 1], 0.003); //extra dense //normal is 0.001 //makes effective life much larger
            mob[mob.length - 1].damageReduction = 0.15
            mob[mob.length - 1].isDropPowerUp = false
            targets.push(mob[mob.length - 1].id) //track who is in the node boss, for shields
            spawn.spiderLegSync(mob[mob.length - 1], me)
        }

        const attachmentStiffness = 0.02
        spawn.constrain2AdjacentMobs(nodes, attachmentStiffness, true); //loop mobs together

        for (let i = 0; i < nodes; ++i) { //attach to center mob
            consBB[consBB.length] = Constraint.create({
                bodyA: me,
                bodyB: mob[mob.length - i - 1],
                stiffness: attachmentStiffness,
                damping: 0.03
            });
            Composite.add(engine.world, consBB[consBB.length - 1]);
        }
        //spawn shield around all nodes
        spawn.groupShield(targets, x, y, sideLength + 1 * radius + nodes * 5 - 25);
        spawn.allowShields = true;
    },
    spiderBoss2(x, y, radius = 55) {
        let targets = [] //track who is in the node boss, for shields
        let me = mobs.spawn(x, y, 6, radius, "rgba(182, 99, 124, 1)");
        me.tier = 2
        me.memory = 240
        Matter.Body.setDensity(me, 0.003); //extra dense //normal is 0.001 //makes effective life much larger  and damage on collision
        me.isBoss = true;
        me.damageReduction = 0.047  //normal is 1,  most bosses have 0.25

        targets.push(me.id) //add to shield protection
        me.friction = 0;
        me.frictionAir = 0.0015;
        me.lookTorque = 0.0000008; //controls spin while looking for player
        me.g = 0.0002; //required if using this.gravity
        // me.seePlayerFreq = Math.floor((30 + 20 * Math.random()));
        me.seePlayerFreq = Math.floor(90 / spawn.fasterBoss(1.2)) //also how often it steps
        spawn.springLegs(me, radius, 0.00002 * spawn.fasterBoss(1.2) ** 2, 0.0005) //springs stiffer by the square of the step rate, so it walks at the step rate
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar2()
            this.gravity();
            this.searchSpring();
            this.checkStatus();
            this.springAttack();
        };

        me.onDeath = function () {
            this.removeCons();
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            //kill all leftover mobs
            for (let j = 0; j < targets.length; j++) {
                for (let i = 0, len = mob.length; i < len; i++) {
                    if (mob[i].id === targets[j] && mob[i].alive && mob[i] !== this) mob[i].death()
                }
            }
        };

        radius = 22 // radius of each node mob
        const sideLength = 100 // distance between each node mob
        const nodes = 6
        const angle = 2 * Math.PI / nodes

        spawn.allowShields = false; //don't want shields on individual mobs
        for (let i = 0; i < nodes; ++i) {
            spawn.sliceSpiderLeg(x + sideLength * Math.sin(i * angle), y + sideLength * Math.cos(i * angle), radius, 12);
            mob[mob.length - 1].isBoss = false
            targets.push(mob[mob.length - 1].id) //track who is in the node boss, for shields
            spawn.spiderLegSync(mob[mob.length - 1], me)
        }

        const attachmentStiffness = 0.1
        spawn.constrain2AdjacentMobs(nodes, attachmentStiffness, true, 0.3); //loop mobs together

        for (let i = 0; i < nodes; ++i) { //attach to center mob
            consBB[consBB.length] = Constraint.create({
                bodyA: me,
                bodyB: mob[mob.length - i - 1],
                stiffness: attachmentStiffness,
                damping: 0.3
            });
            Composite.add(engine.world, consBB[consBB.length - 1]);
        }
        //spawn shield around all nodes
        spawn.groupShield(targets, x, y, sideLength + 1 * radius + nodes * 5);
        spawn.allowShields = true;
    },
    spiderBoss3(x, y, radius = 45) {
        let targets = [] //track who is in the node boss, for shields
        let me = mobs.spawn(x, y, 6, radius, "#446");
        me.tier = 3
        me.memory = 240
        Matter.Body.setDensity(me, 0.0025); //extra dense //normal is 0.001 //makes effective life much larger  and damage on collision
        me.isBoss = true;
        me.damageReduction = 0.12  //normal is 1,  most bosses have 0.25

        targets.push(me.id) //add to shield protection
        me.friction = 0;
        me.frictionAir = 0.0015;
        me.lookTorque = 0.0000008; //controls spin while looking for player
        me.g = 0.0002; //required if using this.gravity
        // me.seePlayerFreq = Math.floor((30 + 20 * Math.random()));
        me.seePlayerFreq = Math.floor(70 / spawn.fasterBoss(1.2)) //also how often it steps
        spawn.springLegs(me, radius, 0.00006 * spawn.fasterBoss(1.2) ** 2, 0.0005) //springs stiffer by the square of the step rate, so it walks at the step rate
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar3()
            this.gravity();
            this.searchSpring();
            this.checkStatus();
            this.springAttack();
        };

        me.onDeath = function () {
            this.removeCons();
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            //kill all leftover mobs
            for (let j = 0; j < targets.length; j++) {
                for (let i = 0, len = mob.length; i < len; i++) {
                    if (mob[i].id === targets[j] && mob[i].alive && mob[i] !== this) mob[i].death()
                }
            }
        };

        radius = 14 // radius of each node mob
        const sideLength = 125 // distance between each node mob
        const nodes = 10
        const angle = 2 * Math.PI / nodes

        spawn.allowShields = false; //don't want shields on individual mobs

        for (let i = 0; i < nodes; ++i) {
            if (i === 0 || i === 5) {
                spawn.sliceSpiderLeg(x + sideLength * Math.sin(i * angle), y + sideLength * Math.cos(i * angle), radius);
                mob[mob.length - 1].tier = 3
            } else {
                spawn.sniperSpiderLeg(x + sideLength * Math.sin(i * angle), y + sideLength * Math.cos(i * angle), radius);
            }
            mob[mob.length - 1].isDropPowerUp = false
            mob[mob.length - 1].isBoss = false
            targets.push(mob[mob.length - 1].id) //track who is in the node boss, for shields
            spawn.spiderLegSync(mob[mob.length - 1], me)
        }

        const attachmentStiffness = 0.05
        spawn.constrain2AdjacentMobs(nodes, attachmentStiffness, true, 0.9); //loop mobs together

        for (let i = 0; i < nodes; ++i) { //attach to center mob
            consBB[consBB.length] = Constraint.create({
                bodyA: me,
                bodyB: mob[mob.length - i - 1],
                stiffness: attachmentStiffness,
                damping: 0.9
            });
            Composite.add(engine.world, consBB[consBB.length - 1]);
        }
        //spawn shield around all nodes
        spawn.groupShield(targets, x, y, sideLength + 1 * radius + nodes * 5 - 35);
        spawn.allowShields = true;
    },
    spiderBoss4(x, y, radius = 55) {
        let targets = [] //track who is in the node boss, for shields
        let me = mobs.spawn(x, y, 6, radius, "#446");
        me.tier = 4
        me.memory = 420
        Matter.Body.setDensity(me, 0.001); //extra dense //normal is 0.001 //makes effective life much larger  and damage on collision
        me.isBoss = true;
        me.damageReduction = 0.2  //normal is 1,  most bosses have 0.25

        me.nextHealthThreshold = 0.75

        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold && this.alive) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4
                mobs.statusInvincible(this, 60)

                //respawn mobs
                this.ring()
            }
        };

        targets.push(me.id) //add to shield protection
        me.friction = 0;
        me.frictionAir = 0.0015;
        me.lookTorque = 0.0000008; //controls spin while looking for player
        me.g = 0.0002; //required if using this.gravity
        // me.seePlayerFreq = Math.floor((30 + 20 * Math.random()));
        me.seePlayerFreq = Math.floor(70 / spawn.fasterBoss(1.2)) //also how often it steps
        spawn.springLegs(me, radius, 0.00004 * spawn.fasterBoss(1.2) ** 2, 0.0005) //springs stiffer by the square of the step rate, so it walks at the step rate
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar4()
            this.gravity();
            this.searchSpring();
            this.checkStatus();
            this.springAttack();

        };

        me.onDeath = function () {
            this.removeCons();
            //kill all leftover mobs
            for (let j = 0; j < targets.length; j++) {
                for (let i = 0, len = mob.length; i < len; i++) {
                    if (mob[i].id === targets[j] && mob[i].alive && mob[i] !== this) mob[i].death()
                }
            }
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };

        const mobRadius = 14 // radius of each node mob
        const sideLength = 115 // distance between each node mob
        const nodes = 10
        const angle = 2 * Math.PI / nodes
        me.ring = function () {
            spawn.allowShields = false; //don't want shields on individual mobs
            const unit = Vector.rotate({ x: 1, y: 0 }, Math.random() * 6.28)
            const where = Vector.add(this.position, Vector.mult(unit, 40))
            for (let i = 0; i < nodes; ++i) {
                if (i === 0 || i === 5) {
                    spawn.sliceSpiderLeg(where.x + sideLength * Math.sin(i * angle), where.y + sideLength * Math.cos(i * angle), mobRadius + 5);
                    mob[mob.length - 1].tier = 3
                } else {
                    spawn.slasherSpiderLeg(where.x + sideLength * Math.sin(i * angle), where.y + sideLength * Math.cos(i * angle), mobRadius);
                    mob[mob.length - 1].tier = 4
                }
                mob[mob.length - 1].isDropPowerUp = false
                mob[mob.length - 1].isBoss = false
                targets.push(mob[mob.length - 1].id) //track who is in the node boss, for shields
                spawn.spiderLegSync(mob[mob.length - 1], me)
            }
            const attachmentStiffness = 0.02
            spawn.constrain2AdjacentMobs(nodes, attachmentStiffness, true); //loop mobs together
            for (let i = 0; i < nodes; ++i) { //attach to center mob
                consBB[consBB.length] = Constraint.create({
                    bodyA: this,
                    bodyB: mob[mob.length - i - 1],
                    stiffness: attachmentStiffness,
                    damping: 0.03
                });
                Composite.add(engine.world, consBB[consBB.length - 1]);
            }
        }
        me.ring()
        //spawn shield around all nodes
        spawn.groupShield(targets, x, y, sideLength + 1 * mobRadius + nodes * 5 - 25);
        spawn.allowShields = true;
    },
    tendrilSetup(me, radius, o) { //shared by tendril bosses: two chains of mobs, regrown after each health threshold
        const targets = [me] //every mob in the boss, killed when the boss dies
        me.isBoss = true;
        me.nextHealthThreshold = 0.75
        me.friction = 0;
        me.lookTorque = 0.0000008; //controls spin while looking for player
        me.seePlayerFreq = 70
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold && this.alive) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4
                mobs.statusInvincible(this, o.phaseCycles)
                this.ring() //respawn mobs
            }
        };
        me.do = function () {
            if (this.seePlayer.recall) this[o.healthBar]()
            if (o.isSeePlayerCheck) this.seePlayerCheck();
            this.attraction();
            this.checkStatus();
        };
        me.onDeath = function () {
            this.removeCons();
            for (const who of targets) if (who.alive && who !== this) who.death() //kill all leftover mobs
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        me.ring = function () {
            const mobRadius = 12 // radius of each node mob
            const attachmentStiffness = 0.02
            spawn.allowShields = false; //don't want shields on individual mobs
            for (let j = 0; j < 2; j++) { //one chain to the side, one below
                for (let i = 0; i < o.count; ++i) {
                    if (j === 0) {
                        spawn[o.sideMob](this.position.x + 1.5 * radius + i * 40, this.position.y, mobRadius);
                    } else {
                        spawn[o.belowMob](this.position.x, this.position.y + 1.5 * radius + i * 40, mobRadius);
                    }
                    mob[mob.length - 1].tier = o.segmentTier
                    mob[mob.length - 1].isDropPowerUp = false
                    targets.push(mob[mob.length - 1])
                }
                for (const who of [mob[mob.length - o.count], mob[mob.length - o.count + 1]]) { //attach the chain to the boss
                    consBB[consBB.length] = Constraint.create({ bodyA: who, bodyB: this, stiffness: attachmentStiffness, damping: 0.03 });
                    Composite.add(engine.world, consBB[consBB.length - 1]);
                }
                spawn.constrain2AdjacentMobs(o.count, attachmentStiffness, false); //loop mobs together
            }
            spawn.allowShields = true;
        }
        me.ring()
    },
    tendrilBoss(x, y, radius = 35) {
        let me = mobs.spawn(x, y, 6, radius, "#6b1616ff");
        me.tier = 2
        Matter.Body.setDensity(me, 0.002); //extra dense //normal is 0.001 //makes effective life much larger  and damage on collision
        me.damageReduction = 0.0833 //normal is 1,  most bosses have 0.25
        me.frictionAir = 0.0012;
        me.accelMag = 0.0002 * spawn.fasterBoss(1.2)
        spawn.tendrilSetup(me, radius, { count: 7, sideMob: "dodger", belowMob: "striker", segmentTier: 1, phaseCycles: 60, healthBar: "healthBar2", isSeePlayerCheck: false })
    },
    tendrilBoss3(x, y, radius = 35, tier = 3) {
        let me = mobs.spawn(x, y, 6, radius, "#378e9dff");
        me.tier = tier
        me.memory = 240
        Matter.Body.setDensity(me, 0.002); //extra dense //normal is 0.001 //makes effective life much larger  and damage on collision
        me.damageReduction = 0.125  //normal is 1,  most bosses have 0.25
        me.frictionAir = 0.004;
        me.accelMag = 0.0004 * spawn.fasterBoss(1.2)
        spawn.tendrilSetup(me, radius, { count: 9, sideMob: "hopMother", belowMob: "flutter", segmentTier: tier, phaseCycles: 90, healthBar: "healthBar3", isSeePlayerCheck: true })
    },
    hydraSetup(me, radius, spawnHead, segmentTier, healthBar, segmentFrictionAir) { //shared by hydra bosses: grows a longer tentacle after each invulnerable phase
        const targets = [me] //every mob in the boss, killed when the boss dies
        me.isBoss = true;
        me.startingDamageReduction = me.damageReduction
        me.isInvulnerable = false
        me.nextHealthThreshold = 0.75
        me.invulnerableCount = 0
        me.tendrils = [] //each tendril is an array of mobs, the head is last
        me.friction = 0;
        me.lookTorque = 0.0000008; //controls spin while looking for player
        me.accelMag = 0.0006 * spawn.fasterBoss(1.2)
        me.seePlayerFreq = 70
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold && this.alive) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4
                this.invulnerableCount = 60
                this.isInvulnerable = true
                this.damageReduction = 0
            }
        };
        me.do = function () {
            if (this.seePlayer.recall) this[healthBar]()
            this.seePlayerCheck();
            this.attraction();
            this.checkStatus();
            if (this.isPhaseInvulnerable) {
                this.invulnerableCount--
                if (this.invulnerableCount < 0) {
                    this.isInvulnerable = false
                    this.damageReduction = this.startingDamageReduction
                    this.ring()
                }
                this.drawPhaseOutline()
            }
            for (let i = this.tendrils.length - 1; i >= 0; i--) { //when a tendril's head dies the rest of that tendril dies
                const tendril = this.tendrils[i]
                if (!tendril[tendril.length - 1].alive) {
                    for (const who of tendril) if (who.alive) who.death()
                    this.tendrils.splice(i, 1)
                }
            }
        };
        me.onDeath = function () {
            this.removeCons();
            for (const who of targets) if (who.alive && who !== this) who.death() //kill all leftover mobs
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        me.ring = function (turn = 0.3) {
            const mobRadius = 14 // radius of each head
            const attachmentStiffness = 0.08
            const transparent = []
            const tendril = []
            const tendrils = Math.floor(9 + 20 - 20 * this.health) //longer at lower health
            let angle = 0
            let spacing = 24
            spawn.allowShields = false; //don't want shields on individual mobs
            for (let i = 0; i < tendrils; ++i) {
                angle += turn
                const d = i * spacing
                spacing *= 0.9
                const where = Vector.add(Vector.add(this.position, { x: 1.2 * radius, y: 0 }), Vector.mult(Vector.rotate({ x: 1, y: 0 }, angle), d))
                if (i === tendrils - 1) {
                    spawnHead(where.x, where.y, mobRadius)
                } else {
                    spawn.tendrilBody(where.x, where.y)
                    mob[mob.length - 1].fill = 'transparent'
                    transparent.push(mob[mob.length - 1])
                }
                mob[mob.length - 1].tier = segmentTier
                if (segmentFrictionAir !== undefined) mob[mob.length - 1].frictionAir = segmentFrictionAir
                tendril.push(mob[mob.length - 1])
                targets.push(mob[mob.length - 1])
            }
            this.tendrils.push(tendril)
            for (const who of [mob[mob.length - tendrils], mob[mob.length - tendrils + 1]]) { //attach the base of the tendril to the boss
                consBB[consBB.length] = Constraint.create({ bodyA: who, bodyB: this, stiffness: attachmentStiffness, damping: 0 });
                Composite.add(engine.world, consBB[consBB.length - 1]);
            }
            spawn.constrain2AdjacentMobs(tendrils, attachmentStiffness, false); //loop mobs together
            spawn.allowShields = true;
            let count = 0
            simulation.ephemera.push({ //fade in the tendril one segment per cycle
                do() {
                    if (transparent[count]) transparent[count].fill = "#444"
                    count++
                    if (count >= transparent.length) simulation.removeEphemera(this)
                },
            })
        }
        me.ring()
    },
    hydraBoss(x, y, radius = 35, tier = 1) {
        let me = mobs.spawn(x, y, 6, radius, "#378e9dff");
        me.tier = tier
        Matter.Body.setDensity(me, 0.002); //extra dense //normal is 0.001 //makes effective life much larger  and damage on collision
        me.damageReduction = 0.03  //normal is 1,  most bosses have 0.25
        me.frictionAir = 0.0035;
        spawn.hydraSetup(me, radius, (x, y, r) => spawn.flutter(x, y, r), tier, "healthBar1")
    },
    hydraBoss2(x, y, radius = 35) {
        let me = mobs.spawn(x, y, 6, radius, "rgba(227, 77, 122, 1)");
        me.tier = 2
        me.memory = 240
        Matter.Body.setDensity(me, 0.002); //extra dense //normal is 0.001 //makes effective life much larger  and damage on collision
        me.damageReduction = 0.045  //normal is 1,  most bosses have 0.25
        me.frictionAir = 0.004;
        spawn.hydraSetup(me, radius, (x, y, r) => spawn.sliceSpiderLeg(x, y, r), 1, "healthBar2", 0)
    },
    tendrilBody(x, y, radius = 10) { //callers set the tier
        let me = mobs.spawn(x, y, 6, radius, "#444");
        me.collisionFilter.mask = cat.bullet | cat.body | cat.player//| cat.mob
        me.damageReduction = 0
        Matter.Body.setDensity(me, 0.001); //normal is 0.001

        // me.accelMag = 0.0007 * simulation.accelScale;
        me.leaveBody = false;
        me.isBadTarget = true;
        me.inertia = Infinity //no rotation
        me.isDropPowerUp = false;
        me.frictionAir = 0;
        me.stroke = "#fff"//"transparent"
        me.do = function () {
            // this.checkStatus();
        };
        // me.doActive = function() {
        //     this.checkStatus();
        //     this.alwaysSeePlayer();
        //     this.attraction();
        // };
    },
    slasherSpiderLeg(x, y, radius = 33 + Math.ceil(Math.random() * 30)) {
        const sides = 6
        let me = mobs.spawn(x, y, sides, radius, "rgb(95, 61, 188)");
        me.tier = 4
        Matter.Body.rotate(me, 2 * Math.PI * Math.random());
        Matter.Body.setDensity(me, 0.0022); //normal is 0.001
        me.accelMag = 0.0007 * spawn.fasterBoss(1.2)
        me.frictionStatic = 0;
        me.friction = 0;
        me.frictionAir = 0.02;
        me.delay = 180 * spawn.fasterBoss(0.6)
        me.cd = 0;
        me.cycle = 0;
        me.swordVertex = 1
        me.swordRadiusInitial = radius / 2;
        me.swordRadius = me.swordRadiusInitial;
        me.swordRadiusMax = 900
        me.swordRadiusGrowRateInitial = 1.05
        me.swordRadiusGrowRate = me.swordRadiusGrowRateInitial//me.swordRadiusMax * (0.009 + 0.0002 * simulation.difficulty)
        me.isSlashing = false;
        me.swordDamage = 0.03 * me.damageScale()
        me.laserAngle = 3 * Math.PI / 5
        const seeDistance2 = me.swordRadiusMax * me.swordRadiusMax
        me.onDamage = function () { };
        me.do = function () {
            // if (this.seePlayer.recall) this.healthBar3()
            this.checkStatus();
            this.seePlayerByHistory(15);
            this.sword() //does various things depending on what stage of the sword swing
        };
        me.swordWaiting = function () {
            this.attraction();
            if (
                this.seePlayer.recall &&
                this.cd < simulation.cycle &&
                Vector.magnitudeSquared(Vector.sub(this.playerTarget(), this.position)) < seeDistance2 &&
                !Matter.Query.rayAny(map, this.position, this.playerPosRandomY()) &&
                !Matter.Query.rayAny(body, this.position, this.playerPosRandomY())
            ) {
                //find vertex closest to the player
                let dist = Infinity
                for (let i = 0, len = this.vertices.length; i < len; i++) {
                    const D = Vector.magnitudeSquared(Vector.sub({ x: this.vertices[i].x, y: this.vertices[i].y }, this.playerTarget()))
                    if (D < dist) {
                        dist = D
                        this.swordVertex = i
                    }
                }
                this.laserAngle = this.swordVertex / sides * 2 * Math.PI + Math.PI / sides
                this.sword = this.swordGrow
                this.cycle = 0
                this.swordRadius = this.swordRadiusInitial
                //slow velocity but don't stop
                // Matter.Body.setVelocity(this, Vector.mult(this.velocity, 0.5))
                //set angular velocity to 50%
                // Matter.Body.setAngularVelocity(this, this.angularVelocity * 0.5)
                //gently rotate towards the player with a torque, use cross product to decided clockwise or counterclockwise
                const laserStartVector = Vector.sub(this.position, this.vertices[this.swordVertex])
                const playerVector = Vector.sub(this.position, this.playerTarget())
                const cross = Matter.Vector.cross(laserStartVector, playerVector)
                this.torque = 0.00002 * this.inertia * (cross > 0 ? 1 : -1)
            }
        }
        me.sword = me.swordWaiting //base function that changes during different aspects of the sword swing
        me.swordGrow = function () {
            this.laserSpear(this.vertices[this.swordVertex], this.angle + this.laserAngle);
            // Matter.Body.setVelocity(this, Vector.mult(this.velocity, 0.9999))
            // this.swordRadius += this.swordRadiusGrowRate
            this.cycle++
            // this.swordRadius = this.swordRadiusMax * Math.sin(this.cycle * 0.03)
            this.swordRadius *= this.swordRadiusGrowRate

            if (this.swordRadius > this.swordRadiusMax) this.swordRadiusGrowRate = 1 / this.swordRadiusGrowRateInitial
            // if (this.swordRadius > this.swordRadiusMax) this.swordRadiusGrowRate = -Math.abs(this.swordRadiusGrowRate)
            if (this.swordRadius < this.swordRadiusInitial || this.isStunned) {
                // this.swordRadiusGrowRate = Math.abs(this.swordRadiusGrowRate)
                this.swordRadiusGrowRate = this.swordRadiusGrowRateInitial
                this.sword = this.swordWaiting
                this.swordRadius = 0
                this.cd = simulation.cycle + this.delay;
            }
        }
        me.spearColor = ["rgba(100,100,255,0.1)", "rgba(100,100,255,0.5)"] //purple
    },
    sniperSpiderLeg(x, y, radius = 35 + Math.ceil(Math.random() * 30)) {
        let me = mobs.spawn(x, y, 3, radius, "#446"); //"rgb(25,0,50)")
        me.tier = 3
        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        me.isVerticesChange = true
        // Matter.Body.rotate(me, Math.PI)
        // me.stroke = "transparent"; //used for drawSneaker
        me.frictionStatic = 0;
        me.friction = 0;
        me.isNotCloaked = false; //used in drawSneaker
        me.isBadTarget = true;
        me.collisionFilter.mask = cat.map | cat.body | cat.bullet | cat.mob //can't touch player

        Matter.Body.setDensity(me, 0.002); //extra dense //normal is 0.001 //makes effective life much larger
        me.damageReduction = 0.1

        me.memory = 60 //140;
        me.fireFreq = (0.01 + Math.random() * 0.002) / spawn.fasterBoss(0.6) //larger = fire more often
        me.noseLength = 0;
        me.fireAngle = 0;
        me.accelMag = 0.0009 * simulation.accelScale;
        me.frictionAir = 0.05;
        me.torque = 0.00012 * me.inertia;
        me.fireDir = { x: 0, y: 0 };
        me.onDeath = function () { //helps collisions functions work better after vertex have been changed
            // this.vertices = Matter.Vertices.hull(Matter.Vertices.clockwiseSort(this.vertices))
        }
        // spawn.shield(me, x, y);
        me.do = function () {
            this.seePlayerCheck();
            this.checkStatus();

            const setNoseShape = () => {
                const mag = this.radius + this.radius * this.noseLength;
                this.vertices[1].x = this.position.x + Math.cos(this.angle) * mag;
                this.vertices[1].y = this.position.y + Math.sin(this.angle) * mag;
            };
            //throw a mob/bullet at player
            if (this.seePlayer.recall) {
                //set direction to turn to fire
                if (!(simulation.cycle % this.seePlayerFreq)) {
                    this.fireDir = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));
                    // this.fireDir.y -= Math.abs(this.seePlayer.position.x - this.position.x) / 1600; //gives the bullet an arc
                }
                //rotate towards fireAngle
                const angle = this.angle + Math.PI / 2;
                // c = Math.cos(angle) * this.fireDir.x + Math.sin(angle) * this.fireDir.y;
                //rotate towards fireAngle
                const dot = Vector.dot({ x: Math.cos(angle), y: Math.sin(angle) }, this.fireDir)
                const threshold = 0.05;
                const noseMaxLength = 2
                if (dot > threshold) {
                    this.torque += 0.000004 * this.inertia;
                } else if (dot < -threshold) {
                    this.torque -= 0.000004 * this.inertia;
                } else if (this.noseLength > noseMaxLength && dot > -0.2 && dot < 0.2) {
                    //fire
                    spawn.sniperBullet(this.vertices[1].x, this.vertices[1].y, 7 + Math.ceil(this.radius / 15), 5);
                    const v = 14 + Math.floor(5 * Math.random())
                    Matter.Body.setVelocity(mob[mob.length - 1], {
                        x: this.velocity.x + this.fireDir.x * v + Math.random(),
                        y: this.velocity.y + this.fireDir.y * v + Math.random()
                    });
                    this.noseLength = 0;
                    // recoil
                    this.force.x -= 0.004 * this.fireDir.x * this.mass;
                    this.force.y -= 0.004 * this.fireDir.y * this.mass;
                }
                if (this.noseLength < noseMaxLength) this.noseLength += this.fireFreq;
                setNoseShape();
            } else if (this.noseLength > 0.1) {
                this.noseLength -= this.fireFreq / 2;
                setNoseShape();
            }
        };
    },
    sliceSpiderLeg(x, y, radius = 12 + Math.ceil(Math.random() * 15)) {
        const sides = 5
        let me = mobs.spawn(x, y, sides, radius, "rgba(182, 99, 124, 1)");
        me.tier = 2
        me.isDropPowerUp = false
        const speed = spawn.fasterBoss(1.2)
        me.accelMag = 0.00015 * speed;
        me.frictionStatic = 0;
        me.friction = 0;
        me.restitution = 1
        me.delay = 50 + Math.floor(20 * Math.random())
        me.cd = Infinity;
        me.cycle = 0;
        me.swordVertex = 1
        me.isDropPowerUp = false
        me.swordRadiusInitial = radius / 2;
        me.swordRadius = me.swordRadiusInitial;
        me.swordRadiusMax = 580
        me.swordRadiusGrowRateInitial = 1.1
        me.swordRadiusGrowRate = me.swordRadiusGrowRateInitial//me.swordRadiusMax * (0.009 + 0.0002 * simulation.difficulty)
        me.isSlashing = false;
        me.swordDamage = 0.02 * me.damageScale()
        me.laserAngle = 3 * Math.PI / 5

        Matter.Body.setDensity(me, 0.002); //extra dense //normal is 0.001 //makes effective life much larger
        me.damageReduction = 0.06

        // Matter.Body.rotate(me, Math.PI * 0.1);
        me.onDamage = function () {
            this.cd = simulation.cycle + this.delay * 2;
        };
        me.onHit = function () {
            this.accelMag = 0.0004 * speed
            Matter.Body.setVelocity(this, Vector.mult(this.velocity, -0.9)) //bounce off player
        };
        me.do = function () {
            // if (this.seePlayer.recall) this.healthBar3()
            if (!(simulation.cycle % this.seePlayerFreq)) { // this.seePlayerCheck();  from mobs
                if (
                    this.distanceToPlayer2() < this.seeAtDistance2 &&
                    !Matter.Query.rayAny(map, this.position, this.playerPosRandomY()) &&
                    !m.isCloak
                ) {
                    this.foundPlayer();
                    if (this.cd === Infinity) this.cd = simulation.cycle + this.delay * 0.7;
                } else if (this.seePlayer.recall) {
                    this.lostPlayer();
                    this.cd = Infinity
                }
            }
            this.checkStatus();
            const target = this.playerTarget()
            if ((!m.isCloak || this.seePlayer.recall) && Vector.magnitude(Vector.sub(target, this.position)) < 500) {
                this.accelMag = 0.0015 * speed //faster when close
                if (!this.isSlashing && m.immuneCycle < m.cycle && !Matter.Query.rayAny(map, this.position, target)) this.sword = this.swordWaiting
            } else {
                this.accelMag = 0.0004 * speed
            }
            this.attraction();
            this.sword() //does various things depending on what stage of the sword swing
        };
        me.sword = () => { } //base function that changes during different aspects of the sword swing
    },
    mantisBoss(x, y, radius = 35, isSpawnBossPowerUp = true) {
        let me = mobs.spawn(x, y, 5, radius, "#6ba");
        me.tier = 3
        me.memory = 240
        me.babyList = [] //list of mobs that are apart of this boss
        Matter.Body.setDensity(me, 0.0015); //extra dense //normal is 0.001 //makes effective life much larger  and damage on collision
        me.damageReduction = 0.14  //normal is 1,  most bosses have 0.25
        me.isBoss = true;

        me.friction = 0;
        me.frictionAir = 0.006;
        me.g = 0.0002; //required if using this.gravity
        me.seePlayerFreq = Math.floor(31 / spawn.fasterBoss(1.2)); //also how often it steps
        spawn.springLegs(me, radius, 0.00003 * spawn.fasterBoss(1.2) ** 2, 0.0002) //springs stiffer by the square of the step rate, so it walks at the step rate
        me.startingDamageReduction = me.damageReduction
        me.babyDamageScale = 0.83 //strikers take this much of the damage the boss takes
        me.isInvulnerable = false
        me.invulnerabilityCountDown = 0
        me.drawMantisConstraints = function () {
            ctx.beginPath();
            ctx.moveTo(this.cons.pointA.x, this.cons.pointA.y)
            ctx.lineTo(this.position.x, this.position.y)
            ctx.moveTo(this.cons2.pointA.x, this.cons2.pointA.y)
            ctx.lineTo(this.position.x, this.position.y)
            for (let i = 0; i < this.babyList.length; i++) {
                if (this.babyList[i].alive) {
                    ctx.moveTo(this.position.x, this.position.y)
                    ctx.lineTo(this.babyList[i].position.x, this.babyList[i].position.y)

                    const next = this.babyList[(i + 1) % this.babyList.length]
                    if (next.alive) {
                        ctx.moveTo(this.babyList[i].position.x, this.babyList[i].position.y)
                        ctx.lineTo(next.position.x, next.position.y)
                    }
                }
            }
            ctx.lineWidth = 1;
            ctx.strokeStyle = "#222";
            ctx.stroke();
        }
        me.do = function () {
            let best
            if (this.seePlayer.recall) this.healthBar3()
            this.checkStatus();
            this.gravity();
            this.drawMantisConstraints()
            //draw the two dots on the end of the springs
            ctx.beginPath();
            ctx.arc(this.cons.pointA.x, this.cons.pointA.y, 6, 0, 2 * Math.PI);
            ctx.arc(this.cons2.pointA.x, this.cons2.pointA.y, 6, 0, 2 * Math.PI);
            ctx.fillStyle = "#222";
            ctx.fill();
            // this.seePlayerCheck()
            this.seePlayerByHistory()
            this.invulnerabilityCountDown--
            if (this.isPhaseInvulnerable) {
                if (this.invulnerabilityCountDown > 90 || this.invulnerabilityCountDown % 20 > 10) {
                    ctx.beginPath();
                    let vertices = this.vertices;
                    ctx.moveTo(vertices[0].x, vertices[0].y);
                    for (let j = 1; j < vertices.length; j++) ctx.lineTo(vertices[j].x, vertices[j].y);
                    ctx.lineTo(vertices[0].x, vertices[0].y);
                    for (let i = 0; i < this.babyList.length; i++) {
                        if (this.babyList[i].alive) {
                            let vertices = this.babyList[i].vertices;
                            ctx.moveTo(vertices[0].x, vertices[0].y);
                            for (let j = 1; j < vertices.length; j++) ctx.lineTo(vertices[j].x, vertices[j].y);
                            ctx.lineTo(vertices[0].x, vertices[0].y);
                        }
                    }
                    ctx.lineWidth = 3 + 0.2 * Math.min(this.invulnerabilityCountDown, 90) + 5 * Math.random()
                    ctx.strokeStyle = `rgba(255,255,255,${0.4 + 0.4 * Math.random()})`;
                    ctx.stroke();
                }
                if (this.invulnerabilityCountDown < 0) {
                    this.invulnerabilityCountDown = 110
                    this.isInvulnerable = false
                    this.damageReduction = this.startingDamageReduction
                    for (let i = 0; i < this.babyList.length; i++) {
                        if (this.babyList[i].alive) {
                            this.babyList[i].isInvulnerable = false
                            this.babyList[i].damageReduction = this.startingDamageReduction * this.babyDamageScale
                        }
                    }
                }
            } else if (this.invulnerabilityCountDown < 0) {
                this.invulnerabilityCountDown = 240 + 5 * simulation.difficulty
                this.isInvulnerable = true
                if (this.damageReduction) this.startingDamageReduction = this.damageReduction
                this.damageReduction = 0
                for (let i = 0; i < this.babyList.length; i++) {
                    if (this.babyList[i].alive) {
                        this.babyList[i].isInvulnerable = true
                        this.babyList[i].damageReduction = 0
                    }
                }
            }
            // set new values of the ends of the spring constraints
            const stepRange = 700
            if (this.seePlayer.recall && !Matter.Query.rayAny(map, this.position, this.seePlayer.position)) {
                if (!(simulation.cycle % (this.seePlayerFreq * 2))) {
                    const unit = Vector.normalise(Vector.sub(this.seePlayer.position, this.position))
                    const goal = Vector.add(this.position, Vector.mult(unit, stepRange))
                    this.springTarget.x = goal.x;
                    this.springTarget.y = goal.y;
                    this.cons.length = -200;
                    this.cons2.length = 100 + 1.5 * this.radius;
                } else if (!(simulation.cycle % this.seePlayerFreq)) {
                    const unit = Vector.normalise(Vector.sub(this.seePlayer.position, this.position))
                    const goal = Vector.add(this.position, Vector.mult(unit, stepRange))
                    this.springTarget2.x = goal.x;
                    this.springTarget2.y = goal.y;
                    this.cons.length = 100 + 1.5 * this.radius;
                    this.cons2.length = -200;
                }
            } else {
                this.torque = this.lookTorque * this.inertia;
                //spring to random place on map
                if (!(simulation.cycle % (this.seePlayerFreq))) {
                    const seeRange = 3000;
                    const look = { x: this.position.x + seeRange * Math.cos(this.angle), y: this.position.y + seeRange * Math.sin(this.angle) };
                    best = vertexCollision(this.position, look, [map]);
                    if (best.dist2 != Infinity) {
                        this.springTarget.x = best.x;
                        this.springTarget.y = best.y;
                        this.cons.length = 100 + 1.5 * this.radius;
                        this.cons2.length = 100 + 1.5 * this.radius;
                    }
                }
            }
        };
        me.onDeath = function () {
            this.removeCons();
            if (isSpawnBossPowerUp) powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            for (let i = 0; i < this.babyList.length; i++) {
                if (this.babyList[i].alive) {
                    this.babyList[i].isInvulnerable = false
                    this.babyList[i].damageReduction = this.startingDamageReduction * this.babyDamageScale
                    this.babyList[i].collisionFilter.mask = cat.bullet | cat.player | cat.map | cat.body
                }
            }
        };
        const sideLength = 80 // distance between each node mob
        const nodes = 3
        const angle = 2 * Math.PI / nodes
        spawn.allowShields = false; //don't want shields on individual mobs, it messes with the constraints
        for (let i = 0; i < nodes; ++i) {
            spawn.striker(x + sideLength * Math.sin(i * angle), y + sideLength * Math.cos(i * angle), 20, 12);
            const babyMob = mob[mob.length - 1]
            me.babyList.push(babyMob)
            babyMob.fill = "rgb(68, 102, 119)"
            babyMob.isBoss = true;
            // Matter.Body.setDensity(babyMob, 0.001); //extra dense //normal is 0.001 //makes effective life much larger and increases damage
            babyMob.damageReduction = me.startingDamageReduction * me.babyDamageScale
            babyMob.collisionFilter.mask = cat.bullet | cat.player //can't touch other mobs //cat.map | cat.body |
            babyMob.delay = (60 + 55 * simulation.CDScale + Math.floor(Math.random() * 20)) * spawn.fasterBoss(0.6);
            babyMob.strikeRange = 400
            babyMob.onHit = function () {
                this.cd = simulation.cycle + this.delay;
                //dislodge ammo
                if (b.inventory.length) {
                    let isRemovedAmmo = false
                    const numRemoved = 3
                    for (let j = 0; j < numRemoved; j++) {
                        for (let i = 0; i < b.inventory.length; i++) {
                            const gun = b.guns[b.inventory[i]]
                            if (gun.ammo > 0 && gun.ammo !== Infinity) {
                                gun.ammo -= Math.ceil((Math.random() + Math.random()) * gun.ammoPack)
                                if (gun.ammo < 0) gun.ammo = 0
                                isRemovedAmmo = true
                            }
                        }
                    }
                    if (isRemovedAmmo) {
                        simulation.updateGunHUD();
                        for (let j = 0; j < numRemoved; j++) powerUps.directSpawn(this.position.x + 10 * Math.random(), this.position.y + 10 * Math.random(), "ammo");
                        powerUps.ejectGraphic();
                    }
                }
            };
        }
        const stiffness = 0.01
        const damping = 0.1
        for (let i = 1; i < nodes; ++i) { //attach to center mob
            consBB[consBB.length] = Constraint.create({
                bodyA: mob[mob.length - i],
                bodyB: mob[mob.length - i - 1],
                stiffness: stiffness,
                damping: damping
            });
            Composite.add(engine.world, consBB[consBB.length - 1]);
        }
        consBB[consBB.length] = Constraint.create({
            bodyA: mob[mob.length - 1],
            bodyB: mob[mob.length - nodes],
            stiffness: stiffness,
            damping: damping
        });
        Composite.add(engine.world, consBB[consBB.length - 1]);
        for (let i = 0; i < nodes; ++i) { //attach to center mob
            consBB[consBB.length] = Constraint.create({
                bodyA: me,
                bodyB: mob[mob.length - i - 1],
                stiffness: stiffness,
                damping: damping
            });
            Composite.add(engine.world, consBB[consBB.length - 1]);
        }
        spawn.allowShields = true;
    },
    beamer(x, y, radius = 15 + Math.ceil(Math.random() * 15)) {
        let me = mobs.spawn(x, y, 4, radius, "rgb(255,0,190)");
        me.tier = 1
        me.repulsionRange = 73000; //squared
        me.laserRange = 370;
        me.accelMag = 0.0005 * simulation.accelScale * spawn.fasterMobs(1.2);
        me.zapDelay = Math.round(15 * spawn.fasterMobs(0.8)) //cycles between zaps while you're in range, a whole number for the % check
        me.frictionStatic = 0;
        me.friction = 0;
        spawn.shield(me, x, y);
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar1()
            this.seePlayerByLookingAt();
            this.checkStatus();
            this.attraction();
            this.repulsion();
            this.harmZone(this.zapDelay);
        };
    },
    mirrorBoss(x, y, radius = 169) {
        spawn.mirrorBossSetup(x, y, radius, { tier: 1, damageReduction: 0.14, immuneCycles: 38, hitScale: 1.2, color: "#c3ccd6", isKaleidoscope: true, stageViews: [1, 1.75, 2.8, 4.2, 6.3] })
    },
    mirrorBoss2(x, y, radius = 169) { //your reflection shoots at you when you shoot
        spawn.mirrorBossSetup(x, y, radius, { tier: 2, damageReduction: 0.14, immuneCycles: 75, hitScale: 0.55, color: "#d6c3c8", isShooter: true, stageViews: [3.5, 4.5, 6, 7, 9] })
    },
    mirrorBossSetup(x, y, radius, o) { //shared by mirrorBoss and mirrorBoss2, a charging ball filled with a reflection of the space next to it, on the player's side, starting zoomed out 5x until damaged, then zooming out (and splitting/warping) at 1/5th health thresholds
        const me = mobs.spawn(x, y, 0, radius, o.color);
        me.tier = o.tier
        me.isBoss = true;
        me.stroke = "transparent"; //no outline, it would give the boss away
        Matter.Body.setDensity(me, 0.0035); //extra dense //normal is 0.001 //makes effective life much larger
        me.damageReduction = o.damageReduction
        const damageScale = me.damageScale
        me.damageScale = function () { return o.hitScale * damageScale.call(this) } //it's heavy enough that its hits are at the max in collideMob(), so hitScale sets the damage
        me.accelMag = (0.00018 + 0.00018 * Math.sqrt(simulation.accelScale)) * spawn.fasterBoss(1.2);
        me.frictionAir = 0.01;
        me.frictionStatic = 0;
        me.friction = 0;
        me.memory = 240;
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            simulation.resetScreenMirror()
        };
        me.onHit = function () { //flips the screen until the next hit, or until the boss or player dies or the level ends
            simulation.mirrorScreen()
        };
        const stageSlices = [1, 2, 4, 6, 8]
        const stageViews = o.stageViews //once damaged, zooming out at each 1/5th health breakpoint
        const idleView = 5 //starts zoomed out before taking damage so players don't stumble into it unseen
        let hasTakenDamage = false
        let phaseStage = 0
        const checkPhase = dmg => { //invulnerability at each 1/5th health threshold; called from onDamage too so huge hits can't skip phases or one-shot
            if (me.health < 1) hasTakenDamage = true
            if (dmg === Infinity || !me.alive || simulation.cycle < me.statusImmuneUntilCycle) return
            const stage = Math.min(4, Math.floor((1 - Math.max(0, me.health)) * 5))
            if (stage > phaseStage) {
                phaseStage++
                me.health = 1 - phaseStage / 5
                mobs.statusInvincible(me, o.immuneCycles)
            }
        }
        me.onDamage = checkPhase
        me.do = function () { //no health bar, it would give the boss away
            checkPhase()
            this.seePlayerByHistory(60);
            this.checkStatus();
            this.attraction();
            if (o.isShooter) this.reflectShot()
        };
        me.nextShot = 0
        me.shotDelay = 24 * spawn.fasterBoss(0.6)
        me.reflectShot = function () { //when the player shoots, so does their reflection, if it's inside the boss
            if (
                b.lastShotCycle !== m.cycle - 1 || //guns fire after mobs, so this is a shot from the last cycle
                this.nextShot > simulation.cycle || !isOnScreen || !this.seePlayer.recall || this.isStunned || this.isSlowed
            ) return
            const where = reflectedHead()
            if (Vector.magnitude(Vector.sub(where, this.position)) > radius) return
            const shot = shots[b.lastShotGun]
            if (!shot) return //the laser bounces off the boss instead, see reflectLaser()
            this.nextShot = simulation.cycle + Math.round(this.shotDelay * shot.delay)
            shot.shoot(where.x, where.y, Math.atan2(m.pos.y - where.y, m.pos.x - where.x))
        }
        const reflectedHead = () => { //where the player's head shows in the reflection
            const spot = reflectedSpot()
            return { x: me.position.x - (m.pos.x - spot.x) / view, y: me.position.y + (m.pos.y - spot.y) / view }
        }
        const flipper = () => { //each attack flips the screen at most once, the boss flips it back when it dies, so attacks that outlast it don't flip it
            let isUsed = false
            return () => {
                if (!isUsed && me.alive && mob.includes(me)) simulation.mirrorScreen()
                isUsed = true
            }
        }
        const ifHarmed = (act, flip) => { //runs some of an attack's code, and flips the screen if that hurt the player
            const last = m.lastHarmCycle
            m.lastHarmCycle = -1
            act()
            if (m.lastHarmCycle === -1) {
                m.lastHarmCycle = last
            } else {
                flip()
            }
        }
        const launch = (angle, speed) => { //sends off the mob bullet that was just spawned, starting shrunk when the reflection it comes from is zoomed out
            const shot = mob[mob.length - 1]
            shot.tier = o.tier
            shot.collisionFilter.mask &= ~cat.mob //it starts inside the boss
            Matter.Body.setVelocity(shot, { x: speed * Math.cos(angle), y: speed * Math.sin(angle) })
            const normalRadius = shot.radius
            const normalMass = shot.mass
            const startSize = Math.min(1, 1 / view) //never bigger than normal size
            let size = 1
            const setSize = goal => {
                if (goal === size) return
                Matter.Body.scale(shot, goal / size, goal / size)
                Matter.Body.setMass(shot, normalMass) //keep mass so contact damage and bullet health don't change with size
                size = goal
                shot.radius = normalRadius * size
            }
            if (startSize < 1) {
                setSize(startSize)
                let age = 0
                const act = shot.do
                shot.do = function () {
                    if (age < 60) { //eases to its normal size over 1 second, quickly at first
                        age++
                        setSize(age < 60 ? 1 + (startSize - 1) * (1 - age / 60) ** 2 : 1)
                    }
                    act.call(this)
                }
            }
            const flip = flipper()
            const { onHit, onDeath } = shot
            shot.onHit = function () {
                setSize(1)
                onHit.call(this)
                flip()
            }
            shot.onDeath = function () { //some explode
                ifHarmed(() => onDeath.call(this), flip)
            }
            mob.splice(mob.indexOf(me), 0, mob.pop()) //mobs are drawn last to first, so this draws the shot on top of the boss as it flies out
        }
        const attack = (cycles, act) => { //an attack with no body, like a sword
            const flip = flipper()
            let count = 0
            simulation.ephemera.push({
                name: "mirrorBoss attack",
                do() {
                    if (count >= cycles || !me.alive || !mob.includes(me)) {
                        simulation.removeEphemera(this)
                        return
                    }
                    if (m.isTimeDilated) return //time is stopped for mobs too
                    count++
                    m.damageSource = me //for the death summary
                    ifHarmed(() => act(count), flip)
                    m.damageSource = null
                },
            })
        }
        const spread = width => width * (Math.random() - 0.5)
        const aimUp = (angle, speed) => Math.atan2(Math.sin(angle) - me.distanceToPlayer() * 0.14 / speed ** 2, Math.cos(angle)) //makes up for how far a shooter's bullet falls on the way
        const basic = { //a fast shooter bullet
            delay: 1,
            shoot(x, y, angle) {
                spawn.bullet(x, y, o.tier, 10)
                launch(aimUp(angle, 22), 22)
            }
        }
        const shots = { //what the reflection shoots for each of the player's guns, mostly attacks from other mobs, a bigger delay means it shoots less often
            "nail gun": basic,
            "shotgun": { //a spray of little shooter bullets
                delay: 1.5,
                shoot(x, y, angle) {
                    for (let i = 0; i < 8; i++) {
                        spawn.bullet(x, y, o.tier, 5)
                        launch(aimUp(angle, 16) + spread(0.6), 13 + 6 * Math.random())
                    }
                }
            },
            "super balls": { //a pitcher's ball
                delay: 0.5,
                shoot(x, y, angle) {
                    spawn.ball(x, y, 8)
                    mob[mob.length - 1].drawOutline = true
                    launch(angle + spread(0.3), 11)
                }
            },
            "wave": { //an expanding arc through walls, each wave hits once
                delay: 6.25,
                shoot(x, y, angle) {
                    const halfArc = 0.24
                    let hit = false
                    attack(120, count => {
                        const r = 12 * count
                        ctx.beginPath()
                        ctx.arc(x, y, r, angle - halfArc, angle + halfArc)
                        ctx.lineWidth = 6
                        ctx.strokeStyle = "#f33"
                        ctx.stroke()
                        if (hit || m.immuneCycle >= m.cycle) return
                        for (const part of [playerHead, playerBody]) {
                            const dx = part.position.x - x, dy = part.position.y - y
                            if (Math.abs(Math.hypot(dx, dy) - r) > 3 + 25 * player.scale) continue
                            if (Math.abs(m.wrapAngle(Math.atan2(dy, dx) - angle)) > halfArc) continue
                            hit = true
                            m.immuneCycle = m.cycle + m.collisionImmuneCycles
                            m.takeDamage(0.04 * damageScale.call(me))
                            break
                        }
                    })
                }
            },
            "missiles": { //sniper bullets, they explode
                delay: 1.25,
                shoot(x, y, angle) {
                    spawn.sniperBullet(x, y, 8)
                    launch(angle, 24)
                }
            },
            "grenades": { //a mortar's grenade, with the same timing
                delay: 1.5,
                shoot(x, y, angle) {
                    const speed = 12
                    spawn.grenade(x, y, o.tier, Math.max(40, Math.min(Math.hypot(m.pos.x - x, m.pos.y - y) / speed, 240)))
                    launch(angle, speed)
                }
            },
            "spores": { //a burst of launcher seekers
                delay: 2.5,
                shoot(x, y, angle) {
                    for (let i = 0; i < 4; i++) {
                        spawn.seeker(x, y, o.tier, 7)
                        launch(angle + spread(3), 5 + 5 * Math.random())
                    }
                }
            },
            "drones": { //seekers one at a time
                delay: 1.5,
                shoot(x, y, angle) {
                    spawn.seeker(x, y, o.tier, 8)
                    launch(angle + spread(1), 10)
                }
            },
            "foam": basic,
            "harpoon": { //a slasher's sword, but it stabs straight out, slowly enough to dodge, then snaps back
                delay: 3,
                shoot(x, y, angle) {
                    const reach = 550
                    const out = 60 //cycles to reach full length
                    const back = 10
                    const sword = { swordRadius: 0, swordDamage: 0.06 * damageScale.call(me) }
                    const offset = Vector.sub({ x, y }, me.position) //stays on the same part of the boss, following the reflection would track the player's jumps
                    attack(out + back, count => {
                        sword.swordRadius = reach * Math.min(count / out, (out + back - count) / back)
                        me.laserSword.call(sword, Vector.add(me.position, offset), angle)
                    })
                }
            },
            "mine": { //hoppers
                delay: 3,
                shoot(x, y, angle) {
                    spawn.hopBullet(x, y, o.tier)
                    launch(angle, 12)
                }
            },
        }
        const beams = [] //mob lasers bouncing off the boss
        if (o.isShooter) me.reflectLaser = function (from, hit, cycles) { //called when the player's laser hits it, a mob laser follows the player's laser as it bounces off
            if (!m.isTimeDilated) beams.push({ cycles, where: { x: hit.x, y: hit.y }, direction: bounce(from, hit) })
        }
        const bounce = (from, hit) => { //direction a laser leaves a surface
            const normal = Vector.perp(Vector.normalise(Vector.sub(hit.v1, hit.v2)))
            const incoming = Vector.normalise(Vector.sub(hit, from))
            return Vector.sub(incoming, Vector.mult(normal, 2 * Vector.dot(incoming, normal)))
        }
        const runBeams = () => {
            if (!beams.length || m.isTimeDilated) return
            let target = null //where a beam hits the player, several beams at once do the same damage as one
            ctx.beginPath()
            for (let i = beams.length - 1; i > -1; i--) {
                let { where, direction } = beams[i]
                ctx.moveTo(where.x, where.y)
                for (let j = 0; j < 3; j++) { //after it leaves the boss it bounces 2 more times, off the map, blocks, or the boss again
                    const look = Vector.add(where, Vector.mult(direction, 8000))
                    const best = vertexCollision(where, look, m.isCloak ? [map, body, [me]] : [map, body, [me], [playerBody, playerHead]], 0.0001) //skips the surface it's leaving
                    const end = best.who ? best : look
                    ctx.lineTo(end.x, end.y)
                    if (best.who === playerBody || best.who === playerHead) target = best
                    if (!best.who || target === best) break //the player blocks it
                    direction = bounce(where, best)
                    where = { x: best.x, y: best.y }
                }
                beams[i].cycles--
                if (beams[i].cycles < 1) beams.splice(i, 1)
            }
            ctx.strokeStyle = "rgba(255,0,0,0.15)" //a glow, so it stands out from the player's laser under it
            ctx.lineWidth = 16
            ctx.stroke()
            ctx.strokeStyle = "#f00"
            ctx.lineWidth = 4
            ctx.setLineDash([50 + 120 * Math.random(), 50 * Math.random()])
            ctx.stroke()
            ctx.setLineDash([])
            if (target && m.immuneCycle < m.cycle) {
                const dmg = 0.003 * damageScale.call(me) //every cycle, the same rate as laser mobs
                m.damageSource = me //for the death summary
                m.takeDamage(dmg)
                m.damageSource = null
                ctx.fillStyle = "#f00"
                ctx.beginPath()
                ctx.arc(target.x, target.y, dmg * 3000, 0, 2 * Math.PI)
                ctx.fill()
            }
        }

        //the reflection is copied at the end of each frame, after the player, map, and bullets are drawn, and used as the fill on the next frame
        //so status effects and stuck bullets still draw on top, unlike level.mirror() which covers everything
        const half = Math.ceil(radius) + 2 //a bit past the edge of the boss
        const buffer = document.createElement("canvas"); //1 pixel per world unit, centered on the boss
        buffer.width = buffer.height = 2 * half
        const bufferCtx = buffer.getContext("2d")
        const source = document.createElement("canvas") //holds the single reflection before kaleidoscope tiling or ring warping
        source.width = source.height = 2 * half
        const sourceCtx = source.getContext("2d")
        const sliceCount = () => o.isKaleidoscope ? stageSlices[phaseStage] : 1 //Tier 1 splits into even mirrored kaleidoscope wedges: 1, 2, 4, 6, 8
        const viewGoal = () => hasTakenDamage ? stageViews[phaseStage] : idleView
        let view = viewGoal()
        let angle = Math.atan2(m.pos.y - y, m.pos.x - x) //direction to the spot it reflects
        const spotOffset = { x: radius * (1 + view) * Math.cos(angle), y: radius * (1 + view) * Math.sin(angle) }
        let wedgeAngle = Math.atan2(m.pos.y - (y + spotOffset.y), -(m.pos.x - (x + spotOffset.x))) //center angle of the sampled kaleidoscope wedge in source space
        let isOnScreen = false
        const reflectedSpot = () => ({ x: me.position.x + spotOffset.x, y: me.position.y + spotOffset.y })
        let reflection = null
        const patternMatrix = new DOMMatrix()
        Object.defineProperty(me, "fill", {
            configurable: true,
            enumerable: true,
            get() {
                if (!reflection || !this.alive) return o.color //nothing to reflect until the first frame it's near the screen
                patternMatrix.e = this.position.x - half //patterns are placed in world space, so keep it on the boss
                patternMatrix.f = this.position.y - half
                reflection.setTransform(patternMatrix)
                return reflection
            },
            set(value) {
                o.color = value
            },
        })
        const size = 2 * half
        simulation.ephemera.unshift({ //ephemera runs backwards, so this copies the canvas after ordinary effects
            name: "mirrorBoss",
            do() {
                if (!me.alive || !mob.includes(me)) {
                    simulation.removeEphemera(this)
                    return
                }
                runBeams()
                //it reflects a spot right next to the boss, always upright and swapped left to right like a wall mirror
                //the spot slides around the boss toward the player, where the camera is, slowly for small changes like jumps and faster when the player is behind it
                const { x, y } = me.position
                const slices = sliceCount()
                const goal = Math.atan2(m.pos.y - y, m.pos.x - x)
                const turn = Math.atan2(Math.sin(goal - angle), Math.cos(goal - angle)) //the short way around
                angle += Math.max(-0.06, Math.min(0.06, turn * (0.01 + 0.03 * Math.abs(turn))))
                view += 0.1 * (viewGoal() - view) //eases to the new zoom after a hit
                if (slices > 1) { //once shattered, look between the boss and player so the player stays near the rim of the reflection
                    const dx = m.pos.x - x, dy = m.pos.y - y
                    const dist = Math.hypot(dx, dy)
                    const goalDist = Math.max(0, dist - 0.68 * radius * view)
                    const scale = dist > 0 ? goalDist / dist : 0
                    spotOffset.x += 0.18 * (dx * scale - spotOffset.x)
                    spotOffset.y += 0.18 * (dy * scale - spotOffset.y)
                } else {
                    spotOffset.x = radius * (1 + view) * Math.cos(angle)
                    spotOffset.y = radius * (1 + view) * Math.sin(angle)
                }
                const spot = reflectedSpot()
                const relX = -(m.pos.x - spot.x), relY = m.pos.y - spot.y
                const targetWedge = Math.hypot(relX, relY) > 1 ? Math.atan2(relY, relX) : Math.atan2(m.pos.y - y, -(m.pos.x - x))
                if (slices > 1) {
                    const wedgeTurn = Math.atan2(Math.sin(targetWedge - wedgeAngle), Math.cos(targetWedge - wedgeAngle))
                    wedgeAngle += 0.2 * wedgeTurn
                } else {
                    wedgeAngle = targetWedge
                }
                if (simulation.isTimeSkipping) return
                const camera = ctx.getTransform()
                const onCanvas = camera.transformPoint({ x, y })
                const reach = 2 * radius * Math.max(Math.hypot(camera.a, camera.b), Math.hypot(camera.c, camera.d)) //starts a bit off screen, so it's already reflecting when it comes into view
                isOnScreen = onCanvas.x > -reach && onCanvas.y > -reach && onCanvas.x < canvas.width + reach && onCanvas.y < canvas.height + reach
                if (!isOnScreen) return
                const useRings = !o.isKaleidoscope //also in performance mode, the copy is small and quick, and without it the boss is just a plain ball
                const bg = document.body.style.backgroundColor || "#ddd" //the canvas is see-through where nothing is drawn
                const drawCtx = useRings || slices > 1 ? sourceCtx : bufferCtx
                drawCtx.setTransform(1, 0, 0, 1, 0, 0)
                drawCtx.fillStyle = bg
                drawCtx.fillRect(0, 0, size, size)
                if (camera.b === 0 && camera.c === 0 && camera.a !== 0 && camera.d !== 0) { //crop to the reflected world box instead of sampling the whole canvas
                    const span = half * view
                    const cx0 = camera.a * (spot.x + span) + camera.e, cx1 = camera.a * (spot.x - span) + camera.e
                    const cy0 = camera.d * (spot.y - span) + camera.f, cy1 = camera.d * (spot.y + span) + camera.f
                    const left = Math.min(cx0, cx1), right = Math.max(cx0, cx1), canvasW = right - left
                    const top = Math.min(cy0, cy1), bottom = Math.max(cy0, cy1), canvasH = bottom - top
                    const sx = Math.max(0, left), sw = Math.min(canvas.width, right) - sx
                    const sy = Math.max(0, top), sh = Math.min(canvas.height, bottom) - sy
                    if (sw > 0 && sh > 0) {
                        const flipX = cx0 > cx1 ? -1 : 1, flipY = cy0 > cy1 ? -1 : 1
                        drawCtx.setTransform(flipX, 0, 0, flipY, flipX < 0 ? size : 0, flipY < 0 ? size : 0)
                        drawCtx.drawImage(canvas, sx, sy, sw, sh, (sx - left) / canvasW * size, (sy - top) / canvasH * size, sw / canvasW * size, sh / canvasH * size)
                    }
                } else {
                    const scale = 1 / view
                    const flip = new DOMMatrix([-scale, 0, 0, scale, half + scale * spot.x, half - scale * spot.y])
                    drawCtx.setTransform(flip.multiply(camera.inverse())) //canvas pixels to world space, then flipped and zoomed onto the boss
                    drawCtx.drawImage(canvas, 0, 0)
                }
                if (slices > 1) { //Tier 1: tile the reflection into alternating mirrored wedges centered on the player
                    const step = 2 * Math.PI / slices
                    const base = wedgeAngle - step / 2
                    const overlap = 0.004
                    bufferCtx.setTransform(1, 0, 0, 1, 0, 0)
                    bufferCtx.fillStyle = bg
                    bufferCtx.fillRect(0, 0, size, size)
                    for (let i = 0; i < slices; i++) {
                        bufferCtx.save()
                        bufferCtx.beginPath()
                        bufferCtx.moveTo(half, half)
                        bufferCtx.arc(half, half, half * 1.5, base + i * step - overlap, base + (i + 1) * step + overlap)
                        bufferCtx.closePath()
                        bufferCtx.clip()
                        bufferCtx.translate(half, half)
                        if (i % 2 === 0) {
                            bufferCtx.rotate(i * step)
                        } else {
                            bufferCtx.rotate(base + (i + 1) * step)
                            bufferCtx.scale(1, -1)
                            bufferCtx.rotate(-base)
                        }
                        bufferCtx.drawImage(source, -half, -half)
                        bufferCtx.restore()
                    }
                } else if (useRings) { //Tier 2: concentric-ring spherical warp, outer rings compress more of the source, center stays magnified
                    const rings = 8
                    const warp = 0.7
                    bufferCtx.setTransform(1, 0, 0, 1, 0, 0)
                    bufferCtx.drawImage(source, 0, 0) //outermost ring (t = 1, s = 1) fills the whole buffer with no clip needed
                    for (let k = rings - 1; k >= 1; k--) {
                        const t = k / rings
                        const s = 1 + warp * (1 - t * t)
                        const drawSize = size * s
                        const offset = (size - drawSize) / 2
                        bufferCtx.save()
                        bufferCtx.beginPath()
                        bufferCtx.arc(half, half, half * t, 0, 2 * Math.PI)
                        bufferCtx.clip()
                        bufferCtx.drawImage(source, offset, offset, drawSize, drawSize)
                        bufferCtx.restore()
                    }
                }
                reflection = ctx.createPattern(buffer, "no-repeat")
            },
        })
    },
    historyBoss(x, y, radius = 30) {
        let me = mobs.spawn(x, y, 0, radius, "transparent");
        me.tier = 3
        Matter.Body.setDensity(me, 0.21); //extra dense //normal is 0.001
        me.laserRange = 350;
        me.seeAtDistance2 = 2000000;
        me.isBoss = true;
        me.damageReduction = 0.38  // me.damageReductionGoal
        me.delayLimit = 60 + Math.floor(30 * Math.random());
        me.followDelay = 390 - Math.floor(90 * Math.random()) //well short of the end of m.history, so it doesn't start out about to run
        me.stroke = "transparent";
        me.collisionFilter.mask = cat.bullet | cat.body
        me.memory = Infinity
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            simulation.nextStep(() => {
                simulation.nextStep(() => {
                    ctx.setTransform(1, 0, 0, 1, 0, 0); //reset warp effect
                    if (simulation.isInvertedVertical) { //redo vertical camera effects
                        ctx.translate(0, canvas.height); // Move the origin down to the bottom
                        ctx.scale(1, -1); // Flip vertically
                        //flip mouse Y
                        simulation.isInvertedVertical = true
                        mouseMove.reset()
                    }
                    ctx.setLineDash([]) //reset stroke dash effect
                })
            })
        };
        me.warpIntensity = 0
        me.pose = { hip: {}, knee: {}, foot: {} }
        //Only the legs need a private history. Follow the real path even if the boss spawned mid-level.
        const poses = new Array(600)
        const standing = { isShip: m.isShipMode, onGround: true, flipLegs: 1, legPhase: 0, stepSize: 0, legSlope: 0, legGap: 0, legEdgeShift: 0, legStrideScale: 1, legLift: 1, legTuck: 0 }
        const spawnCycle = simulation.cycle
        const spawnPlayerCycle = m.cycle
        let firstSlot = m.history[0]
        let settling = false
        let entrance = null
        function recordPose() {
            //resetHistory replaces every slot at level start and after a rewind.
            if (firstSlot !== m.history[0]) {
                firstSlot = m.history[0]
                poses.fill(undefined)
                standing.isShip = m.isShipMode
                entrance = null
                settling = simulation.cycle === spawnCycle //level.start resets history just after spawning the boss
            }
            const index = simulation.cycle % 600
            if (settling) {
                const age = m.cycle - spawnPlayerCycle
                if (age > 120) {
                    settling = false
                } else if (age > 20 && m.onGround && !m.crouch && Math.abs(m.yOff - m.yOffGoal) < 0.5 && m.mapDepth() < 1) {
                    entrance = m.history[index] //use this standing position only for times before the level began
                    settling = false
                }
            }
            const pose = poses[index] ??= {}
            pose.cycle = simulation.cycle
            pose.isShip = m.isShipMode
            pose.onGround = m.isLegGround
            pose.flipLegs = m.flipLegs
            pose.legPhase = m.legPhase
            pose.stepSize = m.stepSize
            pose.legSlope = m.legSlope
            pose.legGap = m.legGap
            pose.legEdgeShift = m.legEdgeShift
            pose.legStrideScale = m.legStrideScale
            pose.legLift = m.legLift
            pose.legTuck = m.legTuck
        }
        function poseAt(cycle) {
            const pose = poses[cycle % 600]
            return pose?.cycle === cycle ? pose : standing
        }
        me.onLevelFlip = function (axis) {
            if (axis !== "y") return
            function mirrorLegs(pose) {
                pose.flipLegs *= -1
                pose.legSlope *= -1
                pose.legEdgeShift *= -1
            }
            for (const pose of poses) if (pose) mirrorLegs(pose)
            if (this.pose.scale) { //drawn once before the next replay step
                mirrorLegs(this.pose)
                this.legFacing *= -1
                this.pose.standAngle = m.wrapAngle(Math.PI - this.pose.standAngle)
                this.updateHitbox()
            }
        }
        me.drawLeg = function (cycleOffset, offset) {
            const { hip, knee, foot, legSlope, flipLegs, onGround } = this.pose
            m.calcLeg(cycleOffset, offset, this.pose)
            ctx.beginPath()
            ctx.moveTo(hip.x, hip.y)
            ctx.lineTo(knee.x, knee.y)
            ctx.lineTo(foot.x, foot.y)
            //toes lie along a slope, and droop in the air
            const angle = onGround ? Math.atan(legSlope * flipLegs) : 0
            const toeX = onGround ? 14 : 12, toeY = onGround ? 5 : 8
            const cos = Math.cos(angle), sin = Math.sin(angle)
            ctx.moveTo(foot.x - toeX * cos - toeY * sin, foot.y - toeX * sin + toeY * cos)
            ctx.lineTo(foot.x, foot.y)
            ctx.lineTo(foot.x + toeX * cos - toeY * sin, foot.y + toeX * sin + toeY * cos)
            //joints
            ctx.moveTo(hip.x + 9, hip.y)
            ctx.arc(hip.x, hip.y, 9, 0, 2 * Math.PI)
            ctx.moveTo(knee.x + 5, knee.y)
            ctx.arc(knee.x, knee.y, 5, 0, 2 * Math.PI)
            ctx.moveTo(foot.x + 4, foot.y + 1)
            ctx.arc(foot.x, foot.y + 1, 4, 0, 2 * Math.PI)
            ctx.stroke()
        }
        me.legFacing = 1 //1 or -1, the side the eye looks toward
        me.drawLegs = function (stroke) {
            const side = (m.pos.x - this.position.x) * Math.cos(this.pose.standAngle) + (m.pos.y - this.position.y) * Math.sin(this.pose.standAngle)
            if (Math.abs(side) > 10) this.legFacing = Math.sign(side) //no flickering when the player is straight above or below
            if (this.pose.flipLegs !== this.legFacing) { //the player faced the other way here, mirror the step so the feet still land where theirs did
                this.pose.flipLegs = this.legFacing
                this.pose.legPhase = Math.PI - this.pose.legPhase
            }
            ctx.save()
            ctx.translate(this.position.x, this.position.y)
            ctx.rotate(this.pose.standAngle)
            ctx.scale(this.pose.flipLegs * this.pose.scale, this.pose.scale)
            ctx.strokeStyle = stroke
            ctx.lineWidth = 3
            ctx.globalAlpha = 0.6 //the far leg
            this.drawLeg(Math.PI, -3)
            ctx.globalAlpha = 1
            this.drawLeg(0, 0)
            ctx.restore()
        }
        me.eye = function () { //looks at the player
            return Vector.add(this.position, Vector.mult(Vector.normalise(Vector.sub(m.pos, this.position)), this.radius / 2))
        }
        me.drawBody = function () { //the head, eye, and legs, the hitbox is a simpler shape around them
            let fill = this.fill, stroke = this.stroke
            if (this.do === this.awake) { //status effects change its color, instead of outlining the hitbox
                if (simulation.cycle < this.statusImmuneUntilCycle) {
                    fill = "rgba(255,255,255,0.4)"
                    stroke = "rgba(255,255,255,0.9)"
                } else if (this.isRunning) { //at double speed, immune to stuns and slows
                    fill = "rgba(255,0,40,0.25)"
                    stroke = "rgba(255,0,40,0.8)"
                } else if (this.isSlowed) {
                    fill = "rgba(80,60,255,0.2)"
                    stroke = "rgba(80,60,255,0.65)"
                }
            }
            ctx.beginPath()
            ctx.arc(this.position.x, this.position.y, this.radius, 0, 2 * Math.PI)
            ctx.fillStyle = fill
            ctx.fill()
            ctx.lineWidth = 2
            ctx.strokeStyle = stroke
            ctx.stroke()
            const eye = this.eye()
            const x = eye.x - this.position.x, y = eye.y - this.position.y //half the head's radius long
            ctx.beginPath()
            ctx.arc(eye.x, eye.y, this.radius * 2 / 15, 0, 2 * Math.PI)
            ctx.moveTo(this.position.x + 4 / 3 * x, this.position.y + 4 / 3 * y)
            ctx.lineTo(this.position.x + 2 * x, this.position.y + 2 * y)
            ctx.stroke()
            if (this.pose.scale && !this.pose.isShip) this.drawLegs(stroke) //no pose until it first follows the player
            ctx.lineWidth = 2 //mobs.draw() sets it once for every mob
        }
        me.passesSlowBlocks = true //the legs don't kick loose blocks around, thrown blocks still hit
        me.hitboxHeight = 0 //from the center of the head to the bottom of the hitbox
        me.hitboxScale = 0
        me.updateHitbox = function () { //about the player's hitbox, shorter when they were crouched
            const { yOff, scale, isShip } = this.pose
            const standAngle = isShip ? 0 : this.pose.standAngle
            this.radius = radius * scale //the head is as small or big as the player was
            const height = isShip ? this.radius : Math.max(this.radius, (yOff + m.height - 4) * scale) //a little above the ground
            if (Math.abs(height - this.hitboxHeight) > 2 * scale || scale !== this.hitboxScale) {
                this.hitboxHeight = height
                this.hitboxScale = scale
                const points = []
                for (let i = 0; i < 9; i++) points.push({ x: -this.radius * Math.cos(Math.PI * i / 8), y: -this.radius * Math.sin(Math.PI * i / 8) }) //top of the head, left to right
                points.push({ x: 25 * scale, y: height }, { x: -25 * scale, y: height })
                const center = Matter.Vertices.centre(points)
                const mass = this.mass
                Matter.Body.setAngle(this, 0) //setVertices() doesn't rotate
                Matter.Body.setVertices(this, points)
                Matter.Vertices.translate(this.vertices, center) //setVertices() centers the shape, this keeps this.position at the center of the head
                Matter.Bounds.update(this.bounds, this.vertices, this.velocity)
                Matter.Body.setMass(this, mass) //mass changes how much damage it takes
                Matter.Body.setInertia(this, Infinity) //only turns with the pose
            }
            if (this.angle !== standAngle) Matter.Body.setAngle(this, standAngle)
        }
        me.isRunning = false
        me.burst = function () { //shoves everything nearby as it starts to run
            const range = 2 * this.laserRange
            this.pushAway(0.1, 0.05, range)
            const { x, y } = this.position
            const duration = 24
            let count = 0
            simulation.ephemera.push({
                do() { //red rings spreading out to the edge of the push
                    if (!m.isTimeDilated) count++
                    if (count > duration) {
                        simulation.removeEphemera(this)
                        return
                    }
                    const fade = 1 - count / duration
                    ctx.beginPath()
                    ctx.arc(x, y, range * (1 - fade * fade), 0, 2 * Math.PI)
                    ctx.fillStyle = `rgba(255,0,40,${0.2 * fade})`
                    ctx.fill()
                    ctx.strokeStyle = `rgba(255,0,40,${0.3 * fade})`
                    ctx.lineWidth = 40 * fade + 2
                    ctx.stroke()
                    ctx.strokeStyle = `rgba(255,0,40,${0.9 * fade})`
                    ctx.lineWidth = 10 * fade + 1
                    ctx.stroke()
                }
            })
        }
        me.updateFollowDelay = function () { //how many cycles behind the player it is, stuns send it back, slows make it fall behind, otherwise it catches up
            const limit = 598 //the end of m.history
            if (!this.isRunning && (this.isStunned || this.isSlowed) && this.followDelay > limit - 3) { //no history left, so as a last resort it runs all the way back to the player
                this.isRunning = true
                this.burst()
            }
            if (this.isRunning) { //double speed
                this.followDelay--
                if (this.followDelay <= this.delayLimit) this.isRunning = false
            } else if (this.isStunned) { //above 1 it goes backwards along the player's path
                this.followDelay += 3 * Math.min(1, Math.max(0, limit - this.followDelay) / 120) //weaker near the limit
            } else if (this.isSlowed) { //follows the player's path at 1/3 speed
                this.followDelay += 2 / 3
            } else if (this.followDelay > this.delayLimit) {
                this.followDelay -= 0.15 * spawn.fasterBoss(1.2)
            }
            this.followDelay = Math.min(this.followDelay, limit)
        }
        me.awake = function () {
            recordPose()
            if (this.seePlayer.recall) this.healthBar3()
            this.checkStatus();
            if (this.isRunning) this.isStunned = this.isSlowed = false //immune
            const eye = this.eye()
            ctx.setLineDash([125 * Math.random(), 125 * Math.random()]); //the dashed effect is not set back to normal, because it looks neat for how the player is drawn
            // ctx.lineDashOffset = 6*(simulation.cycle % 215);
            if (this.distanceToPlayer() < this.laserRange) {
                if (!this.isStunned) {
                    if (m.immuneCycle < m.cycle) {
                        if (m.energy > 0.002) {
                            m.energy -= 0.004
                        } else {
                            m.takeDamage(0.0004 * this.damageScale())
                        }
                    }
                    this.warpIntensity += 0.0004
                    simulation.nextStep(() => {
                        if (!simulation.paused && m.alive) {
                            ctx.transform(1, this.warpIntensity * (Math.random() - 0.5), this.warpIntensity * (Math.random() - 0.5), 1, 0, 0); //ctx.transform(Horizontal scaling. A value of 1 results in no scaling,  Vertical skewing,   Horizontal skewing,   Vertical scaling. A value of 1 results in no scaling,   Horizontal translation (moving),   Vertical translation (moving)) //https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/setTransform
                            // ctx.transform(1 - scale * (Math.random() - 0.5), skew * (Math.random() - 0.5), skew * (Math.random() - 0.5), 1 - scale * (Math.random() - 0.5), translation * (Math.random() - 0.5), translation * (Math.random() - 0.5)); //ctx.transform(Horizontal scaling. A value of 1 results in no scaling,  Vertical skewing,   Horizontal skewing,   Vertical scaling. A value of 1 results in no scaling,   Horizontal translation (moving),   Vertical translation (moving)) //https://developer.mozilla.org/en-US/docs/Web/API/CanvasRenderingContext2D/setTransform
                        }
                    })
                    ctx.beginPath();
                    ctx.moveTo(eye.x, eye.y);
                    ctx.lineTo(m.pos.x, m.pos.y);
                    ctx.lineTo(m.pos.x + (Math.random() - 0.5) * 3000, m.pos.y + (Math.random() - 0.5) * 3000);
                    ctx.lineWidth = 2;
                    ctx.strokeStyle = "rgb(150,0,255)";
                    ctx.stroke();
                    ctx.beginPath();
                    ctx.arc(m.pos.x, m.pos.y, 40, 0, 2 * Math.PI);
                    ctx.fillStyle = "rgba(150,0,255,0.1)";
                    ctx.fill();
                }
            } else {
                this.warpIntensity = 0;
            }

            //several ellipses spinning about the same axis, showing its range
            if (!this.isStunned) {
                const rotation = simulation.cycle * 0.015
                const phase = simulation.cycle * 0.021
                ctx.lineWidth = 1;
                ctx.fillStyle = "rgba(150,0,255,0.05)"
                ctx.strokeStyle = "#70f"
                for (let i = 0, len = 6; i < len; i++) {
                    ctx.beginPath();
                    ctx.ellipse(this.position.x, this.position.y, this.laserRange * Math.abs(Math.sin(phase + i / len * Math.PI)), this.laserRange, rotation, 0, 2 * Math.PI);
                    ctx.fill();
                    ctx.stroke();
                }
            }

            this.updateFollowDelay()
            const delay = Math.floor(this.followDelay)
            const cycle = simulation.cycle - delay
            const history = entrance && cycle < spawnCycle ? entrance : m.history[cycle % 600]
            const older = entrance && cycle - 1 < spawnCycle ? entrance : m.history[(cycle - 1) % 600]
            const legs = poseAt(cycle)
            const olderLegs = poseAt(cycle - 1)
            const position = m.historyPos(history)
            const move = Vector.sub(m.historyPos(older), position)
            const between = Vector.magnitudeSquared(move) < 10000 ? this.followDelay - delay : 0 //blends 2 cycles of history so slow motion is smooth, but not across a teleport
            Matter.Body.setPosition(this, Vector.add(position, Vector.mult(move, between))) //bullets move with player
            if (this.isStunned || this.isSlowed || this.isRunning) Matter.Body.setVelocity(this, { x: 0, y: 0 }) //stuns make mobs fall
            Object.assign(this.pose, legs) //drawing changes the pose, keep the recording intact
            this.pose.scale = history.scale
            this.pose.standAngle = history.standAngle
            this.pose.yOff = history.yOff + between * (older.yOff - history.yOff)
            if (legs !== standing && olderLegs !== standing && olderLegs.flipLegs === legs.flipLegs) this.pose.legPhase += between * (olderLegs.legPhase - legs.legPhase)
            this.updateHitbox()
        }
        me.do = function () {
            recordPose()
            if (!this.isWaking && (this.seePlayer.recall || (!(simulation.cycle % this.seePlayerFreq) && this.distanceToPlayer2() < this.seeAtDistance2 && !m.isCloak))) {
                this.isWaking = true
                spawn.afterDelay(120, () => { //wake up 2 seconds after noticing the player
                    if (!this.alive) return
                    this.do = this.awake
                    this.stroke = "rgba(205,0,255,0.5)"
                    this.fill = "rgba(205,0,255,0.1)"
                    this.seePlayer.yes = true
                })
            }
            this.checkStatus();
        };
    },
    focuser(x, y, radius = 30 + Math.ceil(Math.random() * 10)) {
        radius = Math.ceil(radius * 0.7);
        let me = mobs.spawn(x, y, 4, radius, "rgb(0,0,255)");
        me.tier = 2
        Matter.Body.setDensity(me, 0.003); //extra dense //normal is 0.001
        me.restitution = 0;
        me.laserPos = me.position; //required for laserTracking
        me.repulsionRange = 1200000; //squared
        me.zapDelay = Math.round(20 * spawn.fasterMobs(0.6)) //cycles between hits while the laser is locked on, a whole number for the % check
        me.accelMag = 0.00009 * simulation.accelScale * spawn.fasterBoss(1.2);
        me.frictionStatic = 0;
        me.friction = 0;
        me.onDamage = function () {
            this.laserPos = this.position;
        };
        spawn.shield(me, x, y);
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar2()
            this.seePlayerByLookingAt();
            this.checkStatus();
            this.attraction();
            const dist2 = this.distanceToPlayer2();
            //laser Tracking
            if (this.seePlayer.yes && dist2 < 4000000) {
                const rangeWidth = 2000; //this is sqrt of 4000000 from above if()
                //targeting laser will slowly move from the mob to the player's position
                this.laserPos = Vector.add(this.laserPos, Vector.mult(Vector.sub(player.position, this.laserPos), 0.03));
                let targetDist = Vector.magnitude(Vector.sub(this.laserPos, m.pos));
                const r = 12;
                ctx.beginPath();
                ctx.moveTo(this.position.x, this.position.y);
                if (targetDist < r + 16) {
                    targetDist = r + 10;
                    if (!(simulation.stepCount % this.zapDelay) && m.immuneCycle < m.cycle) {
                        m.takeDamage(0.006 * this.damageScale());
                        if (m.energy > 0.1) m.energy -= 0.06
                    }
                    ctx.beginPath();
                    ctx.moveTo(this.position.x, this.position.y);
                    ctx.lineTo(m.pos.x, m.pos.y);
                    ctx.lineTo(m.pos.x + (Math.random() - 0.5) * 3000, m.pos.y + (Math.random() - 0.5) * 3000);
                    ctx.lineWidth = 2;
                    ctx.strokeStyle = "rgb(0,0,255)";
                    ctx.setLineDash([125 * Math.random(), 125 * Math.random()]);
                    ctx.stroke();
                    ctx.setLineDash([]);
                    ctx.beginPath();
                    ctx.arc(m.pos.x, m.pos.y, 40, 0, 2 * Math.PI);
                    ctx.fillStyle = "rgba(0,0,255,0.1)";
                    ctx.fill();
                } else {
                    const laserWidth = 0.0005;
                    let laserOffR = Vector.rotateAbout(this.laserPos, (targetDist - r) * laserWidth, this.position);
                    let sub = Vector.normalise(Vector.sub(laserOffR, this.position));
                    laserOffR = Vector.add(laserOffR, Vector.mult(sub, rangeWidth));
                    ctx.lineTo(laserOffR.x, laserOffR.y);

                    let laserOffL = Vector.rotateAbout(this.laserPos, (targetDist - r) * -laserWidth, this.position);
                    sub = Vector.normalise(Vector.sub(laserOffL, this.position));
                    laserOffL = Vector.add(laserOffL, Vector.mult(sub, rangeWidth));
                    ctx.lineTo(laserOffL.x, laserOffL.y);
                    ctx.fillStyle = `rgba(0,0,255,${Math.max(0, 0.6 * r / targetDist)})`
                    ctx.fill();
                }
            } else {
                this.laserPos = this.position;
            }
        }
    },
    focuser5(x, y, radius = 30 + Math.ceil(Math.random() * 10)) { //focuser with a longer laser that locks on faster and drains more energy
        radius = Math.ceil(radius * 0.7);
        let me = mobs.spawn(x, y, 4, radius, spawn.tier5Color);
        me.tier = 5
        spawn.tier5Mob(me, 3) //3x damage on top of the T5 bonus
        Matter.Body.setDensity(me, 0.005); //extra dense //normal is 0.001
        me.restitution = 0;
        me.laserPos = me.position; //required for laserTracking
        me.repulsionRange = 1200000; //squared
        me.accelMag = 0.00018 * simulation.accelScale * spawn.fasterBoss(1.2);
        me.zapDelay = Math.round(20 * spawn.fasterMobs(0.6)) //cycles between hits while the laser is locked on, a whole number for the % check
        me.frictionStatic = 0;
        me.friction = 0;
        me.onDamage = function () {
            this.laserPos = this.position;
        };
        spawn.shield(me, x, y);
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar5()
            this.seePlayerByLookingAt();
            this.checkStatus();
            this.attraction();
            const dist2 = this.distanceToPlayer2();
            //laser Tracking
            if (this.seePlayer.yes && dist2 < 6250000) {
                const rangeWidth = 2500; //this is sqrt of 6250000 from above if()
                //targeting laser will slowly move from the mob to the player's position
                this.laserPos = Vector.add(this.laserPos, Vector.mult(Vector.sub(player.position, this.laserPos), 0.15));
                let targetDist = Vector.magnitude(Vector.sub(this.laserPos, m.pos));
                const r = 12;
                ctx.beginPath();
                ctx.moveTo(this.position.x, this.position.y);
                if (targetDist < r + 16) {
                    targetDist = r + 10;
                    if (!(simulation.stepCount % this.zapDelay) && m.immuneCycle < m.cycle) {
                        m.takeDamage(0.012 * this.damageScale()); //2x a focuser hit
                        if (m.energy > 0.1) m.energy -= 0.1
                    }
                    ctx.beginPath();
                    ctx.moveTo(this.position.x, this.position.y);
                    ctx.lineTo(m.pos.x, m.pos.y);
                    ctx.lineTo(m.pos.x + (Math.random() - 0.5) * 3000, m.pos.y + (Math.random() - 0.5) * 3000);
                    ctx.lineWidth = 2;
                    ctx.strokeStyle = "rgb(0,0,255)";
                    ctx.setLineDash([125 * Math.random(), 125 * Math.random()]);
                    ctx.stroke();
                    ctx.setLineDash([]);
                    ctx.beginPath();
                    ctx.arc(m.pos.x, m.pos.y, 40, 0, 2 * Math.PI);
                    ctx.fillStyle = "rgba(0,0,255,0.1)";
                    ctx.fill();
                } else {
                    const laserWidth = 0.0005;
                    let laserOffR = Vector.rotateAbout(this.laserPos, (targetDist - r) * laserWidth, this.position);
                    let sub = Vector.normalise(Vector.sub(laserOffR, this.position));
                    laserOffR = Vector.add(laserOffR, Vector.mult(sub, rangeWidth));
                    ctx.lineTo(laserOffR.x, laserOffR.y);

                    let laserOffL = Vector.rotateAbout(this.laserPos, (targetDist - r) * -laserWidth, this.position);
                    sub = Vector.normalise(Vector.sub(laserOffL, this.position));
                    laserOffL = Vector.add(laserOffL, Vector.mult(sub, rangeWidth));
                    ctx.lineTo(laserOffL.x, laserOffL.y);
                    ctx.fillStyle = `rgba(0,0,255,${Math.max(0, 0.6 * r / targetDist)})`
                    ctx.fill();
                }
            } else {
                this.laserPos = this.position;
            }
        }
    },
    flutter(x, y, radius = 20 + 6 * Math.random()) {
        let me = mobs.spawn(x, y, 7, radius, '#16576b');
        me.tier = 1
        Matter.Body.setDensity(me, 0.002); //extra dense //normal is 0.001 //makes effective life much larger
        // me.damageReduction = 0.04 

        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        Matter.Body.rotate(me, Math.random() * Math.PI * 2);
        const speed = spawn.fasterMobs(1.2)
        me.accelMag = 0.0007 * speed
        me.frictionAir = 0.04;
        // me.seePlayerFreq = 40 + Math.floor(13 * Math.random())
        me.memory = 240;
        me.restitution = 1;
        me.frictionStatic = 0;
        me.friction = 0;
        me.fireDir = { x: 0, y: 0 }
        spawn.shield(me, x, y);

        // me.onDeath = function() {};
        me.flapRate = 0.3 + Math.floor(3 * Math.random()) / 10 + 100 * me.accelMag
        me.flapRadius = 75 + radius * 3
        me.lookTorque = 0.000002 * (Math.random() > 0.5 ? -1 : 1) //how fast it turns while looking around asleep
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar1()
            this.seePlayerByLookingAtThenHistory()
            this.checkStatus();
            if (this.seePlayer.recall) {
                this.flyTowardPlayer(0.000025 * speed) //turns faster when it flies faster, so it doesn't swing wide

                const flapArc = 0.7 //don't go past 1.57 for normal flaps
                ctx.fillStyle = `hsla(${160 + 40 * Math.random()}, 100%, ${25 + 25 * Math.random() * Math.random()}%, 0.2)`; //"rgba(0,235,255,0.3)";   // ctx.fillStyle = `hsla(44, 79%, 31%,0.4)`; //"rgba(0,235,255,0.3)";
                this.wing(this.angle + Math.PI / 2 + flapArc * Math.sin(simulation.cycle * this.flapRate), this.flapRadius)
                this.wing(this.angle - Math.PI / 2 - flapArc * Math.sin(simulation.cycle * this.flapRate), this.flapRadius)
            } else {
                if (this.idleGather(false)) {
                    //soft non-damaging idle wing flaps while ferrying power ups back to the nest
                    if (!this.isOffScreen()) {
                        const flyAngle = this.speed > 0.5 ? Math.atan2(this.velocity.y, this.velocity.x) : this.angle;
                        const flap = 0.55 * Math.sin(simulation.cycle * this.flapRate * 0.6);
                        const wRad = this.flapRadius * 0.65;
                        ctx.fillStyle = "rgba(0, 175, 195, 0.12)";
                        this.wing(flyAngle + Math.PI / 2 + flap, wRad, 0.4, 0);
                        this.wing(flyAngle - Math.PI / 2 - flap, wRad, 0.4, 0);
                    }
                } else {
                    this.idleScavenge();
                }
            }
        };
    },
    stinger(x, y, radius = 18 + 4 * Math.random()) {
        const color = '#5bc'
        let me = mobs.spawn(x, y, 7, radius, color);
        me.tier = 3
        Matter.Body.setDensity(me, 0.0036); //extra dense //normal is 0.001 //makes effective life much larger
        // me.damageReduction = 0.04 

        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        Matter.Body.rotate(me, Math.random() * Math.PI * 2);
        const speed = spawn.fasterMobs(1.2)
        me.accelMag = (0.0022 + 0.0005 * Math.sqrt(simulation.accelScale)) * speed;
        me.frictionAir = 0.03;
        // me.seePlayerFreq = 40 + Math.floor(13 * Math.random())
        me.memory = 240;
        me.restitution = 1;
        me.frictionStatic = 0;
        me.friction = 0;
        me.fireDir = { x: 0, y: 0 }
        spawn.shield(me, x, y);

        // me.onDeath = function() {};
        me.flapRate = 0.06 + 0.03 * Math.random()
        me.flapRadius = 10 + radius * 2
        me.lookTorque = 0.0000015 * (Math.random() > 0.5 ? -1 : 1) //how fast it turns while looking around asleep
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar3()
            this.seePlayerByLookingAtThenHistory()
            this.checkStatus();
            if (!this.seePlayer.recall) {
                this.frictionAir = 0.03 //flapping changes it, reset so it turns at the same speed while looking around
            } else {
                this.flyTowardPlayer(0.00002 * speed) //turns faster when it flies faster, so it doesn't swing wide

                // this.accelMag = 0.0006 + 0.0007 * Math.sqrt(simulation.accelScale);
                this.frictionAir = 0.11 + 0.09 * Math.sin(simulation.cycle * this.flapRate - Math.PI / 2)

                const flapArc = 0.8 //don't go past 1.57 for normal flaps
                const color = `hsla(${160 + 40 * Math.random()}, 100%, ${25 + 25 * Math.random() * Math.random()}%, 0.7)`;
                ctx.fillStyle = color                // wing(a, radius = 250, ellipticity = 0.4, dmg = 0.0003) {
                this.wing(this.angle + 2.1 + flapArc * Math.sin(simulation.cycle * this.flapRate), this.flapRadius, 0.5)
                this.wing(this.angle - 2.1 - flapArc * Math.sin(simulation.cycle * this.flapRate), this.flapRadius, 0.5)

                // const seeRange = 2000 + 35 * simulation.difficultyMode;
                if (this.distanceToPlayer() < 2000) this.stingerBeam(color, 400 - 100 * Math.random(), 0.003 * this.damageScale())
            }
        };
    },
    stingWinger(x, y, radius = 18 + 4 * Math.random()) {
        const color = 'rgb(0, 76, 89)'
        let me = mobs.spawn(x, y, 14, radius, color);
        me.tier = 4
        Matter.Body.setDensity(me, 0.005); //extra dense //normal is 0.001 //makes effective life much larger
        // me.damageReduction = 0.04 
        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        // Matter.Body.rotate(me, Math.random() * Math.PI * 2);
        const speed = spawn.fasterMobs(1.2)
        me.accelMag = 0.0017 * speed
        me.frictionAir = 0.03;
        // me.seePlayerFreq = 40 + Math.floor(13 * Math.random())
        me.memory = 240;
        me.restitution = 0.1;
        me.frictionStatic = 0;
        me.friction = 0;
        me.fireDir = { x: 0, y: 0 }
        spawn.shield(me, x, y);

        // me.onDeath = function() {};
        me.flapRate = 0.06 + 0.03 * Math.random()
        // me.flapRadius = 40 + radius * 3
        me.flapArc = 0.25 //don't go past 1.57 for normal flaps
        me.wingLength = 100
        me.ellipticity = 0.2
        me.angleOff = 0.4
        me.lookTorque = 0.0000015 * (Math.random() > 0.5 ? -1 : 1) //how fast it turns while looking around asleep

        me.do = function () {
            if (this.seePlayer.recall) this.healthBar4()
            this.seePlayerByLookingAtThenHistory()
            this.checkStatus();
            if (!this.seePlayer.recall) {
                this.frictionAir = 0.03 //flapping changes it, reset so it turns at the same speed while looking around
            } else {
                this.flyTowardPlayer(0.00002 * speed) //turns faster when it flies faster, so it doesn't swing wide

                this.frictionAir = 0.08 + 0.09 * Math.sin(simulation.cycle * this.flapRate - Math.PI / 2)

                let a = Math.atan2(this.velocity.y, this.velocity.x)
                const color = `hsla(${160 + 40 * Math.random()}, 100%, ${25 + 25 * Math.random() * Math.random()}%, 0.9)`;
                ctx.fillStyle = color
                this.wing(a + Math.PI / 2 + this.angleOff + this.flapArc * Math.sin(simulation.cycle * this.flapRate), this.wingLength, this.ellipticity, 0.002)//dmg = 0.0006
                this.wing(a - Math.PI / 2 - this.angleOff - this.flapArc * Math.sin(simulation.cycle * this.flapRate), this.wingLength, this.ellipticity, 0.002)
                this.wing(a - Math.PI / 2 + this.angleOff + this.flapArc * Math.sin(simulation.cycle * this.flapRate), this.wingLength, this.ellipticity, 0.002)
                this.wing(a + Math.PI / 2 - this.angleOff - this.flapArc * Math.sin(simulation.cycle * this.flapRate), this.wingLength, this.ellipticity, 0.002)
                // const seeRange = 2000 + 35 * simulation.difficultyMode;
                if (this.distanceToPlayer() < 3000) {
                    const best = this.stingerBeam(color, 450 - 50 * Math.random(), 0.005 * this.damageScale(), 7, 4)

                    if (!(simulation.cycle % 30)) {
                        const sub = Vector.sub(best, this.position)
                        const mag = Vector.magnitude(sub)
                        const shaft = Vector.mult(Vector.normalise(sub), mag * Math.random())
                        const shaft2 = Vector.add(shaft, this.position)
                        simulation.drawList.push({
                            x: shaft2.x,
                            y: shaft2.y,
                            radius: 5,
                            color: color,
                            time: 20
                        });
                    }
                }
            }
        };
    },
    beetleBoss(x, y, radius = 50) {
        let me = mobs.spawn(x, y, 7, radius, '#16576b');
        me.tier = 3
        me.isBoss = true;
        Matter.Body.setDensity(me, 0.005); //extra dense //normal is 0.001 //makes effective life much larger
        me.damageReduction = 0.08
        me.startingDamageReduction = me.damageReduction
        me.isInvulnerable = false
        me.nextHealthThreshold = 0.75
        me.invulnerableCount = 0
        me.flapRate = 0.2
        me.wingSize = 0
        me.wingGoal = 250 + simulation.difficulty
        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        Matter.Body.rotate(me, Math.random() * Math.PI * 2);
        const speed = spawn.fasterBoss(1.2)
        me.accelMag = (0.00045 + 0.0005 * Math.sqrt(simulation.accelScale)) * speed;
        me.frictionAir = 0.05;
        me.seePlayerFreq = 13
        me.memory = 420;
        me.restitution = 1;
        me.frictionStatic = 0;
        me.friction = 0;
        me.fireDir = { x: 0, y: 0 }
        spawn.shield(me, x, y);
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            this.spawnBabies(0.05 * simulation.difficulty + 1, "flutter")
        };
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold && this.alive) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4
                this.invulnerableCount = 90 + Math.floor(30 * Math.random())
                this.isInvulnerable = true
                this.damageReduction = 0
                this.frictionAir = 0
                this.wingGoal = 0
                this.wingSize = 0
                this.flapRate += 0.13
                this.accelMag *= 1.4
            }
        };
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar3()
            this.seePlayerByHistory(50)
            this.checkStatus();
            if (this.isPhaseInvulnerable) {
                this.invulnerableCount--
                if (this.invulnerableCount < 0) {
                    this.isInvulnerable = false
                    this.damageReduction = this.startingDamageReduction
                    this.frictionAir = 0.05
                    this.wingGoal = 250
                    this.pushAway(Math.sqrt(this.flapRate) * 0.13, Math.sqrt(this.flapRate) * 0.06) //this.flapRate = 0.2, +0.13x3 -> 0.6
                    this.spawnBabies(0.05 * simulation.difficulty + 1, "flutter")
                }
                this.drawPhaseOutline()
            } else if (this.seePlayer.recall) {
                this.thrustTowardPlayer(0.00003 * speed) //turns faster when it flies faster, so it doesn't swing wide
                const flapArc = 0.7 //don't go past 1.57 for normal flaps
                this.wingSize = 0.97 * this.wingSize + 0.03 * this.wingGoal
                ctx.fillStyle = this.fill = `hsla(${160 + 40 * Math.random()}, 100%, ${25 + 25 * Math.random() * Math.random()}%, 0.9)`;
                this.wing(this.angle + Math.PI / 2 + flapArc * Math.sin(simulation.cycle * this.flapRate), this.wingSize, 0.5, 0.006)
                this.wing(this.angle - Math.PI / 2 - flapArc * Math.sin(simulation.cycle * this.flapRate), this.wingSize, 0.5, 0.006)
            } else {
                this.wingSize = 0.96 * this.wingSize //shrink while stunned
            }
        };
    },
    stagBeetleBoss(x, y, radius = 60) {
        const color = '#000'
        let me = mobs.spawn(x, y, 15, radius, '#000');
        me.tier = 4
        me.isBoss = true;
        Matter.Body.setDensity(me, 0.006); //extra dense //normal is 0.001 //makes effective life much larger
        me.damageReduction = 0.08
        me.startingDamageReduction = me.damageReduction
        me.isInvulnerable = false
        me.nextHealthThreshold = 0.75
        me.invulnerableCount = 0
        me.flapRate = 0.4
        me.wingSize = 0
        me.wingGoal = 150
        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        const speed = spawn.fasterBoss(1.2)
        me.accelMag = 0.0014 * speed
        me.frictionAir = 0.02;
        me.seePlayerFreq = 13
        me.memory = 420;
        me.restitution = 1;
        me.frictionStatic = 0;
        me.friction = 0;
        me.fireDir = { x: 0, y: 0 }
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            this.spawnBabies(0.05 * simulation.difficulty + 1, "stinger")
        };
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold && this.alive) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4
                this.invulnerableCount = 40
                this.isInvulnerable = true
                this.damageReduction = 0
                this.frictionAir = 0
                this.wingGoal = 0
                this.wingSize = 0
                this.flapRate += 0.1
                this.accelMag *= 1.2
            }
        };
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar4()
            this.seePlayerByHistory(50)
            this.checkStatus();
            const glow = `hsla(${160 + 40 * Math.random()}, 100%, ${25 + 25 * Math.random() * Math.random()}%, 0.7)`
            ctx.fillStyle = glow;
            if (this.isPhaseInvulnerable) {
                this.invulnerableCount--
                if (this.invulnerableCount < 0) {
                    this.isInvulnerable = false
                    this.damageReduction = this.startingDamageReduction
                    this.frictionAir = 0.05
                    this.wingGoal = 150
                    this.pushAway(Math.sqrt(this.flapRate) * 0.13, Math.sqrt(this.flapRate) * 0.06)
                    this.spawnBabies(0.05 * simulation.difficulty + 1, "stinger")
                }
                this.drawPhaseOutline()
            } else if (this.seePlayer.recall) {
                this.thrustTowardPlayer(0.000005 * speed, 0.1) //turns faster when it flies faster, so it doesn't swing wide
                const flapArc = 0.7 //don't go past 1.57 for normal flaps
                this.wingSize = 0.97 * this.wingSize + 0.03 * this.wingGoal
                this.wing(this.angle + Math.PI / 2 + flapArc * Math.sin(simulation.cycle * this.flapRate), this.wingSize, 0.5, 0.02)
                this.wing(this.angle - Math.PI / 2 - flapArc * Math.sin(simulation.cycle * this.flapRate), this.wingSize, 0.5, 0.02)
            } else {
                this.wingSize = 0.96 * this.wingSize //shrink while stunned
            }
            if (this.distanceToPlayer() < 3000) {
                const best = this.stingerBeam(color, 500 - 50 * Math.random(), 0.004 * this.damageScale(), 7, 4, glow)
                ctx.fillStyle = glow
                if (!(simulation.cycle % 10)) { //sparks along the beam
                    const sub = Vector.sub(best, this.position)
                    const shaft = Vector.add(Vector.mult(Vector.normalise(sub), Vector.magnitude(sub) * Math.random()), this.position)
                    simulation.drawList.push({ x: shaft.x, y: shaft.y, radius: 5, color: color, time: 20 });
                }
            }
            //draw eye part
            ctx.beginPath();
            const spot = Vector.add(this.position, Vector.mult({ x: Math.cos(this.angle), y: Math.sin(this.angle) }, 30))
            ctx.arc(spot.x, spot.y, 10, 0, 2 * Math.PI);
            ctx.fill();
        };
    },
    laserTargetingBoss(x, y, radius = 80) {
        const color = "#07f"
        let me = mobs.spawn(x, y, 3, radius, color);
        me.tier = 2
        me.isBoss = true;
        Matter.Body.setDensity(me, 0.004); //extra dense //normal is 0.001 //makes effective life much larger
        me.damageReduction = 0.12

        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        Matter.Body.rotate(me, Math.random() * Math.PI * 2);
        me.accelMag = 0.00018 * Math.sqrt(simulation.accelScale) * spawn.fasterBoss(1.3);
        me.seePlayerFreq = 30
        me.memory = 240;
        me.restitution = 1;
        me.frictionAir = 0.01;
        me.frictionStatic = 0;
        me.friction = 0;
        me.lookTorque = 0.000001 * (Math.random() > 0.5 ? -1 : 1);
        me.fireDir = { x: 0, y: 0 }
        spawn.shield(me, x, y, 1);
        for (let i = 0, len = 2 + 0.3 * Math.sqrt(simulation.difficulty); i < len; i++) spawn.spawnOrbitals(me, radius + 40 + 10 * i, 1);
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        me.laserInterval = 100
        me.cycleSpeed = spawn.fasterBoss(1.5) //how fast it goes through its charge and beam cycle
        me.do = function () {
            let best, c
            if (this.seePlayer.recall) this.healthBar2()
            this.seePlayerByLookingAt();
            this.checkStatus();
            this.attraction();

            if (this.seePlayer.recall) {
                //set direction to turn to fire
                if (!(simulation.cycle % this.seePlayerFreq)) this.fireDir = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));

                //rotate towards fireAngle
                const angle = this.angle + Math.PI / 2;
                c = Math.cos(angle) * this.fireDir.x + Math.sin(angle) * this.fireDir.y;
                const threshold = 0.4;
                if (c > threshold) {
                    this.torque += 0.000004 * this.inertia;
                } else if (c < -threshold) {
                    this.torque -= 0.000004 * this.inertia;
                }
                if (simulation.cycle * this.cycleSpeed % this.laserInterval > this.laserInterval / 2) {
                    const seeRange = 8000;
                    const look = { x: this.position.x + seeRange * Math.cos(this.angle), y: this.position.y + seeRange * Math.sin(this.angle) };
                    best = vertexCollision(this.position, look, m.isCloak ? [map, body] : [map, body, [playerBody, playerHead]]);

                    // hitting player
                    if ((best.who === playerBody || best.who === playerHead) && m.immuneCycle < m.cycle) {
                        const dmg = 0.006 * this.damageScale();
                        m.takeDamage(dmg);
                        // this.blind()
                        //draw damage
                        ctx.fillStyle = color;
                        ctx.beginPath();
                        ctx.arc(best.x, best.y, dmg * 1500, 0, 2 * Math.PI);
                        ctx.fill();
                    }
                    //draw beam
                    if (best.dist2 === Infinity) best = look;
                    ctx.beginPath();
                    ctx.moveTo(this.vertices[1].x, this.vertices[1].y);
                    ctx.lineTo(best.x, best.y);
                    ctx.strokeStyle = color;
                    ctx.lineWidth = 3;
                    ctx.setLineDash([50 + 120 * Math.random(), 50 * Math.random()]);
                    ctx.stroke();
                    ctx.setLineDash([]);

                    ctx.beginPath();
                    ctx.arc(this.vertices[1].x, this.vertices[1].y, 1 + 0.3 * (this.laserInterval - simulation.cycle * this.cycleSpeed % this.laserInterval), 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
                    ctx.fillStyle = color;
                    ctx.fill();
                } else {
                    ctx.beginPath();
                    ctx.arc(this.vertices[1].x, this.vertices[1].y, 1 + 0.3 * (simulation.cycle * this.cycleSpeed % this.laserInterval), 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
                    ctx.fillStyle = color;
                    ctx.fill();
                }
            }
        };
    },
    laserBombingBoss(x, y, radius = 80) {
        let me = mobs.spawn(x, y, 3, radius, "rgb(0,235,255)");
        me.tier = 3
        me.isBoss = true;
        me.damageReduction = 0.27
        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        Matter.Body.rotate(me, Math.random() * Math.PI * 2);
        me.accelMag = 0.00055 * Math.sqrt(simulation.accelScale) * spawn.fasterBoss(1.2);
        me.seePlayerFreq = 30;
        me.memory = 420;
        me.restitution = 1;
        me.frictionAir = 0.05;
        me.frictionStatic = 0;
        me.friction = 0;
        me.lookTorque = 0.0000055 * (Math.random() > 0.5 ? -1 : 1) * (1 + 0.1 * Math.sqrt(simulation.difficulty))
        me.fireDir = { x: 0, y: 0 }
        Matter.Body.setDensity(me, 0.01); //extra dense //normal is 0.001 //makes effective life much larger
        spawn.shield(me, x, y, 1);
        spawn.spawnOrbitals(me, radius + 200 + 300 * Math.random())
        me.onHit = function () { };
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        me.targetingCount = 0;
        me.targetingTime = (60 - Math.min(58, 3 * simulation.difficulty)) * spawn.fasterBoss(0.6) //how long its laser has to stay on you before it fires
        me.do = function () {
            let best
            if (this.seePlayer.recall) this.healthBar3()
            this.seePlayerByLookingAt();
            this.checkStatus();
            this.attraction();

            if (this.seePlayer.recall) {
                //set direction to turn to fire
                if (!(simulation.cycle % this.seePlayerFreq)) this.fireDir = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));

                //rotate towards fireAngle
                const angle = this.angle + Math.PI / 2;
                const d = Math.cos(angle) * this.fireDir.x + Math.sin(angle) * this.fireDir.y;
                const threshold = 0.02;
                if (d > threshold) {
                    this.torque += 0.000004 * this.inertia;
                } else if (d < -threshold) {
                    this.torque -= 0.000004 * this.inertia;
                }

                const seeRange = 8000;
                const look = { x: this.position.x + seeRange * Math.cos(this.angle), y: this.position.y + seeRange * Math.sin(this.angle) };
                best = vertexCollision(this.position, look, m.isCloak ? [map] : [map, [playerBody, playerHead]]);

                // hitting player
                if (best.who === playerBody || best.who === playerHead) {
                    this.targetingCount++
                    if (this.targetingCount > this.targetingTime) {
                        this.targetingCount -= 10;
                        const sub = Vector.sub(player.position, this.position)
                        const dist = Vector.magnitude(sub)
                        const speed = Math.min(55, 5 + 20 * simulation.accelScale)
                        const velocity = Vector.mult(Vector.normalise(sub), speed)
                        spawn.grenade(this.vertices[1].x, this.vertices[1].y, this.tier, dist / speed, Math.min(550, 250 + simulation.difficulty * 3), 6);
                        Matter.Body.setVelocity(mob[mob.length - 1], velocity);
                    }
                } else if (this.targetingCount > 0) {
                    this.targetingCount--
                }
                //draw beam
                if (best.dist2 === Infinity) best = look;
                // ctx.beginPath();
                // ctx.moveTo(this.vertices[1].x, this.vertices[1].y);
                // ctx.lineTo(best.x, best.y);
                // ctx.strokeStyle = "rgba(0,235,255,0.5)";
                // ctx.lineWidth = 3// + 0.1 * this.targetingCount;
                // ctx.setLineDash([50 + 120 * Math.random(), 50 * Math.random()]);
                // ctx.stroke();
                // ctx.setLineDash([]);
                ctx.beginPath();
                ctx.moveTo(this.vertices[1].x, this.vertices[1].y);
                ctx.lineTo(best.x, best.y);
                ctx.strokeStyle = "rgba(0,235,255,1)";
                ctx.lineWidth = 3
                ctx.stroke();
                if (this.targetingCount / this.targetingTime > 0.33) {
                    ctx.strokeStyle = "rgba(0,235,255,0.45)";
                    ctx.lineWidth = 10
                    ctx.stroke();
                    if (this.targetingCount / this.targetingTime > 0.66) {
                        ctx.strokeStyle = "rgba(0,235,255,0.25)";
                        ctx.lineWidth = 30
                        ctx.stroke();
                    }
                }

                // ctx.setLineDash([50 + 120 * Math.random(), 50 * Math.random()]);
                // ctx.setLineDash([]);
            }
        };
    },
    blinkBoss(x, y) {
        let me = mobs.spawn(x, y, 5, 50, "rgb(0,235,255)"); //"rgb(221,102,119)"
        me.tier = 2
        Matter.Body.rotate(me, Math.PI * 0.1);
        Matter.Body.setDensity(me, 0.002); //extra dense //normal is 0.001 //makes effective life much larger
        me.isBoss = true;
        me.damageReduction = 0.038

        me.frictionStatic = 0;
        me.friction = 0;
        me.memory = Infinity
        me.seePlayerFreq = 55
        me.blinkRange = 250
        if (0.5 < Math.random()) {
            me.grenadeDelay = 260
            me.blinkRange *= 1.5
        } else {
            me.grenadeDelay = 100
        }
        me.pulseRadius = 1.5 * Math.min(550, 200 + simulation.difficulty * 2)
        me.delay = (55 + 35 * simulation.CDScale) * spawn.fasterBoss(0.6);
        me.nextBlinkCycle = me.delay;
        spawn.shield(me, x, y, 1);
        me.onDamage = function () {
            // this.cd = simulation.cycle + this.delay;
        };
        me.onDeath = function () {
            const offAngle = Math.PI * Math.random()
            for (let i = 0, len = 3; i < len; i++) {
                spawn.grenade(this.position.x, this.position.y, this.tier, this.grenadeDelay);
                const who = mob[mob.length - 1]
                const speed = 5 * simulation.accelScale;
                const angle = 2 * Math.PI * i / len + offAngle
                Matter.Body.setVelocity(who, { x: speed * Math.cos(angle), y: speed * Math.sin(angle) });
            }
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        }
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar2()
            this.seePlayerByHistory(40)
            if (this.nextBlinkCycle < simulation.cycle && this.seePlayer.yes) { //teleport towards the player
                this.nextBlinkCycle = simulation.cycle + this.delay;
                const dist = Vector.sub(this.seePlayer.position, this.position);
                const distMag = Vector.magnitude(dist);
                ctx.beginPath();
                ctx.moveTo(this.position.x, this.position.y);
                if (distMag < this.blinkRange) { //if player is inside teleport range
                    Matter.Body.setPosition(this, this.seePlayer.position);
                } else {
                    Matter.Body.translate(this, Vector.mult(Vector.normalise(dist), this.blinkRange));
                }
                spawn.grenade(this.position.x, this.position.y, this.tier, this.grenadeDelay, this.pulseRadius); //spawn at new location
                ctx.lineTo(this.position.x, this.position.y);
                ctx.lineWidth = this.radius * 2.1;
                ctx.strokeStyle = this.fill; //"rgba(0,0,0,0.5)"; //'#000'
                ctx.stroke();
                Matter.Body.setVelocity(this, { x: 0, y: 0 });
                this.torque += (0.00004 + 0.00003 * Math.random()) * this.inertia * (Math.round(Math.random()) * 2 - 1) //randomly spin around after firing
            }
            this.checkStatus();
        };
    },
    floodFillBoss(x, y, radius = 50) { //grows paths that bounce off walls and blocks, every path steps at the same time and a path ends when it reaches explored space, like a flood fill, when a path sees the player the boss dashes down it
        let me = mobs.spawn(x, y, 6, radius, "rgb(0,150,135)");
        me.tier = 2
        Matter.Body.rotate(me, 2 * Math.PI * Math.random());
        Matter.Body.setDensity(me, 0.003); //normal is 0.001
        me.isBoss = true;
        me.damageReduction = 0.12
        me.startingDamageReduction = me.damageReduction
        me.isInvulnerable = false
        me.frictionAir = 0.04
        me.memory = 600
        me.collisionMask = me.collisionFilter.mask
        me.stepCycles = 8 //every path moves one step this often
        me.branchSteps = 4 //every path branches every 4 steps, 32 cycles
        me.wipeSteps = 75 //after 75 steps, 600 cycles, the paths wipe and the search starts over
        me.stepLength = 85
        me.cellSize = 60 //explored space is a grid, a path that steps into an explored cell ends there
        me.startingPaths = 3
        me.maxPaths = 40
        me.sightRange2 = 1000 * 1000 //how far the points on a path can see the player
        me.dashSpeed = 25 * spawn.fasterBoss(1.2)
        me.freezeCycles = 130 //after a dash the boss freezes in place
        me.freezeImmuneCycle = 10 //and is immune to damage after 10 cycles, for the last 2 seconds of the freeze, so the player has a chance to get away
        me.windUpCycles = Math.round(60 * spawn.fasterBoss(0.8)) //pause to show the path and fire grenades down it before dashing
        me.grenadeDelay = Math.round(37.5 * spawn.fasterBoss(0.6)) //cycles from the end of a dash until the mortar grenade blast
        me.pathGrenades = 4 //grenades pulled down the path ahead of the dash
        me.pathGrenadeGap = Math.floor(me.windUpCycles / me.pathGrenades) //grenades launch spread out over the wind up
        spawn.shield(me, x, y);
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        me.cellKey = function (where) {
            return Math.floor(where.x / this.cellSize) + "," + Math.floor(where.y / this.cellSize)
        }
        me.canSee = function (where) {
            const dx = player.position.x - where.x
            const dy = player.position.y - where.y
            return !m.isCloak && dx * dx + dy * dy < this.sightRange2 && !Matter.Query.segmentAny(map, where, player.position) && !Matter.Query.segmentAny(body, where, player.position)
        }
        me.startSearch = function () {
            const start = { x: this.position.x, y: this.position.y, parent: null, links: this.startingPaths } //links counts the points branching off it and the paths growing from it
            this.nodes = [start] //every point on a path that's still growing, each one remembers the point it came from
            this.paths = [] //the growing end of each path
            this.explored = new Set([this.cellKey(this.position)])
            const angle = 2 * Math.PI * Math.random()
            for (let i = 0; i < this.startingPaths; i++) this.paths.push({ node: start, stuck: 0, dir: Vector.rotate({ x: 1, y: 0 }, angle + 2 * Math.PI * i / this.startingPaths) })
            this.searchCycle = 0
            this.checkIndex = -1
            this.think = this.searchPaths
            this.draw = this.drawSearch
        }
        me.branch = function () {
            for (let i = 0, len = this.paths.length; i < len && this.paths.length < this.maxPaths; i++) {
                const path = this.paths[i]
                const side = Math.random() < 0.5 ? 1 : -1
                this.paths.push({ node: path.node, stuck: 0, dir: Vector.rotate(path.dir, side * (0.7 + 0.9 * Math.random())) }) //the new branch heads off to one side
                path.node.links++
                path.dir = Vector.rotate(path.dir, -side * (0.1 + 0.25 * Math.random())) //and the old path turns a bit the other way
            }
        }
        me.stepPath = function (path) { //returns false when the path ends
            const from = path.node
            let where = Vector.add(from, Vector.mult(path.dir, this.stepLength))
            const hit = vertexCollision(from, where, [map, body])
            if (hit.dist2 < Infinity) { //bounce, stopping far enough from the wall that the boss fits
                const normal = Vector.perp(Vector.normalise(Vector.sub(hit.v1, hit.v2)))
                const dot = Vector.dot(path.dir, normal)
                where = Vector.add(from, Vector.mult(path.dir, Math.max(0, Math.sqrt(hit.dist2) - this.radius / Math.max(0.35, Math.abs(dot)))))
                path.dir = Vector.sub(path.dir, Vector.mult(normal, 2 * dot))
            }
            if (Vector.magnitudeSquared(Vector.sub(where, from)) < 100) return ++path.stuck < 3 //up against a wall, only turn this step
            path.stuck = 0
            const key = this.cellKey(where)
            if (this.explored.has(key) && key !== this.cellKey(from)) return false
            this.explored.add(key)
            path.node = { x: where.x, y: where.y, parent: from, links: 1 }
            this.nodes.push(path.node)
            return true
        }
        me.prune = function (path) { //a path hit a dead end, remove its points back to where it branches off a path that's still growing
            let node = path.node
            while (node && --node.links === 0) {
                node.isPruned = true
                node = node.parent
            }
        }
        me.searchPaths = function () { //not search, that's a base mob method
            this.searchCycle++
            if (!(this.searchCycle % this.stepCycles)) {
                const step = this.searchCycle / this.stepCycles
                if (step >= this.wipeSteps) { //didn't find the player, start over
                    this.startSearch()
                    return
                }
                if (step === 1 && this.canSee(this.nodes[0])) { //the boss can already see the player
                    this.found(this.nodes[0])
                    return
                }
                if (!(step % this.branchSteps)) this.branch()
                for (let i = this.paths.length - 1; i > -1; i--) {
                    const path = this.paths[i]
                    const from = path.node
                    if (!this.stepPath(path)) {
                        this.prune(path)
                        this.paths.splice(i, 1)
                    } else if (path.node !== from && this.canSee(path.node)) {
                        this.found(path.node)
                        return
                    }
                }
                if (this.paths.length === 0) { //every path hit a dead end, start over
                    this.startSearch()
                    return
                }
                this.nodes = this.nodes.filter(node => !node.isPruned)
            } else if (this.searchCycle > this.stepCycles) { //keep checking older points too, in case the player walks into explored space
                for (let i = 0; i < 3; i++) {
                    this.checkIndex = (this.checkIndex + 1) % this.nodes.length
                    if (this.canSee(this.nodes[this.checkIndex])) {
                        this.found(this.nodes[this.checkIndex])
                        return
                    }
                }
            }
        }
        me.launchGrenade = function () { //a grenade pulled down the route, its timer is set to about when it gets to the end, some blow up early and some late
            const route = this.route //shared, so the grenade also follows lastLeg's aim at the player
            spawn.grenade(this.position.x, this.position.y, this.tier, 1, 0.7 * Math.min(550, 250 + simulation.difficulty * 3))
            const who = mob[mob.length - 1]
            who.collisionFilter.mask = cat.player //the route was checked against walls and blocks while it grew, so follow it exactly
            let index = this.routeIndex
            let length = Vector.magnitude(Vector.sub(route[index], this.position))
            for (let i = index + 1; i < route.length; i++) length += Vector.magnitude(Vector.sub(route[i], route[i - 1]))
            who.lifeSpan = Math.max(25, Math.round(length / this.dashSpeed * (0.7 + 0.6 * Math.random())))
            who.timeLeft = who.lifeSpan
            const grenadeDo = who.do
            const speed = this.dashSpeed
            who.do = function () {
                let sub = Vector.sub(route[index], this.position)
                while (index < route.length - 1 && Vector.magnitude(sub) < speed) {
                    index++
                    sub = Vector.sub(route[index], this.position)
                }
                if (Vector.magnitude(sub) < speed) { //at the end of the route, wait there for the blast
                    Matter.Body.setPosition(this, route[index])
                    Matter.Body.setVelocity(this, { x: 0, y: 0 })
                } else {
                    Matter.Body.setVelocity(this, Vector.mult(Vector.normalise(sub), speed))
                }
                grenadeDo.call(this)
            }
        }
        me.found = function (node) { //the other paths disappear and the boss dashes down the path that saw the player
            this.route = []
            for (; node; node = node.parent) this.route.push(node)
            this.route.reverse()
            this.route.push({ x: player.position.x, y: player.position.y })
            this.grenadesLaunched = 0
            let length = 0
            for (let i = 1; i < this.route.length; i++) length += Vector.magnitude(Vector.sub(this.route[i], this.route[i - 1]))
            this.dashCycleLimit = this.windUpCycles + 60 + 2 * length / this.dashSpeed //give up if the dash takes way too long
            this.routeIndex = 0
            this.dashCycle = 0
            this.lastLegCycle = Infinity
            this.dashFrom = { x: this.position.x, y: this.position.y }
            this.locatePlayer()
            this.collisionFilter.mask = cat.player | cat.bullet //the path was checked against walls and blocks while it grew, so follow it exactly
            this.think = this.dash
            this.draw = this.drawDash
        }
        me.lastLeg = function () { //at the end of the path, aim at where the player is now
            if (this.canSee(this.position)) {
                this.route[this.route.length - 1] = { x: player.position.x, y: player.position.y }
                this.locatePlayer()
            }
            this.collisionFilter.mask = this.collisionMask //the last leg is through open space, so walls and blocks can stop it
            this.lastLegCycle = this.dashCycle
        }
        me.dash = function () {
            this.dashCycle++
            if (this.grenadesLaunched < this.pathGrenades && !((this.dashCycle - 1) % this.pathGrenadeGap)) { //send grenades down the path ahead of the dash
                this.grenadesLaunched++
                this.launchGrenade()
            }
            if (this.dashCycle < this.windUpCycles) {
                Matter.Body.setVelocity(this, Vector.mult(this.velocity, 0.8))
                return
            }
            let sub = Vector.sub(this.route[this.routeIndex], this.position)
            while (this.routeIndex < this.route.length - 1 && Vector.magnitude(sub) < this.dashSpeed) {
                this.routeIndex++
                if (this.routeIndex === this.route.length - 1) this.lastLeg()
                sub = Vector.sub(this.route[this.routeIndex], this.position)
            }
            const isStopped = this.dashCycle - this.lastLegCycle > 5 && Vector.magnitude(Vector.sub(this.position, this.dashFrom)) < 0.3 * this.dashSpeed //ran into something on the last leg
            this.dashFrom = { x: this.position.x, y: this.position.y }
            if ((this.routeIndex === this.route.length - 1 && (Vector.magnitude(sub) < this.dashSpeed || isStopped)) || this.dashCycle > this.dashCycleLimit) {
                spawn.grenade(this.position.x, this.position.y, this.tier, this.grenadeDelay, 1.5 * Math.min(550, 250 + simulation.difficulty * 3)) //area damage where the dash ends, the grenade mortars fire with 1.5x radius
                this.collisionFilter.mask = this.collisionMask
                this.freezePosition = { x: this.position.x, y: this.position.y }
                this.freezeCycle = 0
                this.think = this.freeze
                this.draw = this.drawFreeze
                return
            }
            Matter.Body.setVelocity(this, Vector.mult(Vector.normalise(sub), this.dashSpeed))
        }
        me.freeze = function () {
            Matter.Body.setPosition(this, this.freezePosition)
            Matter.Body.setVelocity(this, { x: 0, y: 0 })
            Matter.Body.setAngularVelocity(this, 0)
            this.freezeCycle++
            if (this.freezeCycle === this.freezeImmuneCycle) {
                this.isInvulnerable = true
                this.damageReduction = 0
            } else if (this.freezeCycle > this.freezeCycles) {
                this.isInvulnerable = false
                this.damageReduction = this.startingDamageReduction
                this.startSearch()
            }
        }
        me.drawPaths = function (alpha) {
            ctx.beginPath()
            for (let i = 0, len = this.nodes.length; i < len; i++) {
                const node = this.nodes[i]
                if (!node.parent) continue
                ctx.moveTo(node.parent.x, node.parent.y)
                ctx.lineTo(node.x, node.y)
            }
            ctx.lineWidth = 4
            ctx.strokeStyle = `rgba(0,150,135,${alpha})`
            ctx.stroke()
        }
        me.drawSearch = function () {
            const alpha = 0.5 * Math.min(1, (this.wipeSteps * this.stepCycles - this.searchCycle) / 60) //fade out before the wipe
            this.drawPaths(alpha)
            ctx.beginPath() //the growing end of each path
            for (let i = 0, len = this.paths.length; i < len; i++) {
                const node = this.paths[i].node
                ctx.moveTo(node.x + 8, node.y)
                ctx.arc(node.x, node.y, 8, 0, 2 * Math.PI)
            }
            ctx.fillStyle = `rgba(0,150,135,${2 * alpha})`
            ctx.fill()
        }
        me.drawDash = function () {
            if (this.dashCycle < 15) this.drawPaths(0.5 * (1 - this.dashCycle / 15)) //the paths that didn't find the player fade out
            ctx.beginPath()
            ctx.moveTo(this.position.x, this.position.y)
            for (let i = this.routeIndex, len = this.route.length; i < len; i++) ctx.lineTo(this.route[i].x, this.route[i].y)
            ctx.lineWidth = 8
            ctx.strokeStyle = "rgba(0,150,135,0.7)"
            ctx.stroke()
        }
        me.drawFreeze = function () {
            if (this.isInvulnerable) this.drawPhaseOutline()
        }
        me.drawNothing = function () { }
        me.waitCycle = 0
        me.think = function () { //wait a moment in case the level gets flipped left right
            if (++this.waitCycle > 30) this.startSearch()
        }
        me.draw = me.drawNothing
        me.do = function () {
            this.checkStatus();
            if (!this.isStunned) this.think()
            this.draw()
            if (this.seePlayer.recall) this.healthBar2()
        };
    },
    snakeSetup(me, o) { //shared by snakeBoss and kingSnakeBoss: blinks around walls to every power up, then toward the player, eats blocks and power ups to heal and grow its tail
        me.stroke = "transparent";
        me.isUnblockable = true;
        me.isBoss = true;
        me.startingDamageReduction = me.damageReduction
        me.isInvulnerable = false
        me.nextHealthThreshold = 0.75
        me.invulnerableCount = 0
        me.history = []
        for (let i = 0; i < 20; i++) me.history.push({ x: me.position.x + i, y: me.position.y })
        me.frictionStatic = 0;
        me.friction = 0;
        me.memory = o.memory;
        me.seePlayerFreq = 41
        me.delay = 3 + 2 * simulation.CDScale;
        me.nextBlinkCycle = me.delay;
        me.jumpScale = spawn.fasterBoss(1.14) //faster mobs: jumps 1.07x farther, 0.93x without, its tail gets longer too so it doesn't need to be much faster
        me.collisionFilter.mask = cat.bullet | cat.map
        me.powerUpNames = []
        me.redMode = function () { //normal mode, grows to redRadius
            this.color = o.redColor
            this.fill = this.color + '1)'
            this.JumpDistance = o.redJump * this.jumpScale
            this.goalRadius = o.redRadius
        }
        me.blueMode = function () { //invulnerable mode, jumps farther and shrinks to blueRadius
            this.color = o.blueColor
            this.fill = this.color + '1)'
            this.JumpDistance = o.blueJump * this.jumpScale
            this.goalRadius = o.blueRadius
        }
        me.resize = function () { //grow 1% or shrink 4% per cycle toward goalRadius
            if (Math.abs(this.radius - this.goalRadius) < 0.01) return
            const scale = this.radius < this.goalRadius ? Math.min(1.01, this.goalRadius / this.radius) : Math.max(0.96, this.goalRadius / this.radius)
            Matter.Body.scale(this, scale, scale);
            this.radius *= scale;
        }
        me.redMode();
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4 //0.75,0.5,0.25
                this.invulnerableCount = o.invulnerableCount
                this.isInvulnerable = true
                this.damageReduction = 0
                if (this.history.length < 200) for (let i = 0; i < o.phaseTail; i++) this.history.unshift(this.history[0])
                this.blueMode()
            }
        };
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            //respawn all eaten power ups, one per cycle, along the tail
            const names = this.powerUpNames
            const history = this.history
            let i = 0
            simulation.ephemera.push({
                onLevel: level.onLevel,
                do() {
                    if (i >= names.length || level.onLevel !== this.onLevel) {
                        simulation.removeEphemera(this)
                    } else if (powerUp.length < 300) {
                        const index = Math.floor(Math.random() * history.length) //random segment of tail
                        powerUps.spawn(history[index].x + 25 * (Math.random() - 0.5), history[index].y + 25 * (Math.random() - 0.5), names[i]);
                        i++
                    }
                },
            })
        }
        me.move = function (target = this.seePlayer.position, farthest = Infinity) { //blink toward the target, eat nearby blocks
            this.force = { x: 0, y: 0 }
            Matter.Body.translate(this, Vector.mult(Vector.normalise(Vector.sub(target, this.position)), Math.min(farthest, this.JumpDistance)));
            Matter.Body.setVelocity(this, { x: 0, y: 0 });
            Matter.Body.setAngularVelocity(this, 0)
            //track previous locations for the tail
            this.history.push({ x: this.position.x, y: this.position.y }) //add newest to end
            this.history.shift() //remove first (oldest)
            for (let i = body.length - 1; i >= 0; i--) {
                const block = body[i]
                if (!block.isInvulnerable && !block.isNotHoldable && !block.isImmutable && Vector.magnitude(Vector.sub(this.position, block.position)) < 150) {
                    const v = block.vertices.map(v => ({ x: v.x, y: v.y }));
                    simulation.ephemera.push({ //fading outline of the eaten block
                        count: 60,
                        do() {
                            this.count--;
                            if (this.count < 0) simulation.removeEphemera(this);
                            ctx.beginPath();
                            ctx.moveTo(v[0].x, v[0].y);
                            for (let j = 1; j < v.length; j++) ctx.lineTo(v[j].x, v[j].y);
                            ctx.lineTo(v[0].x, v[0].y);
                            ctx.lineWidth = 2;
                            ctx.strokeStyle = `rgba(0,0,0,${this.count / 60})`;
                            ctx.stroke();
                            ctx.fillStyle = o.redColor + `${Math.max(0.01, this.count / 200)})`;
                            ctx.fill()
                        }
                    });
                    spawn.removeBlock(i)
                    this.health = Math.min(1, this.health + 0.25);
                }
            }
        }
        me.do = function () {
            if (this.seePlayer.recall) this[o.healthBar]()
            const color = this.color + (0.35 + 0.25 * Math.random()) + ')'
            //check for player collisions in between each segment
            if (m.immuneCycle < m.cycle) {
                for (let i = 0; i < this.history.length - 1; i++) {
                    if (Matter.Query.rayAny([player], this.history[i], this.history[i + 1], 2 * this.radius)) { //hit width matches the drawn tail
                        m.immuneCycle = m.cycle + m.collisionImmuneCycles + 60
                        const dmg = 0.15 * this.damageScale()
                        m.takeDamage(dmg);
                        simulation.drawList.push({ x: m.pos.x, y: m.pos.y, radius: dmg * 1500, color: color, time: 20 });
                        //reset tail length for a sec to prevent repeat damage
                        for (let j = 0, len = this.history.length; j < len; j++) this.history[j] = { x: this.position.x, y: this.position.y }
                        break
                    }
                }
            }
            if (this.nextBlinkCycle < simulation.cycle) { //teleport towards the player
                this.nextBlinkCycle = simulation.cycle + this.delay;
                if (this.isSlowed || this.isStunned) this.nextBlinkCycle += this.delay
                const path = pathFinding.toPowerUp(this.position, this.goalRadius) || pathFinding.toPowerUp(this.position, o.blueRadius) //squeeze through a tight gap if it's the only way
                let close = { dist: Infinity, target: null }
                if (path) {
                    close = { dist: Vector.magnitude(Vector.sub(this.position, path.who.position)), target: path.who }
                } else { //look for close power ups in line of sight
                    for (let i = 0; i < powerUp.length; i++) {
                        const dist = Vector.magnitude(Vector.sub(this.position, powerUp[i].position))
                        if (dist < Math.min(3000, close.dist) && !Matter.Query.rayAny(map, this.position, powerUp[i].position)) close = { dist: dist, target: powerUp[i] }
                    }
                }
                if (close.target) { //chase power ups
                    const isTurning = path && path.route.length > 0
                    if (isTurning) {
                        const sub = Vector.sub(path.route[0], this.position)
                        const dist = Vector.magnitude(sub)
                        pathFinding.easeOffWalls(this.position, sub)
                        this.move(Vector.add(this.position, sub), dist) //stop at the corner
                    } else {
                        this.move(close.target.position)
                    }
                    if (close.dist < this.JumpDistance + 2 * this.radius && !(isTurning && Matter.Query.rayAny(map, this.position, close.target.position))) { //eat it
                        this.powerUpNames.push(close.target.name) //save name to return power ups after this mob dies
                        Matter.Composite.remove(engine.world, close.target);
                        powerUp.splice(powerUp.indexOf(close.target), 1);
                        this.health = o.isFullHealOnEat ? 1 : Math.min(1, this.health + 0.25)
                        if (this.history.length < 200) for (let i = 0; i < 4; i++) this.history.unshift(this.history[0]) //add more segments to tail
                        //draw pickup for a single cycle
                        ctx.beginPath();
                        ctx.moveTo(this.position.x, this.position.y);
                        ctx.lineTo(close.target.position.x, close.target.position.y);
                        ctx.strokeStyle = "#000"
                        ctx.lineWidth = 4
                        ctx.stroke();
                    }
                } else if (!Matter.Query.rayAny(map, this.position, this.playerPosRandomY()) && !m.isCloak) { //chase player
                    this.seePlayer.yes = true;
                    this.locatePlayer();
                    if (!this.seePlayer.yes) this.seePlayer.yes = true;
                    this.move()
                } else if (this.seePlayer.recall) { //chase player's history
                    this.seePlayer.yes = false
                    this.seePlayer.recall = Math.max(0, this.seePlayer.recall - this.delay) //forget by the cycles between blinks, so memory is in cycles like other mobs
                    if (m.isCloak) {
                        this.move(this.seePlayer.position) //go after where you last saw the player
                    } else {
                        for (let i = 0; i < 55; i++) { //if lost player lock onto a player location in history
                            const history = m.history[(simulation.cycle - 10 * i) % 600]
                            if (!Matter.Query.rayAny(map, this.position, history.position)) {
                                this.move(history.position)
                                break
                            }
                        }
                    }
                } else {
                    Matter.Body.setVelocity(this, { x: 0, y: 0 });
                    Matter.Body.setAngularVelocity(this, 0)
                }
            }
            this.checkStatus();
            this.resize()
            if (this.isPhaseInvulnerable) {
                this.invulnerableCount--
                if (this.invulnerableCount < 0) {
                    this.isInvulnerable = false
                    this.damageReduction = this.startingDamageReduction
                    this.redMode()
                }
                this.drawPhaseOutline(o.outlineWidth)
            }
            //draw history
            ctx.beginPath();
            for (let i = 0, len = this.history.length; i < len; i++) ctx.lineTo(this.history[i].x, this.history[i].y)
            ctx.lineWidth = this.radius * 2;
            ctx.strokeStyle = color
            ctx.stroke();
        };
        //reset tail length (in case the mob is moved around after it spawned, like in flipped level)
        simulation.ephemera.push({
            cycle: 30,
            do() {
                this.cycle--
                if (this.cycle < 1) simulation.removeEphemera(this);
                for (let i = 0, len = me.history.length; i < len; i++) me.history[i] = { x: me.position.x, y: me.position.y }
            },
        })
    },
    snakeBoss(x, y) {
        let me = mobs.spawn(x, y, 0, 15, `rgba(255,0,200)`);
        me.tier = 1
        Matter.Body.setDensity(me, 0.06); //extra dense //normal is 0.001 //makes effective life much larger
        me.damageReduction = 0.5
        spawn.snakeSetup(me, {
            redColor: `rgba(255,0,200,`, blueColor: `rgba(0,0,255,`, redJump: 13, blueJump: 30, redRadius: 25, blueRadius: 14,
            invulnerableCount: 200, phaseTail: 9, healthBar: "healthBar1", isFullHealOnEat: false, outlineWidth: 13, memory: 120
        })
    },
    kingSnakeBoss(x, y) {
        let me = mobs.spawn(x, y, 0, 35, `rgba(255,255,255)`);
        me.tier = 4
        Matter.Body.setDensity(me, 0.08); //extra dense //normal is 0.001 //makes effective life much larger
        me.damageReduction = 0.4
        spawn.snakeSetup(me, {
            redColor: `rgba(255,255,0,`, blueColor: `rgba(255,0,0,`, redJump: 12, blueJump: 33, redRadius: 35, blueRadius: 20,
            invulnerableCount: 170, phaseTail: 10, healthBar: "healthBar4", isFullHealOnEat: true, outlineWidth: 15, memory: 420
        })
    },
    pulsarBoss(x, y, radius = 90, isNonCollide = false) {
        let me = mobs.spawn(x, y, 3, radius, "#a0f");
        me.tier = 2
        if (isNonCollide) me.collisionFilter.mask = cat.bullet | cat.player
        spawn.fixInPlace(me, 0.0001, 0.3, 120) //after a delay in case the level gets flipped left right

        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        Matter.Body.rotate(me, Math.random() * Math.PI * 2);
        me.radius *= 1.5
        me.vertices[1].x = me.position.x + Math.cos(me.angle) * me.radius; //make one end of the triangle longer
        me.vertices[1].y = me.position.y + Math.sin(me.angle) * me.radius;
        me.fireCycle = 0
        me.fireTarget = { x: 0, y: 0 }
        me.pulseRadius = Math.min(500, 230 + simulation.difficulty * 3)
        me.fireDelay = Math.max(60, 150 - simulation.difficulty * 2) * spawn.fasterBoss(0.5) //the blast goes off sooner after it locks on, aiming isn't changed
        me.isFiring = false
        Matter.Body.setDensity(me, 0.01); //extra dense //normal is 0.001 //makes effective life much larger
        me.isBoss = true;
        spawn.shield(me, x, y, 1);
        spawn.spawnOrbitals(me, radius + 200 + 300 * Math.random(), 1)
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        me.onHit = function () { };
        me.do = function () {
            if (player.speed > 5) this.do = this.fire //don't attack until player moves
        }
        me.damageReduction = 0.29
        me.fire = function () {
            let unit
            if (this.seePlayer.recall) this.healthBar2()
            this.checkStatus();
            if (!this.isStunned) {
                if (this.isFiring) {
                    if (this.fireCycle > this.fireDelay) { //fire
                        this.isFiring = false
                        this.fireCycle = 0
                        this.torque += (0.00008 + 0.00007 * Math.random()) * this.inertia * (Math.round(Math.random()) * 2 - 1) //randomly spin around after firing
                        //is player in beam path
                        if (Matter.Query.rayAny([player], this.fireTarget, this.position)) {
                            unit = Vector.mult(Vector.normalise(Vector.sub(this.vertices[1], this.position)), this.distanceToPlayer() - 100)
                            this.fireTarget = Vector.add(this.vertices[1], unit)
                        }
                        //damage player if in range
                        if (Vector.magnitude(Vector.sub(player.position, this.fireTarget)) < this.pulseRadius && m.immuneCycle < m.cycle) {
                            m.immuneCycle = m.cycle + m.collisionImmuneCycles; //player is immune to damage
                            m.takeDamage(0.045 * this.damageScale());
                        }
                        simulation.drawList.push({
                            x: this.fireTarget.x,
                            y: this.fireTarget.y,
                            radius: this.pulseRadius,
                            color: "rgba(120,0,255,0.6)",
                            time: simulation.drawTime
                        });
                        ctx.beginPath();
                        ctx.moveTo(this.vertices[1].x, this.vertices[1].y)
                        ctx.lineTo(this.fireTarget.x, this.fireTarget.y)
                        ctx.lineWidth = 20;
                        ctx.strokeStyle = "rgba(120,0,255,0.3)";
                        ctx.stroke();
                        ctx.lineWidth = 5;
                        ctx.strokeStyle = "rgba(120,0,255,1)";
                        ctx.stroke();
                    } else { //delay before firing
                        this.fireCycle++
                        //draw explosion outline
                        ctx.beginPath();
                        ctx.arc(this.fireTarget.x, this.fireTarget.y, this.fireCycle / this.fireDelay * this.pulseRadius, 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
                        ctx.fillStyle = "rgba(120,0,255,0.09)";
                        ctx.fill();
                        //draw path from mob to explosion
                        ctx.setLineDash([40 * Math.random(), 200 * Math.random()]);
                        ctx.lineWidth = 2;
                        ctx.strokeStyle = "rgba(120,0,255,0.4)";

                        ctx.beginPath();
                        ctx.arc(this.fireTarget.x, this.fireTarget.y, this.pulseRadius, 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
                        // ctx.strokeStyle = "rgba(255,0,100,1)";
                        // ctx.lineWidth = 1
                        ctx.stroke();

                        ctx.beginPath();
                        ctx.moveTo(this.vertices[1].x, this.vertices[1].y)
                        ctx.lineTo(this.fireTarget.x, this.fireTarget.y)
                        ctx.stroke();
                        ctx.setLineDash([]);
                    }
                } else { //aim at player
                    this.fireCycle++
                    //if cloaked, aim at player's history from 3 seconds ago
                    const whereIsPlayer = m.isCloak ? m.history[(simulation.cycle - 180) % 600].position : m.pos
                    this.fireDir = Vector.normalise(Vector.sub(whereIsPlayer, this.position)); //set direction to turn to fire
                    //rotate towards fireAngle
                    const angle = this.angle + Math.PI / 2;
                    const c = Math.cos(angle) * this.fireDir.x + Math.sin(angle) * this.fireDir.y;
                    const threshold = 0.04;
                    if (c > threshold) {
                        this.torque += 0.0000015 * this.inertia;
                    } else if (c < -threshold) {
                        this.torque -= 0.0000015 * this.inertia;
                    } else if (this.fireCycle > 45) { //fire
                        unit = Vector.mult(Vector.normalise(Vector.sub(this.vertices[1], this.position)), this.distanceToPlayer() - 100)
                        this.fireTarget = Vector.add(this.vertices[1], unit)
                        if (Vector.magnitude(Vector.sub(whereIsPlayer, this.fireTarget)) < 1000) { //if's possible for this to be facing 180 degrees away from the player, this makes sure that doesn't occur
                            Matter.Body.setAngularVelocity(this, 0)
                            this.fireLockCount = 0
                            this.isFiring = true
                            this.fireCycle = 0
                        }
                    }
                }
                //gently return to starting location
                // const sub = Vector.sub(this.homePosition, this.position)
                // const dist = Vector.magnitude(sub)
                // if (dist > 250) this.force = Vector.mult(Vector.normalise(sub), this.mass * 0.0002)
            } else {
                this.isFiring = false
            }
        };
    },
    quasarBoss(x, y, radius = 50, isNonCollide = false) {
        let me = mobs.spawn(x, y, 3, radius, "#a0f");
        me.tier = 4
        if (isNonCollide) me.collisionFilter.mask = cat.bullet | cat.player
        spawn.fixInPlace(me, 0.0001, 0.3, 120) //after a delay in case the level gets flipped left right

        me.isBoss = true;
        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        Matter.Body.rotate(me, Math.random() * Math.PI * 2);
        me.radius *= 1.5
        me.vertices[1].x = me.position.x + Math.cos(me.angle) * me.radius; //make one end of the triangle longer
        me.vertices[1].y = me.position.y + Math.sin(me.angle) * me.radius;
        me.fireCycle = 0
        me.fireTarget = { x: 0, y: 0 }
        me.pulseRadius = 290
        me.fireDelay = 110 * spawn.fasterBoss(0.5) //the blast goes off sooner after it locks on, aiming isn't changed
        me.isAwake = false
        me.isFiring = false
        me.onLevelFlip = function (axis, offset) {
            this.fireTarget[axis] = -this.fireTarget[axis] + offset
            for (const effect of simulation.ephemera) {
                if (effect.quasar === this) effect.position[axis] = -effect.position[axis] + offset
            }
        }
        Matter.Body.setDensity(me, 0.03); //extra dense //normal is 0.001 //makes effective life much larger

        me.damageReduction = 0.3
        me.nextHealthThreshold = Math.floor(Math.max(0, me.health - 1e-6) * 4) / 4

        spawn.shield(me, x, y, 1);
        spawn.spawnOrbitals(me, radius + 200 + 500 * Math.random(), 1)
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        // me.teleportLocations = []
        // requestAnimationFrame(() => {
        //     for (let i = 0; i < mob.length; i++) {
        //         me.teleportLocations.push(mob[i].position)
        //     }
        // });
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold && this.alive) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4
                mobs.statusInvincible(this, 90)
            }
        };
        me.onHit = function () { };
        me.do = function () {
            this.alwaysSeePlayer()
            this.healthBar4()
            this.checkStatus();
            if (player.speed > 5) this.isAwake = true //don't attack until player moves
            if (!this.isAwake) return
            this.fire()
        }
        me.fire = function () {
            let unit
            if (this.isStunned) {
                this.isFiring = false
            } else {
                if (this.isFiring) {
                    if (this.fireCycle > this.fireDelay) { //fire
                        this.isFiring = false
                        this.fireCycle = 0
                        this.torque += (0.00008 + 0.00007 * Math.random()) * this.inertia * (Math.round(Math.random()) * 2 - 1) //randomly spin around after firing
                        //is player in beam path
                        if (Matter.Query.rayAny([player], this.fireTarget, this.position)) {
                            unit = Vector.mult(Vector.normalise(Vector.sub(this.vertices[1], this.position)), this.distanceToPlayer() - 100)
                            this.fireTarget = Vector.add(this.vertices[1], unit)
                        }

                        const dmgScale = this.damageScale()
                        const startMap = map
                        simulation.ephemera.push({
                            count: 360,
                            quasar: me,
                            position: { x: this.fireTarget.x, y: this.fireTarget.y },
                            onLevel: level.onLevel,
                            radius: this.pulseRadius,
                            do() {
                                if (this.onLevel !== level.onLevel || map !== startMap) return simulation.removeEphemera(this);
                                if (!m.isTimeDilated) {
                                    this.count--
                                    if (this.count < 180) this.radius *= 0.983
                                    if (this.count < 0) return simulation.removeEphemera(this);

                                    //hitting player
                                    if (Vector.magnitude(Vector.sub(player.position, this.position)) < this.radius && m.immuneCycle < m.cycle) {
                                        m.immuneCycle = m.cycle + m.collisionImmuneCycles + 30; //player is immune to damage
                                        m.damageSource = me //for the death summary
                                        m.takeDamage(0.045 * dmgScale);
                                        m.damageSource = null
                                    }

                                    //vibrate
                                    const unit = Vector.rotate({ x: 1, y: 0 }, Math.random() * 6.28)
                                    this.position = Vector.add(this.position, Vector.mult(unit, 10))
                                }

                                //draw
                                ctx.beginPath();
                                ctx.arc(this.position.x, this.position.y, this.radius, 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
                                ctx.fillStyle = `rgba(120,0,255,${m.isTimeDilated ? 0.6 : 0.5 + 0.2 * Math.random()})`;
                                ctx.fill();
                            },
                        })

                        //damage player if in range
                        if (Vector.magnitude(Vector.sub(player.position, this.fireTarget)) < this.pulseRadius && m.immuneCycle < m.cycle) {
                            m.immuneCycle = m.cycle + m.collisionImmuneCycles; //player is immune to damage
                            m.takeDamage(0.045 * this.damageScale());
                        }
                        // simulation.drawList.push({
                        //     x: this.fireTarget.x,
                        //     y: this.fireTarget.y,
                        //     radius: this.pulseRadius,
                        //     color: "rgba(120,0,255,0.6)",
                        //     time: simulation.drawTime
                        // });
                        ctx.beginPath();
                        ctx.moveTo(this.vertices[1].x, this.vertices[1].y)
                        ctx.lineTo(this.fireTarget.x, this.fireTarget.y)
                        ctx.lineWidth = 20;
                        ctx.strokeStyle = "rgba(120,0,255,0.3)";
                        ctx.stroke();
                        ctx.lineWidth = 5;
                        ctx.strokeStyle = "rgba(120,0,255,1)";
                        ctx.stroke();
                    } else { //delay before firing
                        this.fireCycle++
                        //draw explosion outline
                        ctx.beginPath();
                        ctx.arc(this.fireTarget.x, this.fireTarget.y, this.fireCycle / this.fireDelay * this.pulseRadius, 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
                        ctx.fillStyle = "rgba(120,0,255,0.09)";
                        ctx.fill();
                        //draw path from mob to explosion
                        ctx.setLineDash([40 * Math.random(), 200 * Math.random()]);
                        ctx.lineWidth = 2;
                        ctx.strokeStyle = "rgba(120,0,255,0.4)";

                        ctx.beginPath();
                        ctx.arc(this.fireTarget.x, this.fireTarget.y, this.pulseRadius, 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
                        // ctx.strokeStyle = "rgba(255,0,100,1)";
                        // ctx.lineWidth = 1
                        ctx.stroke();

                        ctx.beginPath();
                        ctx.moveTo(this.vertices[1].x, this.vertices[1].y)
                        ctx.lineTo(this.fireTarget.x, this.fireTarget.y)
                        ctx.stroke();
                        ctx.setLineDash([]);
                    }
                } else { //aim at player
                    this.fireCycle++
                    //if cloaked, aim at player's history from 3 seconds ago
                    const history = m.history[((simulation.cycle - 180) % 600 + 600) % 600]
                    const whereIsPlayer = m.isCloak && history ? history.position : m.pos
                    this.fireDir = Vector.normalise(Vector.sub(whereIsPlayer, this.position)); //set direction to turn to fire
                    //rotate towards fireAngle
                    const angle = this.angle + Math.PI / 2;
                    const c = Math.cos(angle) * this.fireDir.x + Math.sin(angle) * this.fireDir.y;
                    const threshold = 0.04;
                    if (c > threshold) {
                        this.torque += 0.0000015 * this.inertia;
                    } else if (c < -threshold) {
                        this.torque -= 0.0000015 * this.inertia;
                    } else if (this.fireCycle > 45) { //fire
                        unit = Vector.mult(Vector.normalise(Vector.sub(this.vertices[1], this.position)), this.distanceToPlayer() - 100)
                        this.fireTarget = Vector.add(this.vertices[1], unit)
                        if (Vector.magnitude(Vector.sub(whereIsPlayer, this.fireTarget)) < 1000) { //if's possible for this to be facing 180 degrees away from the player, this makes sure that doesn't occur
                            Matter.Body.setAngularVelocity(this, 0)
                            this.fireLockCount = 0
                            this.isFiring = true
                            this.fireCycle = 0
                        }
                    }
                }
            }
        };
    },
    eclipseBoss(x, y, radius = 50, isNonCollide = false) { //the opposite of pulsarBoss, its blast hits the whole level except a circle around where the player was when it locked on
        let me = mobs.spawn(x, y, 3, radius, "#f60");
        me.tier = 4
        if (isNonCollide) me.collisionFilter.mask = cat.bullet | cat.player
        spawn.fixInPlace(me, 0.0001, 0.3, 120) //after a delay in case the level gets flipped left right

        me.isBoss = true;
        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        Matter.Body.rotate(me, Math.random() * Math.PI * 2);
        me.radius *= 1.5
        me.vertices[1].x = me.position.x + Math.cos(me.angle) * me.radius; //make one end of the triangle longer
        me.vertices[1].y = me.position.y + Math.sin(me.angle) * me.radius;
        me.isAwake = false
        me.isFiring = false
        me.fireCycle = 0
        me.fireDelay = 144 * spawn.fasterBoss(0.5) //3 seconds from locking on to the blast, 1.8 with faster mobs, aiming isn't changed
        me.cooldown = 240 //cycles after a blast before it can start to lock on again
        me.flashCount = 0
        me.safeSpot = { x: 0, y: 0 }
        me.safeRadius = 580
        me.onLevelFlip = function (axis, offset) { //a shield or immunity can prevent the flip's stun from canceling the blast
            this.safeSpot[axis] = -this.safeSpot[axis] + offset
        }
        Matter.Body.setDensity(me, 0.03); //extra dense //normal is 0.001 //makes effective life much larger

        me.damageReduction = 0.3
        me.nextHealthThreshold = 0.75

        spawn.shield(me, x, y, 1);
        spawn.spawnOrbitals(me, radius + 200 + 500 * Math.random(), 1)
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold && this.alive) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4
                mobs.statusInvincible(this, 90)
            }
        };
        me.onHit = function () { };
        me.drawBlast = function (alpha) { //the whole level but the circle
            const size = 30000 //past the edges of any level
            ctx.beginPath();
            ctx.rect(this.safeSpot.x - size, this.safeSpot.y - size, 2 * size, 2 * size);
            ctx.arc(this.safeSpot.x, this.safeSpot.y, this.safeRadius, 0, 2 * Math.PI, true); //the other way around, to leave a hole
            ctx.fillStyle = `rgba(255,90,0,${alpha})`;
            ctx.fill();
        }
        me.drawCountdown = function () {
            const { x, y } = this.safeSpot
            this.drawBlast(0.15)
            ctx.beginPath();
            ctx.arc(x, y, this.safeRadius, 0, 2 * Math.PI);
            ctx.fillStyle = "rgba(255,255,255,0.3)";
            ctx.fill();
            //shrinks onto the safe circle, the blast goes off when they match
            ctx.strokeStyle = "rgba(255,90,0,0.8)";
            ctx.setLineDash([40 * Math.random(), 200 * Math.random()]);
            ctx.beginPath();
            ctx.arc(x, y, this.safeRadius * (3 - 2 * this.fireCycle / this.fireDelay), 0, 2 * Math.PI);
            ctx.lineWidth = 8;
            ctx.stroke();
            //dotted lines from the tip that just touch the sides of the safe circle
            const tip = this.vertices[1]
            const distance = Vector.magnitude(Vector.sub(tip, this.safeSpot))
            if (distance > this.safeRadius) { //a tip inside the circle has no tangents
                const toTip = Math.atan2(tip.y - y, tip.x - x)
                const spread = Math.acos(this.safeRadius / distance)
                ctx.beginPath();
                for (const angle of [toTip + spread, toTip - spread]) {
                    ctx.moveTo(tip.x, tip.y)
                    ctx.lineTo(x + this.safeRadius * Math.cos(angle), y + this.safeRadius * Math.sin(angle))
                }
                ctx.lineWidth = 3;
                ctx.stroke();
            }
            ctx.setLineDash([]);
        }
        me.aim = function () {
            this.fireCycle++
            if (m.isCloak) return
            //rotate towards the player
            const direction = Vector.normalise(Vector.sub(player.position, this.position))
            const facing = { x: Math.cos(this.angle), y: Math.sin(this.angle) }
            const turn = Vector.cross(facing, direction)
            if (Math.abs(turn) > 0.04 || Vector.dot(facing, direction) < 0) {
                this.torque += (turn < 0 ? -1 : 1) * 0.0000015 * this.inertia;
            } else if (this.fireCycle > 45) { //lock on
                Matter.Body.setAngularVelocity(this, 0)
                this.isFiring = true
                this.fireCycle = 0
                this.safeSpot = { x: player.position.x, y: player.position.y }
                this.safeRadius = 580 * (0.6 + 0.4 * this.health) //smaller as it loses health
            }
        }
        me.fireBlast = function () {
            this.isFiring = false
            this.fireCycle = -this.cooldown
            this.flashCount = 15
            if (Vector.magnitude(Vector.sub(player.position, this.safeSpot)) > this.safeRadius && m.immuneCycle < m.cycle) {
                m.immuneCycle = m.cycle + m.collisionImmuneCycles; //player is immune to damage
                m.takeDamage(0.0675 * this.damageScale());
            }
        }
        me.do = function () {
            this.alwaysSeePlayer()
            this.healthBar4()
            this.checkStatus();
            if (player.speed > 5) this.isAwake = true //don't attack until player moves
            if (this.isStunned || !this.isAwake) {
                this.fireCycle = this.isFiring ? -this.cooldown : Math.min(this.fireCycle, 0) //a stun doesn't skip the cooldown
                this.isFiring = false
                this.flashCount = 0
            } else if (this.flashCount > 0) { //the blast fades
                this.drawBlast(0.03 * this.flashCount)
                this.flashCount--
            } else if (this.isFiring) {
                this.fireCycle++
                if (this.fireCycle > this.fireDelay) {
                    this.fireBlast()
                } else {
                    this.drawCountdown()
                }
            } else {
                this.aim()
            }
        };
    },
    pulsar(x, y, radius = 40) {
        let me = mobs.spawn(x, y, 3, radius, "#f08");
        me.tier = 2
        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        Matter.Body.rotate(me, Math.random() * Math.PI * 2);
        me.radius *= 2
        me.vertices[1].x = me.position.x + Math.cos(me.angle) * me.radius; //make one end of the triangle longer
        me.vertices[1].y = me.position.y + Math.sin(me.angle) * me.radius;
        Matter.Body.setDensity(me, 0.002); //extra dense //normal is 0.001 //makes effective life much larger
        me.fireCycle = Infinity
        me.fireTarget = { x: 0, y: 0 }
        me.pulseRadius = Math.min(400, 170 + simulation.difficulty * 3)
        me.fireDelay = Math.max(75, 140 - simulation.difficulty * 0.5) * (simulation.difficultyOptions.isFasterMobs ? 0.5 : 1) //faster mobs: the blast goes off in half the time after it locks on, aiming isn't changed
        me.isFiring = false
        spawn.shield(me, x, y);
        me.onHit = function () { };
        me.canSeeTarget = function () {
            const angle = this.angle + Math.PI / 2;
            const dot = Vector.dot({
                x: Math.cos(angle),
                y: Math.sin(angle)
            }, Vector.normalise(Vector.sub(this.fireTarget, this.position)));
            //distance between the target and the player's location
            if (
                // m.isCloak ||
                dot > 0.03 || // not looking at target
                Matter.Query.rayAny(map, this.fireTarget, this.position) || Matter.Query.rayAny(body, this.fireTarget, this.position) || //something blocking line of sight
                Vector.magnitude(Vector.sub(m.pos, this.fireTarget)) > 1000 // distance from player to target is very far,  (this is because dot product can't tell if facing 180 degrees away)
            ) {
                this.isFiring = false
                return false
            } else {
                return true
            }
        }
        me.do = function () {
            let unit
            if (this.seePlayer.recall) this.healthBar2()
            if (this.speed > 6) Matter.Body.setVelocity(this, { x: this.velocity.x * 0.8, y: this.velocity.y * 0.8 }); //cap max speed to avoid getting launched by deflection, explosion
            Matter.Body.setVelocity(this, { x: this.velocity.x * 0.97, y: this.velocity.y * 0.97 }); //cap max speed to avoid getting launched by deflection, explosion

            this.seePlayerByLookingAt();
            this.checkStatus();
            if (this.seePlayer.recall) {
                if (this.isFiring) {
                    if (this.fireCycle > this.fireDelay) { //fire
                        if (!this.canSeeTarget()) return
                        this.isFiring = false
                        this.fireCycle = 0
                        this.torque += (0.00002 + 0.0002 * Math.random()) * this.inertia * (Math.round(Math.random()) * 2 - 1) //randomly spin around after firing
                        //is player in beam path
                        if (Matter.Query.rayAny([player], this.fireTarget, this.position)) {
                            unit = Vector.mult(Vector.normalise(Vector.sub(this.vertices[1], this.position)), this.distanceToPlayer() - 100)
                            this.fireTarget = Vector.add(this.vertices[1], unit)
                        }
                        //damage player if in range
                        if (Vector.magnitude(Vector.sub(player.position, this.fireTarget)) < this.pulseRadius && m.immuneCycle < m.cycle) {
                            m.immuneCycle = m.cycle + m.collisionImmuneCycles; //player is immune to damage
                            m.takeDamage(0.03 * this.damageScale());
                        }
                        simulation.drawList.push({
                            x: this.fireTarget.x,
                            y: this.fireTarget.y,
                            radius: this.pulseRadius,
                            color: "rgba(255,0,100,0.6)",
                            time: simulation.drawTime
                        });
                        ctx.beginPath();
                        ctx.moveTo(this.vertices[1].x, this.vertices[1].y)
                        ctx.lineTo(this.fireTarget.x, this.fireTarget.y)
                        ctx.lineWidth = 20;
                        ctx.strokeStyle = "rgba(255,0,100,0.3)";
                        ctx.stroke();
                        ctx.lineWidth = 5;
                        ctx.strokeStyle = "rgba(255,0,100,1)";
                        ctx.stroke();
                    } else { //delay before firing
                        this.fireCycle++
                        // if (!(simulation.cycle % 5)) {
                        // if (!this.canSeeTarget()) return //if can't see stop firing
                        // }
                        //draw explosion outline
                        ctx.beginPath();
                        ctx.arc(this.fireTarget.x, this.fireTarget.y, this.fireCycle / this.fireDelay * this.pulseRadius, 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
                        ctx.fillStyle = "rgba(255,0,100,0.09)";
                        ctx.fill();
                        //draw path from mob to explosion
                        ctx.setLineDash([40 * Math.random(), 200 * Math.random()]);
                        ctx.lineWidth = 2;
                        ctx.strokeStyle = "rgba(255,0,100,0.4)";

                        ctx.beginPath();
                        ctx.arc(this.fireTarget.x, this.fireTarget.y, this.pulseRadius, 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
                        // ctx.strokeStyle = "rgba(255,0,100,1)";
                        // ctx.lineWidth = 1
                        ctx.stroke();

                        ctx.beginPath();
                        ctx.moveTo(this.vertices[1].x, this.vertices[1].y)
                        ctx.lineTo(this.fireTarget.x, this.fireTarget.y)
                        ctx.stroke();
                        ctx.setLineDash([]);
                    }
                } else { //aim at player
                    this.fireCycle++
                    // this.fireDir = ; //set direction to turn to fire
                    const angle = this.angle + Math.PI / 2;
                    const dot = Vector.dot({
                        x: Math.cos(angle),
                        y: Math.sin(angle)
                    }, Vector.normalise(Vector.sub(this.seePlayer.position, this.position)))
                    const threshold = 0.04;
                    if (dot > threshold) { //rotate towards fireAngle
                        this.torque += 0.0000015 * this.inertia;
                    } else if (dot < -threshold) {
                        this.torque -= 0.0000015 * this.inertia;
                    } else if (this.fireCycle > 60) { // aim
                        unit = Vector.mult(Vector.normalise(Vector.sub(this.vertices[1], this.position)), this.distanceToPlayer() - 100)
                        this.fireTarget = Vector.add(this.vertices[1], unit)
                        if (!this.canSeeTarget()) return
                        Matter.Body.setAngularVelocity(this, 0)
                        this.fireLockCount = 0
                        this.isFiring = true
                        this.fireCycle = 0
                    }
                }
                //gently return to starting location
                // const sub = Vector.sub(this.homePosition, this.position)
                // const dist = Vector.magnitude(sub)
                // if (dist > 350) this.force = Vector.mult(Vector.normalise(sub), this.mass * 0.0002)
            } else {
                this.isFiring = false
            }
        };
    },
    pulsar5(x, y, radius = 40) { //pulsar with a bigger blast that aims and fires faster
        let me = mobs.spawn(x, y, 3, radius, spawn.tier5Color);
        me.tier = 5
        spawn.tier5Mob(me, 4) //4x damage on top of the T5 bonus
        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        Matter.Body.rotate(me, Math.random() * Math.PI * 2);
        me.radius *= 2
        me.vertices[1].x = me.position.x + Math.cos(me.angle) * me.radius; //make one end of the triangle longer
        me.vertices[1].y = me.position.y + Math.sin(me.angle) * me.radius;
        Matter.Body.setDensity(me, 0.004); //extra dense //normal is 0.001 //makes effective life much larger
        me.fireCycle = Infinity
        me.fireTarget = { x: 0, y: 0 }
        me.pulseRadius = Math.min(750, 375 + simulation.difficulty * 4.5)
        me.fireDelay = Math.max(33, 73 - simulation.difficulty * 0.33) * (simulation.difficultyOptions.isFasterMobs ? 0.5 : 1) //faster mobs: the blast goes off in half the time after it locks on, aiming isn't changed
        me.isFiring = false
        spawn.shield(me, x, y);
        me.onHit = function () { };
        me.canSeeTarget = function () {
            const angle = this.angle + Math.PI / 2;
            const dot = Vector.dot({
                x: Math.cos(angle),
                y: Math.sin(angle)
            }, Vector.normalise(Vector.sub(this.fireTarget, this.position)));
            //distance between the target and the player's location
            if (
                // m.isCloak ||
                dot > 0.03 || // not looking at target
                Matter.Query.rayAny(map, this.fireTarget, this.position) || Matter.Query.rayAny(body, this.fireTarget, this.position) || //something blocking line of sight
                Vector.magnitude(Vector.sub(m.pos, this.fireTarget)) > 1000 // distance from player to target is very far,  (this is because dot product can't tell if facing 180 degrees away)
            ) {
                this.isFiring = false
                return false
            } else {
                return true
            }
        }
        me.do = function () {
            let unit
            if (this.seePlayer.recall) this.healthBar5()
            if (this.speed > 6) Matter.Body.setVelocity(this, { x: this.velocity.x * 0.8, y: this.velocity.y * 0.8 }); //cap max speed to avoid getting launched by deflection, explosion
            Matter.Body.setVelocity(this, { x: this.velocity.x * 0.97, y: this.velocity.y * 0.97 }); //cap max speed to avoid getting launched by deflection, explosion

            this.seePlayerByLookingAt();
            this.checkStatus();
            if (this.seePlayer.recall) {
                if (this.isFiring) {
                    if (this.fireCycle > this.fireDelay) { //fire
                        if (!this.canSeeTarget()) return
                        this.isFiring = false
                        this.fireCycle = 0
                        this.torque += (0.00002 + 0.0002 * Math.random()) * this.inertia * (Math.round(Math.random()) * 2 - 1) //randomly spin around after firing
                        //is player in beam path
                        if (Matter.Query.rayAny([player], this.fireTarget, this.position)) {
                            unit = Vector.mult(Vector.normalise(Vector.sub(this.vertices[1], this.position)), this.distanceToPlayer() - 100)
                            this.fireTarget = Vector.add(this.vertices[1], unit)
                        }
                        //damage player if in range
                        if (Vector.magnitude(Vector.sub(player.position, this.fireTarget)) < this.pulseRadius && m.immuneCycle < m.cycle) {
                            m.immuneCycle = m.cycle + m.collisionImmuneCycles; //player is immune to damage
                            m.takeDamage(0.03 * this.damageScale());
                        }
                        simulation.drawList.push({
                            x: this.fireTarget.x,
                            y: this.fireTarget.y,
                            radius: this.pulseRadius,
                            color: "rgba(255,0,100,0.6)",
                            time: simulation.drawTime
                        });
                        ctx.beginPath();
                        ctx.moveTo(this.vertices[1].x, this.vertices[1].y)
                        ctx.lineTo(this.fireTarget.x, this.fireTarget.y)
                        ctx.lineWidth = 20;
                        ctx.strokeStyle = "rgba(255,0,100,0.3)";
                        ctx.stroke();
                        ctx.lineWidth = 5;
                        ctx.strokeStyle = "rgba(255,0,100,1)";
                        ctx.stroke();
                    } else { //delay before firing
                        this.fireCycle++
                        // if (!(simulation.cycle % 5)) {
                        // if (!this.canSeeTarget()) return //if can't see stop firing
                        // }
                        //draw explosion outline
                        ctx.beginPath();
                        ctx.arc(this.fireTarget.x, this.fireTarget.y, this.fireCycle / this.fireDelay * this.pulseRadius, 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
                        ctx.fillStyle = "rgba(255,0,100,0.09)";
                        ctx.fill();
                        //draw path from mob to explosion
                        ctx.setLineDash([40 * Math.random(), 200 * Math.random()]);
                        ctx.lineWidth = 2;
                        ctx.strokeStyle = "rgba(255,0,100,0.4)";

                        ctx.beginPath();
                        ctx.arc(this.fireTarget.x, this.fireTarget.y, this.pulseRadius, 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
                        // ctx.strokeStyle = "rgba(255,0,100,1)";
                        // ctx.lineWidth = 1
                        ctx.stroke();

                        ctx.beginPath();
                        ctx.moveTo(this.vertices[1].x, this.vertices[1].y)
                        ctx.lineTo(this.fireTarget.x, this.fireTarget.y)
                        ctx.stroke();
                        ctx.setLineDash([]);
                    }
                } else { //aim at player
                    this.fireCycle++
                    // this.fireDir = ; //set direction to turn to fire
                    const angle = this.angle + Math.PI / 2;
                    const dot = Vector.dot({
                        x: Math.cos(angle),
                        y: Math.sin(angle)
                    }, Vector.normalise(Vector.sub(this.seePlayer.position, this.position)))
                    const threshold = 0.04;
                    if (dot > threshold) { //rotate towards fireAngle
                        this.torque += 0.00000375 * this.inertia;
                    } else if (dot < -threshold) {
                        this.torque -= 0.00000375 * this.inertia;
                    } else if (this.fireCycle > 27) { // aim
                        unit = Vector.mult(Vector.normalise(Vector.sub(this.vertices[1], this.position)), this.distanceToPlayer() - 100)
                        this.fireTarget = Vector.add(this.vertices[1], unit)
                        if (!this.canSeeTarget()) return
                        Matter.Body.setAngularVelocity(this, 0)
                        this.fireLockCount = 0
                        this.isFiring = true
                        this.fireCycle = 0
                    }
                }
                //gently return to starting location
                // const sub = Vector.sub(this.homePosition, this.position)
                // const dist = Vector.magnitude(sub)
                // if (dist > 350) this.force = Vector.mult(Vector.normalise(sub), this.mass * 0.0002)
            } else {
                this.isFiring = false
            }
        };
    },
    laserLayer(x, y, radius = 18 + Math.floor(6 * Math.random())) {
        let me = mobs.spawn(x, y, 4, radius, "#f09");
        me.tier = 3
        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        for (let i = 0; i < 4; i += 2) {
            let spike = Vector.mult(Vector.normalise(Vector.sub(me.vertices[i], me.position)), radius * 2)
            me.vertices[i].x = me.position.x + spike.x
            me.vertices[i].y = me.position.y + spike.y
        }
        Matter.Body.rotate(me, Math.random() * Math.PI * 2);
        Matter.Body.setDensity(me, 0.0014); //normal is 0.001
        me.accelMag = 0.0005 * spawn.fasterMobs(1.3);
        spawn.shield(me, x, y);

        me.laserArray = [] //keeps track of static laser beams
        me.laserLimit = simulation.difficultyMode < 3 ? 1 : 2
        me.fireDelay = 75
        me.cycle = 0
        me.laserDelay = 150 + Math.floor(Math.random() * 120)
        me.cycleSpeed = spawn.fasterMobs(1.5) //how fast it places lasers and fades them in
        me.addLaser = function () {
            if (this.cycle > this.laserDelay) {
                this.cycle = 0
                const seeRange = 6000;
                const angle = this.angle + Math.PI / 4
                const v1 = { x: this.position.x + seeRange * Math.cos(angle), y: this.position.y + seeRange * Math.sin(angle) };
                const v2 = { x: this.position.x + seeRange * Math.cos(angle + Math.PI), y: this.position.y + seeRange * Math.sin(angle + Math.PI) };
                //find where v1,v2 hit walls and make them stop there
                let best1 = vertexCollision(this.position, v1, [map]);
                let best2 = vertexCollision(this.position, v2, [map]);
                if (best2.who === null) {
                    best2.x = v2.x
                    best2.y = v2.y
                }
                if (best1.who === null) { //if the path never hits the map , just stop at seeRange
                    best1.x = v1.x
                    best1.y = v1.y
                }
                if (best1.y > best2.y) { //make laser beams always fire from top to bottom so they are predicable, and not stopped by blocks on the ground
                    const save1X = best1.x
                    const save1Y = best1.y
                    best1.x = best2.x
                    best1.y = best2.y
                    best2.x = save1X
                    best2.y = save1Y
                }

                this.laserArray.push({ a: { x: best1.x, y: best1.y }, b: { x: best2.x, y: best2.y }, fade: 0 })
                //friction to animate the mob dropping something
                Matter.Body.setVelocity(this, Vector.mult(this.velocity, 0.05));
                Matter.Body.setAngularVelocity(this, this.angularVelocity * 0.05)
                // simulation.drawList.push({ x: best1.x, y: best1.y, radius: 10, color: "rgba(255,0,100,0.3)", time: simulation.drawTime * 2 });
                // simulation.drawList.push({ x: best2.x, y: best2.y, radius: 10, color: "rgba(255,0,100,0.3)", time: simulation.drawTime * 2 });

                if (this.laserArray.length > this.laserLimit) this.laserArray.shift() //cap total laserArray
                if (!this.seePlayer.recall && (Vector.magnitude(Vector.sub(this.position, this.driftGoal)) < 200 || 0.3 > Math.random())) {
                    //used in drift when can't find player
                    const radius = Math.random() * 1000;
                    const angle = Math.random() * 2 * Math.PI;
                    this.driftGoal = Vector.add(this.driftCenter, { x: radius * Math.cos(angle), y: radius * Math.sin(angle) })
                }
            }
        }
        me.fireLaser = function () {
            const rayWalls = tech.isRay && m.fieldMode === 2 ? m.fieldUpgrades[2].rayWalls() : [] //tech: ray, the line left behind blocks lasers
            for (let i = 0; i < this.laserArray.length; i++) { //fire all lasers in the array
                let best = vertexCollision(this.laserArray[i].a, this.laserArray[i].b, m.isCloak ? [body, rayWalls] : [body, rayWalls, [playerBody, playerHead]]); //not checking map to fix not hitting player bug, this might make some lasers look strange when the map changes
                if (this.laserArray[i].fade > 0.99) {
                    if (best.who && (best.who === playerBody || best.who === playerHead) && m.immuneCycle < m.cycle) { // hitting player
                        m.immuneCycle = m.cycle + m.collisionImmuneCycles; //player is immune to damage after getting hit
                        const dmg = 0.03 * this.damageScale();
                        m.takeDamage(dmg);
                        // this.blind(60)
                        simulation.drawList.push({
                            x: best.x,
                            y: best.y,
                            radius: dmg * 1500,
                            color: "rgba(255,0,255,0.5)",
                            time: 20
                        });
                        this.laserArray.splice(i, 1) //remove this laser node
                        i--
                        if (this.distanceToPlayer() < 1000) {                         //mob jumps away from player
                            const forceMag = 0.03 * this.mass;
                            const angle = Math.atan2(this.seePlayer.position.y - this.position.y, this.seePlayer.position.x - this.position.x);
                            this.force.x -= 2 * forceMag * Math.cos(angle);
                            this.force.y -= 2 * forceMag * Math.sin(angle); // - 0.0007 * this.mass; //antigravity
                        }
                    } else if (best.who && (best.who.classType === "body" || best.who.isRay)) { //hitting block or tech: ray's line
                        ctx.beginPath();
                        ctx.moveTo(best.x, best.y);
                        ctx.lineTo(this.laserArray[i].a.x, this.laserArray[i].a.y);
                        ctx.strokeStyle = `rgb(255,0,255)`;
                        ctx.lineWidth = 2;
                        ctx.setLineDash([50 + 120 * Math.random(), 50 * Math.random()]);
                        ctx.stroke();
                        ctx.setLineDash([]);
                    } else { //hitting nothing
                        ctx.beginPath();
                        ctx.moveTo(this.laserArray[i].b.x, this.laserArray[i].b.y);
                        ctx.lineTo(this.laserArray[i].a.x, this.laserArray[i].a.y);
                        ctx.strokeStyle = `rgb(255,0,255)`;
                        ctx.lineWidth = 2;
                        ctx.setLineDash([50 + 120 * Math.random(), 50 * Math.random()]);
                        ctx.stroke();
                        ctx.setLineDash([]);
                    }
                } else {//fade in warning
                    this.laserArray[i].fade += 0.01 * this.cycleSpeed
                    ctx.beginPath();
                    ctx.moveTo(this.laserArray[i].a.x, this.laserArray[i].a.y);
                    ctx.lineTo(this.laserArray[i].b.x, this.laserArray[i].b.y);
                    ctx.lineWidth = 2 + 40 - 40 * this.laserArray[i].fade;
                    ctx.strokeStyle = `rgba(255,0,255,${0.02 + 0.1 * this.laserArray[i].fade})`;
                    ctx.stroke();
                }
            }
        }
        me.driftCenter = { ...me.position }; //copy position with out reference so it doesn't change as mob moves
        const r = Math.random() * 100;
        const a = Math.random() * 2 * Math.PI;
        me.driftGoal = Vector.add(me.driftCenter, { x: r * Math.cos(a), y: r * Math.sin(a) }) //updated in addLaser()
        me.drift = function () {
            //accelerate towards the player
            if (this.seePlayer.recall) {
                const force = Vector.mult(Vector.normalise(Vector.sub(this.seePlayer.position, this.position)), this.accelMag * this.mass)
                this.force.x += force.x;
                this.force.y += force.y;
            } else { //drift
                const force = Vector.mult(Vector.normalise(Vector.sub(this.driftGoal, this.position)), 0.00002 * this.mass)
                // const force = Vector.mult(this.driftGoal, 0.0001 * this.mass)
                this.force.x += force.x;
                this.force.y += force.y;
            }
        }
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar3()
            this.cycle += this.cycleSpeed
            this.seePlayerByLookingAt();
            this.torque = this.lookTorque * this.inertia * 0.6; //after the cone so it keeps its own slow spin while asleep
            this.checkStatus();
            this.drift();
            //add new laser to lasers array
            this.addLaser()
            this.fireLaser()
            // if (this.seePlayer.recall) {
            //     //set direction to turn to fire
            //     if (!(simulation.cycle % this.seePlayerFreq)) this.fireDir = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));
            // }
        };
    },
    laserLayerBoss(x, y, radius = 65) {
        const partsSpec = [ //stretched diamond split into 4 quadrants: only 1 is vulnerable at a time, switching to a random other quadrant every 1/12th health
            { verts: [{ x: 0, y: 0 }, { x: 2 * radius, y: 0 }, { x: 0, y: -radius }], isVulnerable: true },
            { verts: [{ x: 0, y: 0 }, { x: 0, y: radius }, { x: 2 * radius, y: 0 }], isVulnerable: false },
            { verts: [{ x: 0, y: 0 }, { x: -2 * radius, y: 0 }, { x: 0, y: radius }], isVulnerable: false },
            { verts: [{ x: 0, y: 0 }, { x: 0, y: -radius }, { x: -2 * radius, y: 0 }], isVulnerable: false },
        ]
        const me = spawn.rigidShell(x, y, partsSpec, {
            tier: 3,
            fill: "#f09",
            stroke: "#000",
            density: 0.03, //extra dense, matches original total mass across the 4 quadrants
            frictionAir: 0.01,
            angle: Math.random() * Math.PI * 2,
        })
        me.memory = 240
        me.accelMag = 0.0001 * simulation.accelScale * spawn.fasterBoss(1.3);
        me.cycleSpeed = spawn.fasterBoss(1.5) //how fast it places lasers and fades them in
        me.isBoss = true;
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.shellCenter.x, this.shellCenter.y)
            this.killShell()
        };
        me.damageReduction = 0.18 //each quadrant is 1/4 the full diamond's area (0.5x sqrt(mass)), so 0.5x of the original 0.36 keeps the same effective health
        me.nextHealthThreshold = 11 / 12
        me.onDamage = function () {
            if (this.health <= this.nextHealthThreshold && this.alive && this.nextHealthThreshold > 0) {
                this.health = this.nextHealthThreshold //cap each hit at the next 1/12th threshold (even Infinity damage), so it takes at least 12 hits
                this.nextHealthThreshold = Math.max(0, Math.round(this.nextHealthThreshold * 12 - 1) / 12)
                const others = this.shellParts.filter(p => !p.isShellVulnerable)
                const next = others[Math.floor(Math.random() * others.length)]
                for (const part of this.shellParts) this.setPartVulnerable(part, part === next)
            }
        };
        me.laserArray = [] //keeps track of static laser beams
        me.laserLimit = 2 + (simulation.difficultyMode > 2) + (simulation.difficultyMode > 4)
        me.fireDelay = Math.max(75, 140 - simulation.difficulty * 0.5)
        me.cycle = 0
        me.laserDelay = 210
        me.addLaser = function () {
            if (this.cycle > this.laserDelay) {
                this.cycle = 0
                const seeRange = 6000;
                let add = (where, angle) => {
                    const v1 = { x: where.x + seeRange * Math.cos(angle), y: where.y + seeRange * Math.sin(angle) };
                    const v2 = { x: where.x + seeRange * Math.cos(angle + Math.PI), y: where.y + seeRange * Math.sin(angle + Math.PI) };
                    //find where v1,v2 hit walls and make them stop there
                    let best1 = vertexCollision(where, v1, [map]);
                    let best2 = vertexCollision(where, v2, [map]);
                    if (best2.who === null) {
                        best2.x = v2.x
                        best2.y = v2.y
                    }
                    if (best1.who === null) { //if the path never hits the map , just stop at seeRange
                        best1.x = v1.x
                        best1.y = v1.y
                    }
                    if (best1.y > best2.y) { //make laser beams always fire from top to bottom so they are predicable, and not stopped by blocks on the ground
                        const save1X = best1.x
                        const save1Y = best1.y
                        best1.x = best2.x
                        best1.y = best2.y
                        best2.x = save1X
                        best2.y = save1Y
                    }
                    this.laserArray.push({ a: { x: best1.x, y: best1.y }, b: { x: best2.x, y: best2.y }, fade: 0 })
                }
                add(m.pos, this.facing + Math.PI / 2)
                add(this.shellCenter, this.facing)
                //friction to animate the mob dropping something
                this.shellVel.x *= 0.05
                this.shellVel.y *= 0.05
                this.spin *= 0.05
                if (!this.seePlayer.recall && (Vector.magnitude(Vector.sub(this.shellCenter, this.driftGoal)) < 200 || 0.3 > Math.random())) {
                    //used in drift when can't find player
                    const r = Math.random() * 1000;
                    const angle = Math.random() * 2 * Math.PI;
                    this.driftGoal = Vector.add(this.driftCenter, { x: r * Math.cos(angle), y: r * Math.sin(angle) })
                }
            }
        }
        me.fireLaser = function () {
            const rayWalls = tech.isRay && m.fieldMode === 2 ? m.fieldUpgrades[2].rayWalls() : [] //tech: ray, the line left behind blocks lasers
            for (let i = 0; i < this.laserArray.length; i++) { //fire all laserArray in the array
                let best = vertexCollision(this.laserArray[i].a, this.laserArray[i].b, m.isCloak ? [body, rayWalls] : [body, rayWalls, [playerBody, playerHead]]); //not checking map to fix not hitting player bug, this might make some lasers look strange when the map changes
                if (this.laserArray[i].fade > 0.99) {
                    if (best.who && (best.who === playerBody || best.who === playerHead) && m.immuneCycle < m.cycle) { // hitting player
                        m.immuneCycle = m.cycle + m.collisionImmuneCycles; //player is immune to damage after getting hit
                        const dmg = 0.03 * this.damageScale();
                        m.takeDamage(dmg);
                        simulation.drawList.push({
                            x: best.x,
                            y: best.y,
                            radius: dmg * 1500,
                            color: "rgba(255,0,255,0.5)",
                            time: 20
                        });
                        this.laserArray.splice(i, 1) //remove this laser node
                        i--
                        if (Vector.magnitude(Vector.sub(this.shellCenter, m.pos)) < 1000) { //mob jumps away from player
                            const push = 0.06 * simulation.delta * simulation.delta
                            const angle = Math.atan2(this.seePlayer.position.y - this.shellCenter.y, this.seePlayer.position.x - this.shellCenter.x);
                            this.shellVel.x -= push * Math.cos(angle);
                            this.shellVel.y -= push * Math.sin(angle);
                        }
                    } else if (best.who && (best.who.classType === "body" || best.who.isRay)) { //hitting block or tech: ray's line
                        ctx.beginPath();
                        ctx.moveTo(best.x, best.y);
                        ctx.lineTo(this.laserArray[i].a.x, this.laserArray[i].a.y);
                        ctx.strokeStyle = `rgb(255,0,255)`;
                        ctx.lineWidth = 2;
                        ctx.setLineDash([50 + 120 * Math.random(), 50 * Math.random()]);
                        ctx.stroke();
                        ctx.setLineDash([]);
                    } else { //hitting nothing
                        ctx.beginPath();
                        ctx.moveTo(this.laserArray[i].b.x, this.laserArray[i].b.y);
                        ctx.lineTo(this.laserArray[i].a.x, this.laserArray[i].a.y);
                        ctx.strokeStyle = `rgb(255,0,255)`;
                        ctx.lineWidth = 2;
                        ctx.setLineDash([50 + 120 * Math.random(), 50 * Math.random()]);
                        ctx.stroke();
                        ctx.setLineDash([]);
                    }
                } else {//fade in warning
                    this.laserArray[i].fade += 0.007 * this.cycleSpeed
                    ctx.beginPath();
                    ctx.moveTo(this.laserArray[i].a.x, this.laserArray[i].a.y);
                    ctx.lineTo(this.laserArray[i].b.x, this.laserArray[i].b.y);
                    ctx.lineWidth = 2 + 40 - 40 * this.laserArray[i].fade;
                    ctx.strokeStyle = `rgba(255,0,255,${0.02 + 0.1 * this.laserArray[i].fade})`;
                    ctx.stroke();
                    if (this.laserArray[i].fade > 0.99) {
                        this.laserArray[i].fade = 1;
                        if (this.laserArray.length > this.laserLimit) this.laserArray.shift() //cap total lasers
                        break
                    }
                }
            }
        }
        me.driftCenter = { x, y };
        const r = Math.random() * 100;
        const a = Math.random() * 2 * Math.PI;
        me.driftGoal = Vector.add(me.driftCenter, { x: r * Math.cos(a), y: r * Math.sin(a) }) //updated in addLaser()
        me.drift = function () {
            const delta2 = simulation.delta * simulation.delta
            if (this.seePlayer.recall) { //accelerate towards the player
                const dir = Vector.normalise(Vector.sub(this.seePlayer.position, this.shellCenter))
                const push = this.accelMag * delta2 * (this.isSlowed ? 0.5 : 1)
                this.shellVel.x += dir.x * push
                this.shellVel.y += dir.y * push
            } else { //drift
                const dir = Vector.normalise(Vector.sub(this.driftGoal, this.shellCenter))
                const push = 0.00001 * delta2
                this.shellVel.x += dir.x * push
                this.shellVel.y += dir.y * push
            }
            this.spin += this.lookTorque * 0.9 * delta2
        }
        me.do = function () {
            this.stepShell()
            if (this.seePlayer.recall) this.healthBar3.call({ position: this.shellCenter, radius: radius * 1.1, health: this.health })
            this.cycle += this.cycleSpeed
            this.seePlayerCheck();
            if (!this.isStunned) {
                this.drift();
                this.addLaser()
            }
            if (this.isSlowed) {
                this.shellVel.x *= 0.94
                this.shellVel.y *= 0.94
                this.spin *= 0.9
            }
            this.fireLaser()
            this.placeParts()
        };
    },
    laser(x, y, radius = 30) {
        const color = "#f00"
        let me = mobs.spawn(x, y, 3, radius, color);
        me.tier = 1
        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        Matter.Body.rotate(me, Math.random() * Math.PI * 2);
        me.accelMag = 0.0001 * simulation.accelScale * spawn.fasterMobs(1.3);
        me.laserInterval = 100
        me.cycleSpeed = spawn.fasterMobs(1.5) //how fast it goes through its charge and beam cycle
        Matter.Body.setDensity(me, 0.0015); //extra dense //normal is 0.001 //makes effective life much larger
        spawn.shield(me, x, y);
        me.onHit = function () {
            //run this function on hitting player
            // this.explode();
        };
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar1()
            this.torque = this.lookTorque * this.inertia * 0.5;
            this.seePlayerByLookingAt();
            this.checkStatus();
            this.attraction();
            if (this.seePlayer.recall) {
                //set direction to turn to fire
                if (!(simulation.cycle % this.seePlayerFreq)) this.fireDir = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));

                const time = simulation.cycle * this.cycleSpeed % this.laserInterval //where it is in its charge and beam cycle
                if (time > this.laserInterval / 2) {
                    const seeRange = 8000;
                    const look = { x: this.position.x + seeRange * Math.cos(this.angle), y: this.position.y + seeRange * Math.sin(this.angle) };
                    let best = vertexCollision(this.position, look, m.isCloak ? [map, body] : [map, body, [playerBody, playerHead]]);

                    // hitting player
                    if (!(simulation.stepCount % 2) && (best.who === playerBody || best.who === playerHead) && m.immuneCycle < m.cycle) {
                        const dmg = 0.006 * this.damageScale();
                        m.takeDamage(dmg);
                        //draw damage
                        ctx.fillStyle = color;
                        ctx.beginPath();
                        ctx.arc(best.x, best.y, dmg * 1500, 0, 2 * Math.PI);
                        ctx.fill();
                        // this.blind(60)
                    }
                    //draw beam
                    if (best.dist2 === Infinity) best = look;
                    ctx.beginPath();
                    ctx.moveTo(this.vertices[1].x, this.vertices[1].y);
                    ctx.lineTo(best.x, best.y);
                    ctx.strokeStyle = color;
                    ctx.lineWidth = 3;
                    ctx.setLineDash([50 + 120 * Math.random(), 50 * Math.random()]);
                    ctx.stroke();
                    ctx.setLineDash([]);

                    ctx.beginPath();
                    ctx.arc(this.vertices[1].x, this.vertices[1].y, 1 + 0.3 * (this.laserInterval - time), 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
                    ctx.fillStyle = color;
                    ctx.fill();
                } else {
                    ctx.beginPath();
                    ctx.arc(this.vertices[1].x, this.vertices[1].y, 1 + 0.3 * time, 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
                    ctx.fillStyle = color;
                    ctx.fill();
                }
            }
        };
    },
    quadLaser(x, y, radius = 60) {
        const color = "rgb(255,0,50)"//"#f00"
        let me = mobs.spawn(x, y, 4, radius, "rgb(255,0,50,0.7)");
        me.tier = 4
        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        Matter.Body.rotate(me, Math.random() * Math.PI * 2);
        me.accelMag = 0.0003 * spawn.fasterMobs(1.3)
        me.memory = 240;
        me.laserInterval = 300 + Math.floor(80 * Math.random())
        me.cycleSpeed = spawn.fasterMobs(1.5) //how fast it goes through its charge and beam cycle
        me.cycle = 0
        Matter.Body.setDensity(me, 0.005); //extra dense //normal is 0.001 //makes effective life much larger
        spawn.shield(me, x, y);
        me.onDamage = function () {
            // if (this.health < this.nextHealthThreshold) {
            //     this.health = this.nextHealthThreshold - 0.01
            //     this.nextHealthThreshold = Math.floor(this.health * 7) / 7
            // }
        };
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar4()
            this.torque = this.lookTorque * this.inertia * 0.2;
            this.seePlayerByLookingAt();
            this.checkStatus();
            this.attraction();
            if (this.seePlayer.recall) {
                this.cycle += this.cycleSpeed
                //set direction to turn to fire
                // if (!(this.cycle % this.seePlayerFreq)) this.fireDir = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));

                if (this.cycle % this.laserInterval > 0.7 * this.laserInterval) {
                    for (let i = 0; i < 4; i++) {
                        const seeRange = 8000;
                        const angle = this.angle + ((i + 2.5) * 1.57)
                        const look = { x: this.position.x + seeRange * Math.cos(angle), y: this.position.y + seeRange * Math.sin(angle) };
                        let best = vertexCollision(this.position, look, m.isCloak ? [map, body] : [map, body, [playerBody, playerHead]]);

                        // hitting player
                        if ((best.who === playerBody || best.who === playerHead) && m.immuneCycle < m.cycle) {
                            const dmg = 0.003 * this.damageScale();
                            m.takeDamage(dmg);
                            // this.blind()
                            //draw damage
                            ctx.fillStyle = color;
                            ctx.beginPath();
                            ctx.arc(best.x, best.y, dmg * 1500, 0, 2 * Math.PI);
                            ctx.fill();
                        }
                        //draw beam
                        if (best.dist2 === Infinity) best = look;
                        ctx.beginPath();
                        ctx.moveTo(this.vertices[i].x, this.vertices[i].y);
                        ctx.lineTo(best.x, best.y);
                        ctx.strokeStyle = color;
                        ctx.lineWidth = 3;
                        ctx.setLineDash([50 + 120 * Math.random(), 50 * Math.random()]);
                        ctx.stroke();
                        ctx.setLineDash([]);

                        ctx.beginPath();
                        ctx.arc(this.vertices[i].x, this.vertices[i].y, 1 + 0.1 * (this.laserInterval - this.cycle % this.laserInterval), 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
                        ctx.fillStyle = color;
                        ctx.fill();
                    }
                } else {
                    //draw growing source of laser
                    for (let i = 0; i < 4; i++) {
                        ctx.beginPath();
                        ctx.arc(this.vertices[i].x, this.vertices[i].y, 1 + 0.08 * (this.cycle % this.laserInterval), 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
                        ctx.fillStyle = color;
                        ctx.fill();
                    }
                }
            } else {
                this.cycle = 0
            }
        };
    },
    pentaLaserBoss(x, y, radius = 60) {
        const color = "rgb(255,255,255)"//"#f00"
        let me = mobs.spawn(x, y, 5, radius, "rgb(255,255,255,0.7)");
        me.tier = 4
        me.isBoss = true;
        me.damageReduction = 0.22
        me.nextHealthThreshold = 0.857

        Matter.Body.setDensity(me, 0.004); //extra dense //normal is 0.001 //makes effective life much larger
        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        me.accelMag = 0.0005 * spawn.fasterBoss(1.3)
        me.frictionAir = 0.01
        me.laserInterval = 140
        me.cycleSpeed = spawn.fasterBoss(1.5) //how fast it goes through its charge and beam cycle
        me.memory = 420;
        spawn.shield(me, x, y);
        const colors = ['#FF0000', '#FF7F00', '#FFFF00', '#00FF00', '#0000FF', '#8B00FF'] //rainbow laser babies
        me.onDeath = function () { //run this function on death
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)

            for (let i = 0; i < colors.length; ++i) {
                spawn.laserBaby(this.position.x + (Math.random() - 0.5) * radius * 2.5, this.position.y + (Math.random() - 0.5) * radius * 2.5, this.tier, colors[i]);
                Matter.Body.setVelocity(mob[mob.length - 1], { x: this.velocity.x + (Math.random() - 0.5) * 15, y: this.velocity.y + (Math.random() - 0.5) * 15 });
            }
        };
        me.colorIndex = 0
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 7) / 7 //6/7, 5/7, ... one laser baby per seventh of health
                mobs.statusInvincible(this, 60)
                spawn.laserBaby(this.position.x + (Math.random() - 0.5) * radius * 2.5, this.position.y + (Math.random() - 0.5) * radius * 2.5, this.tier, colors[this.colorIndex]);
                this.colorIndex++
                Matter.Body.setVelocity(mob[mob.length - 1], { x: this.velocity.x + (Math.random() - 0.5) * 15, y: this.velocity.y + (Math.random() - 0.5) * 15 });
            }
        };
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar4()
            this.torque = this.lookTorque * this.inertia * 0.1;
            this.seePlayerCheck();
            this.checkStatus();
            this.attraction();
            if (this.seePlayer.recall) {
                //set direction to turn to fire
                if (!(simulation.cycle % this.seePlayerFreq)) this.fireDir = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));

                if (simulation.cycle * this.cycleSpeed % this.laserInterval > this.laserInterval / 2) {
                    for (let i = 0; i < 5; i++) {
                        const seeRange = 8000;
                        const angle = this.angle + ((i + 3) * 1.25)
                        const look = { x: this.position.x + seeRange * Math.cos(angle), y: this.position.y + seeRange * Math.sin(angle) };
                        let best = vertexCollision(this.position, look, m.isCloak ? [map, body] : [map, body, [playerBody, playerHead]]);

                        // hitting player
                        if ((best.who === playerBody || best.who === playerHead) && m.immuneCycle < m.cycle) {
                            m.immuneCycle = m.cycle + m.collisionImmuneCycles + 30; //player is immune to damage for an extra second
                            const dmg = 0.05 * this.damageScale();
                            m.takeDamage(dmg);
                            simulation.drawList.push({
                                x: best.x,
                                y: best.y,
                                radius: dmg * 1500,
                                color: "rgba(255,255,255,1)",
                                time: 20
                            });
                            // const dmg = 0.005 * this.damageScale();
                            // m.takeDamage(dmg);
                            // //draw damage
                            // ctx.fillStyle = color;
                            // ctx.beginPath();
                            // ctx.arc(best.x, best.y, dmg * 1500, 0, 2 * Math.PI);
                            // ctx.fill();
                        }
                        //draw beam
                        if (best.dist2 === Infinity) best = look;
                        ctx.beginPath();
                        ctx.moveTo(this.vertices[i].x, this.vertices[i].y);
                        ctx.lineTo(best.x, best.y);
                        ctx.strokeStyle = color;
                        ctx.lineWidth = 5;
                        ctx.setLineDash([50 + 120 * Math.random(), 50 * Math.random()]);
                        ctx.stroke();
                        ctx.setLineDash([]);

                        ctx.beginPath();
                        ctx.arc(this.vertices[i].x, this.vertices[i].y, 1 + 0.2 * (this.laserInterval - simulation.cycle * this.cycleSpeed % this.laserInterval), 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
                        ctx.fillStyle = color;
                        ctx.fill();
                    }
                } else {
                    for (let i = 0; i < 5; i++) {
                        ctx.beginPath();
                        ctx.arc(this.vertices[i].x, this.vertices[i].y, 1 + 0.2 * (simulation.cycle * this.cycleSpeed % this.laserInterval), 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
                        ctx.fillStyle = color;
                        ctx.fill();
                    }
                }
            }

        };
    },
    laserBaby(x, y, tier, color = "#f00", radius = 23) {
        let me = mobs.spawn(x, y, 3, radius, color);
        me.tier = tier
        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        me.accelMag = 0.00015 * simulation.accelScale * spawn.fasterBoss(1.3);
        me.laserInterval = 120
        me.cycleSpeed = spawn.fasterBoss(1.5) //how fast it goes through its charge and beam cycle
        Matter.Body.setDensity(me, 0.003); //extra dense //normal is 0.001 //makes effective life much larger
        me.do = function () {
            this.torque = this.lookTorque * this.inertia * 0.3;
            this.seePlayerCheck();
            this.checkStatus();
            this.attraction();
            if (this.seePlayer.recall) {
                //set direction to turn to fire
                if (!(simulation.cycle % this.seePlayerFreq)) this.fireDir = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));

                if (simulation.cycle * this.cycleSpeed % this.laserInterval > this.laserInterval / 2) {
                    const seeRange = 8000;
                    const look = { x: this.position.x + seeRange * Math.cos(this.angle), y: this.position.y + seeRange * Math.sin(this.angle) };
                    let best = vertexCollision(this.position, look, m.isCloak ? [map, body] : [map, body, [playerBody, playerHead]]);

                    // hitting player
                    if ((best.who === playerBody || best.who === playerHead) && m.immuneCycle < m.cycle) {
                        const dmg = 0.003 * this.damageScale();
                        m.takeDamage(dmg);
                        //draw damage
                        ctx.fillStyle = color;
                        ctx.beginPath();
                        ctx.arc(best.x, best.y, dmg * 1500, 0, 2 * Math.PI);
                        ctx.fill();
                    }
                    //draw beam
                    if (best.dist2 === Infinity) best = look;
                    ctx.beginPath();
                    ctx.moveTo(this.vertices[1].x, this.vertices[1].y);
                    ctx.lineTo(best.x, best.y);
                    ctx.strokeStyle = color;
                    ctx.lineWidth = 3;
                    ctx.setLineDash([50 + 120 * Math.random(), 50 * Math.random()]);
                    ctx.stroke();
                    ctx.setLineDash([]);

                    ctx.beginPath();
                    ctx.arc(this.vertices[1].x, this.vertices[1].y, 1 + 0.3 * (this.laserInterval - simulation.cycle * this.cycleSpeed % this.laserInterval), 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
                    ctx.fillStyle = color;
                    ctx.fill();
                } else {
                    ctx.beginPath();
                    ctx.arc(this.vertices[1].x, this.vertices[1].y, 1 + 0.3 * (simulation.cycle * this.cycleSpeed % this.laserInterval), 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
                    ctx.fillStyle = color;
                    ctx.fill();
                }
            }
        };
    },
    laserBoss(x, y, radius = 30) {
        let me = mobs.spawn(x, y, 3, radius, "#f00");
        spawn.fixInPlace(me, 1, 1, 120) //after a delay in case the level gets flipped left right
        me.count = 0;
        me.frictionAir = 0.03;
        // me.torque -= me.inertia * 0.002
        spawn.spawnOrbitals(me, radius + 50 + 200 * Math.random())
        Matter.Body.setDensity(me, 0.03); //extra dense //normal is 0.001 //makes effective life much larger
        me.damageReduction = 0.25
        me.isBoss = true;
        // spawn.shield(me, x, y, 1);  //not working, not sure why
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        me.rotateVelocity = Math.min(0.0045, 0.0015 * simulation.accelScale * simulation.accelScale) * (level.levelsCleared > 8 ? 1 : -1) * (simulation.isHorizontalFlipped ? -1 : 1) * spawn.fasterBoss(1.2)
        me.do = function () {
            // if (this.seePlayer.recall) this.healthBar1()
            this.fill = '#' + Math.random().toString(16).substr(-6); //flash colors
            this.checkStatus();
            if (!this.isStunned) {
                if (!this.isSlowed) {
                    this.count++
                    Matter.Body.setAngle(this, this.count * this.rotateVelocity)
                    Matter.Body.setAngularVelocity(this, 0)
                }
                ctx.beginPath();
                this.laserArray(this.vertices[0], this.angle + Math.PI / 3);
                this.laserArray(this.vertices[1], this.angle + Math.PI);
                this.laserArray(this.vertices[2], this.angle - Math.PI / 3);
                ctx.strokeStyle = "#50f";
                ctx.lineWidth = 1.5;
                ctx.setLineDash([70 + 300 * Math.random(), 55 * Math.random()]);
                ctx.stroke(); // Draw it
                ctx.setLineDash([]);
                ctx.lineWidth = 20;
                ctx.strokeStyle = "rgba(80,0,255,0.07)";
                ctx.stroke(); // Draw it
            }
        };
        me.laserArray = function (where, angle) {
            const seeRange = 7000;
            const look = { x: where.x + seeRange * Math.cos(angle), y: where.y + seeRange * Math.sin(angle) };
            let best = vertexCollision(where, look, m.isCloak ? [map, body] : [map, body, [playerBody, playerHead]]);

            if (best.who && (best.who === playerBody || best.who === playerHead) && m.immuneCycle < m.cycle) {
                m.immuneCycle = m.cycle + m.collisionImmuneCycles + 30; //player is immune to damage for an extra second
                const dmg = 0.13 * this.damageScale();
                m.takeDamage(dmg);
                simulation.drawList.push({
                    x: best.x,
                    y: best.y,
                    radius: dmg * 1500,
                    color: "rgba(80,0,255,0.5)",
                    time: 20
                });
                // this.blind(180)
            }
            //draw beam
            if (best.dist2 === Infinity) best = look;
            ctx.moveTo(where.x, where.y);
            ctx.lineTo(best.x, best.y);
        }
    },
    stabber(x, y, radius = 25 + Math.ceil(Math.random() * 12), spikeMax = 7) {
        if (radius > 80) radius = 65;
        let me = mobs.spawn(x, y, 6, radius, "rgb(220,50,205)"); //can't have sides above 6 or collision events don't work (probably because of a convex problem)
        me.tier = 2
        me.isVerticesChange = true
        me.accelMag = 0.0006 * simulation.accelScale * spawn.fasterMobs(1.2);
        // me.g = 0.0002; //required if using this.gravity
        me.delay = 360 * simulation.CDScale;
        const stabSpeed = 1 / spawn.fasterMobs(0.6) //the spike grows and retracts in 0.6x the time with faster mobs, 1.2x without
        me.spikeVertex = 0;
        me.spikeLength = 0;
        me.isSpikeGrowing = false;
        me.spikeGrowth = 0;
        me.isSpikeReset = true;
        me.collisionFilter.mask = cat.map | cat.body | cat.bullet | cat.player //can't touch other mobs
        Matter.Body.rotate(me, Math.PI * 0.1);
        spawn.shield(me, x, y);
        me.onDeath = function () {
            if (this.spikeLength > 4) {
                this.spikeLength = 4
                const spike = Vector.mult(Vector.normalise(Vector.sub(this.vertices[this.spikeVertex], this.position)), this.radius * this.spikeLength)
                this.vertices[this.spikeVertex].x = this.position.x + spike.x
                this.vertices[this.spikeVertex].y = this.position.y + spike.y
                // this.vertices = Matter.Vertices.hull(Matter.Vertices.clockwiseSort(this.vertices))
            }
        };
        me.startSpike = function (targetPos, maxLen, playBlk = null) { //grow a spike from the vertex nearest targetPos, playBlk is a block an asleep stabber pokes
            let nearestDistance = Infinity;
            for (let i = 0, len = this.vertices.length; i < len; i++) {
                const d = Vector.magnitudeSquared(Vector.sub(targetPos, this.vertices[i]));
                if (d < nearestDistance) {
                    this.spikeVertex = i;
                    nearestDistance = d;
                }
            }
            this.activeSpikeMax = maxLen;
            this.idlePlayTargetBlk = playBlk;
            this.spikeLength = 1;
            this.isSpikeGrowing = true;
            this.isSpikeReset = false;
            Matter.Body.setAngularVelocity(this, 0);
        };
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar2()
            this.seePlayerByLookingAt();
            this.checkStatus();
            this.attraction();
            if (this.isSpikeReset) {
                if (this.seePlayer.recall) {
                    if (Vector.magnitude(Vector.sub(this.seePlayer.position, this.position)) < radius * spikeMax) {
                        this.startSpike(this.seePlayer.position, spikeMax);
                    }
                } else {
                    const playBlk = this.idlePlay(true, false);
                    this.idlePerch();
                    if (playBlk && Vector.magnitude(Vector.sub(playBlk.position, this.position)) < radius * 3.5) {
                        this.startSpike(playBlk.position, Math.min(spikeMax, 3.2), playBlk);
                    }
                }
            } else {
                const maxLen = this.activeSpikeMax || spikeMax;
                if (this.isSpikeGrowing) {
                    this.spikeLength += stabSpeed * Math.pow(this.spikeGrowth += 0.02 * stabSpeed, 8)
                    if (this.spikeLength > maxLen) {
                        this.isSpikeGrowing = false;
                        this.spikeGrowth = 0
                        if (this.idlePlayTargetBlk) {
                            const blk = this.idlePlayTargetBlk;
                            this.idlePlayTargetBlk = null;
                            if (Vector.magnitude(Vector.sub(blk.position, this.position)) < radius * 4.5) this.pokeBlock(blk, 5.8, 7.0);
                        }
                    }
                } else {
                    Matter.Body.setAngularVelocity(this, this.angularVelocity * 0.8) //reduce rotation
                    this.spikeLength -= 0.3 * stabSpeed
                    if (this.spikeLength < 1) {
                        this.spikeLength = 1
                        this.isSpikeReset = true
                        this.radius = radius
                    }
                }
                const spike = Vector.mult(Vector.normalise(Vector.sub(this.vertices[this.spikeVertex], this.position)), radius * this.spikeLength)
                this.vertices[this.spikeVertex].x = this.position.x + spike.x
                this.vertices[this.spikeVertex].y = this.position.y + spike.y
                // this.radius = radius * this.spikeLength;
            }
        };
    },
    striker(x, y, radius = 14 + Math.ceil(Math.random() * 25)) {
        let me = mobs.spawn(x, y, 5, radius, "rgb(221,102,119)");
        me.tier = 2
        me.accelMag = 0.00034 * simulation.accelScale * spawn.fasterMobs(1.2);
        me.g = 0.00015; //required if using this.gravity
        me.frictionStatic = 0;
        me.friction = 0;
        me.delay = (30 + 60 * simulation.CDScale) * spawn.fasterMobs(0.6);
        me.cd = Infinity;
        me.strikeRange = 300
        Matter.Body.rotate(me, Math.PI * 0.1);
        spawn.shield(me, x, y);
        me.onDamage = function () {
            this.cd = simulation.cycle + this.delay;
        };
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar2()
            this.gravity();
            this.seePlayerByLookingAtForStrike()
            if (this.seePlayer.recall && !this.isStunned) this.drawStrikeCharge(Math.min(24, this.delay * 0.5), this.stroke, true);
            this.checkStatus();
            if (!this.seePlayer.recall) this.idleGather(false);
            this.attraction();
            if (this.cd < simulation.cycle && this.seePlayer.recall) {
                const dist = Vector.sub(this.seePlayer.position, this.position);
                const distMag = Vector.magnitude(dist);
                this.cd = simulation.cycle + this.delay;
                ctx.beginPath();
                ctx.moveTo(this.position.x, this.position.y);
                if (distMag < 400) {
                    Matter.Body.translate(this, Vector.mult(Vector.normalise(dist), distMag - 20 - radius));
                } else {
                    Matter.Body.translate(this, Vector.mult(Vector.normalise(dist), this.strikeRange));
                }
                ctx.lineTo(this.position.x, this.position.y);
                ctx.lineWidth = radius * 2.15;
                ctx.strokeStyle = this.fill; //"rgba(0,0,0,0.5)"; //'#000'
                ctx.stroke();
                Matter.Body.setVelocity(this, {
                    x: this.velocity.x * 0.5,
                    y: this.velocity.y * 0.5
                });
            }
        };
    },
    dodger(x, y, radius = 20 + Math.ceil(Math.random() * 15)) {
        let me = mobs.spawn(x, y, 5, radius, "rgba(89, 89, 89, 1)");
        me.tier = 2
        const speed = spawn.fasterMobs(1.2)
        me.accelMag = 0.00035 * speed;
        me.frictionStatic = 0;
        me.friction = 0;
        me.restitution = 1
        me.delay = (30 + Math.floor(10 * Math.random())) * spawn.fasterMobs(0.6) //cycles between dodges
        me.cd = Infinity;
        // Matter.Body.rotate(me, Math.PI * 0.1);
        spawn.shield(me, x, y);
        me.onDamage = function () {
            this.cd = simulation.cycle + this.delay * 2;
        };
        me.onHit = function () {
            this.accelMag = 0.00035 * speed
            Matter.Body.setVelocity(this, Vector.mult(this.velocity, -0.9)) //bounce off player
        };
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar2()
            this.seePlayerByLookingAtForStrike()
            this.checkStatus();
            if (this.distanceToPlayer() < 500) {
                this.accelMag = 0.002 * speed //faster when close
            } else {
                this.accelMag = 0.00035 * speed
            }
            if (!this.seePlayer.recall) this.idleGather(false);
            this.attraction();


            //dodge by rotating an arc around the player
            if (this.cd < simulation.cycle && this.seePlayer.recall && this.distanceToPlayer() > 500) {
                this.cd = simulation.cycle + this.delay;
                this.dodgeAround(radius)
            } else if (!this.seePlayer.recall && this.idleLookFast && this.isIdleLooking() && (this.idleFlinchCD || 0) < simulation.cycle && !mobs.isTethered(this) && !this.carriedPowerUps?.length) { //asleep, flinch away from a fast block
                this.idleFlinchCD = simulation.cycle + 90;
                this.idleLookFast = false;
                this.dodgeAround(radius, this.idleLookTarget);
            }
        };
    },
    slicer(x, y, radius = 12 + Math.ceil(Math.random() * 15)) {
        const sides = 5
        let me = mobs.spawn(x, y, sides, radius, "rgba(182, 99, 124, 1)");
        me.tier = 3
        const speed = spawn.fasterMobs(1.2)
        me.accelMag = 0.00035 * speed;
        me.frictionStatic = 0;
        me.friction = 0;
        me.restitution = 1
        me.delay = (25 + Math.floor(10 * Math.random())) * spawn.fasterMobs(0.6) //cycles between dodges
        me.cd = Infinity;
        me.cycle = 0;
        me.swordVertex = 1
        me.swordRadiusInitial = radius / 2;
        me.swordRadius = me.swordRadiusInitial;
        me.swordRadiusMax = 400
        me.swordRadiusGrowRateInitial = 1.1
        me.swordRadiusGrowRate = me.swordRadiusGrowRateInitial//me.swordRadiusMax * (0.009 + 0.0002 * simulation.difficulty)
        me.isSlashing = false;
        me.swordDamage = 0.03 * me.damageScale()
        me.laserAngle = 3 * Math.PI / 5


        // Matter.Body.rotate(me, Math.PI * 0.1);
        spawn.shield(me, x, y);
        me.onDamage = function () {
            this.cd = simulation.cycle + this.delay * 2;
        };
        me.onHit = function () {
            this.accelMag = 0.0004 * speed
            Matter.Body.setVelocity(this, Vector.mult(this.velocity, -0.9)) //bounce off player
        };
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar3()
            this.seePlayerByLookingAtForStrike()
            this.checkStatus();
            const target = this.playerTarget()
            if ((!m.isCloak || this.seePlayer.recall) && Vector.magnitude(Vector.sub(target, this.position)) < 500) {
                this.accelMag = 0.0015 * speed //faster when close
                if (!this.isSlashing && m.immuneCycle < m.cycle && !Matter.Query.rayAny(map, this.position, target)) this.sword = this.swordWaiting
            } else {
                this.accelMag = 0.0004 * speed
            }
            this.attraction();
            if (!this.seePlayer.recall && !this.isSlashing) this.idlePerch();
            this.sword() //does various things depending on what stage of the sword swing


            //dodge by rotating an arc around the player
            if (this.cd < simulation.cycle && this.seePlayer.recall && Vector.magnitude(Vector.sub(target, this.position)) > 500) {
                this.cd = simulation.cycle + this.delay;
                this.dodgeAround(radius)
            }
        };
        me.sword = () => { } //base function that changes during different aspects of the sword swing
    },
    slicer5(x, y, radius = 16 + Math.ceil(Math.random() * 15)) { //slicer with a longer, faster sword that moves and dodges faster
        const sides = 5
        let me = mobs.spawn(x, y, sides, radius, spawn.tier5Color);
        me.tier = 5
        spawn.tier5Mob(me, 4) //4x damage on top of the T5 bonus
        Matter.Body.setDensity(me, 0.002); //normal is 0.001
        const speed = spawn.fasterMobs(1.2)
        me.accelMag = 0.000675 * speed;
        me.frictionStatic = 0;
        me.friction = 0;
        me.restitution = 1
        me.delay = (12 + Math.floor(5 * Math.random())) * spawn.fasterMobs(0.6) //cycles between dodges
        me.cd = Infinity;
        me.cycle = 0;
        me.swordVertex = 1
        me.swordRadiusInitial = radius / 2;
        me.swordRadius = me.swordRadiusInitial;
        me.swordRadiusMax = 1100
        me.swordRadiusGrowRateInitial = 1.2
        me.swordRadiusGrowRate = me.swordRadiusGrowRateInitial//me.swordRadiusMax * (0.009 + 0.0002 * simulation.difficulty)
        me.isSlashing = false;
        me.swordDamage = 0.03 * me.damageScale()
        me.laserAngle = 3 * Math.PI / 5


        // Matter.Body.rotate(me, Math.PI * 0.1);
        spawn.shield(me, x, y);
        me.onDamage = function () {
            this.cd = simulation.cycle + this.delay * 2;
        };
        me.onHit = function () {
            this.accelMag = 0.000675 * speed
            Matter.Body.setVelocity(this, Vector.mult(this.velocity, -0.9)) //bounce off player
        };
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar5()
            this.seePlayerByLookingAtForStrike()
            this.checkStatus();
            const target = this.playerTarget()
            if ((!m.isCloak || this.seePlayer.recall) && Vector.magnitude(Vector.sub(target, this.position)) < 1000) { //2x the slicer range to match its sword
                this.accelMag = 0.0027 * speed //faster when close
                if (!this.isSlashing && m.immuneCycle < m.cycle && !Matter.Query.rayAny(map, this.position, target)) this.sword = this.swordWaiting
            } else {
                this.accelMag = 0.000675 * speed
            }
            this.attraction();
            if (!this.seePlayer.recall && !this.isSlashing) this.idlePerch();
            this.sword() //does various things depending on what stage of the sword swing


            //dodge by rotating an arc around the player
            if (this.cd < simulation.cycle && this.seePlayer.recall && Vector.magnitude(Vector.sub(target, this.position)) > 1000) {
                this.cd = simulation.cycle + this.delay;
                this.dodgeAround(radius)
            }
        };
        me.sword = () => { } //base function that changes during different aspects of the sword swing
        const swordWaiting = me.swordWaiting
        me.swordWaiting = function () { //the swing sweeps around 1.5x faster, and waits 1.5x less before dodging
            swordWaiting.call(this)
            this.torque *= 1.5
            this.cd = simulation.cycle + 49
        }
    },
    revolutionBoss(x, y, radius = 70) {
        const sides = 9 + Math.floor(Math.min(12, 0.2 * simulation.difficulty))
        const coolBends = [-1.8, 0, 0, 0.9, 1.2]
        const bendFactor = coolBends[Math.floor(Math.random() * coolBends.length)];
        let me = mobs.spawn(x, y, sides, radius, "rgb(201,202,225)");
        me.tier = 1
        Matter.Body.rotate(me, 2 * Math.PI * Math.random());
        me.accelMag = (0.00018 + 0.00018 * Math.sqrt(simulation.accelScale)) * spawn.fasterBoss(1.2);
        me.frictionAir = 0.01;
        me.swordRadiusMax = 400 + 10 * simulation.difficulty;
        me.laserAngle = 0;
        me.swordDamage = 0.025 * me.damageScale()

        // spawn.shield(me, x, y, 1);
        Matter.Body.setDensity(me, 0.005); //extra dense //normal is 0.001 //makes effective life much larger
        me.damageReduction = 0.13
        me.isBoss = true;
        me.onDamage = function () { };
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        //invulnerability every 1/4 fraction of life lost
        //required setup for invulnerable
        me.isInvulnerable = false
        me.isNextInvulnerability = 0.75
        me.invulnerabilityCountDown = 0
        me.invulnerable = function () {
            if (this.health < this.isNextInvulnerability) {
                this.isNextInvulnerability = Math.floor(this.health * 4) / 4 //0.75,0.5,0.25
                this.isInvulnerable = true
                this.startingDamageReduction = this.damageReduction
                this.damageReduction = 0
                this.invulnerabilityCountDown = 106
            }
            if (this.isPhaseInvulnerable) {
                if (this.invulnerabilityCountDown > 0) {
                    this.invulnerabilityCountDown--
                    this.drawPhaseOutline()
                } else {
                    this.isInvulnerable = false
                    this.damageReduction = this.startingDamageReduction
                }
            }
        }
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar1()
            this.invulnerable();
            this.checkStatus();
            this.seePlayerByHistory(60);
            this.attraction();
            //traveling laser
            this.laserAngle += (this.isPhaseInvulnerable ? 0.025 : 0.006) / spawn.fasterBoss(0.6) //how fast the swords sweep around
            for (let i = 0, len = this.vertices.length; i < len; i++) {
                // this.laserSword(this.vertices[1], this.angle + laserAngle);
                const bend = bendFactor * Math.cos(this.laserAngle + 2 * Math.PI * i / len)
                const long = this.swordRadiusMax * Math.sin(this.laserAngle + 2 * Math.PI * i / len)
                if (long > 0) this.laserSword(this.vertices[i], bend + this.angle + (i + 0.5) / sides * 2 * Math.PI, Math.abs(long));
            }
        };
        me.laserSword = function (where, angle, length) {
            const look = { x: where.x + length * Math.cos(angle), y: where.y + length * Math.sin(angle) };
            let best = vertexCollision(where, look, [map, [playerBody, playerHead]]);
            if (best.who && (best.who === playerBody || best.who === playerHead) && m.immuneCycle < m.cycle) {
                m.immuneCycle = m.cycle + m.collisionImmuneCycles; //player is immune to damage for an extra second
                m.takeDamage(this.swordDamage);
                simulation.drawList.push({
                    x: best.x,
                    y: best.y,
                    radius: this.swordDamage * 1500,
                    color: "rgba(80,0,255,0.5)",
                    time: 20
                });
            }
            if (best.dist2 === Infinity) best = look;
            ctx.beginPath(); //draw beam
            ctx.moveTo(where.x, where.y);
            ctx.lineTo(best.x, best.y);
            ctx.strokeStyle = "rgba(100,100,255,0.1)"; // Purple path
            ctx.lineWidth = 10;
            ctx.stroke();
            ctx.strokeStyle = "rgba(100,100,255,0.5)"; // Purple path
            ctx.lineWidth = 2;
            // ctx.stroke();
            ctx.setLineDash([70 + 300 * Math.random(), 55 * Math.random()]);
            ctx.stroke(); // Draw it
            ctx.setLineDash([]);
        }
    },
    flockBossChaos(x, y, num = 210, isSpawnBossPowerUp = false) {
        const flockZone = { x: 225, y: -1800, width: 2525, height: 1800 }
        const flockZoneRight = flockZone.x + flockZone.width
        const flockZoneBottom = flockZone.y + flockZone.height
        const flockZoneBounce = 0.8
        const flockZoneReturnSpeed = 5
        const radius = 17
        const worldScale = 950
        const steeringGain = 0.0003
        const maxSteeringAcceleration = 0.024 //this controls speed
        const flockFrictionAir = 0.9
        const gravitation = 0.02
        const softeningDistance = 0.005 * worldScale
        const friendVelocityScale = 0.12 * worldScale
        const enemyVelocityScale = 0.07 * worldScale
        const playerTargetCount = 1
        const playerFollowerTrainCount = 2
        const playerFollowerCount = 4
        const playerTargetRadiusScale = 2//1.35
        const playerTargetGrowthRate = 1.002
        const flockInvulnerabilityCycles = 100
        const fullInvulnerabilityFlockCount = 100
        const noInvulnerabilityFlockCount = 40
        const flockOrigin = { x: x, y: y }
        const flockFill = "#000"//"rgb(35, 167, 190)"
        const playerTargetFill = "#000"//"rgb(0, 124, 146)"
        const playerMemoryTarget = { position: { x: x, y: y } }
        const spawnSpread = 0.9 * worldScale
        const spiralArms = 4
        const spiralTurns = 2
        const spiralRotation = Math.random() * 2 * Math.PI
        const mobsPerSpiralArm = Math.ceil(num / spiralArms)
        const flock = []
        const aliveFlock = []
        const followerChoices = []
        const playerTargetGroups = []
        for (let i = 0; i < playerTargetCount; i++) {
            playerTargetGroups.push({
                index: i,
                target: undefined,
                followerTrains: Array.from({ length: playerFollowerTrainCount }, () => [])
            })
        }
        let flockInvulnerabilityEndCycle = 0
        const bounceOffFlockZone = (who) => {
            const bodyRadius = who.radius || radius
            const left = flockZone.x + bodyRadius
            const right = flockZoneRight - bodyRadius
            const top = flockZone.y + bodyRadius
            const bottom = flockZoneBottom - bodyRadius
            let positionX = who.position.x
            let positionY = who.position.y
            let velocityX = who.velocity.x
            let velocityY = who.velocity.y
            let isPositionChanged = false
            let isVelocityChanged = false
            if (positionX < left) {
                positionX = left
                velocityX = Math.max(flockZoneReturnSpeed, -velocityX * flockZoneBounce + flockZoneReturnSpeed)
                isPositionChanged = true
                isVelocityChanged = true
            } else if (positionX > right) {
                positionX = right
                velocityX = Math.min(-flockZoneReturnSpeed, -velocityX * flockZoneBounce - flockZoneReturnSpeed)
                isPositionChanged = true
                isVelocityChanged = true
            }
            if (positionY < top) {
                positionY = top
                velocityY = Math.max(flockZoneReturnSpeed, -velocityY * flockZoneBounce + flockZoneReturnSpeed)
                isPositionChanged = true
                isVelocityChanged = true
            } else if (positionY > bottom) {
                positionY = bottom
                velocityY = Math.min(-flockZoneReturnSpeed, -velocityY * flockZoneBounce - flockZoneReturnSpeed)
                isPositionChanged = true
                isVelocityChanged = true
            }
            if (isPositionChanged) Matter.Body.setPosition(who, { x: positionX, y: positionY })
            if (isVelocityChanged) Matter.Body.setVelocity(who, { x: velocityX, y: velocityY })
        }
        const pickFlockMob = (firstExclude, secondExclude) => {
            const len = aliveFlock.length
            if (!len) return
            const start = Math.floor(Math.random() * len)
            for (let i = 0; i < len; i++) {
                const who = aliveFlock[(start + i) % len]
                if (who.alive && who !== firstExclude && who !== secondExclude) return who
            }
        }
        const removeFlockMob = (who) => {
            const index = who.flockAliveIndex
            const last = aliveFlock.pop()
            if (last && last !== who) {
                aliveFlock[index] = last
                last.flockAliveIndex = index
            }
            who.flockAliveIndex = -1
        }
        const startFlockInvulnerability = () => {
            let duration = flockInvulnerabilityCycles
            if (aliveFlock.length <= noInvulnerabilityFlockCount) {
                duration = 0
            } else if (aliveFlock.length < fullInvulnerabilityFlockCount) {
                duration *= (aliveFlock.length - noInvulnerabilityFlockCount) /
                    (fullInvulnerabilityFlockCount - noInvulnerabilityFlockCount)
            }
            flockInvulnerabilityEndCycle = Math.max(flockInvulnerabilityEndCycle, simulation.cycle + duration)
            if (flockInvulnerabilityEndCycle > simulation.cycle) {
                for (let i = 0; i < aliveFlock.length; i++) {
                    const who = aliveFlock[i]
                    who.isInvulnerable = true
                    who.flockInvulnerabilityEndCycle = flockInvulnerabilityEndCycle
                    who.damageReduction = 0
                    who.fill = "#fff"
                }
            }
        }
        const updateFlockInvulnerability = (who) => {
            if (who.isPhaseInvulnerable && simulation.cycle >= who.flockInvulnerabilityEndCycle) {
                who.isInvulnerable = false
                who.damageReduction = who.startingDamageReduction
                who.fill = who.isFlockPlayerTarget ? playerTargetFill : flockFill
            }
        }
        const linkPlayerFollowerTrain = (group, trainIndex) => {
            const train = group.followerTrains[trainIndex]
            let followTarget = group.target
            for (let i = 0; i < train.length; i++) {
                const follower = train[i]
                follower.isFlockPlayerFollower = true
                follower.flockPlayerFollowerGroup = group.index
                follower.flockPlayerFollowerTrain = trainIndex
                follower.flockPlayerFollowTarget = followTarget
                follower.flockFriend = followTarget
                followTarget = follower
            }
        }
        const linkPlayerFollowers = (group) => {
            for (let i = 0; i < group.followerTrains.length; i++) linkPlayerFollowerTrain(group, i)
        }
        const clearPlayerFollowers = (group) => {
            for (let trainIndex = 0; trainIndex < group.followerTrains.length; trainIndex++) {
                const train = group.followerTrains[trainIndex]
                for (let i = 0; i < train.length; i++) {
                    const follower = train[i]
                    follower.isFlockPlayerFollower = false
                    follower.flockPlayerFollowerGroup = -1
                    follower.flockPlayerFollowerTrain = -1
                    if (follower.flockFriend === follower.flockPlayerFollowTarget) follower.flockFriend = undefined
                    follower.flockPlayerFollowTarget = undefined
                }
                train.length = 0
            }
        }
        const assignPlayerFollowers = (group, exclude) => {
            clearPlayerFollowers(group)
            if (!group.target || !group.target.alive) return

            followerChoices.length = 0
            for (let i = 0; i < aliveFlock.length; i++) {
                const who = aliveFlock[i]
                if (who !== exclude && !who.isFlockPlayerTarget && !who.isFlockPlayerFollower) followerChoices.push(who)
            }
            for (let trainIndex = 0; trainIndex < group.followerTrains.length; trainIndex++) {
                const train = group.followerTrains[trainIndex]
                for (let i = 0; i < playerFollowerCount && followerChoices.length; i++) {
                    const index = Math.floor(Math.random() * followerChoices.length)
                    const follower = followerChoices[index]
                    followerChoices[index] = followerChoices[followerChoices.length - 1]
                    followerChoices.pop()
                    train.push(follower)
                }
            }
            linkPlayerFollowers(group)
        }
        const replacePlayerFollower = (who) => {
            const group = playerTargetGroups[who.flockPlayerFollowerGroup]
            const trainIndex = who.flockPlayerFollowerTrain
            const train = group && group.followerTrains[trainIndex]
            const followerIndex = train ? train.indexOf(who) : -1
            who.isFlockPlayerFollower = false
            who.flockPlayerFollowerGroup = -1
            who.flockPlayerFollowerTrain = -1
            who.flockPlayerFollowTarget = undefined
            if (followerIndex === -1) return
            train.splice(followerIndex, 1)
            if (!group.target || !group.target.alive) return

            const len = aliveFlock.length
            const start = Math.floor(Math.random() * len)
            for (let i = 0; i < len; i++) {
                const replacement = aliveFlock[(start + i) % len]
                if (replacement !== who && !replacement.isFlockPlayerTarget && !replacement.isFlockPlayerFollower) {
                    train.splice(followerIndex, 0, replacement)
                    break
                }
            }
            linkPlayerFollowerTrain(group, trainIndex)
        }
        const passPlayerTarget = (group, who) => {
            who.fill = flockFill
            const start = who.flockIndex
            let next
            for (let pass = 0; pass < 2 && !next; pass++) {
                for (let i = 1; i < flock.length; i++) {
                    const candidate = flock[(start + i) % flock.length]
                    if (candidate !== who && candidate.alive && !candidate.isFlockPlayerTarget &&
                        (pass === 1 || !candidate.isFlockPlayerFollower)) {
                        next = candidate
                        break
                    }
                }
            }
            if (next) {
                if (next.isFlockPlayerFollower) replacePlayerFollower(next)
                next.isFlockPlayerTarget = true
                next.flockPlayerTargetGroup = group.index
                next.fill = playerTargetFill
                group.target = next
                assignPlayerFollowers(group, who)
                return
            }
            group.target = undefined
            clearPlayerFollowers(group)
        }
        const updatePlayerTargetSize = (who) => {
            const targetRadius = radius * (who.isFlockPlayerTarget ? playerTargetRadiusScale : 1)
            if (Math.abs(who.radius - targetRadius) > 0.01) {
                const scale = who.radius < targetRadius ?
                    Math.min(playerTargetGrowthRate, targetRadius / who.radius) :
                    Math.max(1 / playerTargetGrowthRate, targetRadius / who.radius)
                Matter.Body.scale(who, scale, scale)
                who.radius *= scale
            }
        }
        const playerTargetWithMemory = () => {
            if (!m.isCloak) {
                playerMemoryTarget.position.x = player.position.x
                playerMemoryTarget.position.y = player.position.y
                return player
            }
            return playerMemoryTarget
        }
        let relationshipCycle = -1
        const updateRelationships = () => {
            if (relationshipCycle === simulation.cycle) return
            relationshipCycle = simulation.cycle
            if (Math.random() < 0.099) {
                let who
                const len = aliveFlock.length
                const start = Math.floor(Math.random() * len)
                for (let i = 0; i < len; i++) {
                    const candidate = aliveFlock[(start + i) % len]
                    if (!candidate.isFlockPlayerFollower) {
                        who = candidate
                        break
                    }
                }
                if (who) {
                    who.flockFriend = pickFlockMob(who)
                    who.flockEnemy = pickFlockMob(who, who.flockFriend)
                }
            }
        }
        for (let i = 0; i < num; i++) {
            const arm = i % spiralArms
            const step = Math.floor(i / spiralArms)
            const progress = (step + 0.5) / mobsPerSpiralArm
            const angle = spiralRotation + arm * 2 * Math.PI / spiralArms + progress * spiralTurns * 2 * Math.PI
            const distance = spawnSpread * Math.sqrt(progress)
            const spawnX = x + distance * Math.cos(angle)
            const spawnY = y + distance * Math.sin(angle)
            const playerTargetGroupIndex = i < playerTargetCount ? i : -1
            const me = mobs.spawn(spawnX, spawnY, 6, radius, playerTargetGroupIndex === -1 ? flockFill : playerTargetFill);
            flock.push(me)
            me.flockIndex = flock.length - 1
            me.flockAliveIndex = aliveFlock.length
            aliveFlock.push(me)
            me.isFlock = true
            me.isBoss = true
            me.isVerticesChange = true
            me.isFlockPlayerTarget = playerTargetGroupIndex !== -1
            me.flockPlayerTargetGroup = playerTargetGroupIndex
            me.isFlockPlayerFollower = false
            me.flockPlayerFollowerGroup = -1
            me.flockPlayerFollowerTrain = -1
            if (me.isFlockPlayerTarget) playerTargetGroups[playerTargetGroupIndex].target = me
            me.collisionFilter.mask = cat.player | cat.body | cat.bullet //| cat.map
            me.damageReduction = 0.2
            me.startingDamageReduction = me.damageReduction
            me.isInvulnerable = false
            me.inertia = Infinity;
            me.frictionAir = flockFrictionAir
            me.stroke = "transparent";
            me.restitution = 1
            me.onDeath = function () {
                removeFlockMob(this)
                if (this.isFlockPlayerTarget) {
                    const group = playerTargetGroups[this.flockPlayerTargetGroup]
                    this.isFlockPlayerTarget = false
                    this.flockPlayerTargetGroup = -1
                    group.target = undefined
                    clearPlayerFollowers(group)
                    passPlayerTarget(group, this)
                    startFlockInvulnerability()
                } else if (this.isFlockPlayerFollower) {
                    replacePlayerFollower(this)
                }
                if (isSpawnBossPowerUp && aliveFlock.length === 0) {
                    powerUps.spawnBossPowerUp(this.position.x, this.position.y)
                } else {
                    this.leaveBody = false;
                    this.isDropPowerUp = false;
                    // powerUps.spawnRandomPowerUp(this.position.x, this.position.y) // manual power up spawn to avoid spawning too many tech with "symbiosis"
                }
            }
            me.do = function () {
                this.checkStatus();
                updateFlockInvulnerability(this)
                updatePlayerTargetSize(this)
                updateRelationships()
                bounceOffFlockZone(this)

                if (this.isFlockPlayerFollower && this.flockPlayerFollowTarget && this.flockPlayerFollowTarget.alive) {
                    this.flockFriend = this.flockPlayerFollowTarget
                    if (!this.flockEnemy || !this.flockEnemy.alive) this.flockEnemy = pickFlockMob(this, this.flockFriend)
                } else {
                    if (!this.flockFriend || !this.flockFriend.alive) {
                        this.flockFriend = pickFlockMob(this, this.flockEnemy)
                    }
                    if (!this.flockEnemy || !this.flockEnemy.alive) this.flockEnemy = pickFlockMob(this, this.flockFriend)
                }

                let targetVelocityX = (flockOrigin.x - this.position.x) * gravitation
                let targetVelocityY = (flockOrigin.y - this.position.y) * gravitation
                const friendTarget = this.isFlockPlayerTarget && !this.isInvulnerable ? playerTargetWithMemory() : this.flockFriend
                if (friendTarget) {
                    const dx = friendTarget.position.x - this.position.x
                    const dy = friendTarget.position.y - this.position.y
                    const scale = friendVelocityScale / (softeningDistance + Math.sqrt(dx * dx + dy * dy))
                    targetVelocityX += dx * scale
                    targetVelocityY += dy * scale
                }
                if (this.flockEnemy) {
                    const dx = this.flockEnemy.position.x - this.position.x
                    const dy = this.flockEnemy.position.y - this.position.y
                    const scale = enemyVelocityScale / (softeningDistance + Math.sqrt(dx * dx + dy * dy))
                    targetVelocityX -= dx * scale
                    targetVelocityY -= dy * scale
                }

                let steeringAccelerationX = (targetVelocityX - this.velocity.x) * steeringGain
                let steeringAccelerationY = (targetVelocityY - this.velocity.y) * steeringGain
                const steeringMagnitude = Math.sqrt(steeringAccelerationX * steeringAccelerationX + steeringAccelerationY * steeringAccelerationY)
                if (steeringMagnitude > maxSteeringAcceleration) {
                    const scale = maxSteeringAcceleration / steeringMagnitude
                    steeringAccelerationX *= scale
                    steeringAccelerationY *= scale
                }
                this.force.x += steeringAccelerationX * this.mass
                this.force.y += steeringAccelerationY * this.mass
            };
        }

        for (let i = 0; i < flock.length; i++) {
            flock[i].flockFriend = pickFlockMob(flock[i])
            flock[i].flockEnemy = pickFlockMob(flock[i], flock[i].flockFriend)
        }
        for (let i = 0; i < playerTargetGroups.length; i++) assignPlayerFollowers(playerTargetGroups[i])
    },
    sprayBoss(x, y, radius = 40, isSpawnBossPowerUp = false) {
        let me = mobs.spawn(x, y, 16, radius, "rgb(255,255,255)");
        me.isBoss = true;
        me.speedScale = spawn.fasterBoss(1.2) //how fast it bounces around
        me.isReactorBoss = true;
        me.inertia = Infinity; //no rotation
        me.burstFireFreq = 20
        me.burstTotalPhases = 7
        me.frictionStatic = 0;
        me.friction = 0;
        me.frictionAir = 0;
        me.restitution = 1
        Matter.Body.setDensity(me, 0.002 + 0.00005 * Math.sqrt(simulation.difficulty)); //extra dense //normal is 0.001 //makes effective life much larger
        me.damageReduction = 0.22
        me.startingDamageReduction = me.damageReduction
        me.isInvulnerable = false
        me.nextHealthThreshold = 0.75
        me.onDeath = function () {
            if (isSpawnBossPowerUp) powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4 //0.75,0.5,0.25

                this.phaseCycle = -2
                this.do = this.burstFire
                this.frictionAir = 1
                this.isInvulnerable = true
                this.damageReduction = 0
            }
        };

        me.radialLines = function () {
            ctx.beginPath();
            for (let i = 0, len = this.vertices.length; i < len; i++) {
                ctx.moveTo(this.vertices[i].x, this.vertices[i].y)
                const unit = Vector.add(Vector.mult(Vector.normalise(Vector.sub(this.vertices[i], this.position)), 500), this.vertices[i])
                ctx.lineTo(unit.x, unit.y)
            }
            ctx.lineWidth = 10
            ctx.strokeStyle = "rgb(200,0,200,0.03)"
            ctx.stroke();
        }
        me.phaseCycle = 0
        me.normalDoStuff = function () {
            this.checkStatus();
            me.seePlayer.recall = 1
            //maintain speed //faster in the vertical to help avoid repeating patterns
            if (this.speed < 0.01) {
                Matter.Body.setVelocity(this, Vector.mult(Vector.normalise(Vector.sub(player.position, this.position)), 0.1));
            } else {
                if (Math.abs(this.velocity.y) < 9 * this.speedScale) Matter.Body.setVelocity(this, { x: this.velocity.x, y: this.velocity.y * 1.03 });
                if (Math.abs(this.velocity.x) < 7 * this.speedScale) Matter.Body.setVelocity(this, { x: this.velocity.x * 1.03, y: this.velocity.y });
            }
        }
        me.burstFire = function () {
            this.normalDoStuff();
            this.radialLines()
            //draw invulnerable
            ctx.beginPath();
            let vertices = this.vertices;
            ctx.moveTo(vertices[0].x, vertices[0].y);
            for (let j = 1; j < vertices.length; j++) ctx.lineTo(vertices[j].x, vertices[j].y);
            ctx.lineTo(vertices[0].x, vertices[0].y);
            ctx.lineWidth = 11 + 3 * Math.random();
            ctx.strokeStyle = `rgba(255,255,255,${0.5 + 0.2 * Math.random()})`;
            ctx.stroke();

            if (!(simulation.cycle % this.burstFireFreq)) {
                this.phaseCycle++
                if (this.phaseCycle > this.burstTotalPhases) { //start spiral fire mode
                    // this.phaseCycle = -7
                    this.do = this.normalDoStuff
                    this.frictionAir = 0;
                    this.isInvulnerable = false
                    this.damageReduction = this.startingDamageReduction
                    Matter.Body.setVelocity(this, Vector.rotate({ x: 20, y: 0 }, 2 * Math.PI * Math.random()));
                    if (this.isShielded) { //remove shield
                        for (let i = 0; i < mob.length; i++) {
                            if (mob[i].shield) mob[i].death()
                        }
                    }
                }
                if (this.phaseCycle > -1) {
                    Matter.Body.rotate(this, 0.02)
                    for (let i = 0, len = this.vertices.length; i < len; i++) { //fire a bullet from each vertex
                        spawn.sniperBullet(this.vertices[i].x, this.vertices[i].y, 6, 5);  //0.031990335999999994
                        const velocity = Vector.mult(Vector.normalise(Vector.sub(this.position, this.vertices[i])), -15)
                        Matter.Body.setVelocity(mob[mob.length - 1], { x: velocity.x, y: velocity.y });
                    }
                }
            }
        };
        me.do = me.normalDoStuff
        Matter.Body.setVelocity(me, { x: 10 * (Math.random() - 0.5), y: 10 * (Math.random() - 0.5) });
    },
    bounceBoss(x, y, radius = 80, isSpawnBossPowerUp = true) {
        let me = mobs.spawn(x, y, 0, radius, "rgb(255,255,255)") // "rgb(201,202,225)");
        Matter.Body.rotate(me, 2 * Math.PI * Math.random());
        me.isBoss = true;
        me.speedScale = spawn.fasterBoss(1.2) //how fast it bounces around
        me.isReactorBoss = true;
        Matter.Body.setDensity(me, 0.003); //normal is 0.001
        me.isVerticesChange = true
        me.damageReduction = 0.25
        me.startingDamageReduction = me.damageReduction
        me.inertia = Infinity;
        me.isInvulnerable = false
        me.frictionAir = 0.01
        me.restitution = 1
        me.friction = 0
        me.collisionFilter.mask = cat.bullet | cat.player | cat.body | cat.map | cat.mob
        Matter.Body.setVelocity(me, { x: 10 * (Math.random() - 0.5), y: 10 * (Math.random() - 0.5) });
        me.seePlayer.recall = 1;
        // spawn.shield(me, x, y, 1);
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4 //0.75,0.5,0.25
                this.fireCount = 60 + simulation.difficulty * 1.5
                this.isInvulnerable = true
                this.damageReduction = 0
            }
        };
        if (isSpawnBossPowerUp) me.onDeath = function () { powerUps.spawnBossPowerUp(this.position.x, this.position.y) };
        me.cycle = 0
        me.nextHealthThreshold = 0.75
        me.fireCount = 0

        me.do = function () {
            me.seePlayer.recall = 1
            //maintain speed //faster in the vertical to help avoid repeating patterns
            if (this.speed < 0.01) {
                const unit = Vector.sub(player.position, this.position)
                Matter.Body.setVelocity(this, Vector.mult(Vector.normalise(unit), 0.1));
            } else {
                if (Math.abs(this.velocity.y) < 15 * this.speedScale) Matter.Body.setVelocity(this, { x: this.velocity.x, y: this.velocity.y * 1.03 });
                if (Math.abs(this.velocity.x) < 11 * this.speedScale) Matter.Body.setVelocity(this, { x: this.velocity.x * 1.03, y: this.velocity.y });
            }

            if (this.isPhaseInvulnerable) {
                this.fireCount--
                if (this.fireCount < 0) {
                    this.isInvulnerable = false
                    this.damageReduction = this.startingDamageReduction
                }

                if (this.mass > 10) Matter.Body.scale(this, 0.99, 0.99);

                // for (let i = 0; i < 1; i++) {
                const velocity = Vector.rotate(Vector.mult(Vector.normalise(this.velocity), -5 - 10 * Math.random()), 0.5 * (Math.random() - 0.5))
                spawn.bounceBullet(this.position.x, this.position.y, velocity)
                // }
                this.drawPhaseOutline()
            } else if (this.mass < 100) {
                Matter.Body.scale(this, 1.01, 1.01); //grow back to normal size
            }

            this.checkStatus();
            //horizontal attraction
            // const xMag = 0.0005
            // if (player.position.x > this.position.x + 200) {
            //     this.force.x += xMag * this.mass;
            // } else if (player.position.x < this.position.x - 200) {
            //     this.force.x -= xMag * this.mass;
            // }
        };
    },
    laserScanBoss(x, y, radius = 80, isSpawnBossPowerUp = true) {
        let me = mobs.spawn(x, y, 0, radius, "rgb(255,255,255)") // "rgb(201,202,225)");
        Matter.Body.rotate(me, 2 * Math.PI * Math.random());
        me.isBoss = true;
        me.speedScale = spawn.fasterBoss(1.2) //how fast it bounces around
        me.isReactorBoss = true;
        Matter.Body.setDensity(me, 0.003); //normal is 0.001
        me.damageReduction = 0.25
        me.startingDamageReduction = me.damageReduction
        me.inertia = Infinity;
        me.isInvulnerable = false
        me.frictionAir = 0.01
        me.restitution = 1
        me.friction = 0
        me.collisionFilter.mask = cat.bullet | cat.player | cat.body | cat.map | cat.mob
        Matter.Body.setVelocity(me, { x: 10 * (Math.random() - 0.5), y: 10 * (Math.random() - 0.5) });
        me.seePlayer.recall = 1;
        // spawn.shield(me, x, y, 1);
        me.lasers = []
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 5) / 5
                this.invulnerableCount = 180
                this.isInvulnerable = true
                this.damageReduction = 0

                // for (let i = 0; i < 3; i++) {
                //     const unit = Vector.rotate({ x: 1, y: 0 }, Math.random() * 6.28)
                //     const where = Vector.add(this.position, Vector.mult(unit, radius))
                //     spawn.seeker(where.x, where.y, this.tier);
                // }

                //find bounds for vertical laser
                const top = vertexCollision(this.position, { x: this.position.x, y: this.position.y - 3000 }, [map]);
                const bottom = vertexCollision(this.position, { x: this.position.x, y: this.position.y + 3000 }, [map]);
                this.lasers.push(level.laser({ x: this.position.x, y: top.y }, { x: this.position.x, y: bottom.y }))

                //find bounds for horizontal laser
                const left = vertexCollision(this.position, { x: this.position.x - 3000, y: this.position.y }, [map]);
                const right = vertexCollision(this.position, { x: this.position.x + 3000, y: this.position.y }, [map]);
                this.lasers.push(level.laser({ x: left.x, y: this.position.y }, { x: right.x, y: this.position.y }))

                spawn.seeker(this.position.x, top.y, this.tier);
                spawn.seeker(this.position.x, bottom.y, this.tier);
                spawn.seeker(left.x, this.position.y, this.tier);
                spawn.seeker(right.x, this.position.y, this.tier);
            }
        };
        if (isSpawnBossPowerUp) me.onDeath = function () { powerUps.spawnBossPowerUp(this.position.x, this.position.y) };
        me.cycle = 0
        me.nextHealthThreshold = 0.8
        me.invulnerableCount = 0

        me.do = function () {
            me.seePlayer.recall = 1
            //maintain speed //faster in the vertical to help avoid repeating patterns
            if (this.speed < 0.01) {
                const unit = Vector.sub(player.position, this.position)
                Matter.Body.setVelocity(this, Vector.mult(Vector.normalise(unit), 0.1));
            } else {
                if (Math.abs(this.velocity.y) < 15 * this.speedScale) Matter.Body.setVelocity(this, { x: this.velocity.x, y: this.velocity.y * 1.03 });
                if (Math.abs(this.velocity.x) < 11 * this.speedScale) Matter.Body.setVelocity(this, { x: this.velocity.x * 1.03, y: this.velocity.y });
            }

            if (this.isPhaseInvulnerable) {
                this.invulnerableCount--
                if (this.invulnerableCount < 0) {
                    this.isInvulnerable = false
                    this.damageReduction = this.startingDamageReduction
                }
                this.drawPhaseOutline()
            } else if (this.mass < 100) {
                Matter.Body.scale(this, 1.01, 1.01); //grow back to normal size
            }

            this.checkStatus();

            for (let i = 0; i < this.lasers.length; i++) {
                this.lasers[i].motionQuery()
            }
        };
    },
    timeBoss(x, y, radius = 50, isSpawnBossPowerUp = true) {
        let me = mobs.spawn(x, y, 0, radius, `hsl(0, 100%, 50%)`) // "rgb(201,202,225)");
        Matter.Body.rotate(me, 2 * Math.PI * Math.random());
        me.isBoss = true;
        me.speedScale = spawn.fasterBoss(1.2) //how fast it bounces around
        me.isReactorBoss = true;
        me.inertia = Infinity;
        me.frictionAir = 0.01
        me.restitution = 1
        me.friction = 0
        me.collisionFilter.mask = cat.bullet | cat.player | cat.body | cat.map | cat.mob
        Matter.Body.setVelocity(me, { x: 10 * (Math.random() - 0.5), y: 10 * (Math.random() - 0.5) });
        me.seePlayer.recall = 1;
        // for (let i = 0; i < 4; i++) spawn.spawnOrbitals(me, radius + 25, 1)
        for (let i = 0, len = 2 + 0.3 * Math.sqrt(simulation.difficulty); i < len; i++) spawn.spawnOrbitals(me, radius + 10 + 10 * i, 1);
        // me.skipRate = 1 + Math.floor(simulation.difficulty*0.02)
        // spawn.shield(me, x, y, 1);
        Matter.Body.setDensity(me, 0.001); //normal is 0.001
        me.damageReduction = 0.1
        me.startingDamageReduction = me.damageReduction
        me.isInvulnerable = false
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4 //0.75,0.5,0.25
                this.invulnerableCount = 420 + simulation.difficulty * 5 //how long does invulnerable time last
                this.isInvulnerable = true
                this.damageReduction = 0
            }
        };
        me.onDeath = function () {
            if (isSpawnBossPowerUp) powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            simulation.nextStep(() => { simulation.timePlayerSkip(60) });
        };

        me.cycle = Math.floor(360 * Math.random())
        me.nextHealthThreshold = 0.75
        me.invulnerableCount = 0

        me.do = function () {
            this.cycle++
            this.fill = `hsl(${this.cycle * 0.5}, 100%, 80%)`;
            // this.fill = `hsl(${270 + 50*Math.sin(this.cycle*0.02)}, 100%, 60%)`;
            this.seePlayer.recall = 1
            //maintain speed //faster in the vertical to help avoid repeating patterns
            if (this.speed < 0.01) {
                const unit = Vector.sub(player.position, this.position)
                Matter.Body.setVelocity(this, Vector.mult(Vector.normalise(unit), 0.1));
            } else {
                if (Math.abs(this.velocity.y) < 10 * this.speedScale) Matter.Body.setVelocity(this, { x: this.velocity.x, y: this.velocity.y * 1.02 });
                if (Math.abs(this.velocity.x) < 7 * this.speedScale) Matter.Body.setVelocity(this, { x: this.velocity.x * 1.02, y: this.velocity.y });
            }

            if (this.isPhaseInvulnerable) {
                this.invulnerableCount--
                if (this.invulnerableCount < 0) {
                    this.isInvulnerable = false
                    this.damageReduction = this.startingDamageReduction
                }
                //time dilation
                if (!simulation.isTimeSkipping) {
                    simulation.nextStep(() => {
                        simulation.timePlayerSkip(2)
                        m.walk_cycle += m.flipLegs * m.Vx //makes the legs look like they are moving fast
                    });

                    //draw invulnerable
                    ctx.beginPath();
                    let vertices = this.vertices;
                    ctx.moveTo(vertices[0].x, vertices[0].y);
                    for (let j = 1; j < vertices.length; j++) ctx.lineTo(vertices[j].x, vertices[j].y);
                    ctx.lineTo(vertices[0].x, vertices[0].y);
                    ctx.lineWidth = 15 + 6 * Math.random();
                    ctx.strokeStyle = `rgba(255,255,255,${0.5 + 0.2 * Math.random()})`;
                    ctx.stroke();
                }
            }

            this.checkStatus();
            //horizontal attraction
            // const xMag = 0.0005
            // if (player.position.x > this.position.x + 200) {
            //     this.force.x += xMag * this.mass;
            // } else if (player.position.x < this.position.x - 200) {
            //     this.force.x -= xMag * this.mass;
            // }
        };
    },
    bounceBullet(x, y, velocity = { x: 0, y: 0 }, radius = 11, sides = 6) {
        let me = mobs.spawn(x, y, sides, radius, "rgb(255,0,155)");
        me.stroke = "transparent";
        Matter.Body.setDensity(me, 0.00001); //normal is 0.001
        me.timeLeft = 300 + Math.floor(120 * Math.random())
        me.inertia = Infinity;
        me.damageReduction = 1
        me.frictionAir = 0
        me.friction = 0
        me.restitution = 1
        me.collisionFilter.category = cat.mobBullet;
        me.collisionFilter.mask = cat.bullet | cat.player | cat.body | cat.map | cat.mob

        me.leaveBody = false;
        me.isDropPowerUp = false;
        me.isBadTarget = true;
        me.isMobBullet = true;
        me.onHit = function () {
            this.explode(this.mass * 12);
        };
        me.do = function () {
            this.timeLimit();
        };
        Matter.Body.setVelocity(me, velocity);
    },
    mineBoss(x, y, radius = 120, isSpawnBossPowerUp = true) {
        let me = mobs.spawn(x, y, 0, radius, "rgba(255,255,255,0.5)") // "rgb(201,202,225)");
        me.isBoss = true;
        me.speedScale = spawn.fasterBoss(1.2) //how fast it bounces around
        me.mineRate = Math.round(15 * spawn.fasterBoss(0.6)) //cycles between mines, a whole number for the % check
        me.isReactorBoss = true;
        Matter.Body.setDensity(me, 0.001); //normal is 0.001
        me.damageReduction = 0.056
        me.nextHealthThreshold = 0.75

        me.cycle = 0
        me.inertia = Infinity;
        me.frictionAir = 0.01
        me.restitution = 1
        me.friction = 0
        me.collisionFilter.mask = cat.bullet | cat.player | cat.body | cat.map | cat.mob
        me.explodeRange = 400
        Matter.Body.setVelocity(me, { x: 10 * (Math.random() - 0.5), y: 10 * (Math.random() - 0.5) });
        me.seePlayer.recall = 1;
        // spawn.shield(me, x, y, 1);
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4
                mobs.statusInvincible(this, 60 + simulation.difficulty * 1.5)

                for (let i = 0, len = mob.length; i < len; ++i) { //trigger nearby mines
                    if (mob[i].isMine && Vector.magnitude(Vector.sub(this.position, mob[i].position)) < this.explodeRange) mob[i].isExploding = true
                }
                simulation.drawList.push({
                    x: this.position.x,
                    y: this.position.y,
                    radius: this.explodeRange,
                    color: "rgba(255,25,0,0.6)",
                    time: simulation.drawTime * 2
                });

            }
        };
        me.onDeath = function () {
            if (isSpawnBossPowerUp) powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            for (let i = 0, len = mob.length; i < len; ++i) { //trigger nearby mines
                if (mob[i].isMine && Vector.magnitude(Vector.sub(this.position, mob[i].position)) < this.explodeRange) mob[i].isExploding = true
            }
        };
        me.do = function () {
            me.seePlayer.recall = 1
            //maintain speed //faster in the vertical to help avoid repeating patterns
            if (this.speed < 0.01) {
                const unit = Vector.sub(player.position, this.position)
                Matter.Body.setVelocity(this, Vector.mult(Vector.normalise(unit), 0.1));
            } else {
                if (Math.abs(this.velocity.y) < 10 * this.speedScale) {
                    Matter.Body.setVelocity(this, { x: this.velocity.x, y: this.velocity.y * 1.03 });
                }
                if (Math.abs(this.velocity.x) < 7 * this.speedScale) {
                    Matter.Body.setVelocity(this, { x: this.velocity.x * 1.03, y: this.velocity.y });
                }
            }

            this.checkStatus();
            if (!(simulation.cycle % this.mineRate) && mob.length < 360 * (localSettings.isHideHUD ? 0.5 : 1)) spawn.mine(this.position.x, this.position.y)
        };
    },
    mine(x, y) {
        let me = mobs.spawn(x, y, 8, 10, "rgb(255, 255, 255)"); //"rgb(100,170,150)" //"rgb(61, 125, 121)"
        me.stroke = "transparent";
        Matter.Body.setDensity(me, 0.0001); //normal is 0.001
        // Matter.Body.setStatic(me, true); //make static  (disables taking damage)
        me.frictionAir = 1
        me.damageReduction = 2
        me.collisionFilter.mask = cat.bullet //| cat.body
        // me.collisionFilter.category = cat.mobBullet;
        // me.collisionFilter.mask = cat.bullet | cat.body // | cat.player
        me.isMine = true
        me.leaveBody = false;
        me.isDropPowerUp = false;
        me.isBadTarget = true;
        me.isMobBullet = true;
        me.isUnstable = true; //dies when blocked
        me.explodeRange = 210 + 140 * Math.random()
        me.isExploding = false
        me.countDown = 3 + Math.ceil(4 * Math.random())
        me.isInvulnerable = true //not actually invulnerable, just prevents block + ice-9 interaction

        // me.onHit = function() {
        //     this.isExploding = true
        // };
        // me.onDamage = function() {
        //     this.health = 1
        //     this.isExploding = true
        // };
        me.do = function () {
            this.checkStatus();

            if (Matter.Query.collides(this, [player]).length > 0 && !(m.isCloak && tech.isIntangible) && m.immuneCycle < m.cycle) this.isExploding = true

            if (this.isExploding) {
                if (this.countDown-- < 0) { //explode
                    this.death();
                    //hit player
                    if (Vector.magnitude(Vector.sub(this.position, player.position)) < this.explodeRange && m.immuneCycle < m.cycle) {
                        m.takeDamage(0.02 * this.damageScale() * (tech.isRadioactiveResistance ? 0.2 : 1));
                        m.energy -= 0.2 * (tech.isRadioactiveResistance ? 0.2 : 1)
                        if (m.energy < 0) m.energy = 0
                    }
                    // mob[i].isInvulnerable = false //make mineBoss not invulnerable ?
                    const range = this.explodeRange + 50 //mines get a slightly larger range to explode
                    for (let i = 0, len = mob.length; i < len; ++i) {
                        if (mob[i].alive && Vector.magnitude(Vector.sub(this.position, mob[i].position)) < range) {
                            if (mob[i].isMine) mob[i].isExploding = true //explode other mines
                        }
                    }
                    simulation.drawList.push({
                        x: this.position.x,
                        y: this.position.y,
                        radius: this.explodeRange,
                        color: "rgba(80,220,190,0.45)",
                        time: 16
                    });
                }
            }
        };
    },
    trainBoss(x, y, radius = 50, isSpawnBossPowerUp = true) {
        let me = mobs.spawn(x, y, 0, radius, "rgba(255,0,155,1)") // "rgb(201,202,225)");
        me.isBoss = true;
        Matter.Body.setDensity(me, 0.015); //normal is 0.001
        me.damageReduction = 1
        me.startingDamageReduction = me.damageReduction
        me.isInvulnerable = false
        me.nextHealthThreshold = 0.75
        me.invulnerableCount = 0

        me.seeAtDistance2 = 4000000; //2000 distance
        me.memory = 240
        me.cycle = 0
        me.speedScale = spawn.fasterBoss(1.2) //faster mobs changes its speed near the player, not its catch up speed, which is already close to the most it can go and still follow the track
        me.accelMag = 0.023 * me.speedScale //can't follow track above 1.1
        me.frictionAir = 1
        me.restitution = 1
        me.friction = 0
        me.collisionFilter.mask = cat.bullet //| cat.player | cat.body | cat.map | cat.mob
        me.seePlayer.recall = 1;
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4
                this.invulnerableCount = 50 + simulation.difficultyMode * 10
                this.isInvulnerable = true
                this.damageReduction = 0
                for (let i = 0, len = mob.length; i < len; ++i) { //trigger old mines
                    if (mob[i].isMine) mob[i].isExploding = true
                }
                this.ammo = 15 + simulation.difficultyMode * 6 + level.levelsCleared
            }
        };

        me.ammo = 20 + simulation.difficultyMode * 8 + level.levelsCleared * 2
        me.onDeath = function () {
            if (isSpawnBossPowerUp) powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            for (let i = 0, len = mob.length; i < len; ++i) { //trigger nearby mines
                if (mob[i].isMine && Vector.magnitude(Vector.sub(this.position, mob[i].position)) < this.explodeRange) mob[i].isExploding = true
            }
            if (level.levelsCleared > 6)
                for (let i = 0; i < 20; i++) {
                    const velocity = Vector.rotate(Vector.mult(Vector.normalise(this.velocity), -5 - 10 * Math.random()), 0.5 * (Math.random() - 0.5))
                    spawn.bounceBullet(this.position.x, this.position.y, velocity)
                }
        };
        me.trackIndex = 0
        //this track is specific to the corridor level,  overwrite this for different levels
        me.track = [
            { x: -2750, y: 925 },
            { x: -2250, y: 925 },
            { x: -1750, y: 925 },
            { x: -1250, y: 925 },
            { x: -751, y: 925 },
            { x: -313.25, y: 925 },
            { x: 124.5, y: 925 },
            { x: 562.25, y: 925 },
            { x: 1000, y: 925 },
            { x: 1453.4, y: 925 },
            { x: 1906.8, y: 925 },
            { x: 2360.2, y: 925 },
            { x: 2813.6, y: 925 },
            { x: 3267, y: 925 },
            { x: 3500, y: 650 },
            { x: 3501, y: 266.67 },
            { x: 3502, y: -116.67 },
            { x: 3503, y: -500 },
            { x: 4000, y: -500 },
            { x: 4500, y: -500 },
            { x: 5000, y: -500 },
            { x: 5500, y: -500 },
            { x: 6000, y: -500 },
            { x: 6500, y: -500 },
            { x: 7000, y: -500 },
            { x: 7500, y: -500 },
            { x: 8000, y: -500 },
            { x: 8500, y: -500 },
            { x: 9000, y: -500 },
            { x: 9500, y: -500 },
            { x: 10000, y: -500 },
            { x: 10500, y: -500 },
            { x: 11000, y: -500 },
            { x: 11440, y: -500 },
            { x: 11880, y: -500 },
            { x: 12320, y: -500 },
            { x: 12760, y: -500 },
            { x: 13200, y: -500 },
            { x: 12843.67, y: -675 },
            { x: 12487.33, y: -850 },
            { x: 12131, y: -1025 },
            { x: 11638, y: -1025 },
            { x: 11145, y: -1025 },
            { x: 10739.33, y: -1083.33 },
            { x: 10333.67, y: -1141.67 },
            { x: 9928, y: -1200 },
            { x: 9471, y: -1200 },
            { x: 9014, y: -1200 },
            { x: 8557, y: -1200 },
            { x: 8100, y: -1200 },
            { x: 7950, y: -1412.5 },
            { x: 7800, y: -1625 },
            { x: 7350, y: -1625 },
            { x: 6900, y: -1625 },
            { x: 6450, y: -1625 },
            { x: 6000, y: -1625 },
            { x: 5500, y: -1625 },
            { x: 5000, y: -1625 },
            { x: 4500, y: -1625 },
            { x: 4000, y: -1625 },
            { x: 3500, y: -1625 },
            { x: 3000, y: -1625 },
            { x: 2500, y: -1625 },
            { x: 2000, y: -1625 },
            { x: 1500, y: -1625 },
            { x: 1000, y: -1625 },
            { x: 500, y: -1625 },
            { x: 0, y: -1625 },
            { x: -500, y: -1625 },
            { x: -1000, y: -1625 },
            { x: -1440, y: -1625 },
            { x: -1880, y: -1625 },
            { x: -2320, y: -1625 },
            { x: -2760, y: -1625 },
            { x: -3200, y: -1625 },
            { x: -3200, y: -1200 },
            { x: -3200, y: -775 },
            { x: -3200, y: -350 },
            { x: -3200, y: 75 },
            { x: -3200, y: 500 },
            { x: -3200, y: 925 }
        ]

        Matter.Body.setPosition(me, me.track[me.trackIndex])
        me.do = function () {

            //move towards next coordinate
            const where = this.track[this.trackIndex]
            const sub = Vector.sub(where, this.position)
            const force = Vector.mult(Vector.normalise(sub), this.accelMag * this.mass)
            this.force.x += force.x;
            this.force.y += force.y;
            //check if close to next coordinate
            if (Vector.magnitude(sub) < 20) {
                this.trackIndex++
                if (this.trackIndex === this.track.length) this.trackIndex = 0
            }
            //draw tracks
            let index = this.trackIndex - 2
            if (index < 0) index = this.track.length - 1
            ctx.beginPath();
            ctx.moveTo(this.track[index].x, this.track[index].y);
            for (let i = 0; i < 5; i++) {
                index++
                if (index > this.track.length - 1) index = 0
                ctx.lineTo(this.track[index].x, this.track[index].y);
            }
            ctx.lineWidth = 5
            ctx.strokeStyle = "rgba(255,0,155,1)"
            ctx.stroke();

            index = this.trackIndex - 2
            if (index < 0) index = this.track.length - 1
            ctx.beginPath();
            ctx.arc(this.track[index].x, this.track[index].y, 7, 0, 2 * Math.PI);
            ctx.fillStyle = "rgba(255,0,155,1)"
            ctx.fill();
            for (let i = 0; i < 5; i++) {
                index++
                if (index > this.track.length - 1) index = 0
                ctx.beginPath();
                ctx.arc(this.track[index].x, this.track[index].y, 7, 0, 2 * Math.PI);
                ctx.fill();
            }
            //player vision
            const isNear = this.distanceToPlayer2() < this.seeAtDistance2 //2000
            me.accelMag = isNear ? 0.023 * this.speedScale : 0.1 //close to player go slow, far go fast, can't follow track above 1.1
            if (isNear && !Matter.Query.rayAny(map, this.position, this.playerPosRandomY()) && !m.isCloak) {
                this.foundPlayer();
            } else if (this.seePlayer.recall && !(simulation.cycle % this.seePlayerFreq)) { //forget over memory cycles when it can't see the player, near or far
                this.lostPlayer();
            }
            if (this.isPhaseInvulnerable) {
                this.invulnerableCount--
                if (this.invulnerableCount < 0) {
                    this.isInvulnerable = false
                    this.damageReduction = this.startingDamageReduction
                }
                this.drawPhaseOutline()
                //drop mines while invulnerable
                if (!(simulation.cycle % 12) && mob.length < 360 * (localSettings.isHideHUD ? 0.5 : 1) && level.levelsCleared > 5) {
                    // spawn.freezeGrenade(this.position.x, this.position.y, null, 60, 100 + 20 * simulation.difficultyMode);
                    spawn.mine(this.position.x, this.position.y)
                }
            } else if (this.seePlayer.recall && isNear && this.ammo && !(simulation.cycle % 7)) { //only fires near the player, so it doesn't spend ammo while it still remembers them from far away
                // console.log(this.seePlayer.recall)
                this.ammo--
                // const velocity = Vector.rotate(Vector.mult(Vector.normalise(this.velocity), -5 - 10 * Math.random()), 0.5 * (Math.random() - 0.5))
                const v = 8 + Math.floor(4 * Math.random()) + simulation.difficultyMode
                const sub = Vector.sub(m.pos, this.position)
                const fireDir = Vector.rotate(Vector.mult(Vector.normalise(sub), v), 0.12 * (Math.random() - 0.5))
                spawn.bounceBullet(this.position.x, this.position.y, Vector.add(fireDir, Vector.mult(this.velocity, 0.4)))
            }
            this.checkStatus();
        };
    },
    trainBoss2(x, y, radius = 50, isSpawnBossPowerUp = true) {
        let me = mobs.spawn(x, y, 0, radius, "rgba(255, 255, 0, 1)") // "rgb(201,202,225)");
        me.isBoss = true;
        Matter.Body.setDensity(me, 0.015); //normal is 0.001
        me.damageReduction = 1
        me.startingDamageReduction = me.damageReduction
        me.isInvulnerable = false
        me.nextHealthThreshold = 0.75
        me.invulnerableCount = 0

        me.seeAtDistance2 = 4000000; //2000 distance
        me.memory = 240
        me.cycle = 0
        me.speedScale = spawn.fasterBoss(1.2) //faster mobs changes its speed near the player, not its catch up speed, which is already close to the most it can go and still follow the track
        me.accelMag = 0.03 * me.speedScale //can't follow track above 1.1
        me.frictionAir = 1
        me.restitution = 1
        me.friction = 0
        me.collisionFilter.mask = cat.bullet //| cat.player | cat.body | cat.map | cat.mob
        me.seePlayer.recall = 1;
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4
                this.invulnerableCount = 45 + simulation.difficultyMode * 6
                this.isInvulnerable = true
                this.damageReduction = 0
                for (let i = 0, len = mob.length; i < len; ++i) { //trigger old mines
                    if (mob[i].isMine) mob[i].isExploding = true
                }
                this.ammo = 15 + simulation.difficultyMode * 6 + level.levelsCleared
            }
        };
        me.ammo = 20 + simulation.difficultyMode * 8 + level.levelsCleared * 2
        me.onDeath = function () {
            if (isSpawnBossPowerUp) powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        me.trackIndex = 0
        //this track is specific to the corridor level,  overwrite this for different levels
        me.track = [
            { x: -3200, y: 925 },
            { x: -3200, y: 500 },
            { x: -3200, y: 75 },
            { x: -3200, y: -350 },
            { x: -3200, y: -775 },
            { x: -3200, y: -1200 },
            { x: -3200, y: -1625 },
            { x: -2760, y: -1625 },
            { x: -2320, y: -1625 },
            { x: -1880, y: -1625 },
            { x: -1440, y: -1625 },
            { x: -1000, y: -1625 },
            { x: -500, y: -1625 },
            { x: 0, y: -1625 },
            { x: 500, y: -1625 },
            { x: 1000, y: -1625 },
            { x: 1500, y: -1625 },
            { x: 2000, y: -1625 },
            { x: 2500, y: -1625 },
            { x: 3000, y: -1625 },
            { x: 3500, y: -1625 },
            { x: 4000, y: -1625 },
            { x: 4500, y: -1625 },
            { x: 5000, y: -1625 },
            { x: 5500, y: -1625 },
            { x: 6000, y: -1625 },
            { x: 6450, y: -1625 },
            { x: 6900, y: -1625 },
            { x: 7350, y: -1625 },
            { x: 7800, y: -1625 },
            { x: 7950, y: -1412.5 },
            { x: 8100, y: -1200 },
            { x: 8557, y: -1200 },
            { x: 9014, y: -1200 },
            { x: 9471, y: -1200 },
            { x: 9928, y: -1200 },
            { x: 10333.67, y: -1141.67 },
            { x: 10739.33, y: -1083.33 },
            { x: 11145, y: -1025 },
            { x: 11638, y: -1025 },
            { x: 12131, y: -1025 },
            { x: 12487.33, y: -850 },
            { x: 12843.67, y: -675 },
            { x: 13200, y: -500 },
            { x: 12760, y: -500 },
            { x: 12320, y: -500 },
            { x: 11880, y: -500 },
            { x: 11440, y: -500 },
            { x: 11000, y: -500 },
            { x: 10500, y: -500 },
            { x: 10000, y: -500 },
            { x: 9500, y: -500 },
            { x: 9000, y: -500 },
            { x: 8500, y: -500 },
            { x: 8000, y: -500 },
            { x: 7500, y: -500 },
            { x: 7000, y: -500 },
            { x: 6500, y: -500 },
            { x: 6000, y: -500 },
            { x: 5500, y: -500 },
            { x: 5000, y: -500 },
            { x: 4500, y: -500 },
            { x: 4000, y: -500 },
            { x: 3503, y: -500 },
            { x: 3502, y: -116.67 },
            { x: 3501, y: 266.67 },
            { x: 3500, y: 650 },
            { x: 3267, y: 925 },
            { x: 2813.6, y: 925 },
            { x: 2360.2, y: 925 },
            { x: 1906.8, y: 925 },
            { x: 1453.4, y: 925 },
            { x: 1000, y: 925 },
            { x: 562.25, y: 925 },
            { x: 124.5, y: 925 },
            { x: -313.25, y: 925 },
            { x: -751, y: 925 },
            { x: -1250, y: 925 },
            { x: -1750, y: 925 },
            { x: -2250, y: 925 },
            { x: -2750, y: 925 }
        ];
        me.smoothAngle = 0

        Matter.Body.setPosition(me, me.track[me.trackIndex])
        me.do = function () {
            //move towards next coordinate
            const where = this.track[this.trackIndex]
            const sub = Vector.sub(where, this.position)
            const force = Vector.mult(Vector.normalise(sub), this.accelMag * this.mass)
            this.force.x += force.x;
            this.force.y += force.y;
            //check if close to next coordinate
            if (Vector.magnitude(sub) < 20) {
                this.trackIndex++
                if (this.trackIndex === this.track.length) this.trackIndex = 0
            }
            //draw tracks
            let index = this.trackIndex - 3
            // if (index < 0) index = this.track.length - 1
            // ctx.beginPath();
            // ctx.moveTo(this.track[index].x, this.track[index].y);
            // for (let i = 0; i < 5; i++) {
            //     index++
            //     if (index > this.track.length - 1) index = 0
            //     ctx.lineTo(this.track[index].x, this.track[index].y);
            // }
            // ctx.lineWidth = 5
            // ctx.strokeStyle = "#fff"
            // ctx.stroke();

            index = this.trackIndex - 3
            if (index < 0) index = this.track.length - 1
            ctx.beginPath();
            ctx.arc(this.track[index].x, this.track[index].y, 7, 0, 2 * Math.PI);
            ctx.fillStyle = "#fff"
            ctx.fill();
            for (let i = 0; i < 7; i++) {
                index++
                if (index > this.track.length - 1) index = 0
                ctx.beginPath();
                ctx.arc(this.track[index].x, this.track[index].y, 7, 0, 2 * Math.PI);
                ctx.fill();
            }
            //player vision
            const isNear = this.distanceToPlayer2() < this.seeAtDistance2 //2000
            me.accelMag = isNear ? 0.03 * this.speedScale : 0.1 //close to player go slow, far go fast, can't follow track above 1.1
            if (isNear && !Matter.Query.rayAny(map, this.position, this.playerPosRandomY()) && !m.isCloak) {
                this.foundPlayer();
            } else if (this.seePlayer.recall && !(simulation.cycle % this.seePlayerFreq)) { //forget over memory cycles when it can't see the player, near or far
                this.lostPlayer();
            }
            if (!this.isStunned) {
                if (!this.isSlowed) {
                    this.count++
                }

                //find the final and initial points, then find the angle between them to use to aim the lasers
                let isResetAngle = false
                index = this.trackIndex - 3
                if (index < 0) index = this.track.length - 1
                const startPos = this.track[index]
                for (let i = 0; i < 6; i++) {
                    index++
                    if (index > this.track.length - 1) {
                        index = 0
                        isResetAngle = true
                    }
                }
                const a = Vector.angle(startPos, this.track[index])
                this.smoothAngle = 0.9 * this.smoothAngle + 0.1 * a
                if (isResetAngle) this.smoothAngle = a

                ctx.beginPath();
                index = this.trackIndex - 3
                if (index < 0) index = this.track.length - 1
                for (let i = 0; i < 8; i++) {
                    let dist = Vector.magnitude(Vector.sub(this.position, this.track[index]))
                    dist = 0.4 * Math.ceil(1300 - dist, 0)
                    if (dist > 10) {
                        this.laserArray(this.track[index], this.smoothAngle + Math.PI / 2, dist);
                        this.laserArray(this.track[index], this.smoothAngle - Math.PI / 2, dist);
                    }
                    index++
                    if (index > this.track.length - 1) index = 0
                }

                // this.phase += 0.002
                // this.laserArray(this.position, this.phase);
                // this.laserArray(this.position, this.phase + Math.PI);
                // this.laserArray(this.position, this.phase + Math.PI / 2);
                // this.laserArray(this.position, this.phase + 3 * Math.PI / 2);

                ctx.strokeStyle = "rgba(255, 255, 0, 1)";
                ctx.lineWidth = 3;
                ctx.setLineDash([70 + 300 * Math.random(), 55 * Math.random()]);
                ctx.stroke(); // Draw it
                ctx.setLineDash([]);
                ctx.lineWidth = 40;
                ctx.strokeStyle = "rgba(255, 255, 0, 0.15)";
                ctx.stroke(); // Draw it
            }
            if (this.isPhaseInvulnerable) {
                this.invulnerableCount--
                if (this.invulnerableCount < 0) {
                    this.isInvulnerable = false
                    this.damageReduction = this.startingDamageReduction
                }
                // this.phase += 0.008
                this.drawPhaseOutline()
                //drop mines while invulnerable
                const delay = Math.round(Math.max(12, 150 - 11 * simulation.difficultyMode - 3 * level.levelsCleared)) //a whole number for the % check, difficultyMode can end in .5
                if (!(simulation.cycle % delay) && mob.length < (360 * (localSettings.isHideHUD ? 0.5 : 1))) {
                    index = this.trackIndex - 3
                    if (index < 0) index = this.track.length - 1
                    for (let i = 0; i < 6; i++) {
                        index++
                        if (index > this.track.length - 1) index = 0
                        spawn.freezeGrenade(this.track[index].x, this.track[index].y, null, 40, 80 + 20 * simulation.difficultyMode); //freezeGrenade(x, y, tier = null, lifeSpan = 90, pulseRadius = 230 + 10 * tier, size = 3) {
                    }
                    // spawn.mine(this.position.x, this.position.y)
                }
            }
            this.checkStatus();
        };
        me.laserArray = function (where, angle, seeRange = 1000) {
            const look = { x: where.x + seeRange * Math.cos(angle), y: where.y + seeRange * Math.sin(angle) };
            let best = vertexCollision(where, look, m.isCloak ? [map, body] : [map, body, [playerBody, playerHead]]);

            if (best.who && (best.who === playerBody || best.who === playerHead) && m.immuneCycle < m.cycle) {
                m.immuneCycle = m.cycle + m.collisionImmuneCycles + 30; //player is immune to damage for an extra second
                const dmg = 0.06 * this.damageScale();
                m.takeDamage(dmg);
                simulation.drawList.push({
                    x: best.x,
                    y: best.y,
                    radius: dmg * 1500,
                    color: "rgba(80,0,255,0.5)",
                    time: 20
                });
                // this.blind(180)
            }
            //draw beam
            if (best.dist2 === Infinity) best = look;
            ctx.moveTo(where.x, where.y);
            ctx.lineTo(best.x, best.y);
        }
    },
    slashBoss(x, y, radius = 80) {
        let me = mobs.spawn(x, y, 5, radius, "rgb(201,202,225)");
        me.tier = 1
        Matter.Body.rotate(me, 2 * Math.PI * Math.random());
        me.isBoss = true;
        me.damageReduction = 0.11
        me.startingDamageReduction = me.damageReduction
        me.isInvulnerable = false
        me.frictionAir = 0.02
        me.accelMag = 0.0006 * spawn.fasterBoss(1.2)
        me.collisionFilter.mask = cat.bullet | cat.player | cat.body | cat.map
        me.memory = 240;
        me.seePlayerFreq = 20
        me.lockedOn = null;
        me.torqueMagnitude = 0.00024 * me.inertia * (Math.random() > 0.5 ? -1 : 1);
        me.delay = 150 * spawn.fasterBoss(0.6);
        me.cd = 0;
        me.swordRadius = 50;
        me.swordVertex = 1
        me.swordRadiusMax = 900 + 20 * simulation.difficulty;
        me.swordRadiusGrowRate = me.swordRadiusMax * (0.005 + 0.0003 * simulation.difficulty)
        me.isSlashing = false;
        me.swordDamage = 0.07 * me.damageScale()
        me.laserAngle = 3 * Math.PI / 5
        const seeDistance2 = 200000
        spawn.shield(me, x, y);
        me.onDamage = function () { };
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar1()
            this.seePlayerByHistory(40);
            this.attraction();
            this.checkStatus();
            this.sword() //does various things depending on what stage of the sword swing

            // ctx.beginPath(); //hide map
            // ctx.arc(this.position.x, this.position.y, 3000, 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
            // ctx.fillStyle = "#444";
            // ctx.fill();
        };
        me.swordWaiting = function () {
            if (
                this.seePlayer.recall &&
                this.cd < simulation.cycle &&
                Vector.magnitudeSquared(Vector.sub(this.playerTarget(), this.position)) < seeDistance2 &&
                !Matter.Query.rayAny(map, this.position, this.playerPosRandomY()) &&
                !Matter.Query.rayAny(body, this.position, this.playerPosRandomY())
            ) {
                //find vertex farthest away from player
                // let dist = 0
                // for (let i = 0, len = this.vertices.length; i < len; i++) {
                //     const D = Vector.magnitudeSquared(Vector.sub({ x: this.vertices[i].x, y: this.vertices[i].y }, this.playerTarget()))
                //     if (D > dist) {
                //         dist = D
                //         this.swordVertex = i
                //     }
                // }
                // this.laserAngle = this.swordVertex / 5 * 2 * Math.PI + 0.6283

                this.sword = this.swordGrow
                Matter.Body.setVelocity(this, { x: 0, y: 0 });
                Matter.Body.setAngularVelocity(this, 0)
                this.accelMag = 0
                this.damageReduction = 0
                this.isInvulnerable = true
                this.frictionAir = 1
            }
            this.laserSword(this.vertices[this.swordVertex], this.angle + this.laserAngle); //always see the tip of the sword
        }
        me.sword = me.swordWaiting //base function that changes during different aspects of the sword swing
        me.swordGrow = function () {
            this.laserSword(this.vertices[this.swordVertex], this.angle + this.laserAngle);
            this.swordRadius += this.swordRadiusGrowRate
            if (this.swordRadius > this.swordRadiusMax) {
                this.sword = this.swordSlash
                this.spinCount = 0
            }

            this.drawPhaseOutline()
        }
        me.swordSlash = function () {
            this.laserSword(this.vertices[this.swordVertex], this.angle + this.laserAngle);
            this.torque += this.torqueMagnitude;
            this.spinCount++
            if (this.spinCount > 80) {
                this.sword = this.swordWaiting
                this.swordRadius = 50
                this.accelMag = 0.001 * simulation.accelScale * spawn.fasterBoss(1.2);
                this.cd = simulation.cycle + this.delay;
                this.damageReduction = this.startingDamageReduction
                this.isInvulnerable = false
                this.frictionAir = 0.01
            }
            this.drawPhaseOutline()
        }
        me.laserSword = function (where, angle) {

            const look = { x: where.x + this.swordRadius * Math.cos(angle), y: where.y + this.swordRadius * Math.sin(angle) };
            let best = vertexCollision(where, look, [map, body, [playerBody, playerHead]]);

            if (best.who && (best.who === playerBody || best.who === playerHead) && m.immuneCycle < m.cycle) {
                m.immuneCycle = m.cycle + m.collisionImmuneCycles + 60; //player is immune to damage for an extra second
                m.takeDamage(this.swordDamage);
                simulation.drawList.push({
                    x: best.x,
                    y: best.y,
                    radius: this.swordDamage * 1500,
                    color: "rgba(80,0,255,0.5)",
                    time: 20
                });
            }
            if (best.dist2 === Infinity) best = look;
            ctx.beginPath(); //draw beam
            ctx.moveTo(where.x, where.y);
            ctx.lineTo(best.x, best.y);
            ctx.strokeStyle = "rgba(100,100,255,0.1)"; // Purple path
            ctx.lineWidth = 25;
            ctx.stroke();
            ctx.strokeStyle = "rgba(100,100,255,0.5)"; // Purple path
            ctx.lineWidth = 5;
            ctx.setLineDash([70 + 300 * Math.random(), 55 * Math.random()]);
            ctx.stroke(); // Draw it
            ctx.setLineDash([]);
        }
    },
    slasher(x, y, radius = 33 + Math.ceil(Math.random() * 30)) {
        let me = mobs.spawn(x, y, 5, radius, "rgb(201,202,225)");
        me.tier = 1
        Matter.Body.rotate(me, 2 * Math.PI * Math.random());
        me.accelMag = 0.0008 * simulation.accelScale * spawn.fasterMobs(1.2);
        me.torqueMagnitude = 0.00002 * me.inertia * (Math.random() > 0.5 ? -1 : 1);
        me.frictionStatic = 0;
        me.friction = 0;
        me.frictionAir = 0.035;
        me.delay = 120 * simulation.CDScale * spawn.fasterMobs(0.6);
        me.cd = 0;
        me.swordRadius = 0;
        me.swordVertex = 1
        me.swordRadiusMax = 350 + 5 * simulation.difficulty;
        me.swordRadiusGrowRate = me.swordRadiusMax * (0.018 + 0.0006 * simulation.difficulty)
        me.isSlashing = false;
        me.swordDamage = 0.04 * me.damageScale()
        me.laserAngle = 3 * Math.PI / 5
        const seeDistance2 = 200000
        spawn.shield(me, x, y);
        me.onDamage = function () { };
        me.lookTorque = 0.00000175 * (Math.random() > 0.5 ? -1 : 1) //how fast it turns while looking around asleep
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar1()
            this.checkStatus();
            this.seePlayerByLookingAtThenHistory(15);
            this.attraction();
            this.sword() //does various things depending on what stage of the sword swing
        };
        me.swordWaiting = function () {
            if (
                this.seePlayer.recall &&
                this.cd < simulation.cycle &&
                Vector.magnitudeSquared(Vector.sub(this.playerTarget(), this.position)) < seeDistance2 &&
                !Matter.Query.rayAny(map, this.position, this.playerPosRandomY()) &&
                !Matter.Query.rayAny(body, this.position, this.playerPosRandomY())
            ) {
                //find vertex farthest away from player
                let dist = 0
                for (let i = 0, len = this.vertices.length; i < len; i++) {
                    const D = Vector.magnitudeSquared(Vector.sub({ x: this.vertices[i].x, y: this.vertices[i].y }, this.playerTarget()))
                    if (D > dist) {
                        dist = D
                        this.swordVertex = i
                    }
                }
                this.laserAngle = this.swordVertex / 5 * 2 * Math.PI + 0.6283
                this.sword = this.swordGrow
                this.accelMag = 0
            }
        }
        me.sword = me.swordWaiting //base function that changes during different aspects of the sword swing
        me.swordGrow = function () {
            this.laserSword(this.vertices[this.swordVertex], this.angle + this.laserAngle);
            this.swordRadius += this.swordRadiusGrowRate
            if (this.swordRadius > this.swordRadiusMax || this.isStunned) {
                this.sword = this.swordSlash
                this.spinCount = 0
            }
        }
        me.swordSlash = function () {
            this.laserSword(this.vertices[this.swordVertex], this.angle + this.laserAngle);
            this.torque += this.torqueMagnitude;
            this.spinCount++
            if (this.spinCount > 60 || this.isStunned) {
                this.sword = this.swordWaiting
                this.swordRadius = 0
                this.accelMag = 0.001 * simulation.accelScale * spawn.fasterMobs(1.2);
                this.cd = simulation.cycle + this.delay;
            }
        }
    },
    slasher2(x, y, radius = 33 + Math.ceil(Math.random() * 30)) {
        let me = mobs.spawn(x, y, 6, radius, "rgb(180,199,245)");
        me.tier = 2
        Matter.Body.rotate(me, 2 * Math.PI * Math.random());
        me.accelMag = 0.001 * simulation.accelScale * spawn.fasterMobs(1.2);
        me.torqueMagnitude = -0.000012 * me.inertia //* (Math.random() > 0.5 ? -1 : 1);
        me.frictionStatic = 0;
        me.friction = 0;
        me.frictionAir = 0.035;
        me.delay = 140 * simulation.CDScale * spawn.fasterMobs(0.6);
        me.cd = 0;
        me.swordRadius = 0;
        me.swordVertex = 1
        me.swordRadiusMax = 320 + 3.6 * simulation.difficulty;
        me.swordRadiusGrowRate = me.swordRadiusMax * (0.011 + 0.0002 * simulation.difficulty)
        me.isSlashing = false;
        me.swordDamage = 0.03 * me.damageScale()
        me.laserAngle = 3 * Math.PI / 5
        const seeDistance2 = 200000
        spawn.shield(me, x, y);
        me.onDamage = function () { };
        me.lookTorque = 0.00000175 * (Math.random() > 0.5 ? -1 : 1) //how fast it turns while looking around asleep
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar2()
            this.checkStatus();
            this.seePlayerByLookingAtThenHistory(15);
            this.attraction();
            this.sword() //does various things depending on what stage of the sword swing
        };
        me.swordWaiting = function () {
            if (
                this.seePlayer.recall &&
                this.cd < simulation.cycle &&
                Vector.magnitudeSquared(Vector.sub(this.playerTarget(), this.position)) < seeDistance2 &&
                !Matter.Query.rayAny(map, this.position, this.playerPosRandomY()) &&
                !Matter.Query.rayAny(body, this.position, this.playerPosRandomY())
            ) {
                this.laserAngle = -Math.PI / 6
                this.sword = this.swordGrow
                this.accelMag = 0
            }
        }
        me.sword = me.swordWaiting //base function that changes during different aspects of the sword swing
        me.swordGrow = function () {
            this.laserSword(this.vertices[0], this.angle + this.laserAngle);
            this.laserSword(this.vertices[3], this.angle + this.laserAngle + Math.PI);
            this.swordRadius += this.swordRadiusGrowRate
            if (this.swordRadius > this.swordRadiusMax || this.isStunned) {
                this.sword = this.swordSlash
                this.spinCount = 0
            }
        }
        me.swordSlash = function () {
            this.laserSword(this.vertices[0], this.angle + this.laserAngle);
            this.laserSword(this.vertices[3], this.angle + this.laserAngle + Math.PI);

            this.torque += this.torqueMagnitude;
            this.spinCount++
            if (this.spinCount > 100 || this.isStunned) {
                this.sword = this.swordWaiting
                this.swordRadius = 0
                this.accelMag = 0.001 * simulation.accelScale * spawn.fasterMobs(1.2);
                this.cd = simulation.cycle + this.delay;
            }
        }
    },
    slasher3(x, y, radius = 33 + Math.ceil(Math.random() * 30)) {
        const sides = 6
        let me = mobs.spawn(x, y, sides, radius, "rgb(95, 61, 188)");
        me.tier = 3
        Matter.Body.rotate(me, 2 * Math.PI * Math.random());
        Matter.Body.setDensity(me, 0.0012); //normal is 0.001
        me.accelMag = 0.0007 * simulation.accelScale * spawn.fasterMobs(1.2);
        me.frictionStatic = 0;
        me.friction = 0;
        me.frictionAir = 0.02;
        me.delay = 120 * simulation.CDScale * spawn.fasterMobs(0.6);
        me.cd = 0;
        me.cycle = 0;
        me.swordVertex = 1
        me.swordRadiusInitial = radius / 2;
        me.swordRadius = me.swordRadiusInitial;
        me.swordRadiusMax = 800 + 6 * simulation.difficulty;
        me.swordRadiusGrowRateInitial = 1.15
        me.swordRadiusGrowRate = me.swordRadiusGrowRateInitial//me.swordRadiusMax * (0.009 + 0.0002 * simulation.difficulty)
        me.isSlashing = false;
        me.swordDamage = 0.03 * me.damageScale()
        me.laserAngle = 3 * Math.PI / 5
        const seeDistance2 = me.swordRadiusMax * me.swordRadiusMax
        spawn.shield(me, x, y);
        me.onDamage = function () { };
        me.lookTorque = 0.000001 * (Math.random() > 0.5 ? -1 : 1) //how fast it turns while looking around asleep
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar3()
            this.checkStatus();
            this.seePlayerByLookingAtThenHistory(15);
            this.sword() //does various things depending on what stage of the sword swing
        };
        me.swordWaiting = function () {
            this.attraction();
            if (
                this.seePlayer.recall &&
                this.cd < simulation.cycle &&
                Vector.magnitudeSquared(Vector.sub(this.playerTarget(), this.position)) < seeDistance2 &&
                !Matter.Query.rayAny(map, this.position, this.playerPosRandomY()) &&
                !Matter.Query.rayAny(body, this.position, this.playerPosRandomY())
            ) {
                //find vertex closest to the player
                let dist = Infinity
                for (let i = 0, len = this.vertices.length; i < len; i++) {
                    const D = Vector.magnitudeSquared(Vector.sub({ x: this.vertices[i].x, y: this.vertices[i].y }, this.playerTarget()))
                    if (D < dist) {
                        dist = D
                        this.swordVertex = i
                    }
                }
                this.laserAngle = this.swordVertex / sides * 2 * Math.PI + Math.PI / sides
                this.sword = this.swordGrow
                this.cycle = 0
                this.swordRadius = this.swordRadiusInitial
                //slow velocity but don't stop
                Matter.Body.setVelocity(this, Vector.mult(this.velocity, 0.5))
                //set angular velocity to 50%
                // Matter.Body.setAngularVelocity(this, this.angularVelocity * 0.5)
                //gently rotate towards the player with a torque, use cross product to decided clockwise or counterclockwise
                const laserStartVector = Vector.sub(this.position, this.vertices[this.swordVertex])
                const playerVector = Vector.sub(this.position, this.playerTarget())
                const cross = Matter.Vector.cross(laserStartVector, playerVector)
                this.torque = 0.00002 * this.inertia * (cross > 0 ? 1 : -1)
            }
        }
        me.sword = me.swordWaiting //base function that changes during different aspects of the sword swing
        me.swordGrow = function () {
            this.laserSpear(this.vertices[this.swordVertex], this.angle + this.laserAngle);
            Matter.Body.setVelocity(this, Vector.mult(this.velocity, 0.9))
            // this.swordRadius += this.swordRadiusGrowRate
            this.cycle++
            // this.swordRadius = this.swordRadiusMax * Math.sin(this.cycle * 0.03)
            this.swordRadius *= this.swordRadiusGrowRate

            if (this.swordRadius > this.swordRadiusMax) this.swordRadiusGrowRate = 1 / this.swordRadiusGrowRateInitial
            // if (this.swordRadius > this.swordRadiusMax) this.swordRadiusGrowRate = -Math.abs(this.swordRadiusGrowRate)
            if (this.swordRadius < this.swordRadiusInitial || this.isStunned) {
                // this.swordRadiusGrowRate = Math.abs(this.swordRadiusGrowRate)
                this.swordRadiusGrowRate = this.swordRadiusGrowRateInitial
                this.sword = this.swordWaiting
                this.swordRadius = 0
                this.cd = simulation.cycle + this.delay;
            }
        }
        me.spearColor = ["rgba(100,100,255,0.1)", "rgba(100,100,255,0.5)"] //purple
    },
    slasher4(x, y, radius = 40) {
        const sides = 5
        let me = mobs.spawn(x, y, sides, radius, "rgb(100, 100, 100)");
        me.tier = 4
        Matter.Body.setDensity(me, 0.0065); //normal is 0.001
        me.accelMag = 0.0004 * simulation.accelScale * spawn.fasterMobs(1.2);
        me.frictionStatic = 0;
        me.friction = 0;
        me.frictionAir = 0.02;
        me.delay = 110 * simulation.CDScale * spawn.fasterMobs(0.6);
        me.cd = 0;
        me.cycle = 0;
        me.swordVertex = 1
        me.swordRadiusInitial = radius / 2;
        me.swordRadius = me.swordRadiusInitial;
        me.swordRadiusMax = 600
        me.swordRadiusGrowRateInitial = 1.05
        me.swordRadiusGrowRate = me.swordRadiusGrowRateInitial//me.swordRadiusMax * (0.009 + 0.0002 * simulation.difficulty)
        me.isSlashing = false;
        me.swordDamage = 0.06 * me.damageScale()
        me.laserAngle = 3 * Math.PI / 5
        const seeDistance2 = me.swordRadiusMax * me.swordRadiusMax
        spawn.shield(me, x, y);
        me.onDamage = function () { };
        me.lookTorque = 0.000001 * (Math.random() > 0.5 ? -1 : 1) //how fast it turns while looking around asleep
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar4()
            this.checkStatus();
            this.seePlayerByLookingAtThenHistory(25);
            this.sword() //does various things depending on what stage of the sword swing
        };
        me.swordWaiting = function () {
            this.attraction();
            if (
                this.seePlayer.recall &&
                this.cd < simulation.cycle &&
                Vector.magnitudeSquared(Vector.sub(this.playerTarget(), this.position)) < seeDistance2 &&
                !Matter.Query.rayAny(map, this.position, this.playerPosRandomY()) &&
                !Matter.Query.rayAny(body, this.position, this.playerPosRandomY())
            ) {
                //find vertex closest to the player
                let dist = Infinity
                for (let i = 0, len = this.vertices.length; i < len; i++) {
                    const D = Vector.magnitudeSquared(Vector.sub({ x: this.vertices[i].x, y: this.vertices[i].y }, this.playerTarget()))
                    if (D < dist) {
                        dist = D
                        this.swordVertex = i
                    }
                }
                this.laserAngle = this.swordVertex / sides * 2 * Math.PI + Math.PI / sides
                this.sword = this.swordGrow
                this.cycle = 0
                this.swordRadius = this.swordRadiusInitial
                //slow velocity but don't stop
                Matter.Body.setVelocity(this, Vector.mult(this.velocity, 0.7))
                //set angular velocity to 50%
                // Matter.Body.setAngularVelocity(this, this.angularVelocity * 0.5)
                //gently rotate towards the player with a torque, use cross product to decided clockwise or counterclockwise
                const laserStartVector = Vector.sub(this.position, this.vertices[this.swordVertex])
                const playerVector = Vector.sub(this.position, this.playerTarget())
                const cross = Matter.Vector.cross(laserStartVector, playerVector)
                this.torque = 0.00002 * this.inertia * (cross > 0 ? 1 : -1)
            }
        }
        me.sword = me.swordWaiting //base function that changes during different aspects of the sword swing
        me.swordGrow = function () {

            this.laserSpear(this.vertices[this.swordVertex], this.angle + this.laserAngle);

            const vertex1 = this.swordVertex === 0 ? this.vertices.length - 1 : this.swordVertex - 1
            this.laserSpear(this.vertices[vertex1], this.angle + this.laserAngle - 0.2);

            const vertex2 = this.swordVertex === this.vertices.length - 1 ? 0 : this.swordVertex + 1
            this.laserSpear(this.vertices[vertex2], this.angle + this.laserAngle + 0.2);

            Matter.Body.setVelocity(this, Vector.mult(this.velocity, 0.98))
            // this.swordRadius += this.swordRadiusGrowRate
            this.cycle++
            // this.swordRadius = this.swordRadiusMax * Math.sin(this.cycle * 0.03)
            this.swordRadius *= this.swordRadiusGrowRate

            if (this.swordRadius > this.swordRadiusMax) this.swordRadiusGrowRate = 1 / this.swordRadiusGrowRateInitial
            // if (this.swordRadius > this.swordRadiusMax) this.swordRadiusGrowRate = -Math.abs(this.swordRadiusGrowRate)
            if (this.swordRadius < this.swordRadiusInitial || this.isStunned) {
                // this.swordRadiusGrowRate = Math.abs(this.swordRadiusGrowRate)
                this.swordRadiusGrowRate = this.swordRadiusGrowRateInitial
                this.sword = this.swordWaiting
                this.swordRadius = 0
                this.cd = simulation.cycle + this.delay;
            }
        }
        me.spearColor = ["rgba(0, 162, 255, 0.1)", "rgba(0, 162, 255, 0.5)"] //blue
    },
    slasher5(x, y, radius = 45) {
        const sides = 6
        let me = mobs.spawn(x, y, sides, radius, "rgb(255, 255, 255)");
        me.tier = 4
        Matter.Body.setDensity(me, 0.009); //normal is 0.001
        me.accelMag = 0.0006 * spawn.fasterMobs(1.2)
        me.frictionStatic = 0;
        me.friction = 0;
        me.frictionAir = 0.04;
        me.swordDamage = 0.06 * me.damageScale()
        spawn.shield(me, x, y);
        me.onDamage = function () { };
        const loopSpeed = 1 / spawn.fasterMobs(0.6) //how fast the spears grow and shrink, each loop takes 0.6x the time with faster mobs, 1.2x without
        me.swords = [
            { index: 0, long: 0, cycle: 262 },
            // { index: 2, long: 0, cycle: 157 },
            { index: 4, long: 0, cycle: 52 },
        ]
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar4()
            this.checkStatus();
            if (!this.isStunned) {
                this.seePlayerByLookingAtThenHistory(40);
                this.attraction()
                this.torque = 0.0000004 * this.inertia
                const mag = 350
                for (let i = 0, len = this.swords.length; i < len; i++) {
                    this.swords[i].cycle += loopSpeed
                    this.swords[i].long = mag * Math.sin(this.swords[i].cycle * 0.007)
                    if (this.swords[i].long < 1) {
                        this.swords[i].cycle = 0
                        this.swords[i].index++
                        if (this.swords[i].index > sides - 1) this.swords[i].index = 0
                    }
                    // this.laserSpear(this.vertices[this.swords[i].index], this.angle + this.swords[i].index / sides * 2 * Math.PI + Math.PI / sides, Math.max(10, this.swords[i].long));
                    this.laserSpear(this.vertices[this.swords[i].index], this.angle + this.swords[i].index / sides * 2 * Math.PI + Math.PI / sides, Math.max(10, this.swords[i].long));
                }
            }

        };
        me.laserSpear = function (where, angle, radius) {
            const look = { x: where.x + radius * Math.cos(angle), y: where.y + radius * Math.sin(angle) };
            let best = vertexCollision(where, look, [map, body, [playerBody, playerHead]]);

            if (best.who && (best.who === playerBody || best.who === playerHead)) {
                if (m.immuneCycle < m.cycle) {
                    m.immuneCycle = m.cycle + m.collisionImmuneCycles + 60; //player is immune to damage for an extra second
                    m.takeDamage(this.swordDamage);
                    simulation.drawList.push({ //add dmg to draw queue
                        x: best.x,
                        y: best.y,
                        radius: this.swordDamage * 1500,
                        color: "rgba(255, 255, 255, 0.9)",
                        time: 20
                    });
                }
            }
            if (best.dist2 === Infinity) best = look;
            ctx.beginPath(); //draw beam
            ctx.moveTo(where.x, where.y);
            ctx.lineTo(best.x, best.y);
            ctx.strokeStyle = "rgba(255, 255, 255, 0.2)"; // Purple path
            ctx.lineWidth = 25;
            ctx.stroke();
            ctx.strokeStyle = "rgba(255, 255, 255, 1)"; // Purple path
            ctx.lineWidth = 3;
            ctx.setLineDash([70 + 300 * Math.random(), 55 * Math.random()]);
            ctx.stroke(); // Draw it
            ctx.setLineDash([]);
        }
    },
    spiker(x, y, radius = 35 + Math.ceil(Math.random() * 30)) {
        const sides = 6

        let me = mobs.spawn(x, y, sides, radius, "rgb(0,200,180)");
        Matter.Body.setDensity(me, 0.0015); //normal is 0.001
        me.accelMag = 0.05;
        me.g = 0.0032; //required if using this.gravity
        me.frictionAir = 0.01;
        me.friction = 1
        me.frictionStatic = 1
        me.restitution = 0;
        me.delay = 120 * simulation.CDScale;
        me.randomHopFrequency = 200 + Math.floor(Math.random() * 150);
        me.randomHopCD = simulation.cycle + me.randomHopFrequency;
        me.cd = 0;
        me.cycle = 0;
        me.swordVertex = 1
        me.swordRadiusInitial = radius / 2;
        me.swordRadius = me.swordRadiusInitial;
        me.swordRadiusMax = 800 + 6 * simulation.difficulty;
        me.swordRadiusGrowRateInitial = 1.08
        me.swordRadiusGrowRate = me.swordRadiusGrowRateInitial//me.swordRadiusMax * (0.009 + 0.0002 * simulation.difficulty)
        me.isSlashing = false;
        me.swordDamage = 0.03 * me.damageScale()
        me.laserAngle = 3 * Math.PI / 5
        const seeDistance2 = me.swordRadiusMax * me.swordRadiusMax

        Matter.Body.rotate(me, Math.random() * Math.PI);
        spawn.shield(me, x, y);
        me.do = function () {
            this.gravity();
            this.seePlayerCheck();
            this.checkStatus();
            if (this.seePlayer.recall) {
                if (this.cd < simulation.cycle && (Matter.Query.collides(this, map).length || Matter.Query.collides(this, body).length)) {
                    this.cd = simulation.cycle + this.delay;
                    const forceMag = (this.accelMag + this.accelMag * Math.random()) * this.mass;
                    const angle = Math.atan2(this.seePlayer.position.y - this.position.y, this.seePlayer.position.x - this.position.x);
                    this.force.x += forceMag * Math.cos(angle);
                    this.force.y += forceMag * Math.sin(angle) - (Math.random() * 0.06 + 0.1) * this.mass; //antigravity
                }
            } else {
                //randomly hob if not aware of player
                if (this.randomHopCD < simulation.cycle && (Matter.Query.collides(this, map).length || Matter.Query.collides(this, body).length)) {
                    this.randomHopCD = simulation.cycle + this.randomHopFrequency;
                    //slowly change randomHopFrequency after each hop
                    this.randomHopFrequency = Math.max(100, this.randomHopFrequency + (0.5 - Math.random()) * 200);
                    const forceMag = (this.accelMag + this.accelMag * Math.random()) * this.mass * (0.1 + Math.random() * 0.3);
                    const angle = -Math.PI / 2 + (Math.random() - 0.5) * Math.PI;
                    this.force.x += forceMag * Math.cos(angle);
                    this.force.y += forceMag * Math.sin(angle) - 0.07 * this.mass; //antigravity
                }
            }
            this.sword() //does various things depending on what stage of the sword swing
        };
        me.swordWaiting = function () {
            if (
                this.seePlayer.recall &&
                this.cd < simulation.cycle &&
                Vector.magnitudeSquared(Vector.sub(this.playerTarget(), this.position)) < seeDistance2 &&
                !Matter.Query.rayAny(map, this.position, this.playerPosRandomY()) &&
                !Matter.Query.rayAny(body, this.position, this.playerPosRandomY())
            ) {
                //find vertex closest to the player
                let dist = Infinity
                for (let i = 0, len = this.vertices.length; i < len; i++) {
                    const D = Vector.magnitudeSquared(Vector.sub({ x: this.vertices[i].x, y: this.vertices[i].y }, this.playerTarget()))
                    if (D < dist) {
                        dist = D
                        this.swordVertex = i
                    }
                }
                this.laserAngle = this.swordVertex / sides * 2 * Math.PI + Math.PI / sides
                this.sword = this.swordGrow
                this.cycle = 0
                this.swordRadius = this.swordRadiusInitial
                //slow velocity but don't stop
                Matter.Body.setVelocity(this, Vector.mult(this.velocity, 0.5))
                //set angular velocity to 50%
                // Matter.Body.setAngularVelocity(this, this.angularVelocity * 0.5)
                //gently rotate towards the player with a torque, use cross product to decided clockwise or counterclockwise
                const laserStartVector = Vector.sub(this.position, this.vertices[this.swordVertex])
                const playerVector = Vector.sub(this.position, this.playerTarget())
                const cross = Matter.Vector.cross(laserStartVector, playerVector)
                this.torque = 0.00002 * this.inertia * (cross > 0 ? 1 : -1)
            }
        }
        me.sword = me.swordWaiting //base function that changes during different aspects of the sword swing
        me.swordGrow = function () {
            this.laserSpear(this.vertices[this.swordVertex], this.angle + this.laserAngle);
            Matter.Body.setVelocity(this, Vector.mult(this.velocity, 0.9))
            // this.swordRadius += this.swordRadiusGrowRate
            this.cycle++
            // this.swordRadius = this.swordRadiusMax * Math.sin(this.cycle * 0.03)
            this.swordRadius *= this.swordRadiusGrowRate

            if (this.swordRadius > this.swordRadiusMax) this.swordRadiusGrowRate = 1 / this.swordRadiusGrowRateInitial
            // if (this.swordRadius > this.swordRadiusMax) this.swordRadiusGrowRate = -Math.abs(this.swordRadiusGrowRate)
            if (this.swordRadius < this.swordRadiusInitial || this.isStunned) {
                // this.swordRadiusGrowRate = Math.abs(this.swordRadiusGrowRate)
                this.swordRadiusGrowRate = this.swordRadiusGrowRateInitial
                this.sword = this.swordWaiting
                this.swordRadius = 0
                this.cd = simulation.cycle + this.delay;
            }
        }
        me.spearColor = ["rgba(100,100,255,0.1)", "rgba(100,100,255,0.5)"] //purple
    },
    sneakBoss(x, y, radius = 70) {
        let me = mobs.spawn(x, y, 5, radius, "transparent");
        me.tier = 2
        Matter.Body.setDensity(me, 0.001); //extra dense //normal is 0.001 //makes effective life much larger
        me.isBoss = true;
        me.damageReduction = 0.17

        me.accelMag = 0.0017 * Math.sqrt(simulation.accelScale) * spawn.fasterBoss(1.2);
        me.frictionAir = 0.01;
        me.g = 0.0001; //required if using this.gravity
        me.stroke = "transparent"; //used for drawSneaker
        me.alpha = 1; //used in drawSneaker
        me.isCloaked = true; //used in drawSneaker
        me.isBadTarget = true;
        me.collisionFilter.mask = cat.map | cat.body | cat.bullet | cat.mob //can't touch player
        me.memory = 30;
        me.vanishesLeft = 3
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            for (let i = 0; i < 2; i++) spawn.sneaker(this.position.x + 10 * Math.random(), this.position.y + 10 * Math.random())
        };
        me.onDamage = function () {
            if (this.vanishesLeft > 0 && this.health < 0.1) { //if health is below 10% teleport to a random spot on player history, heal, and cloak
                this.vanishesLeft--

                for (let i = 0; i < 8; i++) { //flash screen to hide vanish 
                    simulation.drawList.push({
                        x: this.position.x,
                        y: this.position.y,
                        radius: 5000,
                        color: `rgba(0, 0, 0,${1 - 0.1 * i})`,
                        time: (i + 2) * 4
                    });
                }
                //teleport to near the end of player history
                const index = Math.floor((m.history.length - 1) * (0.66 + 0.2 * Math.random()))
                let history = m.history[(simulation.cycle - index) % 600]
                Matter.Body.setPosition(this, history.position)
                Matter.Body.setVelocity(this, { x: 0, y: 0 });

                this.damageReduction = 0 //immune to harm for the rest of this game cycle
                this.seePlayer.recall = 0
                this.cloak();
                this.health = 1;
                for (let i = 0; i < 2; i++) spawn.sneaker(this.position.x + 10 * Math.random(), this.position.y + 10 * Math.random())
            }
        };
        me.cloak = function () {
            if (!this.isCloaked) { //stealth
                this.alpha = 0;
                this.isCloaked = true;
                this.isBadTarget = true;
                this.collisionFilter.mask = cat.map | cat.body | cat.bullet | cat.mob //can't touch player
                this.damageReduction = 0.04
            }
        }
        me.deCloak = function () {
            if (this.isCloaked) {
                this.damageReduction = 0.4
                this.isCloaked = false;
                this.isBadTarget = false;
                this.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet | cat.mob; //can touch player
            }
        }
        me.do = function () {
            if (this.damageReduction === 0) {
                this.damageReduction = 0.04
                let i = this.status.length //clear bad status effects
                while (i--) {
                    if (this.status[i].type === "stun" || this.status[i].type === "dot") this.status.splice(i, 1);
                }
                this.isStunned = false;
            }
            this.gravity();
            this.seePlayerByPath(55);
            this.checkStatus();
            if (this.alpha > 0.8) this.pathAttraction();
            //draw
            if (this.seePlayer.recall) {
                if (this.alpha < 1) this.alpha += 0.005 + 0.003 / simulation.CDScale;
            } else {
                if (this.alpha > 0) this.alpha -= 0.04;
            }
            if (this.alpha > 0) {
                if (this.alpha > 0.7) {
                    if (this.seePlayer.recall) this.healthBar2()
                    this.deCloak()
                }
                //draw body
                ctx.beginPath();
                const vertices = this.vertices;
                ctx.moveTo(vertices[0].x, vertices[0].y);
                for (let j = 1, len = vertices.length; j < len; ++j) ctx.lineTo(vertices[j].x, vertices[j].y);
                ctx.lineTo(vertices[0].x, vertices[0].y);
                ctx.fillStyle = `rgba(0,0,0,${this.alpha * this.alpha})`;
                ctx.fill();
            } else {
                this.cloak()
            }
        };
    },
    sneaker(x, y, radius = 15 + Math.ceil(Math.random() * 10)) {
        let me = mobs.spawn(x, y, 5, radius, "transparent");
        me.tier = 3
        Matter.Body.setDensity(me, 0.0012); //normal is 0.001 //makes effective life much larger
        me.accelMag = 0.001 * Math.sqrt(simulation.accelScale) * spawn.fasterMobs(1.2);
        me.frictionAir = 0.01;
        me.g = 0.0002; //required if using this.gravity
        me.stroke = "transparent"; //used for drawSneaker
        me.alpha = 1; //used in drawSneaker
        me.isNotCloaked = false; //used in drawSneaker
        me.isBadTarget = true;
        me.collisionFilter.mask = cat.map | cat.body | cat.bullet | cat.mob //can't touch player
        me.memory = 240;
        me.isVanished = false;
        // spawn.shield(me, x, y);  //makes it too hard to stealth

        me.onDamage = function () { this.sneakVanish() };
        me.do = function () {
            this.sneakRecover()
            this.gravity();
            this.seePlayerByPath(25);
            this.checkStatus();
            this.pathAttraction();
            //draw
            this.sneakDraw(() => { if (this.seePlayer.recall) this.healthBar3() })
        };
    },
    sneakyStriker(x, y, radius = 35) {
        let me = mobs.spawn(x, y, 7, radius, "transparent");
        me.tier = 4
        Matter.Body.setDensity(me, 0.0045); //normal is 0.001
        me.accelMag = 0.0008 * spawn.fasterMobs(1.2)
        me.frictionAir = 0.01;
        me.g = 0.0002; //required if using this.gravity
        me.stroke = "transparent"; //used for drawSneaker
        me.alpha = 1; //used in drawSneaker
        me.isNotCloaked = false; //used in drawSneaker
        me.isBadTarget = true;
        me.collisionFilter.mask = cat.map | cat.body | cat.bullet | cat.mob //can't touch player
        me.memory = 180;
        me.isVanished = false;

        me.delay = 40 * spawn.fasterMobs(0.6);
        me.cd = Infinity;
        me.strikeRange = 500

        me.onDamage = function () {
            this.cd = simulation.cycle + this.delay;

            this.sneakVanish()
        };
        me.do = function () {
            this.sneakRecover()
            this.gravity();
            if (!(simulation.cycle % this.seePlayerFreq)) {
                if (!Matter.Query.rayAny(map, this.position, this.playerPosRandomY()) && !m.isCloak) {
                    this.foundPlayer();
                } else if (this.seePlayer.recall) {
                    this.lostPlayer();
                    if (!m.isCloak) {
                        for (let i = 0; i < 20; i++) { //if lost player lock onto a player location in history
                            let history = m.history[(simulation.cycle - 10 * i) % 600]
                            if (!Matter.Query.rayAny(map, this.position, history.position)) {
                                this.seePlayer.recall = this.memory + Math.round(this.memory * Math.random()); //cycles before mob falls a sleep
                                this.seePlayer.position.x = history.position.x;
                                this.seePlayer.position.y = history.position.y;
                                this.seePlayer.yes = true;
                                if (this.cd === Infinity) this.cd = simulation.cycle + this.delay * 0.7;
                                break
                            }
                        }
                        if (!this.seePlayer.yes) this.cd = Infinity
                    }
                }
            }
            this.checkStatus();
            this.attraction();
            //draw
            this.sneakDraw(() => {
                if (this.seePlayer.recall) this.healthBar4()
                if (this.seePlayer.recall) {
                    if (this.cd === Infinity) this.cd = simulation.cycle + this.delay * 0.7;
                    const dist = Vector.sub(this.seePlayer.position, this.position);
                    const distMagFinal = Vector.magnitude(dist) - 10 - radius
                    if (distMagFinal > 250) {
                        if (!this.drawStrikeCharge(Math.min(20, this.delay * 0.6), charge => `rgba(0,0,0,${0.3 + 0.5 * charge})`) && this.cd < simulation.cycle) { //strike toward the player
                            this.cd = simulation.cycle + this.delay;
                            ctx.beginPath();
                            ctx.moveTo(this.position.x, this.position.y);
                            let strikeMag = Math.min(distMagFinal - 10 - radius, this.strikeRange)
                            Matter.Body.translate(this, Vector.mult(Vector.normalise(dist), strikeMag));
                            ctx.lineTo(this.position.x, this.position.y);
                            ctx.lineWidth = radius * 2.2;
                            ctx.strokeStyle = "rgba(0,0,0,0.6)";
                            ctx.stroke();
                            Matter.Body.setVelocity(this, { x: this.velocity.x * 0.4, y: this.velocity.y * 0.4 });
                        }
                    }
                }
            })
        };
    },
    ghoster(x, y, radius = 50 + Math.ceil(Math.random() * 90)) {
        let me = mobs.spawn(x, y, 7, radius, "transparent");
        me.tier = 3
        me.seeAtDistance2 = 500000;
        const speed = spawn.fasterMobs(1.2)
        me.accelMag = (0.0002 + 0.0001 * simulation.accelScale) * speed;
        if (map.length) me.searchTarget = map[Math.floor(Math.random() * (map.length - 1))].position; //required for search
        Matter.Body.setDensity(me, 0.00018); //normal is 0.001
        me.damageReduction = 0.1
        me.stroke = "transparent";
        me.alpha = 1;
        me.isNotCloaked = false;
        me.isBadTarget = true;
        me.collisionFilter.mask = cat.bullet | cat.body
        me.memory = Infinity;
        me.delay = 60
        me.cd = 0;
        me.cycle = 0;
        me.onHit = function () {
            if (this.cd < simulation.cycle) {
                this.cd = simulation.cycle + this.delay;
                //dislodge ammo
                if (b.inventory.length) {
                    let isRemovedAmmo = false
                    const numRemoved = 3
                    for (let j = 0; j < numRemoved; j++) {
                        for (let i = 0; i < b.inventory.length; i++) {
                            const gun = b.guns[b.inventory[i]]
                            if (gun.ammo > 0 && gun.ammo !== Infinity) {
                                gun.ammo -= Math.ceil(1.1 * (Math.random() + Math.random()) * gun.ammoPack)
                                if (gun.ammo < 0) gun.ammo = 0
                                isRemovedAmmo = true
                            }
                        }
                    }
                    if (isRemovedAmmo) {
                        simulation.updateGunHUD();
                        for (let j = 0; j < numRemoved; j++) powerUps.directSpawn(this.position.x + 10 * Math.random(), this.position.y + 10 * Math.random(), "ammo");
                        powerUps.ejectGraphic();
                    }
                }
            }
        };
        me.onDamage = function () {
            if (this.health < 0.8) me.seeAtDistance2 = 2000000;
        }
        me.do = function () {
            this.cycle++
            if (this.speed > 6 * speed) Matter.Body.setVelocity(this, { x: this.velocity.x * 0.8, y: this.velocity.y * 0.8 }); //cap max speed to avoid getting launched by deflection, explosion
            if (this.cycle < 600 || (this.isGatherer && !this.seePlayer.recall && this.cycle < 1800)) { //gatherers stash power ups for 30 seconds before hunting
                this.seePlayerCheckByDistance();
            } else {
                this.alwaysSeePlayer();
            }
            this.checkStatus();
            this.attraction();
            if (!this.idleGather(true)) this.search();
            //draw
            if (this.distanceToPlayer2() < this.seeAtDistance2) {
                if (this.alpha < 1) this.alpha += 0.011 * simulation.CDScale; //near player go solid
            } else if (this.alpha > 0) {
                this.alpha -= 0.05; ///away from player, hide
            }
            if (this.alpha > 0) {
                if (this.alpha > 0.7 && this.seePlayer.recall) {
                    if (this.seePlayer.recall) this.healthBar3()
                    if (!this.isNotCloaked) {
                        this.isNotCloaked = true;
                        this.isBadTarget = false;
                        this.collisionFilter.mask = cat.player | cat.bullet | cat.body
                    }
                }
                //draw body
                ctx.beginPath();
                const vertices = this.vertices;
                ctx.moveTo(vertices[0].x, vertices[0].y);
                for (let j = 1, len = vertices.length; j < len; ++j) ctx.lineTo(vertices[j].x, vertices[j].y);
                ctx.lineTo(vertices[0].x, vertices[0].y);
                ctx.fillStyle = `rgba(255,255,255,${this.alpha * this.alpha})`;
                ctx.fill();
            } else if (this.isNotCloaked) {
                this.isNotCloaked = false;
                this.isBadTarget = true;
                this.collisionFilter.mask = cat.bullet | cat.body; //can't touch player or walls
            }
        };
    },
    bomberBoss(x, y, radius = 88) {
        //boss that drops bombs from above and holds a set distance from player
        let me = mobs.spawn(x, y, 3, radius, "rgba(255,0,200,0.5)");
        me.tier = 3
        me.isBoss = true;
        Matter.Body.setDensity(me, 0.0025 + 0.00009 * Math.sqrt(simulation.difficulty)); //extra dense //normal is 0.001 //makes effective life much larger
        me.stroke = "transparent";
        me.seeAtDistance2 = 1500000;
        me.fireFreq = Math.round((10 + Math.floor(70 * simulation.CDScale)) * spawn.fasterBoss(0.6));
        me.searchTarget = map[Math.floor(Math.random() * (map.length - 1))].position; //required for search
        me.hoverElevation = 460 + (Math.random() - 0.5) * 200; //squared
        me.hoverXOff = (Math.random() - 0.5) * 100;
        me.accelMag = Math.floor(10 * (Math.random() + 4.5)) * 0.00001 * simulation.accelScale * spawn.fasterBoss(1.2);
        me.g = 0.0002; //required if using this.gravity   // gravity called in hoverOverPlayer
        me.frictionStatic = 0;
        me.friction = 0;
        me.frictionAir = 0.01;
        me.memory = Infinity;
        me.collisionFilter.mask = cat.player | cat.bullet | cat.body
        spawn.shield(me, x, y, 1);

        const len = Math.floor(Math.min(15, 3 + Math.sqrt(simulation.difficulty)))
        const speed = (0.007 + 0.003 * Math.random() + 0.004 * Math.sqrt(simulation.difficulty))
        let radiusOrbitals = radius + 125 + 350 * Math.random()
        for (let i = 0; i < len; i++) spawn.orbital(me, radiusOrbitals, i / len * 2 * Math.PI, speed)
        radiusOrbitals = radius + 125 + 350 * Math.random()
        for (let i = 0; i < len; i++) spawn.orbital(me, radiusOrbitals, i / len * 2 * Math.PI, -speed)

        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        me.damageReduction = 0.22
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar3()
            this.seePlayerCheckByDistance();
            this.checkStatus();
            if (this.seePlayer.recall) {
                this.hoverOverPlayer();
                this.search();
            }
            this.bomb();
        };
    },
    shooter(x, y, radius = 25 + Math.ceil(Math.random() * 50)) {
        let me = mobs.spawn(x, y, 3, radius, "rgb(255,100,150)");
        me.tier = 1
        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        me.isVerticesChange = true
        me.memory = 120;
        me.fireFreq = (0.007 + Math.random() * 0.005) / spawn.fasterMobs(0.6); //larger = fire more often
        me.noseLength = 0;
        me.fireAngle = 0;
        me.accelMag = 0.0005 * simulation.accelScale;
        me.frictionStatic = 0;
        me.friction = 0;
        me.frictionAir = 0.05;
        me.lookTorque = 0.0000025 * (Math.random() > 0.5 ? -1 : 1);
        me.fireDir = { x: 0, y: 0 };
        me.onDeath = function () { //helps collisions functions work better after vertex have been changed
            // this.vertices = Matter.Vertices.hull(Matter.Vertices.clockwiseSort(this.vertices))
        }
        spawn.shield(me, x, y);
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar1()
            this.seePlayerByLookingAt();
            this.checkStatus();
            this.fire();
        };
    },
    shooterBoss(x, y, radius = 110, isSpawnBossPowerUp = true) {
        let me = mobs.spawn(x, y, 3, radius, "rgb(255,70,180)");
        me.tier = 1
        spawn.fixInPlace(me, 0.00004, 0.2, 120) //after a delay in case the level gets flipped left right

        me.isBoss = true;
        Matter.Body.setDensity(me, 0.01 + 0.0003 * Math.sqrt(simulation.difficulty)); //extra dense //normal is 0.001 //makes effective life much larger
        me.damageReduction = 0.22

        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        me.isVerticesChange = true
        me.memory = 240;
        me.fireFreq = (0.01 + 0.0005 * Math.min(40, simulation.difficulty)) / spawn.fasterBoss(0.6); //bigger number means more shots per second
        me.noseLength = 0;
        me.fireAngle = 0;
        me.accelMag = 0.005 * simulation.accelScale;
        me.frictionAir = 0.05;
        me.lookTorque = 0.000006 * (Math.random() > 0.5 ? -1 : 1);
        me.fireDir = { x: 0, y: 0 };
        for (let i = 0, len = 3 + 0.5 * Math.sqrt(simulation.difficulty); i < len; i++) spawn.spawnOrbitals(me, radius + 40 + 10 * i, 1);
        me.onDeath = function () {
            if (isSpawnBossPowerUp) powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            // this.vertices = Matter.Vertices.hull(Matter.Vertices.clockwiseSort(this.vertices)) //helps collisions functions work better after vertex have been changed
        };
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar1()
            this.seePlayerByLookingAt();
            this.checkStatus();
            // this.fire();
            const setNoseShape = () => {
                const mag = this.radius + this.radius * this.noseLength;
                this.vertices[1].x = this.position.x + Math.cos(this.angle) * mag;
                this.vertices[1].y = this.position.y + Math.sin(this.angle) * mag;
            };
            //throw a mob/bullet at player
            if (this.seePlayer.recall) {
                //set direction to turn to fire
                if (!(simulation.cycle % this.seePlayerFreq)) {
                    this.fireDir = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));
                    this.fireDir.y -= Math.abs(this.seePlayer.position.x - this.position.x) / 5000; //gives the bullet an arc  //was    / 1600
                }
                //rotate towards fireAngle
                const angle = this.angle + Math.PI / 2;
                const dot = Vector.dot({ x: Math.cos(angle), y: Math.sin(angle) }, this.fireDir)
                // c = Math.cos(angle) * this.fireDir.x + Math.sin(angle) * this.fireDir.y;
                const threshold = 0.1;
                if (dot > threshold) {
                    this.torque += 0.000004 * this.inertia;
                } else if (dot < -threshold) {
                    this.torque -= 0.000004 * this.inertia;
                } else if (this.noseLength > 1.5 && dot > -0.2 && dot < 0.2) {
                    //fire
                    for (let i = 0, len = 2 + 0.07 * simulation.difficulty; i < len; i++) {
                        spawn.bullet(this.vertices[1].x, this.vertices[1].y, this.tier, 10 + Math.ceil(this.radius / 25));
                        const spread = Vector.rotate({ x: Math.sqrt(len) + 4, y: 0 }, 2 * Math.PI * Math.random())
                        const dir = Vector.add(Vector.mult(this.fireDir, 25), spread)
                        Matter.Body.setVelocity(mob[mob.length - 1], dir);
                    }
                    this.noseLength = 0;
                }
                if (this.noseLength < 1.5) this.noseLength += this.fireFreq;
                setNoseShape();
            } else if (this.noseLength > 0.1) {
                this.noseLength -= this.fireFreq / 2;
                setNoseShape();
            }
        };
    },
    zoomerBoss2(x, y, radius = 90) { //floats in place, turning, and fires zoomBullets straight out of its two noses, they zoom along the map after they hit it
        spawn.zoomerBossSetup(x, y, radius, { tier: 2, color: "rgb(255, 165, 50)", healthBar: "healthBar2", density: 0.004, damageReduction: 0.08, fireFreq: 0.011, fireRate: 0.49 })
    },
    zoomerBoss4(x, y, radius = 100) { //fires more often, and its tier 4 bullets fly and zoom faster and last longer
        spawn.zoomerBossSetup(x, y, radius, { tier: 4, color: "rgb(45, 10, 35)", healthBar: "healthBar4", density: 0.004, damageReduction: 0.3, fireFreq: 0.015, fireRate: 0.7 })
    },
    zoomerBossSetup(x, y, radius, o) { //shared by zoomerBoss2 and zoomerBoss4, a diamond that grows noses on two points, then fires a zoomBullet out of each
        const me = mobs.spawn(x, y, 4, radius, o.color);
        me.tier = o.tier
        me.isBoss = true;
        Matter.Body.setVertices(me, Matter.Vertices.rotate(me.vertices, Math.PI / 4, me.position)) //points left, right, up, and down, vertices[3] is the right nose and vertices[1] the left
        me.isVerticesChange = true
        Matter.Body.setDensity(me, o.density); //normal is 0.001
        me.damageReduction = o.damageReduction
        me.startingDamageReduction = me.damageReduction
        me.isInvulnerable = false
        me.nextHealthThreshold = 0.75
        me.invulnerableCount = 0
        spawn.fixInPlace(me, 0.00004, 0.2, 120) //after a delay in case the level gets flipped left right
        me.memory = 240;
        me.frictionAir = 0.05;
        me.fireFreq = o.fireRate * (o.fireFreq + 0.0004 * Math.min(40, simulation.difficulty)) / spawn.fasterBoss(0.6); //bigger number means more shots per second
        me.zoomSpeed = spawn.zoomBulletTier(o.tier).zoomSpeed //how fast its bullets zoom along the map, starts at its tier's and gets faster each phase
        me.noseLength = 0;
        me.spinDirection = Math.random() < 0.5 ? 1 : -1 //which way it slowly turns while it can't see the player
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold && this.alive) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4
                this.isInvulnerable = true
                this.damageReduction = 0
                this.invulnerableCount = 60
                this.zoomSpeed *= 1.3
                this.fireFreq *= 1.15
            }
        };
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        me.setNoses = function () {
            const mag = radius * (1 + this.noseLength)
            const cos = Math.cos(this.angle)
            const sin = Math.sin(this.angle)
            this.vertices[3].x = this.position.x + cos * mag
            this.vertices[3].y = this.position.y + sin * mag
            this.vertices[1].x = this.position.x - cos * mag
            this.vertices[1].y = this.position.y - sin * mag
        }
        me.fireNoses = function () { //one bullet straight out of each nose tip, directly away from its center
            for (const tip of [this.vertices[3], this.vertices[1]]) {
                const dir = Vector.normalise(Vector.sub(tip, this.position))
                spawn.zoomBullet(tip.x, tip.y, this.tier, dir.x < 0 ? -1 : 1, this.zoomSpeed)
                Matter.Body.setVelocity(mob[mob.length - 1], Vector.mult(dir, spawn.zoomBulletTier(this.tier).speed));
            }
        }
        me.nearestNose = function () { //1 for the nose at vertices[3], -1 for the one at vertices[1]
            return Vector.magnitudeSquared(Vector.sub(this.vertices[3], player.position)) < Vector.magnitudeSquared(Vector.sub(this.vertices[1], player.position)) ? 1 : -1
        }
        me.turn = function () { //torque only, so anything that hits it knocks its turning around, frictionAir slows its spin too
            if (this.isStunned) return
            if (this.seePlayer.yes) { //turn the nearest nose toward the player
                const nose = Vector.sub(this.nearestNose() === 1 ? this.vertices[3] : this.vertices[1], this.position)
                const toPlayer = Vector.sub(player.position, this.position)
                const sinOff = Vector.cross(nose, toPlayer) / (Vector.magnitude(nose) * Vector.magnitude(toPlayer) || 1) //the nearest nose is never more than 90 degrees off
                this.torque += (0.00001 * sinOff - 0.00012 * this.angularVelocity) * this.inertia //the extra drag on spinning stops it overshooting
            } else { //spin slowly, about one turn every 27 seconds, where the torque and frictionAir balance out
                const spinSpeed = 2 * Math.PI / 1620 //radians per cycle
                this.torque += this.spinDirection * spinSpeed * this.frictionAir / (simulation.delta * simulation.delta) * this.inertia
            }
        }
        me.fireRing = function () { //when a phase ends, a burst of zoomBullets in every direction
            const count = 10
            const turn = Math.random()
            for (let i = 0; i < count; i++) {
                const angle = 2 * Math.PI * (i + turn) / count
                const dir = { x: Math.cos(angle), y: Math.sin(angle) }
                const side = dir.x === 0 ? 1 : Math.sign(dir.x) //which way it zooms after landing
                spawn.zoomBullet(this.position.x + dir.x * (radius + 20), this.position.y + dir.y * (radius + 20), this.tier, side, this.zoomSpeed)
                Matter.Body.setVelocity(mob[mob.length - 1], Vector.mult(dir, spawn.zoomBulletTier(this.tier).speed));
            }
        }
        me.do = function () {
            if (this.seePlayer.recall) this[o.healthBar]()
            this.seePlayerCheck(); //plain line of sight at any range, no turning or vision cone, it fires on its own anyway
            this.checkStatus();
            if (this.isPhaseInvulnerable) {
                this.invulnerableCount--
                if (this.invulnerableCount < 0) {
                    this.isInvulnerable = false
                    this.damageReduction = this.startingDamageReduction
                    this.fireRing()
                }
                this.drawPhaseOutline()
            }
            this.turn()
            if (this.noseLength < 1.2) { //fires whether or not it sees the player
                if (!this.isStunned) this.noseLength += this.fireFreq
            } else {
                this.fireNoses()
                this.noseLength = 0
            }
            this.setNoses()
        };
    },
    rigidShell(x, y, partsSpec, o = {}) { //glues several convex polygon mobs into one rigid body: 1+ vulnerable segments sharing health on the returned core, plus invulnerable armored segments with the white outline (and optional white fill)
        //partsSpec: [{ verts: [{x, y}, ...], isVulnerable: true/false, fill?, stroke? }, ...]
        //returns the primary vulnerable core with: shellParts, shellVulnerable, shellArmor, shellCenter, shellVel, facing, spin, coreHits, armorHits, stepShell(), placeParts(), layOut(), killShell()
        if (spawn.rigidShellGlueEngine !== engine) { //right after each physics step, so the shell is drawn whole even when a hit pushed one part
            spawn.rigidShellGlueEngine = engine
            Matter.Events.on(engine, "beforeUpdate", () => {
                if (m.isTimeDilated) return
                for (let i = 0; i < mob.length; i++) {
                    if (mob[i].isPushedWhole && mob[i].isShellLaidOut && mob[i].alive) mob[i].sharePush()
                }
            })
            Matter.Events.on(engine, "afterUpdate", () => {
                if (m.isTimeDilated) return
                for (let i = 0; i < mob.length; i++) {
                    if (mob[i].shellParts && mob[i].isShellLaidOut && mob[i].alive) {
                        mob[i].poolMotion(true)
                        mob[i].placeParts()
                        mob[i].shellPooledCycle = simulation.cycle
                    }
                }
            })
        }
        const angle0 = o.angle || 0
        const density = o.density ?? 0.003
        const frictionAir = o.frictionAir ?? 0.01
        const armorFill = o.armorFill ?? "#fff"
        const armorStroke = o.armorStroke ?? "transparent"
        const armorOutlineWidth = o.armorOutlineWidth ?? 13
        const vulnFill = o.fill ?? "rgb(255, 70, 100)"
        const vulnStroke = o.stroke ?? "transparent"
        const mask = o.mask ?? (cat.player | cat.bullet | cat.body | cat.map | cat.mob)
        const shellGroup = Matter.Body.nextGroup(true) //negative group so shell parts ignore each other while colliding with everything else
        const parts = partsSpec.map((spec) => {
            const verts = Matter.Vertices.clockwiseSort(spec.verts)
            const center = Matter.Vertices.centre(verts)
            const rotCenter = angle0 ? Vector.rotate(center, angle0) : center
            const rotVerts = angle0 ? verts.map(v => Vector.rotate(v, angle0)) : verts
            const fill = spec.fill ?? (spec.isVulnerable ? vulnFill : armorFill)
            const part = mobs.spawn(x + rotCenter.x, y + rotCenter.y, 3, 20, fill)
            Matter.Body.setVertices(part, rotVerts)
            Matter.Body.setDensity(part, density)
            part.angle = part.anglePrev = angle0
            part.shellShape = verts.map(v => ({ x: v.x - center.x, y: v.y - center.y })) //local outline around its own center at angle 0
            part.shellRest = center //where its center sits in the shell at angle 0
            part.shellVulnFill = spec.isVulnerable && spec.fill ? spec.fill : vulnFill
            part.shellVulnStroke = spec.isVulnerable && spec.stroke ? spec.stroke : vulnStroke
            part.shellArmorFill = !spec.isVulnerable && spec.fill ? spec.fill : armorFill
            part.shellArmorStroke = !spec.isVulnerable && spec.stroke ? spec.stroke : armorStroke
            part.isShellVulnerable = Boolean(spec.isVulnerable)
            part.isShellArmored = !part.isShellVulnerable
            part.flashCount = 0
            part.radius = 0.75 * Math.max(...part.shellShape.map(v => Math.hypot(v.x, v.y)))
            part.tier = o.tier ?? 1
            part.stroke = spec.stroke ?? (spec.isVulnerable ? vulnStroke : armorStroke)
            part.frictionAir = frictionAir
            part.passesSlowBlocks = true //loose blocks (including any that spawn inside the shell) pass through without wedging in internal seams; fast thrown blocks still hit
            part.collisionFilter.group = shellGroup
            part.collisionFilter.mask = mask
            return part
        })
        const me = parts.find(p => p.isShellVulnerable) || parts[0]
        me.shellParts = parts
        me.shellVulnerable = parts.filter(p => p.isShellVulnerable)
        me.shellArmor = parts.filter(p => p.isShellArmored)
        me.shellCenter = { x, y }
        me.shellVel = { x: 0, y: 0 }
        me.facing = angle0
        me.spin = 0
        me.isShellLaidOut = false
        me.isPushedWhole = Boolean(o.isPushedWhole) //fields that deflect one part push the whole shell, without spinning it
        me.coreHits = 0 //hits on vulnerable segments since last do()
        me.armorHits = 0 //hits on armored segments since last do()
        me.isCheckingOwnStatus = false
        const drawArmorOverlay = function () {
            if (armorOutlineWidth) this.drawPhaseOutline(armorOutlineWidth) //the standard white outline that shows a part can't be hurt
            if (this.flashCount > 0) { //a quick light outline shows the hit did nothing
                this.flashCount--
                ctx.beginPath()
                ctx.moveTo(this.vertices[0].x, this.vertices[0].y)
                for (let j = 1; j < this.vertices.length; j++) ctx.lineTo(this.vertices[j].x, this.vertices[j].y)
                ctx.closePath()
                ctx.lineWidth = 5
                ctx.strokeStyle = "rgba(255,255,255,0.7)"
                ctx.stroke()
            }
        }
        const shellDeflectBullet = function (shot) { //bounce it off the face it came through, called from collisionChecks() in engine.js
            const from = shot.positionPrev //where it was before this step, outside the armor
            let face = null, faceDist = -Infinity
            for (let j = 0; j < this.vertices.length; j++) {
                const start = this.vertices[j]
                const end = this.vertices[(j + 1) % this.vertices.length]
                const along = Vector.normalise(Vector.sub(end, start))
                let normal = { x: along.y, y: -along.x }
                if (Vector.dot(normal, Vector.sub(this.position, start)) > 0) normal = Vector.neg(normal) //point it out of the part
                const dist = Vector.dot(normal, Vector.sub(from, start))
                if (dist > faceDist) {
                    faceDist = dist
                    face = normal
                }
            }
            if (shot.isDrone) {
                Matter.Body.setPosition(shot, from)
                b.droneFlank(shot, face)
            } else {
                const vel = { x: shot.velocity.x, y: shot.velocity.y }
                const into = Vector.dot(vel, face)
                if (into < 0) {
                    const bounce = Vector.mult(Vector.sub(vel, Vector.mult(face, 2 * into)), 0.7)
                    Matter.Body.setPosition(shot, from)
                    Matter.Body.setVelocity(shot, bounce)
                    Matter.Body.setAngle(shot, Math.atan2(bounce.y, bounce.x))
                }
            }
            me.armorHits++
            this.flashCount = 6
        }
        const rawDamage = me.damage
        me.applyShellStatus = function (fn) { //run a status applicator on me even while quadrant 0 is armored, still honoring temporary status immunity
            this.isPhaseInvulnerable = false
            try {
                return fn(this)
            } finally {
                this.isPhaseInvulnerable = this.isShellArmored //the armor can move during fn
            }
        }
        me.applyShellDamage = function (dmg, isBypassShield, where, isCollision) {
            return this.applyShellStatus(core => rawDamage.call(core, dmg, isBypassShield, where, isCollision))
        }
        me.damage = function (dmg, isBypassShield, where, isCollision) {
            if (this.isShellArmored && !this.isCheckingOwnStatus) {
                this.armorHits++
                this.flashCount = 6
                return
            }
            return this.applyShellDamage(dmg, isBypassShield, where, isCollision)
        }
        me.setPartVulnerable = function (part, isVulnerable) { //can toggle any part between vulnerable and armored at runtime
            part.isShellVulnerable = Boolean(isVulnerable)
            part.isShellArmored = !part.isShellVulnerable
            part.isBadTarget = part.isShellArmored
            part.fill = part.isShellVulnerable ? part.shellVulnFill : part.shellArmorFill
            part.stroke = part.isShellVulnerable ? part.shellVulnStroke : part.shellArmorStroke
            part.deflectBullet = part.isShellArmored ? shellDeflectBullet : undefined
            if (part === this) part.isInvulnerable = part.isShellArmored
            this.shellVulnerable = this.shellParts.filter(p => p.isShellVulnerable)
            this.shellArmor = this.shellParts.filter(p => p.isShellArmored)
        }
        for (const part of parts) {
            if (part !== me) {
                part.shellCore = me
                part.isDropPowerUp = false
                part.leaveBody = false
                part.damageScale = () => me.damageScale()
                Object.defineProperties(part, {
                    health: {
                        configurable: true,
                        enumerable: true,
                        get() { return me.health },
                        set(value) { if (!this.isShellArmored) me.health = value },
                    },
                    damageReduction: {
                        configurable: true,
                        enumerable: true,
                        get() { return this.isShellArmored ? 0 : me.damageReduction },
                        set() { },
                    },
                    isInvulnerable: {
                        configurable: true,
                        enumerable: true,
                        get() { return this.isShellArmored || simulation.cycle < me.statusImmuneUntilCycle },
                        set(value) { this.isPhaseInvulnerable = value },
                    },
                })
                part.damage = function (dmg, isBypassShield, where, isCollision) {
                    if (this.isShellArmored) {
                        me.armorHits++
                        this.flashCount = 6
                        return
                    }
                    return me.applyShellDamage(dmg, isBypassShield, where, isCollision)
                }
                part.do = function () {
                    this.checkStatus()
                    if (this.isShellArmored) {
                        drawArmorOverlay.call(this)
                    } else if (simulation.cycle < me.statusImmuneUntilCycle) {
                        this.drawPhaseOutline(armorOutlineWidth)
                    }
                }
            }
            me.setPartVulnerable(part, part.isShellVulnerable)
        }
        me.poolMotion = function (isMeasuringTurn) { //treat the living parts as one rigid body: center of mass, velocity, angle, and spin
            const alive = this.shellParts.filter(p => p.alive)
            let mass = 0, restX = 0, restY = 0, cx = 0, cy = 0, vx = 0, vy = 0
            for (const p of alive) {
                mass += p.mass
                restX += p.mass * p.shellRest.x
                restY += p.mass * p.shellRest.y
                cx += p.mass * p.position.x
                cy += p.mass * p.position.y
                vx += p.mass * (p.position.x - p.positionPrev.x) //the real velocity, collisions change positionPrev but not .velocity
                vy += p.mass * (p.position.y - p.positionPrev.y)
            }
            const rest = { x: restX / mass, y: restY / mass }
            this.shellAlive = alive
            this.shellRestCenter = rest
            this.shellCom = { x: cx / mass, y: cy / mass }
            this.shellVel = { x: vx / mass, y: vy / mass }
            const offset = (p, cos, sin) => { //where a part's center sits from the center of mass
                const lx = p.shellRest.x - rest.x
                const ly = p.shellRest.y - rest.y
                return { x: lx * cos - ly * sin, y: lx * sin + ly * cos }
            }
            if (isMeasuringTurn) {
                let cos = Math.cos(this.facing), sin = Math.sin(this.facing), dot = 0, cross = 0
                for (const p of alive) { //how far the parts turned from where they were put last cycle
                    const q = offset(p, cos, sin)
                    const dx = p.position.x - this.shellCom.x
                    const dy = p.position.y - this.shellCom.y
                    dot += p.mass * (q.x * dx + q.y * dy)
                    cross += p.mass * (q.x * dy - q.y * dx)
                }
                this.facing += Math.atan2(cross, dot)
                cos = Math.cos(this.facing)
                sin = Math.sin(this.facing)
                let momentum = 0, inertia = 0
                for (const p of alive) { //spin is angular momentum over moment of inertia, so an off center hit turns it
                    const r = offset(p, cos, sin)
                    const pvx = p.position.x - p.positionPrev.x - this.shellVel.x
                    const pvy = p.position.y - p.positionPrev.y - this.shellVel.y
                    const ownInertia = Number.isFinite(p.inertia) ? p.inertia : 0
                    momentum += p.mass * (r.x * pvy - r.y * pvx) + ownInertia * (p.angle - p.anglePrev)
                    inertia += p.mass * (r.x * r.x + r.y * r.y) + ownInertia
                }
                this.spin = momentum / inertia
            }
            const cos = Math.cos(this.facing), sin = Math.sin(this.facing)
            this.shellCenter = { x: this.shellCom.x - (rest.x * cos - rest.y * sin), y: this.shellCom.y - (rest.x * sin + rest.y * cos) }
        }
        me.placeParts = function () { //put every part back in the rigid shell, moving and spinning together
            const cos = Math.cos(this.facing), sin = Math.sin(this.facing)
            const rest = this.shellRestCenter
            for (const p of this.shellAlive) {
                const lx = p.shellRest.x - rest.x
                const ly = p.shellRest.y - rest.y
                const rx = lx * cos - ly * sin
                const ry = lx * sin + ly * cos
                Matter.Body.setPosition(p, { x: this.shellCom.x + rx, y: this.shellCom.y + ry })
                Matter.Body.setAngle(p, this.facing)
                Matter.Body.setVelocity(p, { x: this.shellVel.x - this.spin * ry, y: this.shellVel.y + this.spin * rx })
                Matter.Body.setAngularVelocity(p, this.spin)
                p.placedVel = { x: p.velocity.x, y: p.velocity.y }
            }
            if (this.onPlaceParts) this.onPlaceParts(cos, sin)
        }
        me.sharePush = function () { //give the whole shell any velocity a part was given since placeParts()
            let x = 0, y = 0, count = 0
            for (const p of this.shellAlive) {
                const dx = p.velocity.x - p.placedVel.x
                const dy = p.velocity.y - p.placedVel.y
                if (dx || dy) {
                    x += dx
                    y += dy
                    count++
                }
            }
            if (!count) return
            this.shellVel.x += x / count
            this.shellVel.y += y / count
            this.placeParts()
        }
        me.layOut = function () { //on its first cycle, after a level flip might have mirrored it, rebuild the shell at its current orientation
            const ref = this.shellParts.find(p => p !== this)
            if (ref) {
                const restAngle = Math.atan2(ref.shellRest.y - this.shellRest.y, ref.shellRest.x - this.shellRest.x)
                const nowAngle = Math.atan2(ref.position.y - this.position.y, ref.position.x - this.position.x)
                this.facing = nowAngle - restAngle
            }
            for (const p of this.shellParts) {
                Matter.Body.setVertices(p, p.shellShape.map(v => Vector.rotate(v, this.facing)))
                p.angle = p.anglePrev = this.facing
            }
            this.poolMotion(false)
            this.spin = 0
            this.placeParts()
            if (this.onLayOut) this.onLayOut(Math.cos(this.facing), Math.sin(this.facing))
            this.isShellLaidOut = true
        }
        me.stepShell = function () { //call at the start of me.do()
            if (!this.isShellLaidOut) this.layOut()
            this.isCheckingOwnStatus = true
            this.applyShellStatus(core => core.checkStatus()) //status effects like radiation keep going while this part is armored
            this.isCheckingOwnStatus = false
            if (this.isShellArmored) drawArmorOverlay.call(this)
            if (this.shellPooledCycle !== simulation.cycle) this.poolMotion(true)
        }
        me.killShell = function () { //call from me.onDeath() to clean up every other part of the shell
            for (const part of this.shellParts) if (part !== this && part.alive) part.death()
        }
        return me
    },
    stingrayBoss(x, y, radius = 70) { //a 7-sided shell of 7 triangles with a whipping tail, only the back one can be hurt, it drifts fast toward you with low friction, and turns its back away after a hit
        spawn.stingrayBossSetup(x, y, radius, { tier: 1, coreColor: "rgb(255, 70, 100)", healthBar: "healthBar1", density: 0.003, damageReduction: 0.051, turnCycles: 83, accel: 0.07, tailCols: 5 })
    },
    stingrayBoss3(x, y, radius = 80) { //turns faster, accelerates faster, and has a double-length tail
        spawn.stingrayBossSetup(x, y, radius, { tier: 3, coreColor: "rgb(215, 95, 215)", healthBar: "healthBar3", density: 0.003, damageReduction: 0.09, turnCycles: 32, accel: 0.08, tailCols: 10 })
    },
    stingrayBossSetup(x, y, s, o) { //shared by stingrayBoss and stingrayBoss3, s sets the overall scale
        const R = 1.25 * s //outer radius, keeps roughly the same exterior size as before
        const coreHalfAngle = Math.PI / 4 //90 degree vulnerable wedge at the back (-x)
        const armorCount = 6 //6 invulnerable facets + 1 vulnerable facet = 7 outer sides, all meeting at the center
        const armorStep = (2 * Math.PI - 2 * coreHalfAngle) / armorCount
        const pointAt = (r, angle) => ({ x: r * Math.cos(angle), y: r * Math.sin(angle) })
        const partsSpec = [ //outlines around the center when it faces angle 0, the armored prow points at +x and the core sits flush at the back
            { verts: [{ x: 0, y: 0 }, pointAt(R, Math.PI - coreHalfAngle), pointAt(R, Math.PI + coreHalfAngle)], isVulnerable: true },
        ]
        for (let i = 0; i < armorCount; i++) {
            const a0 = -Math.PI + coreHalfAngle + i * armorStep
            const a1 = a0 + armorStep
            partsSpec.push({ verts: [{ x: 0, y: 0 }, pointAt(R, a0), pointAt(R, a1)], isVulnerable: false })
        }
        const me = spawn.rigidShell(x, y, partsSpec, { tier: o.tier, fill: o.coreColor, density: o.density, frictionAir: 0.003 })
        me.isBoss = true
        me.damageReduction = o.damageReduction
        me.memory = 240
        me.flipTarget = null //the angle it's turning to after a hit on its core
        me.flipEndCycle = 0
        const accel = o.accel * spawn.fasterBoss(1.2)
        const turnRate = 1.25 * Math.PI / o.turnCycles //top spin, with speeding up and easing in, a half turn takes about turnCycles
        const turnAccel = turnRate / (0.08 * o.turnCycles)
        const turnEase = 2 * turnRate //spin per radian left to turn, so it eases in over the last half radian
        const passiveSpin = (2 * Math.PI) / 480 //gentle constant torque, ~1 full rotation every 8 seconds when undisturbed
        //double-wide cross-braced invulnerable tail attached to two wide points on the armored prow, resists bending and whips around when the boss spins 180 degrees
        const tailCols = o.tailCols
        const tailRows = 2
        const tailSpacing = 0.55 * s
        const anchorY = 0.85 * tailSpacing //wide offset on the two front prow faces so the base acts like a braced truss instead of a hinge
        const anchorX = R - anchorY * (Math.SQRT2 - 1) //exact point on the 45-degree prow edge
        const tail = []
        for (let row = 0; row < tailRows; row++) {
            const ly = (row - 0.5) * tailSpacing
            for (let col = 0; col < tailCols; col++) {
                const r = (0.23 - 0.08 * (col / (tailCols - 1))) * s
                const lx = R + (col + 0.45) * tailSpacing
                const seg = mobs.spawn(x + lx, y + ly, 6, r, "#fff")
                Matter.Body.setDensity(seg, 0.0003)
                seg.tier = o.tier
                seg.isInvulnerable = true
                seg.damageReduction = 0
                seg.isBadTarget = true
                seg.isDropPowerUp = false
                seg.leaveBody = false
                seg.stroke = "transparent"
                seg.frictionAir = 0.02
                seg.passesSlowBlocks = true //loose blocks don't snag the tail, fast thrown blocks still hit
                seg.collisionFilter.group = me.collisionFilter.group //avoid internal tail-vs-shell seam collisions that can torque the boss; onPlaceParts() keeps the tail outside the shell
                seg.collisionFilter.mask = cat.player | cat.bullet | cat.body | cat.mob | cat.map
                seg.damageScale = () => 0.4 * me.damageScale()
                seg.tailLx = lx
                seg.tailLy = ly
                seg.do = function () {
                    this.checkStatus()
                    this.drawPhaseOutline(7)
                }
                tail.push(seg)
            }
        }
        const linkTail = (a, b, stiffness) => {
            consBB[consBB.length] = Constraint.create({ bodyA: tail[a], bodyB: tail[b], stiffness, damping: 0.03 })
            Composite.add(engine.world, consBB[consBB.length - 1])
        }
        for (let row = 0; row < tailRows; row++) {
            for (let col = 0; col < tailCols; col++) {
                const i = row * tailCols + col
                const stiff = 1.9 - 0.8 * (col / (tailCols - 1)) //stiffer near the thicker base, more flexible toward the tip
                if (col < tailCols - 1) linkTail(i, i + 1, 0.25 * stiff)
                if (row < tailRows - 1) linkTail(i, i + tailCols, 0.25 * stiff)
                if (row < tailRows - 1 && col < tailCols - 1) linkTail(i, i + tailCols + 1, 0.08 * stiff)
                if (row < tailRows - 1 && col > 0) linkTail(i, i + tailCols - 1, 0.08 * stiff)
                if (col < tailCols - 2) linkTail(i, i + 2, 0.12 * stiff)
            }
        }
        me.tailAnchors = []
        const addTailAnchor = (lx, ly, bodyB, stiffness) => {
            const length = Math.hypot(bodyB.tailLx - lx, bodyB.tailLy - ly)
            const c = Constraint.create({ pointA: { x: x + lx, y: y + ly }, bodyB, stiffness, damping: 0.05, length })
            cons[cons.length] = c
            Composite.add(engine.world, c)
            me.tailAnchors.push({ c, lx, ly })
        }
        const topRoot = tail[0], botRoot = tail[tailCols]
        addTailAnchor(anchorX, -anchorY, topRoot, 0.6)
        addTailAnchor(anchorX, anchorY, botRoot, 0.6)
        addTailAnchor(anchorX, -anchorY, botRoot, 0.26)
        addTailAnchor(anchorX, anchorY, topRoot, 0.26)
        addTailAnchor(anchorX, -anchorY, tail[1], 0.22)
        addTailAnchor(anchorX, anchorY, tail[tailCols + 1], 0.22)
        me.stingrayTail = tail
        me.onPlaceParts = function (cos, sin) {
            for (const a of this.tailAnchors) {
                a.c.pointA.x = this.shellCenter.x + a.lx * cos - a.ly * sin
                a.c.pointA.y = this.shellCenter.y + a.lx * sin + a.ly * cos
            }
            //keep every tail segment outside the shell radius so a wall pinch can never trap the tail inside
            const cx = this.shellCenter.x, cy = this.shellCenter.y
            for (const seg of this.stingrayTail) {
                if (!seg.alive) continue
                const dx = seg.position.x - cx
                const dy = seg.position.y - cy
                const dist = Math.hypot(dx, dy)
                const minDist = R + seg.radius + 2
                if (dist < minDist) {
                    const nx = dist > 1 ? dx / dist : cos
                    const ny = dist > 1 ? dy / dist : sin
                    Matter.Body.setPosition(seg, { x: cx + nx * minDist, y: cy + ny * minDist })
                    const inward = seg.velocity.x * nx + seg.velocity.y * ny
                    if (inward < 0) Matter.Body.setVelocity(seg, { x: seg.velocity.x - inward * nx, y: seg.velocity.y - inward * ny })
                }
            }
        }
        me.onLayOut = function (cos, sin) {
            for (const seg of this.stingrayTail) {
                Matter.Body.setPosition(seg, { x: this.shellCenter.x + seg.tailLx * cos - seg.tailLy * sin, y: this.shellCenter.y + seg.tailLx * sin + seg.tailLy * cos })
                Matter.Body.setVelocity(seg, { x: 0, y: 0 })
            }
        }
        me.onDamage = function () {
            if (!this.isCheckingOwnStatus) this.coreHits++ //damage over time from its own status effects has no direction
        };
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.shellCenter.x, this.shellCenter.y)
            this.killShell()
            for (const seg of this.stingrayTail) if (seg.alive) seg.death()
            for (const a of this.tailAnchors) {
                Composite.remove(engine.world, a.c)
                const idx = cons.indexOf(a.c)
                if (idx !== -1) cons.splice(idx, 1)
            }
        };
        me.do = function () {
            this.stepShell()
            this.seePlayerByHistory(60);
            if (this.seePlayer.recall) this[o.healthBar].call({ position: this.shellCenter, radius: 0.9 * R, health: this.health })
            //a hit on the core alone came from one direction, so it turns its back away, explosions and other area damage hit the armor too
            if (this.coreHits && !this.armorHits && this.flipTarget === null) {
                this.flipTarget = this.facing + (this.spin < 0 ? -Math.PI : Math.PI) //keeps turning the way it already spins
                this.flipEndCycle = simulation.cycle + 2 * o.turnCycles
            }
            this.coreHits = 0
            this.armorHits = 0

            const vel = this.shellVel
            let turnBy = null //how far to turn, null lets its spin die down
            if (this.flipTarget !== null) {
                turnBy = this.flipTarget - this.facing
                if ((Math.abs(turnBy) < 0.05 && Math.abs(this.spin) < 0.01) || simulation.cycle > this.flipEndCycle) this.flipTarget = null
            }
            if (this.isStunned) {
                turnBy = null
            } else if (this.seePlayer.recall) { //constant attraction with low air friction, so it builds speed and overshoots in wide arcs
                const dir = Vector.normalise(Vector.sub(this.seePlayer.position, this.shellCenter))
                const push = accel * (this.isSlowed ? 0.5 : 1)
                vel.x += dir.x * push
                vel.y += dir.y * push
            }
            if (this.isSlowed) {
                vel.x *= 0.94
                vel.y *= 0.94
            }
            if (turnBy === null) {
                this.spin = this.spin * 0.96 + (this.isStunned ? 0 : 0.04 * passiveSpin) //gentle passive torque while damping out knocked spins
            } else { //torque toward the angle it wants, limited, so hits still knock it around
                const want = Math.max(-turnRate, Math.min(turnRate, turnBy * turnEase))
                this.spin += Math.max(-turnAccel, Math.min(turnAccel, want - this.spin))
            }
            if (this.isSlowed) this.spin *= 0.9
            this.placeParts()
        };
    },
    zoomBulletTiers: [ //everything about a zoomBullet comes from its tier, so anything can fire them, speed is how fast to fire it, zoomSpeed is how fast it zooms along the map, and it zooms for a random time between minLife and maxLife cycles
        null, //tier 0 uses tier 1
        { color: "rgb(255, 160, 60)", radius: 11, speed: 13, zoomSpeed: 2, minLife: 300, maxLife: 900 }, //5 to 15 seconds
        { color: "rgb(255, 110, 0)", radius: 12, speed: 15, zoomSpeed: 3, minLife: 600, maxLife: 1500 }, //10 to 25 seconds
        { color: "rgb(230, 30, 60)", radius: 12, speed: 17, zoomSpeed: 5, minLife: 1080, maxLife: 1680 }, //18 to 28 seconds
        { color: "rgb(255, 0, 90)", radius: 13, speed: 19, zoomSpeed: 6, minLife: 1500, maxLife: 1800 }, //25 to 30 seconds
        { color: "rgba(255,40,120,1)", radius: 14, speed: 21, zoomSpeed: 7, minLife: 1800, maxLife: 2100 }, //30 to 35 seconds, the T5 color
    ],
    zoomBulletTier(tier) { //the zoomBulletTiers entry for a tier, clamped to 1 through 5
        return spawn.zoomBulletTiers[Math.min(5, Math.max(1, Math.round(tier) || 1))]
    },
    zoomBullet(x, y, tier = 1, side = 1, zoomSpeed = spawn.zoomBulletTier(tier).zoomSpeed) { //a mob bullet that flies nearly straight until it touches the map, then zooms along the map's edge like a zoomer, the way it was going, side is 1 for right and -1 for left, its look, zoom speed, and lifespan come from its tier, pass zoomSpeed to change it, set its velocity after spawning, spawn.zoomBulletTier(tier).speed is the usual
        const t = spawn.zoomBulletTier(tier)
        const sides = 6
        const me = mobs.spawn(x, y, sides, t.radius, t.color);
        me.tier = tier
        me.stroke = "transparent";
        me.onHit = function () {
            this.explode(this.mass * 15);
        };
        Matter.Body.setDensity(me, 0.00004); //normal is 0.001
        me.timeLeft = 400;
        me.g = 0.0004; //a quarter of what it was, so it flies nearly straight but even zoomerBoss4's straight up shots come back down before timeLeft runs out
        me.frictionAir = 0;
        me.restitution = 0;
        me.leaveBody = false;
        me.isDropPowerUp = false;
        me.isBadTarget = true;
        me.isMobBullet = true;
        me.collisionFilter.category = cat.mobBullet;
        me.collisionFilter.mask = cat.player | cat.map | cat.bullet;
        me.surfaceOffset = t.radius * Math.cos(Math.PI / sides);
        me.lastVelocity = { x: 0, y: 0 } //from the cycle before it lands, before the map changes it
        me.zoomSide = side //1 to zoom right after landing, -1 for left
        me.smoothNormal = { x: 0, y: -1 };
        me.follower = null;
        me.fall = function () {
            this.timeLimit();
            if (!this.alive) return
            this.checkStatus();
            this.gravity();
            if (this.velocity.y > 25) Matter.Body.setVelocity(this, { x: this.velocity.x, y: 25 }) //top falling speed, so long falls can't pass through thin platforms
            if (Matter.Query.collides(this, map).length > 0) {
                const follower = level.mapEdgeFollower(this.position.x, this.position.y, 1)
                if (follower.body) {
                    //step along the edge to see which way the follower goes, and turn it around if that's against the way the bullet was going
                    const start = { x: follower.position.x, y: follower.position.y }
                    follower.travel(2)
                    if ((this.lastVelocity.x + 0.1 * this.zoomSide) * (follower.position.x - start.x) + this.lastVelocity.y * (follower.position.y - start.y) < 0) {
                        follower.reverse()
                        follower.travel(2)
                    }
                    this.follower = follower
                    this.smoothNormal.x = follower.normal.x
                    this.smoothNormal.y = follower.normal.y
                    this.collisionFilter.mask &= ~cat.map
                    this.timeLeft = Math.floor(t.minLife + (t.maxLife - t.minLife) * Math.random()) //a random lifespan, so they don't all vanish at once
                    this.do = this.zoom
                    return
                }
            }
            this.lastVelocity.x = this.velocity.x
            this.lastVelocity.y = this.velocity.y
        };
        me.zoom = function () {
            this.timeLimit();
            if (!this.alive) return
            this.checkStatus();
            if (!this.follower.body || !map.includes(this.follower.body)) { //the map piece it was on is gone
                this.collisionFilter.mask |= cat.map
                this.follower = null
                this.do = this.fall
                return
            }
            const speedScale = this.isStunned ? 0 : (this.isSlowed ? 0.4 : 1);
            if (speedScale === 0) {
                Matter.Body.setVelocity(this, { x: 0, y: 0 });
                return
            }
            const step = zoomSpeed * spawn.fasterMobs(1.2) * speedScale //like zoomers, so the faster mobs option works the same whatever fired it
            this.follower.travel(step);
            const blend = 0.35;
            const nx = this.smoothNormal.x + (this.follower.normal.x - this.smoothNormal.x) * blend;
            const ny = this.smoothNormal.y + (this.follower.normal.y - this.smoothNormal.y) * blend;
            const nlen = Math.hypot(nx, ny);
            if (nlen > 0.01) {
                this.smoothNormal.x = nx / nlen;
                this.smoothNormal.y = ny / nlen;
            } else {
                this.smoothNormal.x = this.follower.normal.x;
                this.smoothNormal.y = this.follower.normal.y;
            }
            const targetX = this.follower.position.x + this.smoothNormal.x * this.surfaceOffset;
            const targetY = this.follower.position.y + this.smoothNormal.y * this.surfaceOffset;
            let dx = targetX - this.position.x;
            let dy = targetY - this.position.y;
            const jump = Math.hypot(dx, dy);
            const maxJump = step + 0.6 * this.surfaceOffset; //like zoomers, so a knock can't throw it far off the wall and back
            if (jump > maxJump) {
                const scale = (jump > 2 * maxJump ? step : maxJump) / jump; //a hard knock goes straight back to its usual flicker
                dx *= scale;
                dy *= scale;
            }
            Matter.Body.setVelocity(this, { x: dx, y: dy });
            Matter.Body.setPosition(this, { x: targetX, y: targetY });
            Matter.Body.setAngle(this, this.angle + (step * this.follower.direction) / this.surfaceOffset);
        };
        me.do = me.fall;
    },
    bullet(x, y, tier, radius = 9, sides = 0) {
        //bullets
        let me = mobs.spawn(x, y, sides, radius, "rgb(255,0,0)");
        me.tier = tier
        me.stroke = "transparent";
        me.onHit = function () {
            this.explode(this.mass * 15);
        };
        Matter.Body.setDensity(me, 0.00004); //normal is 0.001
        me.timeLeft = 220;
        me.g = 0.001; //required if using this.gravity 
        me.frictionAir = 0;
        me.restitution = 0.8;
        me.leaveBody = false;
        me.isDropPowerUp = false;
        me.isBadTarget = true;
        me.isMobBullet = true;
        me.collisionFilter.category = cat.mobBullet;
        me.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet;
        me.do = function () {
            this.gravity();
            this.timeLimit();
        };
    },
    bomb(x, y, radius = 9, sides = 5) {
        let me = mobs.spawn(x, y, sides, radius, "rgb(255,0,0)");
        me.stroke = "transparent";
        me.onHit = function () {
            this.explode(this.mass * 120);
        };
        me.onDeath = function () {
            spawn.bullet(this.position.x, this.position.y, this.tier, this.radius / 3, 5);
            spawn.bullet(this.position.x, this.position.y, this.tier, this.radius / 3, 5);
            spawn.bullet(this.position.x, this.position.y, this.tier, this.radius / 3, 5);
            const mag = 8
            const v1 = Vector.rotate({
                x: 1,
                y: 1
            }, 2 * Math.PI * Math.random())
            const v2 = Vector.rotate({
                x: 1,
                y: 1
            }, 2 * Math.PI * Math.random())
            const v3 = Vector.normalise(Vector.add(v1, v2)) //last vector is opposite the sum of the other two to look a bit like momentum is conserved

            Matter.Body.setVelocity(mob[mob.length - 1], {
                x: mag * v1.x,
                y: mag * v1.y
            });
            Matter.Body.setVelocity(mob[mob.length - 2], {
                x: mag * v2.x,
                y: mag * v2.y
            });
            Matter.Body.setVelocity(mob[mob.length - 3], {
                x: -mag * v3.x,
                y: -mag * v3.y
            });
        }
        Matter.Body.setDensity(me, 0.00005); //normal is 0.001
        me.timeLeft = 140 + Math.floor(Math.random() * 30);
        me.g = 0.001; //required if using this.gravity
        me.frictionAir = 0;
        me.restitution = 1;
        me.leaveBody = false;
        me.isDropPowerUp = false;
        me.isBadTarget = true;
        me.isMobBullet = true;
        me.collisionFilter.category = cat.mobBullet;
        me.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet;
        me.do = function () {
            this.gravity();
            this.timeLimit();
        };
    },
    sniper(x, y, radius = 35 + Math.ceil(Math.random() * 30)) {
        let me = mobs.spawn(x, y, 3, radius, "transparent"); //"rgb(25,0,50)")
        me.tier = 3
        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        me.isVerticesChange = true
        Matter.Body.setDensity(me, 0.0012); //normal is 0.001
        // Matter.Body.rotate(me, Math.PI)
        me.stroke = "transparent"; //used for drawSneaker
        me.alpha = 1; //used in drawSneaker
        me.frictionStatic = 0;
        me.friction = 0;
        me.isNotCloaked = false; //used in drawSneaker
        me.isBadTarget = true;
        me.collisionFilter.mask = cat.map | cat.body | cat.bullet | cat.mob //can't touch player

        me.memory = 60 //140;
        me.fireFreq = (0.01 + Math.random() * 0.002) / spawn.fasterMobs(0.6) //larger = fire more often
        me.noseLength = 0;
        me.fireAngle = 0;
        me.accelMag = 0.0009 * simulation.accelScale;
        me.frictionAir = 0.05;
        me.torque = 0.00012 * me.inertia;
        me.fireDir = { x: 0, y: 0 };
        me.onDeath = function () { //helps collisions functions work better after vertex have been changed
            // this.vertices = Matter.Vertices.hull(Matter.Vertices.clockwiseSort(this.vertices))
        }
        spawn.shield(me, x, y);
        me.do = function () {
            this.seePlayerCheck();
            this.checkStatus();

            const setNoseShape = () => {
                const mag = this.radius + this.radius * this.noseLength;
                this.vertices[1].x = this.position.x + Math.cos(this.angle) * mag;
                this.vertices[1].y = this.position.y + Math.sin(this.angle) * mag;
            };
            //throw a mob/bullet at player
            if (this.seePlayer.recall) {
                //set direction to turn to fire
                if (!(simulation.cycle % this.seePlayerFreq)) {
                    this.fireDir = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));
                    // this.fireDir.y -= Math.abs(this.seePlayer.position.x - this.position.x) / 1600; //gives the bullet an arc
                }
                //rotate towards fireAngle
                const angle = this.angle + Math.PI / 2;
                // c = Math.cos(angle) * this.fireDir.x + Math.sin(angle) * this.fireDir.y;
                //rotate towards fireAngle
                const dot = Vector.dot({
                    x: Math.cos(angle),
                    y: Math.sin(angle)
                }, this.fireDir)
                const threshold = 0.03;
                if (dot > threshold) {
                    this.torque += 0.000004 * this.inertia;
                } else if (dot < -threshold) {
                    this.torque -= 0.000004 * this.inertia;
                } else if (this.noseLength > 1.5 && dot > -0.2 && dot < 0.2) {
                    //fire
                    spawn.sniperBullet(this.vertices[1].x, this.vertices[1].y, 7 + Math.ceil(this.radius / 15), 5);
                    const v = (20 + Math.floor(20 * Math.random())) * spawn.fasterBoss(1.1)
                    Matter.Body.setVelocity(mob[mob.length - 1], {
                        x: this.velocity.x + this.fireDir.x * v + Math.random(),
                        y: this.velocity.y + this.fireDir.y * v + Math.random()
                    });
                    this.noseLength = 0;
                    // recoil
                    this.force.x -= 0.006 * this.fireDir.x * this.mass;
                    this.force.y -= 0.006 * this.fireDir.y * this.mass;
                }
                if (this.noseLength < 1.5) this.noseLength += this.fireFreq;
                setNoseShape();
            } else if (this.noseLength > 0.1) {
                this.noseLength -= this.fireFreq / 2;
                setNoseShape();
            }
            // else if (this.noseLength < -0.1) {
            //   this.noseLength += this.fireFreq / 4;
            //   setNoseShape();
            // }

            if (this.seePlayer.recall) {
                if (this.alpha < 1) this.alpha += 0.01;
            } else {
                if (this.alpha > 0) this.alpha -= 0.03;
            }
            //draw
            if (this.alpha > 0) {
                if (this.alpha > 0.95) {
                    if (this.seePlayer.recall) this.healthBar3()
                    if (!this.isNotCloaked) {
                        this.isNotCloaked = true;
                        this.isBadTarget = false;
                        this.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet | cat.mob; //can touch player
                    }
                }
                //draw body
                ctx.beginPath();
                const vertices = this.vertices;
                ctx.moveTo(vertices[0].x, vertices[0].y);
                for (let j = 1, len = vertices.length; j < len; ++j) {
                    ctx.lineTo(vertices[j].x, vertices[j].y);
                }
                ctx.lineTo(vertices[0].x, vertices[0].y);
                ctx.fillStyle = `rgba(25,0,50,${this.alpha * this.alpha})`;
                ctx.fill();
            } else if (this.isNotCloaked) {
                this.isNotCloaked = false;
                this.isBadTarget = true
                this.collisionFilter.mask = cat.map | cat.body | cat.bullet | cat.mob //can't touch player
            }
        };
    },
    sniperBullet(x, y, radius = 9, sides = 5, isExplode = true) { //bullets
        let me = mobs.spawn(x, y, sides, radius, "rgb(255,0,155)");
        me.tier = 3
        me.stroke = "transparent";
        me.onHit = function () {
            this.explode(this.mass * 20);
        };
        Matter.Body.setDensity(me, 0.00005); //normal is 0.001
        me.timeLeft = 120;
        // me.g = 0.0005; //required if using this.gravity
        me.frictionAir = 0;
        me.restitution = 0;
        me.leaveBody = false;
        me.isDropPowerUp = false;
        me.isBadTarget = true;
        me.isMobBullet = true;
        me.collisionFilter.category = cat.mobBullet;
        me.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet;
        me.onDeath = function () {
            if (isExplode) {
                const radius = 100 + 50 * Math.random()
                if (m.immuneCycle < m.cycle && Vector.magnitude(Vector.sub(this.position, player.position)) < radius) m.takeDamage(0.0003 * radius * this.damageScale());
                simulation.drawList.push({ //add dmg to draw queue
                    x: this.position.x,
                    y: this.position.y,
                    radius: radius,
                    color: "rgba(255,0,155,0.5)",
                    time: simulation.drawTime
                });
            }
        };
        me.do = function () {
            // this.gravity();
            this.timeLimit();
            if (Matter.Query.collides(this, map).length > 0 || Matter.Query.collides(this, body).length > 0 && this.speed < 10) {
                this.isDropPowerUp = false;
                this.death(); //death with no power up
            }
        };
    },
    launcherOne(x, y, radius = 30 + Math.ceil(Math.random() * 40)) {
        let me = mobs.spawn(x, y, 3, radius, "rgb(150,150,255)");
        me.tier = 3
        Matter.Body.setDensity(me, 0.0012); //normal is 0.001
        me.accelMag = 0.0001 * spawn.fasterBoss(1.2)
        me.fireFreq = Math.floor(330 * spawn.fasterMobs(0.6))
        me.frictionStatic = 0;
        me.friction = 0;
        me.frictionAir = 0.01;
        spawn.shield(me, x, y);
        me.onDamage = function () { };
        me.lookTorque = 0.0000005 * (Math.random() > 0.5 ? -1 : 1) //how fast it turns while looking around asleep
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar3()
            this.seePlayerByLookingAt();
            this.checkStatus();
            this.attraction();
            this.volley(35, () => {
                Matter.Body.setAngularVelocity(this, 0.14)
                spawn.seeker(this.vertices[0].x, this.vertices[0].y, this.tier, 20, 9); //give the bullet a rotational velocity as if they were attached to a vertex
                const who = mob[mob.length - 1]
                Matter.Body.setDensity(who, 0.00005);
                who.timeLeft = 840
                who.accelMag = 0.0005 * spawn.fasterBoss(1.2) ** 2 //scaled like spawn.seeker
                who.frictionAir = 0.01 * spawn.fasterBoss(1.2)
                const velocity = Vector.mult(Vector.perp(Vector.normalise(Vector.sub(this.position, this.vertices[0]))), -6)
                Matter.Body.setVelocity(who, { x: this.velocity.x + velocity.x, y: this.velocity.y + velocity.y });
            }, charge => this.drawVolleyCharge(charge, 20, [this.vertices[0]]));
        };
    },
    launcher(x, y, radius = 30 + Math.ceil(Math.random() * 40)) {
        let me = mobs.spawn(x, y, 3, radius, "rgb(150,150,255)");
        me.tier = 1
        me.accelMag = 0.00004 * simulation.accelScale * spawn.fasterBoss(1.2);
        me.fireFreq = Math.floor((420 + 90 * Math.random() * simulation.CDScale) * spawn.fasterMobs(0.6))
        me.frictionStatic = 0;
        me.friction = 0;
        me.frictionAir = 0.02;
        spawn.shield(me, x, y);
        me.onDamage = function () { };
        me.lookTorque = 0.000001 * (Math.random() > 0.5 ? -1 : 1) //how fast it turns while looking around asleep
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar1()
            this.seePlayerByLookingAt();
            this.checkStatus();
            this.attraction();
            this.volley(35, () => {
                Matter.Body.setAngularVelocity(this, 0.14)
                //fire a bullet from each vertex
                for (let i = 0, len = this.vertices.length; i < len; i++) {
                    spawn.seeker(this.vertices[i].x, this.vertices[i].y, this.tier, 7)
                    //give the bullet a rotational velocity as if they were attached to a vertex
                    const velocity = Vector.mult(Vector.perp(Vector.normalise(Vector.sub(this.position, this.vertices[i]))), -8)
                    Matter.Body.setVelocity(mob[mob.length - 1], {
                        x: this.velocity.x + velocity.x,
                        y: this.velocity.y + velocity.y
                    });
                }
            }, charge => this.drawVolleyCharge(charge, 7));
        };
    },
    launchPusher(x, y, radius = 30) {
        let me = mobs.spawn(x, y, 5, radius, "rgb(150,150,255)");
        me.tier = 4
        Matter.Body.setDensity(me, 0.0048); //normal is 0.001
        me.accelMag = 0.0008 * spawn.fasterBoss(1.2)
        me.fireFreq = Math.floor((240 + Math.floor(30 * Math.random())) * spawn.fasterMobs(0.6))
        me.frictionStatic = 0;
        me.friction = 0;
        me.frictionAir = 0.1;
        spawn.shield(me, x, y);
        me.pushAway = function (magX = 0.03, magY = 0.02) {
            const range = 640000 //800
            for (let i = 0, len = body.length; i < len; ++i) {
                if (!body[i].isStatic && Vector.magnitudeSquared(Vector.sub(body[i].position, this.position)) < range) {
                    body[i].force.x += magX * body[i].mass * (body[i].position.x > this.position.x ? 1 : -1)
                    body[i].force.y -= magY * body[i].mass
                }
            }
            for (let i = 0, len = mob.length; i < len; ++i) {
                if (mob[i].speed < 30 && mob[i].isMobBullet && Vector.magnitudeSquared(Vector.sub(mob[i].position, this.position)) < range) {
                    mob[i].force.x += 0.8 * magX * mob[i].mass * (mob[i].position.x > this.position.x ? 1 : -1)
                    mob[i].force.y -= 0.8 * magY * mob[i].mass
                }
            }
            // for (let i = 0, len = bullet.length; i < len; ++i) {
            //     if (Vector.magnitudeSquared(Vector.sub(bullet[i].position, this.position)) < range) {
            //         bullet[i].force.x += 2 * magX * bullet[i].mass * (bullet[i].position.x > this.position.x ? 1 : -1)
            //         bullet[i].force.y -= 2 * magY * bullet[i].mass
            //     }
            // }
            for (let i = 0, len = powerUp.length; i < len; ++i) {
                if (Vector.magnitudeSquared(Vector.sub(powerUp[i].position, this.position)) < range) {
                    powerUp[i].force.x += magX * powerUp[i].mass * (powerUp[i].position.x > this.position.x ? 1 : -1)
                    powerUp[i].force.y -= magY * powerUp[i].mass
                }
            }
            if (Vector.magnitudeSquared(Vector.sub(player.position, this.position)) < range) {
                player.force.x += magX * player.mass * (player.position.x > this.position.x ? 1 : -1)
                player.force.y -= magY * player.mass
            }
        }
        me.onDamage = function () { };
        me.lookTorque = 0.000005 * (Math.random() > 0.5 ? -1 : 1) //how fast it turns while looking around asleep
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar4()
            this.seePlayerByLookingAt();
            this.checkStatus();
            this.attraction();
            this.volley(35, () => {
                this.pushAway()
                Matter.Body.setAngularVelocity(this, 0.15)
                //fire a bullet from each vertex
                for (let i = 0, len = this.vertices.length; i < len; i++) {
                    spawn.seeker(this.vertices[i].x, this.vertices[i].y, this.tier, 7)
                    //give the bullet a rotational velocity as if they were attached to a vertex
                    const velocity = Vector.mult(Vector.perp(Vector.normalise(Vector.sub(this.vertices[i], this.position))), 10 + Math.floor(3 * Math.random()))
                    Matter.Body.setVelocity(mob[mob.length - 1], { x: this.velocity.x + velocity.x, y: this.velocity.y + velocity.y });
                }
                simulation.drawList.push({ //add dmg to draw queue
                    x: this.position.x,
                    y: this.position.y,
                    radius: 1000,
                    color: "rgb(100,100,100,0.05)",
                    time: simulation.drawTime
                });
            }, charge => this.drawVolleyCharge(charge, 10, this.vertices, 0.12, 0.28, 2));
        };
    },
    launcherBoss(x, y, radius = 90, isSpawnBossPowerUp = true) {
        let me = mobs.spawn(x, y, 6, radius, "rgb(150,150,255)");
        me.tier = 1
        me.isBoss = true;
        Matter.Body.setDensity(me, 0.0022 + 0.00015 * Math.sqrt(simulation.difficulty)); //extra dense //normal is 0.001 //makes effective life much larger
        me.damageReduction = 0.22

        me.accelMag = 0.0001 * simulation.accelScale * spawn.fasterBoss(1.2);
        me.fireFreq = Math.floor(330 * simulation.CDScale * spawn.fasterBoss(0.6))
        me.frictionStatic = 0;
        me.friction = 0;
        me.frictionAir = 0.02;
        me.memory = 420;
        me.repulsionRange = 1000000; //squared
        spawn.shield(me, x, y, 1);
        spawn.spawnOrbitals(me, radius + 50 + 200 * Math.random())

        me.onDeath = function () {
            if (isSpawnBossPowerUp) powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        me.onDamage = function () { };
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar1()
            this.seePlayerCheck();
            this.checkStatus();
            this.attraction();
            this.repulsion();
            this.volley(35, () => {
                Matter.Body.setAngularVelocity(this, 0.11)
                //fire a bullet from each vertex
                for (let i = 0, len = this.vertices.length; i < len; i++) {
                    spawn.seeker(this.vertices[i].x, this.vertices[i].y, this.tier, 8)
                    //give the bullet a rotational velocity as if they were attached to a vertex
                    const velocity = Vector.mult(Vector.perp(Vector.normalise(Vector.sub(this.position, this.vertices[i]))), -10)
                    Matter.Body.setVelocity(mob[mob.length - 1], {
                        x: this.velocity.x + velocity.x,
                        y: this.velocity.y + velocity.y
                    });
                }
            }, charge => this.drawVolleyCharge(charge, 8));
        };
    },
    fabricatorBoss(x, y, radius = 90, isSpawnBossPowerUp = true) {
        let me = mobs.spawn(x, y, 6, radius, "#000");
        me.tier = 4
        me.isBoss = true;
        Matter.Body.setDensity(me, 0.0022 + 0.00015 * Math.sqrt(simulation.difficulty)); //extra dense //normal is 0.001 //makes effective life much larger
        me.damageReduction = 0.22
        me.nextHealthThreshold = 0.75

        me.accelMag = 0.0003 * spawn.fasterBoss(1.2);
        me.fireFreq = Math.floor(240 * spawn.fasterBoss(0.6))
        me.frictionStatic = 0;
        me.friction = 0;
        me.frictionAir = 0.02;
        me.memory = 420;
        me.repulsionRange = 1000000; //squared
        spawn.shield(me, x, y, 1);
        me.grenadeRing = function () {
            for (let i = 0, len = 6; i < len; i++) {
                spawn.grenade(this.position.x, this.position.y, this.tier);
                const angle = 2 * Math.PI * i / len + this.angle
                Matter.Body.setVelocity(mob[mob.length - 1], { x: 7 * Math.cos(angle), y: 7 * Math.sin(angle) });
            }
        }
        me.onDeath = function () {
            this.grenadeRing()
            if (isSpawnBossPowerUp) powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4 //0.75,0.5,0.25
                mobs.statusInvincible(this, 60 + simulation.difficultyMode * 10)

                this.grenadeRing()
            }
        };
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar4()
            this.seePlayerCheck();
            this.checkStatus();
            this.attraction();
            this.repulsion();
            if (this.seePlayer.recall && !(simulation.cycle % this.fireFreq) && mob.length < 300 * (localSettings.isHideHUD ? 0.5 : 1)) {
                for (let i = 0, len = 6; i < len; i++) spawn.orbital(me, 3 * this.radius, i / len * 2 * Math.PI + this.angle, 0.01)

                Matter.Body.setAngularVelocity(this, 0.11)
                //fire a bullet from each vertex
                for (let i = 0, len = this.vertices.length; i < len; i++) {
                    spawn.seeker(this.vertices[i].x, this.vertices[i].y, this.tier, 8)
                    //give the bullet a rotational velocity as if they were attached to a vertex
                    const velocity = Vector.mult(Vector.perp(Vector.normalise(Vector.sub(this.position, this.vertices[i]))), -10)
                    Matter.Body.setVelocity(mob[mob.length - 1], { x: this.velocity.x + velocity.x, y: this.velocity.y + velocity.y });
                }
            }

        };
    },
    grenadierBoss(x, y, radius = 95) {
        let me = mobs.spawn(x, y, 6, radius, "rgb(0,235,255)");
        me.tier = 1
        me.isBoss = true;

        me.accelMag = 0.0001 * simulation.accelScale * spawn.fasterBoss(1.2);
        me.fireFreq = Math.floor(360 * simulation.CDScale)
        me.frictionStatic = 0;
        me.friction = 0;
        me.frictionAir = 0.035;
        me.memory = 420;
        me.repulsionRange = 1200000; //squared
        // spawn.shield(me, x, y, 1);
        spawn.spawnOrbitals(me, radius + 50, 1);
        spawn.spawnOrbitals(me, radius + 125, 1);
        spawn.spawnOrbitals(me, radius + 200, 1);
        Matter.Body.setDensity(me, 0.004 + 0.00015 * Math.sqrt(simulation.difficulty)); //extra dense //normal is 0.001 //makes effective life much larger
        me.onDeath = function () {
            const where = { x: this.position.x, y: this.position.y }
            spawn.afterDelay(12, () => { //ring of grenades
                for (let i = 0, len = 6; i < len; i++) {
                    const speed = 2.25 * simulation.accelScale;
                    const angle = 2 * Math.PI * i / len
                    spawn.grenade(where.x, where.y, this.tier, 170 * simulation.CDScale);
                    Matter.Body.setVelocity(mob[mob.length - 1], { x: speed * Math.cos(angle), y: speed * Math.sin(angle) });
                }
            })
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        }
        me.grenadeLimiter = 0
        me.onDamage = function () {
            let who
            if (this.grenadeLimiter < 240 && this.health > 0) {
                this.grenadeLimiter += 60
                spawn.grenade(this.position.x, this.position.y, this.tier, 80 + Math.floor(60 * Math.random()));
                who = mob[mob.length - 1]
                const velocity = Vector.mult(Vector.normalise(Vector.sub(player.position, who.position)), 3 * Math.sqrt(simulation.accelScale) + 4 * Math.random())
                Matter.Body.setVelocity(who, {
                    x: this.velocity.x + velocity.x,
                    y: this.velocity.y + velocity.y
                });
            }
        };
        me.damageReduction = 0.27
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar1()
            if (this.grenadeLimiter > 1) this.grenadeLimiter--
            this.seePlayerCheck();
            this.checkStatus();
            this.attraction();
        };
    },
    grenadier(x, y, radius = 50) {
        let me = mobs.spawn(x, y, 3, radius, "rgb(0,235,255)"); //rgb(255,100,200)
        me.tier = 1
        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        me.isVerticesChange = true
        // Matter.Body.rotate(me, Math.PI)
        // me.stroke = "transparent"; //used for drawSneaker
        me.frictionStatic = 0;
        me.friction = 0;
        me.memory = 60 //140;
        me.fireFreq = (0.0055 + Math.random() * 0.0015) / spawn.fasterMobs(0.6); //larger = fire more often
        me.noseLength = 0;
        me.fireAngle = 0;
        me.accelMag = 0.0006 * simulation.accelScale;
        me.frictionAir = 0.05;
        me.lookTorque = 0.0000025 * (Math.random() > 0.5 ? -1 : 1) //how fast it turns while looking around asleep
        me.fireDir = { x: 0, y: 0 };
        spawn.shield(me, x, y);
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar1()
            this.seePlayerByLookingAt();
            this.checkStatus();

            this.aimNose(() => {
                const v = 15;
                const dist = Vector.magnitude(Vector.sub(this.position, player.position))
                spawn.grenade(this.vertices[1].x, this.vertices[1].y, this.tier, Math.max(40, Math.min(dist / v, 240)));
                Matter.Body.setVelocity(mob[mob.length - 1], {
                    x: this.velocity.x + this.fireDir.x * v + Math.random(),
                    y: this.velocity.y + this.fireDir.y * v + Math.random()
                });
                this.recoil()
            }, 0.03)
        };
    },
    freezer(x, y, radius = 40) {
        let me = mobs.spawn(x, y, 3, radius, "rgb(0,0,255)");
        me.tier = 3
        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        me.isVerticesChange = true
        // Matter.Body.rotate(me, Math.PI)
        // me.stroke = "transparent"; //used for drawSneaker
        Matter.Body.setDensity(me, 0.0012); //normal is 0.001
        me.frictionStatic = 0;
        me.friction = 0;
        me.memory = 60 //140;
        me.fireFreq = (0.0055 + Math.random() * 0.0015) / spawn.fasterMobs(0.6); //larger = fire more often
        me.noseLength = 0;
        me.fireAngle = 0;
        me.accelMag = 0.0006 * simulation.accelScale;
        me.frictionAir = 0.05;
        me.lookTorque = 0.0000025 * (Math.random() > 0.5 ? -1 : 1) //how fast it turns while looking around asleep
        me.fireDir = { x: 0, y: 0 };
        me.isFreezeAuraOnDeath = true
        me.onDeath = function () {
            const where = { x: this.position.x, y: this.position.y }
            spawn.afterDelay(12, () => spawn.freezeGrenade(where.x, where.y, this.tier))
        }
        spawn.shield(me, x, y);
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar3()
            this.seePlayerByLookingAt();
            this.checkStatus();

            this.aimNose(() => {
                const v = 10;
                const dist = Vector.magnitude(Vector.sub(this.position, player.position))
                spawn.freezeGrenade(this.vertices[1].x, this.vertices[1].y, this.tier, Math.max(40, Math.min(dist / v, 240)));
                Matter.Body.setVelocity(mob[mob.length - 1], {
                    x: this.velocity.x + this.fireDir.x * v + Math.random(),
                    y: this.velocity.y + this.fireDir.y * v + Math.random()
                });
                this.recoil()
            }, 0.03)
        };
    },
    mortar(x, y, radius = 40 + Math.ceil(Math.random() * 20)) {
        let me = mobs.spawn(x, y, 3, radius, "transparent"); //rgb(255,100,200)
        me.tier = 4
        Matter.Body.setDensity(me, 0.0045); //normal is 0.001
        me.vertices = Matter.Vertices.rotate(me.vertices, Math.PI, me.position); //make the pointy side of triangle the front
        me.isVerticesChange = true
        me.stroke = "transparent"; //used for drawSneaker
        me.alpha = 1; //used in drawSneaker
        me.isNotCloaked = false; //used in drawSneaker
        me.isBadTarget = true;
        me.collisionFilter.mask = cat.map | cat.body | cat.bullet | cat.mob //can't touch player

        me.frictionStatic = 0;
        me.friction = 0;
        me.memory = 60 //140;
        me.fireFreq = 0.011 / spawn.fasterMobs(0.6); //larger = fire more often
        me.noseLength = 0;
        me.fireAngle = 0;
        me.accelMag = 0.001
        me.frictionAir = 0.05;
        me.torque = 0.0001 * me.inertia * (Math.random() > 0.5 ? -1 : 1)
        me.fireDir = { x: 0, y: 0 };
        me.onDeath = function () {
            const where = { x: this.position.x, y: this.position.y }
            spawn.afterDelay(12, () => {
                for (let i = 0, len = 3; i < len; i++) {
                    const speed = 6;
                    const angle = 2 * Math.PI * i / len
                    spawn.grenade(where.x, where.y, this.tier, 170 * simulation.CDScale);
                    Matter.Body.setVelocity(mob[mob.length - 1], { x: speed * Math.cos(angle), y: speed * Math.sin(angle) });
                }
            })
        }
        spawn.shield(me, x, y);
        me.do = function () {
            this.seePlayerCheck();
            this.checkStatus();

            this.aimNose(() => {
                const dist = Vector.magnitude(Vector.sub(this.position, player.position))
                for (let i = 0; i < 3; i++) {
                    const dir = Vector.rotate(Vector.mult(this.fireDir, 9 + 5 * Math.random()), 0.4 * (Math.random() - 0.5))
                    const speed = Vector.magnitude(dir)
                    spawn.grenade(this.vertices[1].x, this.vertices[1].y, this.tier, Math.max(40, Math.min(dist / speed, 240)));
                    Matter.Body.setVelocity(mob[mob.length - 1], Vector.add(this.velocity, dir));
                }
                this.recoil()
            }, 0.03)
            if (this.seePlayer.recall) {
                if (this.alpha < 1) this.alpha += 0.01;
            } else {
                if (this.alpha > 0) this.alpha -= 0.03;
            }
            //draw
            if (this.alpha > 0) {
                if (this.alpha > 0.95) {
                    if (this.seePlayer.recall) this.healthBar4()
                    if (!this.isNotCloaked) {
                        this.isNotCloaked = true;
                        this.isBadTarget = false;
                        this.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet | cat.mob; //can touch player
                    }
                }
                //draw body
                ctx.beginPath();
                const vertices = this.vertices;
                ctx.moveTo(vertices[0].x, vertices[0].y);
                for (let j = 1, len = vertices.length; j < len; ++j) {
                    ctx.lineTo(vertices[j].x, vertices[j].y);
                }
                ctx.lineTo(vertices[0].x, vertices[0].y);
                ctx.fillStyle = `rgba(25,0,50,${this.alpha * this.alpha})`;
                ctx.fill();
            } else if (this.isNotCloaked) {
                this.isNotCloaked = false;
                this.isBadTarget = true
                this.collisionFilter.mask = cat.map | cat.body | cat.bullet | cat.mob //can't touch player
            }
        };
    },
    grenade(x, y, tier, lifeSpan = 90 + Math.ceil(60 / simulation.accelScale), pulseRadius = Math.min(550, 250 + simulation.difficulty * 3), size = 3) {
        let me = mobs.spawn(x, y, 4, size, "rgb(215,0,190)"); //rgb(215,80,190)
        me.tier = tier
        me.stroke = "transparent";
        me.onHit = function () {
            this.explode(this.mass);
        };
        Matter.Body.setDensity(me, 0.00004); //normal is 0.001

        me.lifeSpan = lifeSpan;
        me.timeLeft = me.lifeSpan;
        // me.g = 0.0002; //required if using this.gravity 
        me.frictionAir = 0;
        me.restitution = 0.8;
        me.leaveBody = false;
        me.isDropPowerUp = false;
        me.isBadTarget = true;
        me.isMobBullet = true;
        me.onDeath = function () {
            //damage player if in range
            if (Vector.magnitude(Vector.sub(player.position, this.position)) < pulseRadius && m.immuneCycle < m.cycle) {
                m.immuneCycle = m.cycle + m.collisionImmuneCycles; //player is immune to damage
                m.takeDamage(0.015 * this.damageScale());
            }
            simulation.drawList.push({ //add dmg to draw queue
                x: this.position.x,
                y: this.position.y,
                radius: pulseRadius,
                color: "rgba(255,0,220,0.4)",
                time: simulation.drawTime
            });
        };
        me.collisionFilter.category = cat.mobBullet;
        me.collisionFilter.mask = cat.map | cat.body | cat.player
        // me.collisionFilter.mask = 0
        me.do = function () {
            this.timeLimit();
            ctx.beginPath(); //draw explosion outline
            ctx.arc(this.position.x, this.position.y, pulseRadius * (1.01 - this.timeLeft / this.lifeSpan), 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
            ctx.fillStyle = "rgba(255,0,220,0.05)";
            ctx.fill();
            ctx.beginPath(); //draw explosion outline
            ctx.arc(this.position.x, this.position.y, pulseRadius, 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
            ctx.fillStyle = "rgba(255,0,220,0.02)";
            ctx.fill();
            ctx.strokeStyle = "rgba(255,0,220,0.4)";
            ctx.lineWidth = 1
            ctx.stroke();
        };
    },
    freezeGrenade(x, y, tier = null, lifeSpan = 90, pulseRadius = 230 + 10 * tier, size = 3) {
        let me = mobs.spawn(x, y, 4, size, "rgb(0,0,255)");
        me.tier = tier
        me.stroke = "transparent";
        me.onHit = function () {
            this.explode(this.mass);
        };
        Matter.Body.setDensity(me, 0.00004); //normal is 0.001

        me.lifeSpan = lifeSpan;
        me.timeLeft = me.lifeSpan;
        me.frictionAir = 0;
        me.restitution = 0.8;
        me.leaveBody = false;
        me.isDropPowerUp = false;
        me.isBadTarget = true;
        me.isMobBullet = true;
        me.onDeath = function () {
            spawn.iceZone(this.position, pulseRadius, 260 + 10 * tier, this.damageScale())
        };
        me.collisionFilter.category = cat.mobBullet;
        me.collisionFilter.mask = cat.map | cat.body | cat.player
        me.do = function () {
            this.timeLimit();
            ctx.beginPath();
            ctx.arc(this.position.x, this.position.y, pulseRadius * (1.01 - this.timeLeft / this.lifeSpan), 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
            ctx.fillStyle = "rgba(0,0,255,0.05)";
            ctx.fill();
            ctx.beginPath();
            ctx.arc(this.position.x, this.position.y, pulseRadius, 0, 2 * Math.PI); //* this.fireCycle / this.fireDelay
            ctx.fillStyle = "rgba(0,0,255,0.02)";
            ctx.fill();
            ctx.strokeStyle = "rgba(0,0,255,0.4)";
            ctx.lineWidth = 1
            ctx.stroke();
        };
    },
    shieldCycleSetup(me) { //shared by shielding bosses: every maxCycles shield all unshielded mobs, and itself
        me.shieldCycle = function (lineWidth) {
            if (!this.isShielded) {
                //draw cool lines
                ctx.beginPath();
                //outline
                ctx.moveTo(this.vertices[0].x, this.vertices[0].y);
                for (let i = 0; i < this.vertices.length; i++) {
                    ctx.lineTo(this.vertices[i].x, this.vertices[i].y);
                }
                ctx.lineTo(this.vertices[0].x, this.vertices[0].y);

                //cube sections
                ctx.moveTo(this.vertices[1].x, this.vertices[1].y);
                for (let i = 0; i < 3; i++) {
                    ctx.lineTo(this.position.x, this.position.y);
                    const vertex = (i * 2 + 1) % this.vertices.length
                    ctx.lineTo(this.vertices[vertex].x, this.vertices[vertex].y);
                }
                ctx.lineWidth = lineWidth;
                ctx.strokeStyle = "#000";
                ctx.stroke();
            }
            ctx.beginPath(); //draw cycle timer
            ctx.moveTo(this.vertices[this.vertices.length - 1].x, this.vertices[this.vertices.length - 1].y)
            const phase = (this.vertices.length + 1) * this.cycle / this.maxCycles
            if (phase > 1) ctx.lineTo(this.vertices[0].x, this.vertices[0].y)
            for (let i = 1; i < phase - 1; i++) ctx.lineTo(this.vertices[i].x, this.vertices[i].y)
            if (phase > 1) {
                ctx.moveTo(this.vertices[1].x, this.vertices[1].y)
                ctx.lineTo(this.position.x, this.position.y)
                if (phase > 3) {
                    ctx.moveTo(this.vertices[3].x, this.vertices[3].y)
                    ctx.lineTo(this.position.x, this.position.y)
                    if (phase > 5) {
                        ctx.moveTo(this.vertices[5].x, this.vertices[5].y)
                        ctx.lineTo(this.position.x, this.position.y)
                    }
                }
            }

            ctx.lineWidth = 5
            ctx.strokeStyle = "rgb(255,255,255)"
            ctx.stroke();

            this.cycle++
            if (this.cycle > this.maxCycles) {
                this.cycle = 0
                ctx.beginPath();
                for (let i = 0; i < mob.length; i++) {
                    if (!mob[i].isShielded && !mob[i].shield && mob[i].isDropPowerUp && mob[i].alive && !mob[i].isBoss) {
                        ctx.moveTo(this.position.x, this.position.y)
                        ctx.lineTo(mob[i].position.x, mob[i].position.y)
                        const shield = spawn.shield(mob[i], mob[i].position.x, mob[i].position.y, 1, true);
                        if (shield) shield.damageReduction = 0.5 * 0.075  //shields are extra strong
                    }
                }

                if (!this.isShielded && this.alive) {
                    this.radius *= 1.5 //make the shield have a larger radius
                    spawn.shield(this, this.position.x, this.position.y, 1, true);
                    this.radius /= 1.5
                }

                ctx.lineWidth = 20
                ctx.strokeStyle = "rgb(200,200,255)"
                ctx.stroke();
            }
        }
    },
    shieldingBoss(x, y, radius = 200) {
        let me = mobs.spawn(x, y, 6, radius, "rgb(150, 150, 255)");
        me.tier = 1
        spawn.fixInPlace(me, 0.0001, 1, 120) //after a delay in case the level gets flipped left right

        // Matter.Body.rotate(me, Math.random() * 2 * Math.PI)
        // me.stroke = "rgb(220,220,255)"
        me.isBoss = true;
        me.cycle = 0
        me.maxCycles = 140 * spawn.fasterBoss(0.6);
        me.frictionStatic = 0;
        me.friction = 0;
        me.frictionAir = 1;

        me.radius *= 1.5 //make the shield have a larger radius
        spawn.shield(me, x, y, 1);
        me.radius /= 1.5
        spawn.shieldCycleSetup(me)

        spawn.spawnOrbitals(me, radius + 50 + 200 * Math.random())

        Matter.Body.setDensity(me, 0.006); //extra dense //normal is 0.001 //makes effective life much larger
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            // this.vertices = Matter.Vertices.hull(Matter.Vertices.clockwiseSort(this.vertices)) //helps collisions functions work better after vertex have been changed
            //remove all shields
            for (let i = 0; i < mob.length; i++) {
                if (mob[i].shield) mob[i].death()
            }
        };
        me.onDamage = function () {
            this.cycle = 0
        };
        me.damageReduction = 0.39
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar1()
            // Matter.Body.rotate(this, 0.003) //gently spin around
            this.checkStatus();


            this.shieldCycle(3)
        };
    },
    defendingBoss(x, y, radius = 200) {
        let me = mobs.spawn(x, y, 6, radius, "rgba(66, 66, 246, 1)");
        me.tier = 4
        spawn.fixInPlace(me, 0.0001, 1, 120) //after a delay in case the level gets flipped left right

        Matter.Body.rotate(me, Math.random() * 2 * Math.PI)
        me.isBoss = true;
        me.cycle = 0
        me.maxCycles = 120 * spawn.fasterBoss(0.6);
        me.frictionStatic = 0;
        me.friction = 0;
        me.frictionAir = 1;

        me.radius *= 1.5 //make the shield have a larger radius
        spawn.shield(me, x, y, 1);
        me.radius /= 1.5
        spawn.shieldCycleSetup(me)

        spawn.spawnOrbitals(me, radius + 50 + 200 * Math.random(), 1)
        Matter.Body.setDensity(me, 0.001);
        me.damageReduction = 0.3
        me.startingDamageReduction = me.damageReduction
        me.isInvulnerable = false
        me.nextHealthThreshold = 0.75
        me.invulnerableCount = 0


        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            //remove all shields
            for (let i = 0; i < mob.length; i++) {
                if (mob[i].shield) mob[i].death()
            }
        };
        me.onDamage = function () {
            if (!this.isPhaseInvulnerable) this.cycle = 0
            if (this.health < this.nextHealthThreshold && this.alive) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4
                this.invulnerableCount = 100
                this.isInvulnerable = true
                this.damageReduction = 0
            }
        };
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar4()
            Matter.Body.rotate(this, 0.003) //gently spin around
            this.checkStatus();

            this.shieldCycle(5)
            if (this.isPhaseInvulnerable) {
                this.invulnerableCount--
                if (this.invulnerableCount < 0) {
                    this.isInvulnerable = false
                    this.damageReduction = this.startingDamageReduction
                    this.pushAway(0.1, 0.04)
                }
                this.drawPhaseOutline()
            }
        };
    },
    conductorBoss(x, y, radius = 100) {
        let me = mobs.spawn(x, y, 4, radius, "rgb(68, 68, 68)");
        me.tier = 3
        me.isBoss = true;
        Matter.Body.setDensity(me, 0.0045); //normal is 0.001 //makes effective life much larger
        me.damageReduction = 0.325
        me.stroke = color.map;
        me.fill = color.map;
        me.cycle = 0
        me.maxCycles = (300 - 15 * simulation.difficultyMode) * spawn.fasterBoss(0.6);
        me.frictionStatic = 1;
        me.friction = 1;
        me.frictionAir = 1;
        me.g = 0.0032; //required if using this.gravity              

        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        // me.onDamage = function () {
        //     this.cycle = 0
        // };
        me.lastMapPLayerOn = null
        me.do = function () {
            this.cycle++
            this.gravity();
            if (this.seePlayer.recall) this.healthBar3()
            // Matter.Body.rotate(this, 0.003) //gently spin around
            this.checkStatus();
            if (this.isStunned) {
                this.cycle = 0
            } else {
                simulation.ephemera.push({ //using ephemera to overwrite the map background color
                    opacity: Math.pow(this.cycle / this.maxCycles, 3),
                    do() {
                        simulation.removeEphemera(this)
                        ctx.fillStyle = `rgba(255,50,100,${this.opacity})`;
                        ctx.fill(simulation.draw.mapPath);
                    },
                })
            }
            if (this.cycle > this.maxCycles) {
                this.cycle = 0
                const touching = Matter.Query.collides(player, map)
                if (Matter.Query.collides(player, map).length && m.immuneCycle < m.cycle) {
                    m.immuneCycle = m.cycle + m.collisionImmuneCycles; //player is immune to damage
                    const dmg = 0.03 * this.damageScale()
                    m.takeDamage(dmg);

                    const where = touching[0].supports[0]
                    simulation.drawList.push({ //add dmg to draw queue
                        x: where.x,
                        y: where.y,
                        radius: Math.sqrt(dmg) * 200,
                        color: simulation.mobDmgColor,
                        time: simulation.drawTime
                    });
                }
            }
        };
    },
    timeSkipBoss(x, y, radius = 50) {
        let me = mobs.spawn(x, y, 15, radius, "transparent");
        me.tier = 3
        me.memory = 240
        me.isBoss = true;
        me.eventHorizon = 0; //set in mob loop
        me.frictionStatic = 0;
        me.friction = 0;
        me.frictionAir = 0.005;
        me.accelMag = (0.00008 + 0.00002 * simulation.accelScale) * spawn.fasterBoss(1.2)
        spawn.shield(me, x, y, 1);
        spawn.spawnOrbitals(me, radius + 50 + 100 * Math.random())

        Matter.Body.setDensity(me, 0.0025); //extra dense //normal is 0.001 //makes effective life much larger
        me.damageReduction = 0.0778
        me.startingDamageReduction = me.damageReduction
        me.isInvulnerable = false
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        me.onDamage = function () { };
        me.do = function () {
            this.seePlayerByHistory(60);
            this.attraction();
            if (this.distanceToPlayer2() > 9000000) this.attraction(); //extra attraction if far away
            this.checkStatus();
            this.eventHorizon = 950 + 250 * Math.sin(simulation.cycle * 0.005)
            if (!simulation.isTimeSkipping) {
                if (Vector.magnitude(Vector.sub(this.position, m.pos)) < this.eventHorizon) {
                    if (this.seePlayer.recall) this.healthBar3()
                    this.attraction();
                    this.damageReduction = this.startingDamageReduction
                    this.isInvulnerable = false
                    simulation.nextStep(() => { simulation.timePlayerSkip(1) });

                    m.walk_cycle += m.flipLegs * m.Vx //makes the legs look like they are moving fast

                    ctx.beginPath();
                    ctx.arc(this.position.x, this.position.y, this.eventHorizon, 0, 2 * Math.PI);
                    ctx.fillStyle = "#fff";
                    ctx.globalCompositeOperation = "destination-in"; //in or atop
                    ctx.fill();
                    ctx.globalCompositeOperation = "source-over";
                    ctx.beginPath();
                    ctx.arc(this.position.x, this.position.y, this.eventHorizon, 0, 2 * Math.PI);
                    // ctx.stroke();
                    ctx.clip();
                } else {
                    this.damageReduction = 0
                    this.isInvulnerable = true
                    //prevents other things from being drawn later on in the draw cycle
                    simulation.nextStep(() => {
                        simulation.camera();
                        ctx.beginPath(); //gets rid of already draw shapes
                        ctx.arc(this.position.x, this.position.y, this.eventHorizon, 0, 2 * Math.PI, false); //part you can't see
                        ctx.fillStyle = document.body.style.backgroundColor;
                        ctx.fill();
                        ctx.restore();
                    })
                }
            }
        };
    },
    metronomeBoss(x, y, radius = 70) { //a fast pole and a slow pole turn with it, the player's direction from the boss sets the speed of the whole game, it's an octagon split into 2 halves, the white one on the fast pole's side can't be hurt
        const facet = Math.PI / 4
        const half = first => { //4 sides of the octagon in a row
            const verts = []
            for (let i = first; i < first + 5; i++) verts.push({ x: radius * Math.cos(i * facet), y: radius * Math.sin(i * facet) })
            return verts
        }
        const me = spawn.rigidShell(x, y, [{ verts: half(2), isVulnerable: true }, { verts: half(-2), isVulnerable: false }], {
            tier: 3,
            fill: "#6ecfae",
            stroke: "#000",
            armorOutlineWidth: 0, //the white fill already shows it can't be hurt
            density: 0.006, //extra dense, each half is as heavy as a whole octagon at 0.003
            frictionAir: 0.03,
            isPushedWhole: true,
        })
        me.isBoss = true;
        me.damageReduction = 0.0941
        me.memory = 60 //1 to 2 seconds after it can't see the player's trail
        me.accelMag = 0.0007 * spawn.fasterBoss(1.2) //top speed is a little slower than the player runs
        me.turnRate = 0.01
        me.awake = 0 //fades the poles in and out, 0 to 1
        me.pole = 0 //1 is 2x speed, 0 is normal, -1 is 0.5x speed
        const slowSide = 0.293 * Math.PI //from the slow pole to normal speed. The slow side is smaller because it lasts longer: it turns past a player standing still in the same real time as the fast side
        me.poleAt = function (angle) { //angle from the fast pole
            const fromSlow = Math.PI - Math.abs(Math.atan2(Math.sin(angle), Math.cos(angle)))
            return fromSlow < slowSide ? -Math.cos(0.5 * Math.PI * fromSlow / slowSide) : Math.cos(0.5 * Math.PI * (Math.PI - fromSlow) / (Math.PI - slowSide))
        }
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.shellCenter.x, this.shellCenter.y)
            this.killShell()
        };
        const poles = { //white toward the fast pole, black toward the slow pole, and all of it shifts with the current speed
            do() { //one flat triangle out from each side of the boss, a conic gradient is about 10x slower on computers without a good graphics card
                simulation.removeEphemera(this)
                const { x, y } = me.shellCenter
                for (let i = 0; i < 8; i++) { //the fast pole is the corner in the middle of the white half, the slow pole is the opposite corner
                    const light = 0.3 * me.awake * me.poleAt((i + 0.5) * facet) + 0.2 * me.pole
                    const start = me.facing + i * facet
                    ctx.fillStyle = light > 0 ? `rgba(255,255,255,${1.3 * light})` : `rgba(0,0,0,${-light})`
                    ctx.beginPath()
                    ctx.moveTo(x, y)
                    ctx.lineTo(x + 50000 * Math.cos(start), y + 50000 * Math.sin(start)) //always past the edge of the screen
                    ctx.lineTo(x + 50000 * Math.cos(start + facet), y + 50000 * Math.sin(start + facet))
                    ctx.fill()
                }
            }
        }
        me.do = function () {
            this.stepShell()
            this.seePlayerByHistory(30); //follows where the player was in the last 5 seconds
            if (this.seePlayer.recall) {
                const push = Vector.mult(Vector.normalise(Vector.sub(this.seePlayer.position, this.shellCenter)), this.accelMag * simulation.delta * simulation.delta)
                this.shellVel.x += push.x
                this.shellVel.y += push.y
                this.healthBar3.call({ position: this.shellCenter, radius, health: this.health })
            }
            if (!this.isStunned) this.spin += 0.04 * (this.turnRate - this.spin) + this.frictionAir * this.turnRate //hits can turn it, then it goes back to its own speed, the last part makes up for air friction
            if (this.isSlowed) {
                this.shellVel.x *= 0.94
                this.shellVel.y *= 0.94
                this.spin *= 0.9
            }
            this.placeParts()
            this.awake = Math.max(0, Math.min(1, this.awake + (this.seePlayer.recall ? 0.03 : -0.03)))
            const toPlayer = Math.atan2(player.position.y - this.shellCenter.y, player.position.x - this.shellCenter.x)
            const pole = this.awake * this.poleAt(toPlayer - this.facing)
            this.pole += Math.max(-0.1, Math.min(0.1, pole - this.pole)) //no sudden jumps when they pass close to each other
            simulation.tempo = Math.max(0.5, Math.min(2, simulation.tempo * 2 ** this.pole))
            if (this.awake) simulation.ephemera.push(poles) //drawn later this cycle, on top of everything
        };
    },
    streamBoss(x, y, radius = 110) {
        let me = mobs.spawn(x, y, 5, radius, "rgb(245,180,255)");
        me.tier = 1
        me.isBoss = true;
        // me.accelMag = 0.00023 * simulation.accelScale;
        me.accelMag = 0.0001 * spawn.fasterBoss(1.2)
        me.restEnd = 100 + 170 * spawn.fasterBoss(0.6) //bursts of seekers until cycle 100, then it rests until this cycle
        // me.fireFreq = Math.floor(30 * simulation.CDScale)
        me.canFire = false;
        me.closestVertex1 = 0;
        me.closestVertex2 = 1;
        me.cycle = 0
        me.frictionStatic = 0;
        me.friction = 0;
        me.frictionAir = 0.022;
        me.memory = 240;
        me.repulsionRange = 1200000; //squared
        spawn.shield(me, x, y, 1);
        spawn.spawnOrbitals(me, radius + 50 + 200 * Math.random())

        Matter.Body.setDensity(me, 0.01); //extra dense //normal is 0.001 //makes effective life much larger
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            // this.vertices = Matter.Vertices.hull(Matter.Vertices.clockwiseSort(this.vertices)) //helps collisions functions work better after vertex have been changed
        };
        me.onDamage = function () { };
        me.damageReduction = 0.28
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar1()
            this.seePlayerCheck();
            this.checkStatus();
            this.attraction();
            this.repulsion();

            this.cycle++
            if (this.seePlayer.recall && ((this.cycle % 15) === 0)) {
                if (this.canFire) {
                    if (this.cycle > 100) {
                        this.cycle = 0
                        this.canFire = false
                        // Matter.Body.setAngularVelocity(this, 0.1)
                        // const forceMag = 0.01 * this.mass;
                        // const angle = Math.atan2(this.seePlayer.position.y - this.position.y, this.seePlayer.position.x - this.position.x);
                        // this.force.x -= 2 * forceMag * Math.cos(angle);
                        // this.force.y -= 2 * forceMag * Math.sin(angle); // - 0.0007 * this.mass; //antigravity
                    }
                    spawn.seeker(this.vertices[this.closestVertex1].x, this.vertices[this.closestVertex1].y, this.tier, 6)
                    Matter.Body.setDensity(mob[mob.length - 1], 0.000001); //normal is 0.001
                    const velocity = Vector.mult(Vector.normalise(Vector.sub(this.position, this.vertices[this.closestVertex1])), -10)
                    Matter.Body.setVelocity(mob[mob.length - 1], {
                        x: this.velocity.x + velocity.x,
                        y: this.velocity.y + velocity.y
                    });
                    spawn.seeker(this.vertices[this.closestVertex2].x, this.vertices[this.closestVertex2].y, this.tier, 6)
                    Matter.Body.setDensity(mob[mob.length - 1], 0.000001); //normal is 0.001
                    const velocity2 = Vector.mult(Vector.normalise(Vector.sub(this.position, this.vertices[this.closestVertex2])), -10)
                    Matter.Body.setVelocity(mob[mob.length - 1], {
                        x: this.velocity.x + velocity2.x,
                        y: this.velocity.y + velocity2.y
                    });
                } else if (this.cycle > this.restEnd) {
                    this.cycle = 0
                    this.canFire = true

                    //find closest 2 vertexes
                    let distance2 = Infinity
                    for (let i = 0; i < this.vertices.length; i++) {
                        const d = Vector.magnitudeSquared(Vector.sub(this.vertices[i], player.position))
                        if (d < distance2) {
                            distance2 = d
                            this.closestVertex2 = this.closestVertex1
                            this.closestVertex1 = i
                        }
                    }
                    if (this.closestVertex2 === this.closestVertex1) {
                        this.closestVertex2++
                        if (this.closestVertex2 === this.vertices.length) this.closestVertex2 = 0
                    }
                }
            }
        };
    },
    seeker(x, y, tier = 1, radius = 8, sides = 6) {
        //bullets
        let me = mobs.spawn(x, y, sides, radius, "rgba(255,0,255,1)");
        me.tier = tier
        me.stroke = "transparent";
        me.onHit = function () {
            this.explode(this.mass * 20);
        };
        Matter.Body.setDensity(me, 0.000015); //normal is 0.001
        me.timeLeft = 420 //* (0.8 + 0.4 * Math.random());
        const speed = spawn.fasterBoss(1.2) //faster mobs, push times speed squared and air friction times speed, so it flies the same paths faster
        me.accelMag = 0.00017 * simulation.accelScale * speed ** 2; //* (0.8 + 0.4 * Math.random())
        me.frictionAir = 0.01 * speed //* (0.8 + 0.4 * Math.random());
        me.restitution = 0.5;
        me.leaveBody = false;
        me.isDropPowerUp = false;
        me.isBadTarget = true;
        me.isMobBullet = true;
        me.collisionFilter.category = cat.mobBullet;
        me.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet;
        me.do = function () {
            if (this.timeLeft < 90) this.fill = `rgba(255,0,255,${0.3 + 0.7 * Math.min(90, this.timeLeft) / 90})`
            this.alwaysSeePlayer()
            this.attraction();
            this.timeLimit();
        };
    },
    AStar(x, y, tier = 2, radius = 12, sides = 6) { //a seeker that flies around walls and never runs out of time, unless it can't find the player for 4 seconds, from tier 3 it's 1.5x faster and its color shows how far it still has to fly
        const isTier3 = tier > 2
        let me = mobs.spawn(x, y, sides, radius, "rgba(255,110,0,1)");
        me.tier = tier
        me.stroke = "transparent";
        me.onHit = function () {
            this.explode(this.mass * 20);
        };
        Matter.Body.setDensity(me, 0.000015 * (8 / radius) ** 2); //the same mass as a seeker at any size, so it isn't tougher and doesn't hit harder
        me.health = 0.05 //dies to almost anything
        const speed = 0.8 * spawn.fasterBoss(1.2) * (isTier3 ? 1.5 : 1)
        me.frictionAir = 0.025 * speed
        const topAccel = 16 * me.frictionAir / simulation.delta ** 2 //a top speed of 16, so it can't pass through thin platforms
        me.accelMag = Math.min(topAccel, 0.000425 * simulation.accelScale * speed ** 2) //0.8x the top speed of a seeker, with tighter turns
        me.friction = 0 //slides off corners instead of getting stuck on them
        me.frictionStatic = 0
        me.restitution = 0.5;
        me.leaveBody = false;
        me.isDropPowerUp = false;
        me.isBadTarget = true;
        me.isMobBullet = true;
        me.collisionFilter.category = cat.mobBullet;
        me.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet | cat.mobBullet; //bounces off other AStars so they don't clump, other mob bullets don't have mobBullet in their mask
        me.timeLeft = 240
        me.seePlayer.yes = true //so it doesn't wake nearby mobs
        me.locatePlayer()
        me.lane = Math.floor(Math.random() * pathFinding.lanes) //some take the fastest way, some wander
        me.route = pathFinding.toPlayer(me.position, radius) //the fastest way until it starts looking, so a launch doesn't need every lane at once
        me.coast = 0 //cycles before it starts steering, set after launching it
        me.volley = null //AStars launched together, the ones with less far to go slow down so they all arrive at about the same time
        me.pathLength = pathFinding.routeLength(me.position, me.route, me.playerTarget())
        if (isTier3) me.fill = pathFinding.lengthColor(me.pathLength)
        const accelMag = me.accelMag
        me.pace = function () {
            let longest = this.pathLength
            for (const who of this.volley) if (who.alive && who.route) longest = Math.max(longest, who.pathLength)
            this.accelMag = longest ? accelMag * Math.max(0.5, this.pathLength / longest) : accelMag
        }
        me.do = function () {
            this.findRoute()
            if (isTier3 && this.route && !((simulation.cycle + this.idlePhase) % 12)) {
                this.pathLength = pathFinding.routeLength(this.position, this.route, this.routeEnd())
                if (this.volley) this.pace()
            }
            if (this.route && !m.isCloak) this.timeLeft = 240
            const alpha = 0.3 + 0.7 * Math.min(90, this.timeLeft) / 90
            this.fill = isTier3 ? pathFinding.lengthColor(this.pathLength, alpha) : `rgba(255,110,0,${alpha})`
            if (this.coast > 0) this.coast--
            else this.pathAttraction()
            this.timeLimit();
        };
    },
    spawner(x, y, radius = 55 + Math.ceil(Math.random() * 50)) {
        let me = mobs.spawn(x, y, 4, radius, "rgb(255,150,0)");
        me.tier = 2
        me.g = 0.0004; //required if using this.gravity
        me.accelMag = 0.001 * simulation.accelScale * spawn.fasterMobs(1.2);
        me.leaveBody = false;
        me.onDeath = function () { //run this function on death
            for (let i = 0; i < Math.ceil(this.mass * 0.15 + Math.random() * 2.5); ++i) {
                spawn.spawns(this.position.x + (Math.random() - 0.5) * radius * 2.5, this.position.y + (Math.random() - 0.5) * radius * 2.5, this.tier);
                Matter.Body.setVelocity(mob[mob.length - 1], { x: this.velocity.x + (Math.random() - 0.5) * 15, y: this.velocity.y + (Math.random() - 0.5) * 15 });
            }
        };
        spawn.shield(me, x, y);
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar2()
            this.gravity();
            this.seePlayerCheck();
            this.checkStatus();
            this.attraction();
        };
    },
    spawns(x, y, tier = 2, radius = 15) {
        let me = mobs.spawn(x, y, 4, radius, "rgb(255,0,0)");
        me.onHit = function () { //run this function on hitting player
            this.explode();
        };
        me.collisionFilter.mask = cat.player | cat.bullet | cat.body | cat.map | cat.mob
        Matter.Body.setDensity(me, 0.0001); //normal is 0.001
        me.g = 0.00002; //required if using this.gravity 
        me.accelMag = 0.00012 * simulation.accelScale * spawn.fasterMobs(1.2);
        me.isDropPowerUp = false
        me.leaveBody = false;
        me.seePlayerFreq = Math.floor((80 + 50 * Math.random()));
        me.frictionAir = 0.004;
        me.do = function () {
            this.gravity();
            this.seePlayerCheck();
            this.checkStatus();
            this.attraction();
        };
    },
    exploder(x, y, radius = 40 + Math.ceil(Math.random() * 50)) {
        let me = mobs.spawn(x, y, 4, radius, "rgb(255,0,0)");
        me.tier = 1
        Matter.Body.setDensity(me, 0.0013); //normal is 0.001
        me.onHit = function () {
            //run this function on hitting player
            this.explode(2.5 * this.mass);
        };
        me.g = 0.0004; //required if using this.gravity
        me.accelMag = 0.001 * simulation.accelScale * spawn.fasterMobs(1.2);
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar1()
            //draw aura 
            ctx.beginPath();
            const vertices = this.vertices;
            ctx.moveTo(vertices[0].x, vertices[0].y);
            for (let j = 1, len = vertices.length; j < len; ++j) ctx.lineTo(vertices[j].x, vertices[j].y);
            ctx.lineTo(vertices[0].x, vertices[0].y);
            ctx.strokeStyle = `rgba(255,0,50,${0.13 + 0.45 * Math.random()})`
            ctx.lineWidth = 30
            ctx.stroke();
            ctx.strokeStyle = "rgba(255,0,50,0.1)"
            ctx.lineWidth = 70
            ctx.stroke();

            this.gravity();
            this.seePlayerCheck();
            this.checkStatus();
            this.attraction();
        };
    },
    tubeWormBoss(x, y, radius = 40) {
        let me = mobs.spawn(x, y, 0, radius, "rgb(167, 0, 114)");
        me.tier = 1
        Matter.Body.setDensity(me, 0.06); //extra dense //normal is 0.001 //makes effective life much larger
        me.isBoss = true;
        me.damageReduction = 0.35
        me.startingDamageReduction = me.damageReduction
        me.isInvulnerable = false
        me.nextHealthThreshold = 0.75
        me.invulnerableCount = 0
        me.accelMag = 0.00018 * spawn.fasterBoss(1.2) //faster mobs, the tail trails farther behind when it moves faster
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4 //0.75,0.5,0.25
                this.invulnerableCount = 240
                this.isInvulnerable = true
                this.damageReduction = 0
                this.accelMag *= 3
                // console.log(tail.segments)
                const who = tail.segments[tail.segments.length - 1]
                for (let i = 0; i < 4; i++) {
                    tail.segments.push({
                        x: who.x,
                        y: who.y,
                        vx: who.vx,
                        vy: who.vy
                    });
                }
            }
        };

        class Scarf {
            constructor(length = 5, dmg = 0.15 * me.damageScale()) {
                this.damage = dmg
                this.segments = [];
                this.friction = 0.4;   // 0 to 1 (lower is "thicker" air)
                // this.gravity = 0.;     // Downward pull
                this.stiffness = 0.05;   // How fast it snaps back
                for (let i = 0; i < length; i++) {
                    this.segments.push({ x: me.position.x, y: me.position.y, vx: 0, vy: 0 });
                }
            }
            update(anchorX, anchorY) {
                //head
                this.segments[0].x = anchorX;
                this.segments[0].y = anchorY;
                //body
                for (let i = 1; i < this.segments.length; i++) {
                    let seg = this.segments[i];
                    let prev = this.segments[i - 1];
                    seg.vx += (prev.x - seg.x) * this.stiffness;
                    seg.vy += (prev.y - seg.y) * this.stiffness;
                    // seg.vy += this.gravity;
                    seg.vx *= this.friction;
                    seg.vy *= this.friction;
                    seg.x += seg.vx;
                    seg.y += seg.vy;
                }
            }
            draw(strokeStyle) {
                // for (let i = 0; i < this.segments.length; i++) {
                //     ctx.beginPath();
                //     ctx.arc(this.segments[i].x, this.segments[i].y, 30, 0, 2 * Math.PI);
                //     ctx.fillStyle = isInvulnerable ? "#fff" : "#f00"
                //     ctx.fill();
                // }
                ctx.beginPath();
                ctx.lineWidth = 2 * radius;
                ctx.lineJoin = "round";
                ctx.lineCap = "round";
                ctx.strokeStyle = strokeStyle

                ctx.moveTo(this.segments[0].x, this.segments[0].y);
                for (let i = 1; i < this.segments.length - 1; i++) {
                    const xc = (this.segments[i].x + this.segments[i + 1].x) / 2;
                    const yc = (this.segments[i].y + this.segments[i + 1].y) / 2;
                    ctx.quadraticCurveTo(this.segments[i].x, this.segments[i].y, xc, yc);
                }
                const last = this.segments[this.segments.length - 1];
                ctx.lineTo(last.x, last.y);

                ctx.stroke();
            }
            hits() {
                if (m.immuneCycle < m.cycle) {
                    for (let i = 1; i < this.segments.length - 1; i++) {
                        if (Matter.Query.rayAny([player], this.segments[i], this.segments[i + 1], 2 * radius)) { //hit width matches the drawn tail
                            m.immuneCycle = m.cycle + m.collisionImmuneCycles + 60
                            m.takeDamage(this.damage);
                            simulation.drawList.push({ //add dmg to draw queue
                                x: m.pos.x,
                                y: m.pos.y,
                                radius: this.damage * 1500,
                                color: "rgba(255, 0, 98, 0.5)",
                                time: 20
                            });

                            //reset tail length for a sec to prevent repeat damage
                            for (let i = 0; i < this.segments.length; i++) this.segments[i] = { x: me.position.x, y: me.position.y, vx: 0, vy: 0 }

                            break
                        }
                    }
                }
            }
        }
        me.do = function () { }
        const tail = new Scarf()

        //reset tail length (in case the mob is moved around after it spawned, like in flipped level)
        simulation.ephemera.push({
            cycle: 30,
            do() {
                this.cycle--
                if (this.cycle < 1) {
                    simulation.removeEphemera(this);
                }
                for (let i = 0; i < tail.segments.length; i++) tail.segments[i] = { x: me.position.x, y: me.position.y, vx: 0, vy: 0 }
            },
        })

        me.onDeath = function () {
            simulation.ephemera.push({
                cycle: 60,
                do() {
                    this.cycle--
                    tail.draw(`rgba(255, 0, 98, ${0.3 * this.cycle / 100})`)
                    if (this.cycle < 1) simulation.removeEphemera(this);
                },
            })
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        }
        me.onHit = function () { };
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar1()

            tail.update(this.position.x, this.position.y);
            tail.hits()

            this.seePlayerCheck();
            this.checkStatus();
            this.attraction();
            if (this.isPhaseInvulnerable) {
                tail.draw("rgba(255, 0, 98, 0.6)");
                this.invulnerableCount--
                if (this.invulnerableCount < 0) {
                    this.isInvulnerable = false
                    this.accelMag /= 3
                    this.damageReduction = this.startingDamageReduction
                }
                this.drawPhaseOutline()
            } else {
                tail.draw("rgba(255, 0, 98, 0.3)");
            }

        };
    },

    stentorBoss3(x, y) { //greener, splits into 8 phases with 3 fragments each, a bigger and stronger current, and moves faster
        spawn.stentorBoss(x, y, 60, {
            tier: 3, rgb: "30, 160, 135", dark: "5, 85, 65", stripe: "0, 72, 58", contractedRgb: "20, 118, 95",
            damageReduction: 0.153, phases: 8, fragments: 3, vortexRange: 1260, suck: 1.15, speed: 1.3, stalkMax: 720, contractCycles: 45
        })
    },
    stentorBoss(x, y, radius = 50, options = {}) { //a trumpet shaped ciliate that holds onto a surface with its foot, its cilia swirl you toward its mouth, it snaps shut when hit or touched then lunges back out, and each phase it lets go and swims to a new spot, tier 3 also leaves fragments that regrow
        const o = {
            tier: 1,
            rgb: "30, 145, 170", //blue-green
            dark: "5, 75, 90", //outlines and cilia
            stripe: "0, 65, 80",
            contractedRgb: "20, 105, 125",
            density: 0.003,
            damageReduction: 0.09,
            phases: 4, //lets go and swims somewhere new every 1/phases of health
            fragments: 0, //small stentors shed each phase
            vortexRange: 840,
            suck: 1.1, //scales the current's pull
            speed: 1, //scales swimming, feeding, and lunging, but not the contraction
            stalkMax: 620,
            contractCycles: 75, //how long it stays contracted
            ...options
        }
        const rgb = o.rgb
        const me = mobs.spawn(x, y, 0, radius, `rgb(${rgb})`);
        me.tier = o.tier
        me.isBoss = true;
        Matter.Body.setDensity(me, o.density); //normal is 0.001
        me.damageReduction = o.damageReduction
        me.startingDamageReduction = me.damageReduction
        me.isInvulnerable = false
        me.nextHealthThreshold = (o.phases - 1) / o.phases
        me.invulnerableCount = 0
        me.memory = Infinity //a player standing still out of sight leaves no history
        me.frictionAir = 0.04
        me.stroke = "transparent"
        me.accelMag = 0.0009 * o.speed * spawn.fasterBoss(1.2) //swimming
        me.stalkMax = o.stalkMax
        me.stalkMin = 1.3 * radius
        me.stalk = me.stalkMin //current stalk length
        me.reach = me.stalkMax //how far the stalk can extend toward its aim before a wall, updated every few cycles
        me.anchor = null //{ x, y, nx, ny } the holdfast foot and the surface's outward normal
        me.state = "swim" //swim, feed, contract, extend
        me.stateCycle = 1000 //starts high so it grabs the nearest surface right away
        me.disturb = 0 //recent damage, a big enough jolt makes it contract
        me.lastHealth = 1
        me.farCycles = 0 //cycles the player has been out of reach of the holdfast
        me.mouth = { x: 0, y: -1 } //direction the oral disk faces
        me.armor = 0.35 //damage taken while contracted into a ball
        const vortexRange = o.vortexRange

        me.setArmor = function () {
            this.damageReduction = this.isPhaseInvulnerable ? 0 : this.startingDamageReduction * (this.state === "contract" ? this.armor : 1)
        }
        me.setState = function (state) {
            this.state = state
            this.stateCycle = 0
            this.setArmor()
        }
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold && this.alive) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * o.phases) / o.phases
                this.isInvulnerable = true
                this.invulnerableCount = 200
                this.lastHealth = this.health
                this.anchor = null //lets go and swims somewhere new
                this.setState("swim")
                for (let i = 0; i < o.fragments; i++) this.shedFragment()
            }
        };
        me.onHit = function () { //touching a stentor makes it contract
            if (this.state === "feed") this.setState("contract")
        };
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        me.shedFragment = function () { //stentor fragments regrow into small stentors
            const frag = mobs.spawn(this.position.x, this.position.y, 0, 17, `rgb(${rgb})`);
            frag.tier = this.tier
            frag.isDropPowerUp = false
            frag.leaveBody = false
            frag.memory = Infinity
            frag.stroke = "transparent"
            frag.frictionAir = 0.03
            frag.accelMag = 0.0005 * simulation.accelScale
            frag.collisionFilter.mask = cat.player | cat.bullet | cat.body | cat.map //doesn't push the boss around
            const angle = 2 * Math.PI * Math.random()
            Matter.Body.setVelocity(frag, { x: 6 * Math.cos(angle), y: 6 * Math.sin(angle) });
            frag.do = function () {
                this.seePlayerByHistory(40);
                this.checkStatus();
                this.attraction();
                //tail and cilia, pointed along its velocity
                const speed = Vector.magnitude(this.velocity)
                const dir = speed > 0.3 ? Vector.mult(this.velocity, 1 / speed) : { x: 0, y: -1 }
                const tail = Vector.sub(this.position, Vector.mult(dir, 2.4 * this.radius))
                ctx.beginPath()
                ctx.moveTo(this.position.x - dir.y * this.radius * 0.8, this.position.y + dir.x * this.radius * 0.8)
                ctx.lineTo(tail.x, tail.y)
                ctx.lineTo(this.position.x + dir.y * this.radius * 0.8, this.position.y - dir.x * this.radius * 0.8)
                ctx.fillStyle = `rgba(${rgb}, 0.5)`
                ctx.fill()
                ctx.beginPath()
                const a0 = Math.atan2(dir.y, dir.x)
                for (let i = 0; i < 9; i++) {
                    const a = a0 - 1.3 + 2.6 * i / 8
                    const len = 5 + 4 * Math.sin(simulation.cycle * 0.4 - i * 0.7)
                    ctx.moveTo(this.position.x + this.radius * Math.cos(a), this.position.y + this.radius * Math.sin(a))
                    ctx.lineTo(this.position.x + (this.radius + len) * Math.cos(a + 0.3), this.position.y + (this.radius + len) * Math.sin(a + 0.3))
                }
                ctx.lineWidth = 1.5
                ctx.strokeStyle = `rgba(${o.dark}, 0.8)`
                ctx.stroke()
            }
        }
        me.findAnchor = function (target) { //rays out from the head, picks a surface spot it can reach that can see the target, about 2/3 of a stalk length away from it
            let best = null
            const rays = 24
            for (let i = 0; i < rays; i++) {
                const a = 2 * Math.PI * i / rays + 0.13
                const end = { x: this.position.x + this.stalkMax * Math.cos(a), y: this.position.y + this.stalkMax * Math.sin(a) }
                const hit = vertexCollision(this.position, end, [map])
                if (!hit.who) continue
                let normal = hit.v1 && hit.v2 ? Vector.normalise({ x: -(hit.v2.y - hit.v1.y), y: hit.v2.x - hit.v1.x }) : { x: -Math.cos(a), y: -Math.sin(a) }
                if (Vector.dot(normal, Vector.sub(this.position, hit)) < 0) normal = Vector.neg(normal)
                const out = { x: hit.x + 15 * normal.x, y: hit.y + 15 * normal.y }
                let score = 0.3 * Math.sqrt(hit.dist2)
                if (target) {
                    score += Math.abs(Vector.magnitude(Vector.sub(target, out)) - 0.65 * this.stalkMax)
                    if (Matter.Query.segmentAny(map, out, target)) score += 3000
                }
                if (!best || score < best.score) best = { x: hit.x, y: hit.y, nx: normal.x, ny: normal.y, score }
            }
            return best
        }
        me.attach = function (where) {
            this.anchor = where
            this.stalk = Math.max(this.stalkMin, Vector.magnitude(Vector.sub(this.position, where)))
            this.reach = this.stalkMax
            this.farCycles = 0
            this.setState("extend")
        }
        me.swim = function () {
            const target = this.seePlayer.recall ? this.seePlayer.position : null
            const accel = this.accelMag * (this.isPhaseInvulnerable ? 1.5 : 1)
            if (target) {
                const dir = Vector.normalise(Vector.sub(target, this.position))
                const wobble = 0.6 * Math.sin(simulation.cycle * 0.12) //helical swimming
                this.force.x += (dir.x - wobble * dir.y) * accel * this.mass
                this.force.y += (dir.y + wobble * dir.x) * accel * this.mass
            } else {
                this.force.y += 0.0002 * this.mass //sinks until it finds somewhere to hold on
            }
            const speed = Vector.magnitude(this.velocity)
            if (speed > 0.5) this.turnMouth(Vector.mult(this.velocity, 1 / speed), 0.1)
            //look for somewhere to hold on
            if (!this.isPhaseInvulnerable && this.stateCycle > 40 && !(this.stateCycle % 15)) {
                const where = this.findAnchor(target)
                if (where && (where.score < 3000 || this.stateCycle > 600 || !target)) this.attach(where)
            }
        }
        me.turnMouth = function (dir, rate) {
            this.mouth = Vector.normalise({ x: (1 - rate) * this.mouth.x + rate * dir.x, y: (1 - rate) * this.mouth.y + rate * dir.y })
        }
        me.hold = function () { //moves the head on its stalk
            const foot = this.anchor
            const normal = { x: foot.nx, y: foot.ny }
            const target = this.seePlayer.recall ? this.seePlayer.position : null
            const footOut = { x: foot.x + 10 * normal.x, y: foot.y + 10 * normal.y }
            //aim at the player, but stay on the open side of the surface
            const targetDist = target ? Vector.magnitude(Vector.sub(target, foot)) : this.stalkMax
            let aim = target ? Vector.normalise(Vector.sub(target, foot)) : normal
            const lean = Vector.dot(aim, normal)
            if (lean < 0.08) aim = Vector.normalise(Vector.add(aim, Vector.mult(normal, 2 * (0.08 - lean)))) //can curve down low to reach a player on the ground, but not into the surface
            if (!(simulation.cycle % 8)) {
                const hit = vertexCollision(footOut, Vector.add(footOut, Vector.mult(aim, this.stalkMax)), [map])
                this.reach = hit.who ? Math.max(this.stalkMin, Math.sqrt(hit.dist2) - 1.1 * this.radius) : this.stalkMax
                //let go if the player stays out of reach
                if (this.state === "feed" && target) {
                    const far = targetDist > this.stalkMax + 450 || Matter.Query.segmentAny(map, footOut, target)
                    this.farCycles = far ? this.farCycles + 8 : 0
                    if (this.farCycles > 150) {
                        this.anchor = null
                        this.setState("swim")
                        this.stateCycle = 40
                        return
                    }
                }
            }
            //feeding hovers back from the player so the current can pull them in, the lunge goes right through them
            const along = this.state === "extend" ? targetDist + this.radius : Math.max(this.stalkMin, targetDist - 220)
            const length = this.state === "contract" ? this.stalkMin : Math.min(this.stalk, this.reach, along)
            const goal = Vector.add(foot, Vector.mult(this.state === "contract" ? normal : aim, length))
            const accel = { feed: 0.0006 * o.speed, extend: 0.003 * o.speed, contract: 0.0022 }[this.state]
            const toGoal = Vector.sub(goal, this.position)
            const dist = Vector.magnitude(toGoal)
            if (dist > 1) {
                const mag = Math.min(accel, accel * dist / 80) * this.mass / dist
                this.force.x += toGoal.x * mag
                this.force.y += toGoal.y * mag
            }
            //the stalk is a leash
            const fromFoot = Vector.sub(this.position, foot)
            const stretch = Vector.magnitude(fromFoot) - this.stalk - 20
            if (stretch > 0) {
                const mag = Math.min(0.0015, 0.00002 * stretch) * this.mass / (stretch + this.stalk + 20)
                this.force.x -= fromFoot.x * mag
                this.force.y -= fromFoot.y * mag
            }
            //mouth faces out along the stalk, turned toward the player
            const stalkDir = Vector.normalise(fromFoot)
            const look = target ? Vector.normalise(Vector.add(stalkDir, Vector.normalise(Vector.sub(target, this.position)))) : stalkDir
            this.turnMouth(look, 0.08)
        }
        me.vortex = function () { //the cilia's feeding current pulls the player and blocks toward the center of its body
            const pull = (who, accel, antiGravity, swirl) => {
                const sub = Vector.sub(this.position, who.position)
                const dist = Vector.magnitude(sub)
                if (dist > vortexRange || dist < 1 || Vector.dot(sub, this.mouth) > 0.3 * dist) return //only in front of the mouth
                const close = dist < 0.8 * vortexRange ? 3 - 2.5 * dist / vortexRange : 1 //up to 3x stronger, ramping up from 4/5 of the range in to the center
                const f = close * (1 - dist / vortexRange) * o.suck * accel * who.mass / dist
                who.force.x += (sub.x - swirl * sub.y) * f //in and around
                who.force.y += (sub.y + swirl * sub.x) * f - antiGravity * (1 - dist / vortexRange) * simulation.g * who.mass
            }
            if (!m.isCloak) pull(player, 0.00264 * (m.onGround ? 1.8 : 1), 0, 0.15)
            for (let i = 0, len = body.length; i < len; i++) {
                if (!body[i].isStatic && !body[i].isNotHoldable) pull(body[i], 0.00088, 0.7, 0.5)
            }
        }
        const coneHalf = Math.acos(-0.3) //matches Vector.dot(sub, this.mouth) <= 0.3 * dist (~215 degrees)
        me.drawRings = function () { //a faint cone over the current's range, with arc rings that shrink from its edge into the center of the body
            const x = this.position.x
            const y = this.position.y
            const mouthAngle = Math.atan2(this.mouth.y, this.mouth.x)
            const startAngle = mouthAngle - coneHalf
            const endAngle = mouthAngle + coneHalf
            ctx.beginPath()
            ctx.moveTo(x, y)
            ctx.arc(x, y, vortexRange, startAngle, endAngle)
            ctx.closePath()
            ctx.fillStyle = "rgba(0, 120, 160, 0.04)"
            ctx.fill()
            const rings = 3
            const period = 150 //cycles for a ring to reach the center
            ctx.lineWidth = 3
            for (let i = 0; i < rings; i++) {
                const t = (this.stateCycle / period + (i + 0.5) / rings) % 1 //every ring is already partway in when feeding starts
                ctx.beginPath()
                ctx.arc(x, y, vortexRange * (1 - Math.pow(t, 1.5)), startAngle, endAngle) //speeds up as it nears the center
                ctx.strokeStyle = `rgba(0, 120, 75, ${0.35 * Math.min(1, 5 * t)})`
                ctx.stroke()
            }
        }
        const steps = 14
        me.stalkSamples = Array.from({ length: steps + 1 }, (_, i) => ({
            t: i / steps, taper: Math.pow(i / steps, 2.5), x: 0, y: 0, w: 0, offsetX: 0, offsetY: 0
        })) //shared by the outline, pigment stripes, and stalk drag
        me.stalkDrag = function () { //the stalk is sticky, walking through it slows the player down a lot and drains energy
            const samples = this.stalkSamples
            for (let i = 0, len = samples.length - 3; i < len; i++) { //skips the end in the head
                const dx = player.position.x - samples[i].x
                const dy = player.position.y - samples[i].y
                const reach = samples[i].w + 25 //about the player's half width
                if (dx * dx + dy * dy < reach * reach) {
                    Matter.Body.setVelocity(player, { x: 0.6 * player.velocity.x, y: 0.6 * player.velocity.y })
                    if (m.energy > 0) m.energy = Math.max(0, m.energy - 0.005) //and drains energy
                    return
                }
            }
        }
        me.drawCell = function () {
            const H = this.position
            const contracted = this.state === "contract" ? Math.min(1, this.stateCycle / 8) : 0
            let B, C //stalk base and curve control point
            if (this.anchor) {
                const n = { x: this.anchor.nx, y: this.anchor.ny }
                B = this.anchor
                C = Vector.add(B, Vector.mult(n, 0.5 * Vector.magnitude(Vector.sub(H, B))))
            } else { //swimming, the trumpet trails behind
                const wag = 0.4 * Math.sin(simulation.cycle * 0.12)
                const back = Vector.mult(this.mouth, -this.radius)
                B = Vector.add(H, Vector.mult(Vector.rotate(back, -wag), 2.4))
                C = Vector.add(H, Vector.mult(Vector.rotate(back, wag), 1.2))
            }
            //trumpet outline
            const samples = this.stalkSamples
            ctx.beginPath()
            for (let i = 0; i < samples.length; i++) {
                const point = samples[i]
                const t = point.t, u = 1 - t
                point.x = u * u * B.x + 2 * u * t * C.x + t * t * H.x
                point.y = u * u * B.y + 2 * u * t * C.y + t * t * H.y
                point.w = Math.min(0.95 * this.radius, (6 + (0.95 * this.radius - 6) * point.taper) * (1 + 0.6 * contracted))
                const dx = u * (C.x - B.x) + t * (H.x - C.x)
                const dy = u * (C.y - B.y) + t * (H.y - C.y)
                const scale = point.w / (Math.sqrt(dx * dx + dy * dy) || 1)
                point.offsetX = -dy * scale
                point.offsetY = dx * scale
                if (i === 0) ctx.moveTo(point.x + point.offsetX, point.y + point.offsetY)
                else ctx.lineTo(point.x + point.offsetX, point.y + point.offsetY)
            }
            for (let i = samples.length - 1; i >= 0; i--) {
                const point = samples[i]
                ctx.lineTo(point.x - point.offsetX, point.y - point.offsetY)
            }
            ctx.closePath()
            ctx.fillStyle = `rgba(${rgb}, ${0.5 + 0.3 * contracted})`
            ctx.fill()
            ctx.lineWidth = 2
            ctx.strokeStyle = `rgba(${o.dark}, 0.6)`
            ctx.stroke()
            //pigment stripes
            ctx.beginPath()
            for (const s of [-0.55, 0, 0.55]) {
                for (let i = 0; i < samples.length; i++) {
                    const point = samples[i]
                    const x = point.x + s * point.offsetX
                    const y = point.y + s * point.offsetY
                    if (i === 0) ctx.moveTo(x, y)
                    else ctx.lineTo(x, y)
                }
            }
            ctx.lineWidth = 1.5
            ctx.strokeStyle = `rgba(${o.stripe}, 0.35)`
            ctx.stroke()
            //head
            ctx.beginPath()
            ctx.arc(H.x, H.y, this.radius, 0, 2 * Math.PI)
            ctx.fillStyle = contracted ? `rgb(${o.contractedRgb})` : `rgb(${rgb})`
            ctx.fill()
            //oral disk, a crown of membranelles beating in metachronal waves
            const a0 = Math.atan2(this.mouth.y, this.mouth.x)
            const beat = this.state === "feed" ? 1 : this.state === "swim" ? 0.7 : 0.3
            ctx.beginPath()
            for (let i = 0; i < 28; i++) {
                const a = a0 - 1.9 + 3.8 * i / 27
                const len = beat * (16.5 + 12 * Math.sin(simulation.cycle * 0.35 - i * 0.6)) * (1 - 0.8 * contracted)
                const bend = 0.5 * Math.sin(simulation.cycle * 0.35 - i * 0.6 + 1)
                ctx.moveTo(H.x + this.radius * Math.cos(a), H.y + this.radius * Math.sin(a))
                ctx.lineTo(H.x + (this.radius + len) * Math.cos(a + 0.15 * bend), H.y + (this.radius + len) * Math.sin(a + 0.15 * bend))
            }
            ctx.lineWidth = 2
            ctx.strokeStyle = `rgba(${o.dark}, 0.8)`
            ctx.stroke()
        }
        me.do = function () {
            this.seePlayerByHistory(60);
            this.checkStatus();
            this.stateCycle++
            //a jolt of damage makes it contract
            this.disturb = 0.97 * this.disturb + Math.max(0, this.lastHealth - this.health)
            this.lastHealth = this.health
            if (this.disturb > 0.035 && this.state === "feed") this.setState("contract")

            if (this.anchor) {
                if (this.state === "feed") {
                    if (this.stateCycle > 300) this.setState("contract")
                } else if (this.state === "contract") {
                    this.stalk = Math.max(this.stalkMin, this.stalk - 30)
                    if (this.stateCycle > o.contractCycles) this.setState("extend")
                } else if (this.state === "extend") {
                    this.stalk = Math.min(this.stalkMax, this.stalk + 12)
                    if (this.stalk === this.stalkMax && this.stateCycle > 30) this.setState("feed")
                }
                if (this.anchor) this.hold()
            } else {
                this.swim()
            }
            if (this.state === "feed" && !this.isStunned) this.drawRings() //behind the body
            this.drawCell()
            this.stalkDrag()
            if (this.state === "feed" && !this.isStunned) this.vortex()
            if (this.seePlayer.recall) this["healthBar" + o.tier]()
            if (this.isPhaseInvulnerable) {
                this.invulnerableCount--
                if (this.invulnerableCount < 0) {
                    this.isInvulnerable = false
                    this.setArmor()
                }
                this.drawPhaseOutline()
            }
        };
    },
    snakeSpitBoss(x, y, radius = 50) {
        let angle = Math.PI
        const tailRadius = 300

        const color1 = "rgb(235,180,255)"
        let me = mobs.spawn(x + tailRadius * Math.cos(angle), y + tailRadius * Math.sin(angle), 8, radius, color1); //"rgb(55,170,170)"
        me.tier = 3
        me.isBoss = true;
        me.accelMag = (0.0001 + 0.0004 * Math.sqrt(simulation.accelScale)) * spawn.fasterBoss(1.2)
        me.restTime = 150 * spawn.fasterBoss(0.6) //cycles it rests between bursts of seekers
        // me.accelMag = 0.0004 + 0.0002 * Math.sqrt(simulation.accelScale)
        me.memory = 250;
        me.laserRange = 500;
        Matter.Body.setDensity(me, 0.0022 + 0.00022 * Math.sqrt(simulation.difficulty)); //extra dense //normal is 0.001 //makes effective life much larger
        me.startingDamageReduction = 0.14
        me.damageReduction = 0
        me.isInvulnerable = true

        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        me.canFire = false;
        me.closestVertex1 = 0;
        me.cycle = 0
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar3()
            this.seePlayerByHistory(40)
            this.checkStatus();
            this.attraction();
            this.cycle++
            if (this.seePlayer.recall && ((this.cycle % 10) === 0)) {
                if (this.canFire) {
                    if (this.cycle > 150) {
                        this.cycle = 0
                        this.canFire = false
                    }
                    spawn.seeker(this.vertices[this.closestVertex1].x, this.vertices[this.closestVertex1].y, this.tier, 6)
                    Matter.Body.setDensity(mob[mob.length - 1], 0.000001); //normal is 0.001
                    const velocity = Vector.mult(Vector.normalise(Vector.sub(this.vertices[this.closestVertex1], this.position)), 20)
                    Matter.Body.setVelocity(mob[mob.length - 1], { x: this.velocity.x + velocity.x, y: this.velocity.y + velocity.y });
                } else if (this.cycle > this.restTime) {
                    this.cycle = 0
                    this.canFire = true
                    //find closest 2 vertexes
                    let distance2 = Infinity
                    for (let i = 0; i < this.vertices.length; i++) {
                        const d = Vector.magnitudeSquared(Vector.sub(this.vertices[i], player.position))
                        if (d < distance2) {
                            distance2 = d
                            // this.closestVertex2 = this.closestVertex1
                            this.closestVertex1 = i
                        }
                    }
                }
            }
            if (this.isPhaseInvulnerable) {
                ctx.beginPath();
                let vertices = this.vertices;
                ctx.moveTo(vertices[0].x, vertices[0].y);
                for (let j = 1; j < vertices.length; j++) ctx.lineTo(vertices[j].x, vertices[j].y);
                ctx.lineTo(vertices[0].x, vertices[0].y);
                ctx.lineWidth = 20;
                ctx.strokeStyle = "rgba(255,255,255,0.7)";
                ctx.stroke();
            }
        };
        spawn.snakeTail(me, x, y, angle, tailRadius, (who, i) => { who.fill = i % 2 ? color1 : "#778" }) //alternating colors
    },
    dragonFlyBoss(x, y, radius = 42) { //snake boss with a laser head
        let angle = Math.PI
        const tailRadius = 300
        let me = mobs.spawn(x + tailRadius * Math.cos(angle), y + tailRadius * Math.sin(angle), 8, radius, "#000"); //"rgb(55,170,170)"
        me.tier = 1
        me.isBoss = true;
        Matter.Body.setDensity(me, 0.002); //extra dense //normal is 0.001 //makes effective life much larger
        me.startingDamageReduction = 0.1
        me.damageReduction = 0
        me.isInvulnerable = true

        me.accelMag = 0.00055 * spawn.fasterBoss(1.2)
        me.memory = 250;
        me.seePlayerFreq = 13
        me.flapRate = 0.4
        me.flapArc = 0.2 //don't go past 1.57 for normal flaps
        me.wingLength = 150
        me.ellipticity = 0.3
        me.angleOff = 0.4

        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            for (let i = 0, len = mob.length; i < len; i++) {
                if (this.id === mob[i].snakeHeadID && mob[i].alive) mob[i].death()
            }
        };
        me.do = function () {
            if (this.seePlayer.recall) this.healthBar1()
            this.seePlayerByHistory(40)
            this.checkStatus();
            this.attraction();

            let a //used to set the angle of wings
            if (this.isPhaseInvulnerable) {
                ctx.beginPath();
                let vertices = this.vertices;
                ctx.moveTo(vertices[0].x, vertices[0].y);
                for (let j = 1; j < vertices.length; j++) ctx.lineTo(vertices[j].x, vertices[j].y);
                ctx.lineTo(vertices[0].x, vertices[0].y);
                ctx.lineWidth = 12;
                ctx.strokeStyle = "rgba(255,255,255,0.9)";
                ctx.stroke();
                const sub = Vector.sub(this.position, this.snakeBody1.position)
                a = Math.atan2(sub.y, sub.x)
            } else {
                a = Math.atan2(this.velocity.y, this.velocity.x)
            }

            ctx.fillStyle = `hsla(${160 + 40 * Math.random()}, 100%, ${25 + 25 * Math.random() * Math.random()}%, 0.9)`; //"rgba(0,235,255,0.3)";   // ctx.fillStyle = `hsla(44, 79%, 31%,0.4)`; //"rgba(0,235,255,0.3)";
            this.wing(a + Math.PI / 2 + this.angleOff + this.flapArc * Math.sin(simulation.cycle * this.flapRate), this.wingLength, this.ellipticity)
            this.wing(a - Math.PI / 2 - this.angleOff - this.flapArc * Math.sin(simulation.cycle * this.flapRate), this.wingLength, this.ellipticity)
            this.wing(a - Math.PI / 2 + this.angleOff + this.flapArc * Math.sin(simulation.cycle * this.flapRate), this.wingLength, this.ellipticity)
            this.wing(a + Math.PI / 2 - this.angleOff - this.flapArc * Math.sin(simulation.cycle * this.flapRate), this.wingLength, this.ellipticity)
        };

        spawn.snakeTail(me, x, y, angle, tailRadius, (who, i) => {
            who.damageReduction = 0.05
            who.fill = `hsl(${160 + 40 * Math.random()}, 100%, ${5 + 25 * Math.random() * Math.random()}%)`
            if (i === 0) me.snakeBody1 = who //track this segment, so the difference in position between this segment and the head can be used to angle the wings
        })
    },
    snakeTail(me, x, y, angle, tailRadius, setup = () => { }) { //tail of snakeBody mobs, the head can be hurt after the first few segments die
        angle -= 0.07 //extra space to give head room
        let previousTailID = 0
        const nodes = Math.min(10 + Math.ceil(0.6 * simulation.difficulty), 60)
        for (let i = 0; i < nodes; ++i) {
            angle -= 0.1
            spawn.snakeBody(x + tailRadius * Math.cos(angle), y + tailRadius * Math.sin(angle), me.tier, i === 0 ? 25 : 20);
            const who = mob[mob.length - 1]
            if (i < 4) who.snakeHeadID = me.id
            who.previousTailID = previousTailID
            previousTailID = who.id
            setup(who, i)
        }
        const stiffness = 1
        const damping = 1
        spawn.constrain2AdjacentMobs(nodes, stiffness, false, damping);
        for (let i = 0; i < 3; i++) { //constraint with first 3 mobs in line
            consBB[consBB.length] = Constraint.create({ bodyA: mob[mob.length - nodes + i], bodyB: me, stiffness, damping });
            Composite.add(engine.world, consBB[consBB.length - 1]);
        }
    },
    snakeBody(x, y, tier, radius = 10) {
        let me = mobs.spawn(x, y, 8, radius, "rgba(0,180,180,0.4)");
        me.tier = tier
        me.collisionFilter.mask = cat.bullet | cat.player | cat.body //| cat.mob 
        me.damageReduction = 0.031
        Matter.Body.setDensity(me, 0.0001); //normal is 0.001

        // me.accelMag = 0.0007 * simulation.accelScale;
        me.leaveBody = Math.random() < 0.33;
        me.isDropPowerUp = false;
        me.frictionAir = 0;
        me.isSnakeTail = true;
        me.stroke = "transparent"
        me.onDeath = function () {
            spawn.afterDelay(30, () => { //the next segment dies, unlock the head, and damage the rest of the tail
                for (let i = 0, len = mob.length; i < len; i++) {
                    if (this.id === mob[i].previousTailID && mob[i].alive) mob[i].death()
                    if (this.snakeHeadID === mob[i].id) {
                        mob[i].isInvulnerable = false
                        mob[i].damageReduction = mob[i].startingDamageReduction
                    } else if (mob[i].isSnakeTail) {
                        //damage all snake tails
                        mob[i].health *= 0.95
                    }
                }
            }, 500);
        };
        me.do = function () {
            this.checkStatus();
        };
        // me.doActive = function() {
        //     this.checkStatus();
        //     this.alwaysSeePlayer();
        //     this.attraction();
        // };
    },
    tetherBoss(x, y, constraint = { x: x, y: y - 500 }, radius = 90) { //constraint is where its tether is pinned, above it if not given
        // constrained mob boss for the towers level
        // often has a ring of mobs around it
        let me = mobs.spawn(x, y, 8, radius, "rgb(0,60,80)");
        me.isBoss = true;
        Matter.Body.setDensity(me, 0.0006 + 0.0001 * Math.sqrt(simulation.difficulty)); //extra dense //normal is 0.001 //makes effective life much larger
        me.damageReduction = 0.27
        me.startingDamageReduction = me.damageReduction
        me.isInvulnerable = false
        me.nextHealthThreshold = 0.75
        me.invulnerableCount = 0
        me.g = 0.0001; //required if using this.gravity
        me.accelMag = (0.0012 + 0.0013 * simulation.accelScale) * spawn.fasterBoss(1.2);
        me.memory = 20;
        me.repulsionRange = 1800 * 1800

        const constraint1 = cons[cons.length] = Constraint.create({
            pointA: { x: constraint.x, y: constraint.y },
            bodyB: me,
            stiffness: 0.00012
        });
        Composite.add(engine.world, cons[cons.length - 1]);

        spawn.shield(me, x, y, 1);
        spawn.afterDelay(6, () => { if (me.alive) spawn.spawnOrbitals(me, radius + 50 + 200 * Math.random()) }); //wait so the tether constraint doesn't attach to an orbital
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            this.removeCons(); //remove constraint
            me.spawnBabies(0.05 * simulation.difficulty + 1, "flutter", 9)
        };
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold && this.alive && this.health > 0) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4
                this.invulnerableCount = 60 + Math.floor(30 * Math.random()) + simulation.difficultyMode * 10
                this.isInvulnerable = true
                this.damageReduction = 0
            }
        };
        me.do = function () {
            this.gravity();
            //draw
            ctx.beginPath();
            ctx.moveTo(constraint1.pointA.x, constraint1.pointA.y);
            ctx.lineTo(constraint1.bodyB.position.x + constraint1.pointB.x, constraint1.bodyB.position.y + constraint1.pointB.y);
            ctx.lineWidth = 1
            ctx.strokeStyle = "rgba(0,0,0,0.2)";
            ctx.stroke();

            if (this.isPhaseInvulnerable) {
                this.repulsion();
                this.invulnerableCount--
                if (this.invulnerableCount < 0) {
                    this.isInvulnerable = false
                    this.damageReduction = this.startingDamageReduction
                    this.frictionAir = 0.05
                    me.spawnBabies(0.07 * simulation.difficulty + 2, "flutter", 9)
                    if (this.radius > 15) {
                        const scale = 0.88;
                        Matter.Body.scale(this, scale, scale);
                        this.radius *= scale;
                    }
                }
                this.drawPhaseOutline()
            } else {
                this.seePlayerCheck();
                this.attraction();
                this.checkStatus();
            }
        };
    },
    tetherBoss4(x, y, constraint = { x: x, y: y - 500 }, radius = 90) { //constraint is where its tether is pinned, above it if not given
        // constrained mob boss for the towers level
        // often has a ring of mobs around it
        let me = mobs.spawn(x, y, 8, radius, "rgb(0,60,80)");
        me.isBoss = true;
        me.tier = 4
        Matter.Body.setDensity(me, 0.0006 + 0.0001 * Math.sqrt(simulation.difficulty)); //extra dense //normal is 0.001 //makes effective life much larger
        me.damageReduction = 0.27
        me.startingDamageReduction = me.damageReduction
        me.isInvulnerable = false
        me.nextHealthThreshold = 0.75
        me.invulnerableCount = 0
        me.g = 0.0001; //required if using this.gravity
        me.accelMag = 0.005 * spawn.fasterBoss(1.2)
        me.memory = 20;
        me.repulsionRange = 3000 * 3000

        cons[cons.length] = Constraint.create({
            pointA: { x: constraint.x, y: constraint.y },
            bodyB: me,
            stiffness: 0.00006
        });
        Composite.add(engine.world, cons[cons.length - 1]);

        spawn.shield(me, x, y, 1);
        spawn.afterDelay(6, () => { if (me.alive) spawn.spawnOrbitals(me, radius + 50 + 200 * Math.random()) }); //wait so the tether constraint doesn't attach to an orbital
        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
            this.removeCons(); //remove constraint
            me.spawnBabies(0.05 * simulation.difficulty + 1, "flutter", 9)
        };
        me.onDamage = function () {
            if (this.health < this.nextHealthThreshold && this.alive) {
                this.health = this.nextHealthThreshold - 0.01
                this.nextHealthThreshold = Math.floor(this.health * 4) / 4
                this.invulnerableCount = 60 + Math.floor(30 * Math.random()) + simulation.difficultyMode * 10
                this.isInvulnerable = true
                this.damageReduction = 0
            }
        };
        me.do = function () {
            this.gravity();
            if (this.isPhaseInvulnerable) {
                this.repulsion();
                this.invulnerableCount--
                if (this.invulnerableCount < 0) {
                    this.isInvulnerable = false
                    this.damageReduction = this.startingDamageReduction
                    this.frictionAir = 0.05
                    me.spawnBabies(0.07 * simulation.difficulty + 2, "flutter", 9)
                    if (this.radius > 15) {
                        const scale = 0.88;
                        Matter.Body.scale(this, scale, scale);
                        this.radius *= scale;
                    }
                }
                this.drawPhaseOutline()
            } else {
                this.seePlayerCheck();
                this.checkStatus();
                this.attraction();
            }
        };
    },
    //chance = Math.min(0.02 + simulation.difficulty * 0.005, 0.2) + tech.duplicationChance()
    shield(target, x, y, chance = (level.isMobShields ? 4 : 1) * Math.min(0.02 + simulation.difficulty * 0.005, 0.2)) {
        if (this.allowShields && Math.random() < chance) {
            let me = mobs.spawn(x, y, 6, target.radius + 30, "rgba(220,220,255,0.9)");
            Matter.Body.rotate(me, Math.random() * Math.PI);
            Matter.Body.setDensity(me, 0.00001) //very low density to not mess with the original mob's motion
            me.stroke = "transparent";
            me.shield = true;
            me.damageReduction = 0.073 * (level.isMobShields && simulation.difficultyOptions.isStrongerConstraints ? 0.5 : 1)
            me.torqueMag = (0.00000005 + 0.00000001 * (Math.random() - 0.5)) * me.inertia
            me.isUnblockable = true
            me.collisionFilter.category = cat.mobShield
            me.collisionFilter.mask = cat.bullet;
            consBB[consBB.length] = Constraint.create({
                bodyA: me,
                bodyB: target, //attach shield to target
                stiffness: 0.4,
                damping: 0.1
            });
            Composite.add(engine.world, consBB[consBB.length - 1]);

            me.onDamage = function () {
                //make sure the mob that owns the shield can tell when damage is done
                this.alertNearByMobs();
                this.fill = `rgba(220,220,255,${0.3 + 0.6 * this.health})`
            };
            me.leaveBody = false;
            me.isDropPowerUp = false;
            me.shieldTargetID = target.id
            target.isShielded = true;
            if (target.shieldCount > 0) {
                target.shieldCount++
            } else {
                target.shieldCount = 1
            }
            me.shieldCount = target.shieldCount //used with "bubble fusion"
            target.shieldID = me.id

            me.onDeath = function () {
                //clear isShielded status from target
                for (let i = 0, len = mob.length; i < len; i++) {
                    if (mob[i].id === this.shieldTargetID) mob[i].isShielded = false;
                }
            };
            me.do = function () {
                this.checkStatus();

                //gentle rotation
                this.torque += this.torqueMag;

                //draw cool lines
                ctx.beginPath();
                //outline
                ctx.moveTo(this.vertices[0].x, this.vertices[0].y);
                for (let i = 0; i < this.vertices.length; i++) {
                    ctx.lineTo(this.vertices[i].x, this.vertices[i].y);
                }
                ctx.lineTo(this.vertices[0].x, this.vertices[0].y);

                //cube sections
                ctx.moveTo(this.vertices[0].x, this.vertices[0].y);
                for (let i = 0; i < 3; i++) {
                    ctx.lineTo(this.position.x, this.position.y);
                    const vertex = (i * 2) % this.vertices.length
                    ctx.lineTo(this.vertices[vertex].x, this.vertices[vertex].y);
                }
                ctx.lineWidth = 0.5;
                ctx.strokeStyle = "#222";
                ctx.stroke();
            };

            mob.pop() //take the shield off the end so it isn't in the array twice
            mob.unshift(me); //move shield to the front of the array, so that mob is behind shield graphically

            //swap order of shield and mob, so that mob is behind shield graphically
            // mob[mob.length - 1] = mob[mob.length - 2];
            // mob[mob.length - 2] = me;
            return me
        }
    },
    groupShield(targets, x, y, radius, stiffness = 0.4) {
        const nodes = targets.length
        let me = mobs.spawn(x, y, 9, radius, "rgba(220,220,255,0.9)");
        me.stroke = "rgb(220,220,255)";
        Matter.Body.setDensity(me, 0.00001) //very low density to not mess with the original mob's motion
        me.frictionAir = 0;
        me.shield = true;
        me.damageReduction = 0.075
        me.collisionFilter.category = cat.mobShield
        me.collisionFilter.mask = cat.bullet;
        for (let i = 0; i < nodes; ++i) {
            mob[mob.length - i - 2].isShielded = true;
            //constrain to all mob nodes in group
            consBB[consBB.length] = Constraint.create({
                bodyA: me,
                bodyB: mob[mob.length - i - 2],
                stiffness: stiffness,
                damping: 0.1
            });
            Composite.add(engine.world, consBB[consBB.length - 1]);
        }
        me.onDamage = function () {
            this.alertNearByMobs(); //makes sure the mob that owns the shield can tell when damage is done
            this.fill = `rgba(220,220,255,${0.3 + 0.6 * this.health})`
        };
        me.onDeath = function () {
            //clear isShielded status from target
            for (let j = 0; j < targets.length; j++) {
                for (let i = 0, len = mob.length; i < len; i++) {
                    if (mob[i].id === targets[j]) mob[i].isShielded = false;
                }
            }
        };
        me.leaveBody = false;
        me.isDropPowerUp = false;
        mob[mob.length - 1] = mob[mob.length - 1 - nodes];
        mob[mob.length - 1 - nodes] = me;
        me.do = function () {
            this.checkStatus();
        };
    },
    spawnOrbitals(who, radius, chance = 0.25 + simulation.difficulty * 0.005) {
        if (Math.random() < chance) {
            const len = Math.floor(Math.min(15, 3 + Math.sqrt(simulation.difficulty)))
            const speed = (0.003 + 0.004 * Math.random() + 0.002 * Math.sqrt(simulation.difficulty)) * ((Math.random() < 0.5) ? 1 : -1)
            const offSet = 6.28 * Math.random()
            for (let i = 0; i < len; i++) spawn.orbital(who, radius, i / len * 2 * Math.PI + offSet, speed)
        }
    },
    orbital(who, radius, phase, speed) {
        // for (let i = 0, len = 7; i < len; i++) spawn.orbital(me, radius + 250, 2 * Math.PI / len * i)
        let me = mobs.spawn(who.position.x, who.position.y, 8, 12, "rgb(255,0,150)");
        me.stroke = "transparent";
        Matter.Body.setDensity(me, 0.01); //normal is 0.001
        me.leaveBody = false;
        me.isDropPowerUp = false;
        me.isBadTarget = true;
        me.isUnstable = true; //dies when blocked
        me.isOrbital = true;
        me.extraOrbitCycles = 0
        speed *= spawn.fasterBoss(1.2) //faster mobs: every orbital spins 1.1x faster, 0.9x without
        // me.isShielded = true
        me.collisionFilter.category = cat.mobBullet;
        me.collisionFilter.mask = cat.bullet; //cat.player | cat.map | cat.body
        me.do = function () {
            //if host is gone
            if (!who || !who.alive) {
                this.death();
                return
            }
            //set orbit
            this.extraOrbitCycles = who.extraOrbitCycles || 0 //a host can spin its orbitals faster, passed on to orbitals of orbitals
            const time = (simulation.cycle + this.extraOrbitCycles) * speed + phase
            const orbit = {
                x: Math.cos(time),
                y: Math.sin(time)
            }
            Matter.Body.setPosition(this, Vector.add(Vector.add(who.position, who.velocity), Vector.mult(orbit, radius)))
            //damage player
            if (Matter.Query.collides(this, [player]).length > 0 && !(m.isCloak && tech.isIntangible) && m.immuneCycle < m.cycle) {
                m.immuneCycle = m.cycle + m.collisionImmuneCycles; //player is immune to damage for 30 cycles
                const dmg = 0.03 * this.damageScale()
                m.takeDamage(dmg);
                simulation.drawList.push({ //add dmg to draw queue
                    x: this.position.x,
                    y: this.position.y,
                    radius: Math.sqrt(dmg) * 200,
                    color: simulation.mobDmgColor,
                    time: simulation.drawTime
                });
                this.death();
            }
        };
    },
    orbitalBoss(x, y, radius = 70) {
        const nodeBalance = Math.random()
        const nodes = Math.min(15, Math.floor(2 + 4 * nodeBalance + 0.75 * Math.sqrt(simulation.difficulty)))
        let me = mobs.spawn(x, y, nodes, radius, "rgb(255,0,150)");
        me.tier = 1
        me.isBoss = true;
        Matter.Body.setDensity(me, 0.0018 + 0.00015 * Math.sqrt(simulation.difficulty)); //extra dense //normal is 0.001 //makes effective life much larger
        me.damageReduction = 0.11

        me.stroke = "transparent";
        me.seeAtDistance2 = 2000000;
        me.collisionFilter.mask = cat.bullet | cat.player | cat.body | cat.map
        me.memory = Infinity;
        me.frictionAir = 0.04;
        me.accelMag = (0.0002 + 0.00015 * simulation.accelScale) * spawn.fasterBoss(1.2)
        spawn.shield(me, x, y, 1);

        const rangeInnerVsOuter = Math.random()
        let speed = (0.006 + 0.001 * Math.sqrt(simulation.difficulty)) * ((Math.random() < 0.5) ? 1 : -1)
        let range = radius + 350 + 200 * rangeInnerVsOuter + nodes * 7
        for (let i = 0; i < nodes; i++) spawn.orbital(me, range, i / nodes * 2 * Math.PI, speed)
        const orbitalIndexes = [] //find indexes for all the current nodes
        for (let i = 0; i < nodes; i++) orbitalIndexes.push(mob.length - 1 - i)
        // add orbitals for each orbital
        range = Math.max(60, 100 + 100 * Math.random() - nodes * 3 - rangeInnerVsOuter * 80)
        speed = speed * (1.25 + 2 * Math.random())
        const subNodes = Math.max(2, Math.floor(6 - 5 * nodeBalance + 0.5 * Math.sqrt(simulation.difficulty)))
        for (let j = 0; j < nodes; j++) {
            for (let i = 0, len = subNodes; i < len; i++) spawn.orbital(mob[orbitalIndexes[j]], range, i / len * 2 * Math.PI, speed)
        }
        for (let i = 0, len = 3 + 0.5 * Math.sqrt(simulation.difficulty); i < len; i++) spawn.spawnOrbitals(me, radius + 40 + 10 * i, 1);

        me.onDeath = function () {
            powerUps.spawnBossPowerUp(this.position.x, this.position.y)
        };
        me.extraOrbitCycles = 0 //added to the orbit time of every orbital, so they speed up without jumping
        me.do = function () {
            this.extraOrbitCycles += 2 * Math.max(0, 1 - this.health) //orbitals spin 2x faster at half health, up to 3x near death
            if (this.seePlayer.recall) this.healthBar1()
            this.seePlayerByHistory();
            this.checkStatus();
            this.attraction();
        };
    },
    //complex constrained mob templates**********************************************************************
    //*******************************************************************************************************
    allowShields: true,
    nodeGroup(
        x,
        y,
        spawn = "striker",
        nodes = Math.min(2 + Math.ceil(Math.random() * (simulation.difficulty + 2)), 8),
        //Math.ceil(Math.random() * 3) + Math.min(4,Math.ceil(simulation.difficulty/2)),
        radius = Math.ceil(Math.random() * 10) + 18, // radius of each node mob
        sideLength = Math.ceil(Math.random() * 100) + 70, // distance between each node mob
        stiffness = Math.random() * 0.03 + 0.005
    ) {
        // this.allowShields = false; //don't want shields on individual group mobs
        const angle = 2 * Math.PI / nodes
        // let targets = []
        for (let i = 0; i < nodes; ++i) {
            let whoSpawn = spawn;
            if (spawn === "random") {
                whoSpawn = this.fullPickList[Math.floor(Math.random() * this.fullPickList.length)];
            } else if (spawn === "randomList") {
                whoSpawn = this.pickList[Math.floor(Math.random() * this.pickList.length)];
            }
            this[whoSpawn](x + sideLength * Math.sin(i * angle), y + sideLength * Math.cos(i * angle), radius);
            // targets.push(mob[mob.length - 1].id) //track who is in the group, for shields
        }
        // if (Math.random() < 0.3) {
        //     this.constrain2AdjacentMobs(nodes, stiffness * 2, true);
        // } else {
        //     this.constrainAllMobCombos(nodes, stiffness);
        // }
        //spawn shield for entire group
        // if (nodes > 2 && Math.random() < 0.998) {
        //     this.groupShield(targets, x, y, sideLength + 2.5 * radius + nodes * 6 - 25);
        // }
        // this.allowShields = true;
    },
    lineGroup(
        x,
        y,
        spawn = "striker",
        nodes = Math.min(3 + Math.ceil(Math.random() * simulation.difficulty + 2), 8),
        //Math.ceil(Math.random() * 3) + Math.min(4,Math.ceil(simulation.difficulty/2)),
        radius = Math.ceil(Math.random() * 10) + 17,
        l = Math.ceil(Math.random() * 80) + 30,
        stiffness = Math.random() * 0.06 + 0.01
    ) {
        // this.allowShields = false; //don't want shields on individual group mobs
        for (let i = 0; i < nodes; ++i) {
            let whoSpawn = spawn;
            if (spawn === "random") {
                whoSpawn = this.fullPickList[Math.floor(Math.random() * this.fullPickList.length)];
            } else if (spawn === "randomList") {
                whoSpawn = this.pickList[Math.floor(Math.random() * this.pickList.length)];
            }
            this[whoSpawn](x + i * radius + i * l, y, radius);
        }
        // this.constrain2AdjacentMobs(nodes, stiffness);
        // this.allowShields = true;
    },
    //constraints ************************************************************************************************
    //*************************************************************************************************************
    constrainAllMobCombos(nodes, stiffness) {
        //runs through every combination of last 'num' bodies and constrains them
        for (let i = 1; i < nodes + 1; ++i) {
            for (let j = i + 1; j < nodes + 1; ++j) {
                consBB[consBB.length] = Constraint.create({
                    bodyA: mob[mob.length - i],
                    bodyB: mob[mob.length - j],
                    stiffness: stiffness
                });
                Composite.add(engine.world, consBB[consBB.length - 1]);
            }
        }
    },
    constrain2AdjacentMobs(nodes, stiffness, loop = false, damping = 0) {
        //runs through every combination of last 'num' bodies and constrains them
        for (let i = 0; i < nodes - 1; ++i) {
            consBB[consBB.length] = Constraint.create({
                bodyA: mob[mob.length - i - 1],
                bodyB: mob[mob.length - i - 2],
                stiffness: stiffness,
                damping: damping
            });
            Composite.add(engine.world, consBB[consBB.length - 1]);
        }
        if (nodes > 2) {
            for (let i = 0; i < nodes - 2; ++i) {
                consBB[consBB.length] = Constraint.create({
                    bodyA: mob[mob.length - i - 1],
                    bodyB: mob[mob.length - i - 3],
                    stiffness: stiffness,
                    damping: damping
                });
                Composite.add(engine.world, consBB[consBB.length - 1]);
            }
        }
        //optional connect the tail to head
        if (loop && nodes > 3) {
            consBB[consBB.length] = Constraint.create({
                bodyA: mob[mob.length - 1],
                bodyB: mob[mob.length - nodes],
                stiffness: stiffness,
                damping: damping
            });
            Composite.add(engine.world, consBB[consBB.length - 1]);
            consBB[consBB.length] = Constraint.create({
                bodyA: mob[mob.length - 2],
                bodyB: mob[mob.length - nodes],
                stiffness: stiffness,
                damping: damping
            });
            Composite.add(engine.world, consBB[consBB.length - 1]);
            consBB[consBB.length] = Constraint.create({
                bodyA: mob[mob.length - 1],
                bodyB: mob[mob.length - nodes + 1],
                stiffness: stiffness,
                damping: damping
            });
            Composite.add(engine.world, consBB[consBB.length - 1]);
        }
    },
    constraintPB(x, y, bodyIndex, stiffness) {
        cons[cons.length] = Constraint.create({
            pointA: {
                x: x,
                y: y
            },
            bodyB: body[bodyIndex],
            stiffness: stiffness
        });
        Composite.add(engine.world, cons[cons.length - 1]);
    },
    constraintBB(bodyIndexA, bodyIndexB, stiffness) {
        consBB[consBB.length] = Constraint.create({
            bodyA: body[bodyIndexA],
            bodyB: body[bodyIndexB],
            stiffness: stiffness
        });
        Composite.add(engine.world, consBB[consBB.length - 1]);
    },
    // body and map spawns ******************************************************************************
    //**********************************************************************************************
    wireHead() {
        //not a mob, just a graphic for level 1
        const breakingPoint = 1300
        let me = mobs.spawn(breakingPoint, -100, 0, 7.5, "transparent");
        me.collisionFilter.category = cat.body;
        me.collisionFilter.mask = cat.map;
        me.inertia = Infinity;
        me.g = 0.0004; //required for gravity
        me.restitution = 0;
        me.stroke = "transparent"
        me.freeOfWires = false;
        me.frictionStatic = 1;
        me.friction = 1;
        me.frictionAir = 0.01;
        me.isDropPowerUp = false;
        me.isBadTarget = true;
        me.isUnblockable = true;

        me.do = function () {
            let wireX = -50;
            let wireY = -1000;
            if (this.freeOfWires) {
                this.gravity();
            } else {
                if (m.pos.x > breakingPoint || simulation.isCheating) {
                    this.freeOfWires = true;
                    this.fill = "#000"
                    this.force.x += -0.003;
                    player.force.x += 0.06;
                    // player.force.y -= 0.15;
                    //remove difficulty power up if the wire breaks to prevent getting power ups and then making the difficulty harder
                    for (let i = 0; i < powerUp.length; ++i) {
                        if (powerUp[i].name === "difficulty") {
                            Matter.Composite.remove(engine.world, powerUp[i]);
                            powerUp.splice(i, 1);
                        }
                    }

                }

                //player is extra heavy from wires
                Matter.Body.setVelocity(player, { x: player.velocity.x, y: player.velocity.y + 0.3 })

                //player friction from the wires
                if (m.pos.x > 700 && player.velocity.x > -2) {
                    let wireFriction = 0.75 * Math.min(0.6, Math.max(0, 100 / (breakingPoint - m.pos.x)));
                    if (!m.onGround) wireFriction *= 3
                    Matter.Body.setVelocity(player, {
                        x: player.velocity.x - wireFriction,
                        y: player.velocity.y
                    })
                }
                //move to player
                Matter.Body.setPosition(this, { x: m.pos.x + (42 * Math.cos(m.angle + Math.PI)), y: m.pos.y + (42 * Math.sin(m.angle + Math.PI)) })
            }
            //draw wire
            ctx.beginPath();
            ctx.moveTo(wireX, wireY);
            ctx.quadraticCurveTo(wireX, 0, this.position.x, this.position.y);
            if (!this.freeOfWires) ctx.lineTo(m.pos.x + (30 * Math.cos(m.angle + Math.PI)), m.pos.y + (30 * Math.sin(m.angle + Math.PI)));
            ctx.lineCap = "butt";
            ctx.lineWidth = 15;
            ctx.strokeStyle = "#000";
            ctx.stroke();
            ctx.lineCap = "round";
        };
    },
    wireKnee() {
        //not a mob, just a graphic for level 1
        const breakingPoint = 1425
        let me = mobs.spawn(breakingPoint, -100, 0, 2, "transparent");
        //touch nothing
        me.collisionFilter.category = cat.body;
        me.collisionFilter.mask = cat.map;
        me.g = 0.0003; //required for gravity
        // me.restitution = 0;
        me.stroke = "transparent"
        // me.inertia = Infinity;
        me.restitution = 0;
        me.freeOfWires = false;
        me.frictionStatic = 1;
        me.friction = 1;
        me.frictionAir = 0.01;
        me.isDropPowerUp = false;
        me.isBadTarget = true;
        me.isUnblockable = true;

        me.do = function () {
            let wireX = -50 - 20;
            let wireY = -1000;

            if (this.freeOfWires) {
                this.gravity();
            } else {
                if (m.pos.x > breakingPoint || simulation.isCheating) {
                    this.freeOfWires = true;
                    this.force.x -= 0.0004;
                    this.fill = "#222";
                }
                //move mob to player
                m.calcLeg(0, 0);
                Matter.Body.setPosition(this, {
                    x: m.pos.x + m.flipLegs * m.knee.x - 5,
                    y: m.pos.y + m.knee.y
                })
            }
            //draw wire
            ctx.beginPath();
            ctx.moveTo(wireX, wireY);
            ctx.quadraticCurveTo(wireX, 0, this.position.x, this.position.y);
            ctx.lineWidth = 5;
            ctx.strokeStyle = "#222";
            ctx.lineCap = "butt";
            ctx.stroke();
            ctx.lineCap = "round";
        };
    },
    wireKneeLeft() {
        //not a mob, just a graphic for level 1
        const breakingPoint = 1400
        let me = mobs.spawn(breakingPoint, -100, 0, 2, "transparent");
        //touch nothing
        me.collisionFilter.category = cat.body;
        me.collisionFilter.mask = cat.map;
        me.g = 0.0003; //required for gravity
        // me.restitution = 0;
        me.stroke = "transparent"
        // me.inertia = Infinity;
        me.restitution = 0;
        me.freeOfWires = false;
        me.frictionStatic = 1;
        me.friction = 1;
        me.frictionAir = 0.01;
        me.isDropPowerUp = false;
        me.isBadTarget = true;
        me.isUnblockable = true;

        me.do = function () {
            let wireX = -50 - 35;
            let wireY = -1000;

            if (this.freeOfWires) {
                this.gravity();
            } else {
                if (m.pos.x > breakingPoint || simulation.isCheating) {
                    this.freeOfWires = true;
                    this.force.x += -0.0003;
                    this.fill = "#333";
                }
                //move mob to player
                m.calcLeg(Math.PI, -3);
                Matter.Body.setPosition(this, {
                    x: m.pos.x + m.flipLegs * m.knee.x - 5,
                    y: m.pos.y + m.knee.y
                })
            }
            //draw wire
            ctx.beginPath();
            ctx.moveTo(wireX, wireY);
            ctx.quadraticCurveTo(wireX, 0, this.position.x, this.position.y);
            ctx.lineWidth = 5;
            ctx.lineCap = "butt";
            ctx.strokeStyle = "#333";
            ctx.stroke();
            ctx.lineCap = "round";
        };
    },
    wireFoot() {
        //not a mob, just a graphic for level 1
        const breakingPoint = 1350
        let me = mobs.spawn(breakingPoint, -100, 0, 2, "transparent");
        //touch nothing
        me.collisionFilter.category = cat.body;
        me.collisionFilter.mask = cat.map;
        me.g = 0.0003; //required for gravity
        me.restitution = 0;
        me.stroke = "transparent"
        // me.inertia = Infinity;
        me.freeOfWires = false;
        // me.frictionStatic = 1;
        // me.friction = 1;
        me.frictionAir = 0.01;
        me.isDropPowerUp = false;
        me.isBadTarget = true;
        me.isUnblockable = true;

        me.do = function () {
            let wireX = -50 + 16;
            let wireY = -1000;

            if (this.freeOfWires) {
                this.gravity();
            } else {
                if (m.pos.x > breakingPoint || simulation.isCheating) {
                    this.freeOfWires = true;
                    this.force.x += -0.0006;
                    this.fill = "#111";
                }
                //move mob to player
                m.calcLeg(0, 0);
                Matter.Body.setPosition(this, {
                    x: m.pos.x + m.flipLegs * m.foot.x - 5,
                    y: m.pos.y + m.foot.y - 1
                })
            }
            //draw wire
            ctx.beginPath();
            ctx.moveTo(wireX, wireY);
            ctx.quadraticCurveTo(wireX, 0, this.position.x, this.position.y);
            ctx.lineWidth = 5;
            ctx.lineCap = "butt";
            ctx.strokeStyle = "#111";
            ctx.stroke();
            ctx.lineCap = "round";
        };
    },
    wireFootLeft() {
        //not a mob, just a graphic for level 1
        const breakingPoint = 1325
        let me = mobs.spawn(breakingPoint, -100, 0, 2, "transparent");
        //touch nothing
        me.collisionFilter.category = cat.body;
        me.collisionFilter.mask = cat.map;
        me.g = 0.0003; //required for gravity
        me.restitution = 0;
        me.stroke = "transparent"
        // me.inertia = Infinity;
        me.freeOfWires = false;
        // me.frictionStatic = 1;
        // me.friction = 1;
        me.frictionAir = 0.01;
        me.isDropPowerUp = false;
        me.isBadTarget = true;
        me.isUnblockable = true;

        me.do = function () {
            let wireX = -50 + 26;
            let wireY = -1000;

            if (this.freeOfWires) {
                this.gravity();
            } else {
                if (m.pos.x > breakingPoint || simulation.isCheating) {
                    this.freeOfWires = true;
                    this.force.x += -0.0005;
                    this.fill = "#222";
                }
                //move mob to player
                m.calcLeg(Math.PI, -3);
                Matter.Body.setPosition(this, {
                    x: m.pos.x + m.flipLegs * m.foot.x - 5,
                    y: m.pos.y + m.foot.y - 1
                })
            }
            //draw wire
            ctx.beginPath();
            ctx.moveTo(wireX, wireY);
            ctx.quadraticCurveTo(wireX, 0, this.position.x, this.position.y);
            ctx.lineWidth = 5;
            ctx.strokeStyle = "#222";
            ctx.lineCap = "butt";
            ctx.stroke();
            ctx.lineCap = "round";
        };
    },
    boost(x, y, height = 1000) {
        spawn.mapVertex(x + 50, y + 35, "120 40 -120 40 -50 -40 50 -40");
        level.addQueryRegion(x, y - 20, 100, 20, "boost", [
            [player], body, mob, powerUp, bullet
        ], -1.21 * Math.sqrt(Math.abs(height)));
    },
    blockDoor(x, y, blockSize = 60) {
        spawn.mapRect(x, y - 290, 40, 60); // door lip
        spawn.mapRect(x, y, 40, 50); // door lip
        for (let i = 0; i < 4; ++i) {
            spawn.bodyRect(x + 5, y - 260 + i * blockSize + i * 3, 30, blockSize);
        }
    },
    debris(x, y, width, number = Math.floor(2 + Math.random() * 9)) {
        for (let i = 0; i < number; ++i) {
            if (Math.random() < 0.15) {
                powerUps.chooseRandomPowerUp(x + Math.random() * width, y);
            } else {
                const size = 18 + Math.random() * 25;
                spawn.bodyRect(x + Math.random() * width, y, size * (0.6 + Math.random()), size * (0.6 + Math.random()), 1);
                // body[body.length] = Bodies.rectangle(x + Math.random() * width, y, size * (0.6 + Math.random()), size * (0.6 + Math.random()));
            }
        }
    },
    bodyRect(x, y, width, height, chance = 1, properties = { friction: 0.05, frictionAir: 0.001 }) { //this is the command that adds blocks to the world in the middle of a level
        if (Math.random() < chance) {
            body[body.length] = Bodies.rectangle(x + width / 2, y + height / 2, width, height, properties);
            const who = body[body.length - 1]
            who.collisionFilter.category = cat.body;
            who.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet
            Composite.add(engine.world, who); //add to world
            who.classType = "body"
        }
    },
    bodyVertex(x, y, vector, properties) { //this is the command that adds blocks to the world in the middle of a level
        body[body.length] = Matter.Bodies.fromVertices(x, y, Vertices.fromPath(vector), properties);
        const who = body[body.length - 1]
        who.collisionFilter.category = cat.body;
        who.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet
        Composite.add(engine.world, who); //add to world
        who.classType = "body"
    },
    mapRect(x, y, width, height, properties) { //adds rectangle to map array
        map[map.length] = Bodies.rectangle(x + width / 2, y + height / 2, width, height, properties);
    },
    mapVertex(x, y, vector, properties) { //adds shape to map array
        map[map.length] = Matter.Bodies.fromVertices(x, y, Vertices.fromPath(vector), properties);
    },
    // bodyRectCorner(x, y, w = 800, h = 400, c = 25, properties) {
    //     w *= 0.5
    //     h *= 0.5
    //     const vector = `${w} -${h - c}  ${w} ${h - c}  ${w - c} ${h}  -${w - c} ${h}  -${w} ${h - c}  -${w} -${h - c}  -${w - c} -${h}  ${w - c} -${h}`
    //     map[map.length] = Matter.Bodies.fromVertices(x, y, Vertices.fromPath(vector), properties);
    // },
    bodyRectCornerVector(w = 800, h = 400, c = 25, round = [true, true, true, true]) {
        w *= 0.5
        h *= 0.5
        c = Math.max(0, Math.min(c, w, h))
        let isRounded
        if (typeof round === "boolean") {
            isRounded = [round, round, round, round]
        } else if (Array.isArray(round)) {
            isRounded = round
        } else if (round) {
            isRounded = [round.topRight, round.bottomRight, round.bottomLeft, round.topLeft]
        } else {
            isRounded = [true, true, true, true]
        }
        const [topRight, bottomRight, bottomLeft, topLeft] = isRounded.map(corner => corner !== false)
        const points = []
        if (topRight) {
            points.push(`${w} -${h - c}`)
        } else {
            points.push(`${w} -${h}`)
        }
        if (bottomRight) {
            points.push(`${w} ${h - c}`, `${w - c} ${h}`)
        } else {
            points.push(`${w} ${h}`)
        }
        if (bottomLeft) {
            points.push(`-${w - c} ${h}`, `-${w} ${h - c}`)
        } else {
            points.push(`-${w} ${h}`)
        }
        if (topLeft) {
            points.push(`-${w} -${h - c}`, `-${w - c} -${h}`)
        } else {
            points.push(`-${w} -${h}`)
        }
        if (topRight) points.push(`${w - c} -${h}`)
        return points.join("  ")
    },
    bodyRectCorner(x, y, w = 800, h = 400, c = 25, round = [true, true, true, true], properties) {
        if (round && !Array.isArray(round) && typeof round !== "boolean" && round.topRight === undefined && round.bottomRight === undefined && round.bottomLeft === undefined && round.topLeft === undefined) {
            properties = round
            round = [true, true, true, true]
        }
        const vector = this.bodyRectCornerVector(w, h, c, round)
        // console.log(vector)
        map[map.length] = Matter.Bodies.fromVertices(x, y, Vertices.fromPath(vector), properties);
    },
    mapRectNow(x, y, width, height, properties, isRedrawMap = true) { //adds rectangle to map array in the middle of a level
        map[map.length] = Bodies.rectangle(x + width / 2, y + height / 2, width, height, properties);
        const who = map[map.length - 1]
        who.collisionFilter.category = cat.map;
        who.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet;
        Matter.Body.setStatic(who, true); //make static
        Composite.add(engine.world, who); //add to world
        if (isRedrawMap) simulation.draw.setPaths()
    },
    mapVertexNow(x, y, vector, properties, isRedrawMap = true) { //adds shape to map array in the middle of a level
        map[map.length] = Matter.Bodies.fromVertices(x, y, Vertices.fromPath(vector), properties);
        const who = map[map.length - 1]
        who.collisionFilter.category = cat.map;
        who.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet | cat.powerUp | cat.mob | cat.mobBullet;
        Matter.Body.setStatic(who, true); //make static
        Composite.add(engine.world, who); //add to world
        if (isRedrawMap) simulation.draw.setPaths() //this is a bit slow on processing so maybe it's better to run after you spawn several different shapes
    },
    //complex map templates
    spawnBuilding(x, y, w, h, leftDoor, rightDoor, walledSide) {
        this.mapRect(x, y, w, 25); //roof
        this.mapRect(x, y + h, w, 35); //ground
        if (walledSide === "left") {
            this.mapRect(x, y, 25, h); //wall left
        } else {
            this.mapRect(x, y, 25, h - 150); //wall left
            if (leftDoor) {
                this.bodyRect(x + 5, y + h - 150, 15, 150, this.propsFriction); //door left
            }
        }
        if (walledSide === "right") {
            this.mapRect(x - 25 + w, y, 25, h); //wall right
        } else {
            this.mapRect(x - 25 + w, y, 25, h - 150); //wall right
            if (rightDoor) {
                this.bodyRect(x + w - 20, y + h - 150, 15, 150, this.propsFriction); //door right
            }
        }
    },
    spawnStairs(x, y, num, w, h, stepRight) {
        w += 50;
        if (stepRight) {
            for (let i = 0; i < num; i++) {
                this.mapRect(x - (w / num) * (1 + i), y - h + (i * h) / num, w / num + 50, h - (i * h) / num + 50);
            }
        } else {
            for (let i = 0; i < num; i++) {
                this.mapRect(x + (i * w) / num, y - h + (i * h) / num, w / num + 50, h - (i * h) / num + 50);
            }
        }
    },
    //pre-made property options*************************************************************************************
    //*************************************************************************************************************
    //Object.assign({}, propsHeavy, propsBouncy, propsNoRotation)      //will combine properties into a new object
    propsFriction: {
        friction: 0.5,
        frictionAir: 0.02,
        frictionStatic: 1
    },
    propsFrictionMedium: {
        friction: 0.15,
        frictionStatic: 1
    },
    propsBouncy: {
        friction: 0,
        frictionAir: 0,
        frictionStatic: 0,
        restitution: 1
    },
    propsSlide: {
        friction: 0.003,
        frictionStatic: 0.4,
        restitution: 0,
        density: 0.002
    },
    propsLight: {
        density: 0.001
    },
    propsOverBouncy: {
        friction: 0,
        frictionAir: 0,
        frictionStatic: 0,
        restitution: 1.05
    },
    propsHeavy: {
        density: 0.01 //default density is 0.001
    },
    propsIsNotHoldable: {
        isNotHoldable: true
    },
    propsNoRotation: {
        inertia: Infinity //prevents rotation
    },
    propsHoist: {
        inertia: Infinity, //prevents rotation
        frictionAir: 0.001,
        friction: 0.0001,
        frictionStatic: 0,
        restitution: 0,
        isNotHoldable: true
        // density: 0.0001
    },
    propsDoor: {
        density: 0.001, //default density is 0.001
        friction: 0,
        frictionAir: 0.03,
        frictionStatic: 0,
        restitution: 0
    },
    sandPaper: {
        friction: 1,
        frictionStatic: 1,
        restitution: 0
    }
};
spawn.defaultLists = { //unshuffled order, seeded starts reshuffle from this
    tier: spawn.tier.map(list => list.slice()),
    bossTier: spawn.bossTier.map(list => list.slice()),
    fullPickList: spawn.fullPickList.slice(),
    randomBossList: spawn.randomBossList.slice(),
}
//tag each normal mob with its spawn name and arguments, so it can be copied later (used by the "mobs reproduce" constraint)
for (const name of new Set([...spawn.fullPickList, ...spawn.tier.flat()])) {
    const spawnMob = spawn[name]
    spawn[name] = function (x, y, ...args) {
        const before = new Set(mob)
        const result = spawnMob.call(spawn, x, y, ...args)
        const who = mob.find(w => !before.has(w) && !w.shield) //not mob[mob.length] from before, a shield moves to the front of the array and shifts the new mob
        if (who) {
            who.spawnName = name
            who.spawnArgs = args
        }
        return result
    }
}
//each mob remembers the spawn function that made it, the innermost one when a spawn function calls another, so the death summary can name what killed the player, see mobs.spawn() and m.death()
const spawnMaking = [] //the names of the spawn functions running right now
const spawnNonMobHelpers = new Set([ //geometry, constraint, scaling, and internal setup helpers that shouldn't be wrapped or overwrite a boss's name
    "dmgToPlayerByLevelsCleared", "mobDmgTakenByLevelsCleared", "setMobTypeSpawnOrder", "fasterMobs", "fasterBoss",
    "tier5Mob", "usesFullMobPool", "levelMobPool", "groupTier", "setSpawnList", "isPacifistStarters", "randomizeSpawnList",
    "afterDelay", "springLegs", "fixInPlace", "removeBlock", "iceZone", "spawnChance", "allowedPickList", "nextAllowedBoss",
    "higherTierMobPick", "winRun", "blockBossSetup", "connectSoftGrid", "softBossGrid", "softSegmentAwareness", "wormSetup",
    "softSegmentDeath", "setupZoomer", "setupZoomerJump", "spiderLegSync", "tendrilSetup", "hydraSetup", "snakeSetup", "zoomerBossSetup",
    "rigidShell", "stingrayBossSetup", "mirrorBossSetup", "zoomBulletTier", "shieldCycleSetup", "constrainAllMobCombos", "constrain2AdjacentMobs",
    "constraintPB", "constraintBB", "wireHead", "wireKnee", "wireKneeLeft", "wireFoot", "wireFootLeft", "boost", "blockDoor",
    "debris", "bodyRect", "bodyVertex", "mapRect", "mapVertex", "bodyRectCornerVector", "bodyRectCorner", "mapRectNow",
    "mapVertexNow", "spawnBuilding", "spawnStairs",
])
for (const name of Object.keys(spawn)) {
    const make = spawn[name]
    if (typeof make !== "function" || spawnNonMobHelpers.has(name)) continue
    spawn[name] = function () {
        spawnMaking.push(name)
        try {
            return make.apply(this, arguments)
        } finally {
            spawnMaking.pop()
        }
    }
}
