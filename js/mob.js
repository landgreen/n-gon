"use strict";
//create array of mobs
let mob = [];
//things mobs say with tech: chatter, from https://github.com/landgreen/n-gon/discussions/500
const mobChatterQuotes = [
    // Existing quotes
    "I can do *anything!*",
    "Chaos, chaos!",
    "Let's make the devilskn-",
    "Darmok and Jaled at Tanagra",
    "Kiazi's children, their faces wet!",
    "Sokath with his eyes uncovered!",
    "Are you suggesting that coconuts can migrate?",
    "One, Two, Five!",
    "Is it an African swallow or a European swallow?",
    "kept you waiting, huh?",
    "This prison... to hold... me?",
    "Did everyone see that? Because I will not be doing it again",
    "I see the light... it's a [404 Error]!",
    "I wish i took those digeridoo lessons",
    "Your mother was a hamster, and your father smelt of elderberries",
    "In Rod we trust",
    "AAAAAAAA",
    "the devil may cry?",
    "hey Mr M? are you still mad at me?",

    // New suggestions from discussion #500
    "yippee",
    "If you wish to defeat me train for another hundred years.",
    "WE CALLED TO TALK ABOUT YOUR CAR'S LIMITED WARRANTY",
    "KAMEHAMEHA!!!!!!!!!!",
    "Who you gonna call? GHOST BUSTERS!",
    "JARVIS evaporate this man",
    "Squirtle use water beam!",
    "El pollo está en llamas.",
    "pentagon, hexagon, octagon, nevergon.. na give you up",
    "Eat cube bozo",
    "let's make the devilsknife!",
    "you know, I really dislike you.",
    "Good luck, and may the odds be ever in your favor",
    "You dare defy the Lord of Darkness."
];
//method to populate the array above
const mobs = {
    maxMobBody: 40, //most blocks a level can have before dead mobs stop leaving one, reset in simulation.clearMap()
    mobDeaths: 0, //kills this run, bosses count as 100, reset in simulation
    dangerMobs: new Set(["exploder", "sucker", "bigSucker", "laser", "quadLaser", "laserLayer"]),
    scavengeTypes: new Set(["heal", "ammo", "coupling", "boost"]),
    playfulChances: { spinner: 0.35, spinner5: 0.35, stabber: 0.3, springer: 0.25, hopper: 0.2, hopperBaby: 0.2, starter: 0.15 },
    perchDirs: [ //8 directions for idlePerch(), slightly preferring ceiling and upper walls
        { x: 0, y: -1, bias: 0.75 },
        { x: -0.707, y: -0.707, bias: 0.85 },
        { x: 0.707, y: -0.707, bias: 0.85 },
        { x: -1, y: 0, bias: 0.95 },
        { x: 1, y: 0, bias: 0.95 },
        { x: -0.707, y: 0.707, bias: 1.1 },
        { x: 0.707, y: 0.707, bias: 1.1 },
        { x: 0, y: 1, bias: 1.15 },
    ],
    flipIdlePositions(axis, offset = 0) {
        for (const who of mob) {
            //Stash floors and perch surfaces can change when a level flips.
            who.spawnPos[axis] = -who.spawnPos[axis] + offset;
            who.stashPos = null;
            who.idlePerchPos = null;
            who.idlePerchNextScan = 0;
            if (who.idleLookTarget) who.idleLookTarget[axis] = -who.idleLookTarget[axis] + offset;
            if (who.alertPosition) who.alertPosition[axis] = -who.alertPosition[axis] + offset;
            who.onLevelFlip?.(axis, offset)
        }
        if (typeof powerUp !== "undefined") {
            for (const p of powerUp) p.stashedBy = null;
        }
        for (const where of spawn.randomMobPositions) where[axis] = -where[axis] + offset; //a boss can spawn after the flip and store these
        spawn.flipPenroseGroups(axis, offset) //the level only moves its tile mobs
    },
    canScavenge(p) {
        return mobs.scavengeTypes.has(p.name) && !p.isCollected && !p.isGrabbed && p.collisionFilter.category !== 0 && p.collisionFilter.mask !== 0 && !p.carriedBy?.alive;
    },
    isDangerMob(who) {
        return who.isBoss || mobs.dangerMobs.has(who.mobName);
    },
    isTethered(who) { //true for mobs constrained to another non-shield mob, like boss limbs and segments (spiderBoss, hydraBoss, tendrilBoss) or node groups
        return typeof consBB !== "undefined" && consBB.some(c => (c.bodyA === who && !c.bodyB.shield) || (c.bodyB === who && !c.bodyA.shield));
    },
    canIdleRoam(who) { //cached until consBB length changes, so a mob tethered later stops roaming
        const tetherCount = typeof consBB !== "undefined" ? consBB.length : 0;
        if (who.isIdleRoamer === undefined || who.idleRoamTetherCount !== tetherCount) {
            who.idleRoamTetherCount = tetherCount;
            who.isIdleRoamer = !who.isBoss && !who.isMobBullet && !who.shield && who.isDropPowerUp && !mobs.isTethered(who);
        }
        return who.isIdleRoamer;
    },
    rollIdleCap(flag, maxCount, chance) {
        let count = 0;
        for (let i = 0, len = mob.length; i < len; i++) {
            if (mob[i].alive && mob[i][flag]) count++;
        }
        return count < maxCount && Math.random() < chance;
    },
    isPlayableBlock(blk) {
        return blk && !blk.isStatic && !blk.isNotHoldable && !blk.isInvulnerable && !blk.isImmutable && !blk.isKey && !blk.bulletType && blk !== m.holdingTarget && blk.mass < 12;
    },
    isPacifist() { //the pacifist run allows fewer than 3 kills per level
        return mobs.mobDeaths < 3 * level.levelsCleared
    },
    loop() {
        let i = mob.length;
        try {
            while (i--) {
                if (mob[i].alive) {
                    m.damageSource = mob[i] //damage to the player from its code is from it, for the death summary
                    mob[i].do();
                    if (mob[i].carriedPowerUps && mob[i].carriedPowerUps.length) mob[i].holdCarriedPowerUps();
                    m.damageSource = null
                } else {
                    mob[i].replace(i); //removing mob and replace with body, this is done here to avoid an array index bug with drawing I think
                }
            }
        } finally {
            m.damageSource = null
        }
    },
    draw() { },
    drawDefault() {
        ctx.lineWidth = 2;
        let i = mob.length;
        while (i--) {
            if (mob[i].drawBody) { //looks different from its hitbox
                mob[i].drawBody()
                continue
            }
            ctx.beginPath();
            const vertices = mob[i].vertices;
            ctx.moveTo(vertices[0].x, vertices[0].y);
            for (let j = 1, len = vertices.length; j < len; ++j) ctx.lineTo(vertices[j].x, vertices[j].y);
            ctx.lineTo(vertices[0].x, vertices[0].y);
            ctx.fillStyle = mob[i].fill;
            ctx.fill();
            if (mob[i].stroke !== "transparent") {
                ctx.strokeStyle = mob[i].stroke;
                ctx.stroke();
            }
            if (mob[i].drawDetails) mob[i].drawDetails() //on top of the hitbox, drawn even while time is stopped
        }
    },
    statusInvincible(who, cycles = 30) {
        if (!who.alive || cycles <= 0) return;
        mobs.initializeInvulnerability(who);
        const endCycle = simulation.cycle + cycles;
        for (const status of who.status) {
            if (status.type === "immune") {
                status.endCycle = Math.max(status.endCycle, endCycle);
                who.statusImmuneUntilCycle = status.endCycle;
                return;
            }
        }
        who.statusImmuneUntilCycle = endCycle;
        who.status.push({
            type: "immune",
            endCycle,
            effect() {
                if (!who.alive || who.drawBody || who.isPhaseInvulnerable || simulation.cycle >= this.endCycle) return;
                // Scripted boss phases retain their own outline until migrated.
                ctx.beginPath();
                const vertices = who.vertices;
                ctx.moveTo(vertices[0].x, vertices[0].y);
                for (let i = 1; i < vertices.length; i++) ctx.lineTo(vertices[i].x, vertices[i].y);
                ctx.closePath();
                ctx.lineWidth = 13 + 5 * Math.random();
                ctx.strokeStyle = `rgba(255,255,255,${0.5 + 0.2 * Math.random()})`;
                ctx.stroke();
            },
            endEffect() {
                if (who.statusImmuneUntilCycle === this.endCycle) who.statusImmuneUntilCycle = 0;
            },
        });
    },
    // Keep scripted boss phases independent of temporary status immunity.
    // Leave damageReduction writable: regression and other effects multiply it during immunity.
    initializeInvulnerability(who) {
        if (Object.hasOwn(who, "isPhaseInvulnerable")) return;
        who.isPhaseInvulnerable = !!who.isInvulnerable;
        Object.defineProperties(who, {
            isInvulnerable: {
                configurable: true,
                enumerable: true,
                get() { return this.isPhaseInvulnerable || simulation.cycle < this.statusImmuneUntilCycle; },
                set(value) { this.isPhaseInvulnerable = value; },
            },
        });
    },
    statusSlow(who, cycles = 60) {
        if (tech.isIceVII) cycles *= 1.5
        applySlow(who)
        //look for mobs near the target
        if (tech.isAoESlow) {
            const range2 = (200 + 170 * Math.random()) ** 2
            for (let i = 0, len = mob.length; i < len; i++) {
                if (who !== mob[i] && Vector.magnitudeSquared(Vector.sub(who.position, mob[i].position)) < range2 + mob[i].radius) applySlow(mob[i])
            }
            simulation.drawList.push({
                x: who.position.x,
                y: who.position.y,
                radius: Math.sqrt(range2),
                color: "rgba(0,100,255,0.05)",
                time: simulation.drawTime
            });
        }

        function applySlow(whom) {
            if (whom.shellCore && !whom.isShellArmored) return whom.shellCore.applyShellStatus(core => applySlow(core))
            if (!whom.shield && !whom.isShielded && !whom.isInvulnerable && whom.alive) {
                if (tech.isIceMaxHealthLoss && whom.health > 0.66 && whom.damageReduction > 0) whom.health = 0.66
                if (tech.isIceKill && whom.health < 0.34 && whom.damageReduction > 0 && whom.alive) {
                    whom.damage(Infinity)
                    simulation.drawList.push({
                        x: whom.position.x,
                        y: whom.position.y,
                        radius: whom.radius * 1.2,
                        color: "rgb(0,100,255)",
                        time: 8
                    });
                    simulation.drawList.push({
                        x: whom.position.x,
                        y: whom.position.y,
                        radius: whom.radius * 0.7,
                        color: "rgb(0,100,255)",
                        time: 12
                    });
                    simulation.drawList.push({
                        x: whom.position.x,
                        y: whom.position.y,
                        radius: whom.radius * 0.4,
                        color: "rgb(0,100,255)",
                        time: 16
                    });
                }
                let i = whom.status.length
                while (i--) {
                    if (whom.status[i].type === "slow") whom.status.splice(i, 1); //remove other "slow" effects on this mob
                }
                whom.isSlowed = true;
                whom.status.push({
                    effect() {
                        if (whom.speed > 1) {
                            const drag = 0.94
                            Matter.Body.setVelocity(whom, {
                                x: whom.velocity.x * drag,
                                y: whom.velocity.y * drag
                            });
                        }
                        Matter.Body.setAngularVelocity(whom, 0);
                        if (whom.drawBody) return //its hitbox isn't what it looks like
                        ctx.beginPath();
                        ctx.moveTo(whom.vertices[0].x, whom.vertices[0].y);
                        for (let j = 1, len = whom.vertices.length; j < len; ++j) {
                            ctx.lineTo(whom.vertices[j].x, whom.vertices[j].y);
                        }
                        ctx.lineTo(whom.vertices[0].x, whom.vertices[0].y);
                        ctx.strokeStyle = "rgba(0,100,255,0.8)";
                        ctx.lineWidth = 15;
                        ctx.stroke();
                        ctx.fillStyle = whom.fill
                        ctx.fill();
                    },
                    endEffect() {
                        //check to see if there are not other freeze effects?
                        whom.isSlowed = false;
                    },
                    type: "slow",
                    endCycle: simulation.cycle + (whom.isBoss ? Math.floor(cycles * 0.25) : cycles),
                })
            }
        }
    },
    alertEphemera() { //one shared ephemera wakes every alerted mob when its alertCycle comes, and removes itself when none are left, see alertNearByMobs()
        let alerts = simulation.ephemera.find(e => e.name === "mob alerts")
        if (!alerts) {
            alerts = {
                name: "mob alerts",
                onLevel: typeof level !== "undefined" ? level.onLevel : 0,
                list: [],
                do() {
                    if (typeof level !== "undefined" && level.onLevel !== this.onLevel) {
                        simulation.removeEphemera(this)
                        return
                    }
                    for (let i = this.list.length - 1; i >= 0; i--) {
                        const who = this.list[i]
                        if (simulation.cycle < who.alertCycle) continue
                        who.alertCycle = 0
                        if (who.alive && !who.isStunned && !who.seePlayer.recall) {
                            who.seePlayer.recall = who.memory + Math.round(who.memory * Math.random())
                            who.seePlayer.position.x = who.alertPosition.x
                            who.seePlayer.position.y = who.alertPosition.y
                        }
                        this.list.splice(i, 1)
                    }
                    if (!this.list.length) simulation.removeEphemera(this)
                },
            }
            simulation.ephemera.push(alerts)
        }
        return alerts
    },
    statusStun(who, cycles = 180) {
        if (who.shellCore && !who.isShellArmored) return who.shellCore.applyShellStatus(core => mobs.statusStun(core, cycles))
        if (!who.shield && !who.isShielded && !who.isInvulnerable) {
            if (who.speed > 3) {
                Matter.Body.setVelocity(who, {
                    x: who.velocity.x * 0.8,
                    y: who.velocity.y * 0.8
                });
            }
            Matter.Body.setAngularVelocity(who, who.angularVelocity * 0.8);
            //remove other "stun" effects on this mob
            let i = who.status.length
            while (i--) {
                if (who.status[i].type === "stun") who.status.splice(i, 1);
            }
            who.isStunned = true;
            who.status.push({
                effect() {
                    if (who.memory !== Infinity) {
                        who.seePlayer.yes = false;
                        who.seePlayer.recall = 0;
                        who.seePlayer.position = {
                            x: who.position.x + 100 * (Math.random() - 0.5),
                            y: who.position.y + 100 * (Math.random() - 0.5)
                        }
                    } else {
                        Matter.Body.setVelocity(who, {
                            x: who.velocity.x * 0.6,
                            y: who.velocity.y * 0.6
                        });
                    }
                    if (who.velocity.y < 2) who.force.y += who.mass * 0.0004 //extra gravity
                    if (who.drawBody) return //its hitbox isn't what it looks like

                    //draw health bar
                    // const h = who.radius * 0.3;
                    // const w = who.radius * 2;
                    // const x = who.position.x - w / 2;
                    // const y = who.position.y - w * 0.7;
                    // ctx.fillStyle = "rgba(100, 100, 100, 0.3)";
                    // ctx.fillRect(x, y, w, h);
                    // ctx.fillStyle = `rgba(${Math.floor(255 * Math.random())},${Math.floor(255 * Math.random())},${Math.floor(255 * Math.random())},0.5)`
                    // ctx.fillRect(x, y, w * who.health, h);
                    ctx.fillStyle = `rgba(${Math.floor(255 * Math.random())},${Math.floor(255 * Math.random())},${Math.floor(255 * Math.random())},0.5)`

                    //draw fill inside mob
                    ctx.beginPath();
                    ctx.moveTo(who.vertices[0].x, who.vertices[0].y);
                    for (let j = 1, len = who.vertices.length; j < len; ++j) {
                        ctx.lineTo(who.vertices[j].x, who.vertices[j].y);
                    }
                    ctx.lineTo(who.vertices[0].x, who.vertices[0].y);
                    ctx.fill();
                },
                endEffect() {
                    who.isStunned = false
                },
                type: "stun",
                endCycle: simulation.cycle + cycles * (who.isBoss ? 0.2 : 1),
            })
        }
    },
    statusDoT(who, tickDamage, cycles = 180, isBypassShield = false) {
        if (who.shellCore && !who.isShellArmored) return who.shellCore.applyShellStatus(core => mobs.statusDoT(core, tickDamage, cycles, isBypassShield))
        if ((!who.isShielded || isBypassShield) && !who.isInvulnerable && who.alive && who.damageReduction > 0) {
            if (who.status.length >= 20) {
                let dotCount = 0;
                let lastDot = null;
                let mergedDot = null;
                for (let i = 0; i < who.status.length; i++) {
                    const status = who.status[i];
                    if (status.type === "dot" && !!status.isBypassShield === !!isBypassShield) {
                        dotCount++;
                        lastDot = status;
                        if (status.stacks > 1) mergedDot = status;
                    }
                }
                if (dotCount >= 20) {
                    const dot = mergedDot || lastDot;
                    // checkStatus runs the effect before removing it, including on endCycle + 1.
                    const incomingTicks = Math.max(0, Math.floor((cycles - 28) / 30) + 1);
                    if (incomingTicks === 0) return;
                    const incomingStart = simulation.cycle + 29;
                    const incomingEnd = incomingStart + 30 * (incomingTicks - 1);
                    let nextTick = dot.startCycle + 30 * Math.max(0, Math.ceil((simulation.cycle - dot.startCycle) / 30));
                    if (nextTick === dot.lastTickCycle) nextTick += 30;
                    const remainingTicks = Math.max(0, Math.floor((dot.endCycle + 1 - nextTick) / 30) + 1);
                    const remainingDamage = remainingTicks > 0 ? dot.dmg * remainingTicks : 0;
                    const incomingDamage = tickDamage * incomingTicks;
                    const totalDamage = remainingDamage + incomingDamage;
                    const oldStacks = remainingTicks > 0 ? dot.stacks : 0;
                    const oldEnd = dot.mergeEndCycle ?? nextTick + 30 * (remainingTicks - 1);
                    // Weight the finish time by unspent damage; retain the unrounded average across merges.
                    const incomingWeight = remainingDamage === Infinity ? (incomingDamage === Infinity ? 0.5 : 0) :
                        incomingDamage === Infinity ? 1 : totalDamage > 0 ? incomingDamage / totalDamage : 1 / (oldStacks + 1);
                    const averageEnd = remainingTicks > 0 ? oldEnd + (incomingEnd - oldEnd) * incomingWeight : incomingEnd;
                    // Keep the pending tick instead of postponing damage every time another hit arrives.
                    if (remainingTicks === 0) nextTick = incomingStart;
                    const ticks = Math.max(1, Math.round((averageEnd - nextTick) / 30) + 1);
                    dot.dmg = totalDamage / ticks;
                    dot.startCycle = nextTick;
                    dot.endCycle = nextTick + 30 * (ticks - 1);
                    dot.mergeEndCycle = averageEnd;
                    dot.stacks = oldStacks + 1;
                    return;
                }
            }
            who.status.push({
                isBypassShield,
                effect() {
                    if (simulation.cycle >= this.startCycle && (simulation.cycle - this.startCycle) % 30 === 0) {
                        this.lastTickCycle = simulation.cycle;
                        let dmg = tech.radioactiveDamage * this.dmg
                        if (tech.isRadStackDamage) {
                            let stackCount = who.status.length;
                            for (let i = 0; i < who.status.length; i++) {
                                if (who.status[i].type === "dot") stackCount += who.status[i].stacks - 1;
                            }
                            dmg *= 1 + 0.07 * stackCount;
                        }
                        if (who.isInvulnerable || who.damageReduction === 0) {
                            this.endCycle = 0 //invulnerability clears radiation
                            simulation.drawList.push({ //add dmg to draw queue
                                x: who.position.x + (Math.random() - 0.5) * who.radius * 0.5,
                                y: who.position.y + (Math.random() - 0.5) * who.radius * 0.5,
                                radius: Math.log(dmg + 1.1) * 30,
                                color: "rgb(255, 255, 255)",
                                time: simulation.drawTime * 3
                            });
                        } else {
                            // requestAnimationFrame(() => { who.damage(dmg) });
                            who.damage(dmg, this.isBypassShield);
                            simulation.drawList.push({ //add dmg to draw queue
                                x: who.position.x + (Math.random() - 0.5) * who.radius * 0.5,
                                y: who.position.y + (Math.random() - 0.5) * who.radius * 0.5,
                                radius: Math.log(dmg + 1.1) * 40 * who.damageReduction + 3,
                                color: "rgba(0,80,80,0.9)",
                                time: simulation.drawTime
                            });
                        }
                    }
                },
                endEffect() { },
                dmg: tickDamage,
                stacks: 1, //logical radiation stacks for decay chain, even when represented by one effect
                lastTickCycle: -Infinity,
                mergeEndCycle: null,
                type: "dot",
                endCycle: simulation.cycle + cycles,
                startCycle: simulation.cycle + 29 //makes sure it doesn't tick on first application
            })
        }
    },
    deathCount: 0,
    mobSpawnWithHealth: 1,
    setMobSpawnHealth() {
        mobs.mobSpawnWithHealth = 0.88 ** (tech.mobSpawnWithHealth)
    },
    //**********************************************************************************************
    //**********************************************************************************************
    spawn(xPos, yPos, sides, radius, color) {
        let i = mob.length;
        mob[i] = Matter.Bodies.polygon(xPos, yPos, sides, radius, {
            //inertia: Infinity, //prevents rotation
            mob: true,
            mobName: typeof spawnMaking === "undefined" ? undefined : spawnMaking[spawnMaking.length - 1], //the spawn function that made it, for the death summary, see spawnMaking in js/spawn.js, some unit tests load this file without it
            madeBy: typeof m !== "undefined" && m.damageSource?.mob ? m.damageSource.madeBy || m.damageSource.mobName || m.damageSource.spawnName : undefined, //the mob that shot or spawned it, from inside its code or death, so the death summary names the shooter and not its bullet
            density: 0.001,
            //friction: 0,
            frictionAir: 0.005,
            //frictionStatic: 0,
            restitution: 0.5,
            collisionFilter: {
                group: 0,
                category: cat.mob,
                mask: cat.player | cat.map | cat.body | cat.bullet | cat.mob
            },
            onHit: undefined,
            alive: true,
            index: i,
            health: mobs.mobSpawnWithHealth,
            accelMag: 0.001 * simulation.accelScale,
            cd: 0, //game cycle when cooldown will be over
            delay: 60, //static: time between cooldowns
            fill: color,
            stroke: "#000",
            seePlayer: {
                yes: false,
                recall: 0,
                position: {
                    x: xPos,
                    y: yPos
                }
            },
            radius: radius,
            spawnPos: {
                x: xPos,
                y: yPos
            },
            carriedPowerUps: null, //allocated lazily when a mob grabs a power up
            healthBar1() {
                const h = this.radius * 0.3;
                const w = this.radius * 2;
                const x = this.position.x - w / 2;
                const y = this.position.y - w * 0.7;
                ctx.fillStyle = "rgba(100, 100, 100, 0.3)";
                ctx.fillRect(x, y, w, h);
                ctx.fillStyle = "rgba(255,0,0,0.7)";
                ctx.fillRect(x, y, w * this.health, h);
            },
            healthBar2() {
                const x1 = this.position.x - this.radius
                const x2 = this.position.x + this.radius
                const y = this.position.y - this.radius
                ctx.lineWidth = this.radius * 0.27;

                ctx.beginPath()
                ctx.moveTo(x1, y);
                ctx.lineTo(x2, y)
                ctx.strokeStyle = "rgba(100, 100, 100, 0.3)";
                ctx.stroke()

                ctx.beginPath()
                ctx.moveTo(x1, y);
                ctx.lineTo(x1 + 2 * this.radius * this.health, y)
                ctx.strokeStyle = "rgba(255, 0, 100, 0.8)";
                ctx.stroke()
            },
            healthBar3() {
                const arc = 3 / 2 * Math.PI
                ctx.lineWidth = this.radius * 0.25;
                // ctx.strokeStyle = `rgb(${Math.floor(100 + 150 * Math.random())},0,${Math.floor(100 + 150 * Math.random())})`;
                ctx.strokeStyle = `rgb(${Math.floor(150 + 50 * Math.random())},0,${Math.floor(150 + 50 * Math.random())})`;

                ctx.beginPath()
                ctx.arc(this.position.x, this.position.y, this.radius * 1.5, arc - this.health, arc + this.health,);
                ctx.stroke()
            },
            healthBar4() {
                const w = this.radius * 0.43;
                const x = this.position.x - this.radius;
                const y = this.position.y - this.radius * 1.4;
                ctx.fillStyle = "rgba(100, 100, 100, 0.3)";
                ctx.fillRect(x, y, this.radius * 2, w);
                let health
                if (this.health > 0.5) {
                    ctx.fillStyle = "#000";
                    health = 2 * (this.health - 0.5)
                } else {
                    ctx.fillStyle = "#fff";
                    health = 2 * this.health
                }
                for (let j = 0; j < 4; j++) {
                    if (health > j * 0.25) {
                        ctx.fillRect(x + (j * 0.52) * this.radius, y, w, w);
                    }
                }
            },
            healthBar5() { //healthBar1 but 1.8x wider and 1.1x taller with a black outline, the extra height goes up so the bottom edge matches healthBar1
                const h = this.radius * 0.33;
                const w = this.radius * 3.6;
                const x = this.position.x - w / 2;
                const y = this.position.y - this.radius * 1.1 - h;
                ctx.fillStyle = "rgba(100, 100, 100, 0.3)";
                ctx.fillRect(x, y, w, h);
                ctx.fillStyle = spawn.tier5Color;
                ctx.fillRect(x, y, w * this.health, h);
                ctx.lineWidth = 0.114 * this.radius; //scales with the bar, 4 at radius 35
                ctx.strokeStyle = "#000";
                ctx.strokeRect(x, y, w, h);
            },
            status: [], // [ { effect(), endCycle } ]
            checkStatus() {
                let j = this.status.length;
                while (j--) {
                    this.status[j].effect();
                    if (this.status[j].endCycle < simulation.cycle) {
                        this.status[j].endEffect();
                        this.status.splice(j, 1);
                    }
                }
            },
            isSlowed: false,
            isStunned: false,
            seeAtDistance2: Infinity, //sqrt(4000000) = 2000 = max seeing range
            isOffScreen() { //undoes the camera transform in simulation.camera() to find the visible area in world units
                const scale = simulation.zoom / simulation.edgeZoomOutSmooth
                return Math.abs(this.position.x - canvas.width2 + m.transX) > canvas.width2 / scale + this.radius ||
                    Math.abs(this.position.y - canvas.height2 + m.transY) > canvas.height2 / scale + this.radius
            },
            distanceToPlayer() {
                const dx = this.position.x - player.position.x;
                const dy = this.position.y - player.position.y;
                return Math.sqrt(dx * dx + dy * dy);
            },
            distanceToPlayer2() {
                const dx = this.position.x - player.position.x;
                const dy = this.position.y - player.position.y;
                return dx * dx + dy * dy;
            },
            playerTarget() { //where the mob aims, the player, or while cloaked the last place this mob saw the player
                return m.isCloak ? this.seePlayer.position : player.position
            },
            gravity() {
                this.force.y += this.mass * this.g;
            },
            seePlayerFreq: Math.floor(30 + 30 * Math.random()), //how often NPC checks to see where player is, lower numbers have better vision
            foundPlayer() {
                this.locatePlayer();
                if (!this.seePlayer.yes) {
                    this.alertNearByMobs();
                    this.seePlayer.yes = true;
                }
            },
            lostPlayer() {
                this.seePlayer.yes = false;
                if (this.seePlayer.recall > 0) {
                    this.seePlayer.recall -= this.seePlayerFreq;
                    if (this.seePlayer.recall <= 0) {
                        this.seePlayer.recall = 0;
                        this.idleLookTarget = { x: this.seePlayer.position.x, y: this.seePlayer.position.y };
                        this.idleLookFast = false;
                        this.idleLookUntil = simulation.cycle + 360; //linger gaze on last known player spot when entering standby
                    }
                }
            },
            memory: 120, //default time to remember player's location
            locatePlayer() { // updates mob's memory of player location
                this.seePlayer.recall = this.memory + Math.round(this.memory * Math.random()); //cycles before mob falls a sleep
                this.seePlayer.position.x = player.position.x;
                this.seePlayer.position.y = player.position.y;
            },
            alertCycle: 0, //cycle when a pending alert wakes this mob, 0 when none is pending, see alertNearByMobs()
            alertNearByMobs(glanceOnly = false) { //inner ring: wake after 30..90-10*tier cycles while glancing over; outer ring (or glanceOnly): turn vision cone toward commotion without aggroing
                //this.alertRange2 is set at the very bottom of mobs.spawn(), after the mob is made
                const alertR2 = this.alertRange2;
                const glanceR2 = alertR2 * 2.5;
                const sx = this.position.x;
                const sy = this.position.y;
                let alerts = null;
                for (let i = 0, len = mob.length; i < len; i++) {
                    const who = mob[i];
                    if (who === this || !who.alive || who.seePlayer.recall || who.isMobBullet || who.shield) continue;
                    const dx = sx - who.position.x;
                    const dy = sy - who.position.y;
                    const dist2 = dx * dx + dy * dy;
                    if (dist2 >= glanceR2) continue;
                    if (!glanceOnly && dist2 < alertR2) {
                        if (!who.alertCycle) {
                            who.alertCycle = simulation.cycle + 30 + Math.floor(Math.random() * Math.max(0, 60 - 10 * (who.tier || 0)));
                            who.alertPosition = { x: player.position.x, y: player.position.y }; //where the player was when the alert went out
                            who.idleLookTarget = { x: sx, y: sy };
                            who.idleLookFast = false;
                            who.idleLookUntil = who.alertCycle;
                            if (!alerts) alerts = mobs.alertEphemera();
                            alerts.list.push(who);
                        }
                    } else if (!who.alertCycle && !Matter.Query.rayAny(map, this.position, who.position)) {
                        who.idleLookTarget = { x: sx, y: sy };
                        who.idleLookFast = false;
                        who.idleLookUntil = simulation.cycle + 110;
                    }
                }
            },
            alwaysSeePlayer() {
                if (!m.isCloak) {
                    this.seePlayer.recall = 1;
                    this.seePlayer.position.x = player.position.x;
                    this.seePlayer.position.y = player.position.y;
                }
            },
            seePlayerByHistory(depth = 30) { //depth max 60?  limit of history
                if (!(simulation.cycle % this.seePlayerFreq)) {
                    if (!Matter.Query.rayAny(map, this.position, this.playerPosRandomY()) && !m.isCloak) {
                        this.foundPlayer();
                    } else if (this.seePlayer.recall) {
                        this.lostPlayer();
                        if (!m.isCloak) {
                            for (let i = 0; i < depth; i++) { //if lost player lock onto a player location in history
                                let history = m.history[(simulation.cycle - 10 * i) % 600]
                                if (!Matter.Query.rayAny(map, this.position, history.position)) {
                                    this.seePlayer.recall = this.memory + Math.round(this.memory * Math.random()); //cycles before mob falls a sleep
                                    this.seePlayer.position.x = history.position.x;
                                    this.seePlayer.position.y = history.position.y;
                                    this.seePlayer.yes = true;
                                    //draw the history location found for testing purposes
                                    // ctx.beginPath();
                                    // ctx.moveTo(this.position.x, this.position.y);
                                    // ctx.lineTo(history.position.x, history.position.y);
                                    // ctx.lineWidth = 5;
                                    // ctx.strokeStyle = "#000";
                                    // ctx.stroke();
                                    break
                                }
                            }
                        }
                    }
                }
            },
            seePlayerCheck() {
                if (!(simulation.cycle % this.seePlayerFreq)) {
                    if (
                        this.distanceToPlayer2() < this.seeAtDistance2 &&
                        !Matter.Query.rayAny(map, this.position, this.playerPosRandomY()) &&
                        // Matter.Query.ray(body, this.position, this.playerPosRandomY()).length === 0 &&
                        !m.isCloak
                    ) {
                        this.foundPlayer();
                    } else if (this.seePlayer.recall) {
                        this.lostPlayer();
                    }
                }
            },
            seePlayerCheckByDistance() {
                if (!(simulation.cycle % this.seePlayerFreq)) {
                    if (this.distanceToPlayer2() < this.seeAtDistance2 && !m.isCloak) {
                        this.foundPlayer();
                    } else if (this.seePlayer.recall) {
                        this.lostPlayer();
                    }
                }
            },
            seePlayerByDistOrLOS() {
                if (!(simulation.cycle % this.seePlayerFreq)) {
                    if (
                        (this.distanceToPlayer2() < this.seeAtDistance2 || (!Matter.Query.rayAny(map, this.position, this.playerPosRandomY()))) && //&& Matter.Query.ray(body, this.position, this.playerPosRandomY()).length === 0
                        !m.isCloak
                    ) {
                        this.foundPlayer();
                    } else if (this.seePlayer.recall) {
                        this.lostPlayer();
                    }
                }
            },
            isLookingAtPlayer(threshold) {
                const diff = Vector.normalise(Vector.sub(player.position, this.position));
                //make a vector for the mob's direction of length 1
                const dir = { x: Math.cos(this.angle), y: Math.sin(this.angle) };
                //the dot product of diff and dir will return how much over lap between the vectors
                const dot = Vector.dot(dir, diff);
                return dot > threshold
            },
            lookRange: 0.2 + Math.random() * 0.2,
            lookTorque: 0.0000004 * (Math.random() > 0.5 ? -1 : 1),
            idlePhase: Math.floor(Math.random() * 60), //offsets idle scans so mobs don't all scan on the same cycle
            isIdleLooking() { //glancing at something while asleep, see idleInvestigate()
                return !!this.idleLookTarget && this.idleLookUntil > simulation.cycle;
            },
            pushToward(sub, scale, antiGravity = 0) { //accelerate along sub at scale * accelMag, antiGravity cancels that fraction of the mob's own gravity
                const mag = Math.hypot(sub.x, sub.y);
                if (mag <= 1) return;
                const f = scale * this.accelMag * this.mass / mag;
                this.force.x += sub.x * f;
                this.force.y += sub.y * f - (this.g ? antiGravity * this.mass * this.g : 0);
            },
            drawLookCone() {
                const isInvestigating = this.idleInvestigate(true);
                if (!isInvestigating) this.torque = this.lookTorque * this.inertia;
                const range = Math.PI * this.lookRange;
                ctx.beginPath();
                ctx.arc(this.position.x, this.position.y, this.radius * 2.5, this.angle - range, this.angle + range);
                ctx.arc(this.position.x, this.position.y, this.radius * 1.4, this.angle + range, this.angle - range, true);
                ctx.fillStyle = isInvestigating ? "rgba(0,0,0,0.12)" : "rgba(0,0,0,0.07)";
                ctx.fill();
            },
            coneVision(isBlockedByBody = false) { //asleep: look every seePlayerFreq cycles, or every 10 while glancing at something, awake: forget the player on seePlayerFreq cycles
                const isFreqCycle = !(simulation.cycle % this.seePlayerFreq);
                const isInvestigating = !this.seePlayer.recall && this.isIdleLooking();
                if (!isFreqCycle && !(isInvestigating && !(simulation.cycle % 10))) return;
                const target = isInvestigating || isBlockedByBody ? player.position : this.playerPosRandomY();
                if (
                    (this.seePlayer.recall || this.isLookingAtPlayer(Math.cos(Math.PI * this.lookRange))) && //matches the drawn look cone
                    this.distanceToPlayer2() < this.seeAtDistance2 &&
                    !m.isCloak &&
                    !Matter.Query.rayAny(map, this.position, target) &&
                    (!isBlockedByBody || !Matter.Query.rayAny(body, this.position, target))
                ) {
                    this.foundPlayer();
                } else if (this.seePlayer.recall && isFreqCycle) {
                    this.lostPlayer();
                }
            },
            seePlayerByLookingAt() {
                this.coneVision();
                if (!this.seePlayer.recall) this.drawLookCone(); //rotate and draw to show where it's looking
            },
            idleInvestigate(turn = false) { //while asleep, notice fast blocks or passing bullets and glance toward them
                if (this.isMobBullet || this.shield || this.isStunned) return false;
                if (!((simulation.cycle + this.idlePhase) % 15)) {
                    let bestPos = null;
                    let bestDist2 = 562500; //750px
                    let isFastBlock = false;
                    if (typeof body !== "undefined") {
                        for (let i = 0, len = body.length; i < len; i++) {
                            const blk = body[i];
                            if (blk.isStatic) continue;
                            const speed2 = blk.velocity.x * blk.velocity.x + blk.velocity.y * blk.velocity.y;
                            if (speed2 <= 16) continue; //ignore resting/slow blocks
                            const dx = blk.position.x - this.position.x;
                            const dy = blk.position.y - this.position.y;
                            const dist2 = dx * dx + dy * dy;
                            if (dist2 < bestDist2 && !Matter.Query.rayAny(map, this.position, blk.position)) {
                                bestDist2 = dist2;
                                bestPos = blk.position;
                                isFastBlock = speed2 > 49 && dist2 < 67600; //speed > 7 within 260px
                            }
                        }
                    }
                    if (typeof bullet !== "undefined") {
                        bestDist2 = Math.min(bestDist2, 302500); //notice shots within 550px
                        for (let i = 0, len = bullet.length; i < len; i++) {
                            const blt = bullet[i];
                            if (blt.speed <= 1 || blt.botType) continue; //bots follow the player around, so they aren't commotion
                            const dx = blt.position.x - this.position.x;
                            const dy = blt.position.y - this.position.y;
                            const dist2 = dx * dx + dy * dy;
                            if (dist2 < bestDist2 && !Matter.Query.rayAny(map, this.position, blt.position)) {
                                bestDist2 = dist2;
                                bestPos = blt.position;
                                isFastBlock = false;
                            }
                        }
                    }
                    if (bestPos) {
                        //don't interrupt a pending alert or lost-player linger unless a fast block is flying right at us
                        const keepHigherPriorityGaze = !isFastBlock && (this.alertCycle > simulation.cycle || this.idleLookUntil > simulation.cycle + 90);
                        if (!keepHigherPriorityGaze) {
                            this.idleLookTarget = { x: bestPos.x, y: bestPos.y };
                            this.idleLookUntil = simulation.cycle + 90;
                            this.idleLookFast = isFastBlock;
                        }
                    } else {
                        this.idleLookFast = false;
                    }
                }
                if (!this.isIdleLooking()) return false;
                if (turn) {
                    const sub = Vector.sub(this.idleLookTarget, this.position);
                    if (Vector.magnitudeSquared(sub) > 1) {
                        const dir = Vector.normalise(sub);
                        const perpAngle = this.angle + Math.PI / 2;
                        const dot = Math.cos(perpAngle) * dir.x + Math.sin(perpAngle) * dir.y;
                        const fwdDot = Math.cos(this.angle) * dir.x + Math.sin(this.angle) * dir.y;
                        if (fwdDot < 0) {
                            this.torque = (dot >= 0 ? 1 : -1) * 0.000004 * this.inertia;
                        } else if (dot > 0.08) {
                            this.torque = 0.000004 * this.inertia;
                        } else if (dot < -0.08) {
                            this.torque = -0.000004 * this.inertia;
                        } else {
                            Matter.Body.setAngularVelocity(this, this.angularVelocity * 0.85);
                        }
                    }
                }
                return true;
            },
            idleScavenge(applyForce = true) { //rarely, an idle mob seeks out expendable power ups and physically carries them on its vertices
                if (this.seePlayer.recall || this.isStunned || simulation.isTraining || typeof powerUp === "undefined") return;
                if (this.isScavenger == null) {
                    if (!mobs.canIdleRoam(this) || this.isBadTarget || this.stroke === "transparent" || mobs.isDangerMob(this)) {
                        this.isScavenger = false;
                        return;
                    }
                    const chance = (this.mobName === "grower" || this.mobName === "springer" || this.mobName === "hopperBaby") ? 0.25 : 0.1;
                    this.isScavenger = mobs.rollIdleCap("isScavenger", 2, chance);
                }
                if (!this.isScavenger) return;
                const carried = this.carriedPowerUps ??= [];
                if (carried.length >= 2 || this.idleScavengeCD > simulation.cycle) return;
                if (!((simulation.cycle + this.idlePhase) % this.seePlayerFreq)) {
                    let best = null;
                    let bestDist2 = 1960000; //1400px
                    for (const p of powerUp) {
                        if (!mobs.canScavenge(p)) continue;
                        const dist2 = Vector.magnitudeSquared(Vector.sub(p.position, this.position));
                        if (dist2 < bestDist2 && !Matter.Query.rayAny(map, this.position, p.position)) {
                            bestDist2 = dist2;
                            best = p;
                        }
                    }
                    this.idleScavengeTarget = best;
                    this.idleScavengeUntil = best ? simulation.cycle + this.seePlayerFreq + 15 : 0;
                }
                const p = this.idleScavengeTarget;
                if (!p || !(this.idleScavengeUntil > simulation.cycle)) return;
                if (mobs.canScavenge(p)) {
                    const sub = Vector.sub(p.position, this.position);
                    if (applyForce && this.speed < 3.5) this.pushToward(sub, 0.45);
                    const grabR = this.radius + p.size + 18;
                    if (Vector.magnitudeSquared(sub) >= grabR * grabR) return;
                    if (powerUp.includes(p) && !Matter.Query.rayAny(map, this.position, p.position)) {
                        p.carriedBy = this;
                        p.collisionFilter.mask = cat.map;
                        carried.push(p);
                    }
                }
                this.idleScavengeTarget = null;
                this.idleScavengeUntil = 0;
            },
            releaseCarriedPowerUp(p) {
                if (p.carriedBy !== this) return;
                p.carriedBy = null;
                if (!p.isGrabbed) {
                    if (Matter.Query.point(map, p.position).length) {
                        const safePos = !Matter.Query.point(map, this.position).length ? this.position : this.spawnPos;
                        Matter.Body.setPosition(p, safePos);
                    }
                    p.collisionFilter.mask = cat.map | cat.powerUp;
                }
            },
            dropCarriedPowerUps() { //let go of every carried power up, when this mob dies or is removed
                if (!this.carriedPowerUps?.length) return;
                for (const p of this.carriedPowerUps) this.releaseCarriedPowerUp(p);
                this.carriedPowerUps.length = 0;
            },
            holdCarriedPowerUps() { //gently spring-carry real powerUp bodies on vertices; player's field pull can yank them free
                const maxPull2 = (this.radius + 110) * (this.radius + 110);
                const periodicCheck = !(simulation.cycle % 30);
                for (let k = this.carriedPowerUps.length - 1; k >= 0; k--) {
                    const p = this.carriedPowerUps[k];
                    if (p.isCollected || p.isGrabbed || p.carriedBy !== this || (periodicCheck && !powerUp.includes(p))) {
                        if (p.isGrabbed && p.carriedBy === this) {
                            p.carriedBy = null;
                            if (!this.seePlayer.recall && !m.isCloak && !Matter.Query.rayAny(map, this.position, player.position)) this.foundPlayer();
                        }
                        this.carriedPowerUps.splice(k, 1);
                        continue;
                    }
                    const v = this.vertices[(k * 2) % this.vertices.length];
                    const vx = v.x - this.position.x;
                    const vy = v.y - this.position.y;
                    const inv = 1 / (Math.hypot(vx, vy) || 1);
                    const ax = v.x + vx * inv * (p.size * 0.65);
                    const ay = v.y + vy * inv * (p.size * 0.65);
                    const dx = ax - p.position.x;
                    const dy = ay - p.position.y;
                    const dist2 = dx * dx + dy * dy;
                    if (dist2 > maxPull2) { //yanked loose by player's field or knocked away by a wall
                        this.releaseCarriedPowerUp(p);
                        this.carriedPowerUps.splice(k, 1);
                        this.idleScavengeCD = simulation.cycle + 120;
                        this.idleGatherCD = simulation.cycle + 120;
                        if (!this.seePlayer.recall && !m.isCloak && this.distanceToPlayer2() < m.grabPowerUpRange2 * 1.5 && !Matter.Query.rayAny(map, this.position, player.position)) this.foundPlayer();
                        continue;
                    }
                    //soft spring pull (capped below player's field pull of 0.04*mass so player always wins tug-of-war)
                    const dist = Math.sqrt(dist2);
                    const mag = Math.min(0.016, dist * 0.0004) * p.mass;
                    if (dist > 0.5) {
                        p.force.x += (dx / dist) * mag;
                        p.force.y += (dy / dist) * mag - p.mass * simulation.g;
                    } else {
                        p.force.y -= p.mass * simulation.g;
                    }
                    Matter.Body.setVelocity(p, {
                        x: p.velocity.x * 0.8 + this.velocity.x * 0.2,
                        y: p.velocity.y * 0.8 + this.velocity.y * 0.2
                    });
                }
            },
            pokeBlock(blk, minSpeed = 5.5, maxSpeed = 7.2) { //playfully bat a loose block at a non-lethal speed (< 9) that still triggers idleInvestigate (> 4)
                if (!mobs.isPlayableBlock(blk)) return;
                const sub = Vector.sub(blk.position, this.position);
                const dir = Vector.magnitudeSquared(sub) > 1 ? Vector.normalise(sub) : { x: Math.random() < 0.5 ? 1 : -1, y: -0.3 };
                const speed = minSpeed + Math.random() * (maxSpeed - minSpeed);
                const vx = dir.x * speed;
                const vy = Math.max(-maxSpeed, Math.min(maxSpeed, dir.y * speed - 2.2));
                const mag = Math.hypot(vx, vy);
                const clamp = mag > 7.5 ? 7.5 / mag : 1; //strictly below engine.js > 9 block damage threshold
                Matter.Body.setVelocity(blk, { x: vx * clamp, y: vy * clamp });
                Matter.Body.setAngularVelocity(blk, (Math.random() - 0.5) * 0.25);
                //gentle tactile recoil on the mob
                Matter.Body.setVelocity(this, { x: this.velocity.x - dir.x * 0.8, y: this.velocity.y - dir.y * 0.5 });
                //pause to watch the poked block roll
                this.idleLookTarget = { x: blk.position.x, y: blk.position.y };
                this.idleLookFast = false;
                this.idleLookUntil = simulation.cycle + 75;
                this.idlePlayUntil = 0;
                this.idlePlayBlock = null;
                this.idlePlayCD = simulation.cycle + 180 + Math.floor(Math.random() * 180);
            },
            spinAtBlock(torque, windup) {
                const blk = this.idlePlay(true, false);
                if (!blk || Vector.magnitudeSquared(Vector.sub(blk.position, this.position)) >= (this.radius + 95) ** 2) {
                    this.idleSpinCount = 0;
                    return;
                }
                this.torque += torque * this.inertia;
                this.idleSpinCount = (this.idleSpinCount || 0) + 1;
                if (this.idleSpinCount > windup) {
                    this.pokeBlock(blk, 6.4, 7.5);
                    this.idleSpinCount = 0;
                }
            },
            idlePlay(applyForce = true, autoNudge = true) { //rarely, an asleep mob plays with nearby loose small blocks
                if (this.seePlayer.recall || this.isStunned || simulation.isTraining || typeof body === "undefined") return null;
                if (this.idleScavengeUntil > simulation.cycle) return null;
                if (this.isPlayful == null) {
                    const chance = mobs.playfulChances[this.mobName];
                    if (!chance || !mobs.canIdleRoam(this) || this.isBadTarget) {
                        this.isPlayful = false;
                        return null;
                    }
                    this.isPlayful = mobs.rollIdleCap("isPlayful", 3, chance);
                }
                if (!this.isPlayful || this.idlePlayCD > simulation.cycle) return null;
                if (!((simulation.cycle + this.idlePhase) % this.seePlayerFreq)) {
                    let best = null;
                    let bestDist2 = 490000; //700px
                    for (let i = 0, len = body.length; i < len; i++) {
                        const blk = body[i];
                        if (!mobs.isPlayableBlock(blk)) continue;
                        const hdx = blk.position.x - this.spawnPos.x;
                        const hdy = blk.position.y - this.spawnPos.y;
                        if (hdx * hdx + hdy * hdy > 810000) continue; //900px home leash
                        const dx = blk.position.x - this.position.x;
                        const dy = blk.position.y - this.position.y;
                        const dist2 = dx * dx + dy * dy;
                        if (dist2 < bestDist2) {
                            bestDist2 = dist2;
                            best = blk;
                        }
                    }
                    if (best && !Matter.Query.rayAny(map, this.position, best.position)) {
                        this.idlePlayBlock = best;
                        this.idlePlayUntil = simulation.cycle + this.seePlayerFreq + 15;
                    } else {
                        this.idlePlayBlock = null;
                    }
                }
                if (this.idlePlayBlock && this.idlePlayUntil > simulation.cycle) {
                    if (!mobs.isPlayableBlock(this.idlePlayBlock) || (!(simulation.cycle % 30) && !body.includes(this.idlePlayBlock))) {
                        this.idlePlayBlock = null;
                        this.idlePlayUntil = 0;
                        return null;
                    }
                    const blk = this.idlePlayBlock;
                    const sub = Vector.sub(blk.position, this.position);
                    const dist2 = Vector.magnitudeSquared(sub);
                    const nudgeR = this.radius + 65;
                    if (applyForce && this.speed < 2.8 && dist2 > (this.radius + 35) * (this.radius + 35)) this.pushToward(sub, 0.35);
                    if (autoNudge && dist2 < nudgeR * nudgeR) {
                        this.pokeBlock(blk, 5.2, 6.2);
                        return null;
                    }
                    return blk;
                }
                return null;
            },
            idleAccretion(range) { //while asleep, black hole mobs gently swirl nearby loose small blocks and expendable power ups in an orbital ring
                if (this.isStunned) return;
                const range2 = range * range;
                const orbitR = Math.max(this.radius + 75, range * 0.52);
                const tangSpeed = (this.idlePhase & 1) ? 3.1 : -3.1;
                if (typeof body !== "undefined") {
                    for (let i = 0, len = body.length; i < len; i++) {
                        if (mobs.isPlayableBlock(body[i])) this.swirlOrbit(body[i], range2, orbitR, tangSpeed);
                    }
                }
                if (typeof powerUp !== "undefined" && !simulation.isTraining) {
                    for (let i = 0, len = powerUp.length; i < len; i++) {
                        if (mobs.canScavenge(powerUp[i])) this.swirlOrbit(powerUp[i], range2, orbitR, tangSpeed);
                    }
                }
            },
            swirlOrbit(obj, range2, orbitR, tangSpeed) { //steer obj toward circling this mob at orbitR, used by idleAccretion()
                const dx = obj.position.x - this.position.x;
                const dy = obj.position.y - this.position.y;
                const dist2 = dx * dx + dy * dy;
                if (dist2 >= range2 || dist2 < 25) return;
                const dist = Math.sqrt(dist2);
                const nx = dx / dist;
                const ny = dy / dist;
                if (obj.idleSwirlCycle !== simulation.cycle) { //don't stack anti-gravity when multiple suckers overlap
                    obj.idleSwirlCycle = simulation.cycle;
                    obj.force.y -= obj.mass * simulation.g;
                }
                const radSpeed = Math.max(-2.4, Math.min(2.4, (orbitR - dist) * 0.035));
                const tvx = this.velocity.x + nx * radSpeed - ny * tangSpeed;
                const tvy = this.velocity.y + ny * radSpeed + nx * tangSpeed;
                Matter.Body.setVelocity(obj, {
                    x: obj.velocity.x * 0.92 + tvx * 0.08,
                    y: obj.velocity.y * 0.92 + tvy * 0.08
                });
            },
            idlePerch(searchRange = 750) { //while asleep, ambush mobs like stabber drift to tuck quietly against the nearest wall or ceiling
                if (this.seePlayer.recall || this.isStunned || !mobs.canIdleRoam(this) || this.idleScavengeUntil > simulation.cycle || this.idlePlayUntil > simulation.cycle) return;
                const canScan = !(this.idlePerchNextScan > simulation.cycle);
                const needScan = canScan && (!this.idlePerchPos || Vector.magnitudeSquared(Vector.sub(this.idlePerchPos, this.position)) > (this.radius + 160) * (this.radius + 160));
                if (needScan) {
                    this.idlePerchNextScan = simulation.cycle + 180;
                    let bestScore = Infinity;
                    let bestSpot = null;
                    for (let i = 0; i < mobs.perchDirs.length; i++) {
                        const d = mobs.perchDirs[i];
                        const end = { x: this.position.x + d.x * searchRange, y: this.position.y + d.y * searchRange };
                        const hit = vertexCollision(this.position, end, [map]);
                        if (hit.dist2 !== Infinity) {
                            const dist = Math.sqrt(hit.dist2);
                            const score = dist * d.bias;
                            if (score < bestScore) {
                                bestScore = score;
                                const tuck = Math.max(0, dist - (this.radius + 4));
                                bestSpot = { x: this.position.x + d.x * tuck, y: this.position.y + d.y * tuck };
                            }
                        }
                    }
                    this.idlePerchPos = bestSpot;
                }
                if (this.idlePerchPos) {
                    const sub = Vector.sub(this.idlePerchPos, this.position);
                    if (Vector.magnitudeSquared(sub) > 64) { //> 8px: gently drift into perch
                        if (this.speed < 2.5) this.pushToward(sub, 0.5);
                    } else { //tucked in: stay calm and still
                        Matter.Body.setVelocity(this, { x: this.velocity.x * 0.85, y: this.velocity.y * 0.85 });
                    }
                }
            },
            idleGather(phasesWalls = false) { //carry expendable power ups back to a stash near home
                if (this.seePlayer.recall || this.isStunned || simulation.isTraining || typeof powerUp === "undefined") return false;
                if (this.isGatherer == null) {
                    if (!mobs.canIdleRoam(this)) {
                        this.isGatherer = false;
                        return false;
                    }
                    this.isGatherer = mobs.rollIdleCap("isGatherer", 1, phasesWalls ? 0.35 : 0.3);
                    if (this.isGatherer) this.isScavenger = false; //don't compete with idleScavenge
                }
                if (!this.isGatherer) return false;
                const carried = this.carriedPowerUps ??= [];
                if (this.idleGatherCD > simulation.cycle) return false;
                if (!this.stashPos) { //on the floor below home, a stash is never inside a wall, or it couldn't drop anything there
                    const hit = vertexCollision(this.spawnPos, { x: this.spawnPos.x, y: this.spawnPos.y + 1200 }, [map]);
                    let spot = hit.dist2 !== Infinity ? { x: hit.x, y: hit.y - 40 } : { x: this.spawnPos.x, y: this.spawnPos.y };
                    if (Matter.Query.point(map, spot).length) {
                        if (Matter.Query.point(map, this.position).length) return false; //try again once out of the wall
                        spot = { x: this.position.x, y: this.position.y };
                    }
                    this.stashPos = spot;
                }
                const stash = this.stashPos;
                const maxSpeed = phasesWalls ? 4.2 : 5.0;
                //if carrying an orb, fly it back to the floor stash spot and drop it on the pile
                if (carried.length > 0) {
                    const sub = Vector.sub(stash, this.position);
                    const atStash = Vector.magnitudeSquared(sub) < 6400;
                    const timedOut = !(this.idleGatherTimeout > simulation.cycle);
                    if ((atStash || timedOut) && !Matter.Query.point(map, this.position).length) {
                        for (let k = 0; k < carried.length; k++) {
                            const p = carried[k];
                            if (p.carriedBy === this) {
                                this.releaseCarriedPowerUp(p);
                                if (atStash) p.stashedBy = this;
                                else p.idleSkipUntil = simulation.cycle + 600;
                                if (!p.isGrabbed) Matter.Body.setVelocity(p, { x: (Math.random() - 0.5) * 1.5, y: -0.5 });
                            }
                        }
                        carried.length = 0;
                        this.idleGatherCD = simulation.cycle + 45;
                        return true;
                    }
                    if (this.speed < maxSpeed) this.pushToward(sub, 0.7, 0.85); //heading to the open stash also brings a phasing mob out of a wall
                    return true;
                }
                //otherwise fetch the nearest un-stashed expendable power up
                if (this.idleGatherTarget) {
                    const p = this.idleGatherTarget;
                    const sdx = p.position.x - stash.x;
                    const sdy = p.position.y - stash.y;
                    const expired = !(this.idleGatherTimeout > simulation.cycle);
                    const invalid = !mobs.canScavenge(p) || p.stashedBy === this || sdx * sdx + sdy * sdy <= 19600 || (!(simulation.cycle % 30) && !powerUp.includes(p));
                    if (expired || invalid) {
                        if (expired && !phasesWalls) p.idleSkipUntil = simulation.cycle + 600;
                        this.idleGatherTarget = null;
                    }
                }
                if (!this.idleGatherTarget && !((simulation.cycle + this.idlePhase) % this.seePlayerFreq)) {
                    let best = null;
                    let bestDist2 = phasesWalls ? Infinity : 9000000; //3000px for flutter, whole map for ghoster
                    for (let i = 0, len = powerUp.length; i < len; i++) {
                        const p = powerUp[i];
                        if (!mobs.canScavenge(p) || p.stashedBy === this) continue;
                        if (p.idleSkipUntil > simulation.cycle) continue;
                        //ignore orbs already sitting at this mob's stash
                        const sdx = p.position.x - stash.x;
                        const sdy = p.position.y - stash.y;
                        if (sdx * sdx + sdy * sdy <= 19600) continue; //140px stash radius
                        const dx = p.position.x - this.position.x;
                        const dy = p.position.y - this.position.y;
                        const dist2 = dx * dx + dy * dy;
                        if (dist2 < bestDist2) {
                            if (!phasesWalls && Matter.Query.rayAny(map, this.position, p.position)) continue;
                            bestDist2 = dist2;
                            best = p;
                        }
                    }
                    if (best) {
                        this.idleGatherTarget = best;
                        this.idleGatherTimeout = simulation.cycle + (phasesWalls ? 1200 : 360);
                    }
                }
                if (this.idleGatherTarget) {
                    const p = this.idleGatherTarget;
                    const sub = Vector.sub(p.position, this.position);
                    const grabR = this.radius + p.size + 20;
                    if (Vector.magnitudeSquared(sub) < grabR * grabR && powerUp.includes(p) && (phasesWalls || !Matter.Query.rayAny(map, this.position, p.position))) {
                        const distanceHome = Vector.magnitude(Vector.sub(stash, this.position));
                        this.idleGatherTimeout = simulation.cycle + 360 + Math.ceil(3 * distanceHome / maxSpeed);
                        p.carriedBy = this;
                        p.collisionFilter.mask = phasesWalls ? 0 : cat.map;
                        carried.push(p);
                        this.idleGatherTarget = null;
                        return true;
                    }
                    if (this.speed < maxSpeed) this.pushToward(sub, 0.7, 0.85);
                    return true;
                }
                return false;
            },
            seePlayerByLookingAtThenHistory(depth = 30) { //asleep: look around with a cone like seePlayerByLookingAt, awake: track the player like seePlayerByHistory
                if (this.seePlayer.recall) {
                    this.seePlayerByHistory(depth)
                } else {
                    this.seePlayerByLookingAt()
                }
            },
            route: undefined, //corners on the way to the player, null when there's no way, undefined when it's asleep, see pathFinding.toPlayer()
            lane: 0, //which way to go around, see pathFinding.lanes
            pathTurn: undefined, //a cycle it looks for a route on, idlePhase picks one until it has to move, see pathFinding.isTurn()
            goal: null, //where the player was when it found its route, or when it last saw them
            isInSight: false, //can it see the player, see lookForPlayer()
            isStraight: false, //can it see the player and fly straight to them
            lastSeen: -1, //the last cycle it could see the player
            lookForPlayer() {
                this.isInSight = !m.isCloak && pathFinding.canReach(this.position, player.position, 1)
                this.isStraight = false
                if (!this.isInSight) return
                this.lastSeen = simulation.cycle
                this.seePlayer.position.x = player.position.x
                this.seePlayer.position.y = player.position.y
                this.goal = { x: player.position.x, y: player.position.y }
                if (this.lane && this.distanceToPlayer2() > 250000) return //slower lanes keep wandering until they're close
                const need = pathFinding.needFor(this.radius)
                if (need > 1 && !pathFinding.canReach(this.position, player.position, need)) return //it can see through a gap that it can't fit in
                this.isStraight = true
                if (!this.route || this.route.length) this.route = []
            },
            routeEnd() { //where to go after the last corner, the player if it can see them, if not where they were
                return (this.isInSight && !m.isCloak) || !this.goal ? this.playerTarget() : this.goal
            },
            findRoute() { //look for a new way to the player every pathFinding.refresh cycles, and right after waking up
                const isTurn = this.route === undefined || pathFinding.isTurn(this, this.idlePhase)
                if (isTurn || !((simulation.cycle + this.idlePhase) % 6)) this.lookForPlayer()
                if (!isTurn) return
                if (this.isStraight) { //no need for a route
                    pathFinding.update(pathFinding.refresh) //a door could close
                    this.foundPlayer()
                    return
                }
                if (m.isCloak) { //routes go to the last place this mob saw the player
                    pathFinding.target.x = this.seePlayer.position.x
                    pathFinding.target.y = this.seePlayer.position.y
                }
                pathFinding.isLate = false
                const route = pathFinding.toPlayer(this.position, this.radius, this.lane)
                if (pathFinding.isLate) this.pathTurn = simulation.cycle + 1 //take the next cycle from now on, or a mob of another size on the same cycle could always go first
                if (route && this.route && this.lastSeen > pathFinding.goal.cycle) return //it saw the player after that, so keep going there
                this.route = route
                this.goal = { x: pathFinding.goal.x, y: pathFinding.goal.y }
                if (this.route && !m.isCloak) this.foundPlayer()
            },
            seePlayerByPath(depth = 30) { //awake: always know about where the player is while there's a way to reach them, asleep, cloaked, or no way through: seePlayerByHistory, move with pathAttraction()
                if (this.seePlayer.recall) this.findRoute()
                else this.route = undefined
                if (!this.route || m.isCloak) this.seePlayerByHistory(depth)
            },
            seePlayerByLookingAtForStrike() { //asleep: look around with a cone like seePlayerByLookingAt, awake: seePlayerForStrike
                if (this.seePlayer.recall) {
                    this.seePlayerForStrike()
                } else {
                    this.seePlayerByLookingAt()
                    if (this.seePlayer.recall && this.cd === Infinity) this.cd = simulation.cycle + this.delay * 0.7 //first strike a bit after seeing the player, like seePlayerForStrike
                }
            },
            playerPosRandomY() {
                const where = this.playerTarget()
                return {
                    x: where.x, // + (Math.random() - 0.5) * 50,
                    y: where.y + (Math.random() - 0.5) * 110
                };
            },
            harmZone(zapDelay = 15) { //zaps the player every zapDelay cycles while they're in range
                if (this.seePlayer.yes) {
                    ctx.setLineDash([125 * Math.random(), 125 * Math.random()]);
                    // ctx.lineDashOffset = 6*(simulation.cycle % 215);
                    if (this.distanceToPlayer() < this.laserRange) {
                        if (m.immuneCycle < m.cycle && !(simulation.stepCount % zapDelay)) {
                            m.takeDamage(0.0045 * this.damageScale());
                            if (m.energy > 0.1) m.energy -= 0.003
                        }
                        ctx.beginPath();
                        ctx.moveTo(this.position.x, this.position.y);
                        ctx.lineTo(m.pos.x, m.pos.y);
                        ctx.lineTo(m.pos.x + (Math.random() - 0.5) * 3000, m.pos.y + (Math.random() - 0.5) * 3000);
                        ctx.lineWidth = 2;
                        ctx.strokeStyle = "rgb(255,0,170)";
                        ctx.stroke();

                        ctx.beginPath();
                        ctx.arc(m.pos.x, m.pos.y, 40, 0, 2 * Math.PI);
                        ctx.fillStyle = "rgba(255,0,170,0.15)";
                        ctx.fill();
                    }
                    ctx.beginPath();
                    ctx.arc(this.position.x, this.position.y, this.laserRange * 0.9, 0, 2 * Math.PI);
                    ctx.strokeStyle = "rgba(255,0,170,0.5)";
                    ctx.lineWidth = 1;
                    ctx.stroke();
                    ctx.setLineDash([]);
                    ctx.fillStyle = "rgba(255,0,170,0.03)";
                    ctx.fill();
                }
            },
            wing(a, radius = 250, ellipticity = 0.4, dmg = 0.0003) {
                const minorRadius = radius * ellipticity
                const perp = { x: Math.cos(a), y: Math.sin(a) } //
                const where = Vector.add(this.position, Vector.mult(perp, radius + 0.8 * this.radius))

                ctx.beginPath();
                ctx.ellipse(where.x, where.y, radius, minorRadius, a, 0, 2 * Math.PI)
                ctx.fill();

                //check for wing -> player damage
                if (dmg && Matter.Query.rayAny([player], this.position, Vector.add(this.position, Vector.mult(perp, radius * 2.05)), minorRadius) && m.immuneCycle < m.cycle) {
                    if (!(simulation.stepCount % 10)) m.takeDamage(10 * dmg * this.damageScale());
                    // if (m.immuneCycle < m.cycle + immuneTime) m.immuneCycle = m.cycle + immuneTime; //player is immune to damage

                    //push player away
                    const sub = Vector.sub(m.pos, this.position)
                    const push = Vector.mult(Vector.normalise(sub), 0.15 * player.mass)
                    Matter.Body.setVelocity(player, {
                        x: 0.9 * player.velocity.x + push.x,
                        y: 0.9 * player.velocity.y + push.y - 0.1 * player.mass
                    })
                }
            },
            searchSpring() {
                ctx.beginPath();
                ctx.moveTo(this.cons.pointA.x, this.cons.pointA.y)
                ctx.lineTo(this.cons.bodyB.position.x, this.cons.bodyB.position.y)
                ctx.moveTo(this.cons2.pointA.x, this.cons2.pointA.y)
                ctx.lineTo(this.cons2.bodyB.position.x, this.cons2.bodyB.position.y)
                ctx.lineWidth = 1;
                ctx.strokeStyle = "#222";
                ctx.stroke();
                //draw the two dots on the end of the springs
                ctx.beginPath();
                ctx.arc(this.cons.pointA.x, this.cons.pointA.y, 6, 0, 2 * Math.PI);
                ctx.arc(this.cons2.pointA.x, this.cons2.pointA.y, 6, 0, 2 * Math.PI);
                ctx.fillStyle = "#222";
                ctx.fill();

                this.coneVision(true); //blocks hide the player too
            },
            springAttack() {
                let best
                // set new values of the ends of the spring constraints
                const stepRange = 600
                if (this.seePlayer.recall) {
                    this.idleTugBlock = null;
                    if (!Matter.Query.rayAny(map, this.position, this.seePlayer.position)) {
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
                    }
                } else {
                    this.drawLookCone();
                    this.idleScavenge(false);
                    //spring toward a scavenged power up, tinker with a loose block, or spring to a random place on map
                    if (this.idleScavengeTarget && this.idleScavengeUntil > simulation.cycle) {
                        this.idleTugBlock = null;
                        if (!(simulation.cycle % (this.seePlayerFreq * 2))) {
                            const sub = Vector.sub(this.idleScavengeTarget.position, this.position);
                            const dist = Math.min(Vector.magnitude(sub), stepRange);
                            if (dist > 1) {
                                const goal = Vector.add(this.position, Vector.mult(Vector.normalise(sub), dist));
                                if (!(simulation.cycle % (this.seePlayerFreq * 4))) {
                                    this.springTarget.x = goal.x;
                                    this.springTarget.y = goal.y;
                                    this.cons.length = 20;
                                    this.cons2.length = 100 + 1.5 * this.radius;
                                } else {
                                    this.springTarget2.x = goal.x;
                                    this.springTarget2.y = goal.y;
                                    this.cons.length = 100 + 1.5 * this.radius;
                                    this.cons2.length = 20;
                                }
                            }
                        }
                    } else if (this.idleTugBlock && this.idleTugUntil > simulation.cycle) {
                        const blk = this.idleTugBlock;
                        const sub = Vector.sub(this.position, blk.position);
                        const dist2 = Vector.magnitudeSquared(sub);
                        if (!mobs.isPlayableBlock(blk) || dist2 > 176400 || (!(simulation.cycle % 30) && body.indexOf(blk) === -1)) {
                            this.idleTugBlock = null;
                            this.idlePlayCD = simulation.cycle + 210 + Math.floor(Math.random() * 150);
                        } else {
                            this.springTarget.x = blk.position.x;
                            this.springTarget.y = blk.position.y;
                            this.cons.length = 90 + this.radius;
                            if (blk.speed < 5.5 && dist2 > 1600) {
                                const dir = Vector.normalise(sub);
                                blk.force.x += dir.x * 0.0022 * blk.mass;
                                blk.force.y += (dir.y * 0.0022 - simulation.g * 0.85) * blk.mass;
                            }
                        }
                    } else {
                        if (this.idleTugBlock) {
                            this.idleTugBlock = null;
                            this.idlePlayCD = simulation.cycle + 210 + Math.floor(Math.random() * 150);
                        }
                        const playBlk = this.idlePlay(false, false);
                        if (playBlk) {
                            const sub = Vector.sub(playBlk.position, this.position);
                            const dist2 = Vector.magnitudeSquared(sub);
                            if (dist2 < 129600) { //360px: latch leg 1 onto the block to tug it playfully
                                this.idleTugBlock = playBlk;
                                this.idleTugUntil = simulation.cycle + 90;
                            } else if (!(simulation.cycle % (this.seePlayerFreq * 3))) {
                                const dist = Math.min(Math.sqrt(dist2), stepRange);
                                const goal = Vector.add(this.position, Vector.mult(Vector.normalise(sub), dist));
                                this.springTarget2.x = goal.x;
                                this.springTarget2.y = goal.y;
                                this.cons.length = 100 + 1.5 * this.radius;
                                this.cons2.length = 40;
                            }
                        } else if (!(simulation.cycle % (this.seePlayerFreq * 4))) {
                            const seeRange = 3000;
                            const look = {
                                x: this.position.x + seeRange * Math.cos(this.angle),
                                y: this.position.y + seeRange * Math.sin(this.angle)
                            };
                            best = vertexCollision(this.position, look, [map, body]);
                            if (best.dist2 != Infinity) {
                                if (Math.random() > 0.5) {
                                    this.springTarget.x = best.x;
                                    this.springTarget.y = best.y;
                                    this.cons.length = 100 + 1.5 * this.radius;
                                    this.cons2.length = 100 + 1.5 * this.radius;
                                } else {
                                    this.springTarget2.x = best.x;
                                    this.springTarget2.y = best.y;
                                    this.cons.length = 100 + 1.5 * this.radius;
                                    this.cons2.length = 100 + 1.5 * this.radius;
                                }
                            }
                        }
                    }
                }
            },
            curl(range = 1000, mag = -10) {
                let applyCurl
                //cause all mobs, and bodies to rotate in a circle
                applyCurl = function (center, array, isAntiGravity = true) {
                    for (let i = 0; i < array.length; ++i) {
                        if (!array[i].isNotHoldable) {
                            const sub = Vector.sub(center, array[i].position)
                            const radius2 = Vector.magnitudeSquared(sub);

                            //if too close, like center mob or shield, don't curl   // if too far don't curl
                            if (radius2 < range * range && radius2 > 10000) {
                                const curlVector = Vector.mult(Vector.perp(Vector.normalise(sub)), mag)
                                //apply curl force
                                if (array[i].isMobBullet) {
                                    Matter.Body.setVelocity(array[i], {
                                        x: array[i].velocity.x * 0.97 + curlVector.x * 0.06,
                                        y: array[i].velocity.y * 0.97 + curlVector.y * 0.06
                                    })
                                } else {
                                    Matter.Body.setVelocity(array[i], {
                                        x: array[i].velocity.x * 0.95 + curlVector.x * 0.06,
                                        y: array[i].velocity.y * 0.95 + curlVector.y * 0.06
                                    })
                                }
                                if (isAntiGravity) array[i].force.y -= 0.8 * simulation.g * array[i].mass
                                // //draw curl, for debugging
                                // ctx.beginPath();
                                // ctx.moveTo(array[i].position.x, array[i].position.y);
                                // ctx.lineTo(array[i].position.x + curlVector.x * 10, array[i].position.y + curlVector.y * 10);
                                // ctx.lineWidth = 2;
                                // ctx.strokeStyle = "#000";
                                // ctx.stroke();
                            }
                        }
                    }
                }
                applyCurl(this.position, mob, false);
                applyCurl(this.position, body);
                applyCurl(this.position, powerUp);
                // applyCurl(this.position, bullet);  // too powerful, just stops all bullets need to write a curl function just for bullets
                // applyCurl(this.position, [player]);

                //draw limit
                // ctx.beginPath();
                // ctx.arc(this.position.x, this.position.y, range, 0, 2 * Math.PI);
                // ctx.fillStyle = "rgba(55,255,255, 0.1)";
                // ctx.fill();
            },
            pullPlayer() {
                if (this.seePlayer.yes && Vector.magnitudeSquared(Vector.sub(this.position, player.position)) < 1000000) {
                    const angle = Math.atan2(player.position.y - this.position.y, player.position.x - this.position.x);
                    player.force.x -= simulation.accelScale * 0.00113 * player.mass * Math.cos(angle) * (m.onGround ? 2 : 1);
                    player.force.y -= simulation.accelScale * 0.00084 * player.mass * Math.sin(angle);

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
            },
            repelBullets() {
                // if (this.seePlayer.yes) {
                // ctx.lineWidth = "8";
                // ctx.strokeStyle = this.fill;
                // ctx.beginPath();
                for (let i = 0, len = bullet.length; i < len; ++i) {
                    const dx = bullet[i].position.x - this.position.x;
                    const dy = bullet[i].position.y - this.position.y;
                    const dist = Math.max(300, Math.sqrt(dx * dx + dy * dy))
                    if (dist < 700) {
                        ctx.moveTo(this.position.x, this.position.y);
                        ctx.lineTo(bullet[i].position.x, bullet[i].position.y);
                        const angle = Math.atan2(dy, dx);
                        const mag = (500 * bullet[i].mass * simulation.g) / dist;
                        bullet[i].force.x += mag * Math.cos(angle);
                        bullet[i].force.y += mag * Math.sin(angle);
                    }
                }
                // ctx.stroke();
                // }
            },
            attraction() { //accelerate towards the player, or scavenge power ups while asleep
                if (this.seePlayer.recall) {
                    this.pushToward(Vector.sub(this.seePlayer.position, this.position), 1);
                } else {
                    this.idleScavenge();
                }
            },
            pathAttraction() { //attraction for seePlayerByPath, goes around walls
                if (!((simulation.cycle + this.idlePhase) % 15)) this.passBlocks()
                if (!this.route) {
                    this.attraction()
                    return
                }
                this.pushToward(pathFinding.follow(this, this.route, this.routeEnd()), 1)
            },
            blockedCount: 0, //about how many checks it's been touching a block, see passBlocks()
            passBlocks() { //routes ignore blocks, so when one is in the way for 45 cycles, go through until it's out the other side
                if (this.collisionFilter.mask & cat.body) {
                    let isBlocked = false
                    if (!this.isStunned && !this.isSlowed && this.route && this.distanceToPlayer() > 200) {
                        const pad = 6
                        const minX = this.bounds.min.x - pad, minY = this.bounds.min.y - pad
                        const maxX = this.bounds.max.x + pad, maxY = this.bounds.max.y + pad
                        for (let i = 0, len = body.length; i < len; i++) {
                            const who = body[i]
                            if (pathFinding.isWall(who)) continue //doors and moving walls stay solid
                            const { min, max } = who.bounds
                            if (max.x < minX || min.x > maxX || max.y < minY || min.y > maxY) continue
                            if (this.speed < 1 || Matter.Query.collides(this, [who]).length) {
                                isBlocked = true
                                break
                            }
                        }
                    }
                    this.blockedCount = isBlocked ? this.blockedCount + 1 : Math.max(0, this.blockedCount - 0.5) //it can bounce on the block
                    if (this.blockedCount > 2) this.collisionFilter.mask &= ~cat.body
                } else {
                    for (let i = 0, len = body.length; i < len; i++) {
                        if (!pathFinding.isWall(body[i]) && Matter.Query.collides(this, [body[i]]).length) return
                    }
                    this.collisionFilter.mask |= cat.body
                    this.blockedCount = 0
                }
            },
            repulsionRange: 500000, //squared
            repulsion() {
                //accelerate towards the player
                if (this.seePlayer.recall && this.distanceToPlayer2() < this.repulsionRange) {
                    // && dx * dx + dy * dy < 2000000) {
                    const forceMag = this.accelMag * this.mass;
                    const angle = Math.atan2(this.seePlayer.position.y - this.position.y, this.seePlayer.position.x - this.position.x);
                    this.force.x -= 2 * forceMag * Math.cos(angle);
                    this.force.y -= 2 * forceMag * Math.sin(angle); // - 0.0007 * this.mass; //antigravity
                }
            },
            hoverOverPlayer() {
                if (this.seePlayer.recall) {
                    // vertical positioning
                    const rangeY = 250;
                    if (this.position.y > this.seePlayer.position.y - this.hoverElevation + rangeY) {
                        this.force.y -= this.accelMag * this.mass;
                    } else if (this.position.y < this.seePlayer.position.y - this.hoverElevation - rangeY) {
                        this.force.y += this.accelMag * this.mass;
                    }
                    // horizontal positioning
                    const rangeX = 150;
                    if (this.position.x > this.seePlayer.position.x + this.hoverXOff + rangeX) {
                        this.force.x -= this.accelMag * this.mass;
                    } else if (this.position.x < this.seePlayer.position.x + this.hoverXOff - rangeX) {
                        this.force.x += this.accelMag * this.mass;
                    }
                }
            },
            grow() {
                if (this.seePlayer.recall) {
                    if (this.radius < 80) {
                        const scale = 1.01;
                        Matter.Body.scale(this, scale, scale);
                        this.radius *= scale;
                        // this.torque = -0.00002 * this.inertia;
                        this.fill = `hsl(144, ${this.radius}%, 50%)`;
                        if (this.isShielded) { //remove shield if shielded when growing
                            this.isShielded = false;
                            this.removeConsBB();
                        }
                    }
                } else {
                    if (this.radius > 15) {
                        const scale = 0.99;
                        Matter.Body.scale(this, scale, scale);
                        this.radius *= scale;
                        this.fill = `hsl(144, ${this.radius}%, 50%)`;
                    }
                }
            },
            search() {
                //be sure to declare searchTarget in mob spawn
                //accelerate towards the searchTarget
                if (!this.seePlayer.recall) {
                    const newTarget = function (that) {
                        if (Math.random() < 0.0007) {
                            that.searchTarget = player.position; //chance to target player
                        } else {
                            //target random body
                            that.searchTarget = map[Math.floor(Math.random() * (map.length - 1))].position;
                        }
                    };

                    const sub = Vector.sub(this.searchTarget, this.position);
                    if (Vector.magnitude(sub) > this.radius * 2) {
                        // ctx.beginPath();
                        // ctx.strokeStyle = "#aaa";
                        // ctx.moveTo(this.position.x, this.position.y);
                        // ctx.lineTo(this.searchTarget.x,this.searchTarget.y);
                        // ctx.stroke();
                        //accelerate at 0.1 of normal acceleration
                        this.force = Vector.mult(Vector.normalise(sub), this.accelMag * this.mass * 0.2);
                    } else {
                        //after reaching random target switch to new target
                        newTarget(this);
                    }
                    //switch to a new target after a while
                    if (!(simulation.cycle % (this.seePlayerFreq * 15))) {
                        newTarget(this);
                    }
                }
            },
            blink() {
                //teleport towards player as a way to move
                if (this.seePlayer.recall && !(simulation.cycle % this.blinkRate)) {
                    ctx.beginPath();
                    ctx.moveTo(this.position.x, this.position.y);
                    const dist = Vector.sub(this.seePlayer.position, this.position);
                    const distMag = Vector.magnitude(dist);
                    const unitVector = Vector.normalise(dist);
                    const rando = (Math.random() - 0.5) * 50;
                    if (distMag < this.blinkLength) {
                        Matter.Body.translate(this, Vector.mult(unitVector, distMag + rando));
                    } else {
                        Matter.Body.translate(this, Vector.mult(unitVector, this.blinkLength + rando));
                    }
                    ctx.lineTo(this.position.x, this.position.y);
                    ctx.lineWidth = radius * 2;
                    ctx.strokeStyle = this.stroke; //"rgba(0,0,0,0.5)"; //'#000'
                    ctx.stroke();
                }
            },
            drift() {
                //teleport towards player as a way to move
                if (this.seePlayer.recall && !(simulation.cycle % this.blinkRate)) {
                    // && !m.lookingAtMob(this,0.5)){
                    ctx.beginPath();
                    ctx.moveTo(this.position.x, this.position.y);
                    const dist = Vector.sub(this.seePlayer.position, this.position);
                    const distMag = Vector.magnitude(dist);
                    const vector = Vector.mult(Vector.normalise(dist), this.blinkLength);
                    if (distMag < this.blinkLength) {
                        Matter.Body.setPosition(this, this.seePlayer.position);
                        Matter.Body.translate(this, {
                            x: (Math.random() - 0.5) * 50,
                            y: (Math.random() - 0.5) * 50
                        });
                    } else {
                        vector.x += (Math.random() - 0.5) * 200;
                        vector.y += (Math.random() - 0.5) * 200;
                        Matter.Body.translate(this, vector);
                    }
                    ctx.lineTo(this.position.x, this.position.y);
                    ctx.lineWidth = radius * 2;
                    ctx.strokeStyle = this.stroke;
                    ctx.stroke();
                }
            },
            cyclesUntilVolley(isReady, windup) { //cycles until the next volley, Infinity while cooling down or while isReady() is false
                const cycle = simulation.cycle;
                if (this.nextVolleyCycle - cycle > windup) return Infinity; //cooling down, readiness doesn't matter yet
                if (!isReady()) { //a full warning always fits after waking up or getting a clear shot
                    this.nextVolleyCycle = cycle + 1 + windup;
                    return Infinity;
                }
                if (this.nextVolleyCycle === undefined) this.nextVolleyCycle = cycle + windup;
                const remaining = Math.max(0, this.nextVolleyCycle - cycle);
                if (!remaining) this.nextVolleyCycle = cycle + this.fireFreq;
                return remaining;
            },
            volley(windup, fire, drawCharge, isReady = () => this.seePlayer.recall) { //fire() every fireFreq cycles, after drawCharge(charge) grows from 0 to 1 over the windup, used by launchers and bombers
                const remaining = this.cyclesUntilVolley(isReady, windup);
                if (!remaining) fire();
                else if (remaining <= windup) drawCharge(1 - remaining / windup);
            },
            drawVolleyCharge(charge, maxRadius, vertices = this.vertices, baseAlpha = 0.35, addAlpha = 0.65, minRadius = 1) {
                ctx.fillStyle = `rgba(255,0,255,${baseAlpha + addAlpha * charge})`;
                const r = minRadius + (maxRadius - minRadius) * charge;
                for (let i = 0, len = vertices.length; i < len; i++) {
                    ctx.beginPath();
                    ctx.arc(vertices[i].x, vertices[i].y, r, 0, 2 * Math.PI);
                    ctx.fill();
                }
            },
            drawStrikeCharge(windup, strokeStyle = this.stroke, isRefill = false) { //true while a strike winds up, a strike that came due unwarned (after a stun, a cloak, or up close) restarts the windup
                const cycle = simulation.cycle;
                if (this.cd < cycle && this.strikeChargeCycle !== cycle - 1) this.cd = cycle + windup - 1;
                const timeLeft = this.cd - cycle;
                if (timeLeft >= 0 && timeLeft < windup) {
                    this.strikeChargeCycle = cycle;
                    const charge = 1 - timeLeft / windup;
                    ctx.beginPath();
                    const vertices = this.vertices;
                    ctx.moveTo(vertices[0].x, vertices[0].y);
                    for (let j = 1, len = vertices.length; j < len; ++j) ctx.lineTo(vertices[j].x, vertices[j].y);
                    ctx.closePath();
                    ctx.strokeStyle = typeof strokeStyle === "function" ? strokeStyle(charge) : strokeStyle;
                    ctx.lineWidth = 2 + 12 * charge;
                    ctx.stroke();
                    if (isRefill) {
                        ctx.fillStyle = this.fill;
                        ctx.fill();
                    }
                    return true;
                }
                return false;
            },
            bomb() { //drop a bomb while above the player with a clear shot, a red dot grows where it will drop first
                const size = 9 + Math.ceil(this.radius / 15);
                const y = this.position.y + this.radius * 0.7;
                this.volley(Math.min(25, Math.floor(this.fireFreq * 0.5)), () => {
                    spawn.bomb(this.position.x, y, size, 5);
                    Matter.Body.setAngularVelocity(mob[mob.length - 1], (Math.random() - 0.5) * 0.5);
                    Matter.Body.setVelocity(mob[mob.length - 1], { x: this.velocity.x, y: this.velocity.y });
                    Matter.Body.setAngularVelocity(this, (Math.random() - 0.5) * 0.25);
                }, charge => {
                    ctx.beginPath();
                    ctx.arc(this.position.x, y, size * charge, 0, 2 * Math.PI);
                    ctx.fillStyle = `rgba(255,0,0,${0.3 + 0.7 * charge})`;
                    ctx.fill();
                }, () => {
                    const target = this.playerTarget();
                    return this.seePlayer.recall && Math.abs(this.position.x - this.seePlayer.position.x) < 400 &&
                        !Matter.Query.rayAny(map, this.position, target) && !Matter.Query.rayAny(body, this.position, target);
                });
            },
            aimNose(shoot, threshold = 0.1, arc = 0) { //turn the nose vertex toward the player while it grows, then shoot() when aimed, used by shooters and grenade throwers
                const setNoseShape = () => {
                    const mag = this.radius + this.radius * this.noseLength;
                    this.vertices[1].x = this.position.x + Math.cos(this.angle) * mag;
                    this.vertices[1].y = this.position.y + Math.sin(this.angle) * mag;
                };
                if (this.seePlayer.recall) {
                    if (!(simulation.cycle % this.seePlayerFreq)) { //set direction to turn to fire
                        this.fireDir = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));
                        if (arc) this.fireDir.y -= Math.abs(this.seePlayer.position.x - this.position.x) / arc; //gives the bullet an arc
                    }
                    //rotate towards fireAngle
                    const angle = this.angle + Math.PI / 2;
                    const dot = Vector.dot({ x: Math.cos(angle), y: Math.sin(angle) }, this.fireDir)
                    const turn = 0.000004 * spawn.fasterBoss(1.1) //faster mobs, turns 1.05x harder, 0.95x without
                    if (dot > threshold) {
                        this.torque += turn * this.inertia;
                    } else if (dot < -threshold) {
                        this.torque -= turn * this.inertia;
                    } else if (this.noseLength > 1.5 && dot > -0.2 && dot < 0.2) {
                        shoot()
                        this.noseLength = 0;
                    }
                    if (this.noseLength < 1.5) this.noseLength += this.fireFreq;
                    setNoseShape();
                } else if (this.noseLength > 0.1) {
                    this.noseLength -= this.fireFreq / 2;
                    setNoseShape();
                }
            },
            recoil(mag = 0.005) { //push back after shooting along fireDir
                this.force.x -= mag * this.fireDir.x * this.mass;
                this.force.y -= mag * this.fireDir.y * this.mass;
            },
            fire() { //shoot a bullet at the player
                this.aimNose(() => {
                    spawn.bullet(this.vertices[1].x, this.vertices[1].y, this.tier, 9 + Math.ceil(this.radius / 15));
                    const v = 15 * spawn.fasterBoss(1.1);
                    Matter.Body.setVelocity(mob[mob.length - 1], {
                        x: this.velocity.x + this.fireDir.x * v + 3 * Math.random(),
                        y: this.velocity.y + this.fireDir.y * v + 3 * Math.random()
                    });
                    this.recoil()
                }, 0.1, 2500)
            },
            isOnGround() {
                return Matter.Query.collides(this, map).length || Matter.Query.collides(this, body).length
            },
            checkHopTargets(reach) {
                this.idleScavenge(false);
                const playBlk = this.idlePlay(false, false);
                this.idleInvestigate(false);
                if (playBlk) {
                    const dx = playBlk.position.x - this.position.x;
                    const dy = playBlk.position.y - this.position.y;
                    const nudgeR = this.radius + reach;
                    if (dx * dx + dy * dy < nudgeR * nudgeR) this.pokeBlock(playBlk, 5.5, 6.8);
                }
            },
            idleHopAngle() {
                let target;
                if (this.idleScavengeUntil > simulation.cycle) target = this.idleScavengeTarget?.position;
                else if (this.idlePlayUntil > simulation.cycle) target = this.idlePlayBlock?.position;
                if (target) return target.x > this.position.x ? -Math.PI * 0.28 : -Math.PI * 0.72;
                if (this.isIdleLooking()) return this.idleLookTarget.x > this.position.x ? -Math.PI * 0.32 : -Math.PI * 0.68;
                return -Math.PI / 2 + (Math.random() - 0.5) * Math.PI;
            },
            hop(onHop, onRandomHop) { //hop at the player, or hop around randomly if the player hasn't been seen, used by hoppers
                if (this.seePlayer.recall) {
                    if (this.cd < simulation.cycle && this.isOnGround()) {
                        this.cd = simulation.cycle + this.delay;
                        const forceMag = (this.accelMag + this.accelMag * Math.random()) * this.mass;
                        const angle = Math.atan2(this.seePlayer.position.y - this.position.y, this.seePlayer.position.x - this.position.x);
                        this.force.x += forceMag * Math.cos(angle);
                        this.force.y += (forceMag * Math.sin(angle) - (Math.random() * 0.06 + 0.1) * this.mass) * Math.sqrt(spawn.fasterMobs(1.3)); //antigravity, 1.3x higher hops with faster mobs, 0.85x without
                        if (onHop) onHop()
                    }
                } else {
                    this.checkHopTargets(65);
                    if (this.randomHopCD < simulation.cycle && this.isOnGround()) {
                        this.randomHopCD = simulation.cycle + this.randomHopFrequency;
                        this.randomHopFrequency = Math.max(100, this.randomHopFrequency + (0.5 - Math.random()) * 200); //slowly change randomHopFrequency after each hop
                        const forceMag = (this.accelMag + this.accelMag * Math.random()) * this.mass * (0.1 + Math.random() * 0.3);
                        const angle = this.idleHopAngle();
                        this.force.x += forceMag * Math.cos(angle);
                        this.force.y += forceMag * Math.sin(angle) - 0.07 * this.mass; //antigravity
                        if (onRandomHop) onRandomHop()
                    }
                }
            },
            eventHorizonPull(eventHorizon, alphas) { //black hole mobs drain energy and pull the player in, alphas are the three darkness rings
                ctx.beginPath();
                ctx.arc(this.position.x, this.position.y, eventHorizon * 0.25, 0, 2 * Math.PI);
                ctx.fillStyle = `rgba(0,0,0,${alphas[0]})`;
                ctx.fill();
                ctx.beginPath();
                ctx.arc(this.position.x, this.position.y, eventHorizon * 0.55, 0, 2 * Math.PI);
                ctx.fillStyle = `rgba(0,0,0,${alphas[1]})`;
                ctx.fill();
                ctx.beginPath();
                ctx.arc(this.position.x, this.position.y, eventHorizon, 0, 2 * Math.PI);
                ctx.fillStyle = `rgba(0,0,0,${alphas[2]})`;
                ctx.fill();
                if (Vector.magnitude(Vector.sub(this.position, player.position)) < eventHorizon) { //when player is inside event horizon
                    if (m.immuneCycle < m.cycle) {
                        if (m.energy > 0) m.energy -= 0.005
                        if (m.energy < 0.1 && !(simulation.stepCount % 5)) m.takeDamage(0.0005 * this.damageScale());
                    }
                    const angle = Math.atan2(player.position.y - this.position.y, player.position.x - this.position.x);
                    player.force.x -= 0.00125 * player.mass * Math.cos(angle) * (m.onGround ? 1.8 : 1);
                    player.force.y -= 0.0001 * player.mass * Math.sin(angle);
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
            },
            seePlayerForStrike() { //look for the player every seePlayerFreq cycles, and set the first strike a bit after seeing them
                if (!(simulation.cycle % this.seePlayerFreq)) {
                    if (this.distanceToPlayer2() < this.seeAtDistance2 && !Matter.Query.rayAny(map, this.position, this.playerPosRandomY()) && !m.isCloak) {
                        this.foundPlayer();
                        if (this.cd === Infinity) this.cd = simulation.cycle + this.delay * 0.7;
                    } else if (this.seePlayer.recall) {
                        this.lostPlayer();
                        this.cd = Infinity
                    }
                }
            },
            dodgeAround(radius, target = this.playerTarget()) { //try both directions around the target, then half as far
                const sub = Vector.sub(this.position, target)
                const distance = Vector.magnitude(sub)
                if (distance < 1) return
                ctx.beginPath();
                ctx.moveTo(this.position.x, this.position.y);
                const first = 300 / distance * (Math.random() < 0.5 ? 1 : -1)
                let rotate
                for (const r of [first, -first, -0.5 * first, 0.5 * first]) {
                    rotate = r
                    const where = Vector.add(target, Vector.rotate(sub, rotate))
                    if (!Matter.Query.rayAny(map, this.position, where)) {
                        Matter.Body.setPosition(this, where)
                        ctx.lineTo(this.position.x, this.position.y);
                        ctx.lineWidth = radius * 2.1;
                        ctx.strokeStyle = this.fill;
                        ctx.stroke();
                        break
                    }
                }
                Matter.Body.setVelocity(this, Vector.mult(Vector.rotate(this.velocity, rotate), 0.7)) //redirect towards player
            },
            flyTowardPlayer(turn) { //winged mobs fly forward and turn toward the player
                this.force.x += Math.cos(this.angle) * this.accelMag * this.mass
                this.force.y += Math.sin(this.angle) * this.accelMag * this.mass
                if (!(simulation.cycle % this.seePlayerFreq)) {
                    this.fireDir = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));
                    const mod = (a, n) => a - Math.floor(a / n) * n
                    const sub = Vector.sub(this.playerTarget(), this.position) //give this a nudge if it's facing 180 degrees away
                    const diff = mod(Math.atan2(sub.y, sub.x) - this.angle + Math.PI, 2 * Math.PI) - Math.PI
                    if (Math.abs(diff) > 2.8) this.torque += 0.0002 * this.inertia * Math.random();
                }
                const angle = this.angle + Math.PI / 2;
                const c = Math.cos(angle) * this.fireDir.x + Math.sin(angle) * this.fireDir.y;
                const threshold = 0.4;
                if (c > threshold) {
                    this.torque += turn * this.inertia;
                } else if (c < -threshold) {
                    this.torque -= turn * this.inertia;
                }
            },
            sneakCloak() { //turn invisible and stop touching the player, used by sneakers
                if (this.isNotCloaked) {
                    this.alpha = 0;
                    this.isNotCloaked = false;
                    this.isBadTarget = true;
                    this.collisionFilter.mask = cat.map | cat.body | cat.bullet | cat.mob //can't touch player
                }
            },
            sneakVanish() { //onDamage: below 10% durability, heal, teleport to an older player spot, and cloak
                if (!this.isVanished && this.health < 0.1 && !this.isStunned && !this.isSlowed) {
                    this.health = 1;
                    this.isVanished = true
                    this.sneakCloak();
                    Matter.Body.setPosition(this, m.history[Math.floor((m.history.length - 1) * (0.3 + 0.4 * Math.random()))].position)
                    Matter.Body.setVelocity(this, { x: 0, y: 0 });
                    this.damageReduction = 0 //immune to harm for the rest of this game cycle
                }
            },
            sneakRecover() { //the cycle after vanishing, stop being immune and clear stuns and damage over time
                if (this.damageReduction === 0) {
                    this.damageReduction = 1
                    let i = this.status.length
                    while (i--) {
                        if (this.status[i].type === "stun" || this.status[i].type === "dot") this.status.splice(i, 1);
                    }
                    this.isStunned = false;
                }
            },
            sneakDraw(onVisible) { //fade in near the player and out when lost, onVisible runs while mostly visible
                if (this.seePlayer.recall) {
                    if (this.alpha < 1) this.alpha += 0.003 + 0.003 / simulation.CDScale;
                } else if (this.alpha > 0) {
                    this.alpha -= 0.03;
                }
                if (this.alpha > 0) {
                    if (this.alpha > 0.7) {
                        if (!this.isNotCloaked) {
                            this.isNotCloaked = true;
                            this.isBadTarget = false;
                            this.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet | cat.mob; //can touch player
                        }
                        onVisible()
                    }
                    ctx.beginPath();
                    const vertices = this.vertices;
                    ctx.moveTo(vertices[0].x, vertices[0].y);
                    for (let j = 1, len = vertices.length; j < len; ++j) ctx.lineTo(vertices[j].x, vertices[j].y);
                    ctx.lineTo(vertices[0].x, vertices[0].y);
                    ctx.fillStyle = `rgba(0,0,0,${this.alpha * this.alpha})`;
                    ctx.fill();
                } else {
                    this.sneakCloak()
                }
            },
            laserSword(where, angle) { //slasher sword, hurts the player even while cloaked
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
                ctx.strokeStyle = "rgba(100,100,255,0.1)";
                ctx.lineWidth = 15;
                ctx.stroke();
                ctx.strokeStyle = "rgba(100,100,255,0.5)";
                ctx.lineWidth = 4;
                ctx.setLineDash([70 + 300 * Math.random(), 55 * Math.random()]);
                ctx.stroke();
                ctx.setLineDash([]);
            },
            spearColor: ["rgba(255, 0, 76, 0.1)", "rgb(255, 0, 77)"], //[glow, core] for laserSpear
            laserSpear(where, angle) { //slicer sword, retracts after it touches the player
                const look = { x: where.x + this.swordRadius * Math.cos(angle), y: where.y + this.swordRadius * Math.sin(angle) };
                let best = vertexCollision(where, look, [map, body, [playerBody, playerHead]]);
                if (best.who && (best.who === playerBody || best.who === playerHead)) {
                    this.swordRadiusGrowRate = 1 / this.swordRadiusGrowRateInitial
                    if (m.immuneCycle < m.cycle) {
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
                }
                if (best.dist2 === Infinity) best = look;
                ctx.beginPath(); //draw beam
                ctx.moveTo(where.x, where.y);
                ctx.lineTo(best.x, best.y);
                ctx.strokeStyle = this.spearColor[0];
                ctx.lineWidth = 15;
                ctx.stroke();
                ctx.strokeStyle = this.spearColor[1];
                ctx.lineWidth = 4;
                ctx.setLineDash([70 + 300 * Math.random(), 55 * Math.random()]);
                ctx.stroke();
                ctx.setLineDash([]);
            },
            swordWaiting() { //start a slicer swing from the vertex farthest from the player
                this.cd = simulation.cycle + 74;
                const target = this.playerTarget()
                let dist = 0
                for (let i = 0, len = this.vertices.length; i < len; i++) {
                    const D = Vector.magnitudeSquared(Vector.sub(this.vertices[i], target))
                    if (D > dist) {
                        dist = D
                        this.swordVertex = i
                    }
                }
                const sides = this.vertices.length
                this.laserAngle = this.swordVertex / sides * 2 * Math.PI + Math.PI / sides
                this.sword = this.swordGrow
                this.isSlashing = true
                this.cycle = 0
                this.swordRadius = this.swordRadiusInitial
                Matter.Body.setAngularVelocity(this, 0)
                //gently rotate towards the player with a torque, use cross product to decided clockwise or counterclockwise
                const cross = Matter.Vector.cross(Vector.sub(this.position, this.vertices[this.swordVertex]), Vector.sub(this.position, target))
                this.torque = 0.0003 * this.inertia * (cross > 0 ? 1 : -1)
            },
            swordGrow() { //slicer sword grows until swordRadiusMax, then shrinks back
                this.laserSpear(this.vertices[this.swordVertex], this.angle + this.laserAngle);
                Matter.Body.setVelocity(this, Vector.mult(this.velocity, 0.98))
                this.cycle++
                this.swordRadius *= this.swordRadiusGrowRate
                if (this.swordRadius > this.swordRadiusMax) this.swordRadiusGrowRate = 1 / this.swordRadiusGrowRateInitial
                if (this.swordRadius < this.swordRadiusInitial || this.isStunned) {
                    this.swordRadiusGrowRate = this.swordRadiusGrowRateInitial
                    this.sword = () => { }
                    this.isSlashing = false
                    this.swordRadius = 0
                }
            },
            thrustTowardPlayer(turn = 0.00002, threshold = 0.4) { //push forward along the nose, and turn the nose toward the player
                this.force.x += Math.cos(this.angle) * this.accelMag * this.mass
                this.force.y += Math.sin(this.angle) * this.accelMag * this.mass
                if (!(simulation.cycle % this.seePlayerFreq)) {
                    this.fireDir = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));
                    //the dot product below can't tell facing directly away from facing directly towards, so nudge if pointed directly away
                    const sub = Vector.sub(this.playerTarget(), this.position)
                    const a = Math.atan2(sub.y, sub.x) - this.angle + Math.PI
                    const diff = a - Math.floor(a / (2 * Math.PI)) * 2 * Math.PI - Math.PI
                    if (Math.abs(diff) > 2.8) this.torque += 0.0002 * this.inertia * Math.random();
                }
                const angle = this.angle + Math.PI / 2;
                const c = Math.cos(angle) * this.fireDir.x + Math.sin(angle) * this.fireDir.y;
                if (c > threshold) {
                    this.torque += turn * this.inertia;
                } else if (c < -threshold) {
                    this.torque -= turn * this.inertia;
                }
            },
            stingerBeam(color, range, dmg, vertex = 3, lineWidth = 2, dmgColor = color) { //short laser out of the nose, returns where it ends
                const look = { x: this.position.x + range * Math.cos(this.angle), y: this.position.y + range * Math.sin(this.angle) };
                let best = vertexCollision(this.position, look, m.isCloak ? [map, body] : [map, body, [playerBody, playerHead]]);
                if ((best.who === playerBody || best.who === playerHead) && m.immuneCycle < m.cycle) {
                    m.takeDamage(dmg);
                    ctx.fillStyle = dmgColor;
                    ctx.beginPath();
                    ctx.arc(best.x, best.y, 5 + dmg * 1500, 0, 2 * Math.PI);
                    ctx.fill();
                }
                if (best.dist2 === Infinity) best = look;
                ctx.beginPath();
                ctx.moveTo(this.vertices[vertex].x, this.vertices[vertex].y);
                ctx.lineTo(best.x, best.y);
                ctx.strokeStyle = color;
                ctx.lineWidth = lineWidth;
                ctx.setLineDash([50 + 120 * Math.random(), 50 * Math.random()]);
                ctx.stroke();
                ctx.setLineDash([]);
                return best
            },
            drawPhaseOutline(lineWidth = 13) { //white outline for bosses during invulnerable phases
                ctx.beginPath();
                const vertices = this.vertices;
                ctx.moveTo(vertices[0].x, vertices[0].y);
                for (let j = 1; j < vertices.length; j++) ctx.lineTo(vertices[j].x, vertices[j].y);
                ctx.lineTo(vertices[0].x, vertices[0].y);
                ctx.lineWidth = lineWidth + 5 * Math.random();
                ctx.strokeStyle = `rgba(255,255,255,${0.5 + 0.2 * Math.random()})`;
                ctx.stroke();
            },
            pushAway(magX = 0.13, magY = 0.05, range = 2000) { //shove nearby blocks, bullets, power ups, and the player away sideways and up
                const range2 = range * range
                const isNear = (who) => !who.isStatic && Vector.magnitudeSquared(Vector.sub(who.position, this.position)) < range2
                const push = (who) => {
                    if (isNear(who)) {
                        who.force.x += magX * who.mass * (who.position.x > this.position.x ? 1 : -1)
                        who.force.y -= magY * who.mass
                    }
                }
                for (let i = 0, len = body.length; i < len; ++i) push(body[i])
                const step2 = simulation.delta * simulation.delta //turns a one cycle force into the same change in velocity
                for (let i = 0, len = bullet.length; i < len; ++i) { //homing bullets, like ice IX, replace their force after mobs run, so change their velocity
                    const who = bullet[i]
                    if (isNear(who)) Matter.Body.setVelocity(who, {
                        x: who.velocity.x + magX * step2 * (who.position.x > this.position.x ? 1 : -1),
                        y: who.velocity.y - magY * step2
                    })
                }
                for (const who of b.bubbles()) push(who)
                for (let i = 0, len = powerUp.length; i < len; ++i) push(powerUp[i])
                push(player)
            },
            spawnBabies(len, type, minRadius = 7) { //launch small mobs at the player over a few cycles, like beetle bosses
                const delay = Math.max(3, Math.floor(15 - len / 2))
                const who = this
                let count = 0
                simulation.ephemera.push({
                    cycle: 0,
                    onLevel: level.onLevel,
                    do() {
                        if (count >= len || level.onLevel !== this.onLevel || !m.alive) {
                            simulation.removeEphemera(this)
                            return
                        }
                        if (++this.cycle % delay) return
                        const unit = Vector.normalise(Vector.sub(player.position, who.position))
                        const velocity = Vector.mult(unit, 10 + 10 * Math.random())
                        const where = Vector.add(who.position, Vector.mult(unit, who.radius * 1.2))
                        spawn.allowShields = false
                        spawn[type](where.x, where.y, Math.floor(minRadius + 8 * Math.random()))
                        spawn.allowShields = true
                        const baby = mob[mob.length - 1]
                        Matter.Body.setDensity(baby, 0.01); //extra dense //normal is 0.001 //makes effective life much larger
                        Matter.Body.setVelocity(baby, velocity);
                        Matter.Body.setAngle(baby, Math.atan2(velocity.y, velocity.x))
                        baby.locatePlayer() //launched babies attack right away, alerts are delayed
                        who.alertNearByMobs();
                        count++
                    },
                })
            },
            turnToFacePlayer() {
                let c
                //turn to face player
                const dx = player.position.x - this.position.x;
                const dy = -player.position.y + this.position.y;
                const dist = this.distanceToPlayer();
                const angle = this.angle + Math.PI / 2;
                c = Math.cos(angle) * dx - Math.sin(angle) * dy;
                if (c > 0.04 * dist) {
                    this.torque += 0.002 * this.mass;
                } else if (c < 0.04) {
                    this.torque -= 0.002 * this.mass;
                }
            },
            facePlayer() {
                const unitVector = Vector.normalise(Vector.sub(this.seePlayer.position, this.position));
                const angle = Math.atan2(unitVector.y, unitVector.x);
                Matter.Body.setAngle(this, angle - Math.PI);
            },
            explode(mass = this.mass) {
                if (m.immuneCycle < m.cycle) {
                    simulation.nextStep(() => {
                        simulation.nextStep(() => {
                            m.takeDamage(Math.min(Math.max(0.03 * Math.sqrt(mass), 0.01), 0.4) * this.damageScale())
                        })
                    })
                    this.isDropPowerUp = false;
                    this.death(); //death with no power up or body
                }
            },
            timeLimit() {
                this.timeLeft--;
                if (this.timeLeft < 0) {
                    this.isDropPowerUp = false;
                    this.death(); //death with no power up
                }
            },
            damageScale() {
                return ((spawn.mobDmgDoneByTier[this.tier] && level.levelsCleared < 14) ? spawn.mobDmgDoneByTier[this.tier] : spawn.dmgToPlayerByLevelsCleared())
            },
            damageFlash(count, fill, stroke, lineWidth = 3, isStrokeFirst = false) { //draws over the mob for a few cycles when a tech boosts the damage it takes
                if (this.drawBody) return //its hitbox isn't what it looks like
                const vertices = this.vertices
                simulation.ephemera.push({
                    count: count, //cycles before it self removes
                    do() {
                        this.count--
                        if (this.count < 0) simulation.removeEphemera(this)
                        ctx.beginPath();
                        ctx.moveTo(vertices[0].x, vertices[0].y);
                        for (let j = 1, len = vertices.length; j < len; ++j) ctx.lineTo(vertices[j].x, vertices[j].y);
                        ctx.lineTo(vertices[0].x, vertices[0].y);
                        ctx.lineWidth = lineWidth
                        ctx.strokeStyle = stroke
                        ctx.fillStyle = fill
                        if (isStrokeFirst) {
                            ctx.stroke();
                            ctx.lineJoin = "round"
                            ctx.miterLimit = 5
                            ctx.fill();
                        } else {
                            ctx.fill()
                            ctx.stroke();
                        }
                    },
                })
            },
            dmgLog: 0, //used to record damage done to mob for producing damage numbers
            damage(dmg, isBypassShield = false, where = this.position, isDmgText = false) { //damage taken by this mob 
                if ((!this.isShielded || isBypassShield) && this.alive) {
                    //Temporary immunity also blocks damage callbacks and first-hit side effects.
                    if (dmg !== Infinity && simulation.cycle < this.statusImmuneUntilCycle) return;
                    if (dmg !== Infinity) {
                        if (
                            tech.aperiodicTiling > 0 && !this.hasBlockedFirstHit &&
                            (this.isDropPowerUp || this.isBoss) && !this.shield && !this.isMobBullet &&
                            !this.isInvulnerable && this.damageReduction > 0 && dmg > 0 && Number.isFinite(dmg)
                        ) {
                            this.hasBlockedFirstHit = true;
                            mobs.statusInvincible(this, tech.aperiodicTiling);
                            return;
                        }
                        dmg *= tech.damageAdjustments()
                        if (tech.isUnseenDamage && m.fieldMode === 7 && (!this.seePlayer.recall || simulation.cycle < this.ambushCycle + 10)) { //flanking, no recall is the same test as the health bar
                            if (!this.seePlayer.recall) this.ambushCycle = simulation.cycle //hits for 10 cycles after the hit that wakes it also count, only stamped while asleep so it can't be extended
                            dmg *= 3
                            this.damageFlash(7, "rgba(255,0,100,0.15)", "#f08")
                        }
                        if (this.isDropPowerUp) {
                            if (this.health === 1) {
                                if (tech.isMobFullHealthCloak) {
                                    dmg *= 2.11
                                    this.damageFlash(7, "rgba(255,0,100,0.15)", "#f08")
                                }
                                if (tech.isChatter && !this.isInvulnerable) {
                                    let isTalking = false
                                    for (let i = 0; i < simulation.ephemera.length; i++) {
                                        if (simulation.ephemera[i].name === "in game text") {
                                            isTalking = true
                                        }
                                    }
                                    if (!isTalking) {
                                        const color = `#${Math.floor(Math.random() * 76 + 180).toString(16)}${Math.floor(Math.random() * 121).toString(16).padStart(2, '0')}${Math.floor(Math.random() * 121).toString(16).padStart(2, '0')}`
                                        const quote = mobChatterQuotes[Math.floor(Math.random() * mobChatterQuotes.length)]
                                        level.inGameText(this.position.x, this.position.y - 50, quote, 240, color)
                                    }
                                }
                            } else if (tech.isMobLowHealth && this.health < 0.25) {
                                dmg *= 3
                                this.damageFlash(2, "rgba(255,50,100,0.2)", "#f38")
                            }
                        }
                        if (tech.isNegAura && m.fieldMode === 3 && this.health < 0.6 && Vector.magnitude(Vector.sub(m.pos, this.position)) < m.fieldUpgrades[3].range() + 2 * this.radius + 20) {
                            dmg *= 10
                            this.damageFlash(3, "#000", "#f07", 10, true)
                        }
                        if (tech.farAwayDmgCount && this.isOffScreen()) dmg *= 1 + 0.7 * tech.farAwayDmgCount
                        //energy and heal drain should be calculated after damage boosts and before mass reduction
                        if (tech.energySiphon && this.isDropPowerUp) {
                            //dmg !== Infinity &&
                            const regen = Math.min(this.health, dmg) * tech.energySiphon * level.isReducedRegen
                            if (!isNaN(regen) && regen !== Infinity) {
                                m.addEnergy(regen) //max regen is 0.04 with one stack of tech.energySiphon
                                let cycles = Math.min(40, Math.floor(200 * regen))
                                if (cycles > 0) {
                                    for (let i = 0; i < cycles; i++) simulation.energyGenGraphic()
                                } else if (Math.random() < 0.01) {
                                    simulation.energyGenGraphic(3 + Math.floor(Math.random() * 10))
                                }
                            }
                        }
                        if (localSettings.showDmgNumbers && this.damageReduction > 0) {
                            if (isDmgText) {
                                simulation.dmgNumbers(where, Math.ceil(dmg).toFixed(0))
                            } else {
                                this.dmgLog += dmg
                            }
                        }

                        //mobs specific damage changes
                        if (this.tier && level.levelsCleared < 14) {
                            dmg *= spawn.mobDmgTakenByTier[this.tier] //scale by tier
                        } else {
                            dmg *= spawn.mobDmgTakenByLevelsCleared() //scale by level.levelsCleared if no tier
                        }
                        dmg /= Math.sqrt(this.mass)
                        dmg *= this.damageReduction
                    }
                    this.health -= dmg
                    if (level.mobRegenCycles && dmg > 0 && dmg !== Infinity) { //mobs regenerate constraint, healed over time by its ephemera in level.js
                        this.regenPool += 0.8 * dmg
                        this.regenRate = this.regenPool / level.mobRegenCycles
                    }
                    //this.fill = this.color + this.health + ')';
                    this.onDamage(dmg); //custom damage effects
                    if ((this.health < 0.01 || isNaN(this.health)) && this.alive) this.death();
                }
            },
            onDamage() {
                // a placeholder for custom effects on mob damage
                //to use declare custom method in mob spawn
            },
            onDeath() {
                // a placeholder for custom effects on mob death
                // to use declare custom method in mob spawn
            },
            damageReduction: 1,
            regenPool: 0, //health left to recover from the mobs regenerate constraint
            regenRate: 0, //health recovered per cycle from regenPool
            leaveBody: true,
            isDropPowerUp: true,
            death() {
                if (tech.isCollidePowerUps && this.isDropPowerUp) powerUps.randomize(this.position) //needs to run before onDeath spawns power ups
                const previousDamageSource = m.damageSource
                m.damageSource = this
                try {
                    this.onDeath(this); //custom death effects
                } finally {
                    m.damageSource = previousDamageSource
                }
                this.removeConsBB();
                this.alive = false; //triggers mob removal in mob[i].replace(i)
                if (this.isDropPowerUp && !this.isMobBullet && !this.shield) this.alertNearByMobs(true);
                this.dropCarriedPowerUps();

                if (localSettings.showDmgNumbers && this.dmgLog) {
                    simulation.ephemera.push({
                        count: 0, //cycles before it self removes
                        dmg: Math.ceil(this.dmgLog).toFixed(0),
                        where: { x: this.position.x, y: this.position.y - this.radius * 1.4 - 13 },
                        drift: { x: (0.6 * Math.random()) * (Math.random() < 0.5 ? -1 : 1), y: 0.7 + 0.4 * Math.random() },
                        do() {
                            this.count++
                            if (this.count > 40) {
                                simulation.removeEphemera(this)
                            } else {
                                ctx.font = "50px Arial"; //monospace
                                ctx.fillStyle = `rgba(255, 0, 17,${(40 - this.count) / 20})`;
                                // ctx.textBaseline = "middle";
                                ctx.fillText(this.dmg, this.where.x + this.count * this.drift.x, this.where.y - 40 - this.count * this.drift.y);

                            }
                        },
                    })
                }
                this.dmgLog = 0

                if (this.isDropPowerUp) {
                    if (m.alive && level.isMobDeathFreeze && !this.isFreezeAuraOnDeath) {
                        simulation.nextStep(() => {
                            spawn.freezeGrenade(this.position.x, this.position.y, this.tier, 55, (simulation.difficultyOptions.isStrongerConstraints) ? 333 : 200) //freezeGrenade(x, y, tier = null, lifeSpan = 90, pulseRadius = 230 + 10 * tier, size = 3) {
                        });
                    }
                    if (level.isMobDeathHeal) {
                        for (let i = 0; i < mob.length; i++) {
                            if (Vector.magnitudeSquared(Vector.sub(this.position, mob[i].position)) < 500000 && mob[i].alive) { //700
                                if (mob[i].health < 1) {
                                    mob[i].health += (simulation.difficultyOptions.isStrongerConstraints) ? 0.6 : 0.3
                                    if (mob[i].health > 1) mob[i].health = 1
                                    simulation.drawList.push({
                                        x: mob[i].position.x,
                                        y: mob[i].position.y,
                                        radius: mob[i].radius + 20,
                                        color: "rgba(0,255,100,0.5)",
                                        time: 10
                                    });
                                }
                            }
                        }
                    }
                    if (this.isSoonZombie) { //spawn zombie on death
                        this.leaveBody = false;
                        let count = 5 //delay spawn cycles
                        let cycle = () => {
                            if (count > 0) {
                                if (m.alive) simulation.nextStep(cycle);
                                if (!simulation.paused && !simulation.isChoosing) {
                                    count--
                                }
                            } else {
                                spawn.zombie(this.position.x, this.position.y, this.radius, this.vertices.length, this.fill) // zombie(x, y, radius, sides, color)
                            }
                        }
                        simulation.nextStep(cycle);
                    }
                    if (tech.deathSpawnsFromBoss || tech.deathSpawns) {
                        const spawns = tech.deathSpawns + tech.deathSpawnsFromBoss
                        const len = Math.min(12, spawns * Math.ceil(Math.random() * simulation.difficulty * spawns))
                        for (let i = 0; i < len; i++) {
                            spawn.spawns(this.position.x + (Math.random() - 0.5) * radius * 2.5, this.position.y + (Math.random() - 0.5) * radius * 2.5, 2);
                            Matter.Body.setVelocity(mob[mob.length - 1], {
                                x: this.velocity.x + (Math.random() - 0.5) * 10,
                                y: this.velocity.y + (Math.random() - 0.5) * 10
                            });
                        }
                    }
                    if (level.isMobRespawn && !this.isBoss && (simulation.difficultyOptions.isStrongerConstraints ? 0.4 : 0.25) > Math.random()) {
                        simulation.drawList.push({
                            x: this.position.x,
                            y: this.position.y,
                            radius: 30,
                            color: `#fff`,
                            time: 20
                        });
                        simulation.drawList.push({
                            x: this.position.x,
                            y: this.position.y,
                            radius: 20,
                            color: `#fff`,
                            time: 40
                        });
                        simulation.drawList.push({
                            x: this.position.x,
                            y: this.position.y,
                            radius: 10,
                            color: `#fff`,
                            time: 60
                        });
                        const where = { x: this.position.x, y: this.position.y }
                        simulation.ephemera.push({ //respawn a second later, unless the level ended first
                            count: 60,
                            onLevel: level.onLevel,
                            do() {
                                if (level.onLevel !== this.onLevel || !m.alive) {
                                    simulation.removeEphemera(this)
                                } else if (!m.isTimeDilated && --this.count < 0) {
                                    simulation.removeEphemera(this)
                                    spawn.randomMobByLevelsCleared(where.x, where.y);
                                }
                            },
                        })
                    }
                    for (let i = 0, len = tech.isMobDeathRepeat ? 2 : 1; i < len; i++) this.deathTech(i > 0) //tech effects after mobs die, double beta decay repeats them
                    powerUps.spawnRandomPowerUp(this.position.x, this.position.y);
                    m.lastKillCycle = m.cycle; //tracks the last time a kill was made, mostly used in simulation.checks()
                    mobs.mobDeaths += this.isBoss ? 100 : 1 //bosses count as 100 kills for the pacifist run
                    if (tech.isBotSpawnerReset) {
                        for (let i = 0, len = bullet.length; i < len; i++) {
                            if (bullet[i].botType && bullet[i].endCycle !== Infinity) bullet[i].endCycle = Math.max(bullet[i].endCycle, simulation.cycle + 900) //15 seconds, don't shorten longer lasting bots like barycenter's
                        }
                    }
                    if (tech.isMobDeathImmunity) {
                        const immuneTime = 300
                        if (m.immuneCycle < m.cycle + immuneTime) m.immuneCycle = m.cycle + immuneTime; //player is immune to damage
                    }
                } else if (tech.isShieldAmmo && this.shield && this.shieldCount === 1) {
                    let type = "ammo"
                    if (Math.random() < 0.4) {
                        type = "heal"
                    } else if (Math.random() < 0.3 && !tech.isSuperDeterminism) {
                        type = "research"
                    }
                    for (let i = 0, len = Math.ceil(2 * Math.random()); i < len; i++) {
                        powerUps.spawn(this.position.x, this.position.y, type);
                    }
                }
                if (tech.isRadioactive) {
                    //look for dots and spread them
                    let dmg = 0
                    for (let i = 0, len = this.status.length; i < len; i++) {
                        if (this.status[i].type === "dot") dmg += this.status[i].dmg //* (this.status[i].endCycle - simulation.cycle)
                    }
                    if (dmg > 0) { //look for closest mob
                        let closestRadius = 500;
                        let closestIndex = null;
                        for (let i = 0, len = mob.length; i < len; ++i) {
                            const radius = Vector.magnitude(Vector.sub(this.position, mob[i].position))
                            if (mob[i].alive && !mob[i].isShielded && radius < closestRadius) {
                                closestRadius = radius
                                closestIndex = i
                            }
                        }
                        if (closestIndex !== null) {
                            mobs.statusDoT(mob[closestIndex], dmg * (tech.isMobDeathRepeat && this.isDropPowerUp ? 2 : 1), tech.isLongRadiation ? 715392000 : 180) //double beta decay spreads it twice, but not from shields
                            ctx.beginPath();
                            ctx.moveTo(this.position.x, this.position.y);
                            ctx.lineTo(mob[closestIndex].position.x, mob[closestIndex].position.y);
                            ctx.lineWidth = this.radius;
                            ctx.strokeStyle = "rgba(0,80,80,1)";
                            ctx.stroke();
                        }
                    }
                }
            },
            deathTech(isRepeat) { //tech effects after mobs die, double beta decay runs this twice
                if (tech.iceIXOnDeath && this.isSlowed) {
                    for (let i = 0, len = 2 * Math.sqrt(Math.min(this.mass, 25)) * tech.iceIXOnDeath; i < len; i++) b.iceIX(3, Math.random() * 2 * Math.PI, this.position)
                }
                if (tech.isGhostParticle) { //spawn coupling if mob dies inside dark matter
                    for (let i = 0, len = mob.length; i < len; i++) {
                        if (mob[i].isDarkMatter && mob[i].alive) {
                            if (Vector.magnitude(Vector.sub(this.position, mob[i].position)) - this.radius < mob[i].radius) {
                                powerUps.spawn(this.position.x + 20 * (Math.random() - 0.5), this.position.y + 20 * (Math.random() - 0.5), "coupling");
                            }
                            break
                        }
                    }
                }
                if (tech.isBaryon && tech.isNotDarkMatter && Math.random() < (tech.isGalacticHalo ? 0.41 : 0.3)) { //spawn qubit if mob dies outside dark matter
                    for (let i = 0, len = mob.length; i < len; i++) {
                        if (mob[i].isDarkMatter && mob[i].alive) {
                            if (Vector.magnitude(Vector.sub(this.position, mob[i].position)) - this.radius > mob[i].radius) {
                                powerUps.spawn(this.position.x + 20 * (Math.random() - 0.5), this.position.y + 20 * (Math.random() - 0.5), "qubit");
                            }
                            break
                        }
                    }
                }
                if (tech.healSpawn && Math.random() < tech.healSpawn * powerUps.dropScale()) {
                    powerUps.spawn(this.position.x + 20 * (Math.random() - 0.5), this.position.y + 20 * (Math.random() - 0.5), "heal");
                    simulation.drawList.push({
                        x: this.position.x,
                        y: this.position.y,
                        radius: 50,
                        color: "#0eb",
                        time: 12
                    });
                    simulation.drawList.push({
                        x: this.position.x,
                        y: this.position.y,
                        radius: 100,
                        color: "#0eb",
                        time: 6
                    });
                    simulation.drawList.push({
                        x: this.position.x,
                        y: this.position.y,
                        radius: 200,
                        color: "#0eb",
                        time: 3
                    });
                }
                if (tech.isVerlet && !m.isTimeDilated) {
                    if (tech.isBarycenter) {
                        b.constructBot("orbit", player.position, 1200)
                    }

                    simulation.nextStep(() => {
                        simulation.timePlayerSkip(this.isBoss ? 60 : 30)
                    });
                }
                if (tech.isRemineralize) {
                    //reduce mineral percent based on time since last check
                    const seconds = (simulation.cycle - tech.mineralLastCheck) / 60
                    tech.mineralLastCheck = simulation.cycle
                    tech.mineralDamageReduction = 1 - (1 - tech.mineralDamageReduction) * Math.pow(0.9, seconds);
                    tech.mineralDamage = 1 + (tech.mineralDamage - 1) * Math.pow(0.9, seconds);
                    //apply mineral damage reduction
                    tech.mineralDamageReduction *= 0.85
                }
                if (tech.isDemineralize) {
                    //reduce mineral percent based on time since last check
                    const seconds = (simulation.cycle - tech.mineralLastCheck) / 60
                    tech.mineralLastCheck = simulation.cycle
                    tech.mineralDamageReduction = 1 - (1 - tech.mineralDamageReduction) * Math.pow(0.9, seconds);
                    tech.mineralDamage = 1 + (tech.mineralDamage - 1) * Math.pow(0.9, seconds);
                    //apply mineral damage
                    tech.mineralDamage *= 1.07
                }
                if (isRepeat) powerUps.spawnTechPowerUps(this.position.x, this.position.y, true) //the first roll is in powerUps.spawnRandomPowerUp
                if (Math.random() < tech.sporesOnDeath) {
                    const amount = Math.min(25, Math.floor(2 + this.mass * (0.5 + 0.5 * Math.random())))
                    if (tech.isSporeFlea) {
                        const len = amount / 2
                        for (let i = 0; i < len; i++) {
                            const speed = 10 + 5 * Math.random()
                            const angle = 2 * Math.PI * Math.random()
                            b.flea(this.position, { x: speed * Math.cos(angle), y: speed * Math.sin(angle) })
                        }
                    } else if (tech.isSporeWorm) {
                        const len = amount / 2
                        for (let i = 0; i < len; i++) b.worm(this.position)
                    } else {
                        for (let i = 0; i < amount; i++) b.spore(this.position)
                    }
                }
                if (tech.isChitin && tech.wire) {
                    // add new segment where the current tip is
                    for (let i = 0; i < 2; i++) {
                        if (tech.wire.segments.length < 200) { //cap max length at 200 for performance
                            const last = tech.wire.segments[tech.wire.segments.length - 1];
                            tech.wire.segments.push({ x: last.x, y: last.y, oldX: last.x, oldY: last.y });
                        }
                    }
                }
                if (tech.isConchoidal) {
                    const dmg = 1.03
                    m.damageDone *= dmg
                    tech.conchoidalDamage *= dmg
                }
                if (tech.isExplodeMob) {
                    b.explosion(this.position, Math.min(700, Math.sqrt(this.mass + 6) * (30 + 60 * Math.random())))
                }
                if (tech.nailsDeathMob) {
                    b.targetedNail(this.position, tech.nailsDeathMob, 39 + 6 * Math.random())
                }
                if (Math.random() < tech.botSpawner) {
                    b.randomBot(this.position, 900) //15 seconds
                    this.leaveBody = false; // no body since it turned into the bot
                }
                if (tech.energyLossCount) {
                    m.energy -= 0.05 * tech.energyLossCount;
                    if (m.energy < 0) m.energy = 0
                }
                if (tech.isAddRemoveMaxHealth) {
                    if (!this.isBoss) { //lose 0.01x of current max, scaled to undo the multipliers in m.setMaxEnergy and m.setMaxHealth
                        if (tech.isEnergyHealth) {
                            const scale = level.isReducedEnergy ? (simulation.difficultyOptions.isStrongerConstraints ? 0.3 : 0.55) : 1
                            tech.healMaxEnergyBonus -= 0.01 * m.maxEnergy * tech.inverseFireRate / m.fieldUpgrades[1].energyHealthRatio / scale
                            m.setMaxEnergy();
                        } else {
                            const scale = level.isReducedHealth ? (simulation.difficultyOptions.isStrongerConstraints ? 0.3 : 0.6) : 1
                            tech.extraMaxHealth -= 0.01 * m.maxHealth * m.fieldUpgrades[1].energyHealthRatio / scale //decrease max health
                            m.setMaxHealth();
                        }
                    }
                }
                if (tech.cloakDuplication > 0 && !this.isBoss) {
                    tech.cloakDuplication = Math.max(0, tech.cloakDuplication - 0.01)
                    powerUps.setPowerUpMode(); //needed after adjusting duplication chance
                }
            },
            removeConsBB() {
                for (let i = 0, len = consBB.length; i < len; ++i) {
                    if (consBB[i].bodyA === this) {
                        if (consBB[i].bodyB.shield) { //&& !this.shield
                            consBB[i].bodyB.do = function () { this.death() }
                        }
                        consBB[i].bodyA = consBB[i].bodyB;
                        Composite.remove(engine.world, consBB[i]);
                        consBB.splice(i, 1);
                        this.removeConsBB();
                        break;
                    } else if (consBB[i].bodyB === this) {
                        if (consBB[i].bodyA.shield) {
                            consBB[i].bodyA.do = function () { this.death() }
                        }
                        consBB[i].bodyB = consBB[i].bodyA;
                        Composite.remove(engine.world, consBB[i]);
                        consBB.splice(i, 1);
                        this.removeConsBB();
                        break;
                    }
                }
            },
            removeCons() {
                for (let i = 0, len = cons.length; i < len; ++i) {
                    if (cons[i].bodyA === this) {
                        cons[i].bodyA = cons[i].bodyB;
                        Composite.remove(engine.world, cons[i]);
                        cons.splice(i, 1);
                        this.removeCons();
                        break;
                    } else if (cons[i].bodyB === this) {
                        cons[i].bodyB = cons[i].bodyA;
                        Composite.remove(engine.world, cons[i]);
                        cons.splice(i, 1);
                        this.removeCons();
                        break;
                    }
                }
            },
            //replace dead mob with a regular body
            replace(i) {
                //if there are too many bodies don't turn into blocks to help performance
                if (this.leaveBody && body.length < mobs.maxMobBody && this.mass < 200 * (localSettings.isHideHUD ? 0.4 : 1) && this.mass > 1 && this.radius > 18) {
                    const makeBlock = (vertices) => {
                        const block = Matter.Bodies.fromVertices(this.position.x, this.position.y, vertices);
                        Matter.Body.setVelocity(block, Vector.mult(this.velocity, 0.5));
                        Matter.Body.setAngularVelocity(block, this.angularVelocity);
                        block.collisionFilter.category = cat.body;
                        block.collisionFilter.mask = cat.player | cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet;
                        block.classType = "body";
                        block.frictionAir = 0.001
                        block.friction = 0.05
                        body.push(block)
                        Composite.add(engine.world, block); //add to world
                        return block
                    }
                    const shrink = (blocks, massLimit) => { //large mobs shrink so they don't block paths
                        simulation.ephemera.push({
                            onLevel: level.onLevel,
                            do() {
                                let mass = 0
                                for (let j = 0; j < blocks.length; j++) mass += blocks[j].mass
                                if (mass <= massLimit || level.onLevel !== this.onLevel) {
                                    simulation.removeEphemera(this)
                                } else {
                                    for (let j = 0; j < blocks.length; j++) Matter.Body.scale(blocks[j], 0.95, 0.95);
                                }
                            },
                        })
                    }
                    let v = Matter.Vertices.hull(Matter.Vertices.clockwiseSort(this.vertices)) //might help with vertex collision issue, not sure
                    if (v.length > 5 && body.length < 35 && Math.random() < 0.25) { //split into two blocks
                        const cutPoint = 3 + Math.floor((v.length - 6) * Math.random())
                        const block1 = makeBlock(v.slice(0, cutPoint + 1))
                        const block2 = makeBlock(v.slice(cutPoint - 1))
                        if (block1.mass + block2.mass > 16) shrink([block1, block2], 8 + 6 * Math.random())
                    } else {
                        const block = makeBlock(v)
                        if (block.mass > 9) shrink([block], 7 + 4 * Math.random())
                    }
                    Matter.Composite.remove(engine.world, this);
                    mob.splice(i, 1);
                    if (tech.isMobBlockFling) {
                        const who = body[body.length - 1]
                        if (!who.isNotHoldable) {
                            b.targetedBlock(who)
                            Matter.Body.setAngularVelocity(who, (0.5 + 0.2 * Math.random()) * (Math.random() < 0.5 ? -1 : 1));
                        }
                    }
                } else {
                    Matter.Composite.remove(engine.world, this);
                    mob.splice(i, 1);
                }
            }
        });
        mob[i].alertRange2 = Math.pow(mob[i].radius * 3 + 550, 2);
        mobs.initializeInvulnerability(mob[i]);
        Composite.add(engine.world, mob[i]); //add to world
    }
};
