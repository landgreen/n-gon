"use strict";
let bullet = [];

function phononWaveCoverage(v1, v2, domain) {
    const dx = v2.x - v1.x
    const dy = v2.y - v1.y
    const length2 = dx * dx + dy * dy
    if (length2 < 1e-9) return 0

    const rayMinX = Math.min(v1.x, v2.x)
    const rayMaxX = Math.max(v1.x, v2.x)
    const rayMinY = Math.min(v1.y, v2.y)
    const rayMaxY = Math.max(v1.y, v2.y)
    const intervals = []
    const stops = []
    const midpoint = { x: 0, y: 0 }

    function addPartIntervals(part) {
        const bounds = part.bounds
        if (bounds.max.x < rayMinX || bounds.min.x > rayMaxX || bounds.max.y < rayMinY || bounds.min.y > rayMaxY) return

        stops.length = 2
        stops[0] = 0
        stops[1] = 1
        const vertices = part.vertices
        let edgeStart = vertices[vertices.length - 1]
        for (let i = 0; i < vertices.length; i++) {
            const edgeEnd = vertices[i]
            const edgeMinX = edgeStart.x < edgeEnd.x ? edgeStart.x : edgeEnd.x
            const edgeMaxX = edgeStart.x > edgeEnd.x ? edgeStart.x : edgeEnd.x
            const edgeMinY = edgeStart.y < edgeEnd.y ? edgeStart.y : edgeEnd.y
            const edgeMaxY = edgeStart.y > edgeEnd.y ? edgeStart.y : edgeEnd.y
            if (!(rayMaxX < edgeMinX || edgeMaxX < rayMinX || rayMaxY < edgeMinY || edgeMaxY < rayMinY)) {
                const edgeDx = edgeEnd.x - edgeStart.x
                const edgeDy = edgeEnd.y - edgeStart.y
                const denominator = edgeDy * dx - edgeDx * dy
                if (denominator !== 0) {
                    const offsetY = v1.y - edgeStart.y
                    const offsetX = v1.x - edgeStart.x
                    const rayFraction = (edgeDx * offsetY - edgeDy * offsetX) / denominator
                    const edgeFraction = (dx * offsetY - dy * offsetX) / denominator
                    if (rayFraction > 0 && rayFraction < 1 && edgeFraction > 0 && edgeFraction < 1) {
                        const intersectionX = v1.x + rayFraction * dx
                        const intersectionY = v1.y + rayFraction * dy
                        const t = ((intersectionX - v1.x) * dx + (intersectionY - v1.y) * dy) / length2
                        if (t > 1e-8 && t < 1 - 1e-8) stops.push(t)
                    }
                }
            }
            edgeStart = edgeEnd
        }
        stops.sort((a, b) => a - b)

        let stopCount = 1
        for (let i = 1; i < stops.length; i++) {
            if (stops[i] - stops[stopCount - 1] > 1e-7) stops[stopCount++] = stops[i]
        }
        for (let i = 0; i < stopCount - 1; i++) {
            const start = stops[i]
            const end = stops[i + 1]
            const midpointFraction = 0.5 * (start + end)
            midpoint.x = v1.x + dx * midpointFraction
            midpoint.y = v1.y + dy * midpointFraction
            if (Matter.Vertices.contains(vertices, midpoint)) intervals.push([start, end])
        }
    }

    for (let i = 0; i < domain.length; i++) {
        const body = domain[i]
        const bounds = body.bounds
        if (bounds.max.x < rayMinX || bounds.min.x > rayMaxX || bounds.max.y < rayMinY || bounds.min.y > rayMaxY) continue
        if (body.parts && body.parts.length > 1) {
            for (let j = 1; j < body.parts.length; j++) addPartIntervals(body.parts[j])
        } else {
            addPartIntervals(body)
        }
    }
    if (!intervals.length) return 0

    intervals.sort((a, b) => a[0] - b[0])
    let covered = 0
    let start = intervals[0][0]
    let end = intervals[0][1]
    for (let i = 1; i < intervals.length; i++) {
        if (intervals[i][0] <= end + 1e-7) {
            end = Math.max(end, intervals[i][1])
        } else {
            covered += end - start
            start = intervals[i][0]
            end = intervals[i][1]
        }
    }
    return Math.min(1, covered + end - start)
}

function phononWaveDamageScale(overlap) {
    return 0.5 + Math.max(0, Math.min(1, overlap))
}

function phononWaveTargetOverlap(v1, v2, who) {
    const targetRadius = who.radius
    if (targetRadius < 1e-9) return 0
    const wavefrontLength = Math.hypot(v2.x - v1.x, v2.y - v1.y)
    const intersectionLength = phononWaveCoverage(v1, v2, [who]) * wavefrontLength
    return Math.max(0, Math.min(1, intersectionLength / targetRadius))
}

function advancePhononWaveFront(position, radius, angle, halfArc, edge1Advance, edge2Advance, maxTurn = 0.04) {
    const nextRadius = radius + 0.5 * (edge1Advance + edge2Advance)
    const unit1 = { x: Math.cos(angle - halfArc), y: Math.sin(angle - halfArc) }
    const unit2 = { x: Math.cos(angle + halfArc), y: Math.sin(angle + halfArc) }

    if (Math.abs(edge1Advance - edge2Advance) < 1e-9 || Math.abs(Math.sin(halfArc)) < 1e-9) {
        return { position, radius: nextRadius, angle, unit1, unit2 }
    }

    const edge1 = {
        x: position.x + unit1.x * (radius + edge1Advance),
        y: position.y + unit1.y * (radius + edge1Advance)
    }
    const edge2 = {
        x: position.x + unit2.x * (radius + edge2Advance),
        y: position.y + unit2.y * (radius + edge2Advance)
    }
    const chord = { x: edge2.x - edge1.x, y: edge2.y - edge1.y }
    const chordLength = Math.hypot(chord.x, chord.y)
    if (chordLength < 1e-9) return { position, radius: nextRadius, angle, unit1, unit2 }

    const midpoint = { x: 0.5 * (edge1.x + edge2.x), y: 0.5 * (edge1.y + edge2.y) }
    let forward = { x: chord.y / chordLength, y: -chord.x / chordLength }
    const previousForward = { x: Math.cos(angle), y: Math.sin(angle) }
    if (forward.x * previousForward.x + forward.y * previousForward.y < 0) {
        forward = { x: -forward.x, y: -forward.y }
    }

    const rawAngle = Math.atan2(forward.y, forward.x)
    const turn = Math.atan2(Math.sin(rawAngle - angle), Math.cos(rawAngle - angle))
    const limitedTurn = Math.max(-maxTurn, Math.min(maxTurn, turn))
    const nextAngle = Math.atan2(Math.sin(angle + limitedTurn), Math.cos(angle + limitedTurn))
    forward = { x: Math.cos(nextAngle), y: Math.sin(nextAngle) }
    const centerOffset = nextRadius * Math.cos(halfArc)
    const nextPosition = {
        x: midpoint.x - forward.x * centerOffset,
        y: midpoint.y - forward.y * centerOffset
    }
    return {
        position: nextPosition,
        radius: nextRadius,
        angle: nextAngle,
        unit1: { x: Math.cos(nextAngle - halfArc), y: Math.sin(nextAngle - halfArc) },
        unit2: { x: Math.cos(nextAngle + halfArc), y: Math.sin(nextAngle + halfArc) }
    }
}

const b = {
    queueSuperBalls({ count = 0, num, speed, delay }) {
        simulation.ephemera.push({
            saveType: "super balls", count, num, speed, delay,
            do() {
                if (!m.alive || this.count >= this.num) {
                    simulation.removeEphemera(this)
                    return
                }
                this.count++
                const start = bullet.length
                b.superBall({ x: m.pos.x + 30 * Math.cos(m.angle), y: m.pos.y + 30 * Math.sin(m.angle) },
                    { x: this.speed * Math.cos(m.angle), y: this.speed * Math.sin(m.angle) }, 11 * tech.bulletSize)
                b.muzzleCheck(start)
                m.fireCDcycle = Math.max(m.fireCDcycle, m.cycle + this.delay) //don't shorten a longer cooldown, like from salvo
                if (this.count >= this.num) simulation.removeEphemera(this)
            }
        })
    },
    queueHarpoons({ num, angle, spread, harpoonSize, totalCycles }) {
        simulation.ephemera.push({
            saveType: "harpoons", num, angle, spread, harpoonSize, totalCycles,
            do() {
                const gun = b.guns[9]
                if (this.num < 1 || gun.ammo < 1 || !m.alive) {
                    simulation.removeEphemera(this)
                    return
                }
                this.num--
                gun.ammo--
                simulation.updateGunHUD()
                const start = bullet.length
                b.harpoon({ x: m.pos.x + 30 * Math.cos(m.angle), y: m.pos.y + 30 * Math.sin(m.angle) }, null, this.angle, this.harpoonSize, true, this.totalCycles)
                b.muzzleCheck(start)
                this.angle += this.spread
            }
        })
    },
    gravity: 0.0006, //most other bodies have   gravity = 0.001
    activeGun: null, //current gun in use by player
    lastShotCycle: -1, //mirrorBoss2 reflects the previous cycle's shot, even after switching guns
    lastShotGun: null,
    inventoryGun: 0,
    inventory: [], //list of what guns player has  // 0 starts with basic gun
    setFireMethod() {
        if (m.fieldMode === 11) { //the portal field uses the fire button
            b.fire = b.fireNone
        } else if (tech.isFireMoveLock) {
            b.fire = b.fireFloat
        } else if (tech.isAlwaysFire) {
            b.fire = b.fireAlwaysFire
        } else {
            b.fire = b.fireNormal
        }
    },
    fire() { },
    fireNone() { }, //guns are off, like for the portal field
    fireNormal() {
        if (b.inventory.length && (b.activeGun !== null && b.activeGun !== undefined)) {
            if (input.fire && m.fireCDcycle < m.cycle && (!input.field || m.fieldFire)) {
                if (b.guns[b.activeGun].ammo > 0) {
                    b.fireWithAmmo()
                } else {
                    b.outOfAmmo()
                }
                if (m.holdingTarget) m.drop();
            }
            b.guns[b.activeGun].do();
        }
    },
    fireAlwaysFire() { //added  && player.speed < 0.5 && m.onGround  //removed input.fire && (!input.field || m.fieldFire)
        if (b.inventory.length && (b.activeGun !== null && b.activeGun !== undefined)) {
            if (m.fireCDcycle < m.cycle && player.speed < 0.5 && m.onGround && Math.abs(m.yOff - m.yOffGoal) < 1) {
                if (b.guns[b.activeGun].ammo > 0) {
                    b.fireWithAmmo()
                }
                if (m.holdingTarget) m.drop();
            }
            b.guns[b.activeGun].do();
        }
    },
    fireFloat() { //added  && player.speed < 0.5 && m.onGround
        if (b.inventory.length && (b.activeGun !== null && b.activeGun !== undefined)) {
            if (input.fire && (!input.field || m.fieldFire)) {
                if (m.fireCDcycle < m.cycle) {
                    if (b.guns[b.activeGun].ammo > 0) {
                        b.fireWithAmmo()
                    } else {
                        b.outOfAmmo()
                    }
                    if (m.holdingTarget) m.drop();
                }
                m.setVelocity(0, -55 * player.mass * simulation.g) //undo gravity before it is added
                player.force.x = 0
                player.force.y = 0
            }
            b.guns[b.activeGun].do();
        }
    },
    muzzleCheck(start) { //call after the player shoots, with start = bullet.length from before
        //shots start in front of the player, which can be past a thin wall they're standing next to, so put those on the player's side of it
        if (start >= bullet.length) return
        const doors = body.filter(who => who.isStatic || who.ngIsJointed)
        for (let i = start; i < bullet.length; i++) {
            const who = bullet[i]
            const filter = who.collisionFilter
            if (who.isSensor || who.isStatic || who.botType || !(filter.mask & (cat.map | cat.body))) continue //goes through walls
            if (Vector.magnitude(Vector.sub(who.position, m.pos)) > 100 * Math.max(1, player.scale)) continue //it didn't come from the player
            b.moveBeforeWall(who, doors)
        }
    },
    moveBeforeWall(who, doors) { //put the shot or block on the player's side of the first wall it can hit
        const sub = Vector.sub(who.position, m.pos)
        const distance = Vector.magnitude(sub)
        if (distance < 1) return false
        const dir = Vector.div(sub, distance)
        let front = 0 //how far it sticks out ahead of its center
        for (const v of who.vertices) front = Math.max(front, (v.x - who.position.x) * dir.x + (v.y - who.position.y) * dir.y)
        const end = Vector.add(who.position, Vector.mult(dir, front))
        const isMapHit = who.collisionFilter.mask & cat.map && Matter.Query.rayAny(map, m.pos, end)
        if (!isMapHit && !doors.length) return false
        const solid = wall => !wall.isSensor && Matter.Detector.canCollide(who.collisionFilter, wall.collisionFilter)
        const walls = doors.filter(solid)
        if (isMapHit) {
            const near = Matter.Query.ngNear(map, Math.min(m.pos.x, end.x), Math.min(m.pos.y, end.y), Math.max(m.pos.x, end.x), Math.max(m.pos.y, end.y))
            for (const wall of near) if (solid(wall)) walls.push(wall)
        }
        const hit = vertexCollision(m.pos, end, [walls])
        if (!hit.who || Matter.Vertices.contains(hit.who.vertices, m.pos)) return false
        const room = Math.sqrt(hit.dist2) - front - 1 //can be a little behind their head, that's still inside the player
        Matter.Body.setPosition(who, Vector.add(m.pos, Vector.mult(dir, Math.max(room, -25 * player.scale))))
        if (who.from) {
            who.from.x = who.position.x
            who.from.y = who.position.y
        }
        return true
    },
    isFreeShot() { //desublimated ammunition: every other crouched shot costs no ammo
        return !!(tech.crouchAmmoCount && m.crouch && !(tech.crouchAmmoCount % 2))
    },
    spendAmmo() { //remove the ammo for one shot of the active gun
        const gun = b.guns[b.activeGun]
        const isFree = b.isFreeShot()
        if (tech.crouchAmmoCount && m.crouch) tech.crouchAmmoCount++ //makes the no ammo toggle off and on
        const before = gun.ammo
        if (!isFree) {
            gun.ammo--;
            if (level.is2xAmmo && gun.ammo > 0 && (gun.name !== "harpoon" || gun.mode === "railgun")) {
                gun.ammo--;
                if (simulation.difficultyOptions.isStrongerConstraints && gun.ammo > 0) gun.ammo--;
            }
        }
        if (gun.name === "mine" && gun.charge > 0) gun.chargeAmmo = Number.isFinite(before) ? before - gun.ammo : 0
    },
    fireWithAmmo() { //triggers after firing when you have ammo
        m.lastFireFieldCycle = m.cycle //automatic guns fire without the fire key
        b.fireGun(b.guns[b.activeGun])
        b.spendAmmo()
        simulation.updateGunHUD();
        if (tech.isSecondShot && b.inventory.length > 1) {
            const returnIndex = b.inventoryGun
            let CD = m.fireCDcycle
            for (let i = 0; i < b.inventory.length; i++) {
                if (i !== returnIndex) {
                    b.inventoryGun++;
                    if (b.inventoryGun > b.inventory.length - 1) b.inventoryGun = 0;
                    simulation.switchGun();

                    if (b.guns[b.activeGun].ammo > 0) {
                        b.guns[b.activeGun].fire();
                        b.spendAmmo()
                        if (m.fireCDcycle > CD) CD = m.fireCDcycle
                    }
                }
            }
            //return to the original place in inventory
            b.inventoryGun = returnIndex
            simulation.switchGun();

            m.fireCDcycle = CD
        }
    },
    fireGun(gun) { //manual and automatic shots both count for mirrorBoss2
        if (gun.fire() === false) return //the gun was still cooling down
        b.lastShotCycle = m.cycle
        b.lastShotGun = gun.name
    },
    //outlier tech: every 5 seconds, after your gun fires, bullets near you get bigger, with the same density so they have more mass
    //the ephemera watches m.fireCDcycle and nearby bullets; projectiles own any child-size inheritance
    outlierEphemera() {
        const cooldown = 300
        const bigScale = Math.sqrt(3) //3x mass
        const latestId = () => {
            let maxId = bullet.length ? bullet[bullet.length - 1].id : 0
            for (let i = body.length - 1; i >= 0; i--) {
                if (b.isMineBlock(body[i])) {
                    if (body[i].id > maxId) maxId = body[i].id
                    break
                }
            }
            return maxId
        }
        return {
            name: "outlier",
            readyCycle: 0, //m.cycle when the next shot makes nearby bullets big
            fireCDcycle: m.fireCDcycle,
            gunCycle: -Infinity, //m.cycle when a gun last moved m.fireCDcycle, guns move it when they fire or charge, bots don't
            lastId: latestId(), //new bullets and mines go on the end of bullet[] / body[] and have bigger ids
            do() {
                if (m.fireCDcycle !== this.fireCDcycle) {
                    this.fireCDcycle = m.fireCDcycle
                    this.gunCycle = m.cycle
                }
                const range = 100 * Math.max(1, player.scale)
                const isNear = who => !who.botType && !who.isFollowingNeedle && Vector.magnitude(Vector.sub(who.position, m.pos)) < range //hovering needles never leave, so they'd grow forever
                if (m.cycle >= this.readyCycle && m.cycle - this.gunCycle < 2) { //a charged harpoon fires the cycle after it stops moving m.fireCDcycle
                    //a new bullet next to you came from your gun, so charging or firing with no ammo doesn't count
                    //bots fire from their center and don't move until the next physics step, so a new bullet on top of a bot is the bot's
                    const bots = bullet.filter(who => who.botType)
                    let isShot = false
                    for (let i = bullet.length - 1; i >= 0 && bullet[i].id > this.lastId; i--) {
                        if (isNear(bullet[i]) && !bots.some(bot => Vector.magnitude(Vector.sub(bullet[i].position, bot.position)) < 5)) {
                            isShot = true
                            break
                        }
                    }
                    if (!isShot) {
                        for (let i = body.length - 1; i >= 0 && body[i].id > this.lastId; i--) {
                            if (b.isMineBlock(body[i]) && isNear(body[i])) {
                                isShot = true
                                break
                            }
                        }
                    }
                    if (!isShot) isShot = b.bubbles().some(who => who.count < 3 && !who.target && isNear(who)) //a bubble's count is its age for its first 20 cycles
                    if (isShot) {
                        this.readyCycle = m.cycle + cooldown
                        for (const who of bullet) {
                            if (isNear(who)) {
                                b.enlarge(who, bigScale)
                            }
                        }
                        for (const who of body) {
                            if (b.isMineBlock(who) && isNear(who)) {
                                b.enlarge(who, bigScale)
                            }
                        }
                        for (const who of b.bubbles()) {
                            if (!who.target && isNear(who)) who.radius *= bigScale //bigger and longer lasting, like b.enlarge() does to foam
                        }
                    }
                }
                const maxId = latestId()
                if (maxId > this.lastId) this.lastId = maxId

                //brackets around the crosshair close in until the next big shot is ready
                const wait = Math.min(1, Math.max(0, this.readyCycle - m.cycle) / cooldown) //1 right after a shot, 0 when ready
                const px = simulation.edgeZoomOutSmooth / simulation.zoom //size of a screen pixel, so the brackets match the crosshair at any zoom
                const d = (14 + 26 * wait) * px //distance from the crosshair to each corner
                const arm = 6 * px
                const x = simulation.mouseInGame.x
                const y = simulation.mouseInGame.y
                ctx.beginPath();
                for (const sx of [-1, 1]) {
                    for (const sy of [-1, 1]) {
                        ctx.moveTo(x + sx * d, y + sy * (d - arm));
                        ctx.lineTo(x + sx * d, y + sy * d);
                        ctx.lineTo(x + sx * (d - arm), y + sy * d);
                    }
                }
                ctx.lineWidth = 2 * px;
                ctx.strokeStyle = wait ? "rgba(0,0,0,0.25)" : "#000";
                ctx.stroke();
            },
        }
    },
    enlarge(who, scale) { //bigger bullet with the same density, so its mass grows with its area
        const isNoRotation = who.inertia === Infinity //scale recalculates inertia, so drones would start spinning
        Matter.Body.scale(who, scale, scale)
        if (isNoRotation) Matter.Body.setInertia(who, Infinity)
        if (who.radius) who.radius *= scale
        if (who.maxRadius) who.maxRadius *= scale //sporangium grows until this size
        if (who.totalSpores) who.totalSpores = Math.round(who.totalSpores * scale)
        if (who.explodeRad) who.explodeRad *= Math.sqrt(scale) //bigger explosions, but not so big they always reach the player
        if (typeof who.thrust === "object") who.thrust = Vector.mult(who.thrust, scale * scale) //rocket grenades keep their acceleration
        who.onEnlarge?.(scale)
    },
    outOfAmmo() { //triggers after firing when you have NO ammo
        simulation.inGameConsole(`${b.guns[b.activeGun].name}.<span class='color-g'>ammo</span><span class='color-symbol'>:</span> 0`);
        m.fireCDcycle = m.cycle + 30; //fire cooldown
        if (tech.isAmmoFromHealth) {
            const amount = 0.02
            if (tech.isEnergyHealth) {
                if (m.maxEnergy > amount * 2) {
                    tech.healMaxEnergyBonus -= amount * 2
                    m.setMaxEnergy();
                    for (let i = 0; i < 4; i++) powerUps.spawn(m.pos.x + 50 * (Math.random() - 0.5), m.pos.y + 50 * (Math.random() - 0.5), "ammo");
                }
            } else {
                if (m.health > amount) {
                    tech.extraMaxHealth -= amount //decrease max health
                    m.setMaxHealth();
                    for (let i = 0; i < 4; i++) powerUps.spawn(m.pos.x + 50 * (Math.random() - 0.5), m.pos.y + 50 * (Math.random() - 0.5), "ammo");
                }
            }
        }
    },
    refundAmmo() { //triggers after firing when you removed ammo for a gun, but didn't need to
        if (tech.crouchAmmoCount && m.crouch && (b.activeGun !== null && b.activeGun !== undefined)) {
            tech.crouchAmmoCount--
            if ((tech.crouchAmmoCount) % 2) {
                b.guns[b.activeGun].ammo++;
                simulation.updateGunHUD();
            }
        } else {
            b.guns[b.activeGun].ammo++;
            simulation.updateGunHUD();
        }
    },
    // returnGunAmmo(name) {
    //     for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
    //         if (b.guns[i].name === name) return b.guns[i].ammo
    //     }
    // },
    giveGuns(gun = "random", ammoPacks = 22, random = null) {
        let options
        if (tech.ammoCap) ammoPacks = tech.ammoCap
        if (tech.isOneGun) b.resetAllGuns();
        if (gun === "random") {
            //find what guns player doesn't have
            options = []
            for (let i = 0, len = b.guns.length; i < len; i++) {
                if (!b.guns[i].have) options.push(i)
            }
            if (options.length === 0) return
            //randomly pick from list of possible guns
            const rand = random || (typeof seedRng !== "undefined" ? seedRng.source("randomGun") : Math.random)
            gun = options[Math.floor(rand() * options.length)]
        }
        if (gun === "all") {
            for (let i = 0; i < b.guns.length; i++) {
                b.inventory[i] = i;
                b.guns[i].have = true;
                b.guns[i].onAmmoReset?.();
                if (b.guns[i].ammo !== Infinity) b.guns[i].ammo = Math.ceil(b.guns[i].ammoPack * ammoPacks);
            }
            b.inventoryGun = 0;
            b.activeGun = b.inventory[0];
        } else {
            if (isNaN(gun)) { //find gun by name
                let found = false;
                for (let i = 0; i < b.guns.length; i++) {
                    if (gun === b.guns[i].name) {
                        gun = i
                        found = true;
                        break
                    }
                }
                if (!found) return //if no gun found don't give a gun
            }
            if (!b.guns[gun]) return //invalid gun index
            if (!b.guns[gun].have) b.inventory.push(gun);
            b.guns[gun].have = true;
            b.guns[gun].onAmmoReset?.();
            if (b.guns[gun].ammo !== Infinity) b.guns[gun].ammo = Math.ceil(b.guns[gun].ammoPack * ammoPacks);
            if (b.activeGun === null) {
                b.inventoryGun = 0;
                b.activeGun = b.inventory[0] //if no active gun switch to new gun
                if (b.guns[b.activeGun].charge) b.guns[b.activeGun].charge = 0; //set foam charge to zero if foam is a new gun
            }
        }
        simulation.makeGunHUD();
        simulation.switchGun();
        b.setFireCD();
        if (tech.isOneGun && b.inventory > 0) {
            //count how many gun tech you have and remove them
            let gunTechCount = 0 //2 bonus gun tech
            for (let i = 0, len = tech.tech.length; i < len; i++) {
                if (tech.tech[i].isGunTech && tech.tech[i].count > 0 && !tech.tech[i].isInstant && !tech.tech[i].isRemoveGun) {
                    const remove = tech.removeTech(i)
                    gunTechCount += remove
                }
            }

            //get a random gun tech for your gun
            for (let i = 0; i < gunTechCount; i++) {
                const gunTechPool = []
                for (let j = 0, len = tech.tech.length; j < len; j++) {
                    if (tech.tech[j].isGunTech && tech.tech[j].allowed() && !tech.tech[i].isRemoveGun && !tech.tech[j].isJunk && !tech.tech[j].isBadRandomOption && tech.tech[j].count < tech.tech[j].maxCount) {
                        const regex = tech.tech[j].requires.search(b.guns[b.activeGun].name) //get string index of gun name
                        const not = tech.tech[j].requires.search(' not ') //get string index of ' not '
                        //look for the gun name in the requirements, but the gun name needs to show up before the word ' not '
                        if (regex !== -1 && (not === -1 || not > regex)) gunTechPool.push(j)
                    }
                }
                if (gunTechPool.length) {
                    const index = Math.floor(Math.random() * gunTechPool.length)
                    simulation.inGameConsole(`<span class='color-var'>tech</span>.giveTech("<strong class='color-text'>${tech.tech[gunTechPool[index]].name}</strong>")`)
                    tech.giveTech(gunTechPool[index]) // choose from the gun pool
                } else {
                    tech.giveTech() //get normal tech if you can't find any gun tech
                }
            }

        }
    },
    removeGun(gunName) {
        for (let i = 0; i < b.guns.length; i++) {
            if (b.guns[i].name === gunName && b.guns[i].have) {
                b.guns[i].have = false
                for (let j = 0; j < b.inventory.length; j++) {
                    if (b.inventory[j] === i) {
                        b.inventory.splice(j, 1)
                        break
                    }
                }
                if (b.inventory.length > 0) {
                    b.activeGun = b.inventory[0];
                } else {
                    b.activeGun = null;
                }
                b.inventoryGun = 0;
                simulation.makeGunHUD();
                break
            }
        }
        b.setFireCD();
    },
    resetAmmoPacks() {
        for (const gun of b.guns) gun.ammoPack = gun.defaultAmmoPack
        for (const t of tech.tech) if (t.count > 0) t.onAmmoPackReset?.()
    },
    resetAllGuns() {
        b.inventory = []; //removes guns and ammo
        for (let i = 0, len = b.guns.length; i < len; ++i) {
            b.guns[i].count = 0;
            b.guns[i].have = false;
            b.guns[i].onAmmoReset?.();
            if (b.guns[i].ammo != Infinity) b.guns[i].ammo = 0;
        }
        b.resetAmmoPacks()
        tech.buffedGun = 0
        b.activeGun = null;
        b.inventoryGun = 0;
        simulation.drawCursor = simulation.drawCursorBasic //set cross hairs
    },
    isMineBlock(who) {
        return who.bulletType === "mine" || who.bulletType === "laser mine"
    },
    clearProjectiles({ refund = false } = {}) { //discard live shots without their onEnd attacks; non-physics shots opt in with isProjectile: true and an optional onClear hook
        refund = refund && m.alive
        if (m.holdingTarget && b.isMineBlock(m.holdingTarget)) m.drop()
        if (refund) {
            if (b.guns[10].have) {
                let count = b.guns[10].charge > 0 ? 1 : 0
                const countMine = who => {
                    if ((who.bulletType === "mine" && (!tech.isMineSentry || who.shots === undefined)) ||
                        (who.bulletType === "laser mine" && !who.isDetonated)) count++
                }
                for (const who of bullet) countMine(who)
                for (const who of body) countMine(who)
                if (tech.crouchAmmoCount) count = Math.ceil(count / 2)
                b.guns[10].ammo += count
                if (tech.ammoCap) b.guns[10].ammo = Math.min(tech.ammoCap, b.guns[10].ammo)
            }
            for (const who of bullet) {
                if (who.refundsAmmo) b.guns[9].ammo++
                b.refundMutualism(who)
            }
        }
        b.guns[10].charge = 0
        for (const who of bullet) {
            who.onClear?.({ refund })
            Matter.Composite.remove(engine.world, who)
        }
        bullet = []
        for (let i = body.length - 1; i >= 0; i--) {
            if (b.isMineBlock(body[i])) {
                body[i].onClear?.({ refund })
                Matter.Composite.remove(engine.world, body[i])
                body.splice(i, 1)
            }
        }
        const effects = simulation.ephemera.filter(who => who.isProjectile)
        simulation.ephemera = simulation.ephemera.filter(who => !who.isProjectile)
        for (const who of effects) who.onClear?.({ refund })
        b.guns[3].waves = []
        b.extruder.clear()
        if (m.plasmaBall?.isOn && !m.plasmaBall.isAttached) { //a fired plasma ball is a live shot, but the field keeps the ball itself
            Matter.Body.setVelocity(m.plasmaBall, { x: 0, y: 0 })
            m.plasmaBall.reset()
        }
        if (refund) simulation.updateGunHUD()
    },
    refundMutualism(who) {
        if (!tech.isMutualism || !who.isMutualismActive) return;
        who.isMutualismActive = false
        const amount = who.isSpore ? 0.01 : 0.02
        if (tech.isEnergyHealth) {
            if (!tech.isNoEnergyRegen) {
                m.energy += amount //repay a loan even when immunity or stopped time prevents regeneration
                simulation.energyGenGraphic()
            }
        } else {
            m.health = Math.min(m.maxHealth, m.health + amount)
            m.displayHealth()
        }
    },
    bulletRemove() { //run in main loop
        //remove bullet if at end cycle for that bullet
        let i = bullet.length;
        while (i--) {
            if (bullet[i].endCycle < simulation.cycle) {
                bullet[i].onEnd(i); //some bullets do stuff on end
                if (bullet[i]) {
                    Matter.Composite.remove(engine.world, bullet[i]);
                    bullet.splice(i, 1);
                } else {
                    break; //if bullet[i] doesn't exist don't complete the for loop, because the game probably reset
                }
            }
        }
        let j = body.length;
        while (j--) {
            const who = body[j];
            if (who.endCycle < simulation.cycle) {
                if (who === m.holdingTarget) m.drop();
                Matter.Composite.remove(engine.world, who);
                body.splice(j, 1);
                who.onEnd?.(j);
            }
        }
    },
    bulletDraw() {
        ctx.beginPath();
        for (let i = 0, len = bullet.length; i < len; i++) {
            if (bullet[i].isFollowingNeedle) bullet[i].followPlayer();
            let vertices = bullet[i].vertices;
            ctx.moveTo(vertices[0].x, vertices[0].y);
            for (let j = 1; j < vertices.length; j += 1) {
                ctx.lineTo(vertices[j].x, vertices[j].y);
            }
            ctx.lineTo(vertices[0].x, vertices[0].y);
        }
        ctx.fillStyle = color.bullet;
        ctx.fill();
        for (let i = 0, len = body.length; i < len; i++) {
            const who = body[i];
            if (b.isMineBlock(who)) {
                const isAutofiring = who.shots !== undefined || who.isDetonated;
                const isScanning = who.isArmed || (who.bulletType === "laser mine" && !who.isDetonated);
                const isFlashing = isScanning && who.lookFrequency > 0 && (simulation.cycle % who.lookFrequency) < 8;
                if (isAutofiring || isFlashing) {
                    ctx.beginPath();
                    ctx.arc(who.position.x, who.position.y, 4, 0, 2 * Math.PI);
                    ctx.fillStyle = "#e22";
                    ctx.fill();
                }
            }
        }
    },
    isBulletDo: false, //true while bullets, bots, and mines run their code, so mirrorBoss2 only reflects lasers the player aims
    bulletDo() {
        b.isBulletDo = true
        for (let i = 0, len = bullet.length; i < len; i++) {
            bullet[i].do();
        }
        for (let i = 0; i < body.length; i++) {
            if (body[i] && body[i].bulletType && body[i].do) body[i].do();
        }
        b.isBulletDo = false
    },
    fireProps(cd, speed, dir, me) {
        m.fireCDcycle = m.cycle + Math.floor(cd * b.fireCDscale); // cool down
        Matter.Body.setVelocity(bullet[me], {
            x: 0.5 * player.velocity.x + speed * Math.cos(dir),
            y: 0.5 * player.velocity.y + speed * Math.sin(dir)
        });
        Composite.add(engine.world, bullet[me]); //add bullet to world
    },
    shotgunCooldown(crouch = m.crouch) {
        const cycles = Math.floor(((crouch ? 73 : 56) + (crouch ? 36 : 28) * tech.shotgunExtraShots) * b.fireCDscale);
        return cycles - (tech.isShotgunRecoil && !tech.isShotgunReversed ? 0.66 * 56 * b.fireCDscale : 0);
    },
    fireCDscale: 1,
    setFireCD() {
        b.fireCDscale = tech.fireRate * tech.slowFire * tech.researchHaste * tech.slowFireDamage * tech.fastTimeFire / tech.inverseFireRate
        if (level.isSlowFireRate) b.fireCDscale *= (simulation.difficultyOptions.isStrongerConstraints) ? 3 : 2
        if (m.fieldMode === 6) b.fireCDscale *= 0.8
        if (tech.isGrabFireRate && (m.ledgeCoyote !== 0 || m.isStuckToWall)) b.fireCDscale *= 0.2
        if (tech.isFireRateForGuns) b.fireCDscale *= 1 / (1 + 0.3 * Math.max(0, b.inventory.length)) //CDscale = 1 / (1 + (0.3 * count)); // Math.pow(0.76923, Math.max(0, b.inventory.length - 1))
        if (tech.isFireMoveLock) b.fireCDscale *= 0.33
        if (tech.isFluorescence && tech.fluorescenceFireEnd > m.cycle) b.fireCDscale *= 0.25
    },
    fireAttributes(dir, rotate = true) {
        if (rotate) {
            return {
                // density: 0.0015,			//frictionAir: 0.01,			//restitution: 0,
                angle: dir,
                friction: 0.5,
                frictionAir: 0,
                dmg: 0, //damage done in addition to the damage from momentum
                classType: "bullet",
                collisionFilter: {
                    category: cat.bullet,
                    mask: cat.map | cat.body | cat.mob | cat.mobBullet | cat.mobShield
                },
                minDmgSpeed: 10,
                beforeDmg() { }, //this.endCycle = 0  //triggers despawn
                onEnd() { }
            };
        } else {
            return {
                // density: 0.0015,			//frictionAir: 0.01,			//restitution: 0,
                inertia: Infinity, //prevents rotation
                angle: dir,
                friction: 0.5,
                frictionAir: 0,
                dmg: 0, //damage done in addition to the damage from momentum
                classType: "bullet",
                collisionFilter: {
                    category: cat.bullet,
                    mask: cat.map | cat.body | cat.mob | cat.mobBullet | cat.mobShield
                },
                minDmgSpeed: 10,
                beforeDmg() { }, //this.endCycle = 0  //triggers despawn
                onEnd() { }
            };
        }
    },
    muzzleFlash(radius = 30) {
        // ctx.fillStyle = "#fb0";
        // ctx.beginPath();
        // ctx.arc(m.pos.x + 35 * Math.cos(m.angle), m.pos.y + 35 * Math.sin(m.angle), radius, 0, 2 * Math.PI);
        // ctx.fill();

        simulation.drawList.push({ //add dmg to draw queue
            x: m.pos.x + 20 * Math.cos(m.angle),
            y: m.pos.y + 20 * Math.sin(m.angle),
            radius: radius,
            color: "#fb0",
            time: 1
        });
    },
    onCollision(event) {
        const pairs = event.pairs;
        for (let i = 0, j = pairs.length; i != j; i++) {
            //map + bullet collisions
            if (pairs[i].bodyA.collisionFilter.category === cat.map && pairs[i].bodyB.collisionFilter.category === cat.bullet) {
                collideBulletStatic(pairs[i].bodyB)
            } else if (pairs[i].bodyB.collisionFilter.category === cat.map && pairs[i].bodyA.collisionFilter.category === cat.bullet) {
                collideBulletStatic(pairs[i].bodyA)
            }

            function collideBulletStatic(obj) {
                if (obj.onWallHit) obj.onWallHit();
            }
        }
    },
    explosionRange() {
        return tech.explosiveRadius * (tech.isExplosionHarm ? 1.7 : 1) * (tech.isSmallExplosion ? 0.7 : 1) * (tech.isExplodeRadio ? 1.25 : 1)
    },
    explosionKnockback(where, radius, color = "rgba(255,25,0,0.6)", reducedKnock = 1) {
        // Reuse explosion visuals and forces without damage or damaging tech effects.
        b.explosion(where, radius, color, reducedKnock, true);
    },
    explosionHostile(where, radius, color = "rgba(255,25,0,0.6)") {
        // Explosions meant to hurt the player, wave packet doesn't turn these into harmless waves.
        b.explosion(where, radius, color, 1, false, 1, true);
    },
    explosionWaveDamageScale() {
        return 0.9 * tech.explosiveRadius * (tech.isSmallExplosion ? 1.7 : 1)
    },
    explosionWave(where, radius, dmgScale = 1) { //wave packet: one isotropic wave that ends at the edge of the explosion it replaces
        if (radius <= 0) return
        const range = radius * b.explosionRange()
        windField.burst(where, range)
        const dmg = 0.0098 * radius * dmgScale * b.explosionWaveDamageScale()
        b.isoWave360Solo(
            { x: where.x, y: where.y },
            (range - 25) / 10 * Math.sqrt(tech.bulletsLastLonger), //waves start with a radius of 25 and grow by 10 each cycle
            tech.waveBeamSpeed,
            tech.isStun ? 30 : 0,
            dmg
        )
        if (tech.isBlockExplode) b.chainWaveBlocks(where, radius)
    },
    explosion(where, radius, color = "rgba(255,25,0,0.6)", reducedKnock = 1, isKnockbackOnly = false, dmgScale = 1, isHostile = false) { // typically explode is used for some bullets with .onEnd
        if (tech.isWavePacket && !isKnockbackOnly && !isHostile) {
            b.explosionWave(where, radius, dmgScale)
            return
        }
        radius *= tech.explosiveRadius

        let knock;
        let dmg = radius * 0.019 * dmgScale
        if (tech.isExplosionHarm) radius *= 1.7 //    1/sqrt(2) radius -> area
        if (tech.isSmallExplosion) {
            // color = "rgba(255,0,30,0.7)"
            radius *= 0.7
            dmg *= 1.7
        }
        let sub = Vector.sub(where, player.position);
        let dist = Vector.magnitude(sub);
        if (tech.isSmartRadius && (radius > dist - 50) && m.immuneCycle < m.cycle) radius = Math.max(dist - 50, 1)

        windField.burst(where, radius)

        if (tech.isExplodeRadio && !isKnockbackOnly) { //radiation explosion
            radius *= 1.25; //alert range
            color = "rgba(25,139,170,0.25)"
            simulation.drawList.push({ //add dmg to draw queue
                x: where.x,
                y: where.y,
                radius: radius,
                color: color,
                time: simulation.drawTime * 2
            });

            //player damage
            if (Vector.magnitude(Vector.sub(where, player.position)) < radius) {
                const DRAIN = (tech.isExplosionHarm ? 0.6 : 0.45) * (tech.isRadioactiveResistance ? 0.2 : 1)
                if (m.immuneCycle < m.cycle) m.energy -= DRAIN
                if (m.energy < 0) {
                    m.energy = 0
                    m.takeDamage((tech.isLaserPush ? 0.1 : 1) * tech.radioactiveDamage * 0.03 * (tech.isRadioactiveResistance ? 0.2 : 1) * spawn.dmgToPlayerByLevelsCleared());
                }
            }

            //mob damage and knock back with alert
            let damageScaler = 1.5; // reduce dmg for each new target to limit total AOE damage
            for (let i = 0, len = mob.length; i < len; ++i) {
                if (mob[i].alive && !mob[i].isShielded) {
                    sub = Vector.sub(where, mob[i].position);
                    dist = Vector.magnitude(sub) - mob[i].radius;
                    if (dist < radius) {
                        let mobDmg = dmg //per mob, so a shield or wall doesn't change damage to the next mob
                        if (mob[i].shield) mobDmg *= 2.5 //balancing explosion dmg to shields
                        if (Matter.Query.rayAny(map, mob[i].position, where)) mobDmg *= 0.5 //reduce damage if a wall is in the way
                        mobs.statusDoT(mob[i], mobDmg * damageScaler * 0.25, 240) //apply radiation damage status effect on direct hits
                        if (tech.isStun) mobs.statusStun(mob[i], 30)
                        mob[i].locatePlayer();
                        damageScaler *= 0.87 //reduced damage for each additional explosion target
                    }
                }
            }
        } else { //normal explosions
            if (!isKnockbackOnly) simulation.drawList.push({ //damage circle only for damaging explosions
                x: where.x,
                y: where.y,
                radius: radius,
                color: color,
                time: simulation.drawTime
            });
            const alertRange = 100 + radius * 2; //alert range
            simulation.drawList.push({ //add alert to draw queue
                x: where.x,
                y: where.y,
                radius: alertRange,
                color: "rgba(100,20,0,0.03)",
                time: simulation.drawTime
            });

            //player damage and knock back
            if (m.immuneCycle < m.cycle) {
                if (dist < radius) {
                    const harm = tech.isExplosionHarm ? 0.067 : 0.05
                    if (tech.isImmuneExplosion && m.energy > 0.05) {
                        // const mitigate = Math.min(1, Math.max(1 - m.energy * 0.5, 0))
                        if (!isKnockbackOnly) m.energy -= 0.05
                        knock = Vector.mult(Vector.normalise(sub), -0.6 * player.mass * Math.max(0, Math.min(0.15 - 0.002 * player.speed, 0.15)));
                        player.force.x = knock.x; // not +=  so crazy forces can't build up with MIRV
                        player.force.y = knock.y - 0.3; //some extra vertical kick
                    } else {
                        if (!isKnockbackOnly) m.takeDamage(harm * (tech.isLaserPush ? 0.1 : 1) * spawn.dmgToPlayerByLevelsCleared());
                        knock = Vector.mult(Vector.normalise(sub), -Math.sqrt(dmg) * player.mass * 0.013);
                        player.force.x += knock.x;
                        player.force.y += knock.y;
                    }
                } else if (dist < alertRange) {
                    knock = Vector.mult(Vector.normalise(sub), -Math.sqrt(dmg) * player.mass * 0.005);
                    player.force.x += knock.x;
                    player.force.y += knock.y;
                }
            }

            //body knock backs
            for (let i = body.length - 1; i > -1; i--) {
                if (!body[i].isNotHoldable && !body[i].isStatic) {
                    sub = Vector.sub(where, body[i].position);
                    dist = Vector.magnitude(sub);
                    if (dist < radius) {
                        knock = Vector.mult(Vector.normalise(sub), -Math.sqrt(dmg) * body[i].mass * 0.022);
                        body[i].force.x += knock.x;
                        body[i].force.y += knock.y;
                        if (!isKnockbackOnly && tech.isBlockExplode && !body[i].isInvulnerable && !body[i].isImmutable && !b.isMineBlock(body[i])) {
                            if (body[i] === m.holdingTarget) m.drop()
                            const size = 20 + 300 * Math.pow(body[i].mass, 0.25)
                            const x = body[i].position.x
                            const y = body[i].position.y
                            const onLevel = level.onLevel //prevent explosions in the next level
                            Matter.Composite.remove(engine.world, body[i]);
                            body.splice(i, 1);
                            let delay = 15 + Math.floor(18 * Math.random()) //game cycles, so it waits while paused
                            simulation.ephemera.push({
                                do() {
                                    if (m.isTimeDilated) return
                                    if (onLevel !== level.onLevel) {
                                        simulation.removeEphemera(this)
                                    } else if (--delay < 0) {
                                        simulation.removeEphemera(this)
                                        b.explosion({ x: x, y: y }, size);
                                    }
                                }
                            })
                        }
                    } else if (dist < alertRange) {
                        knock = Vector.mult(Vector.normalise(sub), -Math.sqrt(dmg) * body[i].mass * 0.011);
                        body[i].force.x += knock.x;
                        body[i].force.y += knock.y;
                    }
                }
            }

            //power up knock backs
            for (let i = 0, len = powerUp.length; i < len; ++i) {
                sub = Vector.sub(where, powerUp[i].position);
                dist = Vector.magnitude(sub);
                if (dist < radius) {
                    knock = Vector.mult(Vector.normalise(sub), -Math.sqrt(dmg) * powerUp[i].mass * 0.013);
                    powerUp[i].force.x += knock.x;
                    powerUp[i].force.y += knock.y;
                } else if (dist < alertRange) {
                    knock = Vector.mult(Vector.normalise(sub), -Math.sqrt(dmg) * powerUp[i].mass * 0.007);
                    powerUp[i].force.x += knock.x;
                    powerUp[i].force.y += knock.y;
                }
            }

            //mob damage and knock back with alert
            let damageScaler = 1.5; // reduce dmg for each new target to limit total AOE damage
            for (let i = 0, len = mob.length; i < len; ++i) {
                if (mob[i].alive && !mob[i].isShielded) {
                    sub = Vector.sub(where, mob[i].position);
                    dist = Vector.magnitude(sub) - mob[i].radius;
                    if (dist < radius) {
                        let mobDmg = dmg //per mob, so a shield or wall doesn't change damage to the next mob
                        if (mob[i].shield) mobDmg *= 1.8 //balancing explosion dmg to shields
                        if (Matter.Query.rayAny(map, mob[i].position, where)) mobDmg *= 0.5 //reduce damage if a wall is in the way
                        if (!isKnockbackOnly) mob[i].damage(mobDmg * damageScaler);
                        mob[i].locatePlayer();
                        knock = Vector.mult(Vector.normalise(sub), -Math.sqrt(mobDmg * damageScaler) * mob[i].mass * (mob[i].isBoss ? 0.003 : 0.01) * reducedKnock);
                        if (tech.isStun && !isKnockbackOnly) {
                            mobs.statusStun(mob[i], 30)
                        } else if (!mob[i].isInvulnerable) {
                            mob[i].force.x += knock.x;
                            mob[i].force.y += knock.y;
                        }
                        radius *= 0.95 //reduced range for each additional explosion target
                        damageScaler *= 0.87 //reduced damage for each additional explosion target
                    } else if (!mob[i].seePlayer.recall && dist < alertRange) {
                        mob[i].locatePlayer();
                        knock = Vector.mult(Vector.normalise(sub), -Math.sqrt(dmg * damageScaler) * mob[i].mass * (mob[i].isBoss ? 0 : 0.006 * reducedKnock));
                        if (tech.isStun && !isKnockbackOnly) {
                            mobs.statusStun(mob[i], 30)
                        } else if (!mob[i].isInvulnerable) {
                            mob[i].force.x += knock.x;
                            mob[i].force.y += knock.y;
                        }
                    }
                }
            }
        }
    },
    pulse(charge, angle = m.angle, where = m.pos, isDiffuseRay = false) {
        if (tech.isWideLaser && !isDiffuseRay) {
            charge *= 0.46
            const across = { x: -Math.sin(angle), y: Math.cos(angle) };
            for (let i = 0; i < 10; i++) {
                const origin = Vector.add(where, Vector.mult(across, (i - 4.5) * 25));
                // Do not let offset beams originate through a wall or block.
                if (!Matter.Query.rayAny(map, where, origin) && !Matter.Query.rayAny(body, where, origin)) {
                    b.pulse(charge, angle, origin, true);
                }
            }
            return;
        }
        let best;
        let explosionRadius = 5.5 * charge
        let range = 5000
        const path = [{
            x: where.x + 20 * Math.cos(angle),
            y: where.y + 20 * Math.sin(angle)
        },
        {
            x: where.x + range * Math.cos(angle),
            y: where.y + range * Math.sin(angle)
        }
        ];
        //check for collisions
        best = {
            x: null,
            y: null,
            dist2: Infinity,
            who: null,
            v1: null,
            v2: null
        };
        if (!best.who) {
            best = vertexCollision(path[0], path[1], [mob, map, body]);
            if (best.dist2 != Infinity) { //if hitting something
                path[path.length - 1] = {
                    x: best.x,
                    y: best.y
                };
            }
        }
        if (best.who) {
            const impactRadius = () => {
                const last = path.length - 1;
                return tech.laserCrit && best.who.alive && !best.who.shield && best.who.damageReduction &&
                    Vector.dot(Vector.normalise(Vector.sub(best.who.position, path[last])), Vector.normalise(Vector.sub(path[last], path[last - 1]))) > 0.999 - 0.5 / best.who.radius
                    ? explosionRadius * 2 : explosionRadius;
            };
            const reflectLaser = () => {
                if (best.who?.reflectLaser && !b.isBulletDo) best.who.reflectLaser(path[path.length - 2], best, 20) //longer than a normal laser, since a pulse is only one cycle
            }
            const impactRadii = [impactRadius()];
            reflectLaser()
            // Trace the complete path before explosions can destroy or move surfaces.
            for (let i = 0; i < (tech.isWideLaser ? 0 : Math.max(0, tech.laserReflections - 2)); i++) {
                const last = path.length - 1;
                const normal = Vector.perp(Vector.normalise(Vector.sub(best.v1, best.v2)));
                const incoming = Vector.normalise(Vector.sub(path[last], path[last - 1]));
                const reflected = Vector.sub(incoming, Vector.mult(normal, 2 * Vector.dot(incoming, normal)));
                const end = Vector.add(path[last], Vector.mult(reflected, range));
                best = vertexCollision(path[last], end, [mob, map, body], 0.0001);
                path.push(best.who ? { x: best.x, y: best.y } : end);
                if (!best.who) break;
                impactRadii.push(impactRadius());
                reflectLaser()
            }
            for (let i = 0; i < impactRadii.length; i++) {
                const where = path[i + 1];
                const radius = impactRadii[i];
                const explosionColor = () => radius > explosionRadius
                    ? `hsla(${60 + 283 * Math.random()},100%,70%,0.5)` : undefined;
                b.explosion(where, radius, explosionColor());
                const off = radius * 1.2;
                for (let j = 1; j < Math.max(1, 3 - i); j++) {
                    b.explosion({
                        x: where.x + off * (Math.random() - 0.5),
                        y: where.y + off * (Math.random() - 0.5)
                    }, radius, explosionColor());
                }
            }
        }
        //draw laser beam
        ctx.beginPath();
        ctx.moveTo(path[0].x, path[0].y);
        for (let i = 1; i < path.length; i++) ctx.lineTo(path[i].x, path[i].y);
        if (charge > 50) {
            ctx.strokeStyle = "rgba(255,0,0,0.10)"
            ctx.lineWidth = 70
            ctx.stroke();
        }
        ctx.strokeStyle = "rgba(255,0,0,0.25)"
        ctx.lineWidth = 20
        ctx.stroke();
        ctx.strokeStyle = "#f00";
        ctx.lineWidth = 4
        ctx.stroke();

        //draw little dots along the laser path
        const sub = Vector.sub(path[1], path[0])
        const mag = Vector.magnitude(sub)
        for (let i = 0, len = Math.floor(mag * 0.0005 * Math.min(200, charge)); i < len; i++) {
            const dist = Math.random()
            simulation.drawList.push({
                x: path[0].x + sub.x * dist + 10 * (Math.random() - 0.5),
                y: path[0].y + sub.y * dist + 10 * (Math.random() - 0.5),
                radius: 1.5 + 5 * Math.random(),
                color: "rgba(255,0,0,0.5)",
                time: Math.floor(9 + 25 * Math.random() * Math.random())
            });
        }
    },
    delayedExplosions(step) { //runs step(count) once per game cycle until it returns false, waits during time stop and ends on a new level
        const onLevel = level.onLevel
        let count = 0
        simulation.ephemera.push({
            do() {
                if (m.isTimeDilated) return
                if (onLevel !== level.onLevel || !step(count++)) simulation.removeEphemera(this)
            }
        })
    },
    clusterExplode(where, size) { //can occur after grenades detonate
        const sizeScale = size / 300
        b.delayedExplosions(count => {
            count += 8
            if (!(count % 10)) {
                const unit = Vector.rotate({ x: 1, y: 0 }, 6.28 * Math.random())
                const pos = Vector.add(where, Vector.mult(unit, size * (count * 0.0045 + 0.04 * Math.random())))
                if (tech.isWavePacket) {
                    b.grenadeWave(pos, 1.6 * sizeScale, 1.47 * sizeScale)
                } else {
                    b.explosion(pos, size * (0.45 + Math.random() * 0.5), `hsla(${360 * Math.random()},100%,66%,0.6)`, 0.2); //makes bullet do explosive damage at end
                }
            }
            return count < 160
        })
    },
    starburst(where, size) { //can occur after grenades detonate
        const color = `hsla(${360 * Math.random()},100%,66%,0.6)`
        const off = 6 * Math.random()
        const curl = Math.random() < 0.5 ? -1 : 1;
        const sizeScale = size / 300
        b.delayedExplosions(count => {
            count++
            if (!(count % 3)) {
                const unit = Vector.rotate({ x: 1, y: 0 }, curl * 6.28 * count / 27 + off)
                const pos = Vector.add(where, Vector.mult(unit, size * 0.7))
                if (tech.isWavePacket) {
                    b.grenadeWave(pos, 1.5 * sizeScale, 0.88 * sizeScale)
                } else {
                    b.explosion(pos, size * 0.65, color, 0.5); //makes bullet do explosive damage at end
                }
            }
            return count < 29
        })
    },
    fireFlower(where, size) { //can occur after grenades detonate
        const range = size * Math.sqrt(b.explosionRange())
        const sizeScale = size / 300
        b.delayedExplosions(count => {
            if (count === 0) {
                if (tech.isWavePacket) {
                    b.grenadeWave(where, 1.6 * sizeScale, 0.36 * sizeScale)
                } else {
                    const color = `hsla(${360 * Math.random()},100%,66%,0.6)`
                    b.explosion(where, size, color, 0.5);
                }
            }
            if (count === 8) {
                const color = `hsla(${360 * Math.random()},100%,66%,0.6)`
                for (let i = 0, len = 6; i < len; i++) {
                    const unit = Vector.rotate({ x: 1, y: 0 }, 6.28 * i / len)
                    const pos = Vector.add(where, Vector.mult(unit, 1.1 * range))
                    if (tech.isWavePacket) {
                        b.grenadeWave(pos, 1.6 * sizeScale, 0.21 * sizeScale)
                    } else {
                        b.explosion(pos, size * 0.65, color, 0.5); //makes bullet do explosive damage at end
                    }
                }
            }
            if (count === 16) {
                const color = `hsla(${360 * Math.random()},100%,66%,0.6)`
                for (let i = 0, len = 10; i < len; i++) {
                    const unit = Vector.rotate({ x: 1, y: 0 }, 6.28 * i / len)
                    const pos = Vector.add(where, Vector.mult(unit, 1.3 * range))
                    if (tech.isWavePacket) {
                        b.grenadeWave(pos, 1.5 * sizeScale, 0.17 * sizeScale)
                    } else {
                        b.explosion(pos, size * 0.5, color, 0.5); //makes bullet do explosive damage at end
                    }
                }
            }
            return count < 16
        })
    },
    grenadeEnd() {
        if (tech.isCircleExplode) {
            b.starburst(this.position, this.explodeRad)
        } else if (tech.isPetalsExplode) {
            b.fireFlower(this.position, this.explodeRad)
        } else if (tech.isClusterExplode) {
            b.clusterExplode(this.position, this.explodeRad)
        } else if (tech.isWavePacket) {
            b.wavePacketBurst(this.position, this.explodeRad)
        } else {
            b.explosion(this.position, this.explodeRad); //makes bullet do explosive damage at end
        }
        if (tech.isWavePacket && tech.isBlockExplode) b.chainWaveBlocks(this.position, this.explodeRad)
        if (tech.fragments) b.targetedNail(this.position, tech.fragments * Math.floor(2 + 1.5 * Math.random()))
    },
    grenade() {

    },
    precisionStrike(grenade) { //precision bombing: a grenade above a mob it can see drops onto it, returns that mob or null
        for (let i = 0; i < mob.length; i++) {
            if (
                !mob[i].isBadTarget &&
                !mob[i].isInvulnerable &&
                grenade.position.y < mob[i].bounds.min.y &&
                grenade.position.x > mob[i].position.x - mob[i].radius - 10 &&
                grenade.position.x < mob[i].position.x + mob[i].radius + 10 &&
                !Matter.Query.rayAny(map, grenade.position, mob[i].position) &&
                !Matter.Query.rayAny(body, grenade.position, mob[i].position)
            ) {
                ctx.strokeStyle = "#000"
                ctx.lineWidth = 30
                ctx.beginPath()
                ctx.moveTo(grenade.position.x, grenade.position.y)
                ctx.lineTo(mob[i].position.x, mob[i].position.y)
                ctx.stroke()
                Matter.Body.setPosition(grenade, mob[i].position)
                return mob[i]
            }
        }
        return null
    },
    setGrenadeMode() {
        const grenadeDefault = function (where = {
            x: m.pos.x + 30 * Math.cos(m.angle),
            y: m.pos.y + 30 * Math.sin(m.angle)
        }, angle = m.angle, size = 1) {
            const me = bullet.length;
            bullet[me] = Bodies.circle(where.x, where.y, 15, b.fireAttributes(angle, false));
            Matter.Body.setDensity(bullet[me], 0.0003);
            bullet[me].explodeRad = 300 * size + 100 * tech.isBlockExplode;
            bullet[me].onEnd = b.grenadeEnd
            bullet[me].minDmgSpeed = 1;
            bullet[me].beforeDmg = function () {
                this.endCycle = 0; //bullet ends cycle after doing damage  //this also triggers explosion
            };
            const speed = m.crouch ? 43 : 32
            Matter.Body.setVelocity(bullet[me], {
                x: 0.5 * player.velocity.x + speed * Math.cos(angle),
                y: 0.5 * player.velocity.y + speed * Math.sin(angle)
            });
            bullet[me].endCycle = simulation.cycle + Math.floor(m.crouch ? 120 : 80) * tech.bulletsLastLonger;
            bullet[me].restitution = 0.4;
            bullet[me].do = function () {
                this.force.y += this.mass * 0.0025; //extra gravity for harder arcs
            };
            Composite.add(engine.world, bullet[me]); //add bullet to world
            if (tech.grenadeBounces) { //impulse: bounce with a smaller explosion, then detonate on the next touch or 3 seconds after the last bounce
                bullet[me].restitution = 1;
                bullet[me].bouncesLeft = tech.grenadeBounces
                bullet[me].isTouching = false
                bullet[me].hitMob = null
                bullet[me].beforeDmg = function (who) {
                    if (this.bouncesLeft > 0) {
                        this.hitMob = who //bounce in do(), velocity changes don't stick inside collision events
                    } else {
                        this.endCycle = 0;
                    }
                };
                bullet[me].bounce = function (away) {
                    this.bouncesLeft--
                    if (tech.isWavePacket) {
                        const size = (0.8 * this.explodeRad) / 300
                        b.grenadeWave(this.position, 2.25 * size, 2.94 * size)
                    } else {
                        b.explosion(this.position, 0.8 * this.explodeRad) //no fireworks, fragments, or other grenade end effects
                    }
                    //kick away from what it hit so it always bounces some, capped at about 500 high
                    const speed = Vector.dot(this.velocity, away)
                    const along = Vector.sub(this.velocity, Vector.mult(away, speed))
                    Matter.Body.setVelocity(this, Vector.add(along, Vector.mult(away, Math.min(Math.max(0, speed) + 13, 26))));
                    this.endCycle = simulation.cycle + (this.bouncesLeft ? 300 : 180) //5 second backup timer between bounces
                }
                const baseDo = bullet[me].do
                bullet[me].do = function () {
                    baseDo.call(this)
                    let isTouching = false
                    let away = { x: 0, y: 0 } //points away from everything it is touching
                    if (this.hitMob) {
                        isTouching = true
                        away = Vector.normalise(Vector.sub(this.position, this.hitMob.position))
                        this.hitMob = null
                    }
                    const hits = Matter.Query.collides(this, [...map, ...body])
                    for (let i = 0; i < hits.length; i++) {
                        const who = hits[i].bodyA === this ? hits[i].bodyB : hits[i].bodyA
                        const filter = who.parent.collisionFilter
                        if ((filter.category & this.collisionFilter.mask) && (filter.mask & this.collisionFilter.category)) {
                            isTouching = true
                            const normal = hits[i].normal
                            away = Vector.add(away, Vector.dot(normal, Vector.sub(this.position, who.position)) < 0 ? Vector.neg(normal) : normal)
                        }
                    }
                    if (isTouching && !this.isTouching) { //only once per touch
                        if (this.bouncesLeft > 0) {
                            this.bounce(Vector.normalise(away))
                        } else {
                            this.endCycle = 0 //after the last bounce, explode on the next touch or 3 seconds later
                        }
                    }
                    this.isTouching = isTouching
                };
            }
            if (tech.isPrecision) {
                const baseDo = bullet[me].do
                bullet[me].do = function () {
                    baseDo.call(this)
                    if (b.precisionStrike(this)) this.endCycle = 0
                };
            }
        }
        const grenadeRPG = function (where = {
            x: m.pos.x + 30 * Math.cos(m.angle),
            y: m.pos.y + 30 * Math.sin(m.angle)
        }, angle = m.angle, size = 1) {
            const me = bullet.length;
            bullet[me] = Bodies.circle(where.x, where.y, 15, b.fireAttributes(angle, false));
            Matter.Body.setDensity(bullet[me], 0.0003);
            bullet[me].explodeRad = 300 * size + 100 * tech.isBlockExplode;
            bullet[me].onEnd = b.grenadeEnd
            bullet[me].minDmgSpeed = 1;
            bullet[me].beforeDmg = function () {
                this.endCycle = 0; //bullet ends cycle after doing damage  //this also triggers explosion
            };
            const speed = m.crouch ? 46 : 32
            Matter.Body.setVelocity(bullet[me], {
                x: 0.8 * player.velocity.x + speed * Math.cos(angle),
                y: 0.5 * player.velocity.y + speed * Math.sin(angle)
            });
            Composite.add(engine.world, bullet[me]); //add bullet to world

            bullet[me].endCycle = simulation.cycle + 70 * tech.bulletsLastLonger;
            bullet[me].frictionAir = 0.07;
            const MAG = 0.015
            bullet[me].thrust = {
                x: bullet[me].mass * MAG * Math.cos(angle),
                y: bullet[me].mass * MAG * Math.sin(angle)
            }
            bullet[me].do = function () {
                this.force.x += this.thrust.x;
                this.force.y += this.thrust.y;
                if (Matter.Query.collides(this, map).length || Matter.Query.collides(this, body).length) {
                    if (tech.isWavePacket) Matter.Body.setPosition(this, Vector.sub(this.position, this.velocity)) //keep wave packet burst out of walls
                    this.endCycle = 0; //explode if touching map or blocks
                }
            };
            if (tech.isPrecision) {
                const baseDo = bullet[me].do
                bullet[me].do = function () {
                    baseDo.call(this)
                    if (b.precisionStrike(this)) this.endCycle = 0
                };
            }
        }
        const grenadeRPGVacuum = function (where = {
            x: m.pos.x + 30 * Math.cos(m.angle),
            y: m.pos.y + 30 * Math.sin(m.angle)
        }, angle = m.angle, size = 1) {
            const me = bullet.length;
            bullet[me] = Bodies.circle(where.x, where.y, 15, b.fireAttributes(angle, false));
            Matter.Body.setDensity(bullet[me], 0.0003);
            bullet[me].explodeRad = 350 * size + Math.floor(Math.random() * 50) + tech.isBlockExplode * 100
            bullet[me].onEnd = b.grenadeEnd
            bullet[me].minDmgSpeed = 1;
            bullet[me].beforeDmg = function () {
                Matter.Body.setVelocity(this, { x: 0, y: 0 }); //keep bomb in place
                this.endCycle = 0; //bullet ends cycle after doing damage  //this also triggers explosion
            };
            const speed = m.crouch ? 46 : 32
            Matter.Body.setVelocity(bullet[me], {
                x: 0.8 * player.velocity.x + speed * Math.cos(angle),
                y: 0.5 * player.velocity.y + speed * Math.sin(angle)
            });
            Composite.add(engine.world, bullet[me]); //add bullet to world
            bullet[me].endCycle = simulation.cycle + 70 * tech.bulletsLastLonger;
            bullet[me].frictionAir = 0.07;
            bullet[me].suckCycles = 40
            const MAG = 0.015
            bullet[me].thrust = {
                x: bullet[me].mass * MAG * Math.cos(angle),
                y: bullet[me].mass * MAG * Math.sin(angle)
            }
            bullet[me].suck = function () {
                const suck = (who, radius = this.explodeRad * 3.2) => {
                    for (let i = 0, len = who.length; i < len; i++) {
                        const sub = Vector.sub(this.position, who[i].position);
                        const dist = Vector.magnitude(sub);
                        if (dist < radius && dist > 150 && !who[i].isInvulnerable && who[i] !== this && !who[i].isDarkMatter) {
                            const knock = Vector.mult(Vector.normalise(sub), (who[i].isBoss ? 0.3 : 1) * mag * who[i].mass / Math.sqrt(dist));
                            who[i].force.x += knock.x;
                            who[i].force.y += knock.y;
                        }
                    }
                }
                let mag = 0.1
                if (simulation.cycle > this.endCycle - 5) {
                    mag = -0.22
                    suck(mob, this.explodeRad * 3)
                    suck(body, this.explodeRad * 2)
                    suck(powerUp, this.explodeRad * 1.5)
                    suck(bullet, this.explodeRad * 1.5)
                    suck([player], this.explodeRad * 1.3)
                } else {
                    mag = 0.11
                    suck(mob, this.explodeRad * 3)
                    suck(body, this.explodeRad * 2)
                    suck(powerUp, this.explodeRad * 1.5)
                    suck(bullet, this.explodeRad * 1.5)
                    suck([player], this.explodeRad * 1.3)
                }

                Matter.Body.setVelocity(this, { x: 0, y: 0 }); //keep bomb in place
                //draw suck
                const radius = Math.max(1, 2.75 * this.explodeRad * (this.endCycle - simulation.cycle) / this.suckCycles)
                ctx.fillStyle = "rgba(0,0,0,0.1)";
                ctx.beginPath();
                ctx.arc(this.position.x, this.position.y, radius, 0, 2 * Math.PI);
                ctx.fill();
            }
            bullet[me].do = function () {
                if (simulation.cycle > this.endCycle - this.suckCycles) { //suck
                    this.do = this.suck
                } else if (Matter.Query.collides(this, map).length || Matter.Query.collides(this, body).length) {
                    Matter.Body.setPosition(this, Vector.sub(this.position, this.velocity)) //undo last movement
                    this.endCycle = simulation.cycle + this.suckCycles //an early impact still only sucks for suckCycles
                    this.do = this.suck
                } else {
                    this.force.x += this.thrust.x;
                    this.force.y += this.thrust.y;
                }
            };
            if (tech.isPrecision) {
                const baseDo = bullet[me].do
                bullet[me].do = function () {
                    baseDo.call(this)
                    if (b.precisionStrike(this)) this.endCycle = 0
                };
            }
        }
        const grenadeVacuum = function (where = { x: m.pos.x + 30 * Math.cos(m.angle), y: m.pos.y + 30 * Math.sin(m.angle) }, angle = m.angle, size = 1) {
            const suckCycles = 40
            const me = bullet.length;
            bullet[me] = Bodies.circle(where.x, where.y, 20, b.fireAttributes(angle, false));
            Matter.Body.setDensity(bullet[me], 0.0002);
            bullet[me].explodeRad = 350 * size + Math.floor(Math.random() * 50) + tech.isBlockExplode * 100
            bullet[me].onEnd = b.grenadeEnd
            bullet[me].beforeDmg = function () {
                Matter.Body.setVelocity(this, { x: 0, y: 0 });
                this.endCycle = 0; //bullet ends cycle after doing damage  //this also triggers explosion
            };
            bullet[me].restitution = 0.4;
            bullet[me].do = function () {
                this.force.y += this.mass * 0.0025; //extra gravity for harder arcs

                if (simulation.cycle > this.endCycle - suckCycles) { //suck
                    const suck = (who, radius) => {
                        for (let i = 0, len = who.length; i < len; i++) {
                            const sub = Vector.sub(this.position, who[i].position);
                            const dist = Vector.magnitude(sub);
                            if (dist < radius && dist > 150 && !who[i].isInvulnerable && !who[i].isDarkMatter) {
                                const knock = Vector.mult(Vector.normalise(sub), (who[i].isBoss ? 0.3 : 1) * mag * who[i].mass / Math.sqrt(Math.max(50, dist)));
                                who[i].force.x += knock.x;
                                who[i].force.y += knock.y;
                            }
                        }
                    }
                    let mag = 0.1
                    if (simulation.cycle > this.endCycle - 5) {
                        mag = -0.22
                        suck(mob, this.explodeRad * 3)
                        suck(body, this.explodeRad * 2)
                        suck(powerUp, this.explodeRad * 1.5)
                        suck(bullet, this.explodeRad * 1.5)
                        suck([player], this.explodeRad * 1.3)
                    } else {
                        mag = 0.11
                        suck(mob, this.explodeRad * 3)
                        suck(body, this.explodeRad * 2)
                        suck(powerUp, this.explodeRad * 1.5)
                        suck(bullet, this.explodeRad * 1.5)
                        suck([player], this.explodeRad * 1.3)
                    }
                    //keep bomb in place
                    Matter.Body.setVelocity(this, { x: 0, y: 0 });
                    //draw suck
                    const radius = Math.max(1, 2.75 * this.explodeRad * (this.endCycle - simulation.cycle) / suckCycles)
                    ctx.fillStyle = "rgba(0,0,0,0.1)";
                    ctx.beginPath();
                    ctx.arc(this.position.x, this.position.y, radius, 0, 2 * Math.PI);
                    ctx.fill();
                }
            };
            let speed = 35
            bullet[me].endCycle = simulation.cycle + 70 * tech.bulletsLastLonger;
            if (m.crouch) {
                speed += 9
                bullet[me].endCycle += 20;
            }
            Matter.Body.setVelocity(bullet[me], {
                x: 0.5 * player.velocity.x + speed * Math.cos(angle),
                y: 0.5 * player.velocity.y + speed * Math.sin(angle)
            });
            Composite.add(engine.world, bullet[me]); //add bullet to world

            if (tech.isPrecision) {
                const baseDo = bullet[me].do
                bullet[me].do = function () {
                    baseDo.call(this)
                    if (b.precisionStrike(this)) this.endCycle = 0
                };
            }
        }
        const grenadeNeutron = function (where = { x: m.pos.x + 30 * Math.cos(m.angle), y: m.pos.y + 30 * Math.sin(m.angle) }, angle = m.angle, size = 1) {
            const me = bullet.length;
            bullet[me] = Bodies.polygon(where.x, where.y, 10, 4, b.fireAttributes(angle, false));
            const speed = m.crouch ? 35 : 20
            Matter.Body.setVelocity(bullet[me], {
                x: 0.5 * player.velocity.x + speed * Math.cos(angle),
                y: 0.5 * player.velocity.y + speed * Math.sin(angle)
            });
            Composite.add(engine.world, bullet[me]); //add bullet to world
            Matter.Body.setDensity(bullet[me], 0.000001);
            bullet[me].endCycle = 500 + simulation.cycle;
            bullet[me].frictionAir = 0;
            bullet[me].friction = 1;
            bullet[me].frictionStatic = 1;
            bullet[me].restitution = 0;
            bullet[me].minDmgSpeed = 0;
            bullet[me].damageRadius = 100;
            bullet[me].maxDamageRadius = 450 * size + 130 * tech.isNeutronSlow //+ 150 * Math.random()
            bullet[me].radiusDecay = (0.81 + 0.15 * tech.isNeutronSlow) / tech.bulletsLastLonger
            bullet[me].stuckTo = null;
            bullet[me].stuckToRelativePosition = null;
            if (tech.isRPG) {
                const SCALE = 2
                Matter.Body.scale(bullet[me], SCALE, SCALE);
                const speed = m.crouch ? 25 : 15
                // speed = m.crouch ? 43 : 32
                Matter.Body.setVelocity(bullet[me], { x: 0.5 * player.velocity.x + speed * Math.cos(angle), y: 0.5 * player.velocity.y + speed * Math.sin(angle) });
                const MAG = 0.005
                bullet[me].thrust = { x: bullet[me].mass * MAG * Math.cos(angle), y: bullet[me].mass * MAG * Math.sin(angle) }
            }

            bullet[me].beforeDmg = function () { };
            bullet[me].stuck = function () { };
            bullet[me].stickToMob = function (who) { //stop, irradiate the mob, and move with it until it dies
                this.collisionFilter.mask = 0; //non collide with everything
                Matter.Body.setVelocity(this, { x: 0, y: 0 });
                if (tech.isRPG) this.thrust = { x: 0, y: 0 }
                this.do = this.radiationMode;
                this.stuckTo = who
                mobs.statusDoT(who, 0.6, 360) //apply radiation damage status effect on direct hits
                if (who.isVerticesChange) {
                    this.stuckToRelativePosition = { x: 0, y: 0 }
                } else { //find the relative position for when the mob is at angle zero by undoing the mobs rotation
                    this.stuckToRelativePosition = Vector.rotate(Vector.sub(this.position, who.position), -who.angle)
                }
                this.stuck = function () {
                    if (this.stuckTo && this.stuckTo.alive) {
                        const rotate = Vector.rotate(this.stuckToRelativePosition, this.stuckTo.angle) //add in the mob's new angle to the relative position vector
                        Matter.Body.setPosition(this, Vector.add(Vector.add(rotate, this.stuckTo.velocity), this.stuckTo.position))
                        Matter.Body.setVelocity(this, this.stuckTo.velocity); //so that it will move properly if it gets unstuck
                    } else {
                        this.collisionFilter.mask = cat.map | cat.body | cat.player | cat.mob; //non collide with everything but map
                        this.stuck = function () {
                            this.force.y += this.mass * 0.001;
                        }
                    }
                }
            }
            bullet[me].do = function () {
                const onCollide = () => {
                    this.collisionFilter.mask = 0; //non collide with everything
                    Matter.Body.setVelocity(this, { x: 0, y: 0 });
                    if (tech.isRPG) this.thrust = { x: 0, y: 0 }
                    this.do = this.radiationMode;
                }
                const mobCollisions = Matter.Query.collides(this, mob)
                if (mobCollisions.length) {
                    if (!mobCollisions[0].bodyA.isDarkMatter) this.stickToMob(mobCollisions[0].bodyA)
                } else {
                    const bodyCollisions = Matter.Query.collides(this, body)
                    if (bodyCollisions.length) {
                        if (!bodyCollisions[0].bodyA.isNotHoldable) {
                            onCollide()
                            this.stuckTo = bodyCollisions[0].bodyA
                            //find the relative position for when the mob is at angle zero by undoing the mobs rotation
                            this.stuckToRelativePosition = Vector.rotate(Vector.sub(this.position, this.stuckTo.position), -this.stuckTo.angle)
                        } else {
                            this.do = this.radiationMode;
                        }
                        this.stuck = function () {
                            if (this.stuckTo) {
                                const rotate = Vector.rotate(this.stuckToRelativePosition, this.stuckTo.angle) //add in the mob's new angle to the relative position vector
                                Matter.Body.setPosition(this, Vector.add(Vector.add(rotate, this.stuckTo.velocity), this.stuckTo.position))
                                // Matter.Body.setVelocity(this, this.stuckTo.velocity); //so that it will move properly if it gets unstuck
                            } else {
                                this.force.y += this.mass * 0.001;
                            }
                        }
                    } else {
                        if (Matter.Query.collides(this, map).length) {
                            onCollide()
                        } else if (this.thrust) { //if colliding with nothing, fired as a rocket
                            this.force.x += this.thrust.x;
                            this.force.y += this.thrust.y;
                        } else {
                            this.force.y += this.mass * 0.001;
                        }
                    }
                }
                if (tech.isPrecision && !this.stuckTo) {
                    const who = b.precisionStrike(this)
                    if (who) this.stickToMob(who)
                }
            }
            bullet[me].radiationMode = function () { //the do code after the bullet is stuck on something,  projects a damaging radiation field
                this.stuck(); //runs different code based on what the bullet is stuck to
                this.damageRadius = this.damageRadius * 0.85 + 0.15 * this.maxDamageRadius //smooth radius towards max
                this.maxDamageRadius -= this.radiusDecay
                if (this.damageRadius < 15) {
                    this.endCycle = 0;
                } else {
                    //aoe damage to player
                    if (Vector.magnitude(Vector.sub(player.position, this.position)) < this.damageRadius) {
                        const DRAIN = (tech.isRadioactiveResistance ? 0.0025 * 0.2 : 0.0025)
                        if (m.energy > DRAIN) {
                            if (m.immuneCycle < m.cycle) m.energy -= DRAIN
                        } else {
                            m.energy = 0;
                            m.takeDamage((tech.isRadioactiveResistance ? 0.00016 * 0.2 : 0.00016) * tech.radioactiveDamage * spawn.dmgToPlayerByLevelsCleared()) //0.00015
                        }
                    }
                    //aoe damage to mobs
                    const dmg = 0.15 * tech.radioactiveDamage
                    for (let i = 0, len = mob.length; i < len; i++) {
                        if (Vector.magnitude(Vector.sub(mob[i].position, this.position)) < this.damageRadius + mob[i].radius) {
                            const mobDmg = Matter.Query.rayAny(map, mob[i].position, this.position) ? 0.2 * dmg : dmg //reduce damage if a wall is in the way
                            mob[i].damage(mob[i].shield ? mobDmg * 3 : mobDmg);
                            mob[i].locatePlayer();
                            if (tech.isNeutronSlow && mob[i].speed > 4) {
                                Matter.Body.setVelocity(mob[i], { x: mob[i].velocity.x * 0.97, y: mob[i].velocity.y * 0.97 });
                            }
                        }
                    }
                    ctx.beginPath();
                    ctx.arc(this.position.x, this.position.y, this.damageRadius, 0, 2 * Math.PI);
                    ctx.globalCompositeOperation = "lighter"
                    ctx.fillStyle = `rgba(25,139,170,${0.2 + 0.06 * Math.random()})`;
                    ctx.fill();
                    ctx.globalCompositeOperation = "source-over"
                    if (tech.isNeutronSlow) {
                        let slow = (who, radius = this.explodeRad * 3.2) => {
                            for (let i = 0, len = who.length; i < len; i++) {
                                const sub = Vector.sub(this.position, who[i].position);
                                const dist = Vector.magnitude(sub);
                                if (dist < radius) {
                                    Matter.Body.setVelocity(who[i], { x: who[i].velocity.x * 0.975, y: who[i].velocity.y * 0.975 });
                                }
                            }
                        }
                        slow(body, this.damageRadius)
                        slow([player], this.damageRadius)
                    }
                }
            }
        }

        if (tech.isNeutronBomb) {
            b.grenade = grenadeNeutron
            if (tech.isRPG) {
                b.guns[5].do = function () { }
            } else {
                b.guns[5].do = function () {
                    if (!input.field && m.crouch) {
                        const cycles = 80
                        const speed = m.crouch ? 35 : 20 //m.crouch ? 43 : 32
                        const g = m.crouch ? 0.137 : 0.135
                        const v = {
                            x: speed * Math.cos(m.angle),
                            y: speed * Math.sin(m.angle)
                        }
                        ctx.strokeStyle = "rgba(68, 68, 68, 0.2)" //color.map
                        ctx.lineWidth = 2
                        ctx.beginPath()
                        for (let i = 1, len = 19; i < len + 1; i++) {
                            const time = cycles * i / len
                            ctx.lineTo(m.pos.x + time * v.x, m.pos.y + time * v.y + g * time * time)
                        }
                        ctx.stroke()
                    }
                }
            }
        } else if (tech.isRPG) {
            b.guns[5].do = function () { }
            if (tech.isVacuumBomb) {
                b.grenade = grenadeRPGVacuum
            } else {
                b.grenade = grenadeRPG
            }
        } else if (tech.isVacuumBomb) {
            b.grenade = grenadeVacuum
            b.guns[5].do = function () {
                if (!input.field && m.crouch) {
                    const cycles = Math.floor(m.crouch ? 50 : 30) //30
                    const speed = m.crouch ? 44 : 35
                    const v = { x: speed * Math.cos(m.angle), y: speed * Math.sin(m.angle) }
                    ctx.strokeStyle = "rgba(68, 68, 68, 0.2)" //color.map
                    ctx.lineWidth = 2
                    ctx.beginPath()
                    for (let i = 1.6, len = 19; i < len + 1; i++) {
                        const time = cycles * i / len
                        ctx.lineTo(m.pos.x + time * v.x, m.pos.y + time * v.y + 0.34 * time * time)
                    }
                    ctx.stroke()
                }
            }
        } else {
            b.grenade = grenadeDefault
            b.guns[5].do = function () {
                if (!input.field && m.crouch) {
                    const cycles = Math.floor(m.crouch ? 120 : 80) //30
                    const speed = m.crouch ? 43 : 32
                    const v = { x: speed * Math.cos(m.angle), y: speed * Math.sin(m.angle) } //m.Vy / 2 + removed to make the path less jerky
                    ctx.strokeStyle = "rgba(68, 68, 68, 0.2)" //color.map
                    ctx.lineWidth = 2
                    ctx.beginPath()
                    for (let i = 0.5, len = 19; i < len + 1; i++) {
                        const time = cycles * i / len
                        ctx.lineTo(m.pos.x + time * v.x, m.pos.y + time * v.y + 0.34 * time * time)
                    }
                    ctx.stroke()
                }
            }
        }
    },
    grapple(where, angle = m.angle, isSlack = false) {
        const me = bullet.length;
        const returnRadius = 100
        bullet[me] = Bodies.fromVertices(where.x, where.y, [{
            x: -40,
            y: 2,
            index: 0,
            isInternal: false
        }, {
            x: -40,
            y: -2,
            index: 1,
            isInternal: false
        }, {
            x: 37,
            y: -2,
            index: 2,
            isInternal: false
        }, {
            x: 40,
            y: -1,
            index: 3,
            isInternal: false
        }, {
            x: 37,
            y: 3,
            index: 4,
            isInternal: false
        }],
            {
                angle: angle,
                friction: 1,
                frictionAir: 0.4,
                thrustMag: 0.17,
                dmg: 11.2, //damage done in addition to the damage from momentum
                classType: "bullet",
                endCycle: simulation.cycle + 70,
                isGrapple: true,
                isSlowPull: false,
                isLocked: false, //after rappelling down the rope holds its length until you press up
                isSlack, //fired by the grappling hook combo, it flies and attaches without pulling until you press field, then it acts normally
                ropeLength: 0,
                drawStringControlMagnitude: 1000 + 1000 * Math.random(),
                drawStringFlip: (Math.round(Math.random()) ? 1 : -1),
                attached: false,
                anchor: null, //where the rope meets the map, set when the hook attaches
                bends: [], //map corners the rope wraps around, in order from the hook to the player
                maxBends: localSettings.isHideHUD ? 15 : 30, //the rope stops wrapping corners after this many, fewer in performance mode
                bendLength: 0, //rope length from the hook to the last bend
                lastPlayerPos: null, //where each end of the rope was last cycle, used to find the corner it swung into
                lastHookPos: null,
                lastTip: null, //where the hook's tip was last cycle, so it can't skip through thin walls
                glowColor: tech.hookNails ? "rgba(200,0,0,0.07)" : tech.isHarmReduce ? "rgba(50,100,255,0.1)" : "rgba(0,200,255,0.07)",
                collisionFilter: {
                    category: cat.bullet,
                    mask: tech.isShieldPierce ? cat.body | cat.mob | cat.mobBullet : cat.body | cat.mob | cat.mobBullet | cat.mobShield,
                },
                minDmgSpeed: 4,
                // lookFrequency: Math.floor(7 + Math.random() * 3),
                density: 0.004, //0.001 is normal for blocks,  0.004 is normal for harpoon
                drain: 0.001,
                powerUpDamage: tech.isHarpoonPowerUp && simulation.cycle - 480 < tech.harpoonPowerUpCycle,
                draw() {
                    // draw rope
                    const r = 30 * player.scale
                    const where = { x: m.pos.x + r * Math.cos(m.angle), y: m.pos.y + r * Math.sin(m.angle) }
                    const isLive = tech.isGroundWire && (m.onGround || this.attached) && m.energy >= 0.1 //ground wire, the rope is grounded through the player or the map
                    if (isLive) this.shockWire(where)
                    const sub = Vector.sub(where, this.vertices[0])
                    ctx.strokeStyle = "#000" // "#0ce"
                    ctx.lineWidth = 0.5
                    ctx.beginPath();
                    ctx.moveTo(where.x, where.y);
                    if (this.attached || this.bends.length) {
                        for (let i = this.bends.length - 1; i > -1; i--) ctx.lineTo(this.bends[i].x, this.bends[i].y)
                        ctx.lineTo(this.vertices[0].x, this.vertices[0].y)
                    } else {
                        const long = Math.max(Vector.magnitude(sub), 60)
                        const perpendicular = Vector.mult(Vector.normalise(Vector.perp(sub)), this.drawStringFlip * Math.min(0.7 * long, 10 + this.drawStringControlMagnitude / (10 + Vector.magnitude(sub))))
                        const controlPoint = Vector.add(Vector.add(where, Vector.mult(sub, -0.5)), perpendicular)
                        ctx.quadraticCurveTo(controlPoint.x, controlPoint.y, this.vertices[0].x, this.vertices[0].y)
                    }
                    // ctx.lineTo(this.vertices[0].x, this.vertices[0].y);
                    // ctx.stroke();
                    ctx.strokeStyle = isLive ? "rgba(255,0,255,0.12)" : this.glowColor // "#0ce"
                    ctx.lineWidth = 10
                    ctx.stroke();
                    ctx.strokeStyle = "#000" // "#0ce"
                    ctx.lineWidth = 0.5
                    ctx.stroke();

                    if (this.powerUpDamage) {
                        ctx.beginPath();
                        ctx.moveTo(this.vertices[0].x, this.vertices[0].y);
                        ctx.lineTo(this.vertices[1].x, this.vertices[1].y);
                        ctx.lineTo(this.vertices[2].x, this.vertices[2].y);
                        ctx.lineTo(this.vertices[3].x, this.vertices[3].y);
                        ctx.lineTo(this.vertices[4].x, this.vertices[4].y);
                        ctx.lineJoin = "miter"
                        ctx.miterLimit = 30;
                        ctx.lineWidth = 25;
                        ctx.strokeStyle = "rgba(0,255,255,0.4)";
                        ctx.stroke();
                        ctx.lineWidth = 8;
                        ctx.strokeStyle = "rgb(0,255,255)";
                        ctx.stroke();
                        ctx.lineJoin = "round"
                        ctx.miterLimit = 5
                        ctx.fillStyle = "#000"
                        ctx.fill();
                    }
                    //draw hook
                    ctx.beginPath();
                    ctx.lineTo(this.vertices[0].x, this.vertices[0].y);
                    const spike = Vector.add(this.vertices[3], Vector.mult(Vector.sub(this.vertices[3], this.vertices[2]), 2))
                    ctx.moveTo(this.vertices[2].x, this.vertices[2].y);
                    ctx.lineTo(spike.x, spike.y);
                    ctx.lineTo(this.vertices[1].x, this.vertices[1].y);
                    ctx.fillStyle = '#000'
                    ctx.fill();
                },
                beforeDmg(who) {
                    if (tech.isShieldPierce && who.isShielded) { //disable shields
                        who.isShielded = false
                        simulation.nextStep(() => { who.isShielded = true });
                    }
                    if (m.fieldCDcycle < m.cycle + 30) m.fieldCDcycle = m.cycle + 30  //extra long cooldown on hitting mobs
                    if (tech.hookNails) {
                        // if (m.immuneCycle < m.cycle + m.collisionImmuneCycles) m.immuneCycle = m.cycle + 5; //player is immune to damage for 5 cycles
                        // b.explosion(this.position, 300 + 150 * Math.random()); //makes bullet do explosive damage at end
                        b.targetedNail(this.position, tech.hookNails)
                        const ANGLE = 2 * Math.PI * Math.random() //make a few random ones
                        for (let i = 0; i < 4; i++) b.nail(this.position, { x: 10.5 * Math.cos(ANGLE), y: 10.5 * Math.sin(ANGLE) }, 1.2)
                    }
                    // if (this.powerUpDamage) this.density = 2 * 0.004 //double damage after pick up power up for 8 seconds


                    if (tech.isHarpoonPowerUp && simulation.cycle - 480 < tech.harpoonPowerUpCycle) {
                        Matter.Body.setDensity(this, 1.8 * 0.004); //+90% damage after pick up power up for 8 seconds
                    } else if (tech.isHarpoonFullHealth && who.health === 1) {
                        Matter.Body.setDensity(this, 2.11 * 0.004); //+90% damage if mob has full health do
                        simulation.ephemera.push({
                            count: 3, //cycles before it self removes
                            vertices: this.vertices,
                            do() {
                                this.count--
                                if (this.count < 0) simulation.removeEphemera(this)

                                ctx.beginPath();
                                ctx.moveTo(this.vertices[0].x, this.vertices[0].y);
                                for (let j = 1, len = this.vertices.length; j < len; j += 1) ctx.lineTo(this.vertices[j].x, this.vertices[j].y);
                                ctx.lineTo(this.vertices[0].x, this.vertices[0].y);
                                ctx.lineJoin = "miter"
                                ctx.miterLimit = 20;
                                ctx.lineWidth = 40;
                                ctx.strokeStyle = "rgba(255,0,100,0.35)";
                                ctx.stroke();
                                ctx.lineWidth = 10;
                                ctx.strokeStyle = `#f07`;
                                ctx.stroke();
                                ctx.lineJoin = "round"
                                ctx.miterLimit = 5
                                ctx.fillStyle = "#000"
                                ctx.fill();
                            },
                        })
                    }


                    this.retract()
                },
                shockWire(start) { //ground wire, stun and damage mobs touching the rope
                    const points = [start]
                    for (let i = this.bends.length - 1; i > -1; i--) points.push(this.bends[i])
                    points.push(this.vertices[0])
                    for (let i = 0; i < mob.length; i++) {
                        const who = mob[i]
                        if (!who.alive || who.groundWireCycle > simulation.cycle) continue
                        for (let j = 1; j < points.length; j++) {
                            //closest point on this part of the rope to the mob
                            const seg = Vector.sub(points[j], points[j - 1])
                            const len2 = Vector.magnitudeSquared(seg)
                            const t = len2 ? Math.min(1, Math.max(0, Vector.dot(Vector.sub(who.position, points[j - 1]), seg) / len2)) : 0
                            const touch = Vector.add(points[j - 1], Vector.mult(seg, t))
                            const reach = who.radius + 5
                            if (Vector.magnitudeSquared(Vector.sub(touch, who.position)) < reach * reach) {
                                const scale = Math.max(0.05, Math.min(1, (simulation.cycle - tech.groundWireCycle) / 60)) //less damage and energy if the wire zapped anything in the last second, down to 1/20
                                if (m.energy < 0.1 * scale) return //a full zap uses 10 energy
                                m.energy -= 0.1 * scale
                                who.groundWireCycle = simulation.cycle + 60 //each mob can be shocked once a second
                                tech.groundWireCycle = simulation.cycle
                                const dmg = 27 * scale //about half a second of plasma torch
                                who.damage(dmg);
                                mobs.statusStun(who, 30)
                                simulation.ephemera.push({
                                    count: 10, //cycles before it self removes
                                    do() {
                                        this.count--
                                        if (this.count < 0) {
                                            simulation.removeEphemera(this)
                                            return
                                        }
                                        //a few jagged bolts from the rope across the mob, sparking out past its edge, redrawn each cycle so they flicker
                                        ctx.beginPath();
                                        for (let k = 0; k < 3; k++) {
                                            const corner = who.vertices[Math.floor(Math.random() * who.vertices.length)]
                                            const end = Vector.add(who.position, Vector.mult(Vector.sub(corner, who.position), 1.3 + 0.7 * Math.random()))
                                            const step = Vector.mult(Vector.sub(end, touch), 1 / 4)
                                            const jitter = 0.4 * who.radius + 10
                                            let x = touch.x
                                            let y = touch.y
                                            ctx.moveTo(x, y);
                                            for (let n = 0; n < 3; n++) {
                                                x += step.x + jitter * (Math.random() - 0.5)
                                                y += step.y + jitter * (Math.random() - 0.5)
                                                ctx.lineTo(x, y);
                                            }
                                            ctx.lineTo(end.x, end.y);
                                        }
                                        const fade = (this.count + 1) / 10
                                        ctx.strokeStyle = `rgba(255,0,255,${0.3 * fade})`
                                        ctx.lineWidth = 9
                                        ctx.stroke();
                                        ctx.strokeStyle = `rgba(255,0,255,${fade})`
                                        ctx.lineWidth = 2
                                        ctx.stroke();
                                    },
                                })
                                break
                            }
                        }
                    }
                },
                caughtPowerUp: null,
                dropCaughtPowerUp() {
                    if (this.caughtPowerUp) {
                        this.caughtPowerUp.collisionFilter.category = cat.powerUp
                        this.caughtPowerUp.collisionFilter.mask = cat.map | cat.powerUp
                        this.caughtPowerUp = null
                    }
                },
                onClear() {
                    this.dropCaughtPowerUp()
                    this.pickUpTarget = null
                },
                onEnd() {
                    if (this.caughtPowerUp && powerUps.canCollect(this.caughtPowerUp) && !simulation.isChoosing && (this.caughtPowerUp.name !== "heal" || m.health !== m.maxHealth || tech.isOverHeal)) {
                        let index = null //find index
                        for (let i = 0, len = powerUp.length; i < len; ++i) {
                            if (powerUp[i] === this.caughtPowerUp) index = i
                        }
                        if (index !== null && !simulation.paused) {
                            powerUps.onPickUp(this.caughtPowerUp);
                            this.caughtPowerUp.effect();
                            Matter.Composite.remove(engine.world, this.caughtPowerUp);
                            powerUp.splice(index, 1);
                            if (tech.isHarpoonPowerUp) tech.harpoonPowerUpCycle = simulation.cycle
                        } else {
                            this.dropCaughtPowerUp()
                        }
                    } else {
                        this.dropCaughtPowerUp()
                    }
                },
                retract() {
                    this.attached = false
                    this.bends = [] //the hook flies straight back
                    this.do = this.returnToPlayer
                    this.endCycle = simulation.cycle + 60
                    Matter.Body.setDensity(this, 0.0005); //reduce density on return
                    if (this.angularSpeed < 0.5) this.torque += this.inertia * 0.001 * (Math.random() - 0.5) //(Math.round(Math.random()) ? 1 : -1)
                    this.collisionFilter.mask = 0//cat.map | cat.mob | cat.mobBullet | cat.mobShield // | cat.body
                    //recoil on pulling grapple back
                    // if (this.pickUpTarget.mass) console.log(this.pickUpTarget.mass)
                    const mag = this.pickUpTarget ? Math.min(5, Math.max(this.pickUpTarget.mass, 0.5)) : 0.5
                    const unit = Vector.normalise(Vector.sub(this.position, m.pos))
                    const momentum = Vector.mult(unit, mag * (m.crouch ? 0.1 : 0.2))
                    player.force.x += momentum.x
                    player.force.y += momentum.y
                },
                returnToPlayer() {
                    let totalMomentum
                    // if (m.fieldCDcycle < m.cycle + 5) m.fieldCDcycle = m.cycle + 5
                    if (Vector.magnitude(Vector.sub(this.position, m.pos)) < returnRadius) { //near player
                        this.endCycle = 0;

                        //recoil on catching grapple
                        // const momentum = Vector.mult(Vector.sub(this.velocity, player.velocity), (m.crouch ? 0.0001 : 0.0002))
                        const unit = Vector.normalise(Vector.sub(this.velocity, player.velocity))
                        const momentum = Vector.mult(unit, (m.crouch ? 0.0001 : 0.0002))
                        player.force.x += momentum.x
                        player.force.y += momentum.y
                        if (this.pickUpTarget) {
                            if (tech.isReel && this.blockDist > 15) {
                                const regen = 0.00125 * Math.min(this.blockDist, 800) * level.isReducedRegen //max 1 energy (+100)
                                m.addEnergy(regen)
                                for (let i = 0; i < 2; i++)simulation.energyGenGraphic()
                            }
                            m.holdingTarget = this.pickUpTarget
                            // give block to player after it returns
                            m.isHolding = true;
                            //conserve momentum when player mass changes
                            const blockMass = Math.min(5, this.pickUpTarget.mass)
                            const grappleMomentum = Vector.mult(Vector.normalise(this.velocity), 15 * blockMass)
                            const playerMomentum = Vector.mult(player.velocity, player.mass)
                            totalMomentum = Vector.add(playerMomentum, grappleMomentum)
                            Matter.Body.setVelocity(player, Vector.mult(totalMomentum, 1 / (m.defaultMass + blockMass)));

                            m.definePlayerMass(m.holdingMass(this.pickUpTarget))
                            //make block collide with nothing
                            m.holdingTarget.collisionFilter.category = 0;
                            m.holdingTarget.collisionFilter.mask = 0;
                            this.pickUpTarget = null
                        }
                    } else {
                        if (m.energy > this.drain) m.energy -= this.drain
                        const sub = Vector.sub(this.position, m.pos)
                        const rangeScale = 1 + 0.000003 * Vector.magnitude(sub)  //return faster when far from player
                        const returnForce = Vector.mult(Vector.normalise(sub), rangeScale * this.thrustMag * this.mass)
                        this.force.x -= returnForce.x
                        this.force.y -= returnForce.y
                        this.grabPowerUp()
                        this.grabBlocks()
                    }
                    this.draw();
                },
                pickUpTarget: null,
                grabBlocks() {
                    if (this.pickUpTarget) { //if always attached to a block
                        //position block on hook
                        Matter.Body.setPosition(this.pickUpTarget, Vector.add(this.vertices[2], this.velocity))
                        Matter.Body.setVelocity(this.pickUpTarget, { x: 0, y: 0 })
                    } else {
                        const blocks = Matter.Query.collides(this, body)
                        if (blocks.length) {
                            for (let i = 0; i < blocks.length; i++) {
                                if (blocks[i].bodyA.classType === "body" && !blocks[i].bodyA.isNotHoldable && blocks[i].bodyA.mass < 40) {
                                    this.retract()
                                    if (tech.hookNails && !blocks[i].bodyA.isInvulnerable && !blocks[i].bodyA.isImmutable) {
                                        if (b.isMineBlock(blocks[i].bodyA)) { //mines fire their payload instead of being shredded
                                            blocks[i].bodyA.detonate()
                                            break
                                        }
                                        b.targetedNail(this.position, 3 * tech.hookNails)
                                        for (let j = 0; j < 13; j++) { //make a few random ones
                                            const ANGLE = 2 * Math.PI * Math.random()
                                            b.nail(this.position, { x: 10.5 * Math.cos(ANGLE), y: 10.5 * Math.sin(ANGLE) }, 1.2)
                                        }

                                        const blockVertices = blocks[i].bodyA.vertices
                                        Composite.remove(engine.world, blocks[i].bodyA)
                                        body.splice(body.indexOf(blocks[i].bodyA), 1)
                                        //animate the block fading away
                                        simulation.ephemera.push({
                                            count: 25, //cycles before it self removes
                                            do() {
                                                this.count--
                                                if (this.count < 0) simulation.removeEphemera(this)
                                                ctx.beginPath();
                                                ctx.moveTo(blockVertices[0].x, blockVertices[0].y);
                                                for (let j = 1; j < blockVertices.length; j++) ctx.lineTo(blockVertices[j].x, blockVertices[j].y);
                                                ctx.lineTo(blockVertices[0].x, blockVertices[0].y);
                                                ctx.lineWidth = 2;
                                                ctx.strokeStyle = `rgba(0,0,0,${this.count / 25})`
                                                ctx.stroke();
                                            },
                                        })
                                    } else {
                                        this.pickUpTarget = blocks[i].bodyA
                                        this.blockDist = Vector.magnitude(Vector.sub(this.pickUpTarget.position, m.pos))
                                    }
                                    break //one block per hook
                                }
                            }
                        }
                    }
                },
                grabPowerUp() { //grab power ups near the tip of the harpoon
                    if (this.caughtPowerUp) {
                        Matter.Body.setPosition(this.caughtPowerUp, Vector.add(this.vertices[2], this.velocity))
                        Matter.Body.setVelocity(this.caughtPowerUp, { x: 0, y: 0 })
                    } else {
                        for (let i = 0, len = powerUp.length; i < len; ++i) {
                            if (!powerUps.canCollect(powerUp[i]) || (tech.isEnergyNoAmmo && powerUp[i].name === "ammo")) continue
                            const radius = powerUp[i].circleRadius + 50
                            if (Vector.magnitudeSquared(Vector.sub(this.vertices[2], powerUp[i].position)) < radius * radius) {
                                if (powerUp[i].name !== "heal" || m.health !== m.maxHealth || tech.isOverHeal) {
                                    this.caughtPowerUp = powerUp[i]
                                    Matter.Body.setVelocity(powerUp[i], { x: 0, y: 0 })
                                    Matter.Body.setPosition(powerUp[i], this.vertices[2])
                                    powerUp[i].collisionFilter.category = 0
                                    powerUp[i].collisionFilter.mask = 0
                                    this.thrustMag *= 0.6
                                    this.endCycle += 0.5 //it pulls back slower, so this prevents it from ending early
                                    // this.retract()
                                    break //just pull 1 power up if possible
                                }
                            }
                        }
                    }
                    m.grabPowerUp();
                },
                holdRope(toPivot) { //after rappelling, the rope stays the length you let it out to and you swing on it
                    const along = Vector.normalise(toPivot)
                    const stretch = Vector.magnitude(toPivot) - Math.max(this.ropeLength - this.bendLength, 30)
                    if (stretch > 0) { //the rope is tight: stop moving away from the hook and pull back to the rope's length
                        const alongSpeed = Vector.dot(player.velocity, along)
                        const goal = Math.max(alongSpeed, Math.min(0.3 * stretch, 10))
                        Matter.Body.setVelocity(player, Vector.add(player.velocity, Vector.mult(along, goal - alongSpeed)))
                    }
                    this.pump(along, 30) //nothing slows a hanging swing, so only push while slower than 30 or it builds forever
                },
                pump(along, maxSpeed) { //left and right push you around the hook, right is rightward when you hang below it and downward when you're left of it
                    if (input.right === input.left || m.onGround) return
                    const around = Vector.mult(Vector.perp(along), input.right ? 1 : -1)
                    if (Vector.dot(player.velocity, around) > maxSpeed) return
                    player.force.x += around.x * 0.032 //about twice as strong as normal air control
                    player.force.y += around.y * 0.032
                },
                wrapRope() { //bend the rope around map corners between the hook and the player, while the hook flies and after it attaches
                    const hookEnd = this.attached ? this.anchor : this.vertices[0]
                    if (Matter.Query.point(map, m.pos).length || Matter.Query.point(map, hookEnd).length) return //an end is inside the map, so there's no sensible way to wrap
                    //unwrap when the rope swings back past a corner, at the player's end and at the hook's end
                    while (this.bends.length) {
                        const bend = this.bends[this.bends.length - 1]
                        const before = this.bends.length > 1 ? this.bends[this.bends.length - 2] : hookEnd
                        if (Vector.cross(Vector.sub(bend, before), Vector.sub(m.pos, bend)) * bend.side > 0) break
                        this.bends.pop()
                    }
                    while (this.bends.length) {
                        const bend = this.bends[0]
                        const after = this.bends.length > 1 ? this.bends[1] : m.pos
                        if (Vector.cross(Vector.sub(bend, hookEnd), Vector.sub(after, bend)) * bend.side > 0) break
                        this.bends.shift()
                    }
                    //wrap around the corners each end swung into
                    const isPlayerEndClear = this.wrapEnd(m.pos, this.lastPlayerPos, hookEnd, false)
                    const isHookEndClear = this.wrapEnd(hookEnd, this.lastHookPos, m.pos, true)
                    //if the rope is still inside the map it's unclear which way it got there, so guess
                    if (!isPlayerEndClear) this.wrapEnd(m.pos, null, hookEnd, false)
                    if (!isHookEndClear) this.wrapEnd(hookEnd, null, m.pos, true)
                    this.lastPlayerPos = { x: m.pos.x, y: m.pos.y }
                    this.lastHookPos = { x: hookEnd.x, y: hookEnd.y }
                    this.bendLength = 0
                    for (let i = 0; i < this.bends.length; i++) this.bendLength += Vector.magnitude(Vector.sub(this.bends[i], i ? this.bends[i - 1] : hookEnd))
                },
                wrapEnd(end, from, otherEnd, isHookEnd) { //wrap the rope between one end and its nearest bend, "from" is where that end was last cycle, returns true if that part of the rope ends up clear
                    for (let i = 0; i < 3 && this.bends.length < this.maxBends; i++) { //a few times if it moved fast
                        const pivot = this.bends.length ? this.bends[isHookEnd ? 0 : this.bends.length - 1] : otherEnd
                        const hit = vertexCollision(pivot, end, [map])
                        if (!hit.who) return true
                        const bend = this.findCorner(pivot, from, end, hit.who)
                        if (!bend) return false
                        if (isHookEnd) {
                            bend.side *= -1 //sides are measured going from the hook to the player
                            this.bends.unshift(bend)
                        } else {
                            this.bends.push(bend)
                        }
                        if (from) from = Vector.add(bend, Vector.mult(Vector.normalise(Vector.sub(bend, pivot)), Vector.magnitude(Vector.sub(end, bend)))) //past the new bend the rope used to point straight on
                    }
                    return false
                },
                findCorner(pivot, from, end, blocker) { //the map corner the rope caught as its end swung around the pivot from "from" to "end"
                    const toEnd = Vector.sub(end, pivot)
                    const angleTo = (where) => { //angle from the rope to where
                        const v = Vector.sub(where, pivot)
                        return Math.atan2(Vector.cross(toEnd, v), Vector.dot(toEnd, v))
                    }
                    const outOf = (vertices, j) => { //the direction pointing out of the map from this corner
                        const len = vertices.length
                        return Vector.normalise(Vector.add(Vector.normalise(Vector.sub(vertices[j], vertices[(j + len - 1) % len])), Vector.normalise(Vector.sub(vertices[j], vertices[(j + 1) % len]))))
                    }
                    const isBuried = (vertices, j) => Matter.Query.point(map, Vector.add(vertices[j], Vector.mult(outOf(vertices, j), 4))).length > 0 //inside another overlapping piece of map
                    const skip2 = pivot.side ? 100 : 0 //when the pivot is a bend, skip the corner it already wraps around
                    let best = null
                    if (from) { //the first corner the rope swept into
                        const fromAngle = angleTo(from)
                        if (!fromAngle) return null
                        const reach2 = Math.max(Vector.magnitudeSquared(toEnd), Vector.magnitudeSquared(Vector.sub(from, pivot)))
                        const pad = 50
                        const minX = Math.min(pivot.x, from.x, end.x) - pad
                        const maxX = Math.max(pivot.x, from.x, end.x) + pad
                        const minY = Math.min(pivot.y, from.y, end.y) - pad
                        const maxY = Math.max(pivot.y, from.y, end.y) + pad
                        for (let i = 0; i < map.length; i++) {
                            const bounds = map[i].bounds
                            if (bounds.max.x < minX || bounds.min.x > maxX || bounds.max.y < minY || bounds.min.y > maxY) continue
                            const vertices = map[i].vertices
                            for (let j = 0; j < vertices.length; j++) {
                                const dist2 = Vector.magnitudeSquared(Vector.sub(vertices[j], pivot))
                                if (dist2 < skip2 || dist2 > reach2) continue //skip the corner a bend already wraps, and corners past the end
                                const angle = angleTo(vertices[j])
                                if (angle * fromAngle <= 0 || Math.abs(angle) > Math.abs(fromAngle)) continue //the rope didn't swing past it
                                if ((!best || Math.abs(angle) > Math.abs(best.angle)) && !isBuried(vertices, j)) best = { vertices, j, angle }
                            }
                        }
                    } else { //go around whichever side of the map in the way bends the rope less
                        const vertices = blocker.vertices
                        let most = null, least = null
                        for (let j = 0; j < vertices.length; j++) {
                            if (Vector.magnitudeSquared(Vector.sub(vertices[j], pivot)) < skip2 || isBuried(vertices, j)) continue
                            if (vertexCollision(pivot, Vector.add(vertices[j], Vector.mult(outOf(vertices, j), 4)), [map]).who) continue //the rope can't reach this corner
                            const angle = angleTo(vertices[j])
                            if (!most || angle > most.angle) most = { vertices, j, angle }
                            if (!least || angle < least.angle) least = { vertices, j, angle }
                        }
                        if (most) best = most.angle < -least.angle ? most : least
                    }
                    if (!best) return null
                    //sit just outside the corner so the rope doesn't catch on its own edges
                    const corner = best.vertices[best.j]
                    const out = outOf(best.vertices, best.j)
                    const bend = Vector.add(corner, Vector.mult(out, 4))
                    if (vertexCollision(pivot, bend, [map]).who) return null //the rope can't reach it without going through the map
                    bend.side = best.angle > 0 ? -1 : 1 //which way the rope turns at this corner
                    bend.pull = Vector.add(corner, Vector.mult(out, 30)) //pull the player a body width outside the corner so they don't snag on it
                    return bend
                },
                do() {
                    if (input.field) this.isSlack = false //pressing field makes a slack hook act normally
                    if (input.field || this.isSlack) {
                        if (input.field && m.fieldCDcycle < m.cycle + 5) m.fieldCDcycle = m.cycle + 5 //a slack hook doesn't hold the field cooldown, so energy regens normally
                        this.grabBlocks()
                        this.grabPowerUp()
                    } else {
                        this.retract()
                    }
                    const isFlying = (input.field || this.isSlack) && this.do !== this.returnToPlayer //not retracted this cycle by letting go or grabbing a block
                    //don't skip through thin walls, if the tip passed through the map since last cycle put it back where it hit
                    if (isFlying) {
                        const tip = this.vertices[2]
                        const hit = vertexCollision(this.lastTip || m.pos, tip, [map])
                        if (hit.who) Matter.Body.setPosition(this, Vector.add(this.position, Vector.add(Vector.sub(hit, tip), { x: 70 * Math.cos(this.angle), y: 70 * Math.sin(this.angle) }))) //after backing out 20 below it sits 50 deep, about where hooks used to land
                        this.lastTip = { x: this.vertices[2].x, y: this.vertices[2].y }
                    }
                    //grappling hook
                    if (isFlying && Matter.Query.collides(this, map).length) {
                        Matter.Body.setPosition(this, Vector.add(this.position, { x: -20 * Math.cos(this.angle), y: -20 * Math.sin(this.angle) }))
                        if (Matter.Query.collides(this, map).length) {
                            if (tech.hookNails) {
                                b.targetedNail(this.position, tech.hookNails)
                                const ANGLE = 2 * Math.PI * Math.random() //make a few random ones
                                for (let i = 0; i < 4; i++) b.nail(this.position, { x: 10.5 * Math.cos(ANGLE), y: 10.5 * Math.sin(ANGLE) }, 1.2)

                            }
                            this.attached = true
                            //the rope meets the map where the hook went in, found by tracing back along the hook from its tip, or from the player if that starts inside the map
                            const dir = { x: Math.cos(this.angle), y: Math.sin(this.angle) }
                            let traceStart = Vector.sub(this.vertices[2], Vector.mult(dir, 150))
                            if (Matter.Query.point(map, traceStart).length) traceStart = m.pos
                            const surface = vertexCollision(traceStart, this.vertices[2], [map])
                            if (surface.who) {
                                let normal = Vector.normalise(Vector.perp(Vector.sub(surface.v2, surface.v1)))
                                if (Vector.dot(normal, Vector.sub(traceStart, surface)) < 0) normal = Vector.neg(normal) //point out of the map
                                this.anchor = Vector.add(surface, Vector.mult(normal, 3))
                            } else {
                                this.anchor = { x: this.vertices[0].x, y: this.vertices[0].y }
                            }
                            this.lastHookPos = this.anchor //the hook end jumps from the hook to the anchor, that isn't a swing
                            this.wrapRope()
                            Matter.Body.setVelocity(this, { x: 0, y: 0 });
                            Matter.Sleeping.set(this, true)
                            this.endCycle = simulation.cycle + 5
                            this.do = () => {
                                if (input.field) this.isSlack = false //pressing field pulls you along a slack line
                                if (input.field && m.fieldCDcycle < m.cycle + 5) m.fieldCDcycle = m.cycle + 5
                                this.grabPowerUp()
                                this.wrapRope()

                                //between player nose and the grapple, or the last corner the rope wraps around
                                const sub = Vector.sub(this.bends.length ? this.bends[this.bends.length - 1].pull : this.vertices[0], { x: m.pos.x + 30 * Math.cos(m.angle), y: m.pos.y + 30 * Math.sin(m.angle) })
                                let dist = Vector.magnitude(sub) + this.bendLength
                                //the rope itself, from the player to the hook or to the last corner it wraps around
                                const toPivot = Vector.sub(this.bends.length ? this.bends[this.bends.length - 1] : this.anchor, m.pos)
                                if (input.field) {
                                    this.endCycle = simulation.cycle + 10
                                    if (input.down) { //down
                                        this.isLocked = true //let go of down and the rope stays as long as you let it out
                                        dist = 0
                                        m.addGravity(6.6); //adjust this to control fall rate while hooked and pressing down
                                    } else if (input.up) {
                                        this.isLocked = false //back to reeling in
                                        this.isSlowPull = false
                                        m.addGravity(-1); //float up while hooked and pressing up
                                    }
                                    if (m.energy < this.drain) this.isSlowPull = true
                                    if (this.isLocked && !input.down) {
                                        this.holdRope(toPivot)
                                    } else {
                                        //high friction along the rope keeps the pull tight, low friction sideways lets you swing, orbit, and let go to fling
                                        const along = Vector.normalise(sub)
                                        const alongSpeed = Vector.dot(player.velocity, along)
                                        const sideways = Vector.sub(player.velocity, Vector.mult(along, alongSpeed))
                                        const range = Math.min(Math.max(100, dist), 700)
                                        const alongDrag = 1 - 30 / range - 0.1 * (player.speed > 66)
                                        const sidewaysDrag = 1 - 6 / range - 0.1 * (player.speed > 66) //more friction up close so you don't orbit the hook forever
                                        Matter.Body.setVelocity(player, Vector.add(Vector.mult(along, alongSpeed * alongDrag), Vector.mult(sideways, sidewaysDrag)));
                                        const pull = Vector.mult(along, 0.0004 * Math.min(Math.max(15, dist), this.isSlowPull ? 70 : 200))
                                        this.pump(along, Infinity) //the sideways friction above keeps this from building forever
                                        //friction on all your speed, so swinging died out fast
                                        // const drag = 1 - 30 / Math.min(Math.max(100, dist), 700) - 0.1 * (player.speed > 66)
                                        // Matter.Body.setVelocity(player, { x: player.velocity.x * drag, y: player.velocity.y * drag });
                                        //original pulling force with high friction and very linear pull
                                        // Matter.Body.setVelocity(player, { x: player.velocity.x * 0.85, y: player.velocity.y * 0.85 });
                                        // const pull = Vector.mult(Vector.normalise(sub), 0.0008 * Math.min(Math.max(15, dist), this.isSlowPull ? 100 : 200))

                                        player.force.x += pull.x
                                        player.force.y += pull.y
                                        if (dist > 500) m.energy -= this.drain
                                        this.ropeLength = Vector.magnitude(toPivot) + this.bendLength //how long the rope is, for when it gets locked
                                    }
                                } else if (this.isSlack) { //the line stays attached and you can walk around freely
                                    this.endCycle = simulation.cycle + 10
                                } else { //letting go while pulled brings the hook back
                                    Matter.Sleeping.set(this, false)
                                    this.retract()
                                }
                                this.draw();
                            }
                        }
                    }
                    if (isFlying && !this.attached) this.wrapRope() //still flying, and not inside the map
                    this.force.x += this.thrustMag * this.mass * Math.cos(this.angle);
                    this.force.y += this.thrustMag * this.mass * Math.sin(this.angle);
                    this.draw()
                },
            });
        Composite.add(engine.world, bullet[me]); //add bullet to world
        Matter.Body.setVelocity(bullet[me], player.velocity); //set velocity in direction of player
    },
    harpoonShape(harpoonSize = 1) { //vertices for a harpoon, rebar, or maul, pointing right
        let shape
        if (tech.isRebar || tech.isMaul) {
            const long = tech.isMaul ? 32 : 65
            const tall = tech.isMaul ? 25 : 5
            shape = [{
                x: -long * harpoonSize,
                y: tall * harpoonSize,
                index: 0,
                isInternal: false
            }, {
                x: -long * harpoonSize * 1.05,
                y: 0,
                index: 1,
                isInternal: false
            }, {
                x: -long * harpoonSize,
                y: -tall * harpoonSize,
                index: 2,
                isInternal: false
            }, {
                x: long * harpoonSize,
                y: -tall * harpoonSize,
                index: 3,
                isInternal: false
            }, {
                x: long * harpoonSize * 1.05,
                y: 0,
                index: 4,
                isInternal: false
            }, {
                x: long * harpoonSize,
                y: tall * harpoonSize,
                index: 5,
                isInternal: false
            }]
        } else {
            shape = [{
                x: -40 * harpoonSize,
                y: 2 * harpoonSize,
                index: 0,
                isInternal: false
            }, {
                x: -40 * harpoonSize,
                y: -2 * harpoonSize,
                index: 1,
                isInternal: false
            }, {
                x: 50 * harpoonSize,
                y: -3 * harpoonSize,
                index: 3,
                isInternal: false
            }, {
                x: 30 * harpoonSize,
                y: 2 * harpoonSize,
                index: 4,
                isInternal: false
            }]
        }
        return shape
    },
    harpoon(where, target, angle = m.angle, harpoonSize = 1, isReturn = false, totalCycles = 35, isReturnAmmo = true, thrust = 0.1) {
        const me = bullet.length;
        const returnRadius = 100 * Math.sqrt(harpoonSize)
        bullet[me] = Bodies.fromVertices(where.x, where.y, b.harpoonShape(harpoonSize), {
            cycle: 0,
            angle: angle,
            friction: 1,
            frictionAir: 0.4,
            // thrustMag: 0.1,
            drain: 0.006 * (tech.isRailEnergy ? 0.05 : 1), //alternator
            turnRate: isReturn ? 0.1 : 0.03, //0.015
            drawStringControlMagnitude: 3000 + 5000 * Math.random(),
            drawStringFlip: (Math.round(Math.random()) ? 1 : -1),
            dmg: 6, //damage done in addition to the damage from momentum
            classType: "bullet",
            endCycle: simulation.cycle + totalCycles * 2.5 + 40,
            collisionFilter: {
                category: cat.bullet,
                mask: tech.isShieldPierce ? cat.map | cat.body | cat.mob | cat.mobBullet : cat.map | cat.body | cat.mob | cat.mobBullet | cat.mobShield,
            },
            minDmgSpeed: 4,
            lookFrequency: Math.floor(7 + Math.random() * 3),
            density: tech.harpoonDensity * (tech.isRebar ? 0.6 : 1), //0.001 is normal for blocks,  0.004 is normal for harpoon,  0.004*6 when buffed
            foamSpawned: 0,
            refundsAmmo: isReturnAmmo, //give back the ammo when it ends
            beforeDmg(who) {
                if (tech.isShieldPierce && who.isShielded) { //disable shields
                    who.isShielded = false
                    simulation.nextStep(() => {
                        who.isShielded = true
                    });
                }
                if (tech.fragments) {
                    b.targetedNail(this.vertices[2], tech.fragments * Math.floor(2 + Math.random()))
                    if (!isReturn) this.endCycle = 0;
                }
                if (!who.isBadTarget) {
                    if (isReturn) {
                        this.do = this.returnToPlayer
                    } else {
                        this.frictionAir = 0.01
                        this.do = () => {
                            this.force.y += this.mass * 0.003; //gravity
                            this.draw();
                        }
                    }
                }
                if (tech.isFoamBall && this.foamSpawned < 39) {
                    for (let i = 0, len = 0.7 * Math.min(33, 3 + 4 * Math.sqrt(this.mass)); i < len; i++) {
                        const radius = 5 + 9 * Math.random()
                        const velocity = { x: Math.max(0.5, 2 - radius * 0.1), y: 0 }
                        b.foam(this.position, Vector.rotate(velocity, 6.28 * Math.random()), radius)
                        this.foamSpawned++
                    }
                }
                const density = tech.harpoonDensity * (tech.isRebar ? 0.6 : 1) //same as the starting density
                if (tech.isHarpoonPowerUp && simulation.cycle - 480 < tech.harpoonPowerUpCycle) {
                    Matter.Body.setDensity(this, 1.8 * density); //1.8x damage after pick up power up for 8 seconds
                } else if (tech.isHarpoonFullHealth && who.health === 1) {
                    Matter.Body.setDensity(this, 2.2 * density); //2.2x damage if mob has full health
                    simulation.ephemera.push({
                        count: 2, //cycles before it self removes
                        vertices: this.vertices,
                        do() {
                            this.count--
                            if (this.count < 0) simulation.removeEphemera(this)

                            ctx.beginPath();
                            ctx.moveTo(this.vertices[0].x, this.vertices[0].y);
                            for (let j = 1, len = this.vertices.length; j < len; j += 1) ctx.lineTo(this.vertices[j].x, this.vertices[j].y);
                            ctx.lineTo(this.vertices[0].x, this.vertices[0].y);
                            ctx.lineJoin = "miter"
                            ctx.miterLimit = 20;
                            ctx.lineWidth = 40;
                            ctx.strokeStyle = "rgba(255,0,100,0.35)";
                            ctx.stroke();
                            ctx.lineWidth = 10;
                            ctx.strokeStyle = `#f07`;
                            ctx.stroke();
                            ctx.lineJoin = "round"
                            ctx.miterLimit = 5
                            ctx.fillStyle = "#000"
                            ctx.fill();
                        },
                    })
                }
                if (tech.isBreakHarpoon && Math.random() < 0.1 && !who.isInvulnerable) {
                    if (tech.isBreakHarpoonGain && who.isDropPowerUp) {
                        powerUps.spawn(m.pos.x, m.pos.y - 50, "research");
                        powerUps.spawn(m.pos.x - 20, m.pos.y + 15, "research");
                        powerUps.spawn(m.pos.x + 20, m.pos.y + 15, "boost");
                        b.targetedNail(this.position, Math.floor(1 + 1.5 * Math.random()))
                    }
                    this.endCycle += 60 //so it lasts a bit longer
                    this.refundsAmmo = false //a broken harpoon costs its ammo
                    this.frictionAir = 0.01
                    //add spin
                    Matter.Body.setAngularVelocity(this, 0.7 * (Math.random() - 0.5))
                    //cap speed
                    const unit = Vector.normalise(this.velocity)
                    Matter.Body.setVelocity(this, Vector.mult(unit, Math.min(this.speed, 20)));
                    //stop behavior
                    this.do = () => {
                        this.force.y += this.mass * 0.005; //gravity
                    }
                }
            },
            caughtPowerUp: null,
            dropCaughtPowerUp() {
                if (this.caughtPowerUp) {
                    this.caughtPowerUp.isGrabbed = false
                    this.caughtPowerUp.collisionFilter.category = cat.powerUp
                    this.caughtPowerUp.collisionFilter.mask = cat.map | cat.powerUp
                    this.caughtPowerUp = null
                }
            },
            onClear() {
                this.dropCaughtPowerUp()
            },
            onEnd() {
                if (this.caughtPowerUp && powerUps.canCollect(this.caughtPowerUp) && !simulation.isChoosing && (this.caughtPowerUp.name !== "heal" || m.health !== m.maxHealth || tech.isOverHeal)) {
                    let index = null //find index
                    for (let i = 0, len = powerUp.length; i < len; ++i) {
                        if (powerUp[i] === this.caughtPowerUp) index = i
                    }
                    if (index !== null && !simulation.paused) {
                        powerUps.onPickUp(this.caughtPowerUp);
                        this.caughtPowerUp.effect();
                        Matter.Composite.remove(engine.world, this.caughtPowerUp);
                        powerUp.splice(index, 1);
                        if (tech.isHarpoonPowerUp) tech.harpoonPowerUpCycle = simulation.cycle
                    } else {
                        this.dropCaughtPowerUp()
                    }
                } else {
                    this.dropCaughtPowerUp()
                }
                if (this.refundsAmmo) {
                    b.guns[9].ammo++;
                    simulation.updateGunHUD();
                }
            },
            drawDamageAura() {
                ctx.beginPath();
                ctx.moveTo(this.vertices[0].x, this.vertices[0].y);
                for (let j = 1, len = this.vertices.length; j < len; j += 1) ctx.lineTo(this.vertices[j].x, this.vertices[j].y);
                ctx.lineTo(this.vertices[0].x, this.vertices[0].y);
                ctx.lineJoin = "miter"
                ctx.miterLimit = 20;
                ctx.lineWidth = 15;
                ctx.strokeStyle = "rgba(255,0,100,0.25)";
                ctx.stroke();
                ctx.lineWidth = 4;
                ctx.strokeStyle = `#f07`;
                ctx.stroke();
                ctx.lineJoin = "round"
                ctx.miterLimit = 5
                ctx.fillStyle = "#000"
                ctx.fill();
            },
            drawString() {
                let ropeIndex
                ropeIndex = this.vertices.length - 1
                const r = 30 * player.scale
                const where = { x: m.pos.x + r * Math.cos(m.angle), y: m.pos.y + r * Math.sin(m.angle) }
                const sub = Vector.sub(where, this.vertices[ropeIndex])
                const perpendicular = Vector.mult(Vector.normalise(Vector.perp(sub)), this.drawStringFlip * Math.min(80, 10 + this.drawStringControlMagnitude / (10 + Vector.magnitude(sub))))
                const controlPoint = Vector.add(Vector.add(where, Vector.mult(sub, -0.5)), perpendicular)
                ctx.strokeStyle = "#000" // "#0ce"
                ctx.lineWidth = 0.5
                ctx.beginPath();
                ctx.moveTo(where.x, where.y);
                ctx.quadraticCurveTo(controlPoint.x, controlPoint.y, this.vertices[ropeIndex].x, this.vertices[ropeIndex].y)
                // ctx.lineTo(this.vertices[0].x, this.vertices[0].y);
                ctx.stroke();
            },
            draw() { },
            returnToPlayer() {
                if (Vector.magnitude(Vector.sub(this.position, m.pos)) < returnRadius) { //near player
                    this.endCycle = 0;
                    // if (m.energy < 0.05) {
                    //     m.fireCDcycle = m.cycle + 80 * b.fireCDscale; //fire cooldown is much longer when out of energy
                    // } else if (m.cycle + 20 * b.fireCDscale < m.fireCDcycle) {
                    // if (m.energy > 0.05) m.fireCDcycle = m.cycle + 20 * b.fireCDscale //lower cd to 25 if it is above 25
                    // }
                    //recoil on catching
                    const momentum = Vector.mult(Vector.sub(this.velocity, player.velocity), (m.crouch ? 0.0001 : 0.0002))
                    player.force.x += momentum.x
                    player.force.y += momentum.y
                    // refund ammo
                    // if (isReturnAmmo) {
                    //     b.guns[9].ammo++;
                    //     simulation.updateGunHUD();
                    //     // for (i = 0, len = b.guns.length; i < len; i++) { //find which gun
                    //     //     if (b.guns[i].name === "harpoon") {
                    //     //         break;
                    //     //     }
                    //     // }
                    // }
                } else {
                    const sub = Vector.sub(this.position, m.pos)
                    const rangeScale = 1 + 0.000001 * Vector.magnitude(sub) * Vector.magnitude(sub) //return faster when far from player
                    const returnForce = Vector.mult(Vector.normalise(sub), rangeScale * thrust * this.mass)
                    if (m.energy > this.drain) m.energy -= this.drain
                    if (m.energy < 0.05) {
                        this.force.x -= returnForce.x * 0.15
                        this.force.y -= returnForce.y * 0.15
                    } else { //if (m.cycle + 20 * b.fireCDscale < m.fireCDcycle)
                        this.force.x -= returnForce.x
                        this.force.y -= returnForce.y
                    }
                    this.grabPowerUp()
                }
                this.draw();
            },
            grabPowerUp() { //grab power ups near the tip of the harpoon
                const grabPowerUpIndex = 2
                if (this.caughtPowerUp) {
                    Matter.Body.setPosition(this.caughtPowerUp, Vector.add(this.vertices[grabPowerUpIndex], this.velocity))  //this.vertices[2]
                    Matter.Body.setVelocity(this.caughtPowerUp, { x: 0, y: 0 })
                } else { //&& simulation.cycle % 2
                    for (let i = 0, len = powerUp.length; i < len; ++i) {
                        if (!powerUps.canCollect(powerUp[i]) || (tech.isEnergyNoAmmo && powerUp[i].name === "ammo")) continue
                        const radius = powerUp[i].circleRadius + 50
                        if (Vector.magnitudeSquared(Vector.sub(this.vertices[grabPowerUpIndex], powerUp[i].position)) < radius * radius && !powerUp[i].isGrabbed) {  //this.vertices[2]
                            if (powerUp[i].name !== "heal" || m.health !== m.maxHealth || tech.isOverHeal) {
                                powerUp[i].isGrabbed = true
                                this.caughtPowerUp = powerUp[i]
                                Matter.Body.setVelocity(powerUp[i], { x: 0, y: 0 })
                                Matter.Body.setPosition(powerUp[i], this.vertices[grabPowerUpIndex])
                                powerUp[i].collisionFilter.category = 0
                                powerUp[i].collisionFilter.mask = 0
                                thrust *= 0.6
                                this.endCycle += 0.5 //it pulls back slower, so this prevents it from ending early
                                break //just pull 1 power up if possible
                            }
                        }
                    }
                }
            },
            do() {
                this.cycle++
                if (isReturn || target) {
                    if (isReturn) {
                        if (this.cycle > totalCycles) { //return to player  //|| !input.fire
                            this.do = this.returnToPlayer
                            if (this.angularSpeed < 0.5) this.torque += this.inertia * 0.001 * (Math.random() - 0.5) //(Math.round(Math.random()) ? 1 : -1)
                            Matter.Sleeping.set(this, false)
                            this.endCycle = simulation.cycle + 240
                            const momentum = Vector.mult(Vector.sub(this.velocity, player.velocity), (m.crouch ? 0.00015 : 0.0003)) //recoil on jerking line
                            player.force.x += momentum.x
                            player.force.y += momentum.y
                            simulation.nextStep(() => { //delay this for 1 cycle to get the proper hit graphics
                                this.collisionFilter.category = 0
                                this.collisionFilter.mask = 0
                            });
                        } else {
                            this.grabPowerUp()
                        }
                    }
                    if (target) { //rotate towards the target
                        const face = {
                            x: Math.cos(this.angle),
                            y: Math.sin(this.angle)
                        };
                        const vectorGoal = Vector.normalise(Vector.sub(this.position, target.position));
                        if (Vector.cross(vectorGoal, face) > 0) {
                            Matter.Body.rotate(this, this.turnRate);
                        } else {
                            Matter.Body.rotate(this, -this.turnRate);
                        }
                    }
                    this.force.x += thrust * this.mass * Math.cos(this.angle);
                    this.force.y += thrust * this.mass * Math.sin(this.angle);
                }
                this.draw()
            },
        });
        if (!isReturn && !target) {
            Matter.Body.setVelocity(bullet[me], {
                x: 0.7 * player.velocity.x + 600 * thrust * Math.cos(bullet[me].angle),
                y: 0.5 * player.velocity.y + 600 * thrust * Math.sin(bullet[me].angle)
            });
            bullet[me].frictionAir = 0.002
            bullet[me].do = function () {
                if (this.speed < 20) this.force.y += 0.0005 * this.mass;
                this.draw();
            }
        }
        if (tech.isHarpoonPowerUp && simulation.cycle - 480 < tech.harpoonPowerUpCycle) { //8 seconds
            if (isReturn) {
                bullet[me].draw = function () {
                    this.drawDamageAura()
                    this.drawString()
                }
            } else {
                bullet[me].draw = function () {
                    this.drawDamageAura()
                }
            }
        } else if (isReturn) {
            bullet[me].draw = function () {
                this.drawString()
            }
        }
        Composite.add(engine.world, bullet[me]); //add bullet to world
    },
    harpoonSwingTuning: { //alternator sweep, these can be changed live in the console, like  b.harpoonSwingTuning.cycles = 20
        //the harpoon's rope end follows an ellipse that points where you look, or at the mob in front of you nearest your aim
        cycles: 15, //how long a swing takes
        arc: Math.PI, //radians the swing sweeps, centered on the aim
        reach: 340, //distance from the player to the ellipse's far end
        roundness: 0.53, //the ellipse's width over its length, 1 is a circle
        offset: 0.66, //how far back from the ellipse's center the player stands, 0 is at the center, near 1 is at the back edge
        swell: 0.7, //how the swing grows out from the player to the ellipse by the middle, then back in by the end, 0 stays out the whole swing, higher stays in longer
        inner: 40, //distance from the player to the rope end at the start and end of a swing
        crouchReach: 1.625, //crouching scales reach
        crouchRoundness: 1 / 1.875, //crouching scales roundness, smaller is a narrower ellipse
        crouchCooldown: 1.3, //crouching scales the time between swings
        crouchSpeedCap: 1.4, //crouching scales damageSpeedCap, to make up for the slower crouched swings
        targetCone: Math.PI, //radians wide, centered on where you look, to find the mob nearest your aim to point the swing at, 0 is off
        targetStretch: 1.5, //the farthest a swing can reach for a mob, as a multiple of reach, closer mobs shrink the swing to fit
        targetLead: 1, //how much the swing aims ahead of moving mobs, 0 aims where they are now
        ease: 0.1, //0 swings at a constant speed, up to 0.159 starts and ends slowly with a fast middle
        tilt: 0, //radians the harpoon leans into the swing, 0 points straight out from the player
        comboCycles: 90, //a swing this soon after the last one goes back the other way, otherwise it swings over the top, 0 is always over the top
        smeltNarrowing: 1.3, //each extra harpoon from smelting swings the other way, on an ellipse this many times narrower than the one before
        smeltDelay: 3, //cycles between each extra harpoon from smelting going out
        randomArc: 0.22, //each harpoon's arc is randomly up to this much bigger or smaller, 0.22 is 22%
        smeltSpread: 12 * Math.PI / 180, //each harpoon from smelting goes after a different mob, the ones left over fan out to alternating sides of the first harpoon's aim, 12 then -12 then 24 then -24 degrees
        randomRoundness: 0.27, //each harpoon's ellipse is randomly up to this much wider or narrower
        smeltRandomRoundness: 0.5, //the same for the extra harpoons from smelting, so they vary more
        damage: 1, //scales the thrown harpoon's damage formula, which goes up with harpoon mass and speed
        damageSpeedCap: 75, //the most hit speed that counts for damage, a big swing's tip moves much faster than a thrown harpoon, so without this far swings do 2x a stab's damage
        rehitCycles: 30, //cycles before the same harpoon can damage the same mob again
        //physics: the arc is where the harpoon tries to go, walls, blocks, and mobs knock it off and it springs back
        stiffness: 0.8, //how hard the harpoon pulls back toward its arc after getting knocked off, per cycle squared
        damping: 0.9, //how quickly it settles back onto its arc instead of wobbling around it, 2 * sqrt(stiffness) is no wobble
        bounce: 0.4, //how much speed it keeps bouncing off mobs, 0 stops dead, 1 is perfectly bouncy
        friction: 0.1, //fraction of its sliding speed it loses each time it hits a mob
        heft: 1, //scales the harpoon's mass when it hits things, higher pushes blocks and mobs harder and bounces off mobs less
        knockSpeed: 6, //the fastest a swing can knock a mob, in pixels per cycle, about what a thrown harpoon does, without this the swing pushes a mob until it's as fast as the tip and throws it across the map
        returnCycles: 10, //most cycles to wait for a knocked off harpoon to come home after the arc ends
        scrapeFriction: 0.1, //fraction of its speed the harpoon loses per cycle scraping along the map or blocks, it doesn't bounce off them
        blockPush: 0.3, //how hard the harpoon shoves blocks, as a fraction of a real hit, 1 sends light blocks flying
        blockSlow: 0.3, //how much going through a block slows the harpoon, more for heavier blocks
        blockWinMass: 30, //blocks lighter than this get knocked aside as the harpoon goes through them, heavier ones it scrapes along like the map
        uhmwpe: 0.5, //how much of UHMWPE's rope length bonus makes the swing bigger
        stepSize: 20, //most pixels the harpoon moves between collision checks, smaller is more accurate but slower
        cooldown: 40, //cycles between swings, scaled by fire rate
        drain: 0.006, //energy per cycle while swinging
        fadeCycles: 30, //cycles the swept path lingers after the swing ends
        fillColor: "0,0,0", //rgb of the swept path
        fillAlpha: 0.07, //opacity of the swept path's fill
        edgeAlpha: 0.25, //opacity of the swept path's outer edge
        isGrabPowerUps: true, //any part of the harpoon grabs power ups, they stack down it from the tip and come back with it
        grabRange: 50, //how close a power up's edge has to get to the harpoon to be grabbed
    },
    harpoonSwing(isRefund = true) { //alternator sweep, swing the harpoon around the player instead of throwing it
        const tune = b.harpoonSwingTuning
        const gun = b.guns[9]
        const shape = b.harpoonShape(tech.isLargeHarpoon ? 1 + 0.1 * Math.sqrt(gun.ammo) : 1) //same size as harpoonFire
        let minX = Infinity, maxX = -Infinity, halfWidth = 0
        for (const v of shape) {
            minX = Math.min(minX, v.x)
            maxX = Math.max(maxX, v.x)
            halfWidth = Math.max(halfWidth, Math.abs(v.y))
        }
        const length = maxX - minX
        const mass = Matter.Vertices.area(shape, false) * tech.harpoonDensity * (tech.isRebar ? 0.6 : 1) //same mass as a thrown harpoon
        const ropeScale = 1 + (tech.isUHMWPE ? tune.uhmwpe * 0.013 * Math.min(110, gun.ammo) : 0)
        const reach = tune.reach * (m.crouch ? tune.crouchReach : 1)
        const roundness = tune.roundness * (m.crouch ? tune.crouchRoundness : 1)
        const speedCap = tune.damageSpeedCap * (m.crouch ? tune.crouchSpeedCap : 1)
        //find the mobs to point the swings at, nearest your aim first, each harpoon from smelting goes after a different one
        const targets = []
        if (tune.targetCone) {
            const look = { x: Math.cos(m.angle), y: Math.sin(m.angle) }
            const range = ropeScale * tune.targetStretch * reach + 0.6 * length //the farthest the front of the harpoon can go through a mob
            const minCos = Math.cos(tune.targetCone / 2) //cosine of the angle from your aim to a mob, bigger is nearer your aim
            for (let i = 0, len = mob.length; i < len; ++i) {
                const who = mob[i]
                if (!who.alive || who.isBadTarget || who.isInvulnerable || who.shield) continue
                const sub = Vector.sub(who.position, m.pos)
                const dist = Vector.magnitude(sub)
                const cos = Vector.dot(sub, look) / dist
                if (cos > minCos && dist < range && !Matter.Query.rayAny(map, m.pos, who.position)) targets.push({ who, cos })
            }
            targets.sort((x, y) => y.cos - x.cos)
        }
        function aimAt(who) { //point a swing at a mob, and size it so the front of the harpoon goes through the mob at the middle of the swing
            const lead = Vector.mult(Vector.sub(who.velocity, player.velocity), tune.targetLead * tune.cycles / 2) //how far the mob moves before the middle of the swing
            const where = Vector.add(Vector.sub(who.position, m.pos), lead)
            const goal = Vector.magnitude(where) - 0.6 * length
            return { aim: Math.atan2(where.y, where.x), fit: Math.max(tune.inner, Math.min(ropeScale * tune.targetStretch * reach, goal)) / (ropeScale * reach) } //fit scales the swing to reach the mob
        }
        const main = targets.length ? aimAt(targets[0].who) : { aim: m.angle, fit: 1 }
        const isCombo = m.cycle - gun.swingCycle < tune.comboCycles
        const dir = isCombo ? -gun.swingDirection : (Math.cos(main.aim) < 0 ? -1 : 1) //1 is clockwise
        gun.swingDirection = dir
        gun.swingCycle = m.cycle
        const harpoons = []
        const vary = amount => 1 + amount * (2 * Math.random() - 1) //a random scale, like 0.9 to 1.1 for 0.1
        let fanned = 0 //harpoons from smelting without a mob of their own
        for (let i = 0, len = 1 + tech.extraHarpoons; i < len; i++) {
            const target = targets[i] ? aimAt(targets[i].who) : null
            let axis = main.aim
            if (!target && i) { //no mob left for this one, so fan out around the first harpoon's aim, 1, -1, 2, -2, ... steps of smeltSpread
                fanned++
                axis += dir * Math.ceil(fanned / 2) * (fanned % 2 ? 1 : -1) * tune.smeltSpread //times dir, so facing left fans out the same as facing right
            } else if (target) {
                axis = target.aim
            }
            const a = ropeScale * (target ? target.fit : main.fit) * reach / (1 + tune.offset) //half the ellipse's length
            const narrow = roundness / Math.pow(tune.smeltNarrowing, i) * vary(i ? tune.smeltRandomRoundness : tune.randomRoundness)
            harpoons.push({
                dir: i % 2 ? -dir : dir, //extra harpoons from smelting take turns swinging the other way
                axis, //the direction the harpoon's ellipse points
                a,
                c: tune.offset * a, //how far the ellipse's center is in front of the player
                bb: narrow * narrow * a * a, //half the harpoon's ellipse's width, squared, each extra harpoon's ellipse is narrower
                arc: tune.arc * vary(tune.randomArc),
                delay: i * tune.smeltDelay, //extra harpoons from smelting go out one after another
                isOut: false,
                vel: { x: 0, y: 0 },
                hitCycles: new WeakMap(), //this harpoon's next allowed hit on each mob, independent of other harpoons
                pose: null,
                front: [], //the swept path, so it can be filled
                back: [],
                foamSpawned: 0,
                flashCycle: 0,
                debris: null, //a broken harpoon tumbles away
                passed: [], //blocks this harpoon already went through
                caught: [], //power ups stacked down the harpoon from the tip, like a shish kebab
            })
        }
        function closest(pose, point) { //the point on the harpoon closest to point
            const seg = Vector.sub(pose.front, pose.back)
            const t = Math.min(1, Math.max(0, Vector.dot(Vector.sub(point, pose.back), seg) / Vector.magnitudeSquared(seg)))
            return { t, touch: Vector.add(pose.back, Vector.mult(seg, t)) }
        }
        function release(who) { //a caught power up drops where it is and collides again
            who.isGrabbed = false
            who.collisionFilter.category = cat.powerUp
            who.collisionFilter.mask = cat.map | cat.powerUp
        }
        function reachAt(phi, h) { //distance from the player to the edge of a harpoon's ellipse, at angle phi from where it points
            const cos = Math.cos(phi)
            const sin = Math.sin(phi)
            const aa = h.a * h.a
            const A = cos * cos / aa + sin * sin / h.bb
            const B = -2 * h.c * cos / aa
            const C = h.c * h.c / aa - 1
            return (-B + Math.sqrt(B * B - 4 * A * C)) / (2 * A)
        }
        function harpoonPath(back, angle) { //adds the harpoon's outline to the current path, with its rope end at back
            const cos = Math.cos(angle)
            const sin = Math.sin(angle)
            const x = back.x - minX * cos
            const y = back.y - minX * sin
            ctx.moveTo(x + shape[0].x * cos - shape[0].y * sin, y + shape[0].x * sin + shape[0].y * cos)
            for (let i = 1; i < shape.length; i++) ctx.lineTo(x + shape[i].x * cos - shape[i].y * sin, y + shape[i].x * sin + shape[i].y * cos)
            ctx.closePath()
        }
        const heftMass = mass * tune.heft //the harpoon's mass when it bounces off things
        const swing = {
            name: "harpoon swing",
            isProjectile: true,
            harpoons,
            time: 0, //cycles since the swing started
            endTime: tech.extraHarpoons * tune.smeltDelay + tune.cycles, //when the last harpoon's arc ends
            overtime: 0, //cycles spent pulling the harpoon home after the arc ends
            isDone: false,
            isRefund,
            fade: tune.fadeCycles,
            last: null, //the arc's state last cycle, to step between
            state() { //the swing's time and where the player is
                return { time: this.time, x: m.pos.x, y: m.pos.y }
            },
            lerpState(from, to, t) {
                return { time: from.time + t * (to.time - from.time), x: from.x + t * (to.x - from.x), y: from.y + t * (to.y - from.y) }
            },
            pose(s, h) { //where the arc wants a harpoon to be
                const p = Math.min(1, Math.max(0, (s.time - h.delay) / tune.cycles)) //how far through its arc
                const sweep = h.arc * (p - tune.ease * Math.sin(2 * Math.PI * p))
                const axis = h.axis
                const theta = axis + h.dir * (sweep - h.arc / 2)
                const r = tune.inner + (reachAt(theta - axis, h) - tune.inner) * Math.pow(Math.sin(Math.PI * p), tune.swell) //grow out from the player and back in
                return this.place(h, { x: s.x + r * Math.cos(theta), y: s.y + r * Math.sin(theta) }, s, theta)
            },
            launch(h, s) { //send out a harpoon, turned away from any wall it would start inside
                h.isOut = true
                h.target = this.pose(s, h)
                h.targetVel = { x: 0, y: 0 }
                h.pose = h.target
                let theta = h.target.theta
                for (let i = 0; i < 18 && vertexCollision(s, h.pose.front, [map, body]).who; i++) {
                    theta += h.dir * 0.175
                    h.pose = this.place(h, { x: s.x + tune.inner * Math.cos(theta), y: s.y + tune.inner * Math.sin(theta) }, s, theta)
                }
                h.front.push(h.pose.front)
                h.back.push(h.pose.back)
            },
            place(h, back, center, theta) { //a harpoon with its rope end at back, pointing away from the player like it's on a taut rope
                const dx = back.x - center.x
                const dy = back.y - center.y
                const r = Math.hypot(dx, dy)
                if (r > 1) theta = Math.atan2(dy, dx) //right on the player, so use the arc's angle
                const minR = 0.75 * tune.inner //close to the player, a small move would spin the harpoon around, so keep the rope end out a bit
                if (r < minR) back = { x: center.x + minR * Math.cos(theta), y: center.y + minR * Math.sin(theta) }
                const angle = theta + h.dir * tune.tilt
                return { back, front: { x: back.x + length * Math.cos(angle), y: back.y + length * Math.sin(angle) }, angle, theta }
            },
            do() {
                if (!this.isDone) {
                    if (!m.isTimeDilated) this.swing()
                } else if (this.fade-- < 0) {
                    simulation.removeEphemera(this)
                    return
                }
                this.draw()
            },
            swing() {
                if (this.time >= this.endTime) this.overtime++ //the arcs are over, pull the harpoons home
                this.time++
                const now = this.state()
                const last = this.last
                //move in steps between last cycle and now, so a fast harpoon can't skip through walls or mobs
                let travel = Math.hypot(now.x - last.x, now.y - last.y)
                for (const h of harpoons) {
                    if (now.time < h.delay) continue
                    travel = Math.max(travel, Vector.magnitude(Vector.sub(this.pose(now, h).front, this.pose(last, h).front)))
                    if (h.isOut) {
                        const r = Math.max(tune.inner, Vector.magnitude(Vector.sub(h.pose.back, m.pos)))
                        travel = Math.max(travel, Vector.magnitude(h.vel) * (r + length) / r) //the tip moves faster than the rope end
                    }
                }
                const steps = Math.max(1, Math.min(30, Math.ceil(travel / tune.stepSize)))
                const dt = 1 / steps
                for (let i = 1; i <= steps; i++) {
                    const s = this.lerpState(last, now, i / steps)
                    for (const h of harpoons) {
                        if (h.debris) continue
                        if (!h.isOut) {
                            if (s.time >= h.delay) this.launch(h, s)
                            continue
                        }
                        //the harpoon tries to follow the arc, and springs back toward it after getting knocked off
                        const target = this.pose(s, h)
                        const targetVel = Vector.mult(Vector.sub(target.back, h.target.back), steps)
                        let error = Vector.sub(h.pose.back, h.target.back)
                        let errorVel = Vector.sub(h.vel, h.targetVel)
                        errorVel = Vector.add(errorVel, Vector.mult(Vector.add(Vector.mult(error, tune.stiffness), Vector.mult(errorVel, tune.damping)), -dt))
                        error = Vector.add(error, Vector.mult(errorVel, dt))
                        h.target = target
                        h.targetVel = targetVel
                        h.vel = Vector.add(targetVel, errorVel)
                        const lastPose = h.pose
                        this.move(h, Vector.add(target.back, error), s, target.theta, steps)
                        this.collideMobs(h, lastPose, s, target.theta, steps)
                        if (tune.isGrabPowerUps && !h.debris) this.grabPowerUps(h)
                        h.front.push(h.pose.front)
                        h.back.push(h.pose.back)
                    }
                }
                this.last = now
                for (const h of harpoons) { //stack each harpoon's power ups down it from the tip, the extras pile up at the back
                    if (!h.caught.length) continue
                    //power ups are drawn before the harpoon moves, so move them ahead as far as the arc goes next cycle
                    const next = this.pose({ time: now.time + 1, x: now.x, y: now.y }, h)
                    const front = Vector.add(h.pose.front, Vector.sub(next.front, h.target.front))
                    const back = Vector.add(h.pose.back, Vector.sub(next.back, h.target.back))
                    let along = 0 //distance back from the tip
                    for (let i = 0; i < h.caught.length; i++) {
                        if (i) along = Math.min(length, along + h.caught[i - 1].size + h.caught[i].size)
                        Matter.Body.setPosition(h.caught[i], Vector.add(front, Vector.mult(Vector.sub(back, front), along / length)))
                        Matter.Body.setVelocity(h.caught[i], { x: 0, y: 0 })
                    }
                }
                const drain = tune.drain * (tech.isRailEnergy ? 0.05 : 1) //alternator
                if (m.energy > drain) m.energy -= drain
                const isHome = harpoons.every(h => h.debris || (h.isOut && Vector.magnitude(Vector.sub(h.pose.back, m.pos)) < tune.inner + 20)) //back near the player, even if the map kept it off the arc's end
                if (((this.time >= this.endTime && isHome) || this.overtime > tune.returnCycles || !m.alive) && this.deliver()) this.end()
            },
            sweep(from, to, steps, passed) { //the first wall or block a few points along the harpoon hit moving between two poses
                const blocks = passed.length ? body.filter(who => !passed.includes(who)) : body //skip blocks the harpoon already went through
                let hit = null
                for (const t of [0, 0.5, 1]) {
                    const a = Vector.add(from.back, Vector.mult(Vector.sub(from.front, from.back), t))
                    const b = Vector.add(to.back, Vector.mult(Vector.sub(to.front, to.back), t))
                    const ray = vertexCollision(a, b, [map, blocks])
                    if (ray.who) {
                        const first = Math.sqrt(ray.dist2) / Vector.magnitude(Vector.sub(b, a))
                        if (!hit || first < hit.first) hit = { first, who: ray.who, point: { x: ray.x, y: ray.y }, edge: Vector.sub(ray.v2, ray.v1), vel: Vector.mult(Vector.sub(b, a), steps) }
                    }
                }
                return hit
            },
            move(h, next, center, theta, steps) { //move the harpoon's rope end to next, knocking blocks aside and scraping along the map
                for (let k = 0; k < 3; k++) { //after scraping into something, try again with the rest of the move slid along it
                    const from = h.pose
                    const to = this.place(h, next, center, theta)
                    const hit = this.sweep(from, to, steps, h.passed)
                    if (!hit) {
                        h.pose = to
                        return
                    }
                    let normal = Vector.normalise(Vector.perp(hit.edge))
                    if (Vector.dot(normal, Vector.sub(hit.point, hit.who.position)) < 0) normal = Vector.neg(normal) //face out of what it hit, so a harpoon that ends up inside gets pushed out
                    const isBlock = hit.who.collisionFilter.category !== cat.map
                    if (isBlock) this.bounce(h, normal, hit.who, hit.point, hit.vel, true) //shove the block
                    if (isBlock && !hit.who.isStatic && hit.who.mass < tune.blockWinMass) { //the harpoon wins, it slows a bit and goes on through the block
                        h.passed.push(hit.who)
                        h.vel = Vector.mult(h.vel, 1 - tune.blockSlow * hit.who.mass / (hit.who.mass + heftMass))
                        continue
                    }
                    let f = hit.first
                    for (let j = 0; j < 4; j++) { //the harpoon turns as it moves, so back off until the turn doesn't carry it into the wall
                        h.pose = this.place(h, Vector.add(Vector.add(from.back, Vector.mult(Vector.sub(next, from.back), f)), Vector.mult(normal, 2)), center, theta)
                        if (!this.sweep(from, h.pose, steps, h.passed)) break
                        f *= 0.5
                    }
                    //scrape: lose the speed going into the map or a heavy block, keep the speed along it
                    const into = Vector.dot(h.vel, normal)
                    if (into < 0) h.vel = Vector.sub(h.vel, Vector.mult(normal, into))
                    h.vel = Vector.mult(h.vel, 1 - tune.scrapeFriction / steps)
                    const rest = Vector.sub(next, h.pose.back)
                    next = Vector.sub(next, Vector.mult(normal, Math.min(0, Vector.dot(rest, normal))))
                }
            },
            bounce(h, normal, who, point, pointVel, isBlock = false) { //trade momentum with a mob, or shove a block that the harpoon then scrapes along
                const isMovable = !who.isStatic && who.collisionFilter.category !== cat.map
                let rel = pointVel
                let rn = 0 //how much the hit spins what it hits
                let invMass = 0
                if (isMovable) {
                    const r = Vector.sub(point, who.position)
                    rel = Vector.sub(pointVel, Vector.add(who.velocity, { x: -who.angularVelocity * r.y, y: who.angularVelocity * r.x }))
                    rn = Vector.cross(r, normal)
                    invMass = 1 / who.mass + (who.inertia ? rn * rn / who.inertia : 0)
                }
                const into = Vector.dot(rel, normal)
                if (into >= 0) return //already moving apart
                let impulse = -(1 + (isBlock ? 0 : tune.bounce)) * into / (1 / heftMass + invMass)
                if (isBlock) {
                    impulse *= tune.blockPush //the harpoon wins, so it isn't slowed by this, it scrapes along the block instead
                } else {
                    h.vel = Vector.add(h.vel, Vector.mult(normal, impulse / heftMass))
                    const slide = Vector.sub(h.vel, Vector.mult(normal, Vector.dot(h.vel, normal)))
                    h.vel = Vector.sub(h.vel, Vector.mult(slide, tune.friction))
                }
                if (isMovable) {
                    let share = 1 //how much of the hit a mob takes, so it isn't knocked faster than knockSpeed, or faster than it was already going
                    const push = Vector.mult(normal, -impulse / who.mass) //the velocity the whole hit would add
                    const cap = Math.max(tune.knockSpeed, who.speed)
                    if (!isBlock && Vector.magnitudeSquared(Vector.add(who.velocity, push)) > cap * cap) {
                        const pp = Vector.magnitudeSquared(push)
                        const vp = Vector.dot(who.velocity, push)
                        share = (-vp + Math.sqrt(vp * vp - pp * (who.speed * who.speed - cap * cap))) / pp //solves |velocity + share * push| = cap
                    }
                    Matter.Body.setVelocity(who, Vector.add(who.velocity, Vector.mult(push, share)))
                    if (who.inertia) Matter.Body.setAngularVelocity(who, who.angularVelocity - rn * share * impulse / who.inertia)
                }
            },
            collideMobs(h, lastPose, center, theta, steps) { //the harpoon can't pass through mobs, it hits them, pushes them, and bounces off
                for (let i = 0; i < mob.length; i++) {
                    const who = mob[i]
                    if (!who.alive || (tech.isShieldPierce ? who.shield : who.isShielded)) continue
                    const pose = h.pose
                    const { t, touch } = closest(pose, who.position)
                    const reach = who.radius + halfWidth
                    const away = Vector.sub(touch, who.position)
                    const dist = Vector.magnitude(away)
                    if (!(dist < reach)) continue
                    //speed of the touching point, per cycle
                    const pointVel = Vector.mult(Vector.add(Vector.mult(Vector.sub(pose.back, lastPose.back), 1 - t), Vector.mult(Vector.sub(pose.front, lastPose.front), t)), steps)
                    if (who.damageReduction && simulation.cycle >= (h.hitCycles.get(who) ?? -Infinity)) {
                        const speed = Vector.magnitude(Vector.sub(pointVel, who.velocity))
                        if (speed > 4) { //same minimum speed as a thrown harpoon
                            h.hitCycles.set(who, simulation.cycle + tune.rehitCycles)
                            if (this.damageMob(h, who, touch, speed, pointVel)) return //the harpoon broke
                        }
                    }
                    const normal = dist > 0.1 ? Vector.mult(away, 1 / dist) : Vector.normalise(Vector.neg(pointVel))
                    h.pose = this.place(h, Vector.add(pose.back, Vector.mult(normal, reach - dist)), center, theta) //push the harpoon out of the mob
                    this.bounce(h, normal, who, touch, pointVel)
                }
            },
            damageMob(h, who, touch, speed, vel) { //returns true if the harpoon broke
                let hitMass = mass
                if (tech.isHarpoonPowerUp && simulation.cycle - 480 < tech.harpoonPowerUpCycle) { //induction furnace
                    hitMass *= 1.8
                } else if (tech.isHarpoonFullHealth && who.health === 1) { //brittle
                    hitMass *= 2.2
                    h.flashCycle = simulation.cycle + 3
                }
                let dmg = tune.damage * (6 + 0.15 * hitMass * Math.min(speed, speedCap)) //same as a thrown harpoon's collision damage
                if (tech.isCrit && who.isStunned) dmg *= 4
                who.damage(dmg, tech.isShieldPierce, touch, true)
                if (who.alive) who.foundPlayer()
                simulation.drawList.push({ //add dmg to draw queue
                    x: touch.x,
                    y: touch.y,
                    radius: Math.log(dmg + 1.1) * 40 * who.damageReduction + 3,
                    color: simulation.playerDmgColor,
                    time: simulation.drawTime
                });
                if (tech.isLessDamageReduction && !who.shield) who.damageReduction *= who.isBoss ? (who.isFinalBoss ? 1.0005 : 1.0025) : 1.05
                if (tech.fragments) b.targetedNail(touch, tech.fragments * Math.floor(2 + Math.random()))
                if (tech.isFoamBall && h.foamSpawned < 39) {
                    for (let j = 0, len = 0.7 * Math.min(33, 3 + 4 * Math.sqrt(mass)); j < len; j++) {
                        const radius = 5 + 9 * Math.random()
                        b.foam(touch, Vector.rotate({ x: Math.max(0.5, 2 - radius * 0.1), y: 0 }, 6.28 * Math.random()), radius)
                        h.foamSpawned++
                    }
                }
                if (tech.isBreakHarpoon && Math.random() < 0.1 && !who.isInvulnerable) { //wear
                    if (tech.isBreakHarpoonGain && who.isDropPowerUp) { //spalling
                        powerUps.spawn(m.pos.x, m.pos.y - 50, "research");
                        powerUps.spawn(m.pos.x - 20, m.pos.y + 15, "research");
                        powerUps.spawn(m.pos.x + 20, m.pos.y + 15, "boost");
                        b.targetedNail(touch, Math.floor(1 + 1.5 * Math.random()))
                    }
                    this.isRefund = false //a broken harpoon costs its ammo
                    h.debris = { x: h.pose.back.x, y: h.pose.back.y, vx: 0.3 * vel.x, vy: 0.3 * vel.y, angle: h.pose.angle, spin: 0.5 * (Math.random() - 0.5) }
                    for (const who of h.caught) release(who) //it lets go of its power ups
                    h.caught = []
                    return true
                }
                return false
            },
            grabPowerUps(h) { //grab every power up touching any part of the harpoon
                for (let i = 0, len = powerUp.length; i < len; ++i) {
                    const who = powerUp[i]
                    if (who.isGrabbed || !powerUps.canCollect(who) || (tech.isEnergyNoAmmo && who.name === "ammo") || (who.name === "heal" && m.health === m.maxHealth && !tech.isOverHeal)) continue
                    const range = who.size + tune.grabRange
                    if (Vector.magnitudeSquared(Vector.sub(who.position, closest(h.pose, who.position).touch)) < range * range) {
                        who.isGrabbed = true
                        who.collisionFilter.category = 0 //it doesn't collide while caught, so a stack of them can't push each other around
                        who.collisionFilter.mask = 0
                        h.caught.push(who)
                    }
                }
            },
            deliver() { //give the player the caught power ups, returns false while a power up's menu, like tech, is open, so the rest wait for it to close
                for (const h of harpoons) {
                    while (h.caught.length) {
                        if (simulation.isChoosing && m.alive) return false
                        const who = h.caught.shift()
                        const index = powerUp.indexOf(who)
                        if (index !== -1 && m.alive && powerUps.canCollect(who) && (who.name !== "heal" || m.health !== m.maxHealth || tech.isOverHeal)) {
                            powerUps.onPickUp(who);
                            who.effect();
                            Matter.Composite.remove(engine.world, who);
                            powerUp.splice(index, 1);
                            if (tech.isHarpoonPowerUp) tech.harpoonPowerUpCycle = simulation.cycle
                        } else {
                            release(who)
                        }
                    }
                }
                return true
            },
            end() {
                if (this.isDone) return
                this.isDone = true
                if (this.isRefund) {
                    gun.ammo++;
                    simulation.updateGunHUD();
                }
            },
            onClear({ refund }) {
                for (const h of harpoons) {
                    for (const who of h.caught) release(who)
                    h.caught = []
                }
                if (!refund) this.isRefund = false
                this.end()
            },
            draw() {
                const fade = this.isDone ? Math.max(0, this.fade / tune.fadeCycles) : 1
                //swept path, between the paths of the front and back of each harpoon
                ctx.beginPath();
                for (const h of harpoons) {
                    if (h.front.length < 2) continue
                    const [out, back] = h.dir === 1 ? [h.front, h.back] : [h.back, h.front] //wind every path the same way, so where they overlap they fill instead of canceling out
                    ctx.moveTo(out[0].x, out[0].y);
                    for (let i = 1; i < out.length; i++) ctx.lineTo(out[i].x, out[i].y);
                    for (let i = back.length - 1; i > -1; i--) ctx.lineTo(back[i].x, back[i].y);
                    ctx.closePath();
                }
                ctx.fillStyle = `rgba(${tune.fillColor},${tune.fillAlpha * fade})`
                ctx.fill();
                ctx.beginPath();
                for (const h of harpoons) {
                    if (h.front.length < 2) continue
                    ctx.moveTo(h.front[0].x, h.front[0].y);
                    for (let i = 1; i < h.front.length; i++) ctx.lineTo(h.front[i].x, h.front[i].y);
                }
                ctx.strokeStyle = `rgba(${tune.fillColor},${tune.edgeAlpha * fade})`
                ctx.lineWidth = 1.5
                ctx.stroke();
                //broken harpoons tumble away
                ctx.beginPath();
                for (const h of harpoons) {
                    if (!h.debris) continue
                    const d = h.debris
                    if (!m.isTimeDilated) {
                        d.vy += 0.6
                        d.x += d.vx
                        d.y += d.vy
                        d.angle += d.spin
                    }
                    harpoonPath(d, d.angle)
                }
                ctx.fillStyle = color.bullet
                ctx.fill();
                if (this.isDone) return
                //rope
                ctx.beginPath();
                for (const h of harpoons) {
                    if (h.debris || !h.pose) continue
                    const angle = Math.atan2(h.pose.back.y - m.pos.y, h.pose.back.x - m.pos.x)
                    ctx.moveTo(m.pos.x + 30 * player.scale * Math.cos(angle), m.pos.y + 30 * player.scale * Math.sin(angle));
                    ctx.lineTo(h.pose.back.x, h.pose.back.y);
                }
                ctx.strokeStyle = "#000"
                ctx.lineWidth = 1
                ctx.stroke();
                //harpoons
                const isPowered = tech.isHarpoonPowerUp && simulation.cycle - 480 < tech.harpoonPowerUpCycle //induction furnace
                for (const h of harpoons) {
                    if (h.debris || !h.pose) continue
                    ctx.beginPath();
                    harpoonPath(h.pose.back, h.pose.angle)
                    if (isPowered || h.flashCycle > simulation.cycle) {
                        ctx.lineJoin = "miter"
                        ctx.miterLimit = 20;
                        ctx.lineWidth = 15;
                        ctx.strokeStyle = "rgba(255,0,100,0.25)";
                        ctx.stroke();
                        ctx.lineWidth = 4;
                        ctx.strokeStyle = `#f07`;
                        ctx.stroke();
                        ctx.lineJoin = "round"
                        ctx.miterLimit = 5
                    }
                    ctx.fillStyle = color.bullet
                    ctx.fill();
                }
            },
        }
        swing.last = swing.state()
        swing.launch(harpoons[0], swing.last)
        simulation.ephemera.push(swing)
    },
    missile(where, angle, speed, size = 1) {
        if (tech.isMissileBig) {
            size *= 1.5
            if (tech.isMissileBiggest) size *= 1.5
        }
        const me = bullet.length;
        bullet[me] = Bodies.rectangle(where.x, where.y, 30 * size, 4 * size, {
            angle: angle,
            friction: 0.5,
            frictionAir: 0.045,
            dmg: 0, //damage done in addition to the damage from momentum
            classType: "bullet",
            endCycle: simulation.cycle + Math.floor((230 + 40 * Math.random()) * tech.bulletsLastLonger + 120 * tech.isMissileBiggest + 60 * tech.isMissileBig),
            collisionFilter: {
                category: cat.bullet,
                mask: cat.map | cat.body | cat.mob | cat.mobBullet | cat.mobShield
            },
            minDmgSpeed: 10,
            lookFrequency: Math.floor(10 + Math.random() * 3),
            explodeRad: 180 + 60 * Math.random(),
            density: 0.02, //0.001 is normal
            beforeDmg() {
                Matter.Body.setDensity(this, 0.0001); //reduce density to normal
                this.tryToLockOn();
                this.endCycle = 0; //bullet ends cycle after doing damage  // also triggers explosion
            },
            onEnd() {
                // Impacts/proximity set endCycle to zero; only natural expiry needs a live target.
                if (this.endCycle !== 0 && !this.lockedOn?.alive) {
                    b.explosionKnockback(this.position, this.explodeRad * size);
                    return;
                }
                b.explosion(this.position, this.explodeRad * size, undefined, undefined, undefined, 1.2); //makes bullet do explosive damage at end
                if (tech.fragments) b.targetedNail(this.position, tech.fragments * Math.floor(2 + 1.5 * Math.random()))
                if (tech.isMissileFast) {
                    simulation.ephemera.push({
                        count: 35,
                        where: this.position,
                        size: this.explodeRad * size,
                        do() {
                            if (!m.isTimeDilated) {
                                this.count--
                                if (this.count < 3) {
                                    simulation.removeEphemera(this)
                                } else if (this.count === 15) {
                                    b.explosion(this.where, this.size * (tech.isMissile2ndExplode ? 1.7 : 0.8), undefined, undefined, undefined, 1.2);
                                } else if (this.count < 17) {
                                    //draw outline
                                    ctx.beginPath();
                                    const r = this.size * (tech.isMissile2ndExplode ? 1.7 : 0.8)
                                    ctx.arc(this.where.x, this.where.y, r, 0, 2 * Math.PI);
                                    // ctx.fillStyle = "rgba(255,155,200,0.5)"
                                    // ctx.fill()
                                    ctx.strokeStyle = "#000"
                                    ctx.lineWidth = 4
                                    ctx.stroke();
                                }
                            }
                        },
                    })
                }
            },
            lockedOn: null,
            tryToLockOn() {
                let closeDist = Infinity;
                const futurePos = Vector.add(this.position, Vector.mult(this.velocity, 30)) //look for closest target to where the missile will be in 30 cycles
                this.lockedOn = null;
                // const futurePos = this.lockedOn ? :Vector.add(this.position, Vector.mult(this.velocity, 50))
                for (let i = 0, len = mob.length; i < len; ++i) {
                    if (mob[i].alive && !mob[i].isBadTarget && !mob[i].isInvulnerable) {
                        const futureDist = Vector.magnitude(Vector.sub(futurePos, mob[i].position));
                        if (futureDist < closeDist && !Matter.Query.rayAny(map, this.position, mob[i].position)) { //only raycast mobs that would be the new closest
                            closeDist = futureDist;
                            this.lockedOn = mob[i];
                        }
                    }
                }
                //explode when bullet is close enough to target
                if (this.lockedOn && Vector.magnitude(Vector.sub(this.position, this.lockedOn.position)) < this.explodeRad) {
                    this.endCycle = 0; //bullet ends cycle after doing damage  //also triggers explosion
                    this.lockedOn.damage(4.8 * size); //does extra damage to target
                }
            },
            do() {
                if (!(m.cycle % this.lookFrequency)) this.tryToLockOn();
                if (tech.isTargeting && input.down) {
                    const face = {
                        x: Math.cos(this.angle),
                        y: Math.sin(this.angle)
                    };
                    const target = Vector.normalise(Vector.sub(this.position, simulation.mouseInGame));
                    const dot = Vector.dot(target, face)
                    const aim = Math.min(0.08, (1 + dot) * 1)
                    if (Vector.cross(target, face) > 0) {
                        Matter.Body.rotate(this, aim);
                    } else {
                        Matter.Body.rotate(this, -aim);
                    }
                    this.frictionAir = Math.min(0.1, Math.max(0.04, 1 + dot)) //0.08; //extra friction if turning

                    //draw targeting square
                    ctx.strokeStyle = "#000"
                    ctx.lineWidth = 1
                    ctx.strokeRect(simulation.mouseInGame.x - 40, simulation.mouseInGame.y - 40, 80, 80)
                } else if (this.lockedOn) { //rotate missile towards the target
                    const face = {
                        x: Math.cos(this.angle),
                        y: Math.sin(this.angle)
                    };
                    const target = Vector.normalise(Vector.sub(this.position, this.lockedOn.position));
                    const dot = Vector.dot(target, face)
                    const aim = Math.min(0.08, (1 + dot) * 1)
                    if (Vector.cross(target, face) > 0) {
                        Matter.Body.rotate(this, aim);
                    } else {
                        Matter.Body.rotate(this, -aim);
                    }
                    this.frictionAir = Math.min(0.1, Math.max(0.04, 1 + dot)) //0.08; //extra friction if turning
                }
                //accelerate in direction bullet is facing
                const dir = this.angle;
                this.force.x += thrust * Math.cos(dir);
                this.force.y += thrust * Math.sin(dir);

                ctx.beginPath(); //draw rocket
                ctx.arc(this.position.x - Math.cos(this.angle) * (25 * size - 3) + (Math.random() - 0.5) * 4,
                    this.position.y - Math.sin(this.angle) * (25 * size - 3) + (Math.random() - 0.5) * 4,
                    11 * size, 0, 2 * Math.PI);
                ctx.fillStyle = "rgba(255,155,0,0.5)";
                ctx.fill();
            },
        });
        const thrust = 0.0066 * bullet[me].mass * (tech.isMissileBig ? (tech.isMissileBiggest ? 0.3 : 0.7) : 1);
        Matter.Body.setVelocity(bullet[me], {
            x: 0.5 * player.velocity.x + speed * Math.cos(angle),
            y: 0.5 * player.velocity.y + speed * Math.sin(angle)
        });
        Composite.add(engine.world, bullet[me]); //add bullet to world
        if (tech.isMissileFast) {
            simulation.ephemera.push({
                name: Math.random(),
                count: 40, //cycles before it self removes
                who: bullet[me],
                do() {
                    if (!m.isTimeDilated) {
                        const mag = 0.07 * this.who.mass
                        this.count--
                        if (this.count < 0 || !bullet.includes(this.who)) { //missile already exploded or the level changed
                            simulation.removeEphemera(this)
                        } else if (this.count < 3) {
                            if (this.count === 2) this.who.tryToLockOn();
                            if (this.who.lockedOn) {
                                const unit = Vector.normalise(Vector.sub(this.who.lockedOn.position, this.who.position))

                                const push = Vector.mult(unit, mag)
                                this.who.force.x += push.x
                                this.who.force.y += push.y
                            } else {
                                const unit = {
                                    x: Math.cos(this.who.angle),
                                    y: Math.sin(this.who.angle)
                                }
                                const push = Vector.mult(unit, mag)
                                this.who.force.x += push.x
                                this.who.force.y += push.y
                            }
                        } else {
                            Matter.Body.setVelocity(this.who, { x: this.who.velocity.x * 0.7, y: this.who.velocity.y * 0.7 });
                        }
                    }
                },
            })
        }
    },
    solitonReady(who, cost = b.solitonCost, perExcess = 0.02) { //soliton tech: when who's burst is ready, every solitonDelay cycles, pay the energy and return how many times its usual damage the burst does, or 0 if it isn't ready, who keeps its own timer in solitonCycle
        if (who.solitonCycle > simulation.cycle || m.energy <= cost) return 0
        who.solitonCycle = simulation.cycle + b.solitonDelay
        const excess = Math.max(0, m.energy - cost - m.maxEnergy) //energy above max is spent too, each 1 energy of it adds perExcess times the damage
        m.energy -= cost + excess
        who.solitonSpent = cost + excess
        return 1 + perExcess * 100 * excess
    },
    solitonDamage: 64, //soliton tech: damage for each plasma-bot burst, the stream's wave and the plasma ball's pulse do their solitonCycles times their own base damage
    solitonCost: 0.1, //soliton tech: energy each plasma ball or plasma-bot burst costs
    solitonDelay: 240, //soliton tech: cycles between bursts, 4 seconds
    electronvoltBotScale: 0.75, //electronvolt tech: plasma-bot's beam and soliton bursts use this much energy
    solitonSparks(x, y) { //soliton tech: black sparks crackle off where a plasma-bot burst hit
        simulation.ephemera.push({
            isProjectile: true, //b.clearProjectiles() discards it
            count: 10, //cycles before it self removes
            do() {
                this.count--
                if (this.count < 0) simulation.removeEphemera(this)
                ctx.beginPath()
                for (let k = 0; k < 4; k++) {
                    let sx = x
                    let sy = y
                    const angle = 2 * Math.PI * Math.random()
                    ctx.moveTo(sx, sy)
                    for (let i = 0; i < 3; i++) {
                        const a = angle + 1.4 * (Math.random() - 0.5)
                        const step = 10 + 12 * Math.random()
                        sx += step * Math.cos(a)
                        sy += step * Math.sin(a)
                        ctx.lineTo(sx, sy)
                    }
                }
                ctx.lineWidth = 2
                ctx.strokeStyle = "#000"
                ctx.stroke()
            },
        })
    },
    coldPlasma(who, cycles = 120 + tech.iceIXFreezeTime - 150) { //cold plasma tech: freeze a mob that plasma touches, refreshed at most every half second so the freeze isn't rebuilt every cycle, 2 seconds, longer with triple point
        if (who.coldPlasmaCycle > simulation.cycle || !who.alive) return
        who.coldPlasmaCycle = simulation.cycle + 30
        mobs.statusSlow(who, cycles)
    },
    extruder: { //plasma torch tech: a thin wire of plasma flies straight out of the nose, then slides along the map, blocks, and mobs in a wave
        //the wire is plain points instead of bullets, so physics, mobs, and other tech skip them
        //m.hold calls do() every cycle, b.clearProjectiles() and the plasma torch's set() call clear()
        wire: [], //oldest point first
        lastAngle: 0, //aim when the last point was fired
        wasFiring: false, //fired a point last cycle, so the next point continues the same line
        canFire: true, //false after running out of energy, until energy regenerates to restartEnergy
        restartEnergy: 0.1, //10 energy
        hover: 3, //how far above a surface a point's base sits, so the wire's width shows on top of the map
        lowGap: 12, //gaps lower than this are too tight for the wire, so it treats them as walls
        range: 37, //cycles a point lasts, which sets how long the wire is, before plasma jet
        mobRange: 48, //cycles a point lasts while any of the wire touches a mob, before plasma jet
        potentialRange: 56, //electric potential tech: cycles a point lasts once the wire bends toward or touches a mob, 1.5x range, before plasma jet
        potentialStretch: 24, //electric potential tech: the wire stretches this many cycles of travel between a point on a mob and its neighbor before it breaks, instead of breakGap
        potentialReach: 150, //electric potential tech: points flying free or riding the wave curve toward mobs this close to their edge
        potentialTurn: 0.3, //electric potential tech: how hard they curve each cycle, as a share of their speed
        life: 37, //cycles a point lasts right now, before plasma jet, it grows toward mobRange while the wire touches a mob and shrinks back after, 1 per cycle, so the whole wire stretches and shrinks together
        holdCycle: 0, //the wire keeps growing until this cycle, set by touching a mob, so even a quick touch stretches it all the way
        mobReach: 20, //the wire flying this close to a mob's edge curves in and catches on it
        powerUpReach: 80, //the wire pulls in power ups this close to its edge, so the top of a 100 high arch still reaches one sitting on the floor under it
        breakGap: 6, //the wire breaks between neighbors farther apart than this many cycles of travel
        healGap: 3, //a break heals once its two ends are this many cycles of travel apart or closer, and aren't pulling apart, less than breakGap so a join doesn't flicker
        healMobGap: 1.5, //healGap for a break with an end on a mob
        tuckGap: 2.5, //neighbors on surfaces whose line crosses the map or a block, with bases this many cycles of travel apart or closer, are wrapping the same corner, so they tuck in against it instead of breaking
        healWait: 3, //cycles in a row the two ends of a break have to stay close and not pull apart before it heals, so ends that only pass by each other stay broken
        dmg: 0.3564, //damage each cycle to a mob with fullHits points of the wire on it, the old plasma torch beam did 0.9 but only to one mob in a straight line
        fullHits: 25, //points of the wire on a mob for full damage, about 2 wraps around a normal mob, more points add a little more
        kneeHits: 45, //past this many points on a mob, more than a normal wire wraps, damage grows as (hits / kneeHits) ** wrapPower instead of fading out
        wrapPower: 0.75, //between square root and linear, so a long wire coiled up on one mob never stops adding damage
        fade: Math.pow(0.1, 1 / 24), //each point touching a mob adds this much of the point before's damage, so point 25 adds 1/10 of the first
        slow: 0.97, //each point touching a mob scales its velocity by this, while it's faster than its speed cap below
        slowSpeed: 2, //the wire doesn't slow normal mobs below this speed
        slowBossSpeed: 4, //or bosses and shielded mobs below this speed
        lifetime() { //cycles a point lasts right now, a point is added every cycle, so this is also how many points the wire has
            //a long wire has a lot of points, spacing them out or speeding them up to cap the count made the wire shimmer or rush out
            return this.life * this.jet() * tech.bulletsLastLonger
        },
        jet() { //plasma jet makes the wire 1.5x longer per stack, half from faster points and half from points that last longer, so they stay about as far apart
            return Math.sqrt(tech.plasmaRangeScale)
        },
        speed() { //how far a point moves each cycle
            return 20 * this.jet()
        },
        solitons: [], //soliton tech: wave packets traveling down the wire, each is { at, hits, dmg, bonus }, at is the born cycle of the point it's on, counting down toward the tip, hits are the mobs it already burned
        solitonCycle: 0, //the next wave packet can start after this cycle
        solitonCost: 0.05, //energy each wave packet costs
        solitonCycles: 194, //each wave packet does this many cycles of the stream's full damage, so it scales with dmg
        solitonExcess: 0.01, //each 1 energy above max a wave packet spends adds this times its damage
        drain: 0.0009, //energy the stream costs each cycle, on top of the field's drain that cancels its regen, 1.2x the old plasma torch beam
        charges: [], //electronvolt tech: wave packets riding the wire back to the player from a wrapped mob, each is { at }, the born cycle of the point it's on, counting up toward the nose
        cold: null, //cold plasma tech: the one wave bouncing along the wire, { at, isOut }, at is the born cycle of the point it's on, isOut while it heads for the tip
        clear() {
            this.wire = []
            this.wasFiring = false
            this.life = this.range
            this.holdCycle = 0
            this.solitons = []
            this.charges = []
            this.cold = null
        },
        do(isFieldOn) { //every cycle, isFieldOn when the field button is down and the player isn't holding a block
            this.move(this.wire)
            const isFiring = isFieldOn && !m.isTimeDilated && this.fire() //no new points while time is stopped, they'd all share one born cycle and never expire
            if (tech.isSoliton) this.moveSolitons(isFiring)
            if (this.charges.length) this.moveCharges()
            if (tech.isPlasmaFreeze) this.moveCold(isFiring)
            this.draw(isFiring)
            this.wasFiring = isFiring
        },
        fire() { //add a point to the wire at the nose, false when out of energy
            const DRAIN = this.drain
            if (!this.canFire && m.energy >= this.restartEnergy) this.canFire = true
            if (m.energy < 0.01 || !this.canFire) { //below 1 energy counts as out, since regen alone would keep it just above the drain
                this.canFire = false //stay off until energy regenerates, so it doesn't sputter along on regen alone
                return false
            }
            m.energy -= DRAIN
            const isBranch = !this.wasFiring || Math.PI - Math.abs(Math.abs(this.lastAngle - m.angle) - Math.PI) > 0.13 //starts a new line, after a pause or when the aim jumps (angle change, wrapped around ±π)
            const r = 20 * player.scale
            this.emit(this.wire, m.pos, m.pos.x + player.velocity.x + r * Math.cos(m.angle), m.pos.y + player.velocity.y + r * Math.sin(m.angle), m.angle, isBranch)
            this.lastAngle = m.angle
            return true
        },
        emit(wire, from, x, y, angle, isBranch) { //add a point to the end of a wire at x, y flying toward angle, from is a spot it can see without going through a wall
            const speed = this.speed()
            const p = {
                x, //where it's drawn
                y,
                vx: speed * Math.cos(angle), //velocity, along the surface while it slides on one
                vy: speed * Math.sin(angle),
                speed, //how fast it slides along surfaces
                gap: speed, //how far it starts from the point before it
                on: null, //the map or block it slides on, null while it flies free
                nx: 0, //outward normal of the surface it slides on
                ny: 0,
                base: { x: 0, y: 0 }, //where it is on the surface, it's drawn up to 100 above that in arches, see arch()
                v1: null, //the edge of the surface it slides on, the body's own vertices
                v2: null,
                rise: 0, //distance along the surface since it landed or wrapped around a corner, it rises into the wave no steeper than 45°
                isTight: false, //under a roof too low to fit under
                born: simulation.cycle,
                isBranch, //starts a new line
                breakDistance: undefined, //while isBranch, how far it was from the point before it last cycle, to tell if a break is closing or pulling apart
                healWait: 0, //while isBranch, cycles in a row it's been close to the point before it and not pulling apart
                isCut: false, //a block ran into it, move() removes it
            }
            const hit = vertexCollision(from, p, [map, body])
            if (hit.who) { //the nose is in a wall, so start sliding along it
                this.attach(p, hit, p.vx, p.vy, 0, [map, body])
                this.land(p, wire[wire.length - 1], null)
            }
            wire.push(p)
        },
        move(wire) { //move every point of the wire, then tidy it up and damage mobs it touches
            const lifetime = this.lifetime()
            while (wire.length && simulation.cycle - wire[0].born > lifetime) wire.shift() //oldest points are first, anti-shear topology makes them last longer
            if (!wire.length) this.life = this.range
            if (!wire.length || m.isTimeDilated) return
            //only check the map, blocks, and mobs near the wire, a point is drawn up to 103 above its base, which can move and probe at most 2 * speed + a bit in one cycle, and it burns mobs within extruderRange / 2
            let minX = m.pos.x, maxX = m.pos.x, minY = m.pos.y, maxY = m.pos.y
            for (const p of wire) {
                if (p.x < minX) minX = p.x
                if (p.x > maxX) maxX = p.x
                if (p.y < minY) minY = p.y
                if (p.y > maxY) maxY = p.y
            }
            const reach = 2 * this.speed() + 130 + tech.extruderRange / 2 + Math.abs(player.velocity.x) + Math.abs(player.velocity.y)
            const isNear = who => who.bounds.max.x > minX - reach && who.bounds.min.x < maxX + reach && who.bounds.max.y > minY - reach && who.bounds.min.y < maxY + reach
            const blocks = body.filter(isNear)
            const mobs = mob.filter(who => who.alive && !who.isZombie && who.collisionFilter.mask && isNear(who)) //not your zombies, or mobs that can't touch anything, like dark matter and WIMPs
            const grips = mobs.filter(who => !who.isMobBullet) //mobs the wire wraps around
            const walls = [map.filter(isNear), blocks] //vertexCollision takes a list of body lists
            const solid = [...walls, grips]
            const isIn = (where, list) => list.find(who => Matter.Bounds.contains(who.bounds, where) && Matter.Vertices.contains(who.vertices, where))

            let isCut = false
            let isAttracted = false //electric potential tech: some of the wire is bending toward a mob
            for (let i = 0, len = wire.length; i < len; i++) {
                const p = wire[i]
                if (p.on && !p.on.isStatic) { //ride along with the block or mob it's on, as it moves and spins
                    const ux = p.on.velocity.x - p.on.angularVelocity * (p.base.y - p.on.position.y)
                    const uy = p.on.velocity.y + p.on.angularVelocity * (p.base.x - p.on.position.x)
                    p.base.x += ux
                    p.base.y += uy
                    p.x += ux
                    p.y += uy
                }
                const where = p.on ? p.base : p
                let grabber = null
                let attractor = null //electric potential tech: the closest mob the free point curves toward
                if (grips.length) {
                    grabber = isIn(where, grips)
                    if (!grabber && !(p.on && p.on.mob)) { //flying close to a mob, or riding the wave over the map or a block close to one, measured from where it's drawn on the wave
                        let closest = Infinity
                        for (const who of grips) {
                            const dx = p.x - who.position.x
                            const dy = p.y - who.position.y
                            const reach = who.radius + this.mobReach
                            const d2 = dx * dx + dy * dy
                            if (d2 < reach * reach) {
                                grabber = who
                                break
                            }
                            if (tech.isElectricPotential && d2 < closest && !who.isBadTarget && !who.isInvulnerable) {
                                const pull = who.radius + this.potentialReach
                                if (d2 < pull * pull) {
                                    closest = d2
                                    attractor = who
                                }
                            }
                        }
                    }
                }
                if (blocks.length && isIn(where, blocks)) { //a block ran into it
                    p.isCut = isCut = true
                } else if (grabber) { //it's in or flying close to a mob, so it catches on the mob
                    this.grab(p, grabber, wire[i - 1], wire[i + 1])
                } else if (p.on && !attractor) {
                    this.crawl(p, solid)
                } else {
                    if (attractor) {
                        p.on = null //electric potential tech: leave the map or block, and fly from where it's drawn on the wave toward the mob
                        this.steer(p, attractor)
                        isAttracted = true
                    }
                    this.fly(p, wire[i - 1], wire[i + 1], solid)
                }
            }
            if (isCut) { //a block ran through the wire, so cut it there
                for (let i = wire.length - 1; i > -1; i--) {
                    if (!wire[i].isCut) continue
                    if (i + 1 < wire.length) {
                        wire[i + 1].isBranch = true
                    } else {
                        this.wasFiring = false //it was the newest point, so the next point fired starts a new line
                    }
                    wire.splice(i, 1)
                }
            }

            this.tidy(wire, solid, walls, [blocks, grips], this.wasFiring)
            const isTouching = this.damage(mobs, wire)
            if (powerUp.length) this.pushPowerUps(wire, minX, maxX, minY, maxY)
            const longest = tech.isElectricPotential ? this.potentialRange : this.mobRange //electric potential tech: 1.5x longer once it bends toward a mob
            if (isTouching || isAttracted) this.holdCycle = simulation.cycle + longest - this.range
            this.life = Math.max(this.range, Math.min(longest, this.life + (simulation.cycle < this.holdCycle ? 1 : -1)))
        },
        steer(p, who) { //electric potential tech: turn a flying point toward a mob, keeping its speed, so the wire curves in like it's charged
            const dx = who.position.x - p.x
            const dy = who.position.y - p.y
            const d = Math.sqrt(dx * dx + dy * dy) || 1
            const vx = p.vx + this.potentialTurn * p.speed * dx / d
            const vy = p.vy + this.potentialTurn * p.speed * dy / d
            const v = Math.sqrt(vx * vx + vy * vy) || 1
            p.vx = p.speed * vx / v
            p.vy = p.speed * vy / v
        },
        grab(p, who, older, newer) { //put a point that's in or near a mob onto the mob's edge, straight out from its center
            const where = p.on && p.on.mob ? p.base : p //from where it's drawn, unless it's already on another mob
            const dx = where.x - who.position.x
            const dy = where.y - who.position.y
            const len = Math.sqrt(dx * dx + dy * dy) || 1
            const hit = vertexCollision(who.position, { x: who.position.x + 3 * who.radius * dx / len, y: who.position.y + 3 * who.radius * dy / len }, [[who]])
            if (!hit.who) return
            p.on = null //land on it fresh, so its wave starts on the mob
            this.attach(p, hit, -dx, -dy, 0, [[who]])
            this.land(p, older, newer)
        },
        tidy(wire, solid, walls, drawnOver, isGrowing) { //smooth the line, keep it from crossing the map, blocks, and mobs, and drop stray bits
            //solid is the map, blocks, and mobs, walls is just the map and blocks, drawnOver is the blocks and mobs, which are drawn under the wire, isGrowing while the wire's newest piece is still getting points
            //elasticity, pull each point toward the middle of its neighbors, so kinks straighten out but the big waves and arcs stay
            for (let pass = 0; pass < 2; pass++) {
                for (let i = 1, len = wire.length - 1; i < len; i++) {
                    const p = wire[i]
                    if (p.isBranch || wire[i + 1].isBranch) continue //the ends of each piece stay put
                    const to = { x: p.x + 0.4 * (0.5 * (wire[i - 1].x + wire[i + 1].x) - p.x), y: p.y + 0.4 * (0.5 * (wire[i - 1].y + wire[i + 1].y) - p.y) }
                    //sliding points ease back to their spot above the surface, and a free point can only be pulled into the map or a block by a neighbor that's on one
                    if (p.on || !(wire[i - 1].on || wire[i + 1].on) || !vertexCollision(p, to, solid).who) {
                        p.x = to.x
                        p.y = to.y
                    }
                }
            }
            if (drawnOver[0].length || drawnOver[1].length) { //the wire is drawn on top of blocks and mobs, unlike the map, so keep it from cutting across their corners as it eases around them or gets pulled by its neighbors
                for (const p of wire) {
                    if (!p.on) continue
                    const hit = vertexCollision(p.base, p, drawnOver)
                    if (hit.who) {
                        const dx = p.x - p.base.x
                        const dy = p.y - p.base.y
                        const len = Math.sqrt(dx * dx + dy * dy)
                        p.x = hit.x - this.hover * dx / len
                        p.y = hit.y - this.hover * dy / len
                    }
                }
            }
            //a line between neighbors farther apart than 1.5 cycles of travel can cross the map or a block
            //mobs don't count, the wire crawls over packs of them touching each other, and splitting it there chops off every point that gets to the gap between them
            for (let i = 1, len = wire.length; i < len; i++) {
                const p = wire[i]
                if (p.isBranch) continue
                const q = wire[i - 1]
                const far2 = 2.25 * p.gap * p.gap
                const d2 = (p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y)
                const gap = tech.isElectricPotential && ((p.on && p.on.mob) || (q.on && q.on.mob)) ? this.potentialStretch : this.breakGap //electric potential tech: stretch to keep hold of a mob that moves away
                if (d2 > gap * gap * p.gap * p.gap) { //neighbors pulled this far apart, like by a mob running off with part of the wire, would draw a long straight line, so break the wire there
                    p.isBranch = true
                    continue
                }
                if (d2 < far2 || !vertexCollision(q, p, walls).who) continue
                if (p.on && q.on && (p.base.x - q.base.x) * (p.base.x - q.base.x) + (p.base.y - q.base.y) * (p.base.y - q.base.y) < this.tuckGap * this.tuckGap * p.gap * p.gap && p.nx * q.nx + p.ny * q.ny > -0.5) {
                    //they're wrapping around the same corner, with their waves on either side of it, so tuck them in against it, unless they face opposite ways, like over and under a thin platform
                    p.x = p.base.x
                    p.y = p.base.y
                    q.x = q.base.x
                    q.y = q.base.y
                    p.rise = q.rise = 0 //and rise back into the arches slowly, instead of easing right back up into the corner and getting tucked again next cycle, which flickers
                } else { //they went different ways around it, like over and under a thin platform, so split the wire there
                    p.isBranch = true
                }
            }
            //heal short breaks, a piece that starts close to where the piece before it ends joins back on, the elasticity smooths the join over the next few cycles
            //only when the ends aren't pulling apart, so breaks from a jump in aim or points sliding opposite ways stay broken, and nothing in the way, so it doesn't rejoin across a wall
            for (let i = 1, len = wire.length; i < len; i++) {
                const p = wire[i]
                if (!p.isBranch) continue
                const q = wire[i - 1]
                const d = Math.sqrt((p.x - q.x) * (p.x - q.x) + (p.y - q.y) * (p.y - q.y))
                const isOnMob = (p.on && p.on.mob) || (q.on && q.on.mob) //mobs drag the wire around unpredictably, so a break there heals only if its ends get closer
                const isSteady = p.breakDistance !== undefined && d < p.breakDistance + 1 && d < (isOnMob ? this.healMobGap : this.healGap) * p.gap //close, and not pulling apart since last cycle
                p.breakDistance = d
                p.healWait = isSteady ? p.healWait + 1 : 0
                if (p.healWait < this.healWait || vertexCollision(q, p, walls).who) continue
                p.isBranch = false
                p.breakDistance = undefined //if it breaks again, start watching it over
                //pull the two ends a third of the way toward each other, the line between them is clear, so this can't push either into a wall
                const mx = 0.5 * (p.x + q.x)
                const my = 0.5 * (p.y + q.y)
                p.x += (mx - p.x) / 3
                p.y += (my - p.y) / 3
                q.x += (mx - q.x) / 3
                q.y += (my - q.y) / 3
            }
            //remove stray pieces only 1 to 3 points long, left over from splits and cuts, but not the newest piece while it's still growing from the nose
            for (let end = wire.length, i = wire.length - 1; i > -1; i--) {
                if (i && !wire[i].isBranch) continue //i is the first point of a piece that ends before end
                if (end - i < 4 && !(end === wire.length && isGrowing)) wire.splice(i, end - i)
                end = i
            }
        },
        crawl(p, solid) { //move a point along the surface it's on, following it around corners, and up and down in a wave
            const base = p.base
            const end = { x: base.x + p.vx, y: base.y + p.vy }
            let hit = vertexCollision(base, end, solid)
            if (!hit.who && !p.isTight) { //a gap too low for the wire to fit in, like under a block leaning on another, is a wall too, so it climbs over instead of squeezing in and getting split off, but once it's in one it can get out
                const up = this.lowGap - this.hover
                hit = vertexCollision(base, { x: end.x + up * p.nx, y: end.y + up * p.ny }, solid)
            }
            if (hit.who) {
                this.attach(p, hit, p.vx, p.vy, 1) //inside corner, go up the next wall
            } else {
                base.x = end.x
                base.y = end.y
                const probe = p.speed + 6
                hit = vertexCollision(base, { x: base.x - probe * p.nx, y: base.y - probe * p.ny }, solid)
                if (hit.who) {
                    this.attach(p, hit, -p.nx, -p.ny, 0) //still over the surface, follow it as it slopes
                } else { //past an outside corner, look back just under it and wrap around
                    const from = { x: base.x - 4 * p.nx, y: base.y - 4 * p.ny }
                    hit = vertexCollision(from, { x: from.x - probe * p.vx / p.speed, y: from.y - probe * p.vy / p.speed }, solid)
                    if (!hit.who) {
                        p.on = null //lost the surface, fly free from where it's drawn
                        return
                    }
                    this.attach(p, hit, -p.vx, -p.vy, -1)
                }
            }
            //rise and fall in arches pinned to the surface, up to 100 above it, or smaller around a small mob
            p.rise += p.speed
            const lift = Math.min(p.rise, this.arch(p))
            const up = Math.max(lift, this.lowGap) //and look a bit higher to see if it's in a gap too low to fit in
            const ceiling = vertexCollision(base, { x: base.x + up * p.nx, y: base.y + up * p.ny }, solid) //stay under low ceilings
            p.isTight = ceiling.dist2 < this.lowGap * this.lowGap
            const top = ceiling.dist2 < lift * lift ? { x: ceiling.x - this.hover * p.nx, y: ceiling.y - this.hover * p.ny } : { x: base.x + lift * p.nx, y: base.y + lift * p.ny }
            //ease toward that spot, halfway for every 20 it travels, so it swings around corners instead of jumping
            const ease = 1 - Math.pow(0.5, p.speed / 20)
            p.x += ease * (top.x - p.x)
            p.y += ease * (top.y - p.y)
        },
        archLength: 360, //how long the wave's arches are on a long surface, they're 100 high
        archCorner: Math.cos(0.5), //edges that turn less than about 30° from each other are one smooth surface, so a round boulder gets big arches instead of one per side
        archMobCorner: Math.cos(0.9), //mobs are rougher circles, so up to about 50°, mobs with 8 or more sides are round
        arch(p) { //how high above the surface a point is drawn, in arches pinned to the surface, so the wire holds the same shape as points flow through it
            //each smooth run of edges, from one sharp corner to the next, fits a whole number of arches about archLength long, so every corner is a low point, short runs get shorter, lower arches
            let a = p.v1
            let c = p.v2
            const vertices = a.body && a.body.vertices
            if (vertices && (a.index + 1) % vertices.length !== c.index) [a, c] = [c, a] //measure from the edge's first corner, in the body's order
            const ex = c.x - a.x
            const ey = c.y - a.y
            const length = Math.sqrt(ex * ex + ey * ey) || 1
            let run = a.wireArch
            if (!run || Math.abs(run.length - length) > 0.5) run = a.wireArch = this.archRun(a, length) //bodies don't bend, so it's worked out once per edge, again if a mob grows
            const along = run.along + ((p.base.x - a.x) * ex + (p.base.y - a.y) * ey) / length //distance from the start of the smooth run
            const unit = p.on.mob ? Math.min(this.archLength, 3.6 * p.on.radius) : this.archLength //smaller arches around smaller mobs
            const span = run.run / Math.max(1, Math.round(run.run / unit))
            const height = 100 * unit / this.archLength * Math.min(1, Math.sqrt(span / unit))
            return 0.5 * height * (1 - Math.cos(2 * Math.PI * along / span))
        },
        archRun(a, length) { //the smooth run of edges that the edge starting at vertex a is part of, how far into the run a is, and how long the run is
            const vertices = a.body && a.body.vertices
            if (!vertices) return { length, along: 0, run: length }
            const n = vertices.length
            const edge = k => {
                const from = vertices[k]
                const to = vertices[(k + 1) % n]
                return { x: to.x - from.x, y: to.y - from.y, length: Math.hypot(to.x - from.x, to.y - from.y) || 1 }
            }
            const corner = a.body.mob ? this.archMobCorner : this.archCorner
            const isSmooth = (e1, e2) => e1.x * e2.x + e1.y * e2.y > corner * e1.length * e2.length
            let along = 0
            let k = a.index
            let steps = 0
            while (steps < n - 1 && isSmooth(edge((k - 1 + n) % n), edge(k))) { //back to the last sharp corner
                k = (k - 1 + n) % n
                along += edge(k).length
                steps++
            }
            if (steps === n - 1) { //no sharp corners at all, like a round boulder, so the run is the whole way around, starting at the first vertex
                let around = 0
                along = 0
                for (let i = 0; i < n; i++) {
                    if (i === a.index) along = around
                    around += edge(i).length
                }
                return { length, along, run: around }
            }
            let run = along + length
            for (let j = a.index; isSmooth(edge(j), edge((j + 1) % n)); j = (j + 1) % n) run += edge((j + 1) % n).length //on to the next sharp corner
            return { length, along, run }
        },
        fly(p, older, newer, solid) { //move a free point in a straight line, and with the player, landing on whatever it hits
            //older and newer are the points fired just before and after it, it moves with most of the player's velocity, so the free wire moves almost as one piece
            const dx = p.vx + 0.7 * player.velocity.x
            const dy = p.vy + 0.7 * player.velocity.y
            const end = { x: p.x + dx, y: p.y + dy }
            const hit = vertexCollision(p, end, solid)
            if (hit.who) {
                this.attach(p, hit, dx, dy, 0, solid)
                this.land(p, older, newer)
            } else {
                p.x = end.x
                p.y = end.y
            }
        },
        attach(p, hit, dx, dy, turn, solid) { //put a point's base on the edge it hit, moving along it at the same speed, so the wire follows the map and blocks around corners
            //dx, dy is the way it was going when it hit, turn 1 goes up the new wall (inside corner), -1 wraps around the old surface (outside corner), 0 keeps going the same way
            //solid is what it can hit, only needed when it lands
            let tx = hit.v2.x - hit.v1.x
            let ty = hit.v2.y - hit.v1.y
            const len = Math.sqrt(tx * tx + ty * ty)
            tx /= len
            ty /= len
            const flip = tx * dy - ty * dx > 0 ? -1 : 1 //the normal faces back the way it came
            const nx = -ty * flip
            const ny = tx * flip
            const base = { x: hit.x + this.hover * nx, y: hit.y + this.hover * ny }
            const isLanding = !p.on
            let along = turn * (tx * p.nx + ty * p.ny) //which way along the edge, away from or around the surface it was on
            if (Math.abs(along) < 0.1) along = tx * p.vx + ty * p.vy //the edges are about parallel, or it was flying free
            if (isLanding && Math.abs(along) < 0.35 * p.speed) { //it hit about head on, so go the way that's open longer, instead of into a nearby corner where it would have to turn back
                const ahead = vertexCollision(base, { x: base.x + 150 * tx, y: base.y + 150 * ty }, solid)
                const behind = vertexCollision(base, { x: base.x - 150 * tx, y: base.y - 150 * ty }, solid)
                if (ahead.dist2 !== behind.dist2) along = ahead.dist2 > behind.dist2 ? 1 : -1
            }
            const speed = along < 0 ? -p.speed : p.speed
            p.vx = tx * speed
            p.vy = ty * speed
            p.nx = nx
            p.ny = ny
            p.on = hit.who
            p.v1 = hit.v1 //the edge it's on, the body's own vertices, so they move with it
            p.v2 = hit.v2
            p.base.x = base.x
            p.base.y = base.y
            if (isLanding) { //it starts down on the surface, and rises into the arches
                p.rise = 0
                p.x = base.x
                p.y = base.y
            } else if (turn < 0) { //the wave tucks in around outside corners, then rises back into the wave, so it doesn't swing across to the new side
                p.rise = 0
            }
        },
        land(p, older, newer) { //p just landed, older and newer are the points fired just before and after it
            //sliding the opposite way from a neighbor on the same surface means the aim crossed the surface's normal, so split the wire there instead of drawing a line between the two ends as they pull apart
            //a neighbor on another surface, like up the wall p is sliding toward, is just around a corner
            const isSameSurface = who => who && who.on && p.nx * who.nx + p.ny * who.ny > 0.7
            const isOpposite = who => isSameSurface(who) && p.vx * who.vx + p.vy * who.vy < 0
            if (p.on.mob && (isOpposite(older) || isOpposite(newer))) { //a mob is round, so wrap it the same way as the neighbor instead of splitting
                p.vx = -p.vx
                p.vy = -p.vy
                return
            }
            if (isOpposite(older)) p.isBranch = true
            if (isOpposite(newer)) newer.isBranch = true
        },
        damage(mobs, wire) { //burn and slow the mobs a wire touches or wraps around, true if it touched any
            const range = tech.extruderRange / 2
            let isTouching = false
            for (const who of mobs) {
                const radius = who.radius + range
                const touch = who.isMobBullet ? who.radius + Math.max(range, this.mobReach) : radius //the wire doesn't wrap mob bullets, so it can burn them from as far as it would catch on a mob
                const base = who.radius + 15 / 2 //radius without refractory metal, default extruderRange is 15
                const maxHits = this.fullHits
                let hits = 0
                let newest = null //the newest point touching the mob, the closest to the nose along the wire
                for (let i = 0; i < wire.length; i++) {
                    const p = wire[i]
                    const dx = p.x - who.position.x
                    const dy = p.y - who.position.y
                    if (p.on !== who && dx * dx + dy * dy > touch * touch) continue
                    hits++
                    newest = p
                    if (who.speed > (who.isBoss || who.isShielded ? this.slowBossSpeed : this.slowSpeed)) {
                        Matter.Body.setVelocity(who, { x: who.velocity.x * this.slow, y: who.velocity.y * this.slow });
                    }
                }
                if (!hits) continue
                isTouching = true
                //each point touching the mob adds a bit less than the one before, from 10% of this.dmg for the first point down to 1% at fullHits, up to kneeHits, then it grows by a power, refractory metal's wider wire burns hotter
                const curve = h => (1 - this.fade ** h) / (1 - this.fade ** maxHits)
                const burn = hits < this.kneeHits ? curve(hits) : curve(this.kneeHits) * (hits / this.kneeHits) ** this.wrapPower
                who.damage(this.dmg * burn * radius / base);
                if (who.alive) who.foundPlayer();
                if (tech.isElectronvolt && !who.isInvulnerable && !who.isShielded && !who.shield && !who.isMobBullet && !(who.electronvoltCycle > simulation.cycle)) { //electronvolt tech: the wire is touching it, so send energy back along the wire, at most every second for each mob, but not from shields, mob bullets, or mobs that can't be hurt
                    who.electronvoltCycle = simulation.cycle + 60
                    this.charges.push({ at: newest.born })
                }
            }
            return isTouching
        },
        draw(isFiring) { //the wire, oldest point first, on to the nose while firing
            if (!this.wire.length) return //nothing to draw, the packets and cold wave ride the wire, so they're gone too
            const r = 15 * player.scale
            const noseX = m.pos.x + r * Math.cos(m.angle)
            const noseY = m.pos.y + r * Math.sin(m.angle)
            ctx.beginPath()
            this.trace(this.wire)
            if (isFiring) ctx.lineTo(noseX, noseY)
            ctx.lineWidth = Math.min(80, tech.extruderRange) //the glow shows refractory metal's reach, but a very wide stroke is slow to draw
            const isHighPower = m.fieldUpgrades[5].isHighPower //plasma torch's secret combo: lavender, less saturated than cold plasma's blue
            ctx.strokeStyle = isHighPower ? "rgba(140,110,255,0.08)" : "rgba(255,0,110,0.06)"
            ctx.stroke()
            ctx.lineWidth = 4
            ctx.strokeStyle = isHighPower ? "rgb(140,110,255)" : "#f07"
            ctx.stroke()
            if (this.cold) { //a filled blue wave, the color of frozen mobs' outline
                ctx.beginPath()
                this.tracePackets(this.wire, [this.cold], 60, true)
                ctx.fillStyle = "rgba(0,100,255,0.85)"
                ctx.fill()
            }
            for (const packet of this.solitons) { //a filled black carrier wave, darker the more energy above max it spent
                ctx.beginPath()
                this.tracePackets(this.wire, [packet], 52, true)
                ctx.fillStyle = `rgba(0,0,0,${Math.min(0.9, 0.5 * packet.bonus ** 0.25)})`
                ctx.fill()
            }
            if (this.charges.length) { //a filled see-through magenta carrier wave, the color of plasma torch's energy bar
                ctx.beginPath()
                this.tracePackets(this.wire, this.charges, 34, true)
                ctx.fillStyle = "rgba(255,0,255,0.5)"
                ctx.fill()
            }
        },
        trace(wire) { //add a wire to the path, starting a new line at its first point, since the one that started it may have expired
            for (let i = 0, len = wire.length; i < len; i++) {
                const p = wire[i]
                if (p.isBranch || i === 0) {
                    ctx.moveTo(p.x, p.y)
                } else {
                    ctx.lineTo(p.x, p.y)
                }
            }
        },
        moveSolitons(isFiring) { //soliton tech: start a wave packet at the nose while firing, every b.solitonDelay cycles, it rides down the wire and burns each mob the wire is wrapped on as it passes
            const wire = this.wire
            if (isFiring && wire.length > 14) { //wait for the wire to grow, so it has somewhere to ride
                const bonus = b.solitonReady(this, this.solitonCost, this.solitonExcess)
                if (bonus) this.solitons.push({ at: wire[wire.length - 1].born, hits: [], dmg: this.solitonCycles * this.dmg * bonus, bonus })
            } else if (this.solitonCycle < simulation.cycle + 20) { //the last third of a second of cooldown only ticks once the wire is ready, so a packet doesn't start right with cold plasma's wave
                this.solitonCycle = simulation.cycle + 20
            }
            for (let k = this.solitons.length - 1; k > -1; k--) {
                const packet = this.solitons[k]
                const was = packet.at
                packet.at -= 0.25 //points per cycle, on top of the points moving out, so it moves along at 1.25x the speed of the points
                if (!wire.length || packet.at < wire[0].born) { //reached the tip
                    this.solitons.splice(k, 1)
                    continue
                }
                for (let i = wire.length - 1; i > -1 && wire[i].born > packet.at; i--) { //the points it passed this cycle, newest first
                    const p = wire[i]
                    const who = p.on
                    if (p.born > was || !who || !who.alive || packet.hits.includes(who)) continue
                    packet.hits.push(who)
                    who.damage(packet.dmg)
                    simulation.drawList.push({ x: p.x, y: p.y, radius: who.radius + 20 * Math.min(3, Math.sqrt(packet.bonus)), color: "rgba(0,0,0,0.35)", time: 10 })
                }
            }
        },
        moveCharges() { //electronvolt tech: each packet rides the wire back toward the nose, and gives energy when it gets there
            const wire = this.wire
            for (let k = this.charges.length - 1; k > -1; k--) {
                const packet = this.charges[k]
                packet.at += 2.25 //points per cycle, against the points moving out, so it comes back at 1.25x the speed they go out
                if (!wire.length) {
                    this.charges.splice(k, 1)
                } else if (packet.at >= wire[wire.length - 1].born) { //reached the nose
                    this.charges.splice(k, 1)
                    if (!tech.isNoEnergyRegen) {
                        m.energy += 1 //100 energy
                        simulation.energyGenGraphic()
                    }
                }
            }
        },
        pushPowerUps(wire, minX, maxX, minY, maxY) { //power ups touching the wire get pushed back along it toward the player
            //to stay cheap with 200 power ups, skip any outside the wire's bounds, and only check every 4th point, a different 4th each cycle, a push lasts 2 checks so one miss doesn't drop it
            const stride = 4
            const reach = tech.extruderRange / 2 + this.powerUpReach
            for (const who of powerUp) {
                const x = who.position.x
                const y = who.position.y
                const isPushed = who.streamPushCycle > simulation.cycle
                const r = who.size + reach + (isPushed ? 25 : 0) //a power up already on the wire holds on from a bit farther
                if (x > minX - r && x < maxX + r && y > minY - r && y < maxY + r) {
                    //use the closest checked point, the first one in reach can be several points toward the tip, since reach is much wider than the gap between points
                    let closest = -1
                    let closestDist2 = r * r
                    for (let i = simulation.cycle % stride, len = wire.length; i < len; i += stride) {
                        const dx = wire[i].x - x
                        const dy = wire[i].y - y
                        const dist2 = dx * dx + dy * dy
                        if (dist2 < closestDist2) {
                            closest = i
                            closestDist2 = dist2
                        }
                    }
                    if (closest > -1) {
                        let next = m.pos //aim at a point 5 closer to the nose, past the closest point skipped by the stride, so it's pulled onto the wire as it goes, or straight to the player from the end of a line
                        for (let j = closest + 1; j < wire.length && j < closest + 6 && !wire[j].isBranch; j++) next = wire[j]
                        const ux = next.x - x
                        const uy = next.y - y
                        const length = Math.sqrt(ux * ux + uy * uy) || 1
                        who.streamPush = { x: ux / length, y: uy / length }
                        who.streamPushCycle = simulation.cycle + 2 * stride
                    }
                }
                if (who.streamPushCycle > simulation.cycle) { //friction and a strong pull, easing toward 27 speed down the wire, with no gravity
                    Matter.Body.setVelocity(who, { x: 0.75 * who.velocity.x + 6.75 * who.streamPush.x, y: 0.75 * who.velocity.y + 6.75 * who.streamPush.y })
                    who.force.y -= who.mass * simulation.g
                }
            }
        },
        moveCold(isFiring) { //cold plasma tech: one wave bounces back and forth along the wire, off the tip and off the nose, freezing each mob it touches for 4 seconds
            const wire = this.wire
            if (!wire.length) {
                this.cold = null
                return
            }
            const nose = wire[wire.length - 1].born
            const tip = wire[0].born
            if (!this.cold) {
                if (isFiring && wire.length > 14) this.cold = { at: nose, isOut: true } //wait for the wire to grow, so it has somewhere to bounce
                return
            }
            const wave = this.cold
            wave.at += wave.isOut ? -0.5 : 2.5 //points per cycle, against the points moving out, so it moves 1.5 points along the wire each cycle either way
            if (wave.at <= tip) { //bounce off the tip
                let isMain = true //the tip is on the line still connected to the nose
                for (let i = wire.length - 1; i > 0 && isMain; i--) if (wire[i].isBranch) isMain = false
                if (isFiring && !isMain) { //the tip broke off from the line you're firing, so skip the trip back and start over at the nose
                    wave.at = nose
                    wave.isOut = true
                } else {
                    wave.at = tip
                    wave.isOut = false
                }
            } else if (wave.at >= nose) { //bounce off the nose
                wave.at = nose
                wave.isOut = true
            }
            let p = wire[0] //the point it's on
            for (let i = wire.length - 1; i > -1; i--) {
                if (wire[i].born <= wave.at) {
                    p = wire[i]
                    break
                }
            }
            for (const who of mob) {
                if (!who.alive || (who.isBadTarget && !who.isMobBullet) || who.isInvulnerable) continue
                const dx = p.x - who.position.x
                const dy = p.y - who.position.y
                const reach = who.radius + 30 //about half as tall as the wave is drawn, wide enough that it can't skip past a mob in one cycle
                if (dx * dx + dy * dy < reach * reach) b.coldPlasma(who, 240 + tech.iceIXFreezeTime - 150) //4 seconds, longer with triple point
            }
        },
        fitMob(p) { //how tall a wave packet is at a point, shrunk to fit a small mob the wire is wrapped on, full size on mobs radius 50 and up and off mobs, no smaller than for radius 5
            return p.on && p.on.alive ? Math.max(5, Math.min(50, p.on.radius)) / 50 : 1
        },
        tracePackets(wire, packets, height, isFilled = false) { //soliton, electronvolt, and cold plasma tech: add a carrier wave that swells and fades around each packet's spot on a wire to the path, up to height above and below it
            for (const packet of packets) {
                let x = 0, y = 0, isStart = true
                let first = 0, last = 0 //indexes of the first and last wire points under this piece of the wave
                const finish = () => { //end a piece of the wave, isFilled traces back along the wire under it, so filling it fills each hump between the wave and the wire
                    ctx.lineTo(x, y)
                    if (!isFilled) return
                    for (let k = last; k >= first; k--) ctx.lineTo(wire[k].x, wire[k].y)
                    ctx.closePath()
                }
                for (let i = 0, len = wire.length; i < len; i++) {
                    const p = wire[i]
                    const d = p.born - packet.at
                    if (d < -7 || d > 7) continue
                    const a = i && !p.isBranch ? wire[i - 1] : p
                    const c = i + 1 < len && !wire[i + 1].isBranch ? wire[i + 1] : p
                    const dx = c.x - a.x
                    const dy = c.y - a.y
                    const fit = (this.fitMob(a) + 2 * this.fitMob(p) + this.fitMob(c)) / 4 //blended with its neighbors, so the wave eases in and out where the wire wraps a mob
                    const off = fit * height * Math.exp(-0.09 * d * d) * Math.sin(1.3 * p.born - 0.8 * simulation.cycle) / (Math.sqrt(dx * dx + dy * dy) || 1)
                    const nx = p.x - dy * off
                    const ny = p.y + dx * off
                    if (isStart || p.isBranch) {
                        if (!isStart) finish()
                        ctx.moveTo(nx, ny)
                        isStart = false
                        first = i
                    } else {
                        ctx.quadraticCurveTo(x, y, (x + nx) / 2, (y + ny) / 2)
                    }
                    x = nx
                    y = ny
                    last = i
                }
                if (!isStart) finish()
            }
        },
    },
    lightning(where, velocity) {
        const speed = Vector.magnitude(velocity)
        const driftAmount = 0.5
        const makePath = function (from, to) {
            const dx = to.x - from.x
            const dy = to.y - from.y
            const distance = Math.hypot(dx, dy)
            const unit = distance ? { x: dx / distance, y: dy / distance } : { x: 1, y: 0 }
            const perpendicular = { x: -unit.y, y: unit.x }
            const intermediateCount = 5 + Math.floor(4 * Math.random())
            const offsetScale = Math.min(30, 0.3 * distance)
            const points = [{ x: from.x, y: from.y }]
            for (let i = 1; i <= intermediateCount; i++) {
                const percent = i / (intermediateCount + 1)
                const offset = (2 * Math.random() - 1) * offsetScale * Math.sin(Math.PI * percent)
                points.push({
                    x: from.x + dx * percent + perpendicular.x * offset,
                    y: from.y + dy * percent + perpendicular.y * offset
                })
            }
            points.push({ x: to.x, y: to.y })

            const branches = []
            if (distance && Math.random() < 0.35) {
                const branchCount = 1 + (Math.random() < 0.25 ? 1 : 0)
                for (let i = 0; i < branchCount; i++) {
                    const startIndex = 1 + Math.floor(Math.random() * intermediateCount)
                    const start = points[startIndex]
                    const side = Math.random() < 0.5 ? -1 : 1
                    const branchLength = 6 + Math.min(24, 0.7 * distance) * (0.5 + 0.5 * Math.random())
                    const angle = Math.atan2(dy, dx) + side * (0.5 + 0.7 * Math.random())
                    const branchUnit = { x: Math.cos(angle), y: Math.sin(angle) }
                    const branchPerpendicular = { x: -branchUnit.y, y: branchUnit.x }
                    const middleOffset = (2 * Math.random() - 1) * 0.2 * branchLength
                    branches.push([
                        { x: start.x, y: start.y },
                        {
                            x: start.x + 0.5 * branchLength * branchUnit.x + middleOffset * branchPerpendicular.x,
                            y: start.y + 0.5 * branchLength * branchUnit.y + middleOffset * branchPerpendicular.y
                        },
                        {
                            x: start.x + branchLength * branchUnit.x,
                            y: start.y + branchLength * branchUnit.y
                        }
                    ])
                }
            }
            return { points, branches, alpha: 1 }
        }
        const tracePath = function (path) {
            ctx.beginPath()
            ctx.moveTo(path.points[0].x, path.points[0].y)
            for (let i = 1; i < path.points.length; i++) ctx.lineTo(path.points[i].x, path.points[i].y)
            for (let i = 0; i < path.branches.length; i++) {
                const branch = path.branches[i]
                ctx.moveTo(branch[0].x, branch[0].y)
                for (let j = 1; j < branch.length; j++) ctx.lineTo(branch[j].x, branch[j].y)
            }
        }
        simulation.ephemera.push({
            count: 0,
            end: Math.floor(100 + 50 * Math.random()),
            isProjectile: true,
            position: { x: where.x, y: where.y },
            look: { x: where.x, y: where.y },
            steeringVelocity: { x: velocity.x, y: velocity.y },
            driftRate: driftAmount * Math.random(),
            paths: [],
            pathLimit: 3,
            isInsideMap: false,
            speed,
            do() {
                let didDamage = false
                const impactPositions = []
                if (this.count >= this.end) {
                    simulation.removeEphemera(this)
                    return
                }
                if (!(this.count % 3)) {
                    this.position = this.look
                    const rayStart = { x: this.position.x, y: this.position.y }

                    let closestMob = null
                    const targetRange = 300
                    let closestDistance = targetRange
                    for (let i = 0, len = mob.length; i < len; i++) {
                        if (mob[i].alive && !mob[i].isBadTarget && !mob[i].isInvulnerable) {
                            const distance = Vector.magnitude(Vector.sub(mob[i].position, this.position))
                            if (distance < closestDistance) {
                                closestDistance = distance
                                closestMob = mob[i]
                            }
                        }
                    }
                    if (closestMob) {
                        this.steeringVelocity = Vector.mult(Vector.normalise(Vector.sub(closestMob.position, this.position)), this.speed)
                    }

                    this.steeringVelocity = Vector.rotate(this.steeringVelocity, this.driftRate * (2 * Math.random() - 1))

                    // This part only affects the current jump.
                    const unit = Vector.rotate({ x: 1, y: 0 }, 2 * Math.PI * Math.random())
                    let entryPath = null
                    if (closestMob && closestDistance < 2 * closestMob.radius) {
                        this.look = { x: closestMob.position.x, y: closestMob.position.y }
                    } else {
                        let randomness = 1
                        if (closestMob) {
                            const snapDistance = 2 * closestMob.radius
                            const distanceScale = Math.max(0, Math.min(1, (closestDistance - snapDistance) / (targetRange - snapDistance)))
                            randomness = 0.05 + 0.95 * distanceScale
                        }
                        const randomVelocity = Vector.mult(unit, 0.8 * this.speed * randomness)
                        const stepScale = 0.7 + 0.6 * Math.random()
                        let move = Vector.mult(Vector.add(this.steeringVelocity, randomVelocity), stepScale)
                        const isInsideMap = Matter.Query.point(map, this.position).length > 0
                        if (isInsideMap && !this.isInsideMap) this.paths.length = 0
                        this.isInsideMap = isInsideMap
                        if (isInsideMap) move = Vector.mult(move, 6)
                        this.look = Vector.add(this.position, move)
                        if (!isInsideMap && Matter.Query.point(map, this.look).length) {
                            entryPath = makePath(rayStart, this.look)
                            this.position = this.look
                            this.paths.length = 0
                            this.isInsideMap = true
                            this.look = Vector.add(this.position, Vector.mult(move, 6))
                        }
                    }
                    const path = makePath(this.position, this.look)
                    if (entryPath) {
                        path.points = entryPath.points.concat(path.points.slice(1))
                        path.branches = entryPath.branches.concat(path.branches)
                    }
                    this.paths.unshift(path)
                    if (this.paths.length > this.pathLimit) this.paths.length = this.pathLimit

                    const hits = Matter.Query.ray(mob, rayStart, this.look, 25)
                    for (let i = 0; i < hits.length; i++) {
                        const who = hits[i].body
                        if (who.alive && !who.isInvulnerable) {
                            who.damage(0.5)
                            who.locatePlayer()
                            didDamage = true
                            impactPositions.push({
                                x: who.position.x,
                                y: who.position.y,
                                radius: who.radius
                            })
                        }
                    }
                }

                ctx.save()
                for (let i = this.paths.length - 1; i > 0; i--) {
                    const path = this.paths[i]
                    const opacity = path.alpha * (0.75 + 0.25 * Math.random())
                    tracePath(path)
                    ctx.strokeStyle = `rgba(35,110,220,${0.18 * opacity})`
                    ctx.lineWidth = 2
                    ctx.stroke()
                    path.alpha *= 0.8
                }

                if (this.paths.length) {
                    const path = this.paths[0]
                    const opacity = path.alpha * (0.75 + 0.25 * Math.random())
                    tracePath(path)
                    ctx.strokeStyle = `rgba(85,45,210,${0.12 * opacity})`
                    ctx.lineWidth = 16
                    ctx.stroke()

                    tracePath(path)
                    ctx.strokeStyle = `rgba(0,135,255,${0.65 * opacity})`
                    ctx.lineWidth = 5
                    ctx.stroke()

                    tracePath(path)
                    ctx.strokeStyle = `rgba(235,255,255,${0.95 * opacity})`
                    ctx.lineWidth = 1.25
                    ctx.stroke()
                    path.alpha *= 0.8
                }

                for (let i = 0; i < impactPositions.length; i++) {
                    const impact = impactPositions[i]
                    const radius = Math.max(18, 0.75 * impact.radius)
                    ctx.beginPath()
                    ctx.arc(impact.x, impact.y, radius, 0, 2 * Math.PI)
                    ctx.fillStyle = "rgba(65,155,255,0.2)"
                    ctx.fill()

                    ctx.beginPath()
                    const branchCount = 3 + Math.floor(3 * Math.random())
                    for (let j = 0; j < branchCount; j++) {
                        const angle = 2 * Math.PI * Math.random()
                        const length = radius * (0.8 + 0.7 * Math.random())
                        const unit = { x: Math.cos(angle), y: Math.sin(angle) }
                        const perpendicular = { x: -unit.y, y: unit.x }
                        const offset = (2 * Math.random() - 1) * 0.25 * length
                        ctx.moveTo(impact.x, impact.y)
                        ctx.lineTo(
                            impact.x + 0.5 * length * unit.x + offset * perpendicular.x,
                            impact.y + 0.5 * length * unit.y + offset * perpendicular.y
                        )
                        ctx.lineTo(impact.x + length * unit.x, impact.y + length * unit.y)
                    }
                    ctx.strokeStyle = "rgba(20,120,255,0.8)"
                    ctx.lineWidth = 1.5
                    ctx.stroke()
                }
                while (this.paths.length && this.paths[this.paths.length - 1].alpha < 0.01) this.paths.pop()
                ctx.restore()

                if (didDamage) {
                    simulation.removeEphemera(this)
                } else {
                    this.count++
                }
            }
        })
    },
    laser(where = {
        x: m.pos.x + 20 * Math.cos(m.angle),
        y: m.pos.y + 20 * Math.sin(m.angle)
    }, whereEnd = {
        x: where.x + 3000 * Math.cos(m.angle),
        y: where.y + 3000 * Math.sin(m.angle)
    }, damage = tech.laserDamage, reflections = tech.laserReflections, isThickBeam = false, push = 1, laserColor = tech.laserColor, isPlayer = true) {
        const reflectivity = 1 - 1 / (reflections * 3)
        const reflectionDamageScale = tech.isLaserReflectDamage ? 1.5 : reflectivity
        const reflectionMinHitDistance2 = 0.0001
        let best = { x: 1, y: 1, dist2: Infinity, who: null, v1: 1, v2: 1 };
        const path = [{ x: where.x, y: where.y }, { x: whereEnd.x, y: whereEnd.y }];
        const checkForCollisions = function (minHitDistance2 = 0) {
            best = vertexCollision(path[path.length - 2], path[path.length - 1], [mob, map, body], minHitDistance2);
        };
        const laserHitMob = function () {
            if (best.who.alive) {
                if (best.who.reflectLaser && !b.isBulletDo) best.who.reflectLaser(path[path.length - 2], best, 1)
                best.who.locatePlayer();
                if (best.who.damageReduction) {
                    if ( //iridescence
                        tech.laserCrit && !best.who.shield &&
                        Vector.dot(Vector.normalise(Vector.sub(best.who.position, path[path.length - 1])), Vector.normalise(Vector.sub(path[path.length - 1], path[path.length - 2]))) > 0.999 - 0.5 / best.who.radius
                    ) {
                        damage *= 1 + tech.laserCrit
                        simulation.drawList.push({ //add dmg to draw queue
                            x: path[path.length - 1].x,
                            y: path[path.length - 1].y,
                            radius: Math.sqrt(2500 * damage * best.who.damageReduction) + 5,
                            color: `hsla(${60 + 283 * Math.random()},100%,70%,0.5)`, // random hue, but not red
                            time: 16
                        });
                    } else {
                        simulation.drawList.push({ //add dmg to draw queue
                            x: path[path.length - 1].x,
                            y: path[path.length - 1].y,
                            radius: Math.sqrt(2000 * damage * best.who.damageReduction) + 2,
                            color: tech.laserColorAlpha,
                            time: simulation.drawTime
                        });
                    }
                    best.who.damage(damage);
                }
                if (tech.isLaserPush) { //push mobs away
                    const index = path.length - 1
                    Matter.Body.setVelocity(best.who, { x: best.who.velocity.x * 0.97, y: best.who.velocity.y * 0.97 });
                    const force = Vector.mult(Vector.normalise(Vector.sub(path[index], path[Math.max(0, index - 1)])), 0.003 * push * Math.min(6, best.who.mass))
                    Matter.Body.applyForce(best.who, path[index], force)
                }
            } else if (tech.isLaserPush && best.who.classType === "body") {
                const index = path.length - 1
                Matter.Body.setVelocity(best.who, { x: best.who.velocity.x * 0.97, y: best.who.velocity.y * 0.97 });
                const force = Vector.mult(Vector.normalise(Vector.sub(path[index], path[Math.max(0, index - 1)])), 0.003 * push * Math.min(6, best.who.mass))
                Matter.Body.applyForce(best.who, path[index], force)
            }
        };
        const reflection = function () { // https://math.stackexchange.com/questions/13261/how-to-get-a-reflection-vector
            const n = Vector.perp(Vector.normalise(Vector.sub(best.v1, best.v2)));
            const d = Vector.sub(path[path.length - 1], path[path.length - 2]);
            const nn = Vector.mult(n, 2 * Vector.dot(d, n));
            const r = Vector.normalise(Vector.sub(d, nn));
            path[path.length] = Vector.add(Vector.mult(r, 5000), path[path.length - 1]);
        };

        const grabPowerUp = function () {
            if (tech.isLaserGrabPowerUp) {
                const bestPowerUp = vertexCollision(path[path.length - 2], path[path.length - 1], [powerUp]);
                if (bestPowerUp.who && powerUps.canCollect(bestPowerUp.who)) {
                    for (let i = 0, len = powerUp.length; i < len; ++i) {
                        if (powerUp[i] === bestPowerUp.who && !simulation.isChoosing && (powerUp[i].name !== "heal" || m.maxHealth - m.health > 0.01 || tech.isOverHeal) && !(tech.isEnergyNoAmmo && powerUp[i].name === "ammo") && powerUp[i].cycle > 30 && !simulation.paused) {
                            powerUps.onPickUp(powerUp[i]);
                            powerUp[i].effect();
                            Matter.Composite.remove(engine.world, powerUp[i]);
                            powerUp.splice(i, 1);

                            m.addEnergy(0.8)
                            simulation.energyGenGraphic()
                            simulation.energyGenGraphic()
                            return;
                        }
                    }
                }
            }
        }
        checkForCollisions();
        if (best.dist2 !== Infinity) { //if hitting something
            path[path.length - 1] = { x: best.x, y: best.y };
            laserHitMob();
            grabPowerUp()
            for (let i = 0; i < reflections; i++) {
                reflection();
                checkForCollisions(reflectionMinHitDistance2);
                if (best.dist2 !== Infinity) { //if hitting something
                    path[path.length - 1] = { x: best.x, y: best.y };
                    damage *= reflectionDamageScale
                    laserHitMob();
                    grabPowerUp()
                } else {
                    break
                }
            }
        }
        if (isThickBeam) {
            for (let i = 1, len = path.length; i < len; ++i) {
                ctx.moveTo(path[i - 1].x, path[i - 1].y);
                ctx.lineTo(path[i].x, path[i].y);
            }
        } else if (tech.isLaserLens && isPlayer && b.guns[11].lensDamage !== 1) {
            ctx.strokeStyle = laserColor;
            ctx.lineWidth = 2
            ctx.lineDashOffset = 900 * Math.random()
            ctx.setLineDash([50 + 120 * Math.random(), 50 * Math.random()]);
            for (let i = 1, len = path.length; i < len; ++i) {
                ctx.beginPath();
                ctx.moveTo(path[i - 1].x, path[i - 1].y);
                ctx.lineTo(path[i].x, path[i].y);
                ctx.stroke();
                if (tech.isLaserReflectDamage) {
                    ctx.lineWidth = Math.min(16, ctx.lineWidth * 1.4); //reflections get stronger
                } else {
                    ctx.globalAlpha *= reflectivity; //reflections are less intense
                }
            }
            ctx.setLineDash([]);
            // ctx.globalAlpha = 1;

            //glow
            ctx.lineWidth = 9 + 2 * b.guns[11].lensDamageOn
            ctx.globalAlpha = 0.13
            ctx.beginPath();
            for (let i = 1, len = path.length; i < len; ++i) {
                ctx.moveTo(path[i - 1].x, path[i - 1].y);
                ctx.lineTo(path[i].x, path[i].y);
            }
            ctx.stroke();
            ctx.globalAlpha = 1;
        } else {
            ctx.strokeStyle = laserColor;
            ctx.lineWidth = 2
            ctx.lineDashOffset = 900 * Math.random()
            ctx.setLineDash([50 + 120 * Math.random(), 50 * Math.random()]);
            for (let i = 1, len = path.length; i < len; ++i) {
                ctx.beginPath();
                ctx.moveTo(path[i - 1].x, path[i - 1].y);
                ctx.lineTo(path[i].x, path[i].y);
                ctx.stroke();
                if (tech.isLaserReflectDamage) {
                    ctx.lineWidth = Math.min(16, ctx.lineWidth * 1.4); //reflections get stronger
                } else {
                    ctx.globalAlpha *= reflectivity; //reflections are less intense
                }
            }
            ctx.setLineDash([]);
            ctx.globalAlpha = 1;
        }
    },
    AoEStunEffect(where, range, cycles = 120 + 60 * Math.random()) {
        for (let i = 0, len = mob.length; i < len; ++i) {
            if (mob[i].alive && !mob[i].isShielded && !mob[i].shield && !mob[i].isBadTarget) {
                if (Vector.magnitude(Vector.sub(where, mob[i].position)) - mob[i].radius < range) mobs.statusStun(mob[i], cycles)
            }
        }
        simulation.drawList.push({
            x: where.x,
            y: where.y,
            radius: range,
            color: "rgba(0,0,0,0.1)",
            time: 15
        });
    },
    laserMine(position, velocity = {
        x: 0,
        y: -8
    }) {
        const me = body.length;
        body[me] = Bodies.polygon(position.x, position.y, 3, 33, {
            bulletType: "laser mine",
            angle: m.angle,
            friction: 0,
            frictionAir: 0.025,
            restitution: 0.5,
            lookFrequency: 67 + Math.floor(7 * Math.random()),
            drain: 0.7 * tech.laserDrain,
            isDetonated: false,
            torqueMagnitude: 0.000003 * (Math.round(Math.random()) ? 1 : -1),
            range: 1500,
            endCycle: Infinity,
            classType: "body",
            collisionFilter: {
                category: cat.bullet,
                mask: cat.map | cat.body | cat.mob | cat.mobBullet | cat.mobShield
            },
            onEnd() { },
            detonate() { //start spinning lasers, also used when a block boss or blocks attack would take this mine
                if (this.isDetonated) return
                this.do = this.laserSpin
                if (this.angularSpeed < 0.5) this.torque += this.inertia * this.torqueMagnitude * 200 //spin
                this.endCycle = simulation.cycle + 360 + 120
                this.isDetonated = true
            },
            do() {
                if (!(m.isHolding && m.holdingTarget === this) && !this.isStatic) this.force.y -= this.mass * simulation.g; //float like a zero-g laser mine
                if (!(simulation.cycle % this.lookFrequency) && m.energy > this.drain) { //find mob targets
                    const blocks = body.filter(who => who !== this)
                    for (let i = 0, len = mob.length; i < len; ++i) {
                        if (
                            Vector.magnitude(Vector.sub(this.position, mob[i].position)) < 1300 &&
                            !mob[i].isBadTarget &&
                            !Matter.Query.rayAny(map, this.position, mob[i].position) &&
                            !Matter.Query.rayAny(blocks, this.position, mob[i].position)
                        ) {
                            if (tech.isStun) b.AoEStunEffect(this.position, 1300); //AoEStunEffect(where, range, cycles = 90 + 60 * Math.random()) {
                            this.detonate()
                            break
                        }
                    }
                }
            },
            reflections: Math.max(0, tech.laserReflections - 2),
            laserSpin() {
                if (!(m.isHolding && m.holdingTarget === this) && !this.isStatic) this.force.y -= this.mass * simulation.g;
                //drain energy
                if (m.energy > this.drain) {
                    m.energy -= this.drain
                    if (this.angularSpeed < 0.05) this.torque += this.inertia * this.torqueMagnitude //spin

                    //fire lasers
                    ctx.strokeStyle = tech.laserColor;
                    ctx.lineWidth = 1.5
                    // ctx.globalAlpha = 1;
                    ctx.beginPath();
                    for (let i = 0; i < 3; i++) {
                        const dir = Vector.normalise(Vector.sub(this.vertices[i], this.position))
                        const where = Vector.add(this.vertices[i], dir) //start 1px outside the corner so the beam doesn't hit this block
                        const endPoint = Vector.add(where, Vector.mult(dir, 2500))
                        b.laser(where, endPoint, tech.laserDamage * 13, this.reflections, true, 1, tech.laserColor, false)
                    }
                    ctx.stroke();
                    // ctx.globalAlpha = 1;
                }
                if (this.endCycle - 60 < simulation.cycle) {
                    this.do = function () {
                        if (!(m.isHolding && m.holdingTarget === this) && !this.isStatic) this.force.y -= this.mass * simulation.g;
                    } //no laser, no spin
                }
            },
        })
        Matter.Body.setVelocity(body[me], velocity);
        Composite.add(engine.world, body[me]); //add mine block to world
        if (m.solidifyThrownBlock) m.solidifyThrownBlock(body[me]);
    },
    mine(where, velocity, angle = 0) {
        const bIndex = body.length;
        const mine = body[bIndex] = Bodies.rectangle(where.x, where.y, 60, 64 / 3, {
            angle: angle,
            density: 0.003, //3x default density (mass 3.84) so tap vs hold charge is controllable
            friction: 1,
            frictionStatic: 1,
            frictionAir: 0,
            restitution: 0,
            classType: "body",
            bulletType: "mine",
            collisionFilter: {
                category: cat.bullet,
                mask: cat.map | cat.body | cat.mob | cat.mobBullet | cat.mobShield //doesn't collide with player or other bullets until solidified/armed
            },
            stillCount: 0,
            canStick: true,
            isArming: false,
            isArmed: false,
            endCycle: Infinity,
            lookFrequency: 0,
            range: 700 - 300 * tech.isFoamMine,
            childScale: 1,
            onEnlarge(scale) {
                this.childScale *= scale
            },
            fireChildren(fire) { //only shots emitted by this mine inherit its size, including delayed foam
                const start = bullet.length
                const bubbleStart = b.bubbles().length
                const result = fire()
                for (let i = start; i < bullet.length; i++) {
                    bullet[i].collisionFilter.group = this.collisionFilter.group
                    if (this.childScale !== 1) b.enlarge(bullet[i], this.childScale)
                }
                if (this.childScale !== 1) {
                    const bubbles = b.bubbles()
                    for (let i = bubbleStart; i < bubbles.length; i++) bubbles[i].radius *= this.childScale
                }
                return result
            },
            needlesPerBurst: 15, //instead of 22 nails, needles hit harder and pierce, about 1.65x damage
            sentryNeedleCost: 1.4, //sentry needles use more shots and fire slower than nails by this much
            fireNails(num, speed, range, damage) {
                const shoot = tech.isNeedles ? velocity => {
                    const angle = Math.atan2(velocity.y, velocity.x)
                    const offset = 37.5 * tech.bulletSize * this.childScale //half a needle, so its tail doesn't start in the wall this mine is stuck to
                    b.needle(angle, { x: this.position.x + offset * Math.cos(angle), y: this.position.y + offset * Math.sin(angle) })
                } : undefined
                return this.fireChildren(() => b.targetedNail(this.position, num, speed, range, damage, this, shoot))
            },
            onPickUp() {
                if (this.isStatic) {
                    Matter.Body.setStatic(this, false)
                    this.force.x = 0
                    this.force.y = 0
                    this.torque = 0
                    Matter.Body.setVelocity(this, { x: 0, y: 0 })
                    Matter.Body.setAngularVelocity(this, 0)
                }
                this.attachedMap = null
                this.canStick = false
                this.stillCount = 0
            },
            onThrow() {
                if (!tech.isBlockRestitution) this.canStick = true
                this.stillCount = 0
            },
            detonate() { //fire this mine's normal payload now, used when a block boss or blocks attack would take this mine
                this.isArmed = true
                this.isForcedDetonation = true //sentry mines fire their burst too
                this.endCycle = 0
            },
            onEnd() {
                if (this.isArmed && (!tech.isMineSentry || this.isForcedDetonation)) {
                    if (tech.isFoamMine) {
                        if (b.shotCount() > 399) return //too much foam already, don't fire nails instead
                        //send 14 in random directions slowly
                        for (let i = 0; i < 12; i++) {
                            const radius = 13 + 8 * Math.random()
                            const velocity = { x: 0.5 + 5.5 * Math.random(), y: 0 }
                            this.fireChildren(() => b.foam(this.position, Vector.rotate(velocity, this.angle + 1.57 + 3 * (Math.random() - 0.5)), radius)) //6.28 * Math.random()
                        }
                        //send 50 targeted, 1 per game cycle
                        const where = { x: this.position.x, y: this.position.y }
                        const onLevel = level.onLevel
                        const mine = this
                        let count = 0
                        simulation.ephemera.push({
                            do() {
                                if (count >= 50 || onLevel !== level.onLevel) {
                                    simulation.removeEphemera(this)
                                } else if (!simulation.isChoosing) {
                                    count++
                                    mine.fireChildren(() => b.targetedFoam(where))
                                }
                            }
                        })
                    } else if (tech.isSuperMine) {
                        this.fireChildren(() => b.targetedBall(this.position, 22 + 2 * tech.extraSuperBalls, undefined, undefined, undefined, this))
                    } else {
                        this.fireNails(tech.isNeedles ? this.needlesPerBurst : 22, 40 + 10 * Math.random(), 1200, 2.2)
                    }
                }
            },
            tryStick() {
                if (!this.canStick || this.isStatic || (m.isHolding && m.holdingTarget === this)) return false
                const collide = Matter.Query.collides(this, map)
                if (collide.length > 0) {
                    const surfaceOf = hit => hit.parentA === this ? hit.parentB : hit.parentA
                    for (let i = 0; i < collide.length; i++) {
                        const surface = surfaceOf(collide[i])
                        if (surface.collisionFilter.category === cat.map) {
                            const normal = collide[i].parentA === this ? Vector.neg(collide[i].normal) : collide[i].normal
                            const angle = Vector.angle(normal, { x: 1, y: 0 })
                            Matter.Body.setAngle(this, Math.atan2(normal.x, -normal.y))
                            for (let j = 0; j < 10; j++) { //move until touching map again after rotation
                                const contacts = Matter.Query.collides(this, map)
                                if (contacts.length > 0) {
                                    if (angle > -0.2 || angle < -1.5) { //don't stick to level ground
                                        this.attachedMap = contacts.some(hit => surfaceOf(hit) === surface) ? surface : surfaceOf(contacts[0])
                                        Matter.Body.setVelocity(this, { x: 0, y: 0 });
                                        Matter.Body.setStatic(this, true) //don't set to static if not touching map
                                        this.collisionFilter.category = 0
                                        this.collisionFilter.mask = 0 //cat.map | cat.bullet
                                    } else {
                                        Matter.Body.setVelocity(this, { x: 0, y: 0 });
                                        Matter.Body.setAngularVelocity(this, 0)
                                    }
                                    this.canStick = false
                                    if (!this.isArmed && !this.isArming) this.arm();
                                    //sometimes the mine can't attach to map and it just needs to be reset
                                    if (this.isStatic) {
                                        const mine = this
                                        let wait = 6 //game cycles
                                        simulation.ephemera.push({
                                            do() {
                                                if (!body.includes(mine) || (m.isHolding && mine === m.holdingTarget) || !mine.isStatic) { //mine is gone or picked up
                                                    simulation.removeEphemera(this)
                                                } else if (--wait < 0) {
                                                    simulation.removeEphemera(this)
                                                    if (Matter.Query.collides(mine, map).length === 0 || Matter.Query.point(map, mine.position).length > 0) {
                                                        mine.endCycle = 0 // if not touching map reset
                                                        mine.isArmed = false
                                                        b.mine(mine.position, mine.velocity, mine.angle)
                                                    }
                                                }
                                            }
                                        })
                                    }
                                    return true
                                }
                                Matter.Body.setPosition(this, Vector.add(this.position, Vector.mult(normal, 2))) //move until you are touching the wall
                            }
                            break
                        }
                    }
                }
                return false
            },
            do() {
                if (m.isHolding && m.holdingTarget === this) return
                if (!this.tryStick()) {
                    if (this.speed < 1 && this.angularSpeed < 0.01) this.stillCount++
                    if (this.stillCount > 25) {
                        this.canStick = false
                        this.arm();
                    }
                }
            },
            arm() {
                this.isArming = true
                if (!this.isStatic && this.collisionFilter.category !== 0) {
                    this.collisionFilter.mask |= cat.bullet //can now collide with other bullets
                }
                this.lookFrequency = simulation.cycle + 60
                this.do = function () { //overwrite the do method for this mine
                    if (this.canStick) this.tryStick()
                    if (simulation.cycle > this.lookFrequency) {
                        this.isArmed = true
                        this.lookFrequency = 55 + Math.floor(22 * Math.random())
                        simulation.drawList.push({ x: this.position.x, y: this.position.y, radius: 13, color: "#f00", time: 4 });
                        this.do = function () { //overwrite the do method for this mine
                            if (this.canStick) this.tryStick()
                            if (!(simulation.cycle % this.lookFrequency)) { //find mob targets
                                const random = 300 * Math.random()
                                const blocks = body.filter(who => who !== this)
                                for (let i = 0, len = mob.length; i < len; ++i) {
                                    if (
                                        !mob[i].isBadTarget &&
                                        !mob[i].isInvulnerable &&
                                        Vector.magnitude(Vector.sub(this.position, mob[i].position)) < this.range + mob[i].radius + random &&
                                        !Matter.Query.rayAny(map, this.position, mob[i].position) &&
                                        !Matter.Query.rayAny(blocks, this.position, mob[i].position)
                                    ) {
                                        if (tech.isStun) b.AoEStunEffect(this.position, this.range + mob[i].radius + random); //AoEStunEffect(where, range, cycles = 90 + 60 * Math.random()) {
                                        if (tech.isMineSentry) {
                                            const isNeedles = tech.isNeedles && !tech.isFoamMine && !tech.isSuperMine
                                            this.lookFrequency = Math.floor((5 + 7 * b.fireCDscale + 10 * (tech.isOneSuperBall && tech.isSuperMine) + Math.floor(2 * Math.random())) * (isNeedles ? this.sentryNeedleCost : 1))
                                            // this.endCycle = Infinity
                                            this.shots = tech.sentryAmmo
                                            this.do = function () { //overwrite the do method for this mine
                                                if (this.canStick) this.tryStick()
                                                if (!(simulation.cycle % this.lookFrequency)) { //find mob targets
                                                    if (tech.isFoamMine) {
                                                        if (b.shotCount() < 400) { //wait for foam to pop instead of firing nails
                                                            this.shots -= 0.6 * this.fireChildren(() => b.targetedFoam(this.position, 1, 21 + 7 * Math.random(), 1200, false))
                                                            this.fireChildren(() => b.targetedFoam(this.position, 1, 21 + 7 * Math.random(), 1200, false))
                                                        }
                                                    } else if (tech.isSuperMine) {
                                                        const cost = tech.isOneSuperBall ? 2 : 0.7
                                                        this.shots -= cost * this.fireChildren(() => b.targetedBall(this.position, 1, 42 + 12 * Math.random(), 1200, false, this))
                                                        for (let i = 0, len = tech.extraSuperBalls / 4; i < len; i++) {
                                                            if (Math.random() < 0.33) this.fireChildren(() => b.targetedBall(this.position, 1, 42 + 12 * Math.random(), 1200, false, this))
                                                        }
                                                    } else {
                                                        this.shots -= (tech.isNeedles ? this.sentryNeedleCost : 1) * this.fireNails(1, 45 + 5 * Math.random(), 1100, 2.3)
                                                    }
                                                    if (this.shots < 0) this.endCycle = 0
                                                    if (!(simulation.cycle % (this.lookFrequency * 6))) {
                                                        simulation.drawList.push({ x: this.position.x, y: this.position.y, radius: 11, color: "#fe0", time: 4 });
                                                    }
                                                }
                                            }
                                            break
                                        } else {
                                            this.endCycle = 0 //end life if mob is near and visible
                                            break
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            },
        });
        mine.collisionFilter.group = -mine.id; //child shots from this mine won't collide with it
        mine.torque += mine.inertia * 0.0002 * (0.5 - Math.random())
        Matter.Body.setVelocity(mine, velocity);
        Composite.add(engine.world, mine); //add mine block to world
        if (m.solidifyThrownBlock) m.solidifyThrownBlock(mine);
        return mine;
    },
    seekAroundWalls(who) { //steers a flying bullet around walls to where one of the closest mobs was, false when it can see its target or there's no way to a mob
        let isTurn = who.path === undefined ? !((simulation.cycle + who.id) % 12) : pathFinding.isTurn(who, who.id) //the first look is sooner
        if (isTurn || !((simulation.cycle + who.id) % 6)) {
            const target = who.lockedOn || who.path?.who
            const isTarget = target && pathFinding.isMobTarget(target)
            const isFar = isTarget && Vector.magnitudeSquared(Vector.sub(who.position, target.position)) > 2250000
            if (isFar && !isTurn) return b.followPath(who) //past 1500 it only checks on its turn
            if (isTarget && pathFinding.canReach(who.position, target.position, 1)) { //go straight to it
                who.lockedOn = target
                who.lastSeen = simulation.cycle
                if (isTurn) pathFinding.update(pathFinding.refresh) //a door could close
            } else {
                if (who.lockedOn) { //go to where it last saw it
                    who.path = { who: target, route: [], where: { x: target.position.x, y: target.position.y } }
                    who.lockedOn = null
                }
                if (target && !isTarget) isTurn = true //look for another one now
                if (isTurn) {
                    who.lockedOn = null
                    if (who.path === undefined) who.pathTurn = simulation.cycle
                    who.mobGroup ??= Math.floor(pathFinding.mobGroups * Math.random()) //so they don't all go to the same mob
                    pathFinding.isLate = false
                    const path = pathFinding.toMob(who.position, who.mobGroup)
                    if (pathFinding.isLate) who.pathTurn = simulation.cycle + 1
                    else if (!path) who.pathTurn = simulation.cycle + 12
                    if (!isTarget || !path || !(who.lastSeen > path.cycle)) who.path = path //unless it saw its target after that
                    if (path && !path.route.length && pathFinding.canReach(who.position, path.who.position, 1)) {
                        who.lockedOn = path.who
                        who.lastSeen = simulation.cycle
                    }
                }
            }
        }
        return b.followPath(who)
    },
    followPath(who) { //false when it's going straight to a target it can see, or it has no path
        if (who.lockedOn || !who.path) return false
        who.force = Vector.mult(Vector.normalise(pathFinding.follow(who, who.path.route, who.path.where)), who.mass * who.thrust)
        return true
    },
    worm(where, isFreeze = tech.isSporeFreeze) { //used with the tech upgrade in mob.death()
        const bIndex = bullet.length;
        const wormSize = 6 + tech.wormSize * 4.2 * Math.random()
        bullet[bIndex] = Bodies.polygon(where.x, where.y, 3, 3, {
            inertia: Infinity,
            isFreeze: isFreeze,
            isChemotaxis: tech.isChemotaxis,
            restitution: 0.5,
            // angle: Math.random() * 2 * Math.PI,
            friction: 0,
            frictionAir: 0.025,
            thrust: (tech.isSporeFollow ? 0.0012 : 0.00055) * (1 + 0.5 * (Math.random() - 0.5)),
            wormSize: wormSize,
            wormTail: 1 + Math.max(4, Math.min(wormSize - 2 * tech.wormSize, 30)),
            dmg: (tech.isMutualism ? 9.5 : 3.2) * wormSize,
            lookFrequency: 100 + Math.floor(37 * Math.random()),
            classType: "bullet",
            collisionFilter: {
                category: cat.bullet,
                mask: cat.map | cat.mob | cat.mobBullet | cat.mobShield //no collide with body
            },
            endCycle: simulation.cycle + Math.floor((600 + Math.floor(Math.random() * 420)) * tech.bulletsLastLonger),
            minDmgSpeed: 0,
            playerOffPosition: { //used when moving towards player to keep spores separate
                x: 100 * (Math.random() - 0.5),
                y: 100 * (Math.random() - 0.5)
            },
            beforeDmg(who) {
                if (who.isInvulnerable) {
                    Matter.Body.setVelocity(this, Vector.mult(this.velocity, 0.1));
                } else {
                    if (tech.isSpawnBulletsOnDeath && who.alive && who.isDropPowerUp) {
                        setTimeout(() => {
                            if (!who.alive) {
                                for (let i = 0, len = tech.isMobDeathRepeat ? 6 : 3; i < len; i++) { //spawn 3 more, double beta decay doubles it
                                    b.worm(this.position)
                                    bullet[bullet.length - 1].endCycle = Math.min(simulation.cycle + Math.floor(420 * tech.bulletsLastLonger), this.endCycle + 180 + Math.floor(60 * Math.random())) //simulation.cycle + Math.floor(420 * tech.bulletsLastLonger)
                                }
                            }
                            this.endCycle = 0; //bullet ends cycle after doing damage
                        }, 1);
                    } else {
                        this.endCycle = 0; //bullet ends cycle after doing damage
                    }
                    if (this.isFreeze) mobs.statusSlow(who, 90)
                }
            },
            onEnd() {
                b.refundMutualism(this)
            },
            tailCycle: 6.28 * Math.random(),
            do() {
                this.tailCycle += this.speed * 0.025
                ctx.beginPath(); //draw nematode
                ctx.moveTo(this.position.x, this.position.y);
                // const dir = Vector.mult(Vector.normalise(this.velocity), -Math.min(100, this.wormTail * this.speed))
                const speed = Math.min(7, this.speed)
                const dir = Vector.mult(Vector.normalise(this.velocity), -0.6 * this.wormTail * speed)
                const tail = Vector.add(this.position, dir)
                const wiggle = Vector.add(Vector.add(tail, dir), Vector.rotate(dir, Math.sin(this.tailCycle)))
                // const wiggle = Vector.add(tail, Vector.rotate(dir, Math.sin((m.cycle - this.endCycle) * 0.03 * this.speed)))
                ctx.quadraticCurveTo(tail.x, tail.y, wiggle.x, wiggle.y) // ctx.quadraticCurveTo(controlPoint.x, controlPoint.y, this.vertices[0].x, this.vertices[0].y)
                // ctx.lineTo(tail.x, tail.y);
                ctx.lineWidth = this.wormSize;
                ctx.strokeStyle = "#000";
                ctx.stroke();

                if (this.isChemotaxis && b.seekAroundWalls(this)) return
                if (this.lockedOn && this.lockedOn.alive) {
                    this.force = Vector.mult(Vector.normalise(Vector.sub(this.lockedOn.position, this.position)), this.mass * this.thrust)
                } else {
                    if (!(simulation.cycle % this.lookFrequency)) { //find mob targets
                        this.closestTarget = null;
                        this.lockedOn = null;
                        let closeDist = Infinity;
                        for (let i = 0, len = mob.length; i < len; ++i) {
                            if (!mob[i].isBadTarget && !Matter.Query.rayAny(map, this.position, mob[i].position) && !mob[i].isInvulnerable) {
                                const targetVector = Vector.sub(this.position, mob[i].position)
                                const dist = Vector.magnitude(targetVector) * (Math.random() + 0.5);
                                if (dist < closeDist) {
                                    this.closestTarget = mob[i].position;
                                    closeDist = dist;
                                    this.lockedOn = mob[i]
                                    if (0.3 > Math.random()) break //doesn't always target the closest mob
                                }
                            }
                        }
                    }
                    if (tech.isSporeFollow && this.lockedOn === null) { //move towards player //checking for null means that the spores don't go after the player until it has looked and not found a target
                        const dx = this.position.x - m.pos.x;
                        const dy = this.position.y - m.pos.y;
                        if (dx * dx + dy * dy > 10000) {
                            this.force = Vector.mult(Vector.normalise(Vector.sub(m.pos, Vector.add(this.playerOffPosition, this.position))), this.mass * this.thrust)
                        }
                    } else {
                        const unit = Vector.normalise(this.velocity)
                        const force = Vector.mult(Vector.rotate(unit, 0.005 * this.playerOffPosition.x), 0.000003)
                        this.force.x += force.x
                        this.force.y += force.y
                    }
                }
            },
        });
        const SPEED = 2 + 1 * Math.random();
        const ANGLE = 2 * Math.PI * Math.random()
        Matter.Body.setVelocity(bullet[bIndex], {
            x: SPEED * Math.cos(ANGLE),
            y: SPEED * Math.sin(ANGLE)
        });
        Composite.add(engine.world, bullet[bIndex]); //add bullet to world

        if (tech.isMutualism) {
            if (tech.isEnergyHealth) {
                if (m.energy > 0.5) {
                    m.energy -= 0.02
                    bullet[bIndex].isMutualismActive = true
                }
            } else if (m.health > 0.5) {
                m.health -= 0.02
                m.displayHealth();
                bullet[bIndex].isMutualismActive = true
            }
        }
    },
    spore(where, velocity = null) { //used with the tech upgrade in mob.death()
        const bIndex = bullet.length;
        const size = 4
        bullet[bIndex] = Bodies.polygon(where.x, where.y, size, size, {
            // density: 0.0015,			//frictionAir: 0.01,
            inertia: Infinity,
            isFreeze: tech.isSporeFreeze,
            isChemotaxis: tech.isChemotaxis,
            restitution: 0.5,
            angle: Math.random() * 2 * Math.PI,
            friction: 0,
            frictionAir: 0.025,
            thrust: (tech.isSporeFollow ? 0.0011 : 0.0005) * (1 + 0.3 * (Math.random() - 0.5)),
            dmg: (tech.isMutualism ? 20 : 7), //bonus damage from tech.isMutualism
            lookFrequency: 100 + Math.floor(117 * Math.random()),
            classType: "bullet",
            isSpore: true,
            collisionFilter: {
                category: cat.bullet,
                mask: cat.map | cat.mob | cat.mobBullet | cat.mobShield //no collide with body
            },
            endCycle: simulation.cycle + Math.floor((540 + Math.floor(Math.random() * 420)) * tech.bulletsLastLonger),
            minDmgSpeed: 0,
            playerOffPosition: { //used when moving towards player to keep spores separate
                x: 100 * (Math.random() - 0.5),
                y: 100 * (Math.random() - 0.5)
            },
            beforeDmg(who) {
                if (!who.isInvulnerable) {
                    this.endCycle = 0; //bullet ends cycle after doing damage
                    if (this.isFreeze) mobs.statusSlow(who, 90)
                }
            },
            onEnd() {
                b.refundMutualism(this)
            },
            do() {
                if (this.isChemotaxis && b.seekAroundWalls(this)) return
                if (this.lockedOn && this.lockedOn.alive) {
                    this.force = Vector.mult(Vector.normalise(Vector.sub(this.lockedOn.position, this.position)), this.mass * this.thrust)
                } else {
                    if (!(simulation.cycle % this.lookFrequency)) { //find mob targets
                        this.closestTarget = null;
                        this.lockedOn = null;
                        let closeDist = Infinity;
                        for (let i = 0, len = mob.length; i < len; ++i) {
                            if (!mob[i].isBadTarget && !Matter.Query.rayAny(map, this.position, mob[i].position) && !mob[i].isInvulnerable) {
                                const targetVector = Vector.sub(this.position, mob[i].position)
                                const dist = Vector.magnitude(targetVector) * (Math.random() + 0.5);
                                if (dist < closeDist) {
                                    this.closestTarget = mob[i].position;
                                    closeDist = dist;
                                    this.lockedOn = mob[i]
                                    if (0.3 > Math.random()) break //doesn't always target the closest mob
                                }
                            }
                        }
                    }
                    if (tech.isSporeFollow && this.lockedOn === null) { //move towards player
                        //checking for null means that the spores don't go after the player until it has looked and not found a target
                        const dx = this.position.x - m.pos.x;
                        const dy = this.position.y - m.pos.y;
                        if (dx * dx + dy * dy > 10000) {
                            this.force = Vector.mult(Vector.normalise(Vector.sub(m.pos, Vector.add(this.playerOffPosition, this.position))), this.mass * this.thrust)
                        }
                    } else {
                        this.force.y += this.mass * 0.0001; //gravity
                    }

                }
            },
        });
        if (velocity) {
            Matter.Body.setVelocity(bullet[bIndex], velocity);
        } else {
            const SPEED = 4 + 8 * Math.random();
            const ANGLE = 2 * Math.PI * Math.random()
            Matter.Body.setVelocity(bullet[bIndex], {
                x: SPEED * Math.cos(ANGLE),
                y: SPEED * Math.sin(ANGLE)
            });
        }

        Composite.add(engine.world, bullet[bIndex]); //add bullet to world

        if (tech.isMutualism) {
            if (tech.isEnergyHealth) {
                if (m.energy > 0.5) {
                    m.energy -= 0.01
                    bullet[bIndex].isMutualismActive = true
                }
            } else if (m.health > 0.5) {
                m.health -= 0.01
                m.displayHealth();
                bullet[bIndex].isMutualismActive = true
            }
        }
    },
    sympatheticPhonon(who, halfArc = 0.24 * tech.wavePacketDamage, speed = 1.3) {
        if (tech.isPhononWave && tech.phononWaveCD <= m.cycle) {
            tech.phononWaveCD = m.cycle + 16//global CD for this effect
            let closestMob, dist
            let range = 600
            for (let i = 0, len = mob.length; i < len; i++) {
                if (who !== mob[i] && !mob[i].isBadTarget && !mob[i].isInvulnerable) {
                    dist = Vector.magnitude(Vector.sub(who.position, mob[i].position));
                    if (dist < range) {
                        closestMob = mob[i]
                        range = dist
                    }
                }
            }
            let index = null
            let a = 2 * Math.PI * Math.random()
            if (closestMob) {
                a = Math.atan2(closestMob.position.y - who.position.y, closestMob.position.x - who.position.x)
                //find closest vertex to target to avoid triggering on self
                let d = Infinity
                for (let k = 0, len = who.vertices.length; k < len; k++) {
                    const dist = Vector.magnitudeSquared(Vector.sub(who.vertices[k], closestMob.position))
                    if (dist < d) {
                        d = dist
                        index = k
                    }
                }
            }
            let w
            if (index !== null) {
                w = { x: who.vertices[index].x, y: who.vertices[index].y }
            } else {
                const l = Math.floor(who.vertices.length * Math.random())
                w = { x: who.vertices[l].x, y: who.vertices[l].y }
            }
            b.phononWaveSolo(w, a, 55 * Math.sqrt(tech.bulletsLastLonger), speed, halfArc) //the arc is centered on angle
        }
    },
    phononWaveSolo(where, angle, end = 68 * Math.sqrt(tech.bulletsLastLonger), speed = 1.7, halfArc = 0.24 * tech.wavePacketDamage, dmg = 1, isReflectLeft = (simulation.cycle % 600) > 300) {
        if (tech.waveReflections > 1) end *= 0.8
        let reflectCount = tech.waveReflections //waveReflections counts legs, so bound state reflects 1 time per stack
        simulation.ephemera.push({
            name: "wave",
            isProjectile: true,
            count: 0,
            position: where,
            radius: 25,
            edgeSpeed1: 1,
            edgeSpeed2: 1,
            unit1: { x: Math.cos(angle - halfArc), y: Math.sin(angle - halfArc) }, //used for collision
            unit2: { x: Math.cos(angle + halfArc), y: Math.sin(angle + halfArc) }, //used for collision
            flipVertical() { //b.flipVertical() mirrors the position, this mirrors the direction
                angle = -angle
                isReflectLeft = !isReflectLeft
                const unit1 = this.unit1
                this.unit1 = { x: this.unit2.x, y: -this.unit2.y }
                this.unit2 = { x: unit1.x, y: -unit1.y }
            },
            do() {
                const v1 = Vector.add(this.position, Vector.mult(this.unit1, this.radius))
                const vMid = Vector.add(this.position, {
                    x: Math.cos(angle) * this.radius,
                    y: Math.sin(angle) * this.radius
                })
                const v2 = Vector.add(this.position, Vector.mult(this.unit2, this.radius))
                //draw wave
                ctx.beginPath();
                ctx.arc(this.position.x, this.position.y, this.radius, angle - halfArc, angle + halfArc);
                ctx.strokeStyle = "rgb(0,20,20)" //"000";
                ctx.lineWidth = 2
                ctx.stroke();
                if (!m.isTimeDilated) {
                    //using small angle linear approximation of circle arc, this will not work if the arc gets large   // https://stackoverflow.com/questions/13652518/efficiently-find-points-inside-a-circle-sector
                    let hits = Matter.Query.ray(body, v1, v2, 50) //Matter.Query.ray(bodies, startPoint, endPoint, [rayWidth])
                    let slow = 1
                    for (let j = 0, len = Math.min(10, hits.length); j < len; j++) {
                        slow = tech.isPhaseVelocity ? 1.3 : 0.7
                        const who = hits[j].body
                        if (who.isStatic) continue
                        //make them shake around
                        who.force.x += 0.005 * (Math.random() - 0.5) * who.mass
                        who.force.y += (0.005 * (Math.random() - 0.5) - simulation.g * 0.13) * who.mass //remove force of gravity
                        if (tech.isPhononBlock && !who.isNotHoldable && who.speed < 5 && who.angularSpeed < 0.1) {
                            if (Math.random() < 0.5) b.targetedBlock(who, 50 - Math.min(25, who.mass * 3)) //    targetedBlock(who, speed = 50 - Math.min(20, who.mass * 2), range = 1600) {
                            // Matter.Body.setAngularVelocity(who, (0.25 + 0.12 * Math.random()) * (Math.random() < 0.5 ? -1 : 1));
                            who.torque += who.inertia * 0.001 * (Math.random() - 0.5)
                        }
                    }

                    let speedUpDmgScale = 1
                    const mapCoverage1 = phononWaveCoverage(v1, vMid, map)
                    const mapCoverage2 = phononWaveCoverage(vMid, v2, map)
                    const totalMapCoverage = mapCoverage1 + mapCoverage2
                    if (totalMapCoverage > 0) {
                        if (tech.isPhaseVelocity) {
                            const adjust = slow * tech.waveBeamSpeed * speed
                            //damage is scaled up to account for potentially missing targets during speed up
                            speedUpDmgScale = Math.sqrt(adjust)
                        } else {
                            this.count -= 0.25 * totalMapCoverage
                        }
                    }

                    hits = Matter.Query.ray(mob, v1, v2, 50) //Matter.Query.ray(bodies, startPoint, endPoint, [rayWidth])
                    let phononMobHits = null
                    for (let j = 0; j < hits.length; j++) {
                        const who = hits[j].body
                        if (!who.isShielded) {
                            if (!phononMobHits) phononMobHits = []
                            phononMobHits.push(who)

                            who.force.x += 0.004 * (Math.random() - 0.5) * who.mass
                            who.force.y += 0.004 * (Math.random() - 0.5) * who.mass
                            Matter.Body.setVelocity(who, { x: who.velocity.x * 0.98, y: who.velocity.y * 0.98 });
                            if (0.5 < Math.random()) {
                                who.locatePlayer();
                                const targetOverlap = phononWaveTargetOverlap(v1, v2, who)
                                const damage = 3 * phononWaveDamageScale(targetOverlap) * speedUpDmgScale * tech.wavePacketDamage * tech.waveBeamDamage * (tech.isBulletTeleport ? 1.4 : 1) * (tech.isPhaseVelocity ? 1.5 : 1) * dmg
                                who.damage(damage / Math.sqrt(who.radius));
                                b.sympatheticPhonon(who, halfArc, speed)
                            }
                        }
                    }
                    let mobCoverage1 = 0
                    let mobCoverage2 = 0
                    if (phononMobHits) {
                        mobCoverage1 = phononWaveCoverage(v1, vMid, phononMobHits)
                        mobCoverage2 = phononWaveCoverage(vMid, v2, phononMobHits)
                    }
                    const baseAdvance = speed * tech.waveBeamSpeed
                    let targetEdgeSpeed1
                    let targetEdgeSpeed2
                    if (tech.isPhaseVelocity) {
                        const phaseMapSpeed = 2
                        const mobCoveredSpeed = Math.min(slow, 0.3)
                        targetEdgeSpeed1 = slow + mapCoverage1 * (phaseMapSpeed - slow) + mobCoverage1 * (mobCoveredSpeed - slow)
                        targetEdgeSpeed2 = slow + mapCoverage2 * (phaseMapSpeed - slow) + mobCoverage2 * (mobCoveredSpeed - slow)
                        targetEdgeSpeed1 = Math.max(mobCoveredSpeed, Math.min(phaseMapSpeed, targetEdgeSpeed1))
                        targetEdgeSpeed2 = Math.max(mobCoveredSpeed, Math.min(phaseMapSpeed, targetEdgeSpeed2))
                    } else {
                        const coveredSpeed = Math.min(slow, 0.3)
                        const coverage1 = Math.min(1, mapCoverage1 + mobCoverage1)
                        const coverage2 = Math.min(1, mapCoverage2 + mobCoverage2)
                        targetEdgeSpeed1 = slow + coverage1 * (coveredSpeed - slow)
                        targetEdgeSpeed2 = slow + coverage2 * (coveredSpeed - slow)
                    }
                    const edgeSpeedEasing = 0.25
                    this.edgeSpeed1 += (targetEdgeSpeed1 - this.edgeSpeed1) * edgeSpeedEasing
                    this.edgeSpeed2 += (targetEdgeSpeed2 - this.edgeSpeed2) * edgeSpeedEasing
                    const edge1Advance = baseAdvance * this.edgeSpeed1
                    const edge2Advance = baseAdvance * this.edgeSpeed2
                    const straightAdvanceTolerance = 1e-4
                    if (Math.abs(edge1Advance - edge2Advance) < straightAdvanceTolerance) {
                        const averageEdgeSpeed = 0.5 * (this.edgeSpeed1 + this.edgeSpeed2)
                        this.edgeSpeed1 = averageEdgeSpeed
                        this.edgeSpeed2 = averageEdgeSpeed
                        this.radius += baseAdvance * averageEdgeSpeed
                    } else {
                        const next = advancePhononWaveFront(this.position, this.radius, angle, halfArc, edge1Advance, edge2Advance)
                        this.position = next.position
                        this.radius = next.radius
                        angle = next.angle
                        this.unit1 = next.unit1
                        this.unit2 = next.unit2
                    }
                    this.count++
                    if (this.count > end) {
                        reflectCount--
                        if (reflectCount > 0) { //toggle shrink or grow states
                            const w = Vector.add(this.position, Vector.mult(isReflectLeft ? this.unit1 : this.unit2, this.radius))
                            this.position = w
                            this.radius = 25
                            this.count = 0
                            this.edgeSpeed1 = 1
                            this.edgeSpeed2 = 1
                            angle += Math.PI
                            this.unit1 = { x: Math.cos(angle - halfArc), y: Math.sin(angle - halfArc) }
                            this.unit2 = { x: Math.cos(angle + halfArc), y: Math.sin(angle + halfArc) }
                        } else {
                            simulation.removeEphemera(this)//end
                        }
                    }
                }
            },
        })
    },
    isoWave360Solo(where, end = 60 * Math.sqrt(tech.bulletsLastLonger), speed = tech.waveBeamSpeed, isStun = false, dmg = 1, velocity = null, drag = 0.94) {//fire one 360 circular wave at a time,   the gun uses a more efficient method for firing several at a time
        let reflectCount = tech.waveReflections //waveReflections counts legs, so bound state reflects 1 time per stack
        if (tech.waveReflections > 1) end *= 0.8
        const stunCycles = isStun === true ? 180 : (isStun || 0)
        const vel = velocity ? { x: velocity.x, y: velocity.y } : null
        if (vel) where = { x: where.x, y: where.y } //don't mutate a caller's live position object
        if (tech.isBulletTeleport) {
            const angle = 6 * Math.sin(simulation.cycle * 0.00434) + 2 * Math.sin(simulation.cycle * 0.00711)
            const r = Math.min(8 * end, 500) * Math.sin(simulation.cycle * 0.0073) + 70 * Math.sin(simulation.cycle * 0.0277)
            const unit = Vector.rotate({ x: 1, y: 0 }, angle) //6.28 * Math.random()
            where = Vector.add(where, Vector.mult(unit, r))
        }
        const wave = {
            name: "wave",
            isProjectile: true,
            position: where,
            radius: 25,
            end: end,
            count: 0,
            do() {
                ctx.beginPath();
                ctx.arc(this.position.x, this.position.y, this.radius, 0, 2 * Math.PI);
                if (!m.isTimeDilated) {
                    const px = this.position.x
                    const py = this.position.y
                    const rad = this.radius
                    for (let j = 0, len = mob.length; j < len; j++) {
                        const who = mob[j]
                        if (!who.isShielded) {
                            const dx = px - who.position.x
                            const dy = py - who.position.y
                            const distSq = dx * dx + dy * dy
                            const r = who.radius + 30
                            const outer = rad + r
                            const inner = rad - r
                            if (distSq < outer * outer && (inner <= 0 || distSq > inner * inner)) {
                                //make them shake around
                                if (!who.isBadTarget) {
                                    who.force.x += 0.003 * (Math.random() - 0.5) * who.mass
                                    who.force.y += 0.003 * (Math.random() - 0.5) * who.mass
                                }
                                //friction
                                Matter.Body.setVelocity(who, { x: who.velocity.x * 0.98, y: who.velocity.y * 0.98 });
                                //draw vibes
                                if (!(m.cycle % 3) && !who.drawBody) {
                                    let vertices = who.vertices;
                                    const vibe = 50 + who.radius * 0.15
                                    ctx.moveTo(vertices[0].x + vibe * (Math.random() - 0.5), vertices[0].y + vibe * (Math.random() - 0.5));
                                    for (let k = 1; k < vertices.length; k++) {
                                        ctx.lineTo(vertices[k].x + vibe * (Math.random() - 0.5), vertices[k].y + vibe * (Math.random() - 0.5));
                                    }
                                    ctx.lineTo(vertices[0].x + vibe * (Math.random() - 0.5), vertices[0].y + vibe * (Math.random() - 0.5));
                                }
                                //damage
                                let damage = 4.6 * dmg * tech.wavePacketDamage * tech.waveBeamDamage * (tech.isBulletTeleport ? 1.43 : 1) //damage is lower for large radius mobs, since they feel the waves longer
                                if (stunCycles) mobs.statusStun(who, stunCycles) //seismic wave (180) or shock wave (30)
                                who.locatePlayer();
                                who.damage(damage / Math.sqrt(who.radius));

                                b.sympatheticPhonon(who)
                            }
                        }
                    }
                    const bodyOuter = rad + 20
                    const bodyInner = rad - 20
                    const bodyOuterSq = bodyOuter * bodyOuter
                    const bodyInnerSq = bodyInner > 0 ? bodyInner * bodyInner : 0
                    for (let j = 0, len = body.length; j < len; j++) {
                        const who = body[j]
                        if (!who.isInvulnerable && !who.isNotHoldable && !who.isStatic) {
                            const dx = px - who.position.x
                            const dy = py - who.position.y
                            const distSq = dx * dx + dy * dy
                            if (distSq < bodyOuterSq && (bodyInner <= 0 || distSq > bodyInnerSq)) {
                                //make them shake around
                                who.force.x += 0.01 * (Math.random() - 0.5) * who.mass
                                who.force.y += (0.01 * (Math.random() - 0.5) - simulation.g * 0.25) * who.mass //remove force of gravity
                                //draw vibes
                                if (!(m.cycle % 5)) {
                                    let vertices = who.vertices;
                                    const vibe = 25
                                    ctx.moveTo(vertices[0].x + vibe * (Math.random() - 0.5), vertices[0].y + vibe * (Math.random() - 0.5));
                                    for (let k = 1; k < vertices.length; k++) {
                                        ctx.lineTo(vertices[k].x + vibe * (Math.random() - 0.5), vertices[k].y + vibe * (Math.random() - 0.5));
                                    }
                                    ctx.lineTo(vertices[0].x + vibe * (Math.random() - 0.5), vertices[0].y + vibe * (Math.random() - 0.5));
                                }
                                if (tech.isPhononBlock && !who.isNotHoldable && who.speed < 5 && who.angularSpeed < 0.1) {
                                    if (Math.random() < 0.5) b.targetedBlock(who, 50 - Math.min(25, who.mass * 3)) //    targetedBlock(who, speed = 50 - Math.min(20, who.mass * 2), range = 1600) {
                                    // Matter.Body.setAngularVelocity(who, (0.25 + 0.1 * Math.random()) * (Math.random() < 0.5 ? -1 : 1));
                                    who.torque += who.inertia * 0.001 * (Math.random() - 0.5)
                                }
                            }
                        }
                    }



                    if (vel) {
                        this.position.x += vel.x
                        this.position.y += vel.y
                        vel.x *= drag
                        vel.y *= drag
                    }
                    this.radius += speed
                    this.count++
                    if (this.count > this.end) {
                        reflectCount--
                        if (reflectCount > 0) { //toggle shrink or grow states
                            speed *= -1
                            if (vel) {
                                vel.x *= -1
                                vel.y *= -1
                            }
                            this.count = 2
                        } else {
                            simulation.removeEphemera(this)
                        }
                    }
                }
                ctx.strokeStyle = "rgb(0,20,20)" //"000";
                ctx.lineWidth = 2
                ctx.stroke()
            },
        }
        if (vel) {
            wave.flipVertical = function () {
                vel.y *= -1
            }
        }
        simulation.ephemera.push(wave)
    },
    grenadeWave(where, radiusScale = 1, dmgScale = 1) { //one isotropic wave scaled by grenade explosive tech
        const radius = tech.explosiveRadius * (tech.isSmallExplosion ? 0.7 : 1) * Math.sqrt(tech.bulletsLastLonger)
        const dmg = dmgScale * b.explosionWaveDamageScale()
        b.isoWave360Solo(
            { x: where.x, y: where.y },
            23.8 * radiusScale * radius,
            tech.waveBeamSpeed,
            tech.isStun ? 30 : 0,
            dmg
        )
    },
    wavePacket(where, velocity, fuse, waveEnd, waveDmg, frictionAir = 0.055, gravity = 0.0003, armDelay = 0, stunCycles = 0, phononAngle = null) {
        const me = bullet.length;
        bullet[me] = Bodies.circle(where.x, where.y, 5, b.fireAttributes(phononAngle ?? 0, false));
        Matter.Body.setDensity(bullet[me], 0.0002);
        Matter.Body.setVelocity(bullet[me], velocity);
        bullet[me].restitution = 0.8;
        bullet[me].friction = 0.05;
        bullet[me].frictionAir = frictionAir;
        bullet[me].minDmgSpeed = 0;
        bullet[me].endCycle = simulation.cycle + fuse;
        const armCycle = simulation.cycle + armDelay;
        bullet[me].beforeDmg = function () {
            if (simulation.cycle >= armCycle) this.endCycle = 0; //pop immediately on mob contact once armed
        };
        bullet[me].onEnd = function () {
            if (phononAngle !== null) {
                const a = this.angle; //tracks b.flipVertical() automatically since inertia is Infinity
                const origin = { x: this.position.x - 50 * Math.cos(a), y: this.position.y - 50 * Math.sin(a) };
                b.phononWaveSolo(origin, a, waveEnd, 1.7, 0.32 * tech.wavePacketDamage, waveDmg);
            } else {
                b.isoWave360Solo(
                    { x: this.position.x, y: this.position.y },
                    waveEnd,
                    tech.waveBeamSpeed,
                    stunCycles,
                    waveDmg,
                    { x: this.velocity.x * 0.4, y: this.velocity.y * 0.4 }
                );
            }
        };
        bullet[me].do = function () {
            if (gravity) this.force.y += this.mass * gravity;
            const remaining = this.endCycle - simulation.cycle;
            if (remaining > 0 && remaining <= 6) {
                ctx.beginPath();
                ctx.arc(this.position.x, this.position.y, 5 + remaining * 2, 0, 2 * Math.PI);
                ctx.strokeStyle = "rgba(0, 20, 20, 0.35)";
                ctx.lineWidth = 1.5;
                ctx.stroke();
            }
        };
        Composite.add(engine.world, bullet[me]);
    },
    wavePacketBurst(where, explodeRad = 300, isChain = false) {
        const size = explodeRad / 300;
        const radiusScale = tech.explosiveRadius * (tech.isSmallExplosion ? 0.7 : 1);
        const scatterScale = 0.85 * (tech.isSmallExplosion ? 0.75 : 1) * Math.min(1.25, Math.sqrt(size));
        const stunCycles = tech.isStun ? 30 : 0;
        const baseCount = isChain ? 6 : 11;
        const count = Math.max(4, Math.round(baseCount * Math.sqrt(Math.min(1, size))));
        const waveEnd = 23.8 * size * radiusScale * Math.sqrt(tech.bulletsLastLonger);
        const waveDmg = 0.207 * Math.sqrt(size) * b.explosionWaveDamageScale(); //sqrt because bigger bursts also land more of their waves
        const baseAngle = 2 * Math.PI * Math.random();
        for (let i = 0; i < count; i++) {
            const angle = baseAngle + (2 * Math.PI * i) / count + 0.25 * (Math.random() - 0.5);
            const speed = (14 + 10 * Math.random()) * scatterScale;
            const fuse = Math.floor(4 + 18 * Math.random()); //4-22 cycle wide staggered burst
            b.wavePacket(
                { x: where.x + 8 * Math.cos(angle), y: where.y + 8 * Math.sin(angle) },
                { x: speed * Math.cos(angle), y: speed * Math.sin(angle) - 3 },
                fuse,
                waveEnd,
                waveDmg,
                0.05,
                0.001,
                4, //arm delay so packets scatter before popping on mob contact
                stunCycles
            );
        }
    },
    chainWaveBlocks(where, explodeRad) { //chain reaction: blocks caught in a wave-packet grenade burst scatter their own packets
        const chainRadius = explodeRad * tech.explosiveRadius * (tech.isSmallExplosion ? 0.7 : 1);
        const chainRadiusSq = chainRadius * chainRadius;
        for (let i = body.length - 1; i > -1; i--) {
            const who = body[i];
            if (!who.isNotHoldable && !who.isStatic && !who.isInvulnerable && !who.isImmutable && !b.isMineBlock(who)) {
                const dx = where.x - who.position.x;
                const dy = where.y - who.position.y;
                if (dx * dx + dy * dy < chainRadiusSq) {
                    if (who === m.holdingTarget) m.drop();
                    const blockRad = 20 + 300 * Math.pow(who.mass, 0.25);
                    const pos = { x: who.position.x, y: who.position.y };
                    const onLevel = level.onLevel;
                    Matter.Composite.remove(engine.world, who);
                    body.splice(i, 1);
                    let delay = 15 + Math.floor(18 * Math.random());
                    simulation.ephemera.push({
                        name: "wave",
                        isProjectile: true,
                        position: pos,
                        do() {
                            if (m.isTimeDilated) return;
                            if (onLevel !== level.onLevel) {
                                simulation.removeEphemera(this);
                            } else if (--delay < 0) {
                                simulation.removeEphemera(this);
                                b.wavePacketBurst(this.position, blockRad, true);
                                b.chainWaveBlocks(this.position, blockRad);
                            }
                        }
                    });
                }
            }
        }
    },
    iceIX(speed = 0, dir = m.angle + Math.PI * 2 * Math.random(), where = {
        x: m.pos.x + 30 * Math.cos(m.angle),
        y: m.pos.y + 30 * Math.sin(m.angle)
    }) {
        const me = bullet.length;
        const THRUST = 0.0018
        const RADIUS = 18
        const iceDuration = tech.isIceVII ? 1.5 : 1
        const SCALE = 1 - 0.11 / (tech.bulletsLastLonger * iceDuration)
        const dmg = 1.5
        bullet[me] = Bodies.polygon(where.x, where.y, 3, RADIUS, {
            angle: dir - Math.PI,
            // inertia: Infinity,
            spin: 0.00004 * (0.1 + Math.random()) * (Math.round(Math.random()) ? 1 : -1),
            friction: 0,
            frictionAir: 0.02,
            restitution: 0.9,
            dmg: dmg, //damage done in addition to the damage from momentum
            lookFrequency: 14 + Math.floor(8 * Math.random()),
            endCycle: simulation.cycle + (65 * tech.bulletsLastLonger + Math.floor(25 * Math.random())) * iceDuration,
            classType: "bullet",
            collisionFilter: {
                category: cat.bullet,
                mask: cat.map | cat.body | cat.mob | cat.mobBullet | cat.mobShield //self collide
            },
            minDmgSpeed: 0,
            lockedOn: null,
            beforeDmg(who) {
                if (!who.isInvulnerable) {
                    if (tech.isIrradiated) {
                        this.dmg = 0
                        mobs.statusDoT(who, dmg * 0.62, tech.isLongRadiation ? 715392000 : 180) // one tick every 30 cycles
                    }

                    if (tech.iceEnergy && !who.shield && !who.isShielded && who.isDropPowerUp && who.alive && m.immuneCycle < m.cycle) {
                        setTimeout(() => {
                            if (!who.alive) {
                                m.addEnergy(tech.iceEnergy * 0.8 * level.isReducedRegen * (tech.isMobDeathRepeat ? 2 : 1)) //double beta decay doubles thermoelectric effect
                                simulation.energyGenGraphic()
                                simulation.energyGenGraphic()
                            }
                        }, 10);
                    }
                    mobs.statusSlow(who, tech.iceIXFreezeTime)
                    this.endCycle = simulation.cycle
                }
            },
            onEnd() { },
            do() {
                // this.force.y += this.mass * 0.0002;
                //find mob targets
                if (!(simulation.cycle % this.lookFrequency)) {
                    Matter.Body.scale(this, SCALE, SCALE);
                    this.lockedOn = null;
                    let closeDist = Infinity;
                    for (let i = 0, len = mob.length; i < len; ++i) {
                        if (
                            !mob[i].isBadTarget &&
                            !Matter.Query.rayAny(map, this.position, mob[i].position) &&
                            !Matter.Query.rayAny(body, this.position, mob[i].position) &&
                            !mob[i].isInvulnerable
                        ) {
                            const TARGET_VECTOR = Vector.sub(this.position, mob[i].position)
                            const DIST = Vector.magnitude(TARGET_VECTOR);
                            if (DIST < closeDist) {
                                closeDist = DIST;
                                this.lockedOn = mob[i]
                            }
                        }
                    }
                }
                if (this.lockedOn) { //accelerate towards mobs
                    this.force = Vector.mult(Vector.normalise(Vector.sub(this.lockedOn.position, this.position)), this.mass * THRUST)
                } else {
                    this.force = Vector.mult(Vector.normalise(this.velocity), this.mass * THRUST)
                }
                this.torque += this.inertia * this.spin
            }
        })

        Composite.add(engine.world, bullet[me]); //add bullet to world
        // Matter.Body.setAngularVelocity(bullet[me], 2 * (0.5 - Math.random()))  //doesn't work due to high friction
        Matter.Body.setVelocity(bullet[me], {
            x: speed * Math.cos(dir),
            y: speed * Math.sin(dir)
        });
        Matter.Body.setAngularVelocity(bullet[me], 3000 * bullet[me].spin);
    },
    flea(where, velocity, radius = 6 + 3 * Math.random() + 10 * tech.wormSize * Math.random()) {
        const me = bullet.length;
        bullet[me] = Bodies.polygon(where.x, where.y, 5, radius, {
            isFlea: true,
            isChemotaxis: tech.isChemotaxis,
            angle: 0.5 * Math.random(),
            friction: 1,
            frictionStatic: 1,
            frictionAir: 0, //0.01,
            restitution: 0,
            density: 0.0005, //  0.001 is normal density
            lookFrequency: 19 + Math.floor(7 * Math.random()),
            endCycle: simulation.cycle + Math.floor((900 * tech.bulletsLastLonger + 420 * Math.random()) + Math.max(0, 150 - bullet.length)), // 13 - 19s
            classType: "bullet",
            collisionFilter: {
                category: cat.bullet,
                mask: cat.map | (tech.isChemotaxis ? 0 : cat.body) | cat.mob | cat.mobBullet | cat.mobShield //the way around walls ignores blocks
            },
            minDmgSpeed: 0,
            lockedOn: null,
            delay: 50,
            cd: simulation.cycle + 10,
            dmg: 0,
            setDamage() { //dmg is set to zero after doing damage once, and set back to normal after jumping
                this.dmg = radius * (tech.isMutualism ? 3.3 : 1.1) //damage done in addition to the damage from momentum  //spores do 7 dmg, worms do 18
            },
            beforeDmg(who) {
                Matter.Body.setVelocity(this, Vector.mult(Vector.normalise(Vector.sub(this.position, who.position)), 10 + 10 * Math.random())); //push away from target
                this.cd = simulation.cycle + this.delay;
                if (!who.isInvulnerable && this.dmg !== 0) {
                    this.endCycle -= this.isChemotaxis ? 220 : 110 //fleas that can find a path to mobs get a lot more hits
                    if (tech.isSporeFreeze) mobs.statusSlow(who, 90)
                    if (tech.isSpawnBulletsOnDeath && who.alive && who.isDropPowerUp) {
                        setTimeout(() => {
                            if (!who.alive) {
                                for (let i = 0, len = tech.isMobDeathRepeat ? 4 : 2; i < len; i++) { //spawn 2 more, double beta decay doubles it
                                    const speed = 10 + 5 * Math.random()
                                    const angle = 2 * Math.PI * Math.random()
                                    b.flea(this.position, {
                                        x: speed * Math.cos(angle),
                                        y: speed * Math.sin(angle)
                                    })
                                }
                            }
                            this.endCycle = 0;
                        }, 1);
                    }
                    setTimeout(() => {
                        this.dmg = 0
                    })
                }
            },
            onEnd() {
                b.refundMutualism(this)
            },
            gravity: 0.002 + 0.002 * tech.isSporeFollow,
            path: null,
            findPath() { //the way around walls to where one of the closest mobs was, or to the mob if it can see it, aim is the farthest corner it can see
                this.mobGroup ??= Math.floor(pathFinding.mobGroups * Math.random()) //so they don't all go to the same mob
                this.path = pathFinding.toMob(this.position, this.mobGroup)
                if (!this.path) return
                const { who, route, where } = this.path
                const stops = [...route, pathFinding.canReach(this.position, who.position, 1) ? who.position : where]
                let i = 0
                while (i < stops.length - 1 && !Matter.Query.rayAny(pathFinding.grid.walls, this.position, stops[i + 1])) i++
                const { x, y } = stops[i]
                const extra = i < stops.length - 1 ? Math.max(0, radius - 4) : 0 //big fleas need to go farther past an edge, or they land on it
                this.path.aim = { x: x + extra * pathFinding.openSide(stops[i]), y }
            },
            do() {
                this.force.y += this.gravity * this.mass
                if (this.path && !((simulation.cycle + this.id) % 12) && (pathFinding.isTurn(this, this.id) || Math.abs(this.path.aim.x - this.position.x) < 100)) this.findPath() //sooner when it's close to a corner, so it doesn't land on it
                if (this.path) { //drift toward the next corner, so it can get over a wall it jumped up beside
                    const speed = Math.max(-15, Math.min(15, 0.05 * (this.path.aim.x - this.position.x)))
                    const cap = 0.75 * this.gravity
                    this.force.x += Math.max(-cap, Math.min(cap, 0.0036 * (speed - this.velocity.x))) * this.mass
                }
                if (this.cd < simulation.cycle && (Matter.Query.collides(this, map).length || Matter.Query.collides(this, body).some(hit => Matter.Detector.canCollide(hit.bodyA.collisionFilter, hit.bodyB.collisionFilter)))) { //if on the ground and not on jump cooldown //
                    this.cd = simulation.cycle + this.delay;
                    this.lockedOn = null; //find a target
                    let closeDist = Infinity;
                    for (let i = 0, len = mob.length; i < len; ++i) {
                        if (
                            !mob[i].isBadTarget &&
                            !mob[i].isInvulnerable &&
                            mob[i].alive &&
                            this.position.y - mob[i].position.y < 1500 && //this is about how high fleas can jump with  capMaxY = 0.12 + 0.04 * Math.random()
                            this.position.y - mob[i].position.y > -300 && //not too far below the flea (note that fleas should be on the ground most of the time when doing this check)
                            !Matter.Query.rayAny(map, this.position, mob[i].position) &&
                            !Matter.Query.rayAny(this.isChemotaxis ? pathFinding.grid.walls : body, this.position, mob[i].position)
                        ) {
                            const TARGET_VECTOR = Vector.sub(this.position, mob[i].position)
                            const DIST = Vector.magnitude(TARGET_VECTOR);
                            if (DIST < closeDist) {
                                closeDist = DIST;
                                this.lockedOn = mob[i]
                            }
                        }
                    }
                    this.path = null
                    if (this.isChemotaxis && !this.lockedOn) {
                        this.findPath()
                        if (this.path) {
                            const { aim, route } = this.path
                            this.lockedOn = { position: { x: aim.x, y: aim.y - (route.length ? 50 : 0) }, velocity: { x: 0, y: 0 } } //a bit above corners, so there's time to drift onto a ledge
                        }
                    }
                    if (tech.isSporeFollow && !this.lockedOn && !Matter.Query.rayAny(map, this.position, m.pos)) {
                        this.lockedOn = { //make target player if there are no mobs to target
                            position: m.pos,
                            velocity: { x: 0, y: 0 }
                        }
                    }
                    this.gravity = 0.002 + 0.002 * (tech.isSporeFollow && !this.path) //lighter on the way to a corner, so flagella don't stop it from getting up there
                    if (this.lockedOn) { //hop towards mob target
                        const where = Vector.add(this.lockedOn.position, Vector.mult(this.lockedOn.velocity, 5)) //estimate where the mob will be in 5 cycles
                        const Dy = Math.max(0, this.position.y - where.y) //can't be negative because you can't hop down
                        const Dx = this.position.x - where.x
                        const Vx = -0.06 * Dx / Math.sqrt(2 * Dy / this.gravity) //calibrated to hit target, don't mess with this
                        const Vy = 0.085 * Math.sqrt(this.gravity * Dy) //calibrated to hit target, don't mess with this
                        const capX = 0.07 + 0.02 * tech.isSporeFollow
                        const capMaxY = this.path ? 0.2 : 0.12 + 0.04 * Math.random() + 0.05 * tech.isSporeFollow //corners can be very high up
                        const capMinY = closeDist > 500 ? 0.05 + 0.02 * Math.random() : 0.02 + 0.01 * Math.random() //don't jump super low, unless you are very close to mob target
                        this.force.x = Math.max(-capX, Math.min(capX, Vx)) * this.mass;
                        const up = Math.max(capMinY, Math.min(capMaxY, Vy))
                        this.force.y = -up * this.mass
                        if (this.path) { //come down on the target instead of jumping past it when it's level or below
                            let cycles = (up + Math.sqrt(Math.max(0, up * up - 0.0072 * this.gravity * Dy))) / this.gravity
                            if (Dy > 60) cycles *= 0.5 //get out from under a ledge on the way up, it slows down once it's near
                            this.force.x = Math.max(-capX, Math.min(capX, -0.0036 * Dx / cycles)) * this.mass
                        }
                    } else { //random hops
                        if (Math.random() < 0.5) { //chance to continue in the same horizontal direction
                            this.force.x = (0.01 + 0.03 * Math.random()) * this.mass * (this.velocity.x > 0 ? 1 : -1); //random move
                        } else {
                            this.force.x = (0.01 + 0.03 * Math.random()) * this.mass * (Math.random() < 0.5 ? 1 : -1); //random move
                        }
                        this.force.y = -(0.03 + 0.08 * Math.random()) * this.mass
                    }
                    Matter.Body.setVelocity(this, { x: 0, y: 0 });
                    this.setDamage() //after jumping damage is no longer zero
                }
            }
        })
        Composite.add(engine.world, bullet[me]); //add bullet to world
        Matter.Body.setVelocity(bullet[me], velocity);

        if (tech.isMutualism) {
            if (tech.isEnergyHealth) {
                if (m.energy > 0.5) {
                    m.energy -= 0.02
                    bullet[me].isMutualismActive = true
                }
            } else if (m.health > 0.5) {
                m.health -= 0.02
                m.displayHealth();
                bullet[me].isMutualismActive = true
            }
        }
    },
    droneLockOnMob(drone) { //lock on to the closest mob the drone can see, or null
        drone.lockedOn = null;
        let closeDist = Infinity;
        for (let i = 0, len = mob.length; i < len; ++i) {
            if (mob[i].isBadTarget || mob[i].isInvulnerable) continue;
            const DIST = Vector.magnitude(Vector.sub(drone.position, mob[i].position))
            if (
                DIST < closeDist &&
                !Matter.Query.rayAny(map, drone.position, mob[i].position) &&
                !Matter.Query.rayAny(body, drone.position, mob[i].position)
            ) {
                closeDist = DIST;
                drone.lockedOn = mob[i]
            }
        }
    },
    droneFlank(drone, face) { //bounce a drone outward and sideways along an invulnerable armor face, then swoop around it briefly
        const tan = { x: -face.y, y: face.x }
        let side = Math.random() < 0.5 ? 1 : -1
        let toTarget = null
        if (drone.lockedOn) {
            toTarget = Vector.sub(drone.lockedOn.position, drone.position)
            const along = Vector.dot(tan, toTarget)
            if (Math.abs(along) > 10) side = along > 0 ? 1 : -1
        }
        const tangent = { x: tan.x * side, y: tan.y * side }
        Matter.Body.setVelocity(drone, { x: face.x * 6 + tangent.x * 10, y: face.y * 6 + tangent.y * 10 })
        drone.flankSign = toTarget ? ((toTarget.x * tangent.y - toTarget.y * tangent.x) >= 0 ? 1 : -1) : side
        drone.flankUntil = simulation.cycle + 30
    },
    droneSkipsPowerUp(who) { //drones leave power ups you don't need
        return !powerUps.canCollect(who) || (m.health > 0.94 * m.maxHealth && !tech.isOverHeal && !tech.isDroneGrab && who.name === "heal") ||
            (tech.isSuperDeterminism && who.name === "field") ||
            ((tech.isEnergyNoAmmo || b.inventory.length === 0 || (tech.ammoCap !== 0 && b.guns[b.activeGun].ammo > 20)) && who.name === "ammo")
    },
    droneSeekPowerUps(drone, isBlockedByBlocks = false) { //grab a close power up, and lock on to power ups if there is no mob target
        if (drone.isImproved || simulation.isChoosing) return
        let closeDist = Infinity;
        const isMobTarget = !!drone.lockedOn
        for (let i = 0, len = powerUp.length; i < len; ++i) {
            if (b.droneSkipsPowerUp(powerUp[i])) continue
            if (Vector.magnitudeSquared(Vector.sub(drone.position, powerUp[i].position)) < 20000 && powerUp[i].cycle > 30 && !simulation.paused) {
                drone.eatPowerUp(i)
                return
            }
            if (!isMobTarget && !Matter.Query.rayAny(map, drone.position, powerUp[i].position) && !(isBlockedByBlocks && Matter.Query.rayAny(body, drone.position, powerUp[i].position))) {
                const DIST = Vector.magnitude(Vector.sub(drone.position, powerUp[i].position));
                if (DIST < closeDist) {
                    closeDist = DIST;
                    drone.lockedOn = powerUp[i]
                }
            }
        }
    },
    dronePickUp(drone, i) { //a drone collects powerUp[i]
        simulation.ephemera.push({
            count: 5, //cycles before it self removes
            pos: drone.position,
            PposX: powerUp[i].position.x,
            PposY: powerUp[i].position.y,
            size: powerUp[i].size,
            color: powerUp[i].color,
            do() {
                this.count--
                if (this.count < 0) simulation.removeEphemera(this)
                ctx.strokeStyle = "#000"
                ctx.lineWidth = 3
                ctx.beginPath();
                ctx.moveTo(this.pos.x, this.pos.y);
                ctx.lineTo(this.PposX, this.PposY);
                ctx.stroke();
                ctx.beginPath();
                ctx.arc(this.PposX, this.PposY, this.size * (this.count + 2) / 7, 0, 2 * Math.PI);
                ctx.fillStyle = this.color
                ctx.fill();
            },
        })
        powerUps.onPickUp(powerUp[i]);
        powerUp[i].effect();
        Matter.Composite.remove(engine.world, powerUp[i]);
        powerUp.splice(i, 1);
    },
    droneReprint(drone, energyCost, heat, dronesPerMass) { //von Neumann probe: an expired drone uses energy and a nearby block to print new drones
        const canSee = body.filter(a => {
            if (a.isNotHoldable || a.isImmutable || a.isInvulnerable || a.isStatic) return false
            const dx = drone.position.x - a.position.x
            const dy = drone.position.y - a.position.y
            const range = 70 + 30 * a.mass
            if (dx * dx + dy * dy >= range * range) return false
            return !Matter.Query.rayAny(map, drone.position, a.position)
        })
        if (!canSee.length || m.energy < energyCost + 0.001) return
        const found = canSee.reduce((a, c) => Vector.magnitudeSquared(Vector.sub(drone.position, a.position)) < Vector.magnitudeSquared(Vector.sub(drone.position, c.position)) ? a : c)
        m.energy -= energyCost
        m.fieldUpgrades[4].endoThermic(heat)
        //remove the block and print new drones
        if (found === m.holdingTarget) m.drop()
        Composite.remove(engine.world, found)
        body.splice(body.indexOf(found), 1)
        b.delayDrones(found.position, dronesPerMass * Math.sqrt(found.mass))
        //draw a line from the drone to the block
        ctx.beginPath();
        ctx.moveTo(drone.position.x, drone.position.y);
        ctx.lineTo(found.position.x, found.position.y);
        ctx.strokeStyle = "#000";
        ctx.lineWidth = 2;
        ctx.stroke();
        //animate the block fading away
        simulation.ephemera.push({
            count: 60, //cycles before it self removes
            do() {
                this.count--
                if (this.count < 0) simulation.removeEphemera(this)
                ctx.beginPath();
                const vertices = found.vertices;
                ctx.moveTo(vertices[0].x, vertices[0].y);
                for (let j = 1; j < vertices.length; j++) ctx.lineTo(vertices[j].x, vertices[j].y);
                ctx.lineTo(vertices[0].x, vertices[0].y);
                ctx.lineWidth = 2;
                ctx.strokeStyle = `rgba(0,0,0,${this.count / 60})`
                ctx.stroke();
            },
        })
    },
    delayDrones(where, droneCount = 1, deliveryCount = 0) {
        const onLevel = level.onLevel
        simulation.ephemera.push({ //1 drone per game cycle
            do() {
                if (droneCount <= 0 || onLevel !== level.onLevel) {
                    simulation.removeEphemera(this)
                } else if (!simulation.isChoosing && m.alive) {
                    droneCount--
                    if (tech.isDroneRadioactive) {
                        b.droneRadioactive({ x: where.x + 50 * (Math.random() - 0.5), y: where.y + 50 * (Math.random() - 0.5) }, 0)
                    } else {
                        b.drone({ x: where.x + 50 * (Math.random() - 0.5), y: where.y + 50 * (Math.random() - 0.5) }, 0)
                        if (tech.isDroneGrab && deliveryCount > 0) { //
                            const who = bullet[bullet.length - 1]
                            who.isImproved = true;
                            const SCALE = 2.25
                            who.scale = SCALE
                            Matter.Body.scale(who, SCALE, SCALE);
                            who.endCycle += 3000 * tech.droneCycleReduction * tech.bulletsLastLonger
                            deliveryCount--
                        }
                    }
                }
            }
        })
    },
    drone(where = { x: m.pos.x + 30 * Math.cos(m.angle) + 20 * (Math.random() - 0.5), y: m.pos.y + 30 * Math.sin(m.angle) + 20 * (Math.random() - 0.5) }, speed = 1) {
        const me = bullet.length;
        const THRUST = 0.0015
        const dir = m.angle + 0.2 * (Math.random() - 0.5);
        const RADIUS = (4.5 + 3 * Math.random())
        bullet[me] = Bodies.polygon(where.x, where.y, 8, RADIUS, {
            angle: dir,
            inertia: Infinity,
            friction: 0.05,
            frictionAir: 0,
            restitution: 1,
            density: 0.0005, //  0.001 is normal density
            dmg: 0.34 + 0.12 * tech.isDroneTeleport + 0.15 * tech.isDroneFastLook, //damage done in addition to the damage from momentum
            lookFrequency: Math.floor((55 + 10 * Math.random()) / (tech.isDroneFastLook ? 1.5 : 1)), //axial flux motor rushes more often
            endCycle: simulation.cycle + Math.floor((900 + 400 * Math.random()) * tech.bulletsLastLonger * tech.droneCycleReduction) + 5 * RADIUS + Math.max(0, 200 - bullet.length),
            classType: "bullet",
            isDrone: true,
            collisionFilter: {
                category: cat.bullet,
                mask: cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet | cat.mobShield //self collide
            },
            minDmgSpeed: 0,
            lockedOn: null,
            deathCycles: 110 + RADIUS * 5,
            isImproved: false,
            scale: 1,
            beforeDmg(who) {
                if (who.isInvulnerable) {
                    const face = Vector.normalise(Vector.sub(this.position, who.position))
                    b.droneFlank(this, face)
                } else {
                    //move away from target after hitting
                    const unit = Vector.mult(Vector.normalise(Vector.sub(this.position, who.position)), -20)
                    Matter.Body.setVelocity(this, { x: unit.x, y: unit.y });
                    this.lockedOn = null
                    if (this.endCycle > simulation.cycle + this.deathCycles) {
                        this.endCycle -= 50 + this.scale * 30
                        if (simulation.cycle + this.deathCycles > this.endCycle) this.endCycle = simulation.cycle + this.deathCycles
                    }
                }
            },
            onEnd() {
                if (tech.isDroneRespawn) b.droneReprint(this, 0.04, 0.4, 1)
            },
            doRespawning() { //fall shrink and die
                const scale = 0.995;
                Matter.Body.scale(this, scale, scale);
                if (this.bodyTarget) {
                    this.force = Vector.mult(Vector.normalise(Vector.sub(this.position, this.bodyTarget.position)), -this.mass * THRUST)
                } else {
                    this.force.y += this.mass * 0.0012;
                }
            },
            doDying() { //fall shrink and die
                this.force.y += this.mass * 0.0012;
                const scale = 0.995;
                Matter.Body.scale(this, scale, scale);
            },
            hasExploded: false,
            eatPowerUp(i) {
                b.dronePickUp(this, i)
                if (tech.isDroneGrab) { //delivery drone
                    this.isImproved = true;
                    if (this.scale > 1) Matter.Body.scale(this, 1 / this.scale, 1 / this.scale);
                    const SCALE = 2.25
                    this.scale = SCALE
                    Matter.Body.scale(this, SCALE, SCALE);
                    this.endCycle += 3000 * tech.droneCycleReduction * tech.bulletsLastLonger
                }
            },
            do() {
                if (simulation.cycle + this.deathCycles > this.endCycle) {
                    if (tech.isIncendiary && !this.hasExploded) {
                        this.hasExploded = true
                        // const max = Math.max(Math.min(this.endCycle - simulation.cycle - this.deathCycles, 1500), 0)
                        // this.endCycle -= max
                        b.explosion(this.position, 200 + this.isImproved * 110 + 60 * Math.random()); //makes bullet do explosive damage at end
                    }
                    this.restitution = 0.2;
                    if (tech.isDroneRespawn) {
                        this.do = this.doRespawning
                        //make a list of all elements of array body that a ray can be drawn to from the drone
                        const canSee = body.filter(a => !Matter.Query.rayAny(map, this.position, a.position) && !a.isNotHoldable && !a.isImmutable)
                        if (canSee.length) {
                            //find the closest body to the drone from the canSee array
                            const found = canSee.reduce((a, b) => {
                                const distA = Vector.magnitude(Vector.sub(this.position, a.position))
                                const distB = Vector.magnitude(Vector.sub(this.position, b.position))
                                return distA < distB ? a : b
                            })
                            if (found && !found.isInvulnerable) this.bodyTarget = found
                        }
                    } else {
                        this.do = this.doDying
                    }
                }

                this.force.y += this.mass * 0.0002;
                if (!(simulation.cycle % this.lookFrequency)) {
                    if (tech.isExponential) { //base drones last about 22 seconds
                        const perSecond = this.lookFrequency / 60 //keep growth per second when axial flux motor looks more often
                        const SCALE = Math.pow(Matter.Query.collides(this, map).length > 1 ? 0.9 : 1.03, perSecond)
                        Matter.Body.scale(this, SCALE, SCALE);
                        this.scale *= SCALE
                    }
                    b.droneLockOnMob(this)
                    //blink towards mobs
                    if (tech.isDroneTeleport && this.lockedOn) {
                        const sub = Vector.sub(this.lockedOn.position, this.position);
                        const distMag = Vector.magnitude(sub);
                        const unit = Vector.normalise(sub)
                        Matter.Body.setVelocity(this, Vector.mult(unit, Math.max(20, this.speed * 1.5)));
                        ctx.beginPath();
                        ctx.moveTo(this.position.x, this.position.y);
                        Matter.Body.translate(this, Vector.mult(unit, Math.min(350, distMag - this.lockedOn.radius + 10)));
                        ctx.lineTo(this.position.x, this.position.y);
                        ctx.lineWidth = RADIUS * 2;
                        ctx.strokeStyle = "rgba(0,0,0,0.5)";
                        ctx.stroke();
                    }
                    b.droneSeekPowerUps(this)
                }
                if (this.lockedOn) { //accelerate towards mobs, or swoop sideways around invulnerable armor after a bounce
                    let dir = Vector.normalise(Vector.sub(this.lockedOn.position, this.position))
                    if (simulation.cycle < this.flankUntil) dir = Vector.rotate(dir, this.flankSign * 1.3)
                    this.force = Vector.mult(dir, this.mass * THRUST)
                } else { //accelerate towards mouse
                    this.force = Vector.mult(Vector.normalise(Vector.sub(this.position, simulation.mouseInGame)), -this.mass * THRUST)
                }
                // speed cap instead of friction to give more agility
                if (this.speed > 6) {
                    Matter.Body.setVelocity(this, { x: this.velocity.x * 0.97, y: this.velocity.y * 0.97 });
                }
            }
        })
        Composite.add(engine.world, bullet[me]); //add bullet to world
        Matter.Body.setVelocity(bullet[me], { x: speed * Math.cos(dir), y: speed * Math.sin(dir) });
    },
    droneRadioactive(where = {
        x: m.pos.x + 30 * Math.cos(m.angle) + 20 * (Math.random() - 0.5),
        y: m.pos.y + 30 * Math.sin(m.angle) + 20 * (Math.random() - 0.5)
    }, speed = 1) {
        const me = bullet.length;
        const THRUST = (tech.isFastDrones ? 0.003 : 0.0012) + 0.0005 * (Math.random() - 0.5)
        const dir = m.angle + 0.4 * (Math.random() - 0.5);
        const RADIUS = 3
        bullet[me] = Bodies.polygon(where.x, where.y, 8, RADIUS, {
            angle: dir,
            inertia: Infinity,
            friction: 0,
            frictionAir: 0,
            restitution: 0.4 + 0.199 * Math.random(),
            dmg: 0, //0.24   damage done in addition to the damage from momentum   and radiation
            lookFrequency: 120 + Math.floor(23 * Math.random()),
            endCycle: simulation.cycle + Math.floor((850 + 110 * Math.random()) * tech.bulletsLastLonger / tech.droneRadioDamage) + 5 * RADIUS + Math.max(0, 200 - 2 * bullet.length),
            classType: "bullet",
            isDrone: true,
            collisionFilter: {
                category: cat.bullet,
                mask: cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet | cat.mobShield //self collide
            },
            minDmgSpeed: 0,
            speedCap: 5 + 2 * Math.random(), //6 is normal
            lockedOn: null,
            deathCycles: 110 + RADIUS * 5,
            isImproved: false,
            radioRadius: 0,
            maxRadioRadius: 270 + Math.floor(90 * Math.random()),
            beforeDmg() { },
            onEnd() {
                if (tech.isDroneRespawn) b.droneReprint(this, 0.09, 0.7, 0.5)
            },
            eatPowerUp(i) {
                b.dronePickUp(this, i)
                if (tech.isDroneGrab) { //delivery drone
                    this.isImproved = true;
                    const SCALE = 2.25
                    if (this.scale > 1) Matter.Body.scale(this, 1 / this.scale, 1 / this.scale);
                    this.scale = SCALE
                    Matter.Body.scale(this, SCALE, SCALE);
                    this.endCycle += 1000 * tech.bulletsLastLonger
                    this.maxRadioRadius *= 1.25
                }
            },
            do() {
                //radioactive zone
                this.radioRadius = this.radioRadius * 0.993 + 0.007 * this.maxRadioRadius //smooth radius towards max
                //aoe damage to player
                if (Vector.magnitude(Vector.sub(player.position, this.position)) < this.radioRadius) {
                    const DRAIN = tech.isRadioactiveResistance ? 0.001 : 0.004
                    if (m.energy > DRAIN) {
                        if (m.immuneCycle < m.cycle) m.energy -= DRAIN
                    } else {
                        m.energy = 0;
                        m.takeDamage((tech.isRadioactiveResistance ? 0.00004 : 0.0002) * tech.radioactiveDamage * spawn.dmgToPlayerByLevelsCleared()) //0.00015
                    }
                }
                //aoe damage to mobs
                const dmg = (0.12 + 0.04 * tech.isFastDrones) * tech.droneRadioDamage * tech.radioactiveDamage
                for (let i = 0, len = mob.length; i < len; i++) {
                    if (Vector.magnitude(Vector.sub(mob[i].position, this.position)) < this.radioRadius + mob[i].radius) {
                        const mobDmg = Matter.Query.rayAny(map, mob[i].position, this.position) ? 0.25 * dmg : dmg //reduce damage if a wall is in the way
                        mob[i].damage(mob[i].shield ? mobDmg * 3 : mobDmg);
                        mob[i].locatePlayer();
                    }
                }
                //draw
                ctx.beginPath();
                ctx.arc(this.position.x, this.position.y, this.radioRadius, 0, 2 * Math.PI);
                ctx.globalCompositeOperation = "lighter"
                // ctx.fillStyle = `rgba(25,139,170,${0.15+0.05*Math.random()})`;
                // ctx.fillStyle = `rgba(36, 207, 255,${0.1+0.05*Math.random()})`;
                ctx.fillStyle = `rgba(28, 175, 217,${0.13 + 0.07 * Math.random()})`;
                ctx.fill();
                ctx.globalCompositeOperation = "source-over"

                //normal drone actions
                if (simulation.cycle + this.deathCycles > this.endCycle) { //fall shrink and die
                    this.force.y += this.mass * 0.0012;
                    this.restitution = 0.2;
                    const scale = 0.995;
                    Matter.Body.scale(this, scale, scale);
                    this.maxRadioRadius = 0
                    this.radioRadius = this.radioRadius * 0.98 //let radioactivity decrease
                } else {
                    this.force.y += this.mass * 0.0002; //gravity

                    if (!(simulation.cycle % this.lookFrequency)) {
                        if (tech.isExponential) { //base drones last about 22 seconds
                            const SCALE = 1.03
                            Matter.Body.scale(this, SCALE, SCALE);
                            this.scale *= SCALE
                            this.radioRadius = this.radioRadius * SCALE
                        }
                        b.droneLockOnMob(this)
                        b.droneSeekPowerUps(this, true)
                    }
                    if (this.lockedOn) { //accelerate towards mobs, or swoop sideways around invulnerable armor after a bounce
                        let dir = Vector.normalise(Vector.sub(this.lockedOn.position, this.position))
                        if (simulation.cycle < this.flankUntil) dir = Vector.rotate(dir, this.flankSign * 1.3)
                        this.force = Vector.mult(dir, this.mass * THRUST)
                    } else { //accelerate towards mouse
                        this.force = Vector.mult(Vector.normalise(Vector.sub(this.position, simulation.mouseInGame)), -this.mass * THRUST)
                    }
                    // speed cap instead of friction to give more agility
                    if (this.speed > this.speedCap) {
                        Matter.Body.setVelocity(this, {
                            x: this.velocity.x * 0.97,
                            y: this.velocity.y * 0.97
                        });
                    }
                }
            }
        })
        Composite.add(engine.world, bullet[me]); //add bullet to world
        Matter.Body.setVelocity(bullet[me], {
            x: speed * Math.cos(dir),
            y: speed * Math.sin(dir)
        });
    },
    superBall(where, velocity, radius) {
        let gravity = 0.001
        if (tech.isSuperBallDelay) {
            velocity = Vector.mult(velocity, 1.4)
            gravity *= 4
        }
        if (tech.isSuperBallGravity) gravity *= 2.6
        const durationScale = tech.isSuperBallGravity ? 2 : 1
        let dir = m.angle
        const me = bullet.length;
        bullet[me] = Bodies.polygon(where.x, where.y, 12, radius, b.fireAttributes(dir, false));
        Composite.add(engine.world, bullet[me]); //add bullet to world
        Matter.Body.setVelocity(bullet[me], velocity);
        Matter.Body.setDensity(bullet[me], 0.0007 + 0.0007 * tech.isSlime + 0.0007 * tech.isBulletTeleport);
        bullet[me].endCycle = simulation.cycle + Math.floor((270 + 90 * Math.random()) * durationScale);
        bullet[me].minDmgSpeed = 0;
        bullet[me].restitution = 1;
        bullet[me].frictionAir = 0;
        bullet[me].friction = 0;
        bullet[me].frictionStatic = 0;
        const applyGravity = tech.isSuperBallGravity
            ? function () {
                const dx = m.pos.x - this.position.x
                const dy = m.pos.y - this.position.y
                const dist = Math.hypot(dx, dy)
                if (dist > 1) {
                    const scale = this.mass * gravity / dist
                    this.force.x += dx * scale
                    this.force.y += dy * scale
                }
            }
            : function () {
                this.force.y += this.mass * gravity
            }
        if (tech.isSlime) {
            bullet[me].applyGravity = applyGravity
            bullet[me].collidePlayerDo = function () {
                this.applyGravity();
                if (Matter.Query.collides(this, [player]).length && this.endCycle !== 0) {
                    this.endCycle = 0
                    Matter.Body.setVelocity(this, { x: 0, y: 0 })

                    simulation.drawList.push({
                        x: this.position.x,
                        y: this.position.y,
                        radius: radius,
                        color: "rgb(24, 195, 67)",
                        time: 15
                    });

                    //give ammo
                    if (tech.isSlimeAmmo) {
                        b.guns[2].ammo += 1
                        simulation.updateGunHUD();
                    }
                }
            }
            bullet[me].cycle = 0
            bullet[me].do = function () {
                this.cycle++
                if (this.cycle > 2) this.do = this.collidePlayerDo
                this.applyGravity();
            };
        } else if (tech.isBulletTeleport) {
            bullet[me].applyGravity = applyGravity
            bullet[me].portFrequency = 25 + Math.floor(10 * Math.random())
            bullet[me].nextPortCycle = simulation.cycle + bullet[me].portFrequency
            bullet[me].do = function () {
                this.applyGravity();
                if (this.nextPortCycle < simulation.cycle) { //teleport around if you have tech.isBulletTeleport
                    this.nextPortCycle = simulation.cycle + this.portFrequency
                    const range = 33 * Math.sqrt(radius) * Math.random()
                    Matter.Body.setPosition(this, Vector.add(this.position, Vector.rotate({ x: range, y: 0 }, 2 * Math.PI * Math.random())))
                    Matter.Body.setVelocity(this, Vector.rotate(this.velocity, 2 * (Math.random() * Math.random() - 0.25)))
                }
            };
        } else {
            bullet[me].do = applyGravity;
        }
        if (tech.isBallCleave) { //fatigue: blocks a ball hits make more balls and split into 2 pieces, pieces shatter
            bullet[me].cleaveCheck = function () {
                const hits = Matter.Query.collides(this, body)
                for (let i = 0; i < hits.length; i++) {
                    const who = (hits[i].bodyA === this ? hits[i].bodyB : hits[i].bodyA).parent
                    const index = body.indexOf(who)
                    if (
                        Matter.Detector.canCollide(who.collisionFilter, this.collisionFilter) && index !== -1 && !(who.cleaveCycle > simulation.cycle) &&
                        !who.isNotHoldable && !who.isInvulnerable && !who.isImmutable && !who.isStatic //level parts like spinners can't split or shatter, so they don't make balls
                    ) {
                        const balls = (where, mass) => { //1 ball for a 30x30 block, 3 for 100x100, up to 5 for 150x150 and bigger
                            let num = Math.min(5, Math.max(1, Math.floor(Math.sqrt(mass / 0.9) + 0.001)))
                            if (tech.isOneSuperBall) num = Math.max(1, Math.round(num / 3)) //super ball: 1/3 as many balls, at least 1
                            if (b.shotCount() < 300) b.targetedBall(where, num) //limit balls so the game doesn't slow down
                        }
                        if (who.isCleaved) { //pieces from a split block shatter into the new balls
                            if (who === m.holdingTarget) m.drop()
                            Matter.Composite.remove(engine.world, who);
                            body.splice(index, 1);
                            balls(who.position, who.mass)
                        } else if (b.cleaveBlock(who, this.position)) { //some blocks can't split, like ones made of several parts
                            balls(this.position, who.mass)
                        }
                        return
                    }
                }
            }
            const withCleave = baseDo => function () {
                baseDo.call(this)
                this.cleaveCheck()
            }
            bullet[me].do = withCleave(bullet[me].do)
            if (bullet[me].collidePlayerDo) bullet[me].collidePlayerDo = withCleave(bullet[me].collidePlayerDo) //slime swaps do after a few cycles
        }
        bullet[me].beforeDmg = function (who) {
            if (!who.isInvulnerable) {
                if (tech.isOneSuperBall) mobs.statusStun(who, 120) // (2.3) * 2 / 14 ticks (2x damage over 7 seconds)
                if (tech.isFoamBall) {
                    for (let i = 0, len = 5.6 * this.mass; i < len; i++) {
                        const radius = 6 + 9 * Math.random()
                        const velocity = { x: Math.max(0.5, 2 - radius * 0.1), y: 0 }
                        b.foam(this.position, Vector.rotate(velocity, 6.28 * Math.random()), radius)
                    }
                    this.endCycle = 0
                }
                if (tech.isIncendiary) {
                    b.explosion(this.position, this.mass * 280); //makes bullet do explosive damage at end
                    this.endCycle = 0
                } else if (tech.isSuperBounce && !tech.isFoamBall) { //foam already used up the ball
                    const cycle = () => {
                        Matter.Body.setDensity(this, (0.0007 + 0.0007 * tech.isSlime + 0.0007 * tech.isBulletTeleport) * 1.33);//33% more density and damage
                        this.endCycle = simulation.cycle + Math.floor((300 + 90 * Math.random()) * durationScale); //reset to full duration of time
                        Matter.Body.setVelocity(this, Vector.mult(Vector.normalise(this.velocity), 60)); //reset to high velocity
                        let count = 5
                        const wait = () => {
                            count--
                            if (count > 0) simulation.nextStep(wait);
                            simulation.drawList.push({ //add dmg to draw queue
                                x: this.position.x,
                                y: this.position.y,
                                radius: radius,
                                color: 'rgba(255, 0, 0, 0.33)',
                                time: 8
                            });
                        }
                        simulation.nextStep(wait);
                        simulation.drawList.push({ //add dmg to draw queue
                            x: this.position.x,
                            y: this.position.y,
                            radius: radius,
                            color: 'rgba(255, 0, 0, 0.33)',
                            time: 8
                        });
                    }
                    simulation.nextStep(cycle);
                }
            }
            if (tech.isRicochet) {
                const range = 1000
                const targets = [] //target nearby mobs
                for (let i = 0, len = mob.length; i < len; i++) {
                    if (mob[i] !== who && !mob[i].isInvulnerable && !mob[i].isBadTarget) {
                        const dist = Vector.magnitude(Vector.sub(this.position, mob[i].position));
                        if (
                            dist < (range + mob[i].radius) &&
                            !Matter.Query.rayAny(map, this.position, mob[i].position) &&
                            !Matter.Query.rayAny(body, this.position, mob[i].position) &&
                            Vector.magnitude(Vector.sub(who.position, mob[i].position)) < dist
                        ) {
                            targets.push(Vector.add(mob[i].position, Vector.mult(mob[i].velocity, dist / 60))) //predict where the mob will be in a few cycles
                        }
                    }
                }
                if (targets.length) {
                    const index = Math.floor(Math.random() * targets.length)
                    const unit = Vector.normalise(Vector.sub(targets[index], this.position))
                    simulation.nextStep(() => {
                        Matter.Body.setVelocity(this, Vector.mult(unit, 40 + 20 * tech.isSuperBounce));
                        //+1 is about 1.7x for small balls, the large super ball scales with mass for about 1.8x at ricochet speed
                        this.dmg += tech.isOneSuperBall ? 4.8 * this.mass : 1
                        simulation.drawList.push({ //add dmg to draw queue
                            x: targets[index].x,
                            y: targets[index].y,
                            radius: 40,
                            color: 'rgba(255, 255, 0, 0.5)',
                            time: 8
                        });
                    });

                }
            }
        };
    },
    cleaveBlock(who, where) { //split a block into 2 pieces along a line from where it was hit through its center, returns true if it split
        const index = body.indexOf(who)
        if (index === -1 || who.parts.length > 1) return false
        const cut = Vector.rotate(Vector.normalise(Vector.sub(who.position, where)), 0.5 * (Math.random() - 0.5))
        const side = v => cut.x * (v.y - who.position.y) - cut.y * (v.x - who.position.x) //which side of the cut a vertex is on
        const pieces = [[], []]
        const add = (piece, v) => { //skip repeated points, they make bad collision axes
            const last = piece[piece.length - 1]
            if (!last || Math.abs(last.x - v.x) + Math.abs(last.y - v.y) > 0.5) piece.push({ x: v.x, y: v.y })
        }
        const vertices = who.vertices
        for (let i = 0, len = vertices.length; i < len; i++) {
            const a = vertices[i]
            const c = vertices[(i + 1) % len]
            const sideA = side(a)
            const sideC = side(c)
            add(pieces[sideA < 0 ? 0 : 1], a)
            if ((sideA < 0) !== (sideC < 0)) { //this edge crosses the cut
                const t = sideA / (sideA - sideC)
                let cross = { x: a.x + t * (c.x - a.x), y: a.y + t * (c.y - a.y) }
                if (Vector.magnitude(Vector.sub(cross, a)) < 0.5) cross = a //snap to a nearby corner so both pieces share it
                if (Vector.magnitude(Vector.sub(cross, c)) < 0.5) cross = c
                add(pieces[0], cross)
                add(pieces[1], cross)
            }
        }
        for (const piece of pieces) {
            if (piece.length > 1 && Math.abs(piece[0].x - piece[piece.length - 1].x) + Math.abs(piece[0].y - piece[piece.length - 1].y) < 0.5) piece.pop()
            if (piece.length < 3) return false
        }
        if (who === m.holdingTarget) m.drop()
        Matter.Composite.remove(engine.world, who);
        body.splice(index, 1);
        for (const points of pieces) {
            const centre = Matter.Vertices.centre(points)
            const piece = Bodies.fromVertices(centre.x, centre.y, [points], {
                friction: who.friction,
                frictionAir: who.frictionAir,
                frictionStatic: who.frictionStatic,
                restitution: who.restitution
            })
            Matter.Body.setDensity(piece, who.density)
            piece.collisionFilter.category = who.collisionFilter.category
            piece.collisionFilter.mask = who.collisionFilter.mask
            piece.classType = "body"
            piece.isCleaved = true //pieces can't split again
            piece.cleaveCycle = simulation.cycle + 15 //pieces wait 0.25 seconds before super balls can shatter them
            Matter.Body.setVelocity(piece, Vector.add(who.velocity, Vector.mult(Vector.normalise(Vector.sub(centre, who.position)), 2))) //push the pieces apart
            Matter.Body.setAngularVelocity(piece, who.angularVelocity)
            body[body.length] = piece
            Composite.add(engine.world, piece)
        }
        return true
    },
    targetedBall(position, num = 1, speed = 42 + 12 * Math.random(), range = 1200, isRandomAim = true, ignoreBody = null) {
        let shotsFired = 0
        const targets = [] //target nearby mobs
        const blocks = ignoreBody ? body.filter(who => who !== ignoreBody) : body
        for (let i = 0, len = mob.length; i < len; i++) {
            const dist = Vector.magnitude(Vector.sub(position, mob[i].position));
            if (
                dist < range + mob[i].radius &&
                !mob[i].isBadTarget &&
                !Matter.Query.rayAny(map, position, mob[i].position) &&
                !Matter.Query.rayAny(blocks, position, mob[i].position) &&
                !mob[i].isInvulnerable
            ) {
                targets.push(Vector.add(mob[i].position, Vector.mult(mob[i].velocity, dist / 60))) //predict where the mob will be in a few cycles
            }
        }
        const radius = (11 + 9 * tech.isOneSuperBall) * tech.bulletSize
        for (let i = 0; i < num; i++) {
            if (targets.length > 0) { // aim near a random target in array
                const index = Math.floor(Math.random() * targets.length)
                const SPREAD = 160 / targets.length
                const WHERE = {
                    x: targets[index].x + SPREAD * (Math.random() - 0.5),
                    y: targets[index].y + SPREAD * (Math.random() - 0.5)
                }
                const dir = Vector.mult(Vector.normalise(Vector.sub(WHERE, position)), speed)
                b.superBall(position, dir, radius)
                shotsFired++
            } else if (isRandomAim) { // aim in random direction
                const ANGLE = 2 * Math.PI * Math.random()
                b.superBall(position, { x: speed * Math.cos(ANGLE), y: speed * Math.sin(ANGLE) }, radius)
            }
        }
        return shotsFired
    },
    targetedFoam(position, num = 1, speed = 21 + 7 * Math.random(), range = 1200, isRandomAim = true) {
        let shotsFired = 0
        const targets = [] //target nearby mobs
        for (let i = 0, len = mob.length; i < len; i++) {
            const dist = Vector.magnitude(Vector.sub(position, mob[i].position));
            if (
                dist < range + mob[i].radius &&
                !mob[i].isBadTarget && //|| mob[i].isMobBullet
                !Matter.Query.rayAny(map, position, mob[i].position) &&
                !mob[i].isInvulnerable
            ) {
                targets.push(Vector.add(mob[i].position, Vector.mult(mob[i].velocity, dist / 60))) //predict where the mob will be in a few cycles
            }
        }
        for (let i = 0; i < num; i++) {
            if (targets.length > 0) { // aim near a random target in array
                const SPREAD = 160 / targets.length
                const index = Math.floor(Math.random() * targets.length)
                const radius = 11 + 12 * Math.random()
                const where = {
                    x: targets[index].x + SPREAD * (Math.random() - 0.5),
                    y: targets[index].y + SPREAD * (Math.random() - 0.5)
                }
                b.foam(position, Vector.mult(Vector.normalise(Vector.sub(where, position)), speed - radius * 0.25), radius)
                shotsFired++
            } else if (isRandomAim) { // aim in random direction
                const ANGLE = 2 * Math.PI * Math.random()
                b.foam(position, { x: speed * Math.cos(ANGLE), y: speed * Math.sin(ANGLE) }, 8 + 11 * Math.random())
            }
        }
        return shotsFired
    },
    laminarGravity: 0.001, //laminar flow foam falls, much more than normal foam
    laminarPush(who, velocity) { //laminar flow foam pushes the mob it hits along the foam's path, less for heavy mobs
        if (who.isStatic || who.isBadTarget) return
        const dir = Vector.normalise(velocity)
        if (Vector.dot(who.velocity, dir) > 3) return //already moving away, so mobs don't get pushed out of range
        Matter.Body.setVelocity(who, Vector.add(who.velocity, Vector.mult(dir, Math.min(0.6, 0.8 / Math.sqrt(who.mass)))))
    },
    foamAdhesion(who) {
        // All bubbles on this mob share one proximity check and pull per cycle.
        if (who.foamAdhesionCycle === simulation.cycle) return;
        who.foamAdhesionCycle = simulation.cycle;
        if (who.isInvulnerable || who.isStatic || who.isBadTarget) return false;
        let closest = null;
        let gap = 250;
        for (let i = 0; i < mob.length; i++) {
            const other = mob[i];
            if (other === who || !other.alive || other.isBadTarget || other.isMobBullet || other.shield || other.isInvulnerable || other.isStatic) continue;
            const dx = other.position.x - who.position.x;
            const dy = other.position.y - who.position.y;
            const range = gap + who.radius + other.radius;
            if (dx * dx + dy * dy >= range * range) continue;
            if (Matter.Query.rayAny(map, who.position, other.position)) continue;
            gap = Math.sqrt(dx * dx + dy * dy) - who.radius - other.radius;
            closest = other;
        }
        if (closest) {
            const isClumped = gap < 50;
            if (isClumped) {
                // Damp each mob only once per cycle, even in larger clumps.
                for (const target of [who, closest]) {
                    if (target.foamAdhesionDampingCycle !== simulation.cycle) {
                        target.foamAdhesionDampingCycle = simulation.cycle;
                        Matter.Body.setVelocity(target, Vector.mult(target.velocity, 0.88));
                    }
                }
            }
            const direction = Vector.normalise(Vector.sub(closest.position, who.position));
            const strength = isClumped ? 0.007 : 0.001;
            // Equal opposing forces, limited by the lighter mob's mass.
            const force = strength * Math.min(who.mass, closest.mass);
            who.force.x += direction.x * force;
            who.force.y += direction.y * force;
            closest.force.x -= direction.x * force;
            closest.force.y -= direction.y * force;
        }
    },
    foamSlowCycle: 0, //cycle counter for aerosol foam slowing the player
    foamSlowCount: 0, //bubbles that have slowed the player this cycle
    foamSlowPlayer(who, radius) {
        if (!m.alive) return
        const dx = player.position.x - who.position.x
        const dy = player.position.y - who.position.y
        const r = radius + 25 * player.scale
        if (dx * dx + dy * dy < r * r) {
            if (!who.target) {
                const vx = who.velocity.x + 0.025 * player.velocity.x
                const vy = who.velocity.y + 0.025 * player.velocity.y
                if (who.classType === "bullet") {
                    Matter.Body.setVelocity(who, { x: vx, y: vy })
                } else {
                    who.velocity.x = vx
                    who.velocity.y = vy
                }
            }
            if (b.foamSlowCycle !== simulation.cycle) {
                b.foamSlowCycle = simulation.cycle
                b.foamSlowCount = 0
            }
            if (b.foamSlowCount < 4) {
                b.foamSlowCount++
                Matter.Body.setVelocity(player, { x: player.velocity.x * 0.95, y: player.velocity.y * 0.95 })
            }
        }
    },
    foam(position, velocity, radius) { //returns the bullet, or the bubble with surface tension
        if (tech.isFoamBubble) return b.bubble(position, velocity, radius)
        if (tech.isFoamAerosol) {
            radius *= 1.5
            velocity = Vector.mult(velocity, 1.4)
        }
        if (tech.isFoamCavitation && Math.random() < 0.25) {
            velocity = Vector.mult(velocity, 1.35)
            radius = 1.2 * radius + 13
        }
        if (tech.nanoparticles === 7) velocity = Vector.mult(velocity, 2.5)
        // radius *= Math.sqrt(tech.bulletSize)
        const me = bullet.length;
        bullet[me] = Bodies.polygon(position.x, position.y, 20, radius, {
            density: 0.000001, //  0.001 is normal density
            inertia: Infinity,
            frictionAir: tech.isFoamAerosol ? 0.085 : 0.003,
            dmg: 0, //damage on impact
            damage: tech.foamDamage * (tech.isFastFoam ? 2.8 : 1) * (tech.isBulletTeleport ? 1.53 : 1), //damage done over time
            scale: 1 - 0.006 / tech.bulletsLastLonger * (tech.isFastFoam ? 1.65 : 1) / (tech.nanoparticles === 6 ? 1.6 : 1) / (tech.isFoamAerosol ? 3.25 : 1),
            classType: "bullet",
            collisionFilter: {
                category: cat.bullet,
                mask: cat.mob | cat.mobBullet // cat.map | cat.body | cat.mob | cat.mobShield
            },
            minDmgSpeed: 0,
            isNotCollisionsDmg: true,
            endCycle: Infinity,
            count: 0,
            radius: radius,
            target: null,
            targetVertex: null,
            targetRelativePosition: null,
            portFrequency: 7 + Math.floor(5 * Math.random()),
            nextPortCycle: Infinity, //disabled unless you have the teleport tech
            isLaminar: false, //set by laminar flow
            beforeDmg(who) {
                if (!this.target && who.alive && !who.isInvulnerable) {
                    this.target = who;
                    if (this.isLaminar) b.laminarPush(who, this.velocity)
                    if (who.radius < 20) {
                        this.targetRelativePosition = { x: 0, y: 0 } //find relative position vector for zero mob rotation
                    } else {
                        const collisions = Matter.Query.collides(this, [who])
                        if (collisions.length > 0) {
                            const normal = collisions[0].normal
                            this.targetRelativePosition = Vector.rotate(Vector.sub(Vector.sub(this.position, who.position), Vector.mult(normal, -this.radius)), -who.angle) //find relative position vector for zero mob rotation
                        } else {
                            this.targetRelativePosition = Vector.rotate(Vector.sub(this.position, who.position), -who.angle) //find relative position vector for zero mob rotation
                        }
                    }
                    this.collisionFilter.category = cat.body;
                    this.collisionFilter.mask = null;

                    let bestVertexDistance = Infinity
                    let bestVertex = null
                    for (let i = 0; i < this.target.vertices.length; i++) {
                        const dist = Vector.magnitude(Vector.sub(this.position, this.target.vertices[i]));
                        if (dist < bestVertexDistance) {
                            bestVertex = i
                            bestVertexDistance = dist
                        }
                    }
                    this.targetVertex = bestVertex
                    Matter.Body.setVelocity(this, { x: 0, y: 0 });
                    if (tech.nanoparticles) {
                        if (tech.nanoparticles === 1) {
                            if (Math.random() < 0.45) b.explosion(this.position, 115 + 60 * Math.random());
                        } else if (tech.nanoparticles === 2) {
                            if (Math.random() < 0.3) b.isoWave360Solo(this.position, 50 * Math.sqrt(tech.bulletsLastLonger))
                        } else if (tech.nanoparticles === 3) {
                            mobs.statusSlow(this.target, 300)
                        } else if (tech.nanoparticles === 4) {
                            m.addEnergy(0.13)
                        } else if (tech.nanoparticles === 5) {
                            if (Math.random() < 0.5) mobs.statusDoT(this.target, 2, tech.isLongRadiation ? 715392000 : 180) // one tick every 30 cycles
                        } else if (tech.nanoparticles === 8) {
                            if (Math.random() < 0.33) simulation.ephemera.push({
                                isProjectile: true,
                                count: 120, //cycles before it self removes
                                cleared: level.levelsCleared,
                                who: this,
                                do() {
                                    this.count--
                                    if (this.count < 0 || this.cleared !== level.levelsCleared || !who.alive) {
                                        simulation.removeEphemera(this)
                                        return
                                    }
                                    const where = this.who.position
                                    const sub = Vector.normalise(Vector.sub(where, who.position))
                                    const end = Vector.add(where, Vector.mult(sub, 4000))
                                    b.laser(Vector.add(where, Vector.mult(sub, 10)), end, 1.85 * tech.laserDamage);
                                },
                            })
                        }
                    }
                    // this.velocity = who.velocity
                    // this.speed = 0
                    // Matter.Body.setVelocity(this, { x: 0, y: 0 }) //doesn't work anymore... //prevents collisions damage which is too small to matter, but spams the in game dmg numbers
                }
            },
            onEnd() { },
            do() {
                if (this.count < 20) {
                    this.count++
                    //grow
                    const SCALE = 1.06
                    Matter.Body.scale(this, SCALE, SCALE);
                    this.radius *= SCALE;
                } else {
                    //shrink
                    const SCALE = tech.isFoamAdhesive ? Math.sqrt(this.scale) : this.scale;
                    Matter.Body.scale(this, SCALE, SCALE);
                    this.radius *= SCALE;
                    if (this.radius < 8) {
                        this.endCycle = 0;
                    } else if (tech.isFoamAerosol) {
                        b.foamSlowPlayer(this, this.radius)
                    }
                }
                if (this.target && this.target.alive) { //if stuck to a target
                    if (tech.isFoamAdhesive) b.foamAdhesion(this.target);
                    const rotate = Vector.rotate(this.targetRelativePosition, this.target.angle) //add in the mob's new angle to the relative position vector
                    if (this.target.isVerticesChange) {
                        Matter.Body.setPosition(this, this.target.vertices[this.targetVertex])
                    } else {
                        Matter.Body.setPosition(this, Vector.add(Vector.add(rotate, this.target.velocity), this.target.position))
                    }
                    if (this.target.isBoss) { //laminar flow slows 2x
                        if (this.target.speed > 6.5) Matter.Body.setVelocity(this.target, Vector.mult(this.target.velocity, this.isLaminar ? 0.95 : 0.975))
                    } else {
                        if (this.target.speed > 2.5) Matter.Body.setVelocity(this.target, Vector.mult(this.target.velocity, this.isLaminar ? 0.88 : 0.94))
                    }

                    Matter.Body.setAngularVelocity(this.target, this.target.angularVelocity * (this.isLaminar ? 0.81 : 0.9));
                    // Matter.Body.setAngularVelocity(this.target, this.target.angularVelocity * 0.9)
                    if (this.target.isShielded) {
                        this.target.damage(this.damage, true, this.position); //shield damage bypass
                        const SCALE = Math.pow(1 - 0.004 / tech.bulletsLastLonger / (tech.isFoamAerosol ? 3.25 : 1), tech.isFoamAdhesive ? 0.5 : 1) //shrink if mob is shielded
                        Matter.Body.scale(this, SCALE, SCALE);
                        this.radius *= SCALE;
                    } else {
                        this.target.damage(this.damage);
                    }
                } else if (this.target !== null) { //look for a new target
                    this.collisionFilter.category = cat.bullet;
                    this.collisionFilter.mask = cat.mob //| cat.mobShield //cat.map | cat.body | cat.mob | cat.mobBullet | cat.mobShield
                    Matter.Body.setVelocity(this, { x: this.target.velocity.x, y: this.target.velocity.y });
                    if (tech.isSpawnBulletsOnDeath && bullet.length < 180 && !this.target.isMobBullet) {
                        let targets = []
                        for (let i = 0, len = mob.length; i < len; i++) {
                            const dist = Vector.magnitudeSquared(Vector.sub(this.position, mob[i].position));
                            if (dist < 1000000 && !mob[i].isInvulnerable) targets.push(mob[i])
                        }
                        const radius = Math.min(this.radius * 0.5, 9)
                        const len = (bullet.length < 80 ? 2 : 1) * (tech.isMobDeathRepeat ? 2 : 1) //double beta decay doubles necrophage
                        for (let i = 0; i < len; i++) {
                            if (targets.length - i > 0) {
                                const index = Math.floor(Math.random() * targets.length)
                                const speed = 6 + 6 * Math.random()
                                const velocity = Vector.mult(Vector.normalise(Vector.sub(targets[index].position, this.position)), speed)
                                b.foam(this.position, Vector.rotate(velocity, 0.5 * (Math.random() - 0.5)), radius)
                            } else {
                                b.foam(this.position, Vector.rotate({ x: 15 + 10 * Math.random(), y: 0 }, 2 * Math.PI * Math.random()), radius)
                            }
                        }
                    }
                    this.target = null
                } else if (Matter.Query.point(map, this.position).length > 0) { //slow when touching map
                    const slow = 0.87
                    Matter.Body.setVelocity(this, { x: this.velocity.x * slow, y: this.velocity.y * slow });
                    const SCALE = tech.isFoamAdhesive ? Math.sqrt(0.97) : 0.97
                    Matter.Body.scale(this, SCALE, SCALE);
                    this.radius *= SCALE;
                } else if (Matter.Query.point(body, this.position).length > 0) { //slow when touching blocks
                    const slow = 0.94
                    Matter.Body.setVelocity(this, { x: this.velocity.x * slow, y: this.velocity.y * slow });
                    const SCALE = tech.isFoamAdhesive ? Math.sqrt(0.99) : 0.99
                    Matter.Body.scale(this, SCALE, SCALE);
                    this.radius *= SCALE;
                } else {
                    if (!tech.isFoamAerosol || tech.isFastFoam) this.force.y += this.mass * (this.isLaminar ? b.laminarGravity : tech.foamGravity); //gravity
                    if (tech.isFoamAttract) {
                        for (let i = 0, len = mob.length; i < len; i++) {
                            const range = Vector.magnitude(Vector.sub(mob[i].position, this.position))
                            if (
                                !mob[i].isBadTarget &&
                                mob[i].alive &&
                                !mob[i].isInvulnerable &&
                                range < 500 &&
                                !Matter.Query.rayAny(map, this.position, mob[i].position)
                            ) {
                                const mag = 0.001 * Math.min(1, 200 / range) * (tech.isFoamAerosol ? 0.5 : 1)
                                this.force = Vector.mult(Vector.normalise(Vector.sub(mob[i].position, this.position)), this.mass * mag)
                                const slow = 0.98
                                Matter.Body.setVelocity(this, { x: this.velocity.x * slow, y: this.velocity.y * slow });
                                break
                            }
                        }
                    }
                }
                if (this.nextPortCycle < simulation.cycle) { //teleport around if you have tech.isBulletTeleport
                    this.nextPortCycle = simulation.cycle + this.portFrequency
                    const range = 13 * Math.sqrt(this.radius) * Math.random()
                    Matter.Body.setPosition(this, Vector.add(this.position, Vector.rotate({
                        x: range,
                        y: 0
                    }, 2 * Math.PI * Math.random())))
                }
            }
        });
        if (tech.isBulletTeleport) bullet[me].nextPortCycle = simulation.cycle + bullet[me].portFrequency
        Composite.add(engine.world, bullet[me]); //add bullet to world
        Matter.Body.setVelocity(bullet[me], velocity);
        return bullet[me]
    },
    circleContact(center, radius, who) { //closest point on a body's edge, or null if the circle doesn't overlap the body
        const bounds = who.bounds
        if (center.x + radius < bounds.min.x || center.x - radius > bounds.max.x || center.y + radius < bounds.min.y || center.y - radius > bounds.max.y) return null
        const v = who.vertices
        let best = Infinity
        let x = 0
        let y = 0
        for (let i = 0, j = v.length - 1; i < v.length; j = i++) {
            const edgeX = v[i].x - v[j].x
            const edgeY = v[i].y - v[j].y
            const length2 = edgeX * edgeX + edgeY * edgeY
            const t = length2 ? Math.max(0, Math.min(1, ((center.x - v[j].x) * edgeX + (center.y - v[j].y) * edgeY) / length2)) : 0
            const px = v[j].x + t * edgeX
            const py = v[j].y + t * edgeY
            const dist2 = (center.x - px) * (center.x - px) + (center.y - py) * (center.y - py)
            if (dist2 < best) {
                best = dist2
                x = px
                y = py
            }
        }
        if (best < radius * radius || Matter.Vertices.contains(v, center)) return { x, y }
        return null
    },
    bubbles() { //every bubble, emptied with other live shots by b.clearProjectiles()
        return simulation.ephemera.find(who => who.name === "bubbles")?.list ?? []
    },
    flipVertical() { //mirror every live shot, y to -y, once for levels that flip the map upside down, like interferometer and gravitron
        const flip = (where) => { if (where) where.y *= -1 }
        for (let i = 0; i < bullet.length; i++) {
            const who = bullet[i]
            Matter.Body.setPosition(who, { x: who.position.x, y: -who.position.y })
            if (who.botType) continue
            Matter.Body.setAngle(who, -who.angle)
            Matter.Body.setVelocity(who, { x: who.velocity.x, y: -who.velocity.y })
            if (who.isGrapple) { //the rope's anchor and the corners it wraps around
                flip(who.anchor)
                flip(who.lastTip)
                for (const bend of who.bends) {
                    flip(bend)
                    flip(bend.pull)
                    bend.side *= -1
                }
                who.lastPlayerPos = who.lastHookPos = null //wrapRope() guesses for one cycle
            }
        }
        for (const who of b.bubbles()) who.position = { x: who.position.x, y: -who.position.y }
        for (const who of simulation.ephemera) {
            if (who.name !== "wave") continue
            who.position = { x: who.position.x, y: -who.position.y } //a new object, some waves share their position with what made them
            if (who.flipVertical) who.flipVertical()
        }
    },
    shotCount() { //bullets, bubbles, and mines, for limits that keep the game from slowing down
        let mines = 0
        for (let i = 0; i < body.length; i++) if (b.isMineBlock(body[i])) mines++
        return bullet.length + b.bubbles().length + mines
    },
    bubbleEphemera() { //all bubbles share this ephemera, so they move and draw in one batch, see b.bubble()
        return {
            name: "bubbles",
            isProjectile: true,
            list: [],
            stuck: new Map(), //mob: the bubble on it
            onClear() {
                this.list = []
                this.stuck.clear()
            },
            mergedRadius(who, weight) { //one bubble just covers the mob at 1.1x its radius, each bubble merged in adds less, it never reaches 5x
                return who.radius * (5 - 3.9 / (1 + 0.015 * (weight - 1)))
            },
            fields() { //fields that move bullets move free bubbles here, so the field code doesn't need to know about bubbles
                if (m.fieldMode === 8 && m.fieldOn && m.fieldRadius > 0) { //pilot wave guides slow bubbles, the same as its guide() does to slow bullets
                    const radius2 = m.fieldRadius * m.fieldRadius
                    const velocity = m.fieldUpgrades[8].collider.velocity
                    for (const who of this.list) {
                        if (who.target || Vector.magnitude(who.velocity) >= 30 || Vector.magnitudeSquared(Vector.sub(who.position, m.fieldPosition)) >= radius2) continue
                        who.velocity = { x: velocity.x, y: velocity.y }
                        const sub = Vector.sub(m.fieldPosition, who.position)
                        const push = Vector.mult(Vector.normalise(sub), 0.0001 * who.mass * Vector.magnitude(sub))
                        who.force.x += push.x
                        who.force.y += push.y - who.mass * simulation.g
                    }
                } else if (m.fieldMode === 9 && m.hole.isOn && tech.isWormHoleBullets) { //geodesics sends bubbles through a wormhole once, like bullets
                    for (const who of this.list) {
                        if (who.target || who.isInHole) continue
                        if (Vector.magnitude(Vector.sub(m.hole.pos1, who.position)) < m.fieldRange) {
                            who.position = Vector.add(m.hole.pos2, Vector.sub(m.hole.pos1, who.position))
                        } else if (Vector.magnitude(Vector.sub(m.hole.pos2, who.position)) < m.fieldRange) {
                            who.position = Vector.add(m.hole.pos1, Vector.sub(m.hole.pos2, who.position))
                        } else {
                            continue
                        }
                        m.fieldRange += 5
                        who.isInHole = true
                    }
                }
            },
            do() {
                if (!m.isTimeDilated) { //frozen like bullets
                    this.fields()
                    for (let i = 0, len = this.list.length; i < len; i++) this.list[i].do()
                }
                this.list = this.list.filter(who => who.endCycle >= simulation.cycle)
                if (this.list.length === 0) {
                    simulation.removeEphemera(this)
                    return
                }
                this.stuck = new Map()
                ctx.beginPath();
                for (let i = 0, len = this.list.length; i < len; i++) {
                    const who = this.list[i]
                    let x = who.position.x
                    let y = who.position.y
                    if (who.target && who.target.alive) {
                        this.stuck.set(who.target, who)
                        x += who.jiggle.x //drawn a bit off center after the mob lurches, see updateJiggle()
                        y += who.jiggle.y
                    }
                    const radius = who.size()
                    const squash = 0.04 * Math.sin(who.wobble) //squash and stretch, so it looks soft
                    ctx.moveTo(x + radius * (1 + squash), y)
                    ctx.ellipse(x, y, radius * (1 + squash), radius * (1 - squash), 0, 0, 2 * Math.PI);
                }
                ctx.strokeStyle = color.bullet;
                ctx.lineWidth = 2;
                ctx.stroke();
            },
        }
    },
    bubble(position, velocity, radius) { //foam without a physics body, drawn as an outline, it's what foam becomes with surface tension
        //a mob only ever has one bubble, the first one to hit it sits at its center and later ones merge into it
        //when the mob dies its bubble floats away, with the damage and time it had left, see docs/bubbles.md
        if (tech.isFoamAerosol) {
            radius *= 1.5
            velocity = Vector.mult(velocity, 1.4)
        }
        if (tech.isFoamCavitation && Math.random() < 0.25) {
            velocity = Vector.mult(velocity, 1.35)
            radius = 1.2 * radius + 13
        }
        if (tech.nanoparticles === 7) velocity = Vector.mult(velocity, 2.5)
        let bubbles = simulation.ephemera.find(who => who.name === "bubbles")
        if (!bubbles) {
            bubbles = b.bubbleEphemera()
            simulation.ephemera.push(bubbles)
        }
        const growCycles = 20 //a bubble grows for this many cycles, then shrinks until it pops
        const growRate = 1.06
        const popRadius = 8
        const me = {
            position: { x: position.x, y: position.y },
            velocity: { x: velocity.x, y: velocity.y },
            force: { x: 0, y: 0 }, //force / mass is the acceleration like a body, so code that pushes bullets pushes bubbles the same way
            mass: 1,
            frictionAir: tech.isFoamAerosol ? 0.085 : 0.003,
            damage: 1.4 * tech.foamDamage * (tech.isFastFoam ? 2.8 : 1) * (tech.isBulletTeleport ? 1.53 : 1), //damage done each cycle while on a mob, 1.4x foam's, merged bubbles catching more shots brings it to about 1.7x on a mob that lives long, aerogel changes both the same way
            weight: 1, //how many bubbles merged into this one
            scale: 1 - 0.006 / tech.bulletsLastLonger * (tech.isFastFoam ? 1.65 : 1) / (tech.nanoparticles === 6 ? 1.6 : 1) / (tech.isFoamAerosol ? 3.25 : 1), //shrinks like foam, so a bubble lasts as long as foam
            collisionFilter: { group: 0, category: cat.bullet, mask: cat.mob | cat.mobBullet }, //the mobs it can stick to, checked with Matter.Detector.canCollide
            endCycle: Infinity,
            count: 0, //cycles it has grown, which is its age for its first cycles
            radius: radius, //sets how long it lasts, and its size when it's not on a mob
            drawScale: 1, //size / radius, more than 1 after floating away from a dead mob
            wobble: 2 * Math.PI * Math.random(), //phase of its squash and stretch
            jiggle: null, //how far it's drawn off the center of its mob, and how fast that changes, set when it sticks to a mob
            target: null,
            contact: null, //the point on the mob or its bubble that it touched, set before beforeDmg
            portFrequency: 7 + Math.floor(5 * Math.random()),
            nextPortCycle: Infinity, //disabled unless you have the teleport tech
            size() { //radius as drawn
                return this.target && this.target.alive ? bubbles.mergedRadius(this.target, this.weight) : this.radius * this.drawScale
            },
            shrink() { //how much the radius shrinks each cycle after it's done growing
                return tech.isFoamAdhesive ? Math.sqrt(this.scale) : this.scale
            },
            cyclesLeft() { //cycles until it pops, if nothing else shrinks it
                const grow = Math.max(0, growCycles - this.count)
                return grow + Math.max(0, Math.log(this.radius * Math.pow(growRate, grow) / popRadius) / -Math.log(this.shrink()))
            },
            absorb(who) { //add another bubble's damage, and average the time they have left weighted by damage, so the total damage doesn't change
                const damage = this.damage + who.damage
                const cycles = (this.damage * this.cyclesLeft() + who.damage * who.cyclesLeft()) / damage || 0
                this.damage = damage
                this.weight += who.weight
                this.count = growCycles //done growing
                this.radius = popRadius / Math.pow(this.shrink(), cycles) //pops after that many cycles
                who.endCycle = 0
                const kick = Vector.mult(Vector.normalise(Vector.sub(this.position, who.contact)), 2) //the bubble it swallowed pushes it from that side
                this.jiggle.vx += kick.x
                this.jiggle.vy += kick.y
            },
            beforeDmg(who) {
                if (!this.target && who.alive && !who.isInvulnerable) {
                    this.target = who;
                    this.velocity = { x: 0, y: 0 }
                    this.jiggle = { x: 0, y: 0, vx: 0, vy: 0, lastVx: who.velocity.x, lastVy: who.velocity.y }
                    if (tech.nanoparticles) {
                        if (tech.nanoparticles === 1) {
                            if (Math.random() < 0.45) b.explosion(this.position, 115 + 60 * Math.random());
                        } else if (tech.nanoparticles === 2) {
                            if (Math.random() < 0.3) b.isoWave360Solo(this.position, 50 * Math.sqrt(tech.bulletsLastLonger))
                        } else if (tech.nanoparticles === 3) {
                            mobs.statusSlow(this.target, 300)
                        } else if (tech.nanoparticles === 4) {
                            m.addEnergy(0.13)
                        } else if (tech.nanoparticles === 5) {
                            if (Math.random() < 0.5) mobs.statusDoT(this.target, 2, tech.isLongRadiation ? 715392000 : 180) // one tick every 30 cycles
                        } else if (tech.nanoparticles === 8) {
                            const relative = Vector.rotate(Vector.sub(this.contact, who.position), -who.angle) //stuck bubbles sit at the mob's center, so the laser fires out from where it hit
                            if (Math.random() < 0.33) simulation.ephemera.push({
                                isProjectile: true,
                                count: 120, //cycles before it self removes
                                cleared: level.levelsCleared,
                                do() {
                                    this.count--
                                    if (this.count < 0 || this.cleared !== level.levelsCleared || !who.alive) {
                                        simulation.removeEphemera(this)
                                        return
                                    }
                                    const where = Vector.add(who.position, Vector.rotate(relative, who.angle))
                                    const sub = Vector.normalise(Vector.sub(where, who.position))
                                    const end = Vector.add(where, Vector.mult(sub, 4000))
                                    b.laser(Vector.add(where, Vector.mult(sub, 10)), end, 1.85 * tech.laserDamage);
                                },
                            })
                        }
                    }
                }
            },
            move() { //move like a matter.js body, which scales force / mass by delta squared, returns the map near it
                const deltaSquared = simulation.delta * simulation.delta
                this.velocity = {
                    x: this.velocity.x * (1 - this.frictionAir) + this.force.x / this.mass * deltaSquared,
                    y: this.velocity.y * (1 - this.frictionAir) + this.force.y / this.mass * deltaSquared
                }
                //bounce softly off the map instead of sinking in like foam, so floating bubbles gather under ceilings
                //check where its leading edge goes along each axis, bubbles already inside the map just drift like foam
                const size = this.size()
                const near = Matter.Query.region(map, { //only the map near where it's going, so the map checks are cheap
                    min: { x: this.position.x + Math.min(0, this.velocity.x) - size, y: this.position.y + Math.min(0, this.velocity.y) - size },
                    max: { x: this.position.x + Math.max(0, this.velocity.x) + size, y: this.position.y + Math.max(0, this.velocity.y) + size }
                })
                if (near.length) {
                    const isHitX = Matter.Query.point(near, { x: this.position.x + this.velocity.x + Math.sign(this.velocity.x) * size, y: this.position.y }).length > 0
                    const isHitY = Matter.Query.point(near, { x: this.position.x, y: this.position.y + this.velocity.y + Math.sign(this.velocity.y) * size }).length > 0
                    if ((isHitX || isHitY) && !Matter.Query.point(near, this.position).length) {
                        this.velocity = {
                            x: this.velocity.x * (isHitX ? -0.4 : 0.97), //bounce back with 0.4x speed, or slide along the surface
                            y: this.velocity.y * (isHitY ? -0.4 : 0.97)
                        }
                    }
                }
                this.position = Vector.add(this.position, this.velocity)
                return near
            },
            collide() { //stick to the first mob it touches, or merge into the bubble on it, like foam colliding with a mob in engine.js
                const size = this.size()
                for (let i = 0, len = mob.length; i < len; i++) {
                    const who = mob[i]
                    if (!who.alive || !who.damageReduction || who.isInvulnerable || !Matter.Detector.canCollide(this.collisionFilter, who.collisionFilter)) continue
                    let contact = null
                    const host = bubbles.stuck.get(who)
                    if (host) { //the mob's bubble covers the mob, so touching it is enough to merge
                        const radius = host.size()
                        const sub = Vector.sub(this.position, who.position)
                        const dist = Vector.magnitude(sub)
                        if (dist < radius + size) contact = dist > 0 ? Vector.add(who.position, Vector.mult(sub, radius / dist)) : { x: who.position.x, y: who.position.y }
                    } else {
                        contact = b.circleContact(this.position, size, who)
                    }
                    if (contact) {
                        this.contact = contact
                        this.beforeDmg(who)
                        if (who.alive) who.foundPlayer();
                        simulation.drawList.push({ //add dmg to draw queue
                            x: contact.x,
                            y: contact.y,
                            radius: Math.log(1.1) * 40 * who.damageReduction + 3, //foam collisions do almost no damage
                            color: simulation.playerDmgColor,
                            time: simulation.drawTime
                        });
                        if (tech.isLessDamageReduction && !who.shield) who.damageReduction *= who.isBoss ? (who.isFinalBoss ? 1.0005 : 1.0025) : 1.05
                        return
                    }
                }
            },
            updateJiggle() { //when the mob speeds up or turns, the bubble's drawn center lags behind and springs back
                const j = this.jiggle
                const v = this.target.velocity
                j.vx = 0.85 * (j.vx - 0.12 * j.x - (v.x - j.lastVx))
                j.vy = 0.85 * (j.vy - 0.12 * j.y - (v.y - j.lastVy))
                j.lastVx = v.x
                j.lastVy = v.y
                j.x += j.vx
                j.y += j.vy
                const maxOffset = 0.2 * this.size()
                const offset = Math.sqrt(j.x * j.x + j.y * j.y)
                if (offset > maxOffset) {
                    j.x *= maxOffset / offset
                    j.y *= maxOffset / offset
                }
            },
            floatAway() { //the mob died, so its bubble floats away at the same size, with the damage and time it had left
                const dead = this.target
                this.drawScale = bubbles.mergedRadius(dead, this.weight) / this.radius
                this.collisionFilter.mask = cat.mob
                this.velocity = { x: dead.velocity.x, y: dead.velocity.y }
                if (tech.isSpawnBulletsOnDeath && !dead.isMobBullet) {
                    let targets = []
                    for (let i = 0, len = mob.length; i < len; i++) {
                        const dist = Vector.magnitudeSquared(Vector.sub(this.position, mob[i].position));
                        if (dist < 1000000 && !mob[i].isInvulnerable) targets.push(mob[i])
                    }
                    const radius = Math.min(this.radius * 0.5, 9)
                    for (let j = 0; j < this.weight; j++) { //each bubble that merged into it spawns its own, like foam
                        const count = b.shotCount()
                        if (count >= 180) break
                        const len = (count < 80 ? 2 : 1) * (tech.isMobDeathRepeat ? 2 : 1) //double beta decay doubles necrophage
                        for (let i = 0; i < len; i++) {
                            if (targets.length - i > 0) {
                                const index = Math.floor(Math.random() * targets.length)
                                const speed = 6 + 6 * Math.random()
                                const velocity = Vector.mult(Vector.normalise(Vector.sub(targets[index].position, this.position)), speed)
                                b.bubble(this.position, Vector.rotate(velocity, 0.5 * (Math.random() - 0.5)), radius)
                            } else {
                                b.bubble(this.position, Vector.rotate({ x: 15 + 10 * Math.random(), y: 0 }, 2 * Math.PI * Math.random()), radius)
                            }
                        }
                    }
                }
                this.target = null
            },
            do() {
                let near = map //the map pieces near it, found while it moves
                if (!this.target) { //move and collide first, like foam does in Engine.update before b.bulletDo()
                    near = this.move()
                    this.collide()
                }
                this.force = { x: 0, y: 0 } //forces only last one cycle
                if (this.count < growCycles) {
                    this.count++
                    this.radius *= growRate;
                } else {
                    this.radius *= this.shrink();
                    if (this.radius < popRadius) {
                        this.endCycle = 0;
                    } else if (tech.isFoamAerosol) {
                        b.foamSlowPlayer(this, this.size())
                    }
                }
                if (this.target && this.target.alive) { //if stuck to a target
                    const host = bubbles.stuck.get(this.target)
                    if (host && host !== this && host.endCycle >= simulation.cycle) { //the mob already has a bubble
                        if (this.endCycle >= simulation.cycle) host.absorb(this) //unless this one popped or exploded this cycle
                        return
                    }
                    bubbles.stuck.set(this.target, this)
                    if (tech.isFoamAdhesive) b.foamAdhesion(this.target);
                    this.position = { x: this.target.position.x, y: this.target.position.y }
                    this.updateJiggle()
                    //each bubble merged into it slows the mob
                    const slow = this.target.isBoss ? 0.975 : 0.94
                    const minSpeed = this.target.isBoss ? 6.5 : 2.5
                    for (let i = 0; i < this.weight && this.target.speed > minSpeed; i++) Matter.Body.setVelocity(this.target, Vector.mult(this.target.velocity, slow))
                    Matter.Body.setAngularVelocity(this.target, this.target.angularVelocity * Math.pow(0.9, this.weight));
                    if (this.target.isShielded) {
                        this.target.damage(this.damage, true, this.position); //shield damage bypass
                        this.radius *= Math.pow(1 - 0.004 / tech.bulletsLastLonger / (tech.isFoamAerosol ? 3.25 : 1), tech.isFoamAdhesive ? 0.5 : 1) //shrink if mob is shielded
                    } else {
                        this.target.damage(this.damage);
                    }
                } else if (this.target !== null) {
                    this.floatAway()
                } else if (Matter.Query.point(near, this.position).length > 0) { //slow when inside the map
                    this.velocity = Vector.mult(this.velocity, 0.87)
                    this.radius *= tech.isFoamAdhesive ? Math.sqrt(0.97) : 0.97
                } else if (Matter.Query.point(body, this.position).length > 0) { //slow when touching blocks
                    this.velocity = Vector.mult(this.velocity, 0.94)
                    this.radius *= tech.isFoamAdhesive ? Math.sqrt(0.99) : 0.99
                } else {
                    //gravity like foam, aerogel makes it float, bigger bubbles float or sink faster
                    //small bubbles (size 30 or less) get 0.7x as much, big ones (60 or more) the full amount
                    if (!tech.isFoamAerosol || tech.isFastFoam) {
                        const size = this.size()
                        this.force.y += this.mass * tech.foamGravity * Math.sqrt(size / 20) * Math.min(1, Math.max(0.7, 0.4 + size / 100));
                    }
                    if (tech.isFoamAttract) {
                        for (let i = 0, len = mob.length; i < len; i++) {
                            const range = Vector.magnitude(Vector.sub(mob[i].position, this.position))
                            if (
                                !mob[i].isBadTarget &&
                                mob[i].alive &&
                                !mob[i].isInvulnerable &&
                                range < 500 &&
                                !Matter.Query.rayAny(map, this.position, mob[i].position)
                            ) {
                                const mag = 0.001 * Math.min(1, 200 / range) * (tech.isFoamAerosol ? 0.5 : 1)
                                this.force = Vector.mult(Vector.normalise(Vector.sub(mob[i].position, this.position)), this.mass * mag)
                                this.velocity = Vector.mult(this.velocity, 0.98)
                                break
                            }
                        }
                    }
                }
                if (this.nextPortCycle < simulation.cycle) { //teleport around if you have tech.isBulletTeleport
                    this.nextPortCycle = simulation.cycle + this.portFrequency
                    const range = 13 * Math.sqrt(this.radius) * Math.random()
                    this.position = Vector.add(this.position, Vector.rotate({
                        x: range,
                        y: 0
                    }, 2 * Math.PI * Math.random()))
                }
                this.wobble += 0.6 / Math.sqrt(this.size()) //bigger bubbles wobble slower
            }
        }
        if (tech.isBulletTeleport) me.nextPortCycle = simulation.cycle + me.portFrequency
        bubbles.list.push(me)
        return me
    },
    targetedBlock(who, speed = 50 - Math.min(20, who.mass * 2), range = 1600) {
        let closestMob, dist
        for (let i = 0, len = mob.length; i < len; i++) {
            if (who !== mob[i] && !mob[i].isBadTarget && !mob[i].isInvulnerable) {
                dist = Vector.magnitude(Vector.sub(who.position, mob[i].position));
                if (dist < range && !Matter.Query.rayAny(map, who.position, mob[i].position)) { //&& Matter.Query.ray(body, position, mob[i].position).length === 0
                    closestMob = mob[i]
                    range = dist
                }
            }
        }
        if (closestMob) {
            const where = Vector.add(closestMob.position, Vector.mult(closestMob.velocity, dist / 60))
            const velocity = Vector.mult(Vector.normalise(Vector.sub(where, who.position)), speed)
            velocity.y -= Math.abs(who.position.x - closestMob.position.x) / 150; //gives an arc, but not a good one
            Matter.Body.setVelocity(who, velocity);
            if (tech.isBlockAttract) b.magnetizeBlock(who)
        }
    },
    magnetizeBlock(block) { //remanence tech: a launched block curves toward mobs for 1 second
        const isAttracted = block.attractCycle > simulation.cycle
        block.attractCycle = simulation.cycle + 60
        if (isAttracted) return //already curving, it just lasts longer now
        simulation.ephemera.push({
            do() {
                if (!tech.isBlockAttract || block.attractCycle <= simulation.cycle || (m.isHolding && block === m.holdingTarget) || block.isStatic || !body.includes(block)) {
                    block.attractCycle = 0
                    simulation.removeEphemera(this)
                } else if (!m.isTimeDilated) {
                    b.attractToMob(block, 1000, 600, false)
                }
            }
        })
    },
    targetedNail(position, num = 1, speed = 40 + 10 * Math.random(), range = 1200, damage = 1.4, ignoreBody = null, shoot = velocity => b.nail(position, velocity, damage)) {
        let shotsFired = 0
        const targets = [] //target nearby mobs
        const blocks = ignoreBody ? body.filter(who => who !== ignoreBody) : body
        for (let i = 0, len = mob.length; i < len; i++) {
            const dist = Vector.magnitude(Vector.sub(position, mob[i].position));
            if (
                dist < range + mob[i].radius &&
                !mob[i].isBadTarget && //|| mob[i].isMobBullet
                !Matter.Query.rayAny(map, position, mob[i].position) &&
                !Matter.Query.rayAny(blocks, position, mob[i].position) &&
                !mob[i].isInvulnerable
            ) {
                targets.push(Vector.add(mob[i].position, Vector.mult(mob[i].velocity, dist / 60))) //predict where the mob will be in a few cycles
            }
        }
        for (let i = 0; i < num; i++) {
            if (targets.length > 0) { // aim near a random target in array
                const index = Math.floor(Math.random() * targets.length)
                const SPREAD = 150 / targets.length
                const WHERE = {
                    x: targets[index].x + SPREAD * (Math.random() - 0.5),
                    y: targets[index].y + SPREAD * (Math.random() - 0.5)
                }
                shoot(Vector.mult(Vector.normalise(Vector.sub(WHERE, position)), speed))
                shotsFired++
            } else { // aim in random direction
                const ANGLE = 2 * Math.PI * Math.random()
                shoot({
                    x: speed * Math.cos(ANGLE),
                    y: speed * Math.sin(ANGLE)
                })
                shotsFired++
            }
        }
        return shotsFired
    },
    crit(mob, bullet) {
        if (!mob.shield && Vector.dot(Vector.normalise(Vector.sub(mob.position, bullet.position)), Vector.normalise(bullet.velocity)) > 0.999 - 1 / mob.radius) {
            if (mob.isFinalBoss && !(Vector.dot(Vector.normalise(Vector.sub(mob.position, bullet.position)), Vector.normalise(bullet.velocity)) > 0.999999)) return
            const angle = Math.atan2(bullet.velocity.y, bullet.velocity.x);
            let cycle = () => { //makes this run after damage
                if (mob.health < 0.5 && mob.damageReduction > 0 && mob.alive) {
                    const vertices = mob.vertices.map(v => ({ x: v.x, y: v.y }));
                    const pos = { x: mob.position.x, y: mob.position.y };
                    const radius = mob.radius;
                    const stroke = mob.stroke && mob.stroke !== "transparent" ? mob.stroke : "#000";
                    mob.damage(Infinity);
                    if (mob.alive || mob.drawBody) return; //drawBody means its hitbox isn't what it looks like

                    const dir = { x: Math.cos(angle), y: Math.sin(angle) };
                    const perp = { x: -dir.y, y: dir.x };
                    const sides = vertices.map(v => {
                        const s = (v.x - pos.x) * perp.x + (v.y - pos.y) * perp.y;
                        return s === 0 ? 1e-6 : s;
                    });
                    let pLR = null;
                    let pRL = null;
                    let crossings = 0;
                    for (let i = 0; i < vertices.length; i++) {
                        const j = (i + 1) % vertices.length;
                        const sa = sides[i];
                        const sb = sides[j];
                        if ((sa > 0 && sb < 0) || (sa < 0 && sb > 0)) {
                            const t = sa / (sa - sb);
                            const p = {
                                x: vertices[i].x + t * (vertices[j].x - vertices[i].x),
                                y: vertices[i].y + t * (vertices[j].y - vertices[i].y)
                            };
                            if (sa > 0) pLR = p;
                            else pRL = p;
                            crossings++;
                        }
                    }

                    let leftPoly = null;
                    let rightPoly = null;
                    if (crossings === 2) {
                        leftPoly = [];
                        rightPoly = [];
                        for (let i = 0; i < vertices.length; i++) {
                            const j = (i + 1) % vertices.length;
                            const sa = sides[i];
                            const sb = sides[j];
                            if (sa > 0) {
                                leftPoly.push(vertices[i]);
                                if (sb < 0) {
                                    leftPoly.push(pLR);
                                    rightPoly.push(pLR);
                                }
                            } else {
                                rightPoly.push(vertices[i]);
                                if (sb > 0) {
                                    rightPoly.push(pRL);
                                    leftPoly.push(pRL);
                                }
                            }
                        }
                    }

                    const gap = Math.min(5, Math.max(2, radius * 0.12));
                    simulation.ephemera.push({
                        name: "stress concentration",
                        startCycle: simulation.cycle,
                        duration: 90,
                        onLevel: level.onLevel,
                        do() {
                            const age = simulation.cycle - this.startCycle;
                            if (age > this.duration || !m.alive || level.onLevel !== this.onLevel) {
                                simulation.removeEphemera(this);
                                return;
                            }
                            if (simulation.isTimeSkipping) return;
                            const alpha = Math.pow(1 - age / this.duration, 1.4);

                            ctx.save();
                            ctx.lineJoin = "miter";
                            ctx.lineWidth = 1.25;
                            ctx.globalAlpha = alpha * 0.85;
                            ctx.strokeStyle = stroke;
                            const drawPoly = (poly, ox, oy) => {
                                ctx.beginPath();
                                ctx.moveTo(poly[0].x + ox, poly[0].y + oy);
                                for (let i = 1; i < poly.length; i++) ctx.lineTo(poly[i].x + ox, poly[i].y + oy);
                                ctx.closePath();
                                ctx.stroke();
                            };

                            if (leftPoly && rightPoly) {
                                drawPoly(leftPoly, perp.x * gap, perp.y * gap);
                                drawPoly(rightPoly, -perp.x * gap, -perp.y * gap);
                            } else if (vertices.length >= 3) {
                                drawPoly(vertices, 0, 0);
                                ctx.beginPath();
                                ctx.moveTo(pos.x - dir.x * radius, pos.y - dir.y * radius);
                                ctx.lineTo(pos.x + dir.x * radius, pos.y + dir.y * radius);
                                ctx.stroke();
                            }
                            ctx.restore();
                        }
                    });
                }
            }
            const onLevel = level.onLevel;
            simulation.ephemera.push({
                name: "stress concentration check",
                onLevel,
                do() {
                    simulation.removeEphemera(this);
                    if (level.onLevel === this.onLevel) cycle();
                }
            });
        }
    },
    incendiaryFlea(flea, radius) { //fleas explode on their last hit, when they have less than 15% of their life left
        flea.isIncendiary = true
        flea.fleaRadius = radius
        const life = flea.endCycle - simulation.cycle
        const beforeDmg = flea.beforeDmg
        flea.beforeDmg = function (who) {
            const isDamagingHit = !who.isInvulnerable && this.dmg !== 0
            beforeDmg.call(this, who)
            if (isDamagingHit && this.endCycle !== 0 && this.endCycle - simulation.cycle < 0.15 * life) {
                b.explosion(this.position, 270 + 18 * radius); //bigger fleas make bigger explosions
                this.endCycle = 0
            }
        }
    },
    incendiaryWorm(worm) { //worms explode on contact
        worm.isIncendiary = true
        const beforeDmg = worm.beforeDmg
        worm.beforeDmg = function (who) {
            if (!who.isInvulnerable && !this.hasExploded) {
                this.hasExploded = true
                b.explosion(this.position, 154 + 21 * this.wormSize); //bigger worms make bigger explosions
            }
            beforeDmg.call(this, who)
        }
    },
    attractToMob(who, range = 600, turnRadius = 850, alignAngle = true) {
        const vx = who.velocity.x
        const vy = who.velocity.y
        const speed = Math.hypot(vx, vy)
        if (speed < 10) return
        const range2 = range * range
        const cosCone = 0.42 // ~65 degrees forward cone
        let bestScore = Infinity
        let bestAngle = 0
        for (let i = 0, len = mob.length; i < len; i++) {
            const target = mob[i]
            if (!target.alive || target.isBadTarget || target.isInvulnerable || target.isMobBullet || target.shield) continue
            if (who.immuneList && who.immuneList.includes(target.id)) continue
            const dx = target.position.x - who.position.x
            const dy = target.position.y - who.position.y
            const d2 = dx * dx + dy * dy
            if (d2 > range2 || d2 < 1) continue
            const d = Math.sqrt(d2)
            const dot = (vx * dx + vy * dy) / (speed * d)
            if (dot < cosCone) continue
            const score = d * (2 - dot) //prefer closer mobs that are more directly ahead
            if (score < bestScore) {
                bestScore = score
                const cross = (vx * dy - vy * dx) / (speed * d)
                bestAngle = Math.atan2(cross, dot)
            }
        }
        if (bestScore === Infinity) return
        const maxTurn = Math.min(0.11, speed / turnRadius)
        const turn = Math.max(-maxTurn, Math.min(maxTurn, bestAngle))
        const cos = Math.cos(turn)
        const sin = Math.sin(turn)
        const nvx = vx * cos - vy * sin
        const nvy = vx * sin + vy * cos
        Matter.Body.setVelocity(who, { x: nvx, y: nvy })
        if (alignAngle) {
            Matter.Body.setAngle(who, Math.atan2(nvy, nvx))
            Matter.Body.setAngularVelocity(who, 0)
        }
    },
    incendiaryNail(nail, radius, cycles) { //nails explode after hitting mobs, map, or at the end of a shorter range
        nail.endCycle = simulation.cycle + cycles * (0.7 + 0.6 * Math.random()) * tech.bulletsLastLonger
        nail.onEnd = function () {
            b.explosion(this.position, radius + 20 * (Math.random() - 0.5));
        }
        const beforeDmg = nail.beforeDmg
        nail.beforeDmg = function (who) {
            beforeDmg.call(this, who)
            this.endCycle = 0 //bullet ends cycle after hitting a mob and triggers explosion
        }
        nail.do = function () {
            if (tech.isNailAttract) b.attractToMob(this)
            if (Matter.Query.collides(this, map).length) this.endCycle = 0 //bullet ends cycle after hitting the map and triggers explosion
        }
    },
    nail(pos, velocity, dmg = 1) {
        dmg *= tech.bulletSize
        const me = bullet.length;
        bullet[me] = Bodies.rectangle(pos.x, pos.y, 25 * tech.bulletSize, 2 * tech.bulletSize, b.fireAttributes(Math.atan2(velocity.y, velocity.x)));
        Matter.Body.setVelocity(bullet[me], velocity);
        Composite.add(engine.world, bullet[me]); //add bullet to world
        bullet[me].endCycle = simulation.cycle + 80 + 18 * Math.random();
        bullet[me].dmg = tech.isIrradiated ? 0 : dmg
        bullet[me].beforeDmg = function (who) { //beforeDmg is rewritten with ice crystal tech
            if (tech.isIrradiated) mobs.statusDoT(who, dmg * 0.44, tech.isLongRadiation ? 715392000 : 180) // one tick every 30 cycles
            if (tech.isNailCrit) { //makes bullet do explosive damage if it hits center
                if (!who.shield && Vector.dot(Vector.normalise(Vector.sub(who.position, this.position)), Vector.normalise(this.velocity)) > 0.97 - 1 / who.radius) {
                    b.explosion(this.position, 80 + 90 * (b.activeGun === 0) + 30 * Math.random()); //larger explosions for human aimed nail gun, smaller for auto aimed sources, like bots, and mine
                }
            }
            this.ricochet(who)
        };
        bullet[me].ricochet = function (who) { //use for normal nails, and ice crystal nails
            if (tech.isRicochet) {
                const targets = [] //target nearby mobs
                for (let i = 0, len = mob.length; i < len; i++) {
                    const dist = Vector.magnitude(Vector.sub(this.position, mob[i].position));
                    if (
                        mob[i] !== who &&
                        dist < 2500 + mob[i].radius &&
                        !mob[i].isBadTarget && //|| mob[i].isMobBullet
                        !mob[i].isInvulnerable &&
                        !Matter.Query.rayAny(body, this.position, mob[i].position) &&
                        !Matter.Query.rayAny(map, this.position, mob[i].position)
                    ) {
                        targets.push(Vector.add(mob[i].position, Vector.mult(mob[i].velocity, dist / 60))) //predict where the mob will be in a few cycles
                    }
                }
                if (targets.length > 0) { // aim near a random target in array
                    const index = Math.floor(Math.random() * targets.length)
                    Matter.Body.setVelocity(this, Vector.mult(Vector.normalise(Vector.sub(targets[index], this.position)), 45));
                    Matter.Body.setAngle(this, Math.atan2(this.velocity.y, this.velocity.x))
                    Matter.Body.setAngularVelocity(this, 0);
                }
                this.dmg += 2
            }
        }
        if (tech.isNailAttract) {
            bullet[me].do = function () {
                b.attractToMob(this)
            };
        } else {
            bullet[me].do = function () { };
        }
    },
    followingNeedleSlot() { //first free hover slot, and how many needles are hovering
        const occupied = new Set();
        for (const shot of bullet) if (shot.isFollowingNeedle) occupied.add(shot.needleSlot);
        let slot = 0;
        while (occupied.has(slot)) slot++;
        return { slot, count: occupied.size };
    },
    followingNeedle(range = 1600, slot = b.followingNeedleSlot().slot) {
        // Stable center/left/right slots, with another fan every nine needles.
        const row = Math.floor(slot / 9);
        const index = slot % 9;
        const side = index === 0 ? 0 : Math.ceil(index / 2) * (index % 2 ? -1 : 1);
        const angle = -Math.PI / 2 + side * 0.27;
        const radius = 100 + row * 55;
        const offset = { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
        const shot = b.needle(angle);
        const needleDo = shot.do;
        const lifetime = shot.endCycle - simulation.cycle;
        const mask = shot.collisionFilter.mask;
        const damage = shot.dmg;
        shot.needleSlot = slot;
        shot.isFollowingNeedle = true;
        shot.endCycle = Infinity;
        shot.dmg = 0;
        shot.collisionFilter.mask = 0;
        Matter.Body.setStatic(shot, true);
        shot.followPlayer = function () {
            const hover = 5 * Math.sin(simulation.cycle * 2 * Math.PI / 150 + slot * 0.6);
            Matter.Body.setPosition(this, { x: m.pos.x + offset.x, y: m.pos.y + offset.y + hover });
            Matter.Body.setAngle(this, m.angle);
        };
        shot.followPlayer();
        shot.nextNeedleCheck = simulation.cycle + 15 + Math.floor(15 * Math.random());
        shot.do = function () {
            if (!m.alive) {
                this.onEnd = function () { } //don't explode hovering incendiary needles
                this.endCycle = 0;
                return;
            }
            this.followPlayer();
            if (simulation.cycle < this.nextNeedleCheck) return;
            this.nextNeedleCheck = simulation.cycle + 12 + Math.floor(7 * Math.random());
            let target = null;
            let distance2 = range * range;
            let bestScore = range - 4 * 50;
            for (const who of mob) {
                if (!who.alive || who.isBadTarget || who.isInvulnerable || who.isMobBullet) continue;
                const dx = who.position.x - this.position.x;
                const dy = who.position.y - this.position.y;
                const d2 = dx * dx + dy * dy;
                if (d2 >= range * range) continue;
                const score = Math.sqrt(d2) - 4 * who.radius + 10 * who.speed;
                if (score >= bestScore) continue;
                if (Matter.Query.rayAny(map, this.position, who.position) || Matter.Query.rayAny(body, this.position, who.position)) continue;
                target = who;
                bestScore = score;
                distance2 = d2;
            }
            if (!target) return;
            const speed = 90;
            const travelCycles = Math.sqrt(distance2) / speed;
            const direction = Math.atan2(
                target.position.y + target.velocity.y * travelCycles - this.position.y,
                target.position.x + target.velocity.x * travelCycles - this.position.x
            );
            Matter.Body.setStatic(this, false);
            Matter.Body.setAngle(this, direction);
            Matter.Body.setAngularVelocity(this, 0);
            Matter.Body.setVelocity(this, { x: speed * Math.cos(direction), y: speed * Math.sin(direction) });
            this.collisionFilter.mask = mask;
            this.dmg = damage;
            this.endCycle = simulation.cycle + lifetime;
            this.isFollowingNeedle = false;
            this.do = needleDo;
            this.from = { x: this.position.x, y: this.position.y };
            delete this.followPlayer;
            simulation.ephemera.push({
                name: "needle trail",
                shot: this,
                x: this.position.x,
                y: this.position.y,
                startCycle: simulation.cycle,
                onLevel: level.onLevel,
                do() {
                    const age = simulation.cycle - this.startCycle;
                    if (age > 4 || !m.alive || level.onLevel !== this.onLevel) {
                        simulation.removeEphemera(this);
                        return;
                    }
                    if (age === 0 || simulation.isTimeSkipping) return;
                    ctx.save();
                    ctx.beginPath();
                    ctx.moveTo(this.x, this.y);
                    ctx.lineTo(this.shot.position.x, this.shot.position.y);
                    ctx.strokeStyle = "rgb(0, 0, 0)";
                    ctx.lineWidth = 1;
                    ctx.stroke();
                    ctx.restore();
                }
            });
        };
        return shot;
    },
    needleSink(needle) { //needles don't collide with the map, so if one went into it since last cycle put it back with only its tip in, returns true if it's in the map
        const { position, from } = needle
        const isMoved = Math.hypot(position.x - from.x, position.y - from.y) > 5 + 1.2 * needle.speed //like by a portal
        const half = Vector.mult(Vector.sub(needle.vertices[1], needle.vertices[0]), 0.5) //also works for enlarged mine needles
        const tail = Vector.sub(isMoved ? position : from, half)
        const tip = Vector.add(position, half)
        from.x = position.x
        from.y = position.y
        if (!Matter.Query.rayAny(map, tail, tip)) return false
        if (Matter.Query.point(map, tail).length) { //it started inside
            if (!Matter.Query.point(map, tip).length) {
                const exit = vertexCollision(tip, tail, [map]) //exposed part is from the wall face to the tip
                needle.mapFrom = exit.who ? { x: exit.x, y: exit.y } : null
                needle.mapHit = exit.who ? { x: tip.x, y: tip.y } : null
            } else {
                needle.mapFrom = needle.mapHit = null
            }
            return true
        }
        const hit = vertexCollision(tail, tip, [map])
        if (hit.who) {
            needle.mapFrom = null
            needle.mapHit = { x: hit.x, y: hit.y }
            Matter.Body.setPosition(needle, Vector.sub(hit, Vector.mult(half, 0.7 * (1 - Math.random()))))
        }
        return true
    },
    needle(angle = m.angle, where = null, speed = 90) {
        const me = bullet.length;
        const x = where ? where.x : m.pos.x + 40 * Math.cos(m.angle)
        const y = where ? where.y : m.pos.y + 40 * Math.sin(m.angle)
        bullet[me] = Bodies.rectangle(x, y, 75 * tech.bulletSize, 0.75 * tech.bulletSize, b.fireAttributes(angle));
        Matter.Body.setDensity(bullet[me], 0.00001); //0.001 is normal
        bullet[me].immuneList = []
        bullet[me].dmg = 6
        bullet[me].from = { x, y } //where it was last cycle
        const hitMobs = (needle, whom, stuck = false) => {
            for (let i = 0, len = whom.length; i < len; i++) {
                const who = whom[i].bodyA === needle ? whom[i].bodyB : whom[i].bodyA
                if (who && who.mob) {
                    if (stuck) { //the buried tip can extend past a thin wall
                        const [a, , , d] = needle.vertices
                        const from = needle.mapFrom || { x: (a.x + d.x) / 2, y: (a.y + d.y) / 2 }
                        if (!needle.mapHit || !Matter.Query.rayAny([who], from, needle.mapHit, Math.hypot(a.x - d.x, a.y - d.y))) continue
                    }
                    let immune = false
                    for (let j = 0; j < needle.immuneList.length; j++) { //check if this needle has hit this mob already
                        if (needle.immuneList[j] === who.id) {
                            immune = true
                            break
                        }
                    }
                    if (!immune) {
                        if (tech.isNailCrit) {
                            if (!who.shield && Vector.dot(Vector.normalise(Vector.sub(who.position, needle.position)), Vector.normalise(needle.velocity)) > 0.97 - 1 / who.radius) {
                                b.explosion(needle.position, 220 + 50 * Math.random()); //makes bullet do explosive damage at end
                            }
                        } else if (tech.isCritKill) b.crit(who, needle)

                        needle.immuneList.push(who.id) //remember that this needle has hit this mob once already
                        let dmg = needle.dmg * tech.bulletSize
                        if (tech.isIrradiated) {
                            mobs.statusDoT(who, 2 * tech.bulletSize, tech.isLongRadiation ? 715392000 : 180, tech.isShieldPierce) // one tick every 30 cycles
                            dmg *= 0.25
                        }
                        if (tech.isCrit && who.isStunned) dmg *= 4
                        who.damage(dmg, tech.isShieldPierce, needle.position);
                        if (needle.isIceNeedle) mobs.statusSlow(who, b.guns[0].iceFreezeTime())
                        if (who.alive) who.foundPlayer();
                        if (who.damageReduction) {
                            simulation.drawList.push({ //add dmg to draw queue
                                x: needle.position.x,
                                y: needle.position.y,
                                radius: Math.log(dmg + 1.1) * 40 * who.damageReduction + 3,
                                color: simulation.playerDmgColor,
                                time: simulation.drawTime
                            });
                        }
                        if (tech.isNeedleSplit && !needle.isDelaminated && !who.shield && !who.isMobBullet && b.shotCount() < 300) {
                            needle.isDelaminated = true
                            const dir = Math.atan2(needle.velocity.y, needle.velocity.x)
                            const currentSpeed = Math.hypot(needle.velocity.x, needle.velocity.y)
                            const spread = Math.PI / 18 // 10 degrees
                            for (const offset of [-2 * spread, -spread, spread, 2 * spread]) {
                                const child = b.needle(dir + offset, needle.position, currentSpeed)
                                child.dmg = needle.dmg
                                child.isDelaminated = true
                                child.immuneList = [...needle.immuneList]
                                if (needle.isIceNeedle) child.isIceNeedle = true
                            }
                        }
                    }
                }
            }
        }
        if (tech.isNeedleTunnel) {
            bullet[me].dmg *= 1.2
            bullet[me].endCycle = simulation.cycle + 300;
            bullet[me].collisionFilter.mask = tech.isShieldPierce ? 0 : cat.mobShield
            // bullet[me].turnRate = 0.005 * (Math.random() - 0.5)
            bullet[me].isInMap = false
            bullet[me].do = function () {
                const whom = Matter.Query.collides(this, mob)
                if (whom.length && this.speed > 20) { //if touching a mob
                    hitMobs(this, whom)
                } else if (Matter.Query.collides(this, map).length) { //penetrate walls
                    if (!this.isInMap) { //turn after entering the map, but only turn once
                        this.isInMap = true
                        Matter.Body.setVelocity(this, Vector.rotate(this.velocity, 0.25 * (Math.random() - 0.5)));
                        Matter.Body.setAngle(this, Math.atan2(this.velocity.y, this.velocity.x))
                    }
                    Matter.Body.setPosition(this, Vector.add(this.position, Vector.mult(this.velocity, -0.98))) //move back 1/2 your velocity = moving at 1/2 speed
                } else if (Matter.Query.collides(this, body).length) { //penetrate blocks
                    Matter.Body.setAngularVelocity(this, 0)
                    Matter.Body.setPosition(this, Vector.add(this.position, Vector.mult(this.velocity, -0.94))) //move back 1/2 your velocity = moving at 1/2 speed
                } else if (this.speed < 30) {
                    this.force.y += this.mass * 0.001; //no gravity until it slows down to improve aiming
                }
                if (tech.isNailAttract) b.attractToMob(this)
            };
        } else {
            bullet[me].endCycle = simulation.cycle + 100;
            bullet[me].collisionFilter.mask = tech.isShieldPierce ? cat.body : cat.body | cat.mobShield
            bullet[me].do = function () {
                this.isInMap = b.needleSink(this) //before mobs, so it doesn't hit one on the far side of a wall
                const whom = Matter.Query.collides(this, mob)
                if (whom.length && this.speed > 20) hitMobs(this, whom, this.isInMap)
                if (this.isInMap) { //stick in walls
                    this.collisionFilter.mask = 0;
                    Matter.Body.setAngularVelocity(this, 0)
                    Matter.Body.setVelocity(this, {
                        x: 0,
                        y: 0
                    });
                    this.do = function () {
                        if (!Matter.Query.collides(this, map).length) this.force.y += this.mass * 0.001;
                    }
                    if (tech.isNeedleIce) {
                        b.iceIX(5 + 5 * Math.random(), 2 * Math.PI * Math.random(), this.position) // iceIX(speed = 0, dir = m.angle + Math.PI * 2 * Math.random(), where = { x: m.pos.x + 30 * Math.cos(m.angle), y: m.pos.y + 30 * Math.sin(m.angle) }) {
                        if (0.5 < Math.random()) b.iceIX(5 + 5 * Math.random(), 2 * Math.PI * Math.random(), this.position)
                    }
                } else if (!whom.length && this.speed < 30) {
                    this.force.y += this.mass * 0.001; //no gravity until it slows down to improve aiming
                }
                if (tech.isNailAttract) b.attractToMob(this)
            };
        }
        if (tech.isIncendiary) { //needles explode after hitting mobs, map, or at the end of a shorter range
            bullet[me].endCycle = simulation.cycle + 20 * (0.7 + 0.6 * Math.random()) * tech.bulletsLastLonger
            bullet[me].onEnd = function () {
                b.explosion(this.position, 130 + 20 * (Math.random() - 0.5));
            }
            bullet[me].beforeDmg = function () {
                this.endCycle = 0 //hitting a mob shield triggers explosion
            }
            const needleDo = bullet[me].do
            bullet[me].do = function () {
                const hits = this.immuneList.length
                needleDo.call(this)
                if (this.immuneList.length > hits || (!tech.isNeedleTunnel && this.isInMap)) this.endCycle = 0 //nanowires still tunnel through the map
            }
        }
        Matter.Body.setVelocity(bullet[me], {
            x: (where ? 0 : 0.5 * player.velocity.x) + speed * Math.cos(angle),
            y: (where ? 0 : 0.5 * player.velocity.y) + speed * Math.sin(angle)
        });
        // Matter.Body.setDensity(bullet[me], 0.00001);
        Composite.add(engine.world, bullet[me]); //add bullet to world
        return bullet[me];
    },
    // **************************************************************************************************
    // **************************************************************************************************
    // ********************************         Bots        *********************************************
    // **************************************************************************************************
    // **************************************************************************************************
    totalBots(tempWeight = 0) {
        let total = tech.dynamoBotCount + tech.foamBotCount + tech.soundBotCount + tech.nailBotCount + tech.laserBotCount + tech.boomBotCount + tech.orbitBotCount + tech.plasmaBotCount + tech.missileBotCount
        if (tempWeight) {
            for (let i = 0; i < bullet.length; i++) {
                if (bullet[i].botType && bullet[i].endCycle !== Infinity && bullet[i].endCycle > simulation.cycle) total += tempWeight
            }
        }
        return total
    },
    hasBotUpgrade() {
        return tech.isNailBotUpgrade + tech.isFoamBotUpgrade + tech.isBoomBotUpgrade + tech.isLaserBotUpgrade + tech.isOrbitBotUpgrade + tech.isDynamoBotUpgrade + tech.isSoundBotUpgrade
    },
    isConvertingBots: false,
    convertBotsTo(type) { //tech name, e.g. "dynamo-bot"
        const totalPermanentBots = b.totalBots()
        //remove all bots techs and convert them to the new type so that tech refunds work correctly
        let totalTechToConvert = 0 //count how many tech need to be converted
        for (let i = 0; i < tech.tech.length; i++) {
            if (tech.tech[i].count && tech.tech[i].isBot) {
                totalTechToConvert += tech.tech[i].count
                tech.removeTech(i)
            }
        }
        //remove all bots
        b.zeroBotCount()
        b.clearPermanentBots()
        //Rebuild the same fleet, including bots without a tech to refund.
        b.isConvertingBots = true
        try {
            const botTech = tech.tech.find(t => t.name === type)
            for (let i = 0; i < totalTechToConvert; i++) tech.giveTech(type)
            for (let i = totalTechToConvert; i < totalPermanentBots; i++) botTech.effect()
        } finally {
            b.isConvertingBots = false
        }
        tech.tech.find(t => t.name === "Klemperer rosette").botType = type === "orbital-bot" ? "orbit" : type.replace("-bot", "") //so ejecting it removes the converted bots
    },
    clearPermanentBots() {
        for (let i = 0; i < bullet.length; i++) {
            if (bullet[i].botType && bullet[i].endCycle === Infinity) bullet[i].endCycle = 0 //remove active bots, but don't remove temp bots
        }
    },
    removeBot() {
        if (tech.nailBotCount > 1) {
            tech.nailBotCount--
            return
        }
        if (tech.laserBotCount > 1) {
            tech.laserBotCount--
            return
        }
        if (tech.foamBotCount > 1) {
            tech.foamBotCount--
            return
        }
        if (tech.soundBotCount > 1) {
            tech.soundBotCount--
            return
        }
        if (tech.boomBotCount > 1) {
            tech.boomBotCount--
            return
        }
        if (tech.orbitBotCount > 1) {
            tech.orbitBotCount--
            return
        }
        if (tech.dynamoBotCount > 1) {
            tech.dynamoBotCount--
            return
        }
        if (tech.missileBotCount > 1) {
            tech.missileBotCount--
            return
        }
        if (tech.plasmaBotCount > 1) {
            tech.plasmaBotCount--
            return
        }
    },
    zeroBotCount() { //remove all bots
        tech.dynamoBotCount = 0;
        tech.nailBotCount = 0;
        tech.laserBotCount = 0;
        tech.orbitBotCount = 0;
        tech.foamBotCount = 0;
        tech.soundBotCount = 0;
        tech.boomBotCount = 0;
        tech.plasmaBotCount = 0;
        tech.missileBotCount = 0;
    },
    respawnBots() {
        for (let i = 0; i < tech.dynamoBotCount; i++) b.dynamoBot({
            x: player.position.x + 50 * (Math.random() - 0.5),
            y: player.position.y + 50 * (Math.random() - 0.5)
        }, !level.isSlowBots)
        for (let i = 0; i < tech.laserBotCount; i++) b.laserBot({
            x: player.position.x + 50 * (Math.random() - 0.5),
            y: player.position.y + 50 * (Math.random() - 0.5)
        }, !level.isSlowBots)
        for (let i = 0; i < tech.nailBotCount; i++) b.nailBot({
            x: player.position.x + 50 * (Math.random() - 0.5),
            y: player.position.y + 50 * (Math.random() - 0.5)
        }, !level.isSlowBots)
        for (let i = 0; i < tech.foamBotCount; i++) b.foamBot({
            x: player.position.x + 50 * (Math.random() - 0.5),
            y: player.position.y + 50 * (Math.random() - 0.5)
        }, !level.isSlowBots)
        for (let i = 0; i < tech.soundBotCount; i++) b.soundBot({
            x: player.position.x + 50 * (Math.random() - 0.5),
            y: player.position.y + 50 * (Math.random() - 0.5)
        }, !level.isSlowBots)
        for (let i = 0; i < tech.boomBotCount; i++) b.boomBot({
            x: player.position.x + 50 * (Math.random() - 0.5),
            y: player.position.y + 50 * (Math.random() - 0.5)
        }, !level.isSlowBots)
        for (let i = 0; i < tech.orbitBotCount; i++) b.orbitBot({
            x: player.position.x + 50 * (Math.random() - 0.5),
            y: player.position.y + 50 * (Math.random() - 0.5)
        }, !level.isSlowBots)
        for (let i = 0; i < tech.plasmaBotCount; i++) b.plasmaBot({
            x: player.position.x + 50 * (Math.random() - 0.5),
            y: player.position.y + 50 * (Math.random() - 0.5)
        }, !level.isSlowBots)
        for (let i = 0; i < tech.missileBotCount; i++) b.missileBot({
            x: player.position.x + 50 * (Math.random() - 0.5),
            y: player.position.y + 50 * (Math.random() - 0.5)
        })
        if (tech.isIntangible && m.isCloak) b.setBotsIntangible(true)
    },
    slowBotScale(isKeep) { //stronger slow bots constraint, the slowed bots wait 1.5x longer between attacks or do 1.5x less
        return (!isKeep && level.isSlowBots && simulation.difficultyOptions.isStrongerConstraints) ? 1.5 : 1
    },
    setBotsIntangible(isIntangible) { //boson composite, while cloaked bots pass through blocks and mobs
        for (let i = 0; i < bullet.length; i++) {
            const bot = bullet[i]
            if (!bot.botType) continue
            if (isIntangible) {
                if (bot.tangibleMask === undefined) bot.tangibleMask = bot.collisionFilter.mask
                bot.collisionFilter.mask = bot.tangibleMask & ~(cat.body | cat.mob)
            } else if (bot.tangibleMask !== undefined) {
                bot.collisionFilter.mask = bot.tangibleMask //restore each bot's own mask
                delete bot.tangibleMask
            }
        }
    },
    constructBot(type, where, duration = Infinity) { //new bots only, respawns use the individual constructors
        const make = b[`${type}Bot`]
        const replicate = tech.isBotReplication && !b.isConvertingBots
        if (duration === Infinity) {
            //Random awards spawn at a position and use the previous fleet size for range and collision masks.
            if (where) make(where)
            tech[`${type}BotCount`]++
            if (!where) make()
            if (replicate) {
                tech[`${type}BotCount`]++
                make()
            }
        } else {
            const endCycle = simulation.cycle + duration
            make(where, false)
            bullet[bullet.length - 1].endCycle = endCycle
            if (replicate) {
                make({ x: where.x + 20 * (Math.random() - 0.5), y: where.y + 20 * (Math.random() - 0.5) }, false)
                bullet[bullet.length - 1].endCycle = endCycle
            }
        }
    },
    randomBot(where = player.position, duration = Infinity, isLaser = true) {
        let type
        if (Math.random() < 0.5) { //chance to match bot to your upgrade
            if (tech.isNailBotUpgrade) type = "nail"
            else if (tech.isFoamBotUpgrade) type = "foam"
            else if (tech.isSoundBotUpgrade) type = "sound"
            else if (tech.isBoomBotUpgrade) type = "boom"
            else if (tech.isLaserBotUpgrade) type = "laser"
            else if (tech.isOrbitBotUpgrade) type = "orbit"
            else if (tech.isDynamoBotUpgrade) type = "dynamo"
        }
        if (!type) {
            if (Math.random() < 0.143) type = "sound"
            else if (Math.random() < 0.166 && isLaser) type = "laser"
            else if (Math.random() < 0.2) type = "dynamo"
            else if (Math.random() < 0.25) type = "orbit"
            else if (Math.random() < 0.33) type = "nail"
            else if (Math.random() < 0.5) type = "foam"
            else type = "boom"
        }
        b.constructBot(type, where, duration)
    },
    setDynamoBotDelay() {
        let total = 0
        for (let i = 0; i < bullet.length; i++) {
            if (bullet[i].botType === 'dynamo') total++
        }
        let count = 0
        for (let i = 0; i < bullet.length; i++) {
            if (bullet[i].botType === 'dynamo') {
                count++
                const step = Math.max(60 - 3 * total, 10)
                if (bullet[i].isKeep) {
                    bullet[i].followDelay = (step * count) % 600
                } else {
                    bullet[i].followDelay = Math.floor(step * bullet.length * Math.random()) % 600
                }
            }
        }
    },
    dynamoBot(position = player.position, isKeep = true) {
        const me = bullet.length;
        bullet[me] = Bodies.polygon(position.x, position.y, 5, 10, {
            isUpgraded: tech.isDynamoBotUpgrade,
            botType: "dynamo",
            friction: 0,
            frictionStatic: 0,
            frictionAir: 0.02,
            spin: 0.07 * (Math.random() < 0.5 ? -1 : 1),
            // isStatic: true,
            isKeep: isKeep,
            isSensor: true,
            restitution: 0,
            dmg: 0, // 0.14   //damage done in addition to the damage from momentum
            minDmgSpeed: 0,
            endCycle: Infinity,
            classType: "bullet",
            collisionFilter: {
                category: cat.bullet,
                mask: 0
            },
            beforeDmg() { },
            onEnd() {
                b.setDynamoBotDelay()
            },
            followDelay: 0,
            phase: Math.floor(60 * Math.random()),
            energyScale: 1 / b.slowBotScale(isKeep),
            do() {
                let q
                // if (Vector.magnitude(Vector.sub(this.position, player.position)) < 150) {
                //     ctx.fillStyle = "rgba(0,0,0,0.06)";
                //     ctx.beginPath();
                //     ctx.arc(this.position.x, this.position.y, 150, 0, 2 * Math.PI);
                //     ctx.fill();
                // }

                //check for damage
                if (m.immuneCycle < m.cycle && !((m.cycle + this.phase) % 30)) { //twice a second
                    if (Vector.magnitude(Vector.sub(this.position, player.position)) < 250 && m.immuneCycle < m.cycle) { //give energy
                        Matter.Body.setAngularVelocity(this, this.spin)
                        if (this.isUpgraded) {
                            m.addEnergy(0.12 * this.energyScale * level.isReducedRegen)
                            for (let i = 0; i < 2; i++)simulation.energyGenGraphic()
                        } else {
                            m.addEnergy(0.04 * this.energyScale * level.isReducedRegen)
                        }
                        simulation.energyGenGraphic()
                    }
                }

                if (!m.isCloak) { //if cloaking field isn't active
                    const size = 33 - 6 * isKeep
                    q = Matter.Query.region(mob, {
                        min: {
                            x: this.position.x - size,
                            y: this.position.y - size
                        },
                        max: {
                            x: this.position.x + size,
                            y: this.position.y + size
                        }
                    })
                    for (let i = 0; i < q.length; i++) {
                        if (!q[i].isShielded) {
                            Matter.Body.setAngularVelocity(this, this.spin)
                            const dmg = 0.5
                            q[i].damage(dmg);
                            if (q[i].alive) q[i].foundPlayer();
                            if (q[i].damageReduction) {
                                simulation.drawList.push({ //add dmg to draw queue
                                    x: this.position.x,
                                    y: this.position.y,
                                    // radius: 600 * dmg * q[i].damageReduction,
                                    radius: Math.sqrt(2000 * dmg * q[i].damageReduction) + 2,
                                    color: 'rgba(0,0,0,0.4)',
                                    time: simulation.drawTime
                                });
                            }
                        }
                    }
                }
                let history = m.history[(simulation.cycle - this.followDelay) % 600]
                Matter.Body.setPosition(this, m.historyPos(history)) //bullets move with player
            }
        })
        Composite.add(engine.world, bullet[me]); //add bullet to world
        b.setDynamoBotDelay()
    },
    nailBot(position = { x: player.position.x + 50 * (Math.random() - 0.5), y: player.position.y + 50 * (Math.random() - 0.5) }, isKeep = true) {
        const me = bullet.length;
        const dir = m.angle;
        const RADIUS = (12 + 4 * Math.random())
        bullet[me] = Bodies.polygon(position.x, position.y, 4, RADIUS, {
            isUpgraded: tech.isNailBotUpgrade,
            botType: "nail",
            angle: dir,
            friction: 0,
            frictionStatic: 0,
            frictionAir: 0.05,
            restitution: 0.6 * (1 + 0.5 * Math.random()),
            dmg: 0, // 0.14   //damage done in addition to the damage from momentum
            minDmgSpeed: 2,
            // lookFrequency: 56 + Math.floor(17 * Math.random()) - isUpgraded * 20,
            lastLookCycle: simulation.cycle + 60 * Math.random(),
            delay: Math.floor(((tech.isNailBotUpgrade ? 22 : 85) + 10 * isKeep) * b.slowBotScale(isKeep)),
            acceleration: (isKeep ? 0.005 : 0.001) * (1 + 0.5 * Math.random()),
            range: 60 * (1 + 0.3 * Math.random()) + 3 * b.totalBots() + !isKeep * 100,
            endCycle: Infinity,
            classType: "bullet",
            collisionFilter: {
                category: cat.bullet,
                mask: b.totalBots() < 30 ? cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet | cat.mobShield : cat.map | cat.mob | cat.mobBullet | cat.mobShield //if over 50 bots, they no longer collide with each other
            },
            beforeDmg() { },
            onEnd() { },
            do() {
                const distanceToPlayer = Vector.magnitude(Vector.sub(this.position, m.pos))
                if (distanceToPlayer > this.range) { //if far away move towards player
                    this.force = Vector.mult(Vector.normalise(Vector.sub(m.pos, this.position)), this.mass * this.acceleration)
                } else { //close to player
                    Matter.Body.setVelocity(this, Vector.add(Vector.mult(this.velocity, 0.90), Vector.mult(player.velocity, 0.17))); //add player's velocity
                    if (this.lastLookCycle < simulation.cycle && !m.isCloak) {
                        this.lastLookCycle = simulation.cycle + this.delay
                        for (let i = 0, len = mob.length; i < len; i++) {
                            const dist = Vector.magnitudeSquared(Vector.sub(this.position, mob[i].position));
                            if (
                                !mob[i].isBadTarget &&
                                dist < 3000000 &&
                                !Matter.Query.rayAny(map, this.position, mob[i].position) &&
                                !Matter.Query.rayAny(body, this.position, mob[i].position) &&
                                !mob[i].isShielded &&
                                !mob[i].isInvulnerable
                            ) {
                                const unit = Vector.normalise(Vector.sub(Vector.add(mob[i].position, Vector.mult(mob[i].velocity, Math.sqrt(dist) / 60)), this.position))
                                if (this.isUpgraded) {
                                    const SPEED = 60
                                    b.nail(this.position, Vector.mult(unit, SPEED))
                                    this.force = Vector.mult(unit, -0.02 * this.mass)
                                } else {
                                    const SPEED = 45
                                    b.nail(this.position, Vector.mult(unit, SPEED))
                                    this.force = Vector.mult(unit, -0.012 * this.mass)
                                }
                                break;
                            }
                        }
                    }
                }
            }
        })
        Composite.add(engine.world, bullet[me]); //add bullet to world
    },
    missileBot(position = { x: player.position.x + 50 * (Math.random() - 0.5), y: player.position.y + 50 * (Math.random() - 0.5) }, isKeep = true) {
        const me = bullet.length;
        bullet[me] = Bodies.rectangle(position.x, position.y, 28, 11, {
            botType: "missile",
            angle: m.angle,
            friction: 0,
            frictionStatic: 0,
            frictionAir: 0.04,
            restitution: 0.7,
            dmg: 0, // 0.14   //damage done in addition to the damage from momentum
            minDmgSpeed: 2,
            lookFrequency: 26 + Math.ceil(6 * Math.random()),
            cd: 0,
            delay: Math.floor(60),
            range: 70 + 3 * b.totalBots(),
            endCycle: Infinity,
            classType: "bullet",
            collisionFilter: {
                category: cat.bullet,
                mask: b.totalBots() < 30 ? (cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet | cat.mobShield) : (cat.map | cat.mob | cat.mobBullet | cat.mobShield) //if too many bots, they no longer collide with blocks and each other
            },
            beforeDmg() { },
            onEnd() { },
            do() {
                const distanceToPlayer = Vector.magnitude(Vector.sub(this.position, m.pos))
                if (distanceToPlayer > this.range) { //if far away move towards player
                    this.force = Vector.mult(Vector.normalise(Vector.sub(m.pos, this.position)), this.mass * 0.006)
                } else { //close to player
                    Matter.Body.setVelocity(this, Vector.add(Vector.mult(this.velocity, 0.90), Vector.mult(player.velocity, 0.17))); //add player's velocity
                    if (this.cd < simulation.cycle && !(simulation.cycle % this.lookFrequency) && !m.isCloak) {
                        for (let i = 0, len = mob.length; i < len; i++) {
                            const dist2 = Vector.magnitudeSquared(Vector.sub(this.position, mob[i].position));
                            if (
                                mob[i].alive &&
                                !mob[i].isBadTarget &&
                                dist2 > 40000 &&
                                !Matter.Query.rayAny(map, this.position, mob[i].position) &&
                                !mob[i].isInvulnerable
                            ) {
                                this.cd = simulation.cycle + this.delay;
                                const angle = Vector.angle(this.position, mob[i].position)
                                Matter.Body.setAngle(this, angle)
                                // Matter.Body.setAngularVelocity(this, 0.025)
                                this.torque += this.inertia * 0.00004 * (Math.round(Math.random()) ? 1 : -1)
                                this.force = Vector.mult(Vector.normalise(Vector.sub(this.position, mob[i].position)), this.mass * 0.02)

                                if (tech.missileCount > 1) {
                                    const countReduction = Math.pow(0.85, tech.missileCount)
                                    const size = Math.sqrt(countReduction)
                                    const direction = { x: Math.cos(angle), y: Math.sin(angle) }
                                    const push = Vector.mult(Vector.perp(direction), 0.015 * countReduction / Math.sqrt(tech.missileCount))
                                    const bot = this
                                    for (let i = 0; i < tech.missileCount; i++) {
                                        const fireCycle = m.cycle + Math.floor(2.4 * tech.missileCount * Math.random())
                                        simulation.ephemera.push({
                                            do() {
                                                if (!bullet.includes(bot)) { //bot was removed, like on a new level
                                                    simulation.removeEphemera(this)
                                                    return
                                                }
                                                if (m.isTimeDilated || m.cycle < fireCycle) return
                                                simulation.removeEphemera(this)
                                                if (tech.isMissileSide) {
                                                    b.missile(bot.position, angle + Math.PI / 2, 15, size)
                                                    b.missile(bot.position, angle - Math.PI / 2, 15, size)
                                                } else {
                                                    b.missile(bot.position, angle, -8, size)
                                                }
                                                bullet[bullet.length - 1].force.x += push.x * (i - (tech.missileCount - 1) / 2);
                                                bullet[bullet.length - 1].force.y += push.y * (i - (tech.missileCount - 1) / 2);
                                            }
                                        })
                                    }
                                } else {
                                    if (tech.isMissileSide) {
                                        b.missile(this.position, angle + Math.PI / 2, 15)
                                        b.missile(this.position, angle - Math.PI / 2, 15)
                                    } else {
                                        b.missile(this.position, angle, -8) //    missile(where, angle, speed, size = 1) {
                                    }
                                }
                                break;
                            }
                        }
                    }
                }
            }
        })
        Composite.add(engine.world, bullet[me]); //add bullet to world
    },
    foamBot(position = { x: player.position.x + 50 * (Math.random() - 0.5), y: player.position.y + 50 * (Math.random() - 0.5) }, isKeep = true) {
        const me = bullet.length;
        const dir = m.angle;
        const RADIUS = (10 + 5 * Math.random())
        bullet[me] = Bodies.polygon(position.x, position.y, 6, RADIUS, {
            isUpgraded: tech.isFoamBotUpgrade,
            botType: "foam",
            angle: dir,
            friction: 0,
            frictionStatic: 0,
            frictionAir: 0.05,
            restitution: 0.6 * (1 + 0.5 * Math.random()),
            dmg: 0, // 0.14   //damage done in addition to the damage from momentum
            minDmgSpeed: 2,
            lookFrequency: 60 + Math.floor(17 * Math.random()) - 50 * tech.isFoamBotUpgrade,
            cd: 0,
            fireCount: 0,
            fireLimit: 5 + 2 * tech.isFoamBotUpgrade - isKeep,
            delay: Math.floor((200 + (tech.isFoamBotUpgrade ? 0 : 200)) * b.slowBotScale(isKeep)),// + 30 - 20 * tech.isFoamBotUpgrade,//20 + Math.floor(85 * b.fireCDscale) - 20 * tech.isFoamBotUpgrade,
            acceleration: (isKeep ? 0.005 : 0.001) * (1 + 0.5 * Math.random()),
            range: 60 * (1 + 0.3 * Math.random()) + 3 * b.totalBots() + !isKeep * 100, //how far from the player the bot will move
            endCycle: Infinity,
            classType: "bullet",
            collisionFilter: {
                category: cat.bullet,
                mask: b.totalBots() < 30 ? cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet | cat.mobShield : cat.map | cat.mob | cat.mobBullet | cat.mobShield //if over 50 bots, they no longer collide with each other
            },
            beforeDmg() { },
            onEnd() { },
            fireTarget: { x: 0, y: 0 },
            fire() {
                this.fireCount++
                if (this.fireCount > this.fireLimit) {
                    this.fireCount = 0
                    this.cd = simulation.cycle + this.delay;
                } // else {this.cd = simulation.cycle + 1;}

                const radius = 5 + 3 * Math.random()
                const SPEED = Math.max(5, 25 - radius * 0.4); //(m.crouch ? 32 : 20) - radius * 0.7;
                const velocity = Vector.mult(Vector.normalise(Vector.sub(this.fireTarget, this.position)), SPEED)
                b.foam(this.position, Vector.rotate(velocity, 0.07 * (Math.random() - 0.5)), radius + 5 * this.isUpgraded)
                //recoil
                // const force = Vector.mult(Vector.normalise(velocity), 0.005 * this.mass * (tech.isFoamCavitation ? 2 : 1))
                const force = Vector.mult(velocity, 0.0001 * this.mass * (tech.isFoamCavitation ? 2 : 1))
                this.force.x -= force.x
                this.force.y -= force.y
            },
            do() {
                if (this.fireCount === 0) { //passive mode: look for targets and following player
                    const distanceToPlayer = Vector.magnitude(Vector.sub(this.position, m.pos))
                    if (distanceToPlayer > this.range) { //if far away move towards player
                        this.force = Vector.mult(Vector.normalise(Vector.sub(m.pos, this.position)), this.mass * this.acceleration)
                    } else { //close to player
                        Matter.Body.setVelocity(this, Vector.add(Vector.mult(this.velocity, 0.90), Vector.mult(player.velocity, 0.17))); //add player's velocity
                    }

                    if (this.cd < simulation.cycle && !m.isCloak && !(simulation.cycle % this.lookFrequency)) {
                        for (let i = 0, len = mob.length; i < len; i++) {
                            const dist2 = Vector.magnitudeSquared(Vector.sub(this.position, mob[i].position));
                            if (dist2 < 1600000 && !mob[i].isBadTarget && !Matter.Query.rayAny(map, this.position, mob[i].position) && !mob[i].isInvulnerable) {
                                this.fireTarget = Vector.add(mob[i].position, Vector.mult(mob[i].velocity, Math.sqrt(dist2) / 60)) //set target to where the mob will be in 1 second
                                this.fire()
                                break;
                            }
                        }
                    }
                } else { //fire mode: quickly fire at targets and doesn't follow player
                    this.fire()
                }
            }
        })
        Composite.add(engine.world, bullet[me]); //add bullet to world
    },
    soundBot(position = { x: player.position.x + 50 * (Math.random() - 0.5), y: player.position.y + 50 * (Math.random() - 0.5) }, isKeep = true) {
        const me = bullet.length;
        const dir = m.angle;
        bullet[me] = Bodies.rectangle(position.x, position.y, 12, 30, {
            isUpgraded: tech.isSoundBotUpgrade,
            botType: "sound",
            angle: dir,
            friction: 0,
            frictionStatic: 0,
            frictionAir: 0.05,
            restitution: 0.6 * (1 + 0.5 * Math.random()),
            dmg: 0, // 0.14   //damage done in addition to the damage from momentum
            minDmgSpeed: 2,
            lookFrequency: 26 + Math.floor(7 * Math.random()) - 4 * tech.isSoundBotUpgrade,
            cd: 0,
            fireCount: 0,
            fireLimit: 4 - isKeep,
            delay: Math.floor(140 * b.slowBotScale(isKeep)),// + 30 - 20 * tech.isFoamBotUpgrade,//20 + Math.floor(85 * b.fireCDscale) - 20 * tech.isFoamBotUpgrade,
            acceleration: (isKeep ? 0.005 : 0.001) * (1 + 0.5 * Math.random()),
            range: 60 * (1 + 0.3 * Math.random()) + 3 * b.totalBots() + !isKeep * 100, //how far from the player the bot will move
            endCycle: Infinity,
            classType: "bullet",
            collisionFilter: {
                category: cat.bullet,
                mask: b.totalBots() < 30 ? cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet | cat.mobShield : cat.map | cat.mob | cat.mobBullet | cat.mobShield //if over 50 bots, they no longer collide with each other
            },
            beforeDmg() { },
            onEnd() { },
            fireTarget: { x: 0, y: 0 },
            waves: [],
            phononWaveCD: 0,
            fire() {
                if (!(simulation.cycle % 6)) {
                    this.fireCount++
                    if (this.fireCount > this.fireLimit) {
                        this.fireCount = 0
                        this.cd = simulation.cycle + this.delay;
                    }
                    b.phononWaveSolo({ x: this.position.x, y: this.position.y },
                        Math.atan2(this.fireTarget.y - this.position.y, this.fireTarget.x - this.position.x) + tech.isBulletTeleport * 0.6 * (Math.random() - 0.5),
                        68 * Math.sqrt(tech.bulletsLastLonger) + 20 * this.isUpgraded,
                        1.7,
                        0.24 * tech.wavePacketDamage,
                        this.isUpgraded ? 3 : 1
                    )
                    //face target
                    Matter.Body.setAngle(this, Vector.angle(this.position, this.fireTarget));
                }
            },
            do() {
                if (this.fireCount === 0) { //passive mode: look for targets and following player
                    const distanceToPlayer = Vector.magnitude(Vector.sub(this.position, m.pos))
                    if (distanceToPlayer > this.range) { //if far away move towards player
                        this.force = Vector.mult(Vector.normalise(Vector.sub(m.pos, this.position)), this.mass * this.acceleration)
                    } else { //close to player
                        Matter.Body.setVelocity(this, Vector.add(Vector.mult(this.velocity, 0.90), Vector.mult(player.velocity, 0.17))); //add player's velocity
                    }
                    if (this.cd < simulation.cycle && !m.isCloak && !(simulation.cycle % this.lookFrequency)) {
                        for (let i = 0, len = mob.length; i < len; i++) {
                            const dist2 = Vector.magnitudeSquared(Vector.sub(this.position, mob[i].position));
                            if (dist2 < 1300000 && !mob[i].isBadTarget && (!Matter.Query.rayAny(map, this.position, mob[i].position) || dist2 < 300000) && !mob[i].isInvulnerable) {
                                this.fireTarget = Vector.add(mob[i].position, Vector.mult(mob[i].velocity, Math.sqrt(dist2) / 60)) //set target to where the mob will be in 1 second
                                this.fire()
                                break;
                            }
                        }
                    }
                } else { //fire mode: quickly fire at targets and doesn't follow player
                    this.fire()
                }
            }
        })
        Composite.add(engine.world, bullet[me]); //add bullet to world
    },
    laserBot(position = { x: player.position.x + 50 * (Math.random() - 0.5), y: player.position.y + 50 * (Math.random() - 0.5) }, isKeep = true) {
        const me = bullet.length;
        const dir = m.angle;
        const RADIUS = (14 + 6 * Math.random())
        bullet[me] = Bodies.polygon(position.x, position.y, 3, RADIUS, {
            botType: "laser",
            angle: dir,
            friction: 0,
            frictionStatic: 0,
            frictionAir: 0.008 * (1 + 0.3 * Math.random()),
            restitution: 0.5 * (1 + 0.5 * Math.random()),
            acceleration: 0.0015 * (1 + 0.3 * Math.random()),
            playerRange: 140 + Math.floor(30 * Math.random()) + 2 * b.totalBots(),
            offPlayer: { x: 0, y: 0, },
            dmg: 0, //damage done in addition to the damage from momentum
            minDmgSpeed: 2,
            lookFrequency: 20 + Math.floor(7 * Math.random()) - 13 * tech.isLaserBotUpgrade,
            range: (600 + 375 * tech.isLaserBotUpgrade) * (1 + 0.12 * Math.random()),
            drainThreshold: 0.15 + 0.5 * Math.random() + (tech.isEnergyHealth ? 0.3 : 0),// laser bot will not attack if the player is below this energy
            drain: (0.57 - 0.43 * tech.isLaserBotUpgrade + isKeep * 0.08) * tech.laserDrain,
            laserDamage: (0.75 + 0.75 * tech.isLaserBotUpgrade) / b.slowBotScale(isKeep),
            endCycle: Infinity,
            classType: "bullet",
            collisionFilter: {
                category: cat.bullet,
                mask: b.totalBots() < 30 ? cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet | cat.mobShield : cat.map | cat.mob | cat.mobBullet | cat.mobShield //if over 50 bots, they no longer collide with each other
            },
            lockedOn: null,
            beforeDmg() {
                this.lockedOn = null
            },
            onEnd() { },
            do() {
                const playerPos = Vector.add(Vector.add(this.offPlayer, m.pos), Vector.mult(player.velocity, 20)) //also include an offset unique to this bot to keep many bots spread out
                const farAway = Math.max(0, (Vector.magnitude(Vector.sub(this.position, playerPos))) / this.playerRange) //linear bounding well
                const mag = Math.min(farAway, 4) * this.mass * this.acceleration
                this.force = Vector.mult(Vector.normalise(Vector.sub(playerPos, this.position)), mag)
                //manual friction to not lose rotational velocity
                Matter.Body.setVelocity(this, { x: this.velocity.x * 0.95, y: this.velocity.y * 0.95 });
                //find targets
                if (!(simulation.cycle % this.lookFrequency)) {
                    this.lockedOn = null;
                    if (!m.isCloak) {
                        let closeDist = this.range;
                        for (let i = 0, len = mob.length; i < len; ++i) {
                            const DIST = Vector.magnitude(Vector.sub(this.vertices[0], mob[i].position));
                            if (
                                DIST - mob[i].radius < closeDist &&
                                !mob[i].isShielded &&
                                (!mob[i].isBadTarget || mob[i].isMobBullet) &&
                                !Matter.Query.rayAny(map, this.vertices[0], mob[i].position) &&
                                !Matter.Query.rayAny(body, this.vertices[0], mob[i].position) &&
                                !mob[i].isInvulnerable
                            ) {
                                closeDist = DIST;
                                this.lockedOn = mob[i]
                            }
                        }
                    }
                    //randomize position relative to player
                    if (Math.random() < 0.1) {
                        if (isKeep) {
                            const range = 110 + 4 * b.totalBots()
                            this.offPlayer = { x: range * (Math.random() - 0.5), y: range * (Math.random() - 0.5) - 20, }
                        } else {
                            const range = 110 + 4 * b.totalBots() + 100 * Math.random()
                            this.offPlayer = Vector.mult(Vector.rotate({ x: 1, y: 0 }, 6.28 * Math.random()), range)
                        }
                    }
                }
                //hit target with laser
                if (this.lockedOn && this.lockedOn.alive && m.energy > this.drainThreshold) {
                    m.energy -= this.drain
                    this.laser();
                }
            },
            laser() {
                const push = 0.4
                const reflectivity = 1 - 1 / (tech.laserReflections * 3)
                const reflectionDamageScale = tech.isLaserReflectDamage ? 1.5 : reflectivity
                const reflectionMinHitDistance2 = 0.0001
                let damage = this.laserDamage * tech.laserDamage
                //make the laser wiggle as it aims at the target
                let best = { x: 1, y: 1, dist2: Infinity, who: null, v1: 1, v2: 1 };
                const perp2 = Vector.mult(Vector.rotate({ x: 1, y: 0 }, m.angle + Math.PI / 2), 0.6 * this.lockedOn.radius * Math.sin(simulation.cycle / this.lookFrequency))
                const path = [{ x: this.vertices[0].x, y: this.vertices[0].y }, Vector.add(this.lockedOn.position, perp2)];

                const checkForCollisions = function (minHitDistance2 = 0) {
                    best = vertexCollision(path[path.length - 2], path[path.length - 1], [mob, map, body], minHitDistance2);
                };
                const laserHitMob = function () {
                    if (best.who.alive) {
                        best.who.locatePlayer();
                        if (best.who.damageReduction) {
                            if ( //iridescence
                                tech.laserCrit && !best.who.shield &&
                                Vector.dot(Vector.normalise(Vector.sub(best.who.position, path[path.length - 1])), Vector.normalise(Vector.sub(path[path.length - 1], path[path.length - 2]))) > 0.999 - 0.5 / best.who.radius
                            ) {
                                damage *= 1 + tech.laserCrit
                                simulation.drawList.push({ //add dmg to draw queue
                                    x: path[path.length - 1].x,
                                    y: path[path.length - 1].y,
                                    radius: Math.sqrt(2500 * damage * best.who.damageReduction) + 5,
                                    color: `hsla(${60 + 283 * Math.random()},100%,70%,0.5)`, // random hue, but not red
                                    time: 16
                                });
                            } else {
                                simulation.drawList.push({ //add dmg to draw queue
                                    x: path[path.length - 1].x,
                                    y: path[path.length - 1].y,
                                    radius: Math.sqrt(2000 * damage * best.who.damageReduction) + 2,
                                    color: tech.laserColorAlpha,
                                    time: simulation.drawTime
                                });
                            }
                            best.who.damage(damage);
                        }
                        if (tech.isLaserPush) { //push mobs away
                            const index = path.length - 1
                            Matter.Body.setVelocity(best.who, { x: best.who.velocity.x * 0.97, y: best.who.velocity.y * 0.97 });
                            const force = Vector.mult(Vector.normalise(Vector.sub(path[index], path[Math.max(0, index - 1)])), 0.003 * push * Math.min(6, best.who.mass))
                            Matter.Body.applyForce(best.who, path[index], force)
                        }
                    } else if (tech.isLaserPush && best.who.classType === "body") {
                        const index = path.length - 1
                        Matter.Body.setVelocity(best.who, { x: best.who.velocity.x * 0.97, y: best.who.velocity.y * 0.97 });
                        const force = Vector.mult(Vector.normalise(Vector.sub(path[index], path[Math.max(0, index - 1)])), 0.003 * push * Math.min(6, best.who.mass))
                        Matter.Body.applyForce(best.who, path[index], force)
                    }
                };
                const reflection = function () { // https://math.stackexchange.com/questions/13261/how-to-get-a-reflection-vector
                    const n = Vector.perp(Vector.normalise(Vector.sub(best.v1, best.v2)));
                    const d = Vector.sub(path[path.length - 1], path[path.length - 2]);
                    const nn = Vector.mult(n, 2 * Vector.dot(d, n));
                    const r = Vector.normalise(Vector.sub(d, nn));
                    path[path.length] = Vector.add(Vector.mult(r, 3000), path[path.length - 1]);
                };

                checkForCollisions();
                if (best.dist2 !== Infinity) { //if hitting something
                    path[path.length - 1] = { x: best.x, y: best.y };
                    laserHitMob();
                    for (let i = 0; i < tech.laserReflections; i++) {
                        reflection();
                        checkForCollisions(reflectionMinHitDistance2);
                        if (best.dist2 !== Infinity) { //if hitting something
                            path[path.length - 1] = { x: best.x, y: best.y };
                            damage *= reflectionDamageScale
                            laserHitMob();
                        } else {
                            break
                        }
                    }
                }
                ctx.strokeStyle = tech.laserColor;
                ctx.lineWidth = 2
                ctx.lineDashOffset = 900 * Math.random()
                ctx.setLineDash([50 + 120 * Math.random(), 50 * Math.random()]);
                for (let i = 1, len = path.length; i < len; ++i) {
                    ctx.beginPath();
                    ctx.moveTo(path[i - 1].x, path[i - 1].y);
                    ctx.lineTo(path[i].x, path[i].y);
                    ctx.stroke();
                    if (tech.isLaserReflectDamage) {
                        ctx.lineWidth = Math.min(16, ctx.lineWidth * 1.4); //reflections get stronger
                    } else {
                        ctx.globalAlpha *= reflectivity; //reflections are less intense
                    }
                }
                ctx.setLineDash([]);
                ctx.globalAlpha = 1;
            }
        })
        Composite.add(engine.world, bullet[me]); //add bullet to world
    },
    boomBot(position = { x: player.position.x + 50 * (Math.random() - 0.5), y: player.position.y + 50 * (Math.random() - 0.5) }, isKeep = true) {
        const me = bullet.length;
        const dir = m.angle;
        const RADIUS = (7 + 2 * Math.random())
        bullet[me] = Bodies.polygon(position.x, position.y, 4, RADIUS, {
            isUpgraded: tech.isBoomBotUpgrade,
            botType: "boom",
            angle: dir,
            friction: 0,
            frictionStatic: 0,
            frictionAir: 0.05,
            restitution: 1,
            dmg: 0,
            minDmgSpeed: 0,
            lookFrequency: Math.floor((43 + Math.floor(7 * Math.random()) - 15 * tech.isBoomBotUpgrade) * b.slowBotScale(isKeep)), //how often it picks a target to punch
            acceleration: (isKeep ? 0.005 : 0.001) * (1 + 0.5 * Math.random()),
            attackAcceleration: 0.012 + 0.005 * tech.isBoomBotUpgrade,
            range: 500 * (1 + 0.1 * Math.random()) + 250 * tech.isBoomBotUpgrade + !isKeep * 100,
            endCycle: Infinity,
            classType: "bullet",
            collisionFilter: {
                category: cat.bullet,
                mask: b.totalBots() < 30 ? cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet | cat.mobShield : cat.map | cat.mob | cat.mobBullet | cat.mobShield //if over 50 bots, they no longer collide with each other
            },
            lockedOn: null,
            explode: 0,
            beforeDmg() {
                if (this.lockedOn) {
                    const explosionRadius = Math.min(136 + 230 * this.isUpgraded, Vector.magnitude(Vector.sub(this.position, m.pos)) - 30)
                    if (explosionRadius > 60) {
                        this.explode = explosionRadius
                        //
                        //push away from player, because normal explosion knock doesn't do much
                        // const sub = Vector.sub(this.lockedOn.position, m.pos)
                        // mag = Math.min(35, 20 / Math.sqrt(this.lockedOn.mass))
                        // Matter.Body.setVelocity(this.lockedOn, Vector.mult(Vector.normalise(sub), mag))
                    }
                    this.lockedOn = null //lose target so bot returns to player
                }
            },
            onEnd() { },
            do() {
                const distanceToPlayer = Vector.magnitude(Vector.sub(this.position, player.position))
                if (distanceToPlayer > 100) { //if far away move towards player
                    if (this.explode) {
                        b.explosion(this.position, Math.max(0, Math.min(this.explode, (distanceToPlayer - 70) / b.explosionRange())));
                        this.explode = 0;
                    }
                    this.force = Vector.mult(Vector.normalise(Vector.sub(player.position, this.position)), this.mass * this.acceleration)
                } else if (distanceToPlayer < 250) { //close to player
                    Matter.Body.setVelocity(this, Vector.add(Vector.mult(this.velocity, 0.90), Vector.mult(player.velocity, 0.17))); //add player's velocity
                    //find targets
                    if (!(simulation.cycle % this.lookFrequency) && !m.isCloak) {
                        this.lockedOn = null;
                        let closeDist = this.range;
                        for (let i = 0, len = mob.length; i < len; ++i) {
                            const DIST = Vector.magnitude(Vector.sub(this.position, mob[i].position)) - mob[i].radius;
                            if (
                                DIST < closeDist &&
                                !mob[i].isBadTarget &&
                                !Matter.Query.rayAny(map, this.position, mob[i].position) &&
                                !Matter.Query.rayAny(body, this.position, mob[i].position) &&
                                !mob[i].isInvulnerable
                            ) {
                                closeDist = DIST;
                                this.lockedOn = mob[i]
                            }
                        }
                    }
                }
                //punch target
                if (this.lockedOn && this.lockedOn.alive && !m.isCloak) {
                    const DIST = Vector.magnitude(Vector.sub(this.vertices[0], this.lockedOn.position));
                    if (DIST - this.lockedOn.radius < this.range &&
                        !Matter.Query.rayAny(map, this.position, this.lockedOn.position)) {
                        //move towards the target
                        this.force = Vector.add(this.force, Vector.mult(Vector.normalise(Vector.sub(this.lockedOn.position, this.position)), this.attackAcceleration * this.mass))
                    }
                }
            }
        })
        Composite.add(engine.world, bullet[me]); //add bullet to world
    },
    plasmaBot(position = { x: player.position.x + 50 * (Math.random() - 0.5), y: player.position.y + 50 * (Math.random() - 0.5) }, isKeep = true) {
        const me = bullet.length;
        const dir = m.angle;
        const RADIUS = 21
        bullet[me] = Bodies.polygon(position.x, position.y, 5, RADIUS, {
            botType: "plasma",
            angle: dir,
            friction: 0,
            frictionStatic: 0,
            frictionAir: 0.05,
            restitution: 1,
            dmg: 0, // 0.14   //damage done in addition to the damage from momentum
            minDmgSpeed: 2,
            lookFrequency: 25,
            cd: 0,
            acceleration: 0.009,
            endCycle: Infinity,
            drainThreshold: tech.isEnergyHealth ? 0.5 : 0.05,
            dmgScale: 1 / b.slowBotScale(isKeep),
            classType: "bullet",
            collisionFilter: {
                category: cat.bullet,
                mask: b.totalBots() < 50 ? cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet | cat.mobShield : cat.map | cat.body | cat.mob | cat.mobBullet | cat.mobShield //if over 50 bots, they no longer collide with each other
            },
            lockedOn: null,
            beforeDmg() {
                this.lockedOn = null
            },
            onEnd() { },
            do() {
                const distanceToPlayer = Vector.magnitude(Vector.sub(this.position, m.pos))
                if (distanceToPlayer > 150) this.force = Vector.mult(Vector.normalise(Vector.sub(m.pos, this.position)), this.mass * this.acceleration) //if far away move towards player
                Matter.Body.setVelocity(this, Vector.add(Vector.mult(this.velocity, 0.90), Vector.mult(player.velocity, 0.17))); //add player's velocity
                const rangeScale = tech.plasmaRangeScale * tech.bulletsLastLonger //plasma jet tech and anti-shear topology tech, each one's stacks add up, and the two multiply

                if (!(simulation.cycle % this.lookFrequency)) { //find closest
                    this.lockedOn = null;
                    if (!m.isCloak) {
                        let closeDist = rangeScale * 1000;
                        for (let i = 0, len = mob.length; i < len; ++i) {
                            const DIST = Vector.magnitude(Vector.sub(this.position, mob[i].position)) - mob[i].radius;
                            if (
                                DIST < closeDist && (!mob[i].isBadTarget || mob[i].isMobBullet) &&
                                !Matter.Query.rayAny(map, this.position, mob[i].position) &&
                                !Matter.Query.rayAny(body, this.position, mob[i].position) &&
                                !mob[i].isInvulnerable
                            ) {
                                closeDist = DIST;
                                this.lockedOn = mob[i]
                            }
                        }
                    }
                }
                //fire plasma at target
                if (this.lockedOn && this.lockedOn.alive && m.fieldCDcycle < m.cycle) {
                    const sub = Vector.sub(this.lockedOn.position, this.position)
                    const DIST = Vector.magnitude(sub);
                    const unit = Vector.normalise(sub)
                    if (DIST < rangeScale * 450 && m.energy > this.drainThreshold) {
                        const energyScale = tech.isElectronvolt ? b.electronvoltBotScale : 1 //electronvolt tech: 0.75x energy
                        m.energy -= 0.001 * energyScale
                        //calculate laser collision
                        let range = rangeScale * (120 + 300 * Math.sqrt(Math.random()))
                        const path = [{ x: this.position.x, y: this.position.y }, { x: this.position.x + range * unit.x, y: this.position.y + range * unit.y }];
                        //check for collisions
                        let best = vertexCollision(path[0], path[1], [mob, map, body]);
                        if (best.dist2 != Infinity) { //if hitting something
                            path[path.length - 1] = { x: best.x, y: best.y };
                            if (best.who.alive) {
                                const dmg = 1.4 * this.dmgScale; //********** SCALE DAMAGE HERE *********************
                                best.who.damage(dmg);
                                best.who.locatePlayer();
                                if (tech.isPlasmaFreeze) b.coldPlasma(best.who)
                                const solitonBonus = tech.isSoliton ? b.solitonReady(this, energyScale * b.solitonCost, 0.02 / energyScale) : 0 //spend energy for a burst of bonus damage, electronvolt tech: 0.75x energy for the same damage
                                if (solitonBonus) {
                                    best.who.damage(b.solitonDamage * solitonBonus * this.dmgScale)
                                    b.solitonSparks(path[1].x, path[1].y)
                                }
                                //push mobs away
                                // const force = Vector.mult(Vector.normalise(Vector.sub(m.pos, path[1])), -0.007 * Math.min(5, best.who.mass))
                                // Matter.Body.applyForce(best.who, path[1], force)
                                //push mobs away
                                if (best.who.speed > 3) {
                                    const force = Vector.mult(Vector.normalise(Vector.sub(m.pos, path[1])), -0.004 * Math.min(5, best.who.mass))
                                    Matter.Body.applyForce(best.who, path[1], force)
                                    Matter.Body.setVelocity(best.who, { x: best.who.velocity.x * 0.5, y: best.who.velocity.y * 0.5 });
                                } else {
                                    const force = Vector.mult(Vector.normalise(Vector.sub(m.pos, path[1])), -0.01 * Math.min(5, best.who.mass))
                                    Matter.Body.applyForce(best.who, path[1], force)
                                    Matter.Body.setVelocity(best.who, { x: best.who.velocity.x * 0.7, y: best.who.velocity.y * 0.7 });
                                }

                                if (best.who.speed > 2.5) Matter.Body.setVelocity(best.who, { x: best.who.velocity.x * 0.75, y: best.who.velocity.y * 0.75 });
                                //draw mob damage circle
                                if (best.who.damageReduction) {
                                    simulation.drawList.push({
                                        x: path[1].x,
                                        y: path[1].y,
                                        // radius: Math.sqrt(dmg) * 50 * mob[k].damageReduction,
                                        // radius: 600 * dmg * best.who.damageReduction,
                                        radius: Math.sqrt(2000 * dmg * best.who.damageReduction) + 2,
                                        color: "rgba(255,0,255,0.2)",
                                        time: simulation.drawTime * 4
                                    });
                                }
                            } else if (!best.who.isStatic) {
                                //push blocks away
                                const force = Vector.mult(Vector.normalise(Vector.sub(m.pos, path[1])), -0.007 * Math.sqrt(Math.sqrt(best.who.mass)))
                                Matter.Body.applyForce(best.who, path[1], force)
                            }
                        }
                        //draw blowtorch laser beam
                        ctx.beginPath();
                        ctx.moveTo(path[0].x, path[0].y);
                        ctx.lineTo(path[1].x, path[1].y);
                        ctx.strokeStyle = "rgba(255,0,255,0.1)"
                        ctx.lineWidth = 14
                        ctx.stroke();
                        ctx.strokeStyle = "#f0f";
                        ctx.lineWidth = 2
                        ctx.stroke();
                        //draw electricity
                        let x = this.position.x + 20 * unit.x;
                        let y = this.position.y + 20 * unit.y;
                        ctx.beginPath();
                        ctx.moveTo(x, y);
                        const step = Vector.magnitude(Vector.sub(path[0], path[1])) / 5
                        for (let i = 0; i < 4; i++) {
                            x += step * (unit.x + 1.5 * (Math.random() - 0.5))
                            y += step * (unit.y + 1.5 * (Math.random() - 0.5))
                            ctx.lineTo(x, y);
                        }
                        ctx.lineWidth = 2 * Math.random();
                        ctx.stroke();
                    }
                }
            }
        })
        Composite.add(engine.world, bullet[me]); //add bullet to world
    },
    orbitBot(position = player.position, isKeep = true) {
        const me = bullet.length;
        bullet[me] = Bodies.polygon(position.x, position.y, 9, 12, {
            isUpgraded: tech.isOrbitBotUpgrade,
            botType: "orbit",
            friction: 0,
            frictionStatic: 0,
            frictionAir: 1,
            isStatic: true,
            isSensor: true,
            isKeep: isKeep,
            dmgScale: 1 / b.slowBotScale(isKeep),
            restitution: 0,
            dmg: 0, // 0.14   //damage done in addition to the damage from momentum
            minDmgSpeed: 0,
            endCycle: Infinity,
            classType: "bullet",
            collisionFilter: {
                category: cat.bullet,
                mask: 0 //cat.map | cat.body | cat.bullet | cat.mob | cat.mobBullet | cat.mobShield
            },
            beforeDmg() { },
            onEnd() {
                //reorder orbital bot positions around a circle
                let totalOrbitalBots = 0
                for (let i = 0; i < bullet.length; i++) {
                    if (bullet[i].botType === 'orbit' && bullet[i] !== this && bullet[i].isKeep) totalOrbitalBots++
                }
                let index = 0
                for (let i = 0; i < bullet.length; i++) {
                    if (bullet[i].botType === 'orbit' && bullet[i] !== this && bullet[i].isKeep) {
                        bullet[i].phase = (index / totalOrbitalBots) * 2 * Math.PI
                        index++
                    }
                }
            },
            range: 160 + 170 * tech.isOrbitBotUpgrade + !isKeep * 100 * (0.5 - Math.random()), //range is set in bot upgrade too!
            orbitalSpeed: 0,
            phase: 2 * Math.PI * Math.random(),
            do() {
                let q
                if (!m.isCloak) { //if time dilation isn't active
                    const size = 40
                    q = Matter.Query.region(mob, {
                        min: {
                            x: this.position.x - size,
                            y: this.position.y - size
                        },
                        max: {
                            x: this.position.x + size,
                            y: this.position.y + size
                        }
                    })
                    for (let i = 0; i < q.length; i++) {
                        if (!q[i].isShielded) {
                            mobs.statusStun(q[i], 210 + 90 * this.isUpgraded)
                            const dmg = 0.4 * (this.isUpgraded ? 4.5 : 1) * (tech.isCrit ? 4 : 1) * this.dmgScale
                            q[i].damage(dmg);
                            if (q[i].alive) q[i].foundPlayer();
                            if (q[i].damageReduction) {
                                simulation.drawList.push({ //add dmg to draw queue
                                    x: this.position.x,
                                    y: this.position.y,
                                    // radius: 600 * dmg * q[i].damageReduction,
                                    radius: Math.sqrt(2000 * dmg * q[i].damageReduction) + 2,
                                    color: 'rgba(0,0,0,0.4)',
                                    time: simulation.drawTime
                                });
                            }
                        }
                    }
                }



                const time = simulation.cycle * this.orbitalSpeed + this.phase
                // if (this.isUpgraded) {
                //     const baseOrbit = { x: 1.5 * Math.cos(time), y: 0.8 * Math.sin(time) };
                //     const precessionAngle = simulation.cycle * 0.03;
                //     const orbit = Vector.rotate(baseOrbit, precessionAngle);
                //     Matter.Body.setPosition(this, Vector.add(m.pos, Vector.mult(orbit, this.range))) //bullets move with player
                // } else {
                const orbit = { x: Math.cos(time), y: Math.sin(time) };
                Matter.Body.setPosition(this, Vector.add(m.pos, Vector.mult(orbit, this.range))) //bullets move with player
                // }
            }
        })
        // bullet[me].orbitalSpeed = Math.sqrt(0.7 / bullet[me].range)
        bullet[me].orbitalSpeed = Math.sqrt(0.25 / bullet[me].range) //also set in bot upgrade too!
        // bullet[me].phase = (index / tech.orbitBotCount) * 2 * Math.PI
        Composite.add(engine.world, bullet[me]); //add bullet to world

        //reorder orbital bot positions around a circle
        let totalOrbitalBots = 0
        for (let i = 0; i < bullet.length; i++) {
            if (bullet[i].botType === 'orbit' && bullet[i].isKeep) totalOrbitalBots++
        }
        let index = 0
        for (let i = 0; i < bullet.length; i++) {
            if (bullet[i].botType === 'orbit' && bullet[i].isKeep) {
                bullet[i].phase = (index / totalOrbitalBots) * 2 * Math.PI
                index++
            }
        }
    },
    // **************************************************************************************************
    // **************************************************************************************************
    // ********************************         Guns        *********************************************
    // **************************************************************************************************
    // **************************************************************************************************
    //0 nail gun
    //1 shotgun
    //2 super balls
    //3 wave
    //4 missiles
    //5 grenades
    //6 spores
    //7 drones
    //8 foam
    //9 harpoon
    //10 mine
    //11 laser
    guns: [
        {
            name: "nail gun", // 0
            // description: `use compressed air to shoot a stream of <strong>nails</strong><br><span class='color-fire-rate' data-help='fire-rate'>fire rate</span> <strong>increases</strong> the longer you fire<br><strong>60</strong> nails per ${powerUps.orb.ammo()}`,
            descriptionFunction() {
                return `use compressed air to rapidly drive <strong>nails</strong><br><span class='color-fire-rate' data-help='fire-rate'>fire rate</span> <strong>increases</strong> the longer you fire<br><strong>${Number((0.5 * this.ammoPack).toFixed(1))}</strong> nails per ${powerUps.orb.ammo()}`
                // <em style ="float: right;">(${(11 / 60 * b.fireCDscale * 1000).toFixed(0)} to ${(1 * b.fireCDscale / 60 * 1000).toFixed(0)} millisecond cooldown)</em>`
            },
            ammo: 0,
            ammoPack: 27,
            defaultAmmoPack: 27,
            recordedAmmo: 0,
            recordedAmmoPack: 0,
            have: false,
            nextFireCycle: 0, //use to remember how longs its been since last fire, used to reset count
            startingHoldCycle: 0,
            chooseFireMethod() { //set in simulation.startGame
                if (tech.isNeedles) { //needles have priority, so needle gun from the shotgun can't leave the nail gun firing nails at 1/3 ammo
                    this.fire = this.fireNeedles
                } else if (tech.isNailRecoil) {
                    if (tech.isRivets) {
                        this.fire = this.fireRecoilRivets
                    } else {
                        this.fire = this.fireRecoilNails
                    }
                } else if (tech.isRivets) {
                    this.fire = this.fireRivets
                } else if (tech.isNailInstantFireRate) {
                    this.fire = this.fireInstantFireRate
                    // } else if (tech.nailFireRate) {
                    // this.fire = this.fireNailFireRate
                } else {
                    this.fire = this.fireNormal
                }
            },
            do() { },
            fire() { },
            iceFreezeTime() { //ice crystal nucleation freeze, triple point adds to it
                return 120 + tech.iceIXFreezeTime - 150
            },
            payIceEnergy(cost) { //ice crystal nucleation uses energy instead of ammo, returns false if there isn't enough energy to fire
                if (m.energy < cost) {
                    m.fireCDcycle = m.cycle + 60; // cool down
                    return false
                }
                m.energy -= cost
                return true
            },
            fireRecoilNails() {
                if (this.nextFireCycle + 1 < m.cycle) this.startingHoldCycle = m.cycle //reset if not constantly firing
                const CD = tech.isNailInstantFireRate ? 1 : Math.max(11 - 0.06 * (m.cycle - this.startingHoldCycle), 0.99) //CD scales with cycles fire is held down
                this.nextFireCycle = m.cycle + CD * b.fireCDscale //predict next fire cycle if the fire button is held down

                m.fireCDcycle = m.cycle + Math.floor(CD * b.fireCDscale); // cool down
                if (!this.baseFire(m.angle + (Math.random() - 0.5) * (m.crouch ? 0.04 : 0.13) / CD, 45 + 6 * Math.random())) return //no recoil without a nail
                //very complex recoil system
                if (m.onGround) {
                    if (m.crouch) {
                        const KNOCK = 0.006
                        player.force.x -= KNOCK * Math.cos(m.angle)
                        player.force.y -= KNOCK * Math.sin(m.angle) //reduce knock back in vertical direction to stop super jumps
                        Matter.Body.setVelocity(player, {
                            x: player.velocity.x * 0.5,
                            y: player.velocity.y * 0.5
                        });
                    } else {
                        const KNOCK = 0.03
                        player.force.x -= KNOCK * Math.cos(m.angle)
                        player.force.y -= KNOCK * Math.sin(m.angle) //reduce knock back in vertical direction to stop super jumps
                        Matter.Body.setVelocity(player, {
                            x: player.velocity.x * 0.8,
                            y: player.velocity.y * 0.8
                        });
                    }
                } else {
                    const aim = m.lookAngle()
                    m.addForce(-0.06 * Math.cos(aim) * Math.min(1, 3 / (0.1 + Math.abs(m.side(player.velocity)))), -0.006 * Math.sin(aim)) //reduce knock back in the player's vertical direction to stop super jumps
                }
            },
            fireNormal() {
                if (this.nextFireCycle + 1 < m.cycle) this.startingHoldCycle = m.cycle //reset if not constantly firing
                const CD = Math.max(11 - 0.06 * (m.cycle - this.startingHoldCycle), 1) //CD scales with cycles fire is held down
                this.nextFireCycle = m.cycle + CD * b.fireCDscale //predict next fire cycle if the fire button is held down

                m.fireCDcycle = m.cycle + Math.floor(CD * b.fireCDscale); // cool down
                this.baseFire(m.angle + (Math.random() - 0.5) * (m.crouch ? 0.05 : 0.3) / CD)
            },
            fireNeedles() {
                if (tech.isIceCrystals && !this.payIceEnergy(0.0216 * (m.crouch ? 4 : 3))) return //about 0.0036 energy per damage, like ice nails
                if (tech.isFlechettes && tech.isNeedles) b.followingNeedle(); //once per fire, not once per needle in the burst
                m.fireCDcycle = m.cycle + (m.crouch ? 30 : 22) * b.fireCDscale
                const needle = b.needle()
                if (tech.isIceCrystals) needle.isIceNeedle = true
                simulation.queueAction({ type: "needles", count: -1, end: m.crouch ? 7 : 3 })
            },
            fireRivets() {
                if (tech.isIceCrystals && !this.payIceEnergy(0.0252)) return //about 0.0036 energy per damage, like ice nails
                m.fireCDcycle = m.cycle + Math.floor((m.crouch ? 22 : 14) * b.fireCDscale); // cool down
                const me = bullet.length;
                const size = tech.bulletSize * 8
                bullet[me] = Bodies.rectangle(m.pos.x + 35 * Math.cos(m.angle), m.pos.y + 35 * Math.sin(m.angle), 5 * size, size, b.fireAttributes(m.angle));
                bullet[me].dmg = tech.isIrradiated ? 0 : 2.75
                Matter.Body.setDensity(bullet[me], 0.002);
                Composite.add(engine.world, bullet[me]); //add bullet to world
                const SPEED = m.crouch ? 60 : 44
                Matter.Body.setVelocity(bullet[me], {
                    x: SPEED * Math.cos(m.angle),
                    y: SPEED * Math.sin(m.angle)
                });
                bullet[me].endCycle = simulation.cycle + 180
                if (tech.isIncendiary) bullet[me].onEnd = function () {
                    b.explosion(this.position, 120 + (Math.random() - 0.5) * 20); //explodes after hitting a mob, the map, or at the end of its life
                }

                bullet[me].beforeDmg = function (who) {
                    if (tech.isIceCrystals) mobs.statusSlow(who, b.guns[0].iceFreezeTime())
                    if (tech.isIncendiary) this.endCycle = 0; //bullet ends cycle after hitting a mob and triggers explosion
                    if (tech.isNailCrit) {
                        if (!who.shield && Vector.dot(Vector.normalise(Vector.sub(who.position, this.position)), Vector.normalise(this.velocity)) > 0.97 - 1 / who.radius) {
                            b.explosion(this.position, 300 + 40 * Math.random()); //makes bullet do explosive damage at end
                        }
                    } else if (tech.isCritKill) b.crit(who, this)
                    if (tech.isIrradiated) mobs.statusDoT(who, 7 * 0.24, tech.isLongRadiation ? 715392000 : 180) // one tick every 30 cycles
                    if (this.speed > 4 && tech.fragments) {
                        b.targetedNail(this.position, 1.25 * tech.fragments * tech.bulletSize)
                        this.endCycle = 0 //triggers despawn
                    }
                };

                bullet[me].minDmgSpeed = 10
                bullet[me].frictionAir = 0.006;
                bullet[me].rotateToVelocity = function () { //rotates bullet to face current velocity?
                    if (this.speed > 7) {
                        const facing = {
                            x: Math.cos(this.angle),
                            y: Math.sin(this.angle)
                        }
                        const mag = 0.002 * this.mass
                        if (Vector.cross(Vector.normalise(this.velocity), facing) < 0) {
                            this.torque += mag
                        } else {
                            this.torque -= mag
                        }
                    }
                };
                if (tech.isIncendiary) {
                    bullet[me].do = function () {
                        this.force.y += this.mass * 0.0008
                        if (tech.isNailAttract) b.attractToMob(this, 600, 850, false)
                        this.rotateToVelocity()
                        //collide with map
                        if (Matter.Query.collides(this, map).length) this.endCycle = 0; //bullet ends cycle after hitting the map and triggers explosion
                    };
                } else {
                    bullet[me].do = function () {
                        this.force.y += this.mass * 0.0008
                        if (tech.isNailAttract) b.attractToMob(this, 600, 850, false)
                        this.rotateToVelocity()
                    };
                }
                b.muzzleFlash();
                //very complex recoil system
                if (m.onGround) {
                    if (m.crouch) {
                        const KNOCK = 0.01
                        player.force.x -= KNOCK * Math.cos(m.angle)
                        player.force.y -= KNOCK * Math.sin(m.angle) //reduce knock back in vertical direction to stop super jumps
                    } else {
                        const KNOCK = 0.02
                        player.force.x -= KNOCK * Math.cos(m.angle)
                        player.force.y -= KNOCK * Math.sin(m.angle) //reduce knock back in vertical direction to stop super jumps
                    }
                } else {
                    const KNOCK = 0.01
                    const aim = m.lookAngle()
                    m.addForce(-KNOCK * Math.cos(aim), -KNOCK * Math.sin(aim) * 0.5) //reduce knock back in the player's vertical direction to stop super jumps
                }
            },
            fireRecoilRivets() {
                if (tech.isIceCrystals && !this.payIceEnergy(0.0252)) return //about 0.0036 energy per damage, like ice nails
                // m.fireCDcycle = m.cycle + Math.floor((m.crouch ? 25 : 17) * b.fireCDscale); // cool down
                if (this.nextFireCycle + 1 < m.cycle) this.startingHoldCycle = m.cycle //reset if not constantly firing
                const CD = Math.max(25 - 0.14 * (m.cycle - this.startingHoldCycle), 5) //CD scales with cycles fire is held down
                this.nextFireCycle = m.cycle + CD * b.fireCDscale //predict next fire cycle if the fire button is held down
                m.fireCDcycle = m.cycle + Math.floor(CD * b.fireCDscale); // cool down

                const me = bullet.length;
                const size = tech.bulletSize * 8
                bullet[me] = Bodies.rectangle(m.pos.x + 35 * Math.cos(m.angle), m.pos.y + 35 * Math.sin(m.angle), 5 * size, size, b.fireAttributes(m.angle));
                bullet[me].dmg = tech.isIrradiated ? 0 : 2.75
                Matter.Body.setDensity(bullet[me], 0.002);
                Composite.add(engine.world, bullet[me]); //add bullet to world
                const SPEED = m.crouch ? 62 : 52
                Matter.Body.setVelocity(bullet[me], {
                    x: SPEED * Math.cos(m.angle),
                    y: SPEED * Math.sin(m.angle)
                });
                bullet[me].endCycle = simulation.cycle + 180
                if (tech.isIncendiary) bullet[me].onEnd = function () {
                    b.explosion(this.position, 120 + (Math.random() - 0.5) * 20); //explodes after hitting a mob, the map, or at the end of its life
                }
                bullet[me].beforeDmg = function (who) {
                    if (tech.isIceCrystals) mobs.statusSlow(who, b.guns[0].iceFreezeTime())
                    if (tech.isIncendiary) this.endCycle = 0; //bullet ends cycle after hitting a mob and triggers explosion
                    if (tech.isNailCrit) {
                        if (!who.shield && Vector.dot(Vector.normalise(Vector.sub(who.position, this.position)), Vector.normalise(this.velocity)) > 0.97 - 1 / who.radius) {
                            b.explosion(this.position, 300 + 40 * Math.random()); //makes bullet do explosive damage at end
                        }
                    } else if (tech.isCritKill) b.crit(who, this)
                    if (tech.isIrradiated) mobs.statusDoT(who, 2, tech.isLongRadiation ? 715392000 : 180) // one tick every 30 cycles
                    if (this.speed > 4 && tech.fragments) {
                        b.targetedNail(this.position, 1.25 * tech.fragments * tech.bulletSize)
                        this.endCycle = 0 //triggers despawn
                    }
                };

                bullet[me].minDmgSpeed = 10
                bullet[me].frictionAir = 0.006;
                bullet[me].rotateToVelocity = function () { //rotates bullet to face current velocity?
                    if (this.speed > 7) {
                        const facing = {
                            x: Math.cos(this.angle),
                            y: Math.sin(this.angle)
                        }
                        const mag = 0.002 * this.mass
                        if (Vector.cross(Vector.normalise(this.velocity), facing) < 0) {
                            this.torque += mag
                        } else {
                            this.torque -= mag
                        }
                    }
                };
                if (tech.isIncendiary) {
                    bullet[me].do = function () {
                        this.force.y += this.mass * 0.0008
                        if (tech.isNailAttract) b.attractToMob(this, 600, 850, false)
                        this.rotateToVelocity()
                        //collide with map
                        if (Matter.Query.collides(this, map).length) this.endCycle = 0; //bullet ends cycle after hitting the map and triggers explosion
                    };
                } else {
                    bullet[me].do = function () {
                        this.force.y += this.mass * 0.0008
                        if (tech.isNailAttract) b.attractToMob(this, 600, 850, false)
                        this.rotateToVelocity()
                    };
                }

                b.muzzleFlash();
                //very complex recoil system
                if (m.onGround) {
                    if (m.crouch) {
                        const KNOCK = 0.03
                        player.force.x -= KNOCK * Math.cos(m.angle)
                        player.force.y -= KNOCK * Math.sin(m.angle) //reduce knock back in vertical direction to stop super jumps
                        Matter.Body.setVelocity(player, {
                            x: player.velocity.x * 0.4,
                            y: player.velocity.y * 0.4
                        });
                    } else {
                        const KNOCK = 0.1
                        player.force.x -= KNOCK * Math.cos(m.angle)
                        player.force.y -= KNOCK * Math.sin(m.angle) //reduce knock back in vertical direction to stop super jumps
                        Matter.Body.setVelocity(player, {
                            x: player.velocity.x * 0.7,
                            y: player.velocity.y * 0.7
                        });
                    }
                } else {
                    const aim = m.lookAngle()
                    m.addForce(-0.2 * Math.cos(aim) * Math.min(1, 3 / (0.1 + Math.abs(m.side(player.velocity)))), -0.02 * Math.sin(aim)) //reduce knock back in the player's vertical direction to stop super jumps
                }
            },
            fireInstantFireRate() {
                m.fireCDcycle = m.cycle + Math.floor(1 * b.fireCDscale); // cool down
                this.baseFire(m.angle + (Math.random() - 0.5) * (Math.random() - 0.5) * (m.crouch ? 1.15 : 2) / 2)
            },
            baseFire(angle, speed = 30 + 6 * Math.random()) { //returns false if ice crystal nucleation doesn't have enough energy to fire
                if (tech.isIceCrystals && !this.payIceEnergy(0.0045)) return false
                b.nail({
                    x: m.pos.x + 30 * Math.cos(m.angle),
                    y: m.pos.y + 30 * Math.sin(m.angle)
                }, {
                    x: 0.8 * player.velocity.x + speed * Math.cos(angle),
                    y: 0.5 * player.velocity.y + speed * Math.sin(angle)
                }) //position, velocity, damage
                if (tech.isIceCrystals) { //ice nails freeze, then do normal nail effects
                    const nail = bullet[bullet.length - 1]
                    const beforeDmg = nail.beforeDmg
                    nail.beforeDmg = function (who) {
                        mobs.statusSlow(who, b.guns[0].iceFreezeTime())
                        beforeDmg.call(this, who)
                    };
                }
                if (tech.isIncendiary) b.incendiaryNail(bullet[bullet.length - 1], 85, 38)
                return true
            },
        },
        {
            name: "shotgun", //1
            // description: `fire a wide <strong>burst</strong> of short range <strong> bullets</strong><br>with a low <strong><span class='color-fire-rate' data-help='fire-rate'>fire rate</span></strong><br><strong>3-4</strong> nails per ${powerUps.orb.ammo()}`,
            descriptionFunction() {
                return `fire a wide <strong>burst</strong> of short range <strong>pellets</strong><br>has a slow <strong><span class='color-fire-rate' data-help='fire-rate'>fire rate</span></strong><br><strong>${Number((0.5 * this.ammoPack).toFixed(2))}</strong> shots per ${powerUps.orb.ammo()}`
            },
            ammo: 0,
            ammoPack: 1.6,
            defaultAmmoPack: 1.6,
            have: false,
            do() { },
            fire() {
                const isTimedShot = tech.isShotgunTiming && m.cycle > m.fireCDcycle && m.cycle - m.fireCDcycle <= 12;
                let knock, spread
                const coolDown = function () {
                    m.fireCDcycle = m.cycle + b.shotgunCooldown();
                    if (m.crouch) {
                        spread = 0.65 * tech.riflingSpread
                        if (tech.isShotgunImmune && m.immuneCycle < m.cycle + Math.floor(60 * b.fireCDscale)) m.immuneCycle = m.cycle + Math.floor(60 * b.fireCDscale); //player is immune to damage for 60 cycles
                        knock = 0.01
                    } else {
                        if (tech.isShotgunImmune && m.immuneCycle < m.cycle + Math.floor(47 * b.fireCDscale)) m.immuneCycle = m.cycle + Math.floor(47 * b.fireCDscale); //player is immune to damage for 47 cycles
                        spread = 1.3 * tech.riflingSpread
                        knock = 0.1
                    }

                    if (tech.isFireMoveLock) {
                        //Higgs mechanism, no recoil (repeater shots fire after b.fireFloat has already locked the player)
                    } else if (tech.isShotgunReversed) {
                        player.force.x += 1.5 * knock * Math.cos(m.angle)
                        player.force.y += 1.5 * knock * Math.sin(m.angle)
                        m.addGravity(-3)
                    } else if (tech.isShotgunRecoil) {
                        player.force.x -= 2 * knock * Math.cos(m.angle)
                        player.force.y -= 2 * knock * Math.sin(m.angle)
                    } else {
                        const aim = m.lookAngle()
                        m.addForce(-knock * Math.cos(aim), -knock * Math.sin(aim) * 0.5) //reduce knock back in the player's vertical direction to stop super jumps
                    }
                }
                const spray = (num = 16) => {
                    if (tech.isIncendiary) {
                        spread *= 0.15
                        const END = Math.floor(m.crouch ? 8 : 5) / tech.rifling
                        const totalBullets = (1 + num / 2) * tech.rifling
                        const angleStep = (m.crouch ? 0.3 : 0.8) / totalBullets * tech.riflingSpread
                        let dir = m.angle - angleStep * totalBullets / 2;
                        for (let i = 0; i < totalBullets; i++) { //5 -> 7
                            dir += angleStep
                            const me = bullet.length;
                            bullet[me] = Bodies.rectangle(m.pos.x + 50 * Math.cos(m.angle), m.pos.y + 50 * Math.sin(m.angle), 17, 4, b.fireAttributes(dir));
                            const end = END + Math.random() * 4
                            bullet[me].endCycle = 2 * end * tech.bulletsLastLonger + simulation.cycle
                            const speed = 15 * end / END + 10 / tech.rifling
                            const dirOff = dir + (Math.random() - 0.5) * spread
                            Matter.Body.setVelocity(bullet[me], {
                                x: speed * Math.cos(dirOff),
                                y: speed * Math.sin(dirOff)
                            });
                            bullet[me].onEnd = function () {
                                b.explosion(this.position, (180 + (Math.random() - 0.5) * 30) * (tech.isShotgunReversed ? 1.5 : 1)); //makes bullet do explosive damage at end
                            }
                            bullet[me].beforeDmg = function () {
                                this.endCycle = 0; //bullet ends cycle after hitting a mob and triggers explosion
                            };
                            bullet[me].do = function () {
                                if (Matter.Query.collides(this, map).length) this.endCycle = 0; //bullet ends cycle after hitting a mob and triggers explosion
                            }
                            Composite.add(engine.world, bullet[me]); //add bullet to world
                        }
                    } else {
                        num *= tech.rifling
                        const side = 22
                        for (let i = 0; i < num; i++) {
                            const me = bullet.length;
                            const dir = m.angle + (Math.random() - 0.5) * spread
                            bullet[me] = Bodies.rectangle(m.pos.x, m.pos.y, side, side, b.fireAttributes(dir));
                            Composite.add(engine.world, bullet[me]); //add bullet to world
                            const SPEED = 32 + Math.random() * 8 + 20 / tech.rifling
                            Matter.Body.setVelocity(bullet[me], {
                                x: SPEED * Math.cos(dir),
                                y: SPEED * Math.sin(dir)
                            });
                            bullet[me].endCycle = simulation.cycle + 40 * tech.bulletsLastLonger
                            bullet[me].minDmgSpeed = 15
                            if (tech.isShotgunReversed) Matter.Body.setDensity(bullet[me], 0.0015)
                            // bullet[me].restitution = 0.4
                            bullet[me].frictionAir = 0.034;
                            bullet[me].do = function () {
                                const scale = 1 - 0.034 / tech.bulletsLastLonger
                                Matter.Body.scale(this, scale, scale);
                            };
                        }
                    }
                }
                const chooseBulletType = function () {
                    if (tech.isLaserShot && tech.isIncendiary) { //crystal periodically fires tokamak style pulses instead of a laser
                        simulation.ephemera.push({
                            count: 150 * tech.bulletsLastLonger * Math.max(1, tech.rifling), //cycles before it self removes
                            cycle: 0,
                            where: { x: m.pos.x + 15 * Math.cos(m.angle), y: m.pos.y + 15 * Math.sin(m.angle) },
                            charge: 35.3 * (tech.isShotgunReversed ? 1.5 : 1) / Math.sqrt(Math.min(1, tech.rifling)), //explosion radius is 5.5 * charge, 3 explosions per pulse
                            angle: m.angle,
                            cleared: level.levelsCleared,
                            do() {
                                this.count--
                                if (this.count < 0 || this.cleared !== level.levelsCleared) {
                                    simulation.removeEphemera(this)
                                    return
                                }
                                this.cycle++
                                if (this.cycle % 19 === 1) { //8 pulses over the base 150 cycle duration
                                    b.pulse(this.charge, this.angle, this.where)
                                    if (tech.beamSplitter) {
                                        let spread = 0.05 * tech.riflingSpread
                                        for (let i = 0; i < tech.beamSplitter; i++) {
                                            b.pulse(this.charge, this.angle + spread, this.where)
                                            spread *= -1
                                            if (spread > 0) spread += 0.05
                                        }
                                    }
                                }
                                const size = 20;
                                ctx.save();
                                ctx.translate(this.where.x, this.where.y);
                                ctx.rotate(this.angle);
                                ctx.beginPath();
                                ctx.moveTo(size, 0);           // tip (pointing right/forward)
                                ctx.lineTo(0, size / 2);       // bottom
                                ctx.lineTo(-size, 0);          // back
                                ctx.lineTo(0, -size / 2);      // top
                                ctx.closePath();
                                ctx.fillStyle = `hsl(${20 + 15 * Math.sin(simulation.cycle * 0.3)}, 100%, 50%)`;
                                ctx.fill();
                                ctx.restore();
                            },
                        })
                    } else if (tech.isLaserShot) {
                        simulation.ephemera.push({
                            count: 150 * tech.bulletsLastLonger * Math.max(1, tech.rifling), //cycles before it self removes
                            where: { x: m.pos.x + 15 * Math.cos(m.angle), y: m.pos.y + 15 * Math.sin(m.angle) },
                            end: {
                                x: m.pos.x + 5000 * Math.cos(m.angle),
                                y: m.pos.y + 5000 * Math.sin(m.angle)
                            },
                            dmg: 0.23 * (tech.isShotgunReversed ? 1.5 : 1) / Math.min(1, tech.rifling), //normal laser is 0.18
                            angle: m.angle,
                            cleared: level.levelsCleared,
                            // color: "#0f8",
                            do() {
                                this.count--
                                if (this.count < 0 || this.cleared !== level.levelsCleared) simulation.removeEphemera(this)

                                // const color = `hsl(${270 + 80 * Math.sin(simulation.cycle * 0.03)},100%,50%)`
                                //!(simulation.cycle % 10)
                                const color = `hsl(${340 + 40 * Math.sin(simulation.cycle * 0.3)}, 100%, 50%)`
                                ctx.strokeStyle = color
                                ctx.lineWidth = 4 / Math.min(1, tech.rifling)
                                // ctx.globalAlpha = 0.5;
                                ctx.beginPath();
                                b.laser(this.where, this.end, this.dmg, tech.laserReflections, true, 1, color);
                                if (tech.beamSplitter) {
                                    let spread = 0.05 * tech.riflingSpread
                                    for (let i = 0; i < tech.beamSplitter; i++) {
                                        b.laser(this.where, {
                                            x: this.where.x + 5000 * Math.cos(this.angle + spread),
                                            y: this.where.y + 5000 * Math.sin(this.angle + spread)
                                        }, this.dmg, tech.laserReflections, true, 1, color)
                                        spread *= -1
                                        if (spread > 0) spread += 0.05
                                    }
                                }
                                ctx.stroke();

                                const size = 20;
                                ctx.save();
                                ctx.translate(this.where.x, this.where.y);
                                ctx.rotate(this.angle);
                                ctx.beginPath();
                                ctx.moveTo(size, 0);           // tip (pointing right/forward)
                                ctx.lineTo(0, size / 2);       // bottom
                                ctx.lineTo(-size, 0);          // back
                                ctx.lineTo(0, -size / 2);      // top
                                ctx.closePath();
                                ctx.fillStyle = color;
                                ctx.fill();
                                ctx.restore();

                                // ctx.beginPath();
                                // ctx.arc(this.where.x, this.where.y, 4, 0, 2 * Math.PI);
                                // ctx.fillStyle = color//`hsl(${2 * simulation.cycle},100%,70%)`
                                // ctx.fill();
                            },
                        })
                    } else if (tech.isRivets) {
                        const me = bullet.length;
                        // const dir = m.angle + 0.02 * (Math.random() - 0.5)
                        bullet[me] = Bodies.rectangle(m.pos.x + 35 * Math.cos(m.angle), m.pos.y + 35 * Math.sin(m.angle), 67 * tech.bulletSize, 30 * tech.bulletSize, b.fireAttributes(m.angle));

                        Matter.Body.setDensity(bullet[me], 0.005 * tech.rifling * (tech.isShotgunReversed ? 1.5 : 1)); //rifling trades rivet speed for mass
                        Composite.add(engine.world, bullet[me]); //add bullet to world
                        const SPEED = (m.crouch ? 55 : 48) / Math.sqrt(tech.rifling)
                        Matter.Body.setVelocity(bullet[me], {
                            x: SPEED * Math.cos(m.angle),
                            y: SPEED * Math.sin(m.angle)
                        });
                        if (tech.isIncendiary) {
                            bullet[me].endCycle = simulation.cycle + 60 * tech.bulletsLastLonger
                            bullet[me].onEnd = function () {
                                b.explosion(this.position, (400 + (Math.random() - 0.5) * 60) * (tech.isShotgunReversed ? 1.5 : 1)); //makes bullet do explosive damage at end
                            }
                        } else {
                            bullet[me].endCycle = simulation.cycle + 180 * tech.bulletsLastLonger
                        }
                        bullet[me].minDmgSpeed = 7
                        // bullet[me].restitution = 0.4
                        bullet[me].frictionAir = 0.004;
                        bullet[me].turnMag = 0.04 * tech.rifling * Math.pow(1.2 * tech.bulletSize, 3.75)
                        bullet[me].do = function () {
                            this.force.y += this.mass * 0.002
                            if (tech.isNailAttract) b.attractToMob(this, 600, 850, false)
                            if (this.speed > 6) { //rotates bullet to face current velocity?
                                const facing = {
                                    x: Math.cos(this.angle),
                                    y: Math.sin(this.angle)
                                }
                                if (Vector.cross(Vector.normalise(this.velocity), facing) < 0) {
                                    this.torque += this.turnMag
                                } else {
                                    this.torque -= this.turnMag
                                }
                            }
                            if (tech.isIncendiary && Matter.Query.collides(this, map).length) {
                                this.endCycle = 0; //bullet ends cycle after hitting a mob and triggers explosion
                            }
                        };
                        if (tech.isIrradiated) bullet[me].isNotCollisionsDmg = true //radiation replaces impact damage
                        bullet[me].beforeDmg = function (who) {
                            if (tech.isIrradiated) { //2x impact damage over 3 seconds
                                const impact = 0.15 * this.mass * Vector.magnitude(Vector.sub(who.velocity, this.velocity))
                                mobs.statusDoT(who, impact / 3, tech.isLongRadiation ? 715392000 : 180) // one tick every 30 cycles
                            }
                            if (this.speed > 4) {
                                if (tech.fragments) {
                                    b.targetedNail(this.position, 6 * tech.fragments * tech.bulletSize)
                                    this.endCycle = 0 //triggers despawn
                                }
                                if (tech.isIncendiary) this.endCycle = 0; //bullet ends cycle after hitting a mob and triggers explosion
                                if (tech.isNailCrit) { //makes bullet do explosive damage if it hits center
                                    if (!who.shield && Vector.dot(Vector.normalise(Vector.sub(who.position, this.position)), Vector.normalise(this.velocity)) > 0.97 - 1 / who.radius) {
                                        b.explosion(this.position, 300 + 40 * Math.random());
                                    }
                                } else if (tech.isCritKill) b.crit(who, this)
                            }
                        }
                        if (!tech.isIncendiary) spray(12); //fires normal shotgun bullets
                    } else if (tech.isNailShot) {
                        spread *= 0.65
                        const dmg = 2 * (tech.isShotgunReversed ? 1.5 : 1)
                        const num = 17 * tech.rifling
                        for (let i = 0; i < num; i++) {
                            const speed = 20 + 15 * Math.random() + 18 / tech.rifling
                            const dir = m.angle + (Math.random() - 0.5) * spread
                            const pos = {
                                x: m.pos.x + 35 * Math.cos(m.angle) + 15 * (Math.random() - 0.5),
                                y: m.pos.y + 35 * Math.sin(m.angle) + 15 * (Math.random() - 0.5)
                            }
                            b.nail(pos, {
                                x: speed * Math.cos(dir),
                                y: speed * Math.sin(dir)
                            }, dmg)
                            if (tech.isIncendiary) b.incendiaryNail(bullet[bullet.length - 1], 110 * (tech.isShotgunReversed ? 1.5 : 1), 17)
                        }
                    } else if (tech.isSporeFlea) {
                        const where = {
                            x: m.pos.x + 35 * Math.cos(m.angle),
                            y: m.pos.y + 35 * Math.sin(m.angle)
                        }
                        const number = 2 * (tech.isShotgunReversed ? 1.5 : 1) * Math.max(tech.rifling, 1)
                        for (let i = 0; i < number; i++) {
                            const angle = m.angle + 0.2 * (Math.random() - 0.5)
                            const speed = (m.crouch ? 35 * (1 + 0.05 * Math.random()) : 30 * (1 + 0.15 * Math.random())) / Math.sqrt(tech.rifling)
                            const radius = 6 + 3 * Math.random() + 10 * tech.wormSize * Math.random()
                            b.flea(where, {
                                x: speed * Math.cos(angle),
                                y: speed * Math.sin(angle)
                            }, radius)
                            bullet[bullet.length - 1].setDamage()
                            if (tech.isIncendiary) b.incendiaryFlea(bullet[bullet.length - 1], radius)
                        }
                        if (!tech.isIncendiary) spray(10); //fires normal shotgun bullets
                    } else if (tech.isSporeWorm) {
                        const where = {
                            x: m.pos.x + 35 * Math.cos(m.angle),
                            y: m.pos.y + 35 * Math.sin(m.angle)
                        }
                        const spread = (m.crouch ? 0.02 : 0.07) * tech.riflingSpread
                        const number = 3 * (tech.isShotgunReversed ? 1.5 : 1) * Math.max(tech.rifling, 1)
                        let angle = m.angle - (number - 1) * spread * 0.5
                        for (let i = 0; i < number; i++) {
                            b.worm(where)
                            const SPEED = (15 + 10 * m.crouch + 15 / tech.rifling) * (1 + 0.2 * Math.random())
                            Matter.Body.setVelocity(bullet[bullet.length - 1], {
                                x: player.velocity.x * 0.5 + SPEED * Math.cos(angle),
                                y: player.velocity.y * 0.5 + SPEED * Math.sin(angle)
                            });
                            if (tech.isIncendiary) b.incendiaryWorm(bullet[bullet.length - 1])
                            angle += spread
                        }
                        if (!tech.isIncendiary) spray(7); //fires normal shotgun bullets
                    } else if (tech.isIceShot) {
                        const spread = (m.crouch ? 0.7 : 1.2) * tech.riflingSpread
                        const number = 11 * (tech.isShotgunReversed ? 1.5 : 1) * tech.rifling
                        for (let i = 0; i < number; i++) {
                            b.iceIX(13 + 10 * Math.random() + 10 / tech.rifling, m.angle + spread * (Math.random() - 0.5))
                            Matter.Body.setVelocity(bullet[bullet.length - 1], { //friction
                                x: bullet[bullet.length - 1].velocity.x / tech.rifling,
                                y: bullet[bullet.length - 1].velocity.y / tech.rifling
                            });
                            if (tech.isIncendiary) {
                                bullet[bullet.length - 1].onEnd = function () {
                                    b.explosion(this.position, 110 + 30 * Math.random()); //ice IX explodes after hitting a mob or at the end of its cycle
                                }
                            }
                        }
                        if (!tech.isIncendiary) spray(10); //fires normal shotgun bullets
                    } else if (tech.isFoamShot) {
                        const spread = (m.crouch ? 0.15 : 0.4) * tech.riflingSpread
                        const where = {
                            x: m.pos.x + 25 * Math.cos(m.angle),
                            y: m.pos.y + 25 * Math.sin(m.angle)
                        }
                        const number = 16 * (tech.isShotgunReversed ? 1.5 : 1) * tech.rifling
                        for (let i = 0; i < number; i++) {
                            const SPEED = (4 * Math.random() + 14) / Math.pow(tech.rifling, 1)
                            const angle = m.angle + spread * (Math.random() - 0.5)
                            const foam = b.foam(where, {
                                x: 0.6 * player.velocity.x + SPEED * Math.cos(angle),
                                y: 0.5 * player.velocity.y + SPEED * Math.sin(angle)
                            }, 8 + 7 * Math.random())
                            if (tech.isIncendiary && Math.random() < 0.5) { //half the foam bubbles are explosive
                                const beforeDmg = foam.beforeDmg
                                foam.beforeDmg = function (who) {
                                    if (this.endCycle === 0 || !who.alive) return
                                    beforeDmg.call(this, who)
                                    b.explosion(this.position, 100 + 5 * this.radius); //foam explodes on contact, bigger bubbles make bigger explosions
                                    this.endCycle = 0
                                }
                            }
                        }
                    } else if (tech.isWavePacket) {
                        const isCrouch = m.crouch;
                        const spread = (isCrouch ? 0.22 : 0.65) * tech.riflingSpread;
                        const number = Math.max(1, Math.round((isCrouch ? 7 : 10) * tech.rifling));
                        const where = {
                            x: m.pos.x + 30 * Math.cos(m.angle),
                            y: m.pos.y + 30 * Math.sin(m.angle)
                        };
                        const speedScale = 0.95 * Math.pow(tech.rifling, -0.35);
                        const waveEnd = (isCrouch ? 59.4 : 33.3) * Math.sqrt(tech.bulletsLastLonger);
                        const waveDmg = 0.9 * (isCrouch ? 4.2 : 0.45) * (tech.isShotgunReversed ? 1.5 : 1) / Math.sqrt(Math.min(1, tech.rifling));
                        const frictionAir = isCrouch ? 0.035 : 0.08;
                        for (let i = 0; i < number; i++) {
                            const angle = m.angle + spread * (Math.random() - 0.5);
                            const speed = (isCrouch ? (44 + 14 * Math.random()) : (42 + 16 * Math.random())) * speedScale;
                            const fuse = isCrouch
                                ? Math.floor((30 * (i + Math.random())) / number) //0-30 cycle wide staggered flight (~50-960px) before forward phonon waves
                                : Math.floor(4 + (18 * (i + Math.random())) / number); //4-22 cycle wide staggered burst
                            const phononAngle = isCrouch ? angle + 0.25 * (Math.random() - 0.5) : null;
                            b.wavePacket(
                                where,
                                {
                                    x: 0.35 * player.velocity.x + speed * Math.cos(angle),
                                    y: 0.35 * player.velocity.y + speed * Math.sin(angle)
                                },
                                fuse,
                                waveEnd,
                                waveDmg,
                                frictionAir,
                                0.0003,
                                0,
                                0,
                                phononAngle
                            );
                        }
                    } else if (tech.isNeedles) {
                        const spread = (m.crouch ? 0.03 : 0.05) * tech.riflingSpread
                        const number = 9 * (tech.isShotgunReversed ? 1.5 : 1) * tech.rifling
                        let angle = m.angle - (number - 1) * spread * 0.5
                        for (let i = 0; i < number; i++) {
                            b.needle(angle)
                            angle += spread
                        }
                        if (tech.isFlechettes) {
                            b.followingNeedle();
                            b.followingNeedle();
                        }
                    } else {
                        spray(16); //fires normal shotgun bullets
                    }
                }

                coolDown();
                if (isTimedShot) tech.shotgunTimingEndCycle = m.fireCDcycle;
                b.muzzleFlash(35);
                chooseBulletType();

                if (tech.shotgunExtraShots) { //repeater
                    const delay = Math.ceil(7 * b.fireCDscale)
                    const onLevel = level.onLevel
                    simulation.ephemera.push({
                        shots: tech.shotgunExtraShots,
                        fireCycle: m.cycle + delay,
                        do() {
                            if (!m.alive || onLevel !== level.onLevel) {
                                simulation.removeEphemera(this)
                                return
                            }
                            if (m.cycle >= this.fireCycle) {
                                this.fireCycle = m.cycle + delay
                                this.shots--
                                if (this.shots < 1) simulation.removeEphemera(this)
                                coolDown();
                                if (isTimedShot) tech.shotgunTimingEndCycle = m.fireCDcycle; //semi-automatic damage lasts until the cooldown after the last repeater shot
                                b.muzzleFlash(35);
                                const start = bullet.length
                                chooseBulletType();
                                b.muzzleCheck(start)
                            }
                        }
                    })
                }
            }
        }, {
            name: "super balls", //2
            descriptionFunction() {
                return `fire <strong>3</strong> balls that retain<br><strong>momentum</strong> and <strong>kinetic energy</strong> after <strong>collisions</strong><br><strong>${Number((0.5 * this.ammoPack).toFixed(1))}</strong> shots per ${powerUps.orb.ammo()}`
            },
            ammo: 0,
            ammoPack: 4.05,
            defaultAmmoPack: 4.05,
            have: false,
            // num: 5,
            do() { },
            foamBall() { },
            fireOne() {
                m.fireCDcycle = m.cycle + Math.floor((m.crouch ? 27 : 19) * b.fireCDscale); // cool down
                const speed = m.crouch ? 43 : 36
                b.superBall({
                    x: m.pos.x + 30 * Math.cos(m.angle),
                    y: m.pos.y + 30 * Math.sin(m.angle)
                }, {
                    x: speed * Math.cos(m.angle),
                    y: speed * Math.sin(m.angle)
                }, 21 * tech.bulletSize)
            },
            fireMulti() {
                m.fireCDcycle = m.cycle + Math.floor((m.crouch ? 23 : 15) * b.fireCDscale); // cool down
                const SPREAD = m.crouch ? 0.08 : 0.13
                const num = 3 + Math.floor(tech.extraSuperBalls * Math.random())
                const speed = m.crouch ? 43 : 36
                if (tech.isBulletTeleport) {
                    for (let i = 0; i < num; i++) {
                        b.superBall({
                            x: m.pos.x + 30 * Math.cos(m.angle),
                            y: m.pos.y + 30 * Math.sin(m.angle)
                        }, {
                            x: speed * Math.cos(m.angle),
                            y: speed * Math.sin(m.angle)
                        }, 11 * tech.bulletSize)
                    }
                } else {
                    let dir = m.angle - SPREAD * (num - 1) / 2;
                    for (let i = 0; i < num; i++) {
                        b.superBall({
                            x: m.pos.x + 30 * Math.cos(dir),
                            y: m.pos.y + 30 * Math.sin(dir)
                        }, {
                            x: speed * Math.cos(dir),
                            y: speed * Math.sin(dir)
                        }, 11 * tech.bulletSize)
                        dir += SPREAD;
                    }
                }
            },
            fireQueue() {
                const num = 2 + 3 + Math.floor(tech.extraSuperBalls * Math.random()) //2 extra
                const speed = m.crouch ? 43 : 36
                const delay = Math.floor(((m.crouch ? 18 : 12) - Math.min(12, 0.33 * tech.extraSuperBalls)) * b.fireCDscale)
                m.fireCDcycle = m.cycle + delay; // cool down
                //fire 1 ball per game cycle, so the line doesn't fire while paused or tighten on high refresh rate monitors
                b.queueSuperBalls({ count: 0, num, speed, delay })
            },
            chooseFireMethod() { //set in simulation.startGame
                if (tech.isOneSuperBall) {
                    this.fire = this.fireOne
                } else if (tech.isSuperBallDelay) {
                    this.fire = this.fireQueue
                } else {
                    this.fire = this.fireMulti
                }
            },
            fire() { }
        },
        {
            name: "wave", //3
            // description: `emit <strong>wave packets</strong> that propagate through <strong>solids</strong><br>waves <strong class='color-s' data-help='slow'>slow</strong> mobs<br><strong>115</strong> packets per ${powerUps.orb.ammo()}`,
            descriptionFunction() {
                return `emit <strong>${(0.25 * 360 / Math.PI).toFixed(0)}°</strong> expanding <strong>arcs</strong> that <strong class='color-s' data-help='slow'>slow</strong> mobs<br>and <strong>propagate</strong> longitudinally through <strong>solids</strong><br>costs 0 <strong class='color-ammo'>ammo</strong> <em style ="float: right;">(emits unless you press fire)</em>`
            },
            // ammo: 0,
            // ammoPack: 60,
            // defaultAmmoPack: 60,
            ammo: 0,
            ammoPack: Infinity,
            defaultAmmoPack: Infinity,
            have: false,
            wavePacketCycle: 0,
            delay: 40,
            phononWaveCD: 0,
            isReflectLeft: false, //bound state reflections alternate left and right each wave
            waves: [], //used in longitudinal mode
            chooseFireMethod() { //set in simulation.startGame
                this.waves = [];
                if (tech.isTransverse) {
                    this.fire = this.fireTransverse
                    this.do = this.doTransverse
                } else {
                    if (tech.is360Longitudinal) {
                        this.fire = this.fire360Longitudinal
                        this.do = this.do360Longitudinal
                    } else {
                        this.fire = this.fireLongitudinal
                        this.do = this.doLongitudinal
                    }
                }
            },
            do() { },
            fire() { },
            waveFireCD: 0,
            autoFire() {
                if (input.fire || m.isHolding) {
                    m.fireCDcycle = Math.max(m.fireCDcycle, m.cycle + 1) //don't shorten a longer cooldown, like from salvo
                } else if (this.waveFireCD < m.cycle) {
                    b.fireGun(this)
                }
            },
            do360Longitudinal() {
                this.autoFire();
            },
            CDcount: 0,
            fire360Longitudinal() {
                if (this.waveFireCD >= m.cycle) return false
                const timeSlow = m.isTimeDilated ? 2 : 1
                const s = Math.floor(timeSlow * (m.crouch ? 10 : 15) * b.fireCDscale)
                if (tech.amplitudeCount) {
                    this.CDcount += 1
                    if (this.CDcount > tech.amplitudeCount) {
                        const slowDown = 1 + (this.CDcount - 1) * 0.75
                        this.waveFireCD = m.cycle + slowDown * s; // cool down
                        this.CDcount = 0
                    } else {
                        this.waveFireCD = m.cycle + 0.25 * s; // cool down
                    }
                } else {
                    this.waveFireCD = m.cycle + s; // cool down
                }

                let where = { x: m.pos.x, y: m.pos.y }
                b.isoWave360Solo(where, (m.crouch ? 53 : 63) * Math.sqrt(tech.bulletsLastLonger))//where, end = 500 * Math.sqrt(tech.bulletsLastLonger), speed = 1.6 * tech.waveBeamSpeed, cd = 0
            },
            doLongitudinal() {
                this.autoFire();
            },
            fireLongitudinal() {
                if (this.waveFireCD >= m.cycle) return false
                const timeSlow = m.isTimeDilated ? 2 : 1
                this.waveFireCD = m.cycle + Math.floor(timeSlow * (m.crouch ? 10 : 15) * b.fireCDscale); // cool down

                const a = (m.crouch ? 0.07 : 0.24) * tech.wavePacketDamage
                const halfArc = a * (tech.isBulletTeleport ? 0.66 + (Math.random() - 0.5) : 1) //6.28 is a full circle, but these arcs needs to stay small because we are using small angle linear approximation, for collisions
                const angle = m.angle + tech.isBulletTeleport * 0.3 * (Math.random() - 0.5)
                //where, angle, end = 500 * Math.sqrt(tech.bulletsLastLonger), speed = tech.waveBeamSpeed, halfArc = 0.24 * tech.wavePacketDamage
                this.isReflectLeft = !this.isReflectLeft
                b.phononWaveSolo({ x: m.pos.x, y: m.pos.y }, angle, (m.crouch ? 85 : 71) * Math.sqrt(tech.bulletsLastLonger), 1.7, halfArc, 1, this.isReflectLeft)
                // if (true) {

                // }

                // const distance = 100
                // const dir = {
                //     x: m.pos.x + Math.cos(angle + Math.PI / 2) * distance,
                //     y: m.pos.y + Math.sin(angle + Math.PI / 2) * distance
                // }
                // b.phononWaveSolo(dir, angle, (m.crouch ? 58 : 71) * Math.sqrt(tech.bulletsLastLonger), 1.7, halfArc)

                // b.phononWaveSolo({ x: m.pos.x, y: m.pos.y }, angle + Math.PI, (m.crouch ? 58 : 71) * Math.sqrt(tech.bulletsLastLonger), 1.7, halfArc)

                // b.phononWaveSolo({ x: m.pos.x, y: m.pos.y }, angle - halfArc, (m.crouch ? 58 : 71) * Math.sqrt(tech.bulletsLastLonger), 1.7, halfArc)

                // requestAnimationFrame(() => {
                //     b.phononWaveSolo({ x: m.pos.x, y: m.pos.y }, angle + 2 * halfArc, (m.crouch ? 58 : 71) * Math.sqrt(tech.bulletsLastLonger), 1.7, halfArc)
                // });

            },
            doTransverse() {
                if (!m.isTimeDilated || !(m.cycle % 3)) this.autoFire();
            },
            fireTransverse() {
                let totalCycles
                totalCycles = Math.floor(95 * tech.waveReflections * tech.bulletsLastLonger / Math.sqrt(tech.waveReflections * 0.5))
                const me = bullet.length;
                bullet[me] = Bodies.polygon(m.pos.x + 25 * Math.cos(m.angle), m.pos.y + 25 * Math.sin(m.angle), 5, 4, {
                    angle: m.angle,
                    cycle: -0.5,
                    endCycle: simulation.cycle + totalCycles,
                    inertia: Infinity,
                    frictionAir: 0,
                    slow: 0,
                    // amplitude: (m.crouch ? 5 : 10) * ((this.wavePacketCycle % 2) ? -1 : 1) * Math.sin((this.wavePacketCycle + 1) * 0.088), //0.0968 //0.1012 //0.11 //0.088 //shorten wave packet
                    amplitude: (m.crouch ? 6 : 12) * ((this.wavePacketCycle % 2) ? -1 : 1) * Math.sin(this.wavePacketCycle * 0.088) * Math.sin(this.wavePacketCycle * 0.04), //0.0968 //0.1012 //0.11 //0.088 //shorten wave packet
                    minDmgSpeed: 0,
                    dmg: 2.2 * tech.waveBeamDamage * tech.wavePacketDamage * (tech.isBulletTeleport ? 1.43 : 1), //also control damage when you divide by mob.mass
                    dmgCoolDown: 0,
                    classType: "bullet",
                    collisionFilter: {
                        category: 0,
                        mask: 0, //cat.mob | cat.mobBullet | cat.mobShield
                    },
                    beforeDmg() { },
                    onEnd() { },
                    do() { },
                    move() { //particles don't collide, so they stay out of the physics engine and move here, hundreds can be alive at once
                        Matter.Body.setPosition(this, Vector.add(this.position, this.velocity))
                    },
                    query() {
                        let q
                        let slowCheck = 1
                        if (Matter.Query.point(map, this.position).length) { //check if inside map
                            slowCheck = waveSpeedMap
                        } else { //check if inside a body
                            let q = Matter.Query.point(body, this.position)
                            if (q.length) {
                                slowCheck = waveSpeedBody
                                Matter.Body.setPosition(this, Vector.add(this.position, q[0].velocity)) //move with the medium
                            }
                        }
                        if (slowCheck !== this.slow) { //toggle velocity based on inside and outside status change
                            this.slow = slowCheck
                            Matter.Body.setVelocity(this, Vector.mult(Vector.normalise(this.velocity), tech.waveBeamSpeed * slowCheck));
                        }

                        if (this.dmgCoolDown < 1) {
                            q = Matter.Query.point(mob, this.position) // check if inside a mob
                            for (let i = 0; i < q.length; i++) {
                                this.dmgCoolDown = Math.floor(29 * Math.random());
                                let dmg = this.dmg
                                q[i].damage(dmg);
                                if (q[i].alive) {
                                    q[i].foundPlayer();
                                    Matter.Body.setVelocity(q[i], Vector.mult(q[i].velocity, 0.9))

                                    b.sympatheticPhonon(q[i])
                                }
                                // this.endCycle = 0; //bullet ends cycle after doing damage
                                if (q[i].damageReduction) {
                                    simulation.drawList.push({ //add dmg to draw queue
                                        x: this.position.x,
                                        y: this.position.y,
                                        radius: Math.log(dmg + 1.1) * 40 * q[i].damageReduction + 3,
                                        color: 'rgba(0,0,0,0.4)',
                                        time: simulation.drawTime
                                    });
                                }
                            }
                        } else {
                            this.dmgCoolDown--
                        }
                    },
                    wiggle() {
                        this.cycle++
                        const where = Vector.mult(transverse, this.amplitude * Math.cos(this.cycle * tech.waveFrequency))
                        Matter.Body.setPosition(this, Vector.add(this.position, where))
                    }
                });
                if (tech.isBulletTeleport) {
                    bullet[me].wiggle = function () {
                        this.cycle++
                        const where = Vector.mult(transverse, this.amplitude * Math.cos(this.cycle * tech.waveFrequency))
                        if (Math.random() < 0.005) {
                            if (Math.random() < 0.33) { //randomize position
                                const scale = 500 * Math.random()
                                Matter.Body.setPosition(this, Vector.add({
                                    x: scale * (Math.random() - 0.5),
                                    y: scale * (Math.random() - 0.5)
                                }, Vector.add(this.position, where)))
                            } else { //randomize position in velocity direction
                                const velocityScale = Vector.mult(this.velocity, 50 * (Math.random() - 0.5))
                                Matter.Body.setPosition(this, Vector.add(velocityScale, Vector.add(this.position, where)))
                            }

                        } else {
                            Matter.Body.setPosition(this, Vector.add(this.position, where))
                        }
                    }
                }
                let waveSpeedMap = 0.13
                let waveSpeedBody = 0.3
                if (tech.isPhaseVelocity) {
                    waveSpeedMap = 3.5
                    waveSpeedBody = 2
                    bullet[me].dmg *= 1.5
                }
                if (tech.waveReflections) {
                    bullet[me].reflectCycle = totalCycles / tech.waveReflections //tech.waveLengthRange
                    bullet[me].do = function () {
                        this.move()
                        this.query()
                        if (this.cycle > this.reflectCycle) {
                            this.reflectCycle += totalCycles / tech.waveReflections
                            Matter.Body.setVelocity(this, Vector.mult(this.velocity, -1));
                        }
                        this.wiggle()
                    }
                } else {
                    bullet[me].do = function () {
                        this.move()
                        this.query()
                        this.wiggle();
                    }
                }
                Matter.Body.setVelocity(bullet[me], {
                    x: tech.waveBeamSpeed * Math.cos(m.angle),
                    y: tech.waveBeamSpeed * Math.sin(m.angle)
                });
                const transverse = Vector.normalise(Vector.perp(bullet[me].velocity))
                this.wavePacketCycle++
            },
        },
        {
            name: "missiles", //4
            // description: `launch <strong>homing</strong> missiles that target mobs<br>missiles <strong class='explode' data-help='explode'>explode</strong> on contact with mobs<br><strong>5</strong> missiles per ${powerUps.orb.ammo()}`,
            descriptionFunction() {
                return `launch <strong>homing</strong> missiles that target mobs<br>missiles can <strong class='explode' data-help='explode'>explode</strong> after targeting<br><strong>${Number((0.5 * this.ammoPack).toFixed(1))}</strong> missiles per ${powerUps.orb.ammo()}`
            },
            ammo: 0,
            ammoPack: 2.3,
            defaultAmmoPack: 2.3,
            have: false,
            fireCycle: 0,
            do() { },
            fire() {
                const countReduction = Math.pow(0.86, tech.missileCount)
                m.fireCDcycle = m.cycle + tech.missileFireCD * b.fireCDscale / countReduction; // cool down
                let direction = { x: Math.cos(m.angle), y: Math.sin(m.angle) }
                if (tech.missileCount > 1) {
                    const push = Vector.mult(Vector.perp(direction), 0.2 * countReduction / Math.sqrt(tech.missileCount))
                    const sqrtCountReduction = Math.sqrt(countReduction)
                    const launchDelay = 6
                    let count = 0
                    let totalMissiles = tech.isMissileSide + tech.missileCount

                    const fireMissile = () => {
                        if (m.crouch) {
                            if (tech.isMissileSide) {
                                direction = Vector.rotate({ x: Math.cos(m.angle), y: Math.sin(m.angle) }, Math.PI / 2)
                                b.missile({ x: m.pos.x + 30 * direction.x, y: m.pos.y + 30 * direction.y }, m.angle + Math.PI / 2, 0, sqrtCountReduction)
                                totalMissiles--
                                if (totalMissiles > 0) {
                                    direction = Vector.rotate(direction, Math.PI)
                                    b.missile({ x: m.pos.x + 30 * direction.x, y: m.pos.y + 30 * direction.y }, m.angle - Math.PI / 2, 0, sqrtCountReduction)
                                    totalMissiles--
                                }
                            } else {
                                b.missile({ x: m.pos.x + 30 * direction.x, y: m.pos.y + 30 * direction.y }, m.angle, 20, sqrtCountReduction)
                                bullet[bullet.length - 1].force.x += 0.5 * push.x * (Math.random() - 0.5)
                                bullet[bullet.length - 1].force.y += 0.004 + 0.5 * push.y * (Math.random() - 0.5)
                                totalMissiles--
                            }
                        } else {
                            if (tech.isMissileSide) {
                                direction = Vector.rotate({ x: Math.cos(m.angle), y: Math.sin(m.angle) }, Math.PI / 2)
                                b.missile({ x: m.pos.x + 30 * direction.x, y: m.pos.y + 30 * direction.y }, m.angle + Math.PI / 2, 15, sqrtCountReduction)
                                totalMissiles--
                                if (totalMissiles > 0) {
                                    direction = Vector.rotate(direction, Math.PI)
                                    b.missile({ x: m.pos.x + 30 * direction.x, y: m.pos.y + 30 * direction.y }, m.angle - Math.PI / 2, 15, sqrtCountReduction)
                                    totalMissiles--
                                }
                            } else {
                                b.missile({ x: m.pos.x + 30 * direction.x, y: m.pos.y + 30 * direction.y }, m.angle, -15, sqrtCountReduction)
                                bullet[bullet.length - 1].force.x += push.x * (Math.random() - 0.5)
                                bullet[bullet.length - 1].force.y += 0.005 + push.y * (Math.random() - 0.5)
                                totalMissiles--
                            }
                        }
                    }


                    const onLevel = level.onLevel
                    simulation.ephemera.push({ //launch 1 missile every launchDelay game cycles
                        do() {
                            if (!m.alive || onLevel !== level.onLevel) {
                                simulation.removeEphemera(this)
                                return
                            }
                            if (m.isTimeDilated) return
                            count++
                            const start = bullet.length
                            if (!(count % launchDelay)) fireMissile()
                            b.muzzleCheck(start)
                            if (totalMissiles < 1 || !m.alive) simulation.removeEphemera(this)
                        }
                    })
                } else {
                    if (m.crouch) {
                        if (tech.isMissileSide) {
                            direction = Vector.rotate(direction, Math.PI / 2)
                            b.missile({ x: m.pos.x + 40 * direction.x, y: m.pos.y + 40 * direction.y }, m.angle + Math.PI / 2, 0)
                            // bullet[bullet.length - 1].force.y += 0.04 * (Math.random() - 0.2)
                            direction = Vector.rotate(direction, Math.PI)
                            b.missile({ x: m.pos.x + 40 * direction.x, y: m.pos.y + 40 * direction.y }, m.angle - Math.PI / 2, 0)
                            // bullet[bullet.length - 1].force.y += 0.04 * (Math.random() - 0.2)
                        } else {
                            b.missile({ x: m.pos.x + 40 * direction.x, y: m.pos.y + 40 * direction.y }, m.angle, 25)
                        }
                    } else {
                        if (tech.isMissileSide) {
                            direction = Vector.rotate(direction, Math.PI / 2)
                            b.missile({ x: m.pos.x + 40 * direction.x, y: m.pos.y + 40 * direction.y }, m.angle + Math.PI / 2, 25)
                            // bullet[bullet.length - 1].force.y += 0.04 * (Math.random() - 0.2)
                            direction = Vector.rotate(direction, Math.PI)
                            b.missile({ x: m.pos.x + 40 * direction.x, y: m.pos.y + 40 * direction.y }, m.angle - Math.PI / 2, 25)
                            // bullet[bullet.length - 1].force.y += 0.04 * (Math.random() - 0.2)
                        } else {
                            b.missile({ x: m.pos.x + 40 * direction.x, y: m.pos.y + 40 * direction.y }, m.angle, -12)
                            bullet[bullet.length - 1].force.y += 0.04 * (Math.random() - 0.2)
                        }
                    }
                }
            }
        }, {
            name: "grenades", //5
            // description: `lob a single <strong>bouncy</strong> projectile<br><strong class='explode' data-help='explode'>explodes</strong> on <strong>contact</strong> or after one second<br><strong>7</strong> grenades per ${powerUps.orb.ammo()}`,
            descriptionFunction() {
                return `lob a single <strong>bouncy</strong> projectile<br><strong class='explode' data-help='explode'>explodes</strong> on <strong>contact</strong> or after <strong>1.3</strong> seconds<br><strong>${Number((0.5 * this.ammoPack).toFixed(1))}</strong> grenades per ${powerUps.orb.ammo()}`
            },
            ammo: 0,
            ammoPack: 3.2,
            defaultAmmoPack: 3.2,
            have: false,
            do() { }, //do is set in b.setGrenadeMode()
            fire() {
                const countReduction = Math.pow(0.93, tech.missileCount)
                const cd = tech.isNeutronBomb ? (m.crouch ? 45 : 25) : (m.crouch ? 35 : 27)
                m.fireCDcycle = m.cycle + Math.floor(cd * b.fireCDscale / countReduction); // cool down
                const where = {
                    x: m.pos.x + 30 * Math.cos(m.angle),
                    y: m.pos.y + 30 * Math.sin(m.angle)
                }
                const SPREAD = m.crouch ? 0.12 : 0.2
                let angle = m.angle - SPREAD * (tech.missileCount - 1) / 2;
                for (let i = 0; i < tech.missileCount; i++) {
                    b.grenade(where, angle, countReduction) //function(where = { x: m.pos.x + 30 * Math.cos(m.angle), y: m.pos.y + 30 * Math.sin(m.angle) }, angle = m.angle, size = 1)
                    angle += SPREAD
                }
            },
        }, {
            name: "spores", //6
            // description: `toss a <strong class='spore' data-help='spore' style='letter-spacing: 2px;'>sporangium</strong> that discharges <strong class='spore' data-help='spore' style='letter-spacing: 2px;'>spores</strong><br><strong class='spore' data-help='spore' style='letter-spacing: 2px;'>spores</strong> seek out nearby mobs<br><strong>2-3</strong> sporangium per ${powerUps.orb.ammo()}`,
            descriptionFunction() {
                return `toss <strong class='spore' data-help='spore' style='letter-spacing: 2px;'>sporangium</strong> that discharges ${b.guns[6].nameString("s")}<br>${b.guns[6].nameString("s")} seek out nearby mobs<br><strong>${Number((0.5 * this.ammoPack).toFixed(1))}</strong> sporangium per ${powerUps.orb.ammo()}`
            },
            ammo: 0,
            ammoPack: 1.22,
            defaultAmmoPack: 1.22,
            have: false,
            nameString(suffix = "") {
                if (tech.isSporeFlea) {
                    return `<strong class='spore' data-help='spore' style='letter-spacing: -0.8px;'>flea${suffix}</strong>`
                } else if (tech.isSporeWorm) {
                    return `<strong class='spore' data-help='spore' style='letter-spacing: -0.8px;'>worm${suffix}</strong>`
                } else {
                    return `<strong class='spore' data-help='spore' style='letter-spacing: 2px;'>spore${suffix}</strong>`
                }
            },
            do() {
                if (!input.field && m.crouch) {
                    const cycles = 110
                    const speed = 24
                    const g = 0.0955 //get this from just testing
                    const v = {
                        x: speed * Math.cos(m.angle),
                        y: speed * Math.sin(m.angle)
                    }
                    ctx.strokeStyle = "rgba(68, 68, 68, 0.2)" //color.map
                    ctx.lineWidth = 2
                    ctx.beginPath()
                    for (let i = 0.5, len = 15; i < len + 1; i++) {
                        const time = cycles * i / len
                        ctx.lineTo(m.pos.x + time * v.x, m.pos.y + time * v.y + g * time * time)
                    }
                    ctx.stroke()
                }
            },
            fire() {
                const me = bullet.length;
                const dir = m.angle;
                bullet[me] = Bodies.polygon(m.pos.x + 30 * Math.cos(m.angle), m.pos.y + 30 * Math.sin(m.angle), 20, 4.5, b.fireAttributes(dir, false));
                b.fireProps(m.crouch ? 40 : 20, m.crouch ? 24 : 18, dir, me); //cd , speed
                Matter.Body.setDensity(bullet[me], 0.000001);
                bullet[me].endCycle = simulation.cycle + 480 + Math.max(0, 120 - 2 * bullet.length);
                bullet[me].frictionAir = 0;
                bullet[me].friction = 0.5;
                bullet[me].radius = 4.5;
                bullet[me].maxRadius = 30;
                bullet[me].restitution = 0.3;
                bullet[me].minDmgSpeed = 0;
                bullet[me].totalSpores = 8 + 2 * tech.isSporeFreeze + 5 * tech.isSporeColony
                bullet[me].stuck = function () { };
                bullet[me].beforeDmg = function () { };
                bullet[me].do = function () {
                    function onCollide(that) {
                        that.collisionFilter.mask = 0; //non collide with everything
                        Matter.Body.setVelocity(that, { x: 0, y: 0 });
                        that.do = that.grow;
                    }
                    const mobCollisions = Matter.Query.collides(this, mob)
                    if (mobCollisions.length) {
                        onCollide(this)
                        this.stuckTo = mobCollisions[0].bodyA
                        if (tech.isZombieMobs) this.stuckTo.isSoonZombie = true
                        if (this.stuckTo.isVerticesChange) {
                            this.stuckToRelativePosition = { x: 0, y: 0 }
                        } else {
                            //find the relative position for when the mob is at angle zero by undoing the mobs rotation
                            this.stuckToRelativePosition = Vector.rotate(Vector.sub(this.position, this.stuckTo.position), -this.stuckTo.angle)
                        }
                        this.stuck = function () {
                            if (this.stuckTo && this.stuckTo.alive) {
                                const rotate = Vector.rotate(this.stuckToRelativePosition, this.stuckTo.angle) //add in the mob's new angle to the relative position vector
                                Matter.Body.setPosition(this, Vector.add(Vector.add(rotate, this.stuckTo.velocity), this.stuckTo.position))
                                Matter.Body.setVelocity(this, this.stuckTo.velocity); //so that it will move properly if it gets unstuck
                            } else {
                                this.collisionFilter.mask = cat.map; //non collide with everything but map
                                this.stuck = function () {
                                    this.force.y += this.mass * 0.0006;
                                }
                            }
                        }
                    } else {
                        const bodyCollisions = Matter.Query.collides(this, body)
                        if (bodyCollisions.length) {
                            if (!bodyCollisions[0].bodyA.isNonStick) {
                                onCollide(this)
                                this.stuckTo = bodyCollisions[0].bodyA
                                //find the relative position for when the mob is at angle zero by undoing the mobs rotation
                                this.stuckToRelativePosition = Vector.rotate(Vector.sub(this.position, this.stuckTo.position), -this.stuckTo.angle)
                            } else {
                                this.do = this.grow;
                            }
                            this.stuck = function () {
                                if (this.stuckTo) {
                                    const rotate = Vector.rotate(this.stuckToRelativePosition, this.stuckTo.angle) //add in the mob's new angle to the relative position vector
                                    Matter.Body.setPosition(this, Vector.add(Vector.add(rotate, this.stuckTo.velocity), this.stuckTo.position))
                                    // Matter.Body.setVelocity(this, this.stuckTo.velocity); //so that it will move properly if it gets unstuck
                                } else {
                                    this.force.y += this.mass * 0.0007;
                                }
                            }
                        } else {
                            if (Matter.Query.collides(this, map).length) {
                                onCollide(this)
                            } else { //if colliding with nothing just fall
                                this.force.y += this.mass * 0.0007;
                            }
                        }
                    }
                    //draw green glow
                    ctx.fillStyle = "rgba(0,200,125,0.16)";
                    ctx.beginPath();
                    ctx.arc(this.position.x, this.position.y, this.maxRadius, 0, 2 * Math.PI);
                    ctx.fill();
                }
                bullet[me].grow = function () {
                    this.stuck(); //runs different code based on what the bullet is stuck to
                    let scale = 1.01
                    if (tech.isSporeGrowth && !(simulation.cycle % 40)) { //release a spore
                        if (tech.isSporeFlea) {
                            if (!(simulation.cycle % 80)) {
                                const speed = 10 + 5 * Math.random()
                                const angle = 2 * Math.PI * Math.random()
                                b.flea(this.position, {
                                    x: speed * Math.cos(angle),
                                    y: speed * Math.sin(angle)
                                })
                            }
                        } else if (tech.isSporeWorm) {
                            if (!(simulation.cycle % 80)) b.worm(this.position)
                        } else {
                            if (this.stuckTo) {
                                const unit = Vector.rotate({ x: 1, y: 0 }, 6.28 * Math.random())
                                const v = Vector.add(this.stuckTo.velocity, Vector.mult(unit, 3 + 10 * Math.random()))
                                b.spore(this.position, v)
                            } else {
                                b.spore(this.position)
                            }
                        }
                        scale = 0.96
                        if (this.stuckTo && this.stuckTo.alive) scale = 0.9
                        Matter.Body.scale(this, scale, scale);
                        this.radius *= scale
                    } else {
                        if (this.stuckTo && this.stuckTo.alive) scale = 1.03
                        Matter.Body.scale(this, scale, scale);
                        this.radius *= scale
                        if (this.radius > this.maxRadius) this.endCycle = 0;
                    }
                    //draw green glow
                    ctx.fillStyle = "rgba(0,200,125,0.16)";
                    ctx.beginPath();
                    ctx.arc(this.position.x, this.position.y, this.maxRadius, 0, 2 * Math.PI);
                    ctx.fill();
                };
                //spawn bullets on end
                bullet[me].onEnd = function () {
                    let len
                    let count = 0 //used in for loop below
                    const things = [
                        () => { //spore
                            if (this.stuckTo) {
                                const unit = Vector.rotate({ x: 1, y: 0 }, 6.28 * Math.random())
                                const v = Vector.add(this.stuckTo.velocity, Vector.mult(unit, 3 + 10 * Math.random()))
                                b.spore(this.position, v)
                            } else {
                                b.spore(this.position)
                            }
                        },
                        () => { //worm
                            count++ //count as 2 things
                            b.worm(this.position)
                        },
                        () => { //flea
                            count++ //count as 2 things
                            const speed = 10 + 5 * Math.random()
                            const angle = 2 * Math.PI * Math.random()
                            b.flea(this.position, {
                                x: speed * Math.cos(angle),
                                y: speed * Math.sin(angle)
                            })
                        },
                        () => { // drones
                            b.drone(this.position)
                        },
                        () => { // ice IX
                            b.iceIX(1, Math.random() * 2 * Math.PI, this.position)
                        },
                        () => { //missile
                            count++ //count as 2 things
                            b.missile(this.position, -Math.PI / 2 + 0.5 * (Math.random() - 0.5), 0, 1)
                        },
                        () => { //nail
                            b.targetedNail(this.position, 1, 39 + 6 * Math.random())
                        },
                        () => { //super ball
                            const speed = 36
                            const angle = 2 * Math.PI * Math.random()
                            b.superBall(this.position, {
                                x: speed * Math.cos(angle),
                                y: speed * Math.sin(angle)
                            }, 11 * tech.bulletSize)
                        },
                    ]

                    for (len = this.totalSpores; count < len; count++) {
                        if (tech.isSporeColony && Math.random() < 0.33) {
                            things[Math.floor(Math.random() * things.length)]()
                        } else if (tech.isSporeFlea) {
                            things[2]()
                        } else if (tech.isSporeWorm) {
                            things[1]()
                        } else {
                            things[0]() //spores
                        }
                    }
                    // } else if (tech.isSporeFlea) {
                    //     for (let i = 0, len = this.totalSpores; i < len; i++) things[2]()
                    // } else if (tech.isSporeWorm) {
                    //     for (let i = 0, len = this.totalSpores; i < len; i++) things[1]()
                    // } else {
                    //     for (let i = 0; i < this.totalSpores; i++) things[0]()
                    // }
                    if (tech.isStun) b.AoEStunEffect(this.position, 600, 270 + 120 * Math.random()); //AoEStunEffect(where, range, cycles = 120 + 60 * Math.random()) {
                }
            }
        }, {
            name: "drones", //7
            descriptionFunction() {
                return `deploy <strong>drones</strong> that smash into mobs<br>drones <strong>collect</strong> nearby power ups<br><strong>${Number((0.5 * this.ammoPack).toFixed(1))}</strong> drones per ${powerUps.orb.ammo()}`
            },
            ammo: 0,
            ammoPack: 8.2,
            defaultAmmoPack: 8.2,
            have: false,
            do() { },
            fire() {
                if (tech.isDroneRadioactive) {
                    if (m.crouch) {
                        b.droneRadioactive({
                            x: m.pos.x + 30 * Math.cos(m.angle) + 10 * (Math.random() - 0.5),
                            y: m.pos.y + 30 * Math.sin(m.angle) + 10 * (Math.random() - 0.5)
                        }, 45)
                        m.fireCDcycle = m.cycle + Math.floor(45 * b.fireCDscale); // cool down
                    } else {
                        b.droneRadioactive({
                            x: m.pos.x + 30 * Math.cos(m.angle) + 10 * (Math.random() - 0.5),
                            y: m.pos.y + 30 * Math.sin(m.angle) + 10 * (Math.random() - 0.5)
                        }, 10)
                        m.fireCDcycle = m.cycle + Math.floor(25 * b.fireCDscale); // cool down
                    }
                } else {
                    if (m.crouch) {
                        b.drone({
                            x: m.pos.x + 30 * Math.cos(m.angle) + 5 * (Math.random() - 0.5),
                            y: m.pos.y + 30 * Math.sin(m.angle) + 5 * (Math.random() - 0.5)
                        }, 50)
                        m.fireCDcycle = m.cycle + Math.floor(4 * b.fireCDscale); // cool down
                    } else {
                        b.drone({
                            x: m.pos.x + 30 * Math.cos(m.angle) + 10 * (Math.random() - 0.5),
                            y: m.pos.y + 30 * Math.sin(m.angle) + 10 * (Math.random() - 0.5)
                        }, 15)
                        m.fireCDcycle = m.cycle + Math.floor(3 * b.fireCDscale); // cool down
                    }
                }
            }
        },
        {
            name: "foam", //8
            descriptionFunction() {
                return `spray bubbly <strong data-help='foam'>foam</strong> that <strong>sticks</strong> to mobs<br><strong class='color-s' data-help='slow'>slows</strong> mobs and does <strong class='color-d' data-help='damage'>damage</strong> over time<br><strong>${Number((0.5 * this.ammoPack).toFixed(1))}</strong> bubbles per ${powerUps.orb.ammo()}`
            },
            ammo: 0,
            ammoPack: 12.6,
            defaultAmmoPack: 12.6,
            have: false,
            charge: 0,
            isDischarge: false,
            knockBack: 0.0005, //set in tech: cavitation
            applyKnock(velocity) { //in the player's own directions, firing at their feet lifts them more
                const side = -this.knockBack * m.side(velocity)
                const down = -this.knockBack * m.down(velocity)
                const lift = down < 0 ? 4.3 * down : down
                if (!m.onGround) {
                    m.addForce(0.7 * side, lift)
                } else if (m.crouch) {
                    m.addForce(0.1 * side, 0) //no vertical force in crouched
                } else {
                    m.addForce(0.4 * side, lift)
                }

            },
            chooseFireMethod() {
                if (tech.isFoamPressure) {
                    this.do = this.doCharges
                    this.fire = this.fireCharges
                } else {
                    this.do = this.doStream
                    this.fire = this.fireStream
                }
            },
            doStream() { },
            sprayBubble(spread, speedFromRadius) { //fire 1 bubble from in front of the player
                if (tech.isLaminarFoam) spread = 0 //laminar flow: every bubble has the same size, speed, and direction
                const radius = (tech.isLaminarFoam ? 9 : 5 + 8 * Math.random()) + (tech.isAmmoFoamSize && this.ammo < 300) * 12
                const SPEED = speedFromRadius(radius) * (tech.isLaminarFoam ? 2 : 1)
                const dir = m.angle + (tech.isLaminarFoam ? 0 : 0.15 * (Math.random() - 0.5))
                const carry = m.toWorld(0.7 * m.side(player.velocity), 0.5 * m.down(player.velocity))
                const velocity = { x: carry.x + SPEED * Math.cos(dir), y: carry.y + SPEED * Math.sin(dir) }
                const r = 30 * player.scale
                const position = { x: m.pos.x + r * Math.cos(m.angle), y: m.pos.y + r * Math.sin(m.angle) }
                const foam = b.foam(position, Vector.rotate(velocity, spread), radius)
                if (tech.isLaminarFoam) { //falls, slows mobs more, and pushes them back
                    foam.isLaminar = true
                    foam.scale = Math.pow(foam.scale, 1 / 1.3) //shrinks slower, 1.3x duration
                }
                this.applyKnock(velocity)
            },
            fireStream() {
                const spread = (m.crouch ?
                    0.04 * (Math.random() - 0.5) + 0.09 * Math.sin(m.cycle * 0.12) :
                    0.23 * (Math.random() - 0.5) + 0.15 * Math.sin(m.cycle * 0.12)
                )
                this.sprayBubble(spread, radius => (m.crouch ? 1.2 : 1) * Math.max(2, 14 - radius * 0.25))
                m.fireCDcycle = m.cycle + Math.floor(1.5 * b.fireCDscale);
            },
            doCharges() {
                if (this.charge > 0) {
                    //draw charge level
                    ctx.fillStyle = "rgba(0,50,50,0.3)";
                    ctx.beginPath();
                    const radius = 5 * Math.sqrt(this.charge)
                    const mag = 11 + radius
                    ctx.arc(m.pos.x + mag * Math.cos(m.angle), m.pos.y + mag * Math.sin(m.angle), radius, 0, 2 * Math.PI);
                    ctx.fill();

                    if (this.isDischarge && m.cycle % 2 && !m.isTimeDilated) {
                        const spread = (m.crouch ? 0.04 : 0.5) * (Math.random() - 0.5)
                        this.sprayBubble(spread, radius => (m.crouch ? 1.2 : 1) * 10 - radius * 0.4 + Math.min(5, Math.sqrt(this.charge)))
                        this.charge -= 0.75
                        m.fireCDcycle = m.cycle + 2; //disable firing and adding more charge until empty
                    } else if (!input.fire) {
                        this.isDischarge = true;
                    }
                } else {
                    if (this.isDischarge) {
                        m.fireCDcycle = m.cycle + Math.floor(25 * b.fireCDscale);
                    }
                    this.isDischarge = false
                }
            },
            fireCharges() { //same spray as fireStream, but builds up charge for doCharges to discharge
                this.fireStream()
                this.charge += 1 + tech.isCapacitor
            },
            fire() { },
            do() { },
        },
        {
            name: "harpoon", //9
            // description: `throw a <strong>self-steering</strong> harpoon that uses <strong class='energy' data-help='energy'>energy</strong><br>to <strong>retract</strong> and refund its <strong class='color-ammo'>ammo</strong> cost<br><strong>1-2</strong> harpoons per ${powerUps.orb.ammo()}`,
            descriptionFunction() {
                let menu = ""
                if (this.modes().length > 1 && simulation.paused && !simulation.isChoosing && !build.isExperimentSelection) {
                    menu = `<select aria-label="harpoon mode" onclick="event.stopPropagation()" onchange="tech.inputHTML.harpoonMode(this.value)" style="float: right;">${this.modes().map(name => `<option value="${name}"${name === this.mode ? " selected" : ""}>${name}</option>`).join("")}</select>`
                }
                return `${this.mode === "sweep" ? "swing" : "throw"} a <strong>harpoon</strong> that uses <strong class='energy' data-help='energy'>energy</strong> to <strong>retract</strong><br><strong>harpoons</strong> refund <strong class='color-ammo'>ammo</strong><br><strong>${Number((0.5 * this.ammoPack).toFixed(1))}</strong> harpoons per ${powerUps.orb.ammo()}${menu}`
            },
            harpoonName() {
                return "<strong>" + (tech.isMaul ? "maul" : (tech.isRebar ? "rebar" : "harpoon")) + "</strong>"
            },
            ammo: 0,
            ammoPack: 0.77, //setMode changes this for railgun
            defaultAmmoPack: 0.77,
            have: false,
            fire() { },
            do() { },
            chooseFireMethod() {
                if (!this.modes().includes(this.mode)) this.mode = this.modes()[0] //like at the start of a run
                if (this.mode === "railgun") {
                    this.do = this.railDo
                    this.fire = this.railFire
                    // } else if (tech.isGrapple) {
                    //     this.do = () => { }
                    //     this.fire = this.grappleFire
                } else if (this.mode === "sweep") {
                    this.do = () => { }
                    this.fire = this.swingFire
                } else {
                    this.do = () => { }
                    this.fire = this.harpoonFire
                }
            },
            mode: "stab", //stab, sweep, or railgun, alternator and railgun let you pick it from a drop down when paused
            railAmmoRemainder: 0, //railgun rounds left over while the displayed ammo is in whole retracting harpoons
            onAmmoReset() {
                this.railAmmoRemainder = 0
            },
            modes() { //the modes you can pick right now
                const modes = ["stab"]
                if (tech.isRailEnergy) modes.push("sweep") //alternator
                if (tech.isRailGun) modes.push("railgun")
                return modes
            },
            setMode(mode) {
                const modes = this.modes()
                if (!modes.includes(mode)) mode = modes[modes.length - 1] //like railgun after losing alternator, or sweep after losing railgun
                const isRail = mode === "railgun"
                if (isRail !== (this.mode === "railgun")) { //railgun harpoons are denser and can't retract, so railgun ammo comes in 6x as many
                    if (this.charge > 0) { //drop a railgun charge and give back its ammo
                        this.charge = 0
                        this.ammo++
                    }
                    tech.harpoonDensity += isRail ? 0.003 : -0.003
                    if (isRail) {
                        this.ammoPack *= 3
                        this.ammo = this.ammo * 6 + this.railAmmoRemainder
                        this.railAmmoRemainder = 0
                    } else {
                        this.ammoPack /= 3
                        this.railAmmoRemainder = Number.isFinite(this.ammo) ? this.ammo % 6 : 0
                        this.ammo = Math.floor(this.ammo / 6)
                    }
                    simulation.updateGunHUD()
                }
                this.mode = mode
                this.chooseFireMethod()
            },
            swingDirection: 1, //sweep, 1 is clockwise
            swingCycle: -1000, //when the last swing started, so quick swings go back and forth
            swingFire() { //sweep
                b.harpoonSwing(!b.isFreeShot()) //a free crouched shot didn't cost ammo, so it can't refund any
                const tune = b.harpoonSwingTuning
                m.fireCDcycle = m.cycle + tune.cooldown * (m.crouch ? tune.crouchCooldown : 1) * b.fireCDscale * (tech.isBreakHarpoon ? 0.5 : 1) + 60 * (m.energy < 0.05) + tech.extraHarpoons * tune.smeltDelay
            },
            charge: 0,
            railDo() {
                if (this.charge > 0) {
                    const DRAIN = 0.002 * (tech.isRailEnergy ? 0.05 : 1) //alternator
                    //exit railgun charging without firing
                    if (m.energy < DRAIN) {
                        this.charge = 0
                        b.refundAmmo()
                        return
                    }
                    //fire
                    if ((!input.fire && this.charge > 0.6)) {
                        const where = {
                            x: m.pos.x + 30 * Math.cos(m.angle),
                            y: m.pos.y + 30 * Math.sin(m.angle)
                        }
                        const closest = {
                            distance: 10000,
                            target: null
                        }
                        //push away blocks and mobs
                        const range = 600 + 500 * this.charge
                        for (let i = 0, len = mob.length; i < len; ++i) { //push away mobs when firing
                            if (!mob[i].isUnblockable) {
                                const SUB = Vector.sub(mob[i].position, m.pos)
                                const DISTANCE = Vector.magnitude(SUB)
                                if (DISTANCE < range + mob[i].radius) {
                                    const DEPTH = 100 + Math.min(range - DISTANCE + mob[i].radius, 1500)
                                    const FORCE = Vector.mult(Vector.normalise(SUB), 0.0015 * Math.sqrt(DEPTH) * mob[i].mass)
                                    mob[i].force.x += FORCE.x;
                                    mob[i].force.y += FORCE.y;

                                    let dmg = (mob[i].isDropPowerUp ? 350 : 1100) * tech.harpoonDensity * this.charge
                                    simulation.drawList.push({ //add dmg to draw queue
                                        x: mob[i].position.x,
                                        y: mob[i].position.y,
                                        radius: Math.log(dmg + 1.1) * 40 * mob[i].damageReduction + 3,
                                        color: 'rgba(100, 0, 200, 0.4)',
                                        time: 15
                                    });
                                    mob[i].damage(dmg);
                                }
                            }
                        }
                        for (let i = 0, len = body.length; i < len; ++i) { //push away blocks when firing
                            if (body[i].isStatic) continue
                            const SUB = Vector.sub(body[i].position, m.pos)
                            const DISTANCE = Vector.magnitude(SUB)
                            if (DISTANCE < range) {
                                const DEPTH = Math.min(range - DISTANCE, 500)
                                const FORCE = Vector.mult(Vector.normalise(SUB), 0.003 * Math.sqrt(DEPTH) * body[i].mass)
                                body[i].force.x += FORCE.x;
                                body[i].force.y += FORCE.y - body[i].mass * simulation.g * 1.5; //kick up a bit to give them some arc
                            }
                        }
                        for (let i = 0, len = powerUp.length; i < len; ++i) { //push away blocks when firing
                            const SUB = Vector.sub(powerUp[i].position, m.pos)
                            const DISTANCE = Vector.magnitude(SUB)
                            if (DISTANCE < range) {
                                const DEPTH = Math.min(range - DISTANCE, 500)
                                const FORCE = Vector.mult(Vector.normalise(SUB), 0.002 * Math.sqrt(DEPTH) * powerUp[i].mass)
                                powerUp[i].force.x += FORCE.x;
                                powerUp[i].force.y += FORCE.y - powerUp[i].mass * simulation.g * 1.5; //kick up a bit to give them some arc
                            }
                        }
                        //draw little dots near the edge of range
                        for (let i = 0, len = 10 + 25 * this.charge; i < len; i++) {
                            const unit = Vector.rotate({ x: 1, y: 0 }, 6.28 * Math.random())
                            const where = Vector.add(m.pos, Vector.mult(unit, range * (0.6 + 0.3 * Math.random())))
                            simulation.drawList.push({
                                x: where.x,
                                y: where.y,
                                radius: 5 + 12 * Math.random(),
                                color: "rgba(100, 0, 200, 0.1)",
                                time: Math.floor(5 + 35 * Math.random())
                            });
                        }

                        const recoil = Vector.mult(Vector.normalise(Vector.sub(where, m.pos)), m.crouch ? 0.03 : 0.06)
                        player.force.x -= recoil.x
                        player.force.y -= recoil.y
                        const harpoonSize = tech.isLargeHarpoon ? 1 + 0.07 * Math.sqrt(this.ammo) : 1
                        const thrust = 0.15 * (this.charge)
                        if (tech.extraHarpoons) {
                            let targetCount = 0
                            const SPREAD = 0.06 + 0.05 * (!m.crouch)
                            let angle = m.angle - SPREAD * tech.extraHarpoons / 2;
                            const dir = { x: Math.cos(m.angle), y: Math.sin(m.angle) }; //aim direction, used in dot product

                            for (let i = 0, len = mob.length; i < len; ++i) {
                                if (mob[i].alive && !mob[i].isBadTarget && !mob[i].shield && !Matter.Query.rayAny(map, m.pos, mob[i].position) && !mob[i].isInvulnerable) {
                                    const dot = Vector.dot(dir, Vector.normalise(Vector.sub(mob[i].position, m.pos))) //the dot product of diff and dir will return how much over lap between the vectors
                                    const dist = Vector.magnitude(Vector.sub(where, mob[i].position))
                                    if (dot > 0.95 - Math.min(dist * 0.00015, 0.3)) { //lower dot product threshold for targeting then if you only have one harpoon //target closest mob that player is looking at and isn't too close to target
                                        // if (this.ammo > -1) {
                                        //     this.ammo--
                                        b.harpoon(where, m.crouch ? null : mob[i], angle, harpoonSize, false, 35, false, thrust) //harpoon(where, target, angle = m.angle, harpoonSize = 1, isReturn = false, totalCycles = 35, isReturnAmmo = true, thrust = 0.1) {
                                        angle += SPREAD
                                        targetCount++
                                        if (targetCount > tech.extraHarpoons) break
                                        // }
                                    }
                                }
                            }
                            //if more harpoons and no targets left
                            if (targetCount < tech.extraHarpoons + 1) {
                                const num = tech.extraHarpoons + 1 - targetCount
                                for (let i = 0; i < num; i++) {
                                    b.harpoon(where, null, angle, harpoonSize, false, 35, false, thrust)
                                    angle += SPREAD
                                }
                            }
                            simulation.updateGunHUD();
                        } else {
                            //look for closest mob in player's LoS
                            const dir = {
                                x: Math.cos(m.angle),
                                y: Math.sin(m.angle)
                            }; //make a vector for the player's direction of length 1; used in dot product
                            for (let i = 0, len = mob.length; i < len; ++i) {
                                if (mob[i].alive && !mob[i].isBadTarget && !Matter.Query.rayAny(map, m.pos, mob[i].position) && !mob[i].isInvulnerable) {
                                    const dot = Vector.dot(dir, Vector.normalise(Vector.sub(mob[i].position, m.pos))) //the dot product of diff and dir will return how much over lap between the vectors
                                    const dist = Vector.magnitude(Vector.sub(where, mob[i].position))
                                    if (dist < closest.distance && dot > 0.98 - Math.min(dist * 0.00014, 0.3)) { //target closest mob that player is looking at and isn't too close to target
                                        closest.distance = dist
                                        closest.target = mob[i]
                                    }
                                }
                            }
                            b.harpoon(where, closest.target, m.angle, harpoonSize, false, 35, false, thrust)
                        }

                        this.charge = 0;
                    } else { //charging
                        if (tech.isFireMoveLock) {
                            m.setVelocity(0, -55 * player.mass * simulation.g) //undo gravity before it is added
                            player.force.x = 0
                            player.force.y = 0
                        }
                        m.fireCDcycle = Math.max(m.fireCDcycle, m.cycle + 10) //can't fire until mouse is released, and don't shorten a longer cooldown, like from salvo
                        // const previousCharge = this.charge

                        //small b.fireCDscale = faster shots, b.fireCDscale=1 = normal shot,  big b.fireCDscale = slower chot
                        // let smoothRate = tech.isCapacitor ? 0.85 : Math.min(0.998, 0.985 * (0.98 + 0.02 * b.fireCDscale))
                        const rate = Math.sqrt(b.fireCDscale) * tech.railChargeRate * (tech.isCapacitor ? 0.6 : 1) * (m.crouch ? 0.8 : 1)
                        let smoothRate = Math.min(0.998, 0.94 + 0.05 * rate)


                        this.charge = 1 - smoothRate + this.charge * smoothRate
                        if (m.energy > DRAIN) m.energy -= DRAIN

                        //draw magnetic field
                        const X = m.pos.x
                        const Y = m.pos.y
                        const unitVector = {
                            x: Math.cos(m.angle),
                            y: Math.sin(m.angle)
                        }
                        const unitVectorPerp = Vector.perp(unitVector)

                        function magField(mag, arc) {
                            ctx.moveTo(X, Y);
                            ctx.bezierCurveTo(
                                X + unitVector.x * mag, Y + unitVector.y * mag,
                                X + unitVector.x * mag + unitVectorPerp.x * arc, Y + unitVector.y * mag + unitVectorPerp.y * arc,
                                X + unitVectorPerp.x * arc, Y + unitVectorPerp.y * arc)
                            ctx.bezierCurveTo(
                                X - unitVector.x * mag + unitVectorPerp.x * arc, Y - unitVector.y * mag + unitVectorPerp.y * arc,
                                X - unitVector.x * mag, Y - unitVector.y * mag,
                                X, Y)
                        }
                        ctx.fillStyle = `rgba(50,0,100,0.05)`;
                        const magSize = 8 * this.charge * tech.railChargeRate ** 3
                        const arcSize = 6 * this.charge * tech.railChargeRate ** 3
                        for (let i = 3; i < 7; i++) {
                            const MAG = magSize * i * i * (0.93 + 0.07 * Math.random())
                            const ARC = arcSize * i * i * (0.93 + 0.07 * Math.random())
                            ctx.beginPath();
                            magField(MAG, ARC)
                            magField(MAG, -ARC)
                            ctx.fill();
                        }
                    }
                }
            },
            railFire() {
                m.fireCDcycle = m.cycle + 10 //can't fire until mouse is released
                this.charge += 0.00001
            },
            harpoonFire() {
                const where = {
                    x: m.pos.x + 30 * Math.cos(m.angle),
                    y: m.pos.y + 30 * Math.sin(m.angle)
                }
                const closest = {
                    distance: 10000,
                    target: null
                }
                //look for closest mob in player's LoS
                const harpoonSize = (tech.isLargeHarpoon ? 1 + 0.1 * Math.sqrt(this.ammo) : 1) //* (m.crouch ? 0.7 : 1)
                const totalCycles = 6.5 * (tech.isUHMWPE ? 1 + 0.013 * Math.min(110, this.ammo) : 1) * Math.sqrt(harpoonSize)

                if (tech.extraHarpoons && !m.crouch) { //multiple harpoons
                    const SPREAD = 0.2
                    let angle = m.angle - SPREAD * tech.extraHarpoons / 2;
                    const dir = { x: Math.cos(m.angle), y: Math.sin(m.angle) }; //aim direction, used in dot product
                    const range = 450 * (tech.isUHMWPE ? 1 + 0.012 * Math.min(110, this.ammo) : 1)
                    let targetCount = 0
                    for (let i = 0, len = mob.length; i < len; ++i) {
                        if (mob[i].alive && !mob[i].isBadTarget && !mob[i].shield && !Matter.Query.rayAny(map, m.pos, mob[i].position) && !mob[i].isInvulnerable) {
                            const dot = Vector.dot(dir, Vector.normalise(Vector.sub(mob[i].position, m.pos))) //the dot product of diff and dir will return how much over lap between the vectors
                            const dist = Vector.magnitude(Vector.sub(where, mob[i].position))
                            if (dist < range && dot > 0.9) { //lower dot product threshold for targeting then if you only have one harpoon //target closest mob that player is looking at and isn't too close to target
                                if (this.ammo > 0) {
                                    this.ammo--
                                    b.harpoon(where, mob[i], angle, harpoonSize, true, totalCycles) //Vector.angle(Vector.sub(where, mob[i].position), { x: 0, y: 0 })
                                    angle += SPREAD
                                    targetCount++
                                    if (targetCount > tech.extraHarpoons) break
                                }
                            }
                        }
                    }
                    //if more harpoons and no targets left
                    if (targetCount < tech.extraHarpoons + 1) {
                        b.queueHarpoons({ num: tech.extraHarpoons + 1 - targetCount, angle: m.angle - SPREAD * tech.extraHarpoons / 2, spread: SPREAD, harpoonSize, totalCycles })
                    }
                    this.ammo++ //make up for the ammo used up in fire()
                    simulation.updateGunHUD();

                } else { //m.crouch makes a single harpoon with longer range
                    const dir = {
                        x: Math.cos(m.angle),
                        y: Math.sin(m.angle)
                    }; //make a vector for the player's direction of length 1; used in dot product
                    for (let i = 0, len = mob.length; i < len; ++i) {
                        if (mob[i].alive && !mob[i].isBadTarget && !Matter.Query.rayAny(map, m.pos, mob[i].position) && !mob[i].isInvulnerable) {
                            const dot = Vector.dot(dir, Vector.normalise(Vector.sub(mob[i].position, m.pos))) //the dot product of diff and dir will return how much over lap between the vectors
                            const dist = Vector.magnitude(Vector.sub(where, mob[i].position))
                            if (dist < closest.distance && dot > 0.98 - Math.min(dist * 0.00014, 0.3)) { //target closest mob that player is looking at and isn't too close to target
                                closest.distance = dist
                                closest.target = mob[i]
                            }
                        }
                    }
                    const isReturnAmmo = !b.isFreeShot() //a free crouched shot didn't cost ammo, so it can't refund any
                    if (m.crouch && m.onGround) {
                        b.harpoon(where, null, m.angle, harpoonSize, true, 1.6 * totalCycles, isReturnAmmo) //    harpoon(where, target, angle = m.angle, harpoonSize = 1, isReturn = false, totalCycles = 35, isReturnAmmo = true) {
                    } else {
                        b.harpoon(where, closest.target, m.angle, harpoonSize, true, totalCycles, isReturnAmmo)
                    }
                }
                m.fireCDcycle = m.cycle + 5 + 35 * b.fireCDscale * (tech.isBreakHarpoon ? 0.5 : 1) + 60 * (m.energy < 0.05) + tech.extraHarpoons // cool down is set when harpoon bullet returns to player
                const recoil = Vector.mult(Vector.normalise(Vector.sub(where, m.pos)), m.crouch ? 0.015 : 0.035)
                player.force.x -= recoil.x
                player.force.y -= recoil.y
            },
        }, {
            name: "mine", //10
            // description: `toss a <strong>proximity</strong> mine that <strong>sticks</strong> to walls<br>refund <strong>undetonated</strong> mines on <strong>exiting</strong> a level<br><strong>1-2</strong> mines per ${powerUps.orb.ammo()}`,
            descriptionFunction() {
                return `toss a <strong>proximity</strong> <strong class='block' data-help='block'>mine</strong> that <strong>sticks</strong> to walls<br>refund <strong>undetonated</strong> <strong class='block' data-help='block'>mines</strong> on <strong>exiting</strong> level<br><strong>${Number((0.5 * this.ammoPack).toFixed(1))}</strong> mines per ${powerUps.orb.ammo()}`
            },
            ammo: 0,
            ammoPack: 0.77,
            defaultAmmoPack: 0.77,
            have: false,
            nameString(suffix = "") {
                if (tech.isFoamMine) {
                    return `<strong data-help='foam'>foam</strong>`
                } else if (tech.isSuperMine) {
                    return `<strong>super ball${suffix}</strong>`
                } else {
                    return `<strong>${tech.isNeedles ? "needle" : "nail"}${suffix}</strong>`
                }
            },
            charge: 0,
            chargeStartCycle: 0,
            chargeAngle: 0,
            chargeAmmo: 0,
            mass: 3.84, //60 * 21.33 * 0.003, matching b.mine()
            onAmmoReset() {
                this.charge = 0
                this.chargeAngle = 0
            },
            launch(chargeRaw = this.charge) {
                this.charge = 0
                const cos = Math.cos(m.angle)
                const sin = Math.sin(m.angle)
                const r = 30 + 40 * player.scale //same hold distance as m.holding()
                const probe = Bodies.rectangle(0, 0, 60, 64 / 3, { angle: this.chargeAngle })
                const isBlocked = (p) => {
                    if (Matter.Query.rayAny(map, m.pos, p)) return true
                    Matter.Body.setPosition(probe, p)
                    return Matter.Query.collides(probe, map).length > 0
                }
                const charge = Math.min(chargeRaw / 5, 1)
                const speed = m.throwSpeed(charge, this.mass)
                const throwVelocity = {
                    x: player.velocity.x * 0.5 + speed * cos,
                    y: player.velocity.y * 0.5 + speed * sin
                }
                let pos = { x: m.pos.x + r * cos, y: m.pos.y + r * sin }
                let velocity = throwVelocity
                if (isBlocked(pos)) {
                    pos = { x: m.pos.x + 30 * cos, y: m.pos.y + 30 * sin }
                    if (isBlocked(pos)) {
                        //Up against a wall, even a mine centered on the player can overlap it.
                        for (let back = 0; ; back += 4) {
                            pos = { x: m.pos.x - back * cos, y: m.pos.y - back * sin }
                            if (!isBlocked(pos)) break
                            if (back === 32) { //no room for the mine within one half-diagonal of the player
                                this.ammo += tech.ammoCap ? Math.min(this.chargeAmmo, Math.max(0, tech.ammoCap - this.ammo)) : this.chargeAmmo
                                simulation.updateGunHUD()
                                m.fireCDcycle = Math.max(m.fireCDcycle, m.cycle + 10)
                                return
                            }
                        }
                        velocity = { x: -2 * cos, y: -2 * sin }
                    }
                }
                const mine = b.mine(pos, velocity, this.chargeAngle)
                m.throwCycle = m.cycle + 180
                if (tech.isBlockRestitution && !mine.isImmutable) {
                    mine.restitution = 0.999 //extra bouncy
                    mine.friction = mine.frictionStatic = mine.frictionAir = 0.001
                    mine.canStick = false
                }
                if (tech.isStaticBlock && !mine.isImmutable) mine.isStatic = true
                if (tech.isAddBlockMass && !mine.isInvulnerable && !mine.isImmutable && m.growThrownBlock) m.growThrownBlock(mine)
                if (tech.isBlockAttract) b.magnetizeBlock(mine)
                if (tech.isGroupThrow && m.groupThrowRelease) m.groupThrowRelease(mine, charge)
                const elapsed = Math.max(0, m.cycle - this.chargeStartCycle)
                const period = Math.floor(48 * b.fireCDscale) //0.75x of the original 36-cycle fire rate
                m.fireCDcycle = m.cycle + Math.max(0, period - elapsed - 1)
            },
            do() {
                if (this.charge > 0) {
                    const isHolding = (input.fire && (!input.field || m.fieldFire)) || (tech.isAlwaysFire && player.speed < 0.5 && m.onGround && Math.abs(m.yOff - m.yOffGoal) < 1)
                    if (isHolding) {
                        if ((tech.isCapacitor || tech.isThrowBlocks) && this.charge < 4) this.charge = 4
                        this.charge += 0.5 / this.mass / b.fireCDscale
                        this.chargeAngle += 0.01 / this.mass //same gentle spin as m.holding()
                        if (this.charge >= 5) {
                            this.launch(5)
                            return
                        }
                        m.fireCDcycle = Math.max(m.fireCDcycle, m.cycle + 2)
                        if (tech.isGroupThrow && m.groupThrowGather) m.groupThrowGather()

                        //draw the mine held and charged by the field at the same pose as m.holding()
                        const r = 30 + 40 * player.scale
                        const pos = {
                            x: m.pos.x + r * Math.cos(m.angle),
                            y: m.pos.y + r * Math.sin(m.angle)
                        }
                        const cos = Math.cos(this.chargeAngle)
                        const sin = Math.sin(this.chargeAngle)
                        const hw = 30, hh = 32 / 3
                        const vertices = [
                            { x: pos.x - hw * cos + hh * sin, y: pos.y - hw * sin - hh * cos },
                            { x: pos.x + hw * cos + hh * sin, y: pos.y + hw * sin - hh * cos },
                            { x: pos.x + hw * cos - hh * sin, y: pos.y + hw * sin + hh * cos },
                            { x: pos.x - hw * cos - hh * sin, y: pos.y - hw * sin + hh * cos }
                        ]
                        ctx.beginPath()
                        ctx.moveTo(vertices[0].x, vertices[0].y)
                        ctx.lineTo(vertices[1].x, vertices[1].y)
                        ctx.lineTo(vertices[2].x, vertices[2].y)
                        ctx.lineTo(vertices[3].x, vertices[3].y)
                        ctx.closePath()
                        ctx.fillStyle = color.block
                        ctx.fill()
                        if (!localSettings.isHideHUD) {
                            ctx.lineWidth = 2
                            ctx.strokeStyle = color.blockS
                            ctx.stroke()
                        }
                        m.drawHold({ vertices })
                        m.drawThrowCharge(vertices, this.charge, this.mass, 1, 1)
                    } else {
                        this.launch()
                    }
                }
            },
            fire() {
                if (m.crouch && tech.isLaserMine) {
                    const speed = 30
                    const velocity = {
                        x: speed * Math.cos(m.angle),
                        y: speed * Math.sin(m.angle)
                    }
                    b.laserMine(m.pos, velocity)
                    m.fireCDcycle = m.cycle + Math.floor(65 * b.fireCDscale); // cool down
                } else {
                    this.charge = 0.0001
                    this.chargeStartCycle = m.cycle
                    this.chargeAngle = 0
                    m.fireCDcycle = m.cycle + 10
                }
            }
        },
        {
            name: "laser", //11
            descriptionFunction() {
                return `emit a <strong>beam</strong> of collimated coherent <strong class='color-laser' data-help='laser'>light</strong><br>reflects off map, <strong class='block' data-help='block'>blocks</strong>, and mobs <strong>${tech.isWideLaser ? 0 : tech.isPulseLaser ? Math.max(0, tech.laserReflections - 2) : tech.laserReflections}</strong> times<br>costs <strong>${(tech.laserDrain * 6000).toFixed(1)}</strong> <strong class='energy' data-help='energy'>energy</strong> per second and 0 <strong class='color-ammo'>ammo</strong>`
            },
            ammo: 0,
            ammoPack: Infinity,
            defaultAmmoPack: Infinity,
            have: false,
            charge: 0,
            isStuckOn: false,
            angle: 0,
            isInsideArc(angle) {
                const mod = (a, n) => {
                    return a - Math.floor(a / n) * n
                }
                let diff = mod(angle - this.angle + Math.PI, 2 * Math.PI) - Math.PI
                return Math.abs(diff) < this.arcRange
            },
            arcRange: 0.78, //1.57,
            lensDamage: 1,
            lensDamageOn: 0, //set in tech
            lens() {
                this.stuckOn();
                this.angle += 0.03
                if (this.isInsideArc(m.angle)) {
                    this.lensDamage = this.lensDamageOn
                    ctx.lineWidth = 6 + this.lensDamageOn
                } else {
                    this.lensDamage = 1
                    ctx.lineWidth = 2
                }
                ctx.beginPath();
                ctx.arc(m.pos.x, m.pos.y, 60 * player.scale, this.angle - this.arcRange, this.angle + this.arcRange);
                ctx.strokeStyle = '#fff' //'rgba(255,255,255,0.9)' //'hsl(189, 100%, 95%)'
                ctx.stroke();
            },
            stuckOn() {
                if (tech.isStuckOn) {
                    if (this.isStuckOn) {
                        if (!input.fire) this.fire();
                        if (m.energy < tech.laserDrain + 0.06) this.isStuckOn = false
                    } else if (input.fire) {
                        this.isStuckOn = true
                    }
                    // console.log(this.isStuckOn)
                }
            },
            do() { },
            fire() { },
            chooseFireMethod() {
                this.lensDamage = 1
                if (tech.isLaserLens) {
                    this.do = this.lens
                } else {
                    this.do = this.stuckOn
                }
                if (tech.isPulseLaser) {
                    this.fire = () => {
                        const drain = Math.min(0.9 * m.maxEnergy, 0.008 * (tech.isCapacitor ? 10 : 1) / b.fireCDscale)
                        const energyCost = 0.8 * drain
                        if (m.energy > energyCost && this.charge < 50 * m.maxEnergy) {
                            m.energy -= energyCost
                            this.charge += drain * 120
                        }
                    }
                    if (tech.historyLaser) {
                        const len = 1 + tech.historyLaser
                        const spacing = Math.ceil(30 - 2 * tech.historyLaser)
                        this.do = () => {
                            if (tech.isLaserLens) this.lens()
                            if (this.charge > 0) {
                                //draw charge level
                                const mag = 4.1 * Math.sqrt(this.charge)
                                ctx.beginPath();
                                for (let i = 0; i < len; i++) {
                                    const history = m.history[(simulation.cycle - i * spacing) % 600]
                                    const where = m.historyPos(history)
                                    ctx.moveTo(where.x, where.y);
                                    ctx.ellipse(where.x, where.y, mag, mag * 0.65, history.angle, 0, 2 * Math.PI)
                                }
                                ctx.fillStyle = `rgba(255,0,0,${0.09 * Math.sqrt(this.charge)})`;
                                ctx.fill();
                                //fire
                                if (!input.fire) {
                                    if (this.charge > 5) {
                                        m.fireCDcycle = m.cycle + Math.floor(35 * b.fireCDscale); // cool down
                                        for (let i = 0; i < len; i++) {
                                            const history = m.history[(simulation.cycle - i * spacing) % 600]
                                            b.pulse(1.65 * this.charge * this.lensDamage, history.angle, m.historyPos(history))
                                        }
                                    }
                                    this.charge = 0;
                                }
                            }
                        };
                    } else {
                        this.do = () => {
                            if (tech.isLaserLens) this.lens()
                            if (this.charge > 0) {
                                //draw charge level
                                ctx.beginPath();
                                ctx.arc(m.pos.x, m.pos.y, 4.2 * Math.sqrt(this.charge), 0, 2 * Math.PI);
                                // ctx.fillStyle = `rgba(255,0,0,${0.09 * Math.sqrt(this.charge)})`;
                                ctx.fillStyle = `rgba(255,0,0,${0.09 * Math.sqrt(this.charge)})`;
                                ctx.fill();
                                //fire
                                if (!input.fire) {
                                    if (this.charge > 5) {
                                        m.fireCDcycle = m.cycle + Math.floor(35 * b.fireCDscale); // cool down
                                        if (tech.beamSplitter) {
                                            const divergence = m.crouch ? 0.15 : 0.35
                                            const angle = m.angle - tech.beamSplitter * divergence / 2
                                            for (let i = 0; i < 1 + tech.beamSplitter; i++) b.pulse(this.charge * this.lensDamage, angle + i * divergence)
                                        } else {
                                            b.pulse(1.8 * this.charge * this.lensDamage, m.angle)
                                        }
                                    }
                                    this.charge = 0;
                                }
                            }
                        };
                    }

                } else if (tech.isBeamCollimator) {
                    this.fire = this.fireSplitCollimator
                } else if (tech.beamSplitter) {
                    this.fire = this.fireSplit
                } else if (tech.historyLaser) {
                    this.fire = this.fireHistory
                } else if (tech.isWideLaser) {
                    this.fire = this.fireWideBeam
                } else {
                    this.fire = this.fireLaser
                }
                // this.fire = this.firePhoton
            },
            payLaserEnergy() { //costs energy every cycle the beam fires, returns false if you don't have enough
                const drain = tech.laserDrain / b.fireCDscale
                if (m.energy < drain) return false
                m.fireCDcycle = m.cycle
                m.energy -= drain
                return true
            },
            fireLaser() {
                if (!this.payLaserEnergy()) return
                const r = 20 * player.scale
                const where = { x: m.pos.x + r * Math.cos(m.angle), y: m.pos.y + r * Math.sin(m.angle) }
                b.laser(where, {
                    x: where.x + 5000 * Math.cos(m.angle),
                    y: where.y + 5000 * Math.sin(m.angle)
                }, tech.laserDamage / b.fireCDscale * this.lensDamage);
            },
            fireSplit() {
                if (!this.payLaserEnergy()) return
                const dmg = tech.laserDamage / b.fireCDscale * this.lensDamage
                const r = 20 * player.scale
                const where = { x: m.pos.x + r * Math.cos(m.angle), y: m.pos.y + r * Math.sin(m.angle) }
                const divergence = m.crouch ? 0.15 : 0.35
                const angle = m.angle - tech.beamSplitter * divergence / 2
                for (let i = 0; i < 1 + tech.beamSplitter; i++) {
                    b.laser(where, {
                        x: where.x + 3000 * Math.cos(angle + i * divergence),
                        y: where.y + 3000 * Math.sin(angle + i * divergence)
                    }, dmg, tech.laserReflections, false)
                }
            },
            fireSplitCollimator() {
                if (!this.payLaserEnergy()) return
                const freq = 0.037
                const len = tech.beamSplitter + 1
                const phase = 2 * Math.PI / len
                for (let i = 0; i < len; i++) {
                    if (Math.sin(m.cycle * freq + phase * (i) + Math.PI / 2) > 0 || !(m.cycle % 3)) ctx.globalAlpha = 0.35

                    const whereSweep = m.angle + (m.crouch ? 0.4 : 1) * (Math.sin(m.cycle * freq + phase * (i)))
                    const r = 30 * player.scale
                    const where = { x: m.pos.x + r * Math.cos(whereSweep), y: m.pos.y + r * Math.sin(whereSweep) }
                    b.laser(where, {
                        x: where.x + 5000 * Math.cos(m.angle),
                        y: where.y + 5000 * Math.sin(m.angle)
                    }, tech.laserDamage / b.fireCDscale * this.lensDamage);
                    ctx.globalAlpha = 1
                }
            },
            fireWideBeam() {
                if (!this.payLaserEnergy()) return
                const range = {
                    x: 5000 * Math.cos(m.angle),
                    y: 5000 * Math.sin(m.angle)
                }
                const rangeOffPlus = {
                    x: 7.5 * Math.cos(m.angle + Math.PI / 2),
                    y: 7.5 * Math.sin(m.angle + Math.PI / 2)
                }
                const rangeOffMinus = {
                    x: 7.5 * Math.cos(m.angle - Math.PI / 2),
                    y: 7.5 * Math.sin(m.angle - Math.PI / 2)
                }
                const dmg = 0.70 * tech.laserDamage / b.fireCDscale * this.lensDamage //5 beams * 0.7 = 3.5x damage when they all hit
                const r = 30 * player.scale
                const where = {
                    x: m.pos.x + r * Math.cos(m.angle),
                    y: m.pos.y + r * Math.sin(m.angle)
                }
                const eye = {
                    x: m.pos.x + r / 2 * Math.cos(m.angle),
                    y: m.pos.y + r / 2 * Math.sin(m.angle)
                }
                ctx.strokeStyle = tech.laserColor;
                ctx.lineWidth = 8
                ctx.globalAlpha = 0.5;
                ctx.beginPath();
                if (!Matter.Query.rayAny(map, eye, where) && !Matter.Query.rayAny(body, eye, where)) {
                    b.laser(eye, {
                        x: eye.x + range.x,
                        y: eye.y + range.y
                    }, dmg, 0, true, 0.3)
                }
                for (let i = 1; i < tech.wideLaser; i++) {
                    let whereOff = Vector.add(where, {
                        x: i * rangeOffPlus.x,
                        y: i * rangeOffPlus.y
                    })
                    if (!Matter.Query.rayAny(map, eye, whereOff) && !Matter.Query.rayAny(body, eye, whereOff)) {
                        ctx.moveTo(eye.x, eye.y)
                        ctx.lineTo(whereOff.x, whereOff.y)
                        b.laser(whereOff, {
                            x: whereOff.x + range.x,
                            y: whereOff.y + range.y
                        }, dmg, 0, true, 0.3)
                    }
                    whereOff = Vector.add(where, {
                        x: i * rangeOffMinus.x,
                        y: i * rangeOffMinus.y
                    })
                    if (!Matter.Query.rayAny(map, eye, whereOff) && !Matter.Query.rayAny(body, eye, whereOff)) {
                        ctx.moveTo(eye.x, eye.y)
                        ctx.lineTo(whereOff.x, whereOff.y)
                        b.laser(whereOff, {
                            x: whereOff.x + range.x,
                            y: whereOff.y + range.y
                        }, dmg, 0, true, 0.3)
                    }
                }
                ctx.stroke();
                if (tech.isLaserLens && b.guns[11].lensDamage !== 1) {
                    ctx.lineWidth = 20 + 3 * b.guns[11].lensDamageOn
                    ctx.globalAlpha = 0.3
                    ctx.stroke();
                }
                ctx.globalAlpha = 1;
            },
            fireHistory() {
                if (!this.payLaserEnergy()) return
                const dmg = tech.laserDamage / b.fireCDscale * this.lensDamage
                const spacing = Math.ceil(23 - tech.historyLaser)
                ctx.beginPath();
                const r = 20 * player.scale
                b.laser({
                    x: m.pos.x + r * Math.cos(m.angle),
                    y: m.pos.y + r * Math.sin(m.angle)
                }, {
                    x: m.pos.x + 3000 * Math.cos(m.angle),
                    y: m.pos.y + 3000 * Math.sin(m.angle)
                }, dmg);

                for (let i = 1, len = 1 + tech.historyLaser; i < len; i++) {
                    const history = m.history[(simulation.cycle - i * spacing) % 600]
                    const where = m.historyPos(history)
                    where.y -= 2 * i
                    // ctx.globalAlpha = 0.13
                    b.laser({
                        x: where.x + r * Math.cos(history.angle),
                        y: where.y + r * Math.sin(history.angle)
                    }, {
                        x: where.x + 3000 * Math.cos(history.angle),
                        y: where.y + 3000 * Math.sin(history.angle)
                    }, 0.7 * dmg, tech.laserReflections, true);
                }
                // ctx.globalAlpha = 1
                ctx.strokeStyle = tech.laserColor;
                ctx.lineWidth = 1
                ctx.stroke();
                if (tech.isLaserLens && b.guns[11].lensDamage !== 1) {
                    ctx.strokeStyle = tech.laserColor;
                    ctx.lineWidth = 10 + 2 * b.guns[11].lensDamageOn
                    ctx.globalAlpha = 0.2
                    ctx.stroke(); //glow
                    ctx.globalAlpha = 1;
                }
            },
        },
        // {
        //     name: "sword", //12
        //     descriptionFunction() {
        //         return `<strong>swing</strong> a blade at nearby mobs and <strong class='block' data-help='block'>blocks</strong><br>hits transfer <strong>momentum</strong> from the blade's speed and mass<br>costs 0 <strong class='color-ammo'>ammo</strong>`
        //     },
        //     ammo: 0,
        //     ammoPack: Infinity,
        //     defaultAmmoPack: Infinity,
        //     have: false,
        //     //tuning
        //     reach: 125, //distance from pivot to blade tip
        //     innerReach: 25, //blade starts this far from the pivot so it doesn't hit things inside the player
        //     arc: 2.2, //total swing angle in radians
        //     swingCycles: 10, //cycles for a full unobstructed swing
        //     fireCD: 24, //cycles between swings
        //     bladeMass: 6, //effective mass of the blade at the contact point, a medium block is about 3
        //     restitution: 0.25, //bounciness of blade hits
        //     maxDeltaV: 35, //cap on the velocity change of a single hit
        //     dmg: 1.5, //base damage per hit, added to damage from momentum
        //     momentumDmg: 0.12,
        //     sweepStep: 0.08, //max radians between blade samples, prevents the blade from skipping over things
        //     flip: -1, //alternates swing direction
        //     swing: null,
        //     fire() {
        //         this.flip = -this.flip
        //         const facing = Math.cos(m.angle) < 0 ? -1 : 1
        //         const start = m.angle - facing * this.flip * 0.5 * this.arc //first swing starts overhead
        //         this.swing = {
        //             start: start,
        //             end: start + facing * this.flip * this.arc,
        //             angle: start,
        //             progress: 0, //0 to 1
        //             speedScale: 1, //reduced when the blade transfers momentum into what it hits
        //             hit: new Set(), //each body can only be hit once per swing
        //             trail: [start]
        //         }
        //         m.fireCDcycle = m.cycle + Math.floor(this.fireCD * b.fireCDscale)
        //     },
        //     do() {
        //         if (!this.swing) return
        //         const swing = this.swing
        //         const pivot = m.pos
        //         //eased swing: slow start, fast middle, slow end
        //         swing.progress = Math.min(1, swing.progress + swing.speedScale / this.swingCycles)
        //         const ease = swing.progress * swing.progress * (3 - 2 * swing.progress)
        //         const angle = swing.start + (swing.end - swing.start) * ease
        //         if (angle !== swing.angle) this.sweep(pivot, swing.angle, angle - swing.angle)
        //         swing.angle = angle
        //         swing.trail.push(angle)
        //         if (swing.trail.length > 5) swing.trail.shift()
        //         this.draw(pivot)
        //         if (swing.progress >= 1 || swing.speedScale < 0.1) this.swing = null
        //     },
        //     sweep(pivot, fromAngle, dAngle) { //test several blade positions between last cycle and this cycle
        //         const steps = Math.ceil(Math.abs(dAngle) / this.sweepStep)
        //         for (let k = 1; k <= steps; k++) {
        //             const a = fromAngle + dAngle * k / steps
        //             const dir = { x: Math.cos(a), y: Math.sin(a) }
        //             const p0 = { x: pivot.x + this.innerReach * dir.x, y: pivot.y + this.innerReach * dir.y }
        //             const p1 = { x: pivot.x + this.reach * dir.x, y: pivot.y + this.reach * dir.y }
        //             for (let i = 0, len = mob.length; i < len; i++) {
        //                 if (mob[i].alive && !this.swing.hit.has(mob[i].id)) this.hit(mob[i], true, pivot, p0, p1, dir, dAngle)
        //             }
        //             for (let i = 0, len = body.length; i < len; i++) {
        //                 if (body[i] !== m.holdingTarget && !this.swing.hit.has(body[i].id)) this.hit(body[i], false, pivot, p0, p1, dir, dAngle)
        //             }
        //             if (this.swing.speedScale < 0.1) return //blade was stopped by something heavy
        //         }
        //     },
        //     hit(who, isMob, pivot, p0, p1, dir, omega) {
        //         const t = this.bladeContact(who, p0, p1)
        //         if (t === null) return
        //         const where = { x: p0.x + (p1.x - p0.x) * t, y: p0.y + (p1.y - p0.y) * t }
        //         if (Matter.Query.rayAny(map, pivot, where)) return //no hitting through walls
        //         //blade face normal, points in the swing direction
        //         const n = omega > 0 ? { x: -dir.y, y: dir.x } : { x: dir.y, y: -dir.x }
        //         //velocity of the blade and of the target at the contact point
        //         const armBlade = Vector.sub(where, pivot)
        //         const bladeVel = { x: player.velocity.x - omega * armBlade.y, y: player.velocity.y + omega * armBlade.x }
        //         const armWho = Vector.sub(where, who.position)
        //         const whoVel = { x: who.velocity.x - who.angularVelocity * armWho.y, y: who.velocity.y + who.angularVelocity * armWho.x }
        //         const vn = Vector.dot(Vector.sub(bladeVel, whoVel), n)
        //         if (vn <= 0) return //target is already moving away faster than the blade
        //         this.swing.hit.add(who.id)

        //         //impulse from a collision between the blade and a free rigid body
        //         const rn = armWho.x * n.y - armWho.y * n.x
        //         const invMass = 1 / this.bladeMass + (who.isStatic ? 0 : 1 / who.mass + rn * rn / who.inertia)
        //         const J = (1 + this.restitution) * vn / invMass
        //         if (!who.isStatic) {
        //             const impulse = Math.min(J, this.maxDeltaV * who.mass)
        //             Matter.Body.setVelocity(who, { x: who.velocity.x + n.x * impulse / who.mass, y: who.velocity.y + n.y * impulse / who.mass })
        //             Matter.Body.setAngularVelocity(who, who.angularVelocity + rn * impulse / who.inertia)
        //         }
        //         //the blade loses the momentum it transferred, heavy targets stop the swing
        //         const bladeSpeed = Math.abs(omega) * Vector.magnitude(armBlade)
        //         this.swing.speedScale *= Math.max(0, 1 - J / this.bladeMass / Math.max(bladeSpeed, 0.001))

        //         if (isMob) {
        //             const dmg = this.dmg + this.momentumDmg * J
        //             who.damage(dmg, false, where, true)
        //             if (who.alive) who.foundPlayer();
        //             simulation.drawList.push({ //add dmg to draw queue
        //                 x: where.x,
        //                 y: where.y,
        //                 radius: Math.log(dmg + 1.1) * 40 * who.damageReduction + 3,
        //                 color: simulation.playerDmgColor,
        //                 time: simulation.drawTime
        //             });
        //         } else {
        //             simulation.drawList.push({
        //                 x: where.x,
        //                 y: where.y,
        //                 radius: 5 + Math.sqrt(J) * 2,
        //                 color: "rgba(0,0,0,0.2)",
        //                 time: simulation.drawTime
        //             });
        //         }
        //     },
        //     bladeContact(who, p0, p1) { //returns the blade position (0 to 1) at the middle of the blade's overlap with who, or null
        //         if (who.bounds.max.x < Math.min(p0.x, p1.x) || who.bounds.min.x > Math.max(p0.x, p1.x) ||
        //             who.bounds.max.y < Math.min(p0.y, p1.y) || who.bounds.min.y > Math.max(p0.y, p1.y)) return null
        //         const d = Vector.sub(p1, p0)
        //         let tMin = Infinity
        //         let tMax = -Infinity
        //         for (let i = who.parts.length > 1 ? 1 : 0; i < who.parts.length; i++) {
        //             const v = who.parts[i].vertices
        //             for (let j = 0, len = v.length; j < len; j++) {
        //                 const A = v[j]
        //                 const B = v[(j + 1) % len]
        //                 const ex = B.x - A.x
        //                 const ey = B.y - A.y
        //                 const denom = d.x * ey - d.y * ex
        //                 if (denom === 0) continue
        //                 const ax = A.x - p0.x
        //                 const ay = A.y - p0.y
        //                 const t = (ax * ey - ay * ex) / denom //position along blade
        //                 const u = (ax * d.y - ay * d.x) / denom //position along edge
        //                 if (t >= 0 && t <= 1 && u >= 0 && u <= 1) {
        //                     tMin = Math.min(tMin, t)
        //                     tMax = Math.max(tMax, t)
        //                 }
        //             }
        //             if (Matter.Vertices.contains(v, p0)) tMin = 0
        //             if (Matter.Vertices.contains(v, p1)) tMax = 1
        //         }
        //         if (tMin === Infinity && tMax === -Infinity) return null
        //         if (tMin === Infinity) tMin = tMax
        //         if (tMax === -Infinity) tMax = tMin
        //         return 0.5 * (tMin + tMax)
        //     },
        //     draw(pivot) {
        //         const swing = this.swing
        //         //trail
        //         const a0 = swing.trail[0]
        //         const a1 = swing.angle
        //         if (a0 !== a1) {
        //             ctx.beginPath()
        //             ctx.arc(pivot.x, pivot.y, this.reach, a0, a1, a1 < a0)
        //             ctx.arc(pivot.x, pivot.y, 0.55 * this.reach, a1, a0, a1 > a0)
        //             ctx.closePath()
        //             ctx.globalAlpha = 0.12
        //             ctx.fillStyle = color.bullet
        //             ctx.fill()
        //             ctx.globalAlpha = 1
        //         }
        //         //blade
        //         const dir = { x: Math.cos(a1), y: Math.sin(a1) }
        //         const base = { x: pivot.x + this.innerReach * dir.x, y: pivot.y + this.innerReach * dir.y }
        //         ctx.beginPath()
        //         ctx.moveTo(base.x - 3 * dir.y, base.y + 3 * dir.x)
        //         ctx.lineTo(pivot.x + this.reach * dir.x, pivot.y + this.reach * dir.y)
        //         ctx.lineTo(base.x + 3 * dir.y, base.y - 3 * dir.x)
        //         ctx.closePath()
        //         ctx.fillStyle = color.bullet
        //         ctx.fill()
        //         //hilt
        //         ctx.beginPath()
        //         ctx.moveTo(base.x - 9 * dir.y, base.y + 9 * dir.x)
        //         ctx.lineTo(base.x + 9 * dir.y, base.y - 9 * dir.x)
        //         ctx.strokeStyle = color.bullet
        //         ctx.lineWidth = 3
        //         ctx.stroke()
        //     },
        // },
    ],
};
