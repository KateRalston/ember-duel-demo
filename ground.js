"use strict";

const officeScene = { width: 1672, height: 941, carpetEdge: .66, verticalAlignment: .55 };
const battlePlatforms = {
  office:{left:.02,right:.98,top:.67,bottom:.94},
  library:{left:.015,right:.985,top:.66,bottom:.98},
  sanctuary:{left:.015,right:.985,top:.66,bottom:.98},
  observatory:{left:.015,right:.985,top:.67,bottom:.98},
  archive:{left:.02,right:.98,top:.72,bottom:.94},
  maintenance:{left:.015,right:.985,top:.72,bottom:.92},
  core:{left:.02,right:.98,top:.69,bottom:.98},
};

function clamp(value, min, max) {
  return Math.max(min, Math.min(max, value));
}

function officeFloor(width, height, landscape = false) {
  const scale = Math.max(width / officeScene.width, height / officeScene.height);
  const scaledWidth = officeScene.width * scale;
  const scaledHeight = officeScene.height * scale;
  const margin = Math.min(width / 4, clamp(width * .06, 46, 84));
  // A narrow viewport crops the side desks and exposes more of the central aisle.
  const aisleEdge = .51 + .55 * (width / 2 - margin) / scaledWidth;
  const alignment = landscape ? .8 : officeScene.verticalAlignment;
  const carpet = scaledHeight * Math.min(officeScene.carpetEdge, aisleEdge) + (height - scaledHeight) * alignment;
  const bottom = height - (landscape ? Math.min(24, height * .08) : Math.min(height / 4, clamp(width * .055, 58, 76)));
  return {
    sceneScale: scale,
    left: margin,
    top: landscape ? Math.min(bottom - 12, Math.max(height * .52, carpet + 6))
      : Math.min(bottom - Math.min(height * .2, 82), carpet + 6),
    width: Math.max(1, width - margin * 2),
    bottom,
  };
}

function battleSceneFloor(width, height, sceneId, landscape = false) {
  const platform = battlePlatforms[sceneId] ?? battlePlatforms.office;
  const scale = Math.max(width / officeScene.width, height / officeScene.height);
  const originalWidth = officeScene.width * scale;
  const originalHeight = officeScene.height * scale;
  const sceneWidth = originalWidth / .68;
  const sceneHeight = originalHeight / .68;
  const sceneLeft = (width - sceneWidth) / 2;
  const sceneTop = (height - originalHeight) * (landscape ? .8 : officeScene.verticalAlignment)
    + (originalHeight - sceneHeight) / 2;
  const margin = Math.max(6, Math.min(18, width * .012));
  const left = clamp(sceneLeft + sceneWidth * platform.left, margin, width - margin);
  const right = clamp(sceneLeft + sceneWidth * platform.right, left + 1, width - margin);
  const top = clamp(sceneTop + sceneHeight * platform.top, height * .4, height - 42);
  const bottom = clamp(sceneTop + sceneHeight * platform.bottom, top + 40, height - Math.max(4, height * .008));
  return {
    sceneScale: scale,
    sceneId,
    left,
    top,
    width: Math.max(1, right - left),
    bottom,
  };
}

function floorPoint(floor, point) {
  return {
    x: floor.left + floor.width * point.x,
    y: floor.top + (floor.bottom - floor.top) * point.y,
  };
}

function floorDistance(floor, first, second) {
  const a = floorPoint(floor, first);
  const b = floorPoint(floor, second);
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function groundKnockback(floor, source, start, facing, distance, occupied) {
  const origin = floorPoint(floor, start);
  const attacker = floorPoint(floor, source);
  const dx = origin.x - attacker.x;
  const dy = origin.y - attacker.y;
  const separation = Math.hypot(dx, dy);
  const x = separation ? dx / separation : facing;
  const y = separation ? dy / separation : 0;
  const depth = floor.bottom - floor.top;
  const edgeX = x > 0 ? (1 - start.x) * floor.width / x : x < 0 ? -start.x * floor.width / x : Infinity;
  const edgeY = y > 0 ? (1 - start.y) * depth / y : y < 0 ? -start.y * depth / y : Infinity;
  let length = Math.min(distance, edgeX, edgeY);

  // Stop short of another fighter in the landing path.
  const clearance = 32;
  for (const point of occupied) {
    const blocker = floorPoint(floor, point);
    const offsetX = blocker.x - origin.x;
    const offsetY = blocker.y - origin.y;
    const ahead = offsetX * x + offsetY * y;
    const sideways = offsetX * y - offsetY * x;
    if (ahead > 0 && Math.abs(sideways) < clearance) {
      const contact = ahead - Math.sqrt(clearance ** 2 - sideways ** 2);
      length = Math.min(length, Math.max(0, contact));
    }
  }

  return {
    start, length,
    end: { x: clamp(start.x + x * length / floor.width, 0, 1),
      y: clamp(start.y + y * length / depth, 0, 1) },
  };
}

function groundApproach(floor, source, target, bothMove, spacing, occupied) {
  const side = Math.sign(source.x - target.x) || (source.y > target.y ? 1 : -1);
  const gap = Math.min(.44, spacing / floor.width);
  const depth = bothMove ? (source.y + target.y) / 2 : target.y;
  const center = clamp((source.x + target.x) / 2, gap / 2, 1 - gap / 2);

  // Try nearby lanes if another fighter already occupies the destination.
  const laneOffset = Math.min(.85, 62 / (floor.bottom - floor.top));
  const nearerLane = source.y >= depth ? laneOffset : -laneOffset;
  const lanes = [depth, depth + nearerLane, depth - nearerLane].map(y => clamp(y, 0, 1));
  const approaches = bothMove
    ? lanes.map(y => [
      { x: center + side * gap / 2, y },
      { x: center - side * gap / 2, y },
    ])
    : [side, -side].map(direction => target.x + direction * gap)
      .filter(x => x >= 0 && x <= 1)
      .flatMap(x => lanes.map(y => [{ x, y }, target]));
  return approaches.find(([first, second]) => occupied.every(point =>
    floorDistance(floor, point, first) >= 60 && (!bothMove || floorDistance(floor, point, second) >= 60)))
    ?? approaches[0];
}

function distanceToPath(floor, start, end, point) {
  const a = floorPoint(floor, start);
  const b = floorPoint(floor, end);
  const p = floorPoint(floor, point);
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const fraction = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / ((dx * dx + dy * dy) || 1), 0, 1);
  return Math.hypot(p.x - a.x - dx * fraction, p.y - a.y - dy * fraction);
}

function groundRoute(floor, start, end, occupied) {
  const length = floorDistance(floor, start, end);
  const obstruction = occupied.find(point => distanceToPath(floor, start, end, point) < 28);
  if (!obstruction || length < 8) return { start, end, length };

  const lane = 52 / (floor.bottom - floor.top);
  const candidates = [obstruction.y - lane, obstruction.y + lane].map(y => {
    const corner = { x: obstruction.x, y: clamp(y, 0, 1) };
    const approach = floorDistance(floor, start, corner);
    const total = approach + floorDistance(floor, corner, end);
    const clearance = Math.min(distanceToPath(floor, start, corner, obstruction),
      distanceToPath(floor, corner, end, obstruction));
    return { start, end, corner, length: total, turn: approach / (total || 1), clearance };
  });
  candidates.sort((a, b) => Math.min(b.clearance, 28) - Math.min(a.clearance, 28) || a.length - b.length);
  const detour = candidates[0];
  return detour.clearance > distanceToPath(floor, start, end, obstruction) + 5 ? detour : { start, end, length };
}

function routePoint(route, progress) {
  if (progress === 1) return route.end;
  let { start, end } = route;
  if (route.corner) {
    if (progress < route.turn) {
      end = route.corner;
      progress /= route.turn;
    } else {
      start = route.corner;
      progress = (progress - route.turn) / (1 - route.turn);
    }
  }
  return { x: start.x + (end.x - start.x) * progress, y: start.y + (end.y - start.y) * progress };
}

function nearestRoutePoint(floor, route, pointer) {
  const points = route.corner ? [route.start, route.corner, route.end] : [route.start, route.end];
  let nearest = null;
  let distance = Infinity;
  for (let i = 1; i < points.length; i++) {
    const start = points[i - 1], end = points[i];
    const a = floorPoint(floor, start), b = floorPoint(floor, end);
    const dx = b.x - a.x, dy = b.y - a.y;
    const t = clamp(((pointer.x - a.x) * dx + (pointer.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
    const gap = Math.hypot(pointer.x - a.x - dx * t, pointer.y - a.y - dy * t);
    if (gap < distance) {
      distance = gap;
      nearest = { x: start.x + (end.x - start.x) * t, y: start.y + (end.y - start.y) * t };
    }
  }
  return distance <= 35 ? nearest : null;
}

function areaSector(floor, point, aim, degrees = 30, releaseHeight = 0) {
  const origin = floorPoint(floor, point), edge = floorPoint(floor, aim);
  origin.y -= releaseHeight;
  const dx = edge.x - origin.x, dy = edge.y - origin.y;
  return { ...origin, angle: Math.atan2(dy, dx), halfAngle: degrees * Math.PI / 360, radius: Math.hypot(dx, dy) };
}

function areaHitDistance(sector, target) {
  if (!sector.radius) return Infinity;
  const { x, y, angle, halfAngle, radius } = sector;
  const { left, right, top, bottom } = target;
  const tolerance = 1e-6;
  let nearest = Infinity;
  function consider(px, py) {
    if (px < left - tolerance || px > right + tolerance || py < top - tolerance || py > bottom + tolerance) return;
    const dx = px - x, dy = py - y;
    const distance = Math.hypot(dx, dy);
    const projection = dx * Math.cos(angle) + dy * Math.sin(angle);
    if (distance <= radius + tolerance && projection + tolerance >= distance * Math.cos(halfAngle)) {
      nearest = Math.min(nearest, distance);
    }
  }
  // Check the nearest point, corners and crossings of either side of the sector.
  consider(clamp(x, left, right), clamp(y, top, bottom));
  for (const px of [left, right]) for (const py of [top, bottom]) consider(px, py);
  for (const edge of [angle - halfAngle, angle + halfAngle]) {
    const dx = Math.cos(edge), dy = Math.sin(edge);
    if (Math.abs(dx) > tolerance) {
      for (const px of [left, right]) consider(px, y + (px - x) / dx * dy);
    }
    if (Math.abs(dy) > tolerance) {
      for (const py of [top, bottom]) consider(x + (py - y) / dy * dx, py);
    }
  }
  return nearest;
}

function areaDamage(sector, target, points) {
  const distance = areaHitDistance(sector, target);
  if (!Number.isFinite(distance)) return 0;
  return Math.max(1, Math.round(points * (1 - distance / sector.radius * .5)));
}
