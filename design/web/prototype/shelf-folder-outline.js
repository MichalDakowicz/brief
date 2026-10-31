// Geometry follows the mobile app's FolderLoop; layout measurements stay on web.
export function paintFolderOutline(grid) {
  const existing = new Map(
    [...grid.querySelectorAll('.folder-outline')].map((node) => [node.dataset.folderOutline, node]),
  );
  for (const group of grid.querySelectorAll('.folder-loop')) {
    const rows = new Map();
    for (const node of group.children) {
      const y = node.offsetTop;
      rows.set(y, [
        ...(rows.get(y) || []),
        { x: node.offsetLeft, y, width: node.offsetWidth, height: node.offsetHeight },
      ]);
    }
    const bands = [...rows.values()]
      .sort((a, b) => a[0].y - b[0].y)
      .map((row) => ({
        left: Math.min(...row.map((cell) => cell.x)) - 6,
        right: Math.max(...row.map((cell) => cell.x + cell.width)) + 6,
        top: row[0].y - 8,
        bottom: Math.max(...row.map((cell) => cell.y + cell.height)) + 8,
      }));
    if (!bands.length) continue;
    const first = bands[0],
      last = bands.at(-1),
      points = [
        [first.left, first.top],
        [first.right, first.top],
      ];
    for (let i = 1; i < bands.length; i++) {
      const previous = bands[i - 1],
        band = bands[i],
        join = (previous.bottom + band.top) / 2;
      points.push([previous.right, join], [band.right, join]);
    }
    points.push([last.right, last.bottom], [last.left, last.bottom]);
    for (let i = bands.length - 2; i >= 0; i--) {
      const band = bands[i],
        next = bands[i + 1],
        join = (band.bottom + next.top) / 2;
      points.push([next.left, join], [band.left, join]);
    }
    const unique = points.filter(
      (point, i) =>
        point[0] !== points[(i + points.length - 1) % points.length][0] ||
        point[1] !== points[(i + points.length - 1) % points.length][1],
    );
    const corners = unique.map((point, i) => {
      const previous = unique[(i + unique.length - 1) % unique.length],
        next = unique[(i + 1) % unique.length],
        before = Math.hypot(point[0] - previous[0], point[1] - previous[1]),
        after = Math.hypot(next[0] - point[0], next[1] - point[1]),
        radius = Math.min(22, before / 2, after / 2);
      return {
        point,
        a: [
          point[0] + ((previous[0] - point[0]) * radius) / before,
          point[1] + ((previous[1] - point[1]) * radius) / before,
        ],
        b: [
          point[0] + ((next[0] - point[0]) * radius) / after,
          point[1] + ((next[1] - point[1]) * radius) / after,
        ],
      };
    });
    const path =
      corners
        .map(
          (corner, i) =>
            `${i ? 'L' : 'M'}${corner.a.join(' ')}Q${corner.point.join(' ')} ${corner.b.join(' ')}`,
        )
        .join('') + 'Z';
    const id = group.dataset.folder;
    let svg = existing.get(id);
    if (!svg) {
      svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      svg.classList.add('folder-outline');
      svg.dataset.folderOutline = id;
      svg.setAttribute('aria-hidden', 'true');
      svg.innerHTML = '<path fill="rgba(241,242,243,.025)" stroke="#3A3F46" stroke-width="1.5"/>';
      grid.append(svg);
    }
    svg.querySelector('path').setAttribute('d', path);
    existing.delete(id);
  }
  existing.forEach((node) => node.remove());
}
