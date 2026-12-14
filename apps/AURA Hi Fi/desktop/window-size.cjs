const REFERENCE_WIDTH = 3220;
const REFERENCE_HEIGHT = 682;
const DESIGN_WIDTH = 1280;

function playerWindowSize(workArea) {
  const width = Math.min(REFERENCE_WIDTH, workArea.width, Math.floor(workArea.height * REFERENCE_WIDTH / REFERENCE_HEIGHT));
  const height = Math.round(width * REFERENCE_HEIGHT / REFERENCE_WIDTH);
  return { width, height, zoom: width / DESIGN_WIDTH };
}

module.exports = { playerWindowSize };
