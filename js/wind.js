"use strict";
//drifting dust that shows how the air moves around level.wind() zones, it doesn't push anything
//it shows for zones with isDust, their draw() calls windField.do(), or a level can call it at the end of its level.custom(), like chute and HVAC
//the air is a grid of nodes that covers the zones the camera can see, each node's flow is the wind there plus a slow breeze made from simplex noise
//it's only worked out every refresh cycles, so the player and explosions push the dust itself, not the air
//the breeze follows the contour lines of the noise, so it swirls without piling up dust, and the noise fades to 0 at walls, so the air slides along them
const windField = {
    cell: 70, //distance between nodes, 2 pathFinding cells
    cols: 128, //powers of 2, so & wraps a node's column and row into the grid, and nodes stay put as the camera moves
    rows: 64,
    refresh: 30, //cycles between updates of the flow, the breeze changes slowly
    sideBuffer: 200, //how far dust shows past the sides of a zone, it fades out on the way
    endBuffer: 500, //and past the open ends
    wallRefresh: 120, //cycles between looking for moved walls and doors
    calm: 7, //pathFinding cells from a wall where the breeze is at full strength
    strength: 700,
    ease: 0.2, //how quickly dust catches up with the flow
    flowX: new Float32Array(128 * 64),
    flowY: new Float32Array(128 * 64),
    zoneCount: new Uint8Array(128 * 64), //how many zones each node is in
    endWeight: new Float32Array(128 * 64), //how strongly the ends of zones pull on each node
    potential: new Float32Array(128 * 64), //the noise, the breeze is its slope turned 90 degrees
    near: new Float32Array(128 * 64), //how well dust shows, 1 in a zone and 0 past its buffer
    open: [], //column, row, column, row... of the nodes where dust can start
    range: { x0: 0, y0: 0, x1: -1, y1: -1 }, //nodes with an up to date flow
    isShown: false, //is a zone or its buffer on screen
    lastCycle: -Infinity, //when do() last ran
    lastStep: -1, //simulation.cycle waits while time is stopped, this doesn't
    refreshCycle: 0,
    wallCycle: 0,
    dust: Array.from({ length: 200 }, () => ({ x: 0, y: 0, vx: 0, vy: 0, age: 0, life: 0, opacity: 0, shade: -1 })),
    zones: [], //level.wind() zones that blew since the last cycle
    shapes: [], //each zone's direction, open ends, and buffer, from measure()
    shades: 4, //dust is drawn in one path for each opacity
    noise: (() => { //2D simplex noise, from about -1 to 1
        const order = Array.from({ length: 256 }, (_, i) => i)
        for (let i = 255; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [order[i], order[j]] = [order[j], order[i]]
        }
        const hash = Uint8Array.from({ length: 512 }, (_, i) => order[i & 255])
        const slopeX = Float64Array.from({ length: 8 }, (_, i) => Math.cos(i * Math.PI / 4))
        const slopeY = Float64Array.from({ length: 8 }, (_, i) => Math.sin(i * Math.PI / 4))
        const skew = (Math.sqrt(3) - 1) / 2
        const unskew = (3 - Math.sqrt(3)) / 6
        const corner = (x, y, column, row) => {
            const near = 0.5 - x * x - y * y
            if (near <= 0) return 0
            const i = hash[(column & 255) + hash[row & 255]] & 7
            return near * near * near * near * (slopeX[i] * x + slopeY[i] * y)
        }
        return (x, y) => {
            const s = (x + y) * skew
            const column = Math.floor(x + s), row = Math.floor(y + s)
            const t = (column + row) * unskew
            const dx = x - column + t, dy = y - row + t
            const right = dx > dy ? 1 : 0 //which of the square's 2 triangles it's in
            return 99 * (corner(dx, dy, column, row) +
                corner(dx - right + unskew, dy - 1 + right + unskew, column + right, row + 1 - right) +
                corner(dx - 1 + 2 * unskew, dy - 1 + 2 * unskew, column + 1, row + 1))
        }
    })(),
    clear() { //for a new level, so old dust and zones don't carry over
        windField.zones.length = 0
        windField.shapes.length = 0
        windField.open.length = 0
        windField.isShown = false
        windField.lastCycle = -Infinity
        windField.lastStep = -1
        windField.refreshCycle = -Infinity
        windField.wallCycle = -Infinity
        windField.range.x0 = 0
        windField.range.y0 = 0
        windField.range.x1 = -1
        windField.range.y1 = -1
        for (const who of windField.dust) {
            who.age = who.life = 0
            who.shade = -1
        }
    },
    isOn() { //false on levels that don't call do(), so nothing else has to know which levels have dust
        return !localSettings.isHideHUD && Math.abs(simulation.cycle - windField.lastCycle) <= 1
    },
    node(column, row) {
        return (row & windField.rows - 1) * windField.cols + (column & windField.cols - 1)
    },
    isWall(x, y) {
        const at = pathFinding.cellAt(x, y)
        return at === -1 || !pathFinding.grid.room[at]
    },
    do() { //false if the level should show the wind another way
        const { cell, zones } = windField
        if (localSettings.isHideHUD) {
            zones.length = 0
            return false //performance mode
        }
        const camera = ctx.getTransform() //not simulation.zoom, levels can move the camera
        const x0 = -camera.e / camera.a, x1 = (canvas.width - camera.e) / camera.a
        const y0 = -camera.f / camera.d, y1 = (canvas.height - camera.f) / camera.d
        const x = Math.min(x0, x1), y = Math.min(y0, y1)
        const width = Math.abs(x1 - x0), height = Math.abs(y1 - y0)
        if (!(width < (windField.cols - 12) * cell && height < (windField.rows - 12) * cell)) {
            zones.length = 0
            return false //zoomed out too far for the grid
        }
        if (simulation.isTimeSkipping || windField.lastStep === simulation.stepCount) return true //once a step, each zone can call this
        windField.lastStep = simulation.stepCount
        windField.lastCycle = simulation.cycle
        if (!m.isTimeDilated) {
            windField.isShown = zones.length > 0 && windField.update(x, y, width, height)
            if (windField.isShown) {
                windField.moveDust()
            }
            zones.length = 0
        }
        if (windField.isShown) windField.draw()
        return true
    },
    measure(zone) {
        const { sideBuffer, endBuffer, zones, isWall } = windField
        const isSideways = Math.abs(zone.velocity.x) > Math.abs(zone.velocity.y)
        const ends = [-1, 1].map(side => { //left and right, or top and bottom, null if it's closed
            if (zone.dustTurn) return null //it only connects other zones
            const end = isSideways ? zone.x + (side > 0 ? zone.width : 0) : zone.y + (side > 0 ? zone.height : 0)
            const from = isSideways ? zone.y : zone.x
            const to = from + (isSideways ? zone.height : zone.width)
            let open = 0, middle = 0 //the middle of the opening, zones can be wider than their tunnel
            for (let at = from + 15; at < to; at += 30) {
                if (isSideways ? isWall(end, at) : isWall(at, end)) continue
                open++
                middle += at
            }
            if (!open) return null
            middle /= open
            const x = isSideways ? end : middle, y = isSideways ? middle : end
            if (zones.some(who => who !== zone && x >= who.x && x <= who.x + who.width && y >= who.y && y <= who.y + who.height)) return null //the wind keeps going in the next zone
            return { x, y, side, reach: Math.min(endBuffer, 250 + 30 * open) }
        })
        const before = ends[0] ? endBuffer : sideBuffer, after = ends[1] ? endBuffer : sideBuffer
        return {
            zone, isSideways, ends,
            velocityX: zone.velocity.x,
            velocityY: zone.velocity.y,
            left: isSideways ? before : sideBuffer,
            right: isSideways ? after : sideBuffer,
            top: isSideways ? sideBuffer : before,
            bottom: isSideways ? sideBuffer : after,
        }
    },
    update(x, y, width, height) { //the nodes on screen near zones, false if there aren't any
        const { range, cell, zones, potential, flowX, flowY, zoneCount, endWeight, near, open, node } = windField
        if (!pathFinding.grid.w || Math.abs(simulation.cycle - windField.wallCycle) >= windField.wallRefresh) { //new levels start without a grid
            windField.wallCycle = simulation.cycle
            pathFinding.update()
        }
        const isOld = Math.abs(simulation.cycle - windField.refreshCycle) >= windField.refresh || windField.shapes.length !== zones.length || 
            windField.shapes.some((shape, i) => shape.zone !== zones[i] || shape.velocityX !== zones[i].velocity.x || shape.velocityY !== zones[i].velocity.y) //like a button that flips the wind
        if (isOld) windField.shapes = zones.map(windField.measure)
        const { shapes } = windField
        let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity
        for (const { zone, left, right, top, bottom } of shapes) {
            const x0 = Math.max(x, zone.x - left), x1 = Math.min(x + width, zone.x + zone.width + right)
            const y0 = Math.max(y, zone.y - top), y1 = Math.min(y + height, zone.y + zone.height + bottom)
            if (x0 >= x1 || y0 >= y1) continue
            minX = Math.min(minX, x0)
            minY = Math.min(minY, y0)
            maxX = Math.max(maxX, x1)
            maxY = Math.max(maxY, y1)
        }
        if (minX === Infinity) return false
        const x0 = Math.floor(minX / cell), y0 = Math.floor(minY / cell), x1 = Math.ceil(maxX / cell), y1 = Math.ceil(maxY / cell)
        if (!isOld && x0 >= range.x0 && y0 >= range.y0 && x1 <= range.x1 && y1 <= range.y1) return true
        windField.refreshCycle = simulation.cycle
        range.x0 = x0 - 2 //extra nodes so a moving camera doesn't need new ones every cycle, and dust starts out of sight
        range.y0 = y0 - 2
        range.x1 = x1 + 2
        range.y1 = y1 + 2
        const { room } = pathFinding.grid
        const time = simulation.cycle * 0.0007
        open.length = 0
        for (let row = range.y0 - 1; row <= range.y1 + 1; row++) {
            for (let column = range.x0 - 1; column <= range.x1 + 1; column++) {
                const i = node(column, row)
                near[i] = potential[i] = flowX[i] = flowY[i] = zoneCount[i] = endWeight[i] = 0
                for (const { zone, left, right, top, bottom } of shapes) {
                    const dx = Math.max((zone.x - column * cell) / left, (column * cell - zone.x - zone.width) / right, 0)
                    const dy = Math.max((zone.y - row * cell) / top, (row * cell - zone.y - zone.height) / bottom, 0)
                    if (dx < 1 && dy < 1) near[i] = Math.max(near[i], Math.min(1, 1.5 - 1.5 * Math.hypot(dx, dy)))
                }
                if (!near[i]) continue
                const at = pathFinding.cellAt(column * cell, row * cell)
                if (at === -1 || !room[at]) continue
                const calm = Math.min(1, room[at] / windField.calm)
                //2 layers that slide past each other, so swirls change shape instead of drifting by
                potential[i] = windField.strength * calm * calm * (3 - 2 * calm) * 0.5 *
                    (windField.noise(column * 0.08 + time, row * 0.08) + windField.noise(column * 0.08 - time, row * 0.08 + 100))
                if (column > range.x0 && column < range.x1 && row > range.y0 && row < range.y1) open.push(column, row)
            }
        }
        for (const { zone } of shapes) windField.blowZone(zone)
        for (const shape of shapes) windField.blowEnds(shape)
        for (let row = range.y0; row <= range.y1; row++) {
            for (let column = range.x0; column <= range.x1; column++) {
                const i = node(column, row)
                flowX[i] += (potential[node(column, row + 1)] - potential[node(column, row - 1)]) / (2 * cell)
                flowY[i] += (potential[node(column - 1, row)] - potential[node(column + 1, row)]) / (2 * cell)
            }
        }
        return true
    },
    burst(where, radius) { //explosions push dust away
        if (!windField.isOn()) return
        const reach = 100 + 2 * radius //the same as an explosion's alert range
        for (const who of windField.dust) {
            const dx = who.x - where.x, dy = who.y - where.y
            const dist = Math.hypot(dx, dy)
            if (dist >= reach || !dist) continue
            const push = 30 * (1 - dist / reach) / dist
            who.vx = Math.max(-50, Math.min(50, who.vx + push * dx)) //faster than the wind, but many explosions at once can't build up
            who.vy = Math.max(-50, Math.min(50, who.vy + push * dy))
        }
    },
    blow(zone) { //level.wind() zones with isDust, every cycle they're on
        if (windField.isOn() && (zone.velocity.x || zone.velocity.y) && !windField.zones.includes(zone)) windField.zones.push(zone)
    },
    speedOf(zone) { //players have almost no drag, so all but the weakest wind gets them to level.wind()'s speed limit, 30
        return Math.max(5, Math.min(30, 30000 * Math.hypot(zone.velocity.x, zone.velocity.y)))
    },
    //the push that feels best for the player doesn't always look right, so a level can change how a zone's dust moves
    //isDustStraight ignores the weaker of velocity.x and velocity.y
    //dustTurn is a point the dust circles around, for U turns, it goes after the tunnels it connects in the level's list
    blowZone(zone) {
        const { range, cell, flowX, flowY, zoneCount, node } = windField
        const turn = zone.dustTurn
        const speed = windField.speedOf(zone)
        const force = Math.hypot(zone.velocity.x, zone.velocity.y)
        if (!force) return
        const isSideways = Math.abs(zone.velocity.x) > Math.abs(zone.velocity.y)
        let x = speed * zone.velocity.x / force, y = speed * zone.velocity.y / force
        if (zone.isDustStraight) {
            x = isSideways ? speed * Math.sign(x) : 0
            y = isSideways ? 0 : speed * Math.sign(y)
        }
        const spin = turn && speed * Math.sign((zone.y + zone.height / 2 - turn.y) * x - (zone.x + zone.width / 2 - turn.x) * y) //whichever way around matches velocity
        for (let row = Math.max(range.y0, Math.round(zone.y / cell)), y1 = Math.min(range.y1, Math.round((zone.y + zone.height) / cell)); row <= y1; row++) {
            for (let column = Math.max(range.x0, Math.round(zone.x / cell)), x1 = Math.min(range.x1, Math.round((zone.x + zone.width) / cell)); column <= x1; column++) {
                const i = node(column, row)
                zoneCount[i]++
                if (turn) { //takes over where it overlaps the tunnels
                    const dx = column * cell - turn.x, dy = row * cell - turn.y
                    const dist = Math.hypot(dx, dy) || 1
                    const pull = 0.7 * speed * speed / (windField.ease * Math.max(dist, 2 * cell)) //toward the point, or fast dust would swing out into the wall
                    flowX[i] = (spin * dy - pull * dx) / dist
                    flowY[i] = (-spin * dx - pull * dy) / dist
                } else { //the average of the zones it's in, so dust bends where they meet
                    flowX[i] += (x - flowX[i]) / zoneCount[i]
                    flowY[i] += (y - flowY[i]) / zoneCount[i]
                }
            }
        }
    },
    blowEnds({ zone, isSideways, ends }) { //air slows down and fans out past a tunnel's exit, and gets pulled into its entrance from all around
        const { range, cell, flowX, flowY, zoneCount, endWeight, node } = windField
        const speed = windField.speedOf(zone)
        for (const end of ends) {
            if (!end) continue
            const { x, y, side, reach } = end
            const flow = Math.sign(isSideways ? zone.velocity.x : zone.velocity.y) * side //1 blows out of this end, -1 into it
            for (let row = Math.max(range.y0, Math.ceil((y - reach) / cell)), y1 = Math.min(range.y1, (y + reach) / cell); row <= y1; row++) {
                for (let column = Math.max(range.x0, Math.ceil((x - reach) / cell)), x1 = Math.min(range.x1, (x + reach) / cell); column <= x1; column++) {
                    const dx = column * cell - x, dy = row * cell - y
                    const ahead = side * (isSideways ? dx : dy) //how far it is outside the tunnel
                    const dist = Math.hypot(dx, dy)
                    const i = node(column, row)
                    if (ahead <= 0 || dist >= reach || zoneCount[i] || windField.isWall(column * cell, row * cell)) continue
                    //halfway between straight out and away from the opening
                    const outX = dx / dist + (isSideways ? side : 0), outY = dy / dist + (isSideways ? 0 : side)
                    const near = 1 - dist / reach
                    const push = flow * speed * near * (flow > 0 ? ahead / dist : 1) / Math.hypot(outX, outY) //what blows out is a narrower stream
                    //an average weighted by near, and a little still air, so it fades out where ends are far away
                    endWeight[i] = (endWeight[i] || 0.1) + near
                    flowX[i] += (push * outX - flowX[i]) * near / endWeight[i]
                    flowY[i] += (push * outY - flowY[i]) * near / endWeight[i]
                }
            }
        }
    },
    moveDust() {
        const { cell, cols, rows, range, open, near, flowX, flowY, dust, shades, ease } = windField
        const amount = Math.min(dust.length, open.length * 0.18) //about 1 for every 3 open nodes, each is 2 numbers
        const { position, velocity } = player
        const isStirred = player.speed > 1, radius = 230 * player.scale
        for (let i = 0; i < dust.length; i++) {
            const who = dust[i]
            if (++who.age > who.life) { //starts over somewhere else
                who.shade = -1
                if (i >= amount) continue
                const at = 2 * Math.floor(Math.random() * open.length / 2)
                who.x = (open[at] + Math.random() - 0.5) * cell
                who.y = (open[at + 1] + Math.random() - 0.5) * cell
                const start = windField.node(open[at], open[at + 1])
                who.vx = flowX[start]
                who.vy = flowY[start]
                who.age = 0
                who.life = (50 + 70 * Math.random()) / (1 + Math.hypot(who.vx, who.vy) / 15) //shorter when it's fast, or wind would clear out the start of a tunnel
                who.opacity = 0.3 + 0.7 * Math.random()
            }
            //the 4 nodes around it, closer ones count more
            const gridX = who.x / cell, gridY = who.y / cell
            const column = Math.floor(gridX), row = Math.floor(gridY)
            if (column < range.x0 || column >= range.x1 || row < range.y0 || row >= range.y1 || windField.isWall(who.x, who.y)) {
                who.age = who.life
                who.shade = -1
                continue
            }
            const fx = gridX - column, fy = gridY - row
            const c0 = column & cols - 1, c1 = column + 1 & cols - 1
            const r0 = (row & rows - 1) * cols, r1 = (row + 1 & rows - 1) * cols
            const i0 = r0 + c0, i1 = r0 + c1, i2 = r1 + c0, i3 = r1 + c1
            const a = (1 - fx) * (1 - fy), b = fx * (1 - fy), c = (1 - fx) * fy, d = fx * fy
            who.vx += ease * (a * flowX[i0] + b * flowX[i1] + c * flowX[i2] + d * flowX[i3] - who.vx)
            who.vy += ease * (a * flowY[i0] + b * flowY[i1] + c * flowY[i2] + d * flowY[i3] - who.vy)
            if (isStirred) { //the player drags dust along
                const pull = 0.25 - 0.25 * ((who.x - position.x) ** 2 + (who.y - position.y) ** 2) / (radius * radius)
                if (pull > 0) {
                    who.vx += (velocity.x * 0.7 - who.vx) * pull
                    who.vy += (velocity.y * 0.7 - who.vy) * pull
                }
            }
            who.x += who.vx
            who.y += who.vy
            const fade = Math.min(1, 4 * who.age / who.life, 4 - 4 * who.age / who.life) * (a * near[i0] + b * near[i1] + c * near[i2] + d * near[i3])
            who.shade = Math.floor(shades * who.opacity * fade - 0.001)
        }
    },
    draw() {
        const { dust, shades } = windField
        ctx.lineWidth = 4
        for (let shade = 0; shade < shades; shade++) {
            ctx.beginPath()
            for (let i = 0; i < dust.length; i++) {
                const who = dust[i]
                if (who.shade !== shade) continue
                ctx.moveTo(who.x, who.y)
                ctx.lineTo(who.x - 3 * who.vx, who.y - 3 * who.vy - 0.1) //a streak when it's fast, never length 0, or it wouldn't draw
            }
            ctx.strokeStyle = `rgba(50,60,80,${0.1 * (shade + 1)})`
            ctx.stroke()
        }
    },
}
