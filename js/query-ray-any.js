(function (root, factory) {
    const installRayAny = factory()

    if (typeof module === "object" && module.exports) module.exports = installRayAny
    if (root.Matter) installRayAny(root.Matter)
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
    "use strict"

    return function installRayAny(Matter) {
        if (!Matter || !Matter.Query || !Matter.Bounds || !Matter.Vertices) {
            throw new TypeError("A complete Matter namespace is required")
        }
        const Bounds = Matter.Bounds
        const Vertices = Matter.Vertices
        const near = Matter.Query.ngNear //skips most of a long list like the map

        function bodyContainsPoint(body, point) {
            if (!Bounds.contains(body.bounds, point)) return false
            const startPart = body.parts.length === 1 ? 0 : 1
            for (let i = startPart; i < body.parts.length; i++) {
                const part = body.parts[i]
                if (Bounds.contains(part.bounds, point) && Vertices.contains(part.vertices, point)) return true
            }
            return false
        }

        function partContainsPointStrict(part, point) {
            if (!Bounds.contains(part.bounds, point) || !Vertices.contains(part.vertices, point)) return false
            const vertices = part.vertices
            let a = vertices[vertices.length - 1]
            for (let i = 0; i < vertices.length; i++) {
                const b = vertices[i]
                const edgeDx = b.x - a.x
                const edgeDy = b.y - a.y
                const pointDx = point.x - a.x
                const pointDy = point.y - a.y
                const cross = edgeDx * pointDy - edgeDy * pointDx
                const tolerance = 1e-12 * (Math.abs(edgeDx * pointDy) + Math.abs(edgeDy * pointDx) + 1)
                if (Math.abs(cross) <= tolerance &&
                    point.x >= Math.min(a.x, b.x) && point.x <= Math.max(a.x, b.x) &&
                    point.y >= Math.min(a.y, b.y) && point.y <= Math.max(a.y, b.y)) return false
                a = b
            }
            return true
        }

        if (!Matter.Query.rayAny) {
            Matter.Query.rayAny = function (bodies, start, end, rayWidth = 1e-100) {
                rayWidth = rayWidth || 1e-100
                const dx = end.x - start.x
                const dy = end.y - start.y
                const length = Math.sqrt(dx * dx + dy * dy)

                if (length === 0) {
                    bodies = near(bodies, start.x, start.y, start.x, start.y)
                    for (let i = 0; i < bodies.length; i++) {
                        if (bodyContainsPoint(bodies[i], start)) return true
                    }
                    return false
                }

                //the same separating axis test as Matter.Collision.collides(), but it doesn't make a body for the ray
                const dirX = dx / length
                const dirY = dy / length
                const halfLength = length * 0.5
                const halfWidth = rayWidth > 1e-90 ? rayWidth * 0.5 : 0
                const midX = (start.x + end.x) * 0.5
                const midY = (start.y + end.y) * 0.5
                const reachX = Math.abs(dirX) * halfLength + Math.abs(dirY) * halfWidth
                const reachY = Math.abs(dirY) * halfLength + Math.abs(dirX) * halfWidth
                const minX = midX - reachX
                const maxX = midX + reachX
                const minY = midY - reachY
                const maxY = midY + reachY
                bodies = near(bodies, minX, minY, maxX, maxY, dirX, dirY, halfWidth + 0.01) //a little extra for rounding

                for (let i = 0; i < bodies.length; i++) {
                    const bounds = bodies[i].bounds
                    if (maxX < bounds.min.x || bounds.max.x < minX || maxY < bounds.min.y || bounds.max.y < minY) continue

                    const parts = bodies[i].parts
                    for (let j = parts.length === 1 ? 0 : 1; j < parts.length; j++) {
                        const part = parts[j]
                        const partBounds = part.bounds
                        if (maxX < partBounds.min.x || partBounds.max.x < minX || maxY < partBounds.min.y || partBounds.max.y < minY) continue

                        const vertices = part.vertices
                        let minAcross = Infinity, maxAcross = -Infinity, minAlong = Infinity, maxAlong = -Infinity
                        for (let k = 0; k < vertices.length; k++) {
                            const x = vertices[k].x - midX
                            const y = vertices[k].y - midY
                            const across = x * dirY - y * dirX
                            const along = x * dirX + y * dirY
                            if (across < minAcross) minAcross = across
                            if (across > maxAcross) maxAcross = across
                            if (along < minAlong) minAlong = along
                            if (along > maxAlong) maxAlong = along
                        }
                        if (minAcross >= halfWidth || maxAcross <= -halfWidth || minAlong >= halfLength || maxAlong <= -halfLength) continue

                        const axes = part.axes
                        let isApart = false
                        for (let k = 0; k < axes.length && !isApart; k++) {
                            const { x, y } = axes[k]
                            const reach = Math.abs(x * dirX + y * dirY) * halfLength + Math.abs(x * dirY - y * dirX) * halfWidth
                            let min = Infinity, max = -Infinity
                            for (let l = 0; l < vertices.length; l++) {
                                const at = (vertices[l].x - midX) * x + (vertices[l].y - midY) * y
                                if (at < min) min = at
                                if (at > max) max = at
                            }
                            isApart = min >= reach || max <= -reach
                        }
                        if (!isApart) return true
                    }
                }
                return false
            }
        }

        // Zero-width segment query for visibility checks. Unlike Query.ray, this
        // avoids constructing a temporary Matter body and stops at the first edge.
        if (!Matter.Query.segmentAny) {
            Matter.Query.segmentAny = function (bodies, start, end) {
                const rayMinX = start.x < end.x ? start.x : end.x
                const rayMaxX = start.x > end.x ? start.x : end.x
                const rayMinY = start.y < end.y ? start.y : end.y
                const rayMaxY = start.y > end.y ? start.y : end.y
                const rayDx = end.x - start.x
                const rayDy = end.y - start.y
                const length = Math.sqrt(rayDx * rayDx + rayDy * rayDy) || 1
                bodies = near(bodies, rayMinX, rayMinY, rayMaxX, rayMaxY, rayDx / length, rayDy / length, 0.01) //a little extra for rounding

                for (let i = 0; i < bodies.length; i++) {
                    const body = bodies[i]
                    const bounds = body.bounds
                    if (rayMaxX < bounds.min.x || bounds.max.x < rayMinX ||
                        rayMaxY < bounds.min.y || bounds.max.y < rayMinY) continue

                    const startPart = body.parts.length === 1 ? 0 : 1
                    for (let j = startPart; j < body.parts.length; j++) {
                        const part = body.parts[j]
                        const partBounds = part.bounds
                        if (rayMaxX < partBounds.min.x || partBounds.max.x < rayMinX ||
                            rayMaxY < partBounds.min.y || partBounds.max.y < rayMinY) continue

                        if (partContainsPointStrict(part, start) || partContainsPointStrict(part, end)) return true

                        const vertices = part.vertices
                        let a = vertices[vertices.length - 1]
                        for (let k = 0; k < vertices.length; k++) {
                            const b = vertices[k]
                            const edgeMinX = a.x < b.x ? a.x : b.x
                            const edgeMaxX = a.x > b.x ? a.x : b.x
                            const edgeMinY = a.y < b.y ? a.y : b.y
                            const edgeMaxY = a.y > b.y ? a.y : b.y
                            if (!(rayMaxX < edgeMinX || edgeMaxX < rayMinX ||
                                rayMaxY < edgeMinY || edgeMaxY < rayMinY)) {
                                const edgeDx = b.x - a.x
                                const edgeDy = b.y - a.y
                                const denominator = edgeDy * rayDx - edgeDx * rayDy
                                if (denominator !== 0) {
                                    const offsetY = start.y - a.y
                                    const offsetX = start.x - a.x
                                    const rayFraction = (edgeDx * offsetY - edgeDy * offsetX) / denominator
                                    const edgeFraction = (rayDx * offsetY - rayDy * offsetX) / denominator
                                    if (rayFraction > 0 && rayFraction < 1 &&
                                        edgeFraction > 0 && edgeFraction < 1) return true
                                }
                            }
                            a = b
                        }
                    }
                }
                return false
            }
        }

        return Matter.Query
    }
})
