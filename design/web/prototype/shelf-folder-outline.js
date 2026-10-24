export function paintFolderOutline(grid) {
  grid.querySelectorAll('.folder-outline').forEach((node) => node.remove());
  const rect = grid.getBoundingClientRect(),
    sample = grid.querySelector('.pt');
  if (!sample) return;
  const width = sample.getBoundingClientRect().width + 18,
    height = 188;
  for (const group of grid.querySelectorAll('.folder-loop')) {
    const cells = [...group.children].map((node) => {
      const box = node.getBoundingClientRect();
      return {
        x: Math.round((box.left - rect.left) / width),
        y: Math.round((box.top - rect.top) / height),
      };
    });
    const occupied = new Set(cells.map(({ x, y }) => x + ',' + y)),
      edges = [];
    for (const { x, y } of cells) {
      if (!occupied.has(x + ',' + (y - 1)))
        edges.push([
          [x, y],
          [x + 1, y],
        ]);
      if (!occupied.has(x + 1 + ',' + y))
        edges.push([
          [x + 1, y],
          [x + 1, y + 1],
        ]);
      if (!occupied.has(x + ',' + (y + 1)))
        edges.push([
          [x + 1, y + 1],
          [x, y + 1],
        ]);
      if (!occupied.has(x - 1 + ',' + y))
        edges.push([
          [x, y + 1],
          [x, y],
        ]);
    }
    if (!edges.length) continue;
    const points = [edges[0][0]],
      end = edges[0][1];
    edges.splice(0, 1);
    points.push(end);
    while (edges.length) {
      const last = points.at(-1),
        index = edges.findIndex((edge) => edge[0][0] === last[0] && edge[0][1] === last[1]);
      if (index < 0) break;
      points.push(edges.splice(index, 1)[0][1]);
    }
    points.pop();
    const actual = points.map(([x, y]) => [x * width - 9, y * height - 9]),
      radius = 14;
    const toward = (a, b) => {
      const distance = Math.hypot(b[0] - a[0], b[1] - a[1]),
        r = Math.min(radius, distance / 2);
      return [a[0] + ((b[0] - a[0]) * r) / distance, a[1] + ((b[1] - a[1]) * r) / distance];
    };
    let path = '';
    actual.forEach((point, index) => {
      const before = toward(point, actual[(index + actual.length - 1) % actual.length]),
        after = toward(point, actual[(index + 1) % actual.length]);
      path +=
        (index ? ' L ' : 'M ') + before.join(' ') + ' Q ' + point.join(' ') + ' ' + after.join(' ');
    });
    path += ' Z';
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.classList.add('folder-outline');
    svg.setAttribute('aria-hidden', 'true');
    svg.innerHTML = `<path d="${path}" fill="none" stroke="#33373E" stroke-width="1"/>`;
    grid.append(svg);
  }
}
